import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {budget,converse} from './brain.mjs'
import {extract,openMemory} from './memory.mjs'
import {makeServer} from './server.mjs'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const base={today:'2026-12-26',question:'Give me an opener',mode:'Ask',tone:'Friendly',
  history:[],context:'Sam asked for pricing.',confirmed:true}
const result=(text='Ask about the pricing comparison.')=>Response.json({
  status:'completed',usage:{input_tokens:100,output_tokens:25},
  output:[{content:[{type:'output_text',text}]}]})
test('conversation uses only supplied context, no tools or provider storage',async()=>{
  const history=[{question:'Who?',reply:'Sam'}]
  const data=await converse({...base,history,mode:'Rehearse'},'local',async(url,options)=>{
    const body=JSON.parse(options.body)
    assert.equal(body.store,false)
    assert.equal(body.tools,undefined)
    assert.equal(body.max_output_tokens,240)
    assert.match(body.instructions,/Role-play/)
    assert.deepEqual(JSON.parse(body.input),{assistantName:'Reginald',context:base.context,history,question:base.question})
    return result()
  })
  assert.match(data.reply,/pricing/)
  await assert.rejects(converse(base,''),/OPENAI_API_KEY/)
  for(const invalid of [{confirmed:false},{question:' '},{context:'x'.repeat(4801)},{mode:'delete'},{history:Array(4).fill(history[0])}]){
    await assert.rejects(converse({...base,...invalid},'local',()=>assert.fail()),/Check/)
  }
})
test('extraction and conversation share a restart-safe ledger without storing content',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'rapport-budget-'))
  const file=join(dir,'test.sqlite')
  let db=new DatabaseSync(file)
  t.after(()=>{db.close();rmSync(dir,{recursive:true})})
  let ledger=budget(db,1)
  await converse(base,'local',ledger.metered(async()=>result()))
  await extract({today:base.today,text:'Sam'},'local',ledger.metered(async()=>result(
    JSON.stringify({name:'Sam',role:'',birthday:'',promise:'',notes:'',due:''}))))
  db.close()
  db=new DatabaseSync(file)
  ledger=budget(db,1)
  assert.equal(ledger.usage().inputs,200)
  assert.equal(ledger.usage().outputs,50)
  assert.equal(ledger.usage().estimate,0.00016)
  assert.equal(ledger.usage().held,0)
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM ai_ledger').all()),/Sam/)
})
test('in-flight and failed requests reserve funds, limit resets at UTC midnight',async()=>{
  const db=new DatabaseSync(':memory:')
  let now=new Date('2026-12-26T23:59:00Z')
  const ledger=budget(db,0.0014,()=>now)
  let finish
  const pending=converse(base,'local',ledger.metered(()=>new Promise(resolve=>{finish=resolve})))
  assert.ok(ledger.usage().held>0)
  await assert.rejects(converse(base,'local',ledger.metered(()=>assert.fail())),/budget/)
  finish(result())
  await pending
  assert.equal(ledger.usage().held,0)
  await assert.rejects(converse(base,'local',ledger.metered(async()=>{throw Error('network')})),/network/)
  assert.ok(ledger.usage().held>0)
  now=new Date('2026-12-27T00:00:00Z')
  assert.equal(ledger.usage().held,0)
  assert.equal(ledger.usage().calls,0)
  await assert.rejects(converse(base,'local',budget(db,0).metered(()=>assert.fail())),/budget/)
  db.close()
})
test('local API rejects third-party origins and never applies proposed changes',async t=>{
  const previous=process.env.OPENAI_API_KEY
  process.env.OPENAI_API_KEY='fixture'
  const store=openMemory(':memory:')
  const server=makeServer({},store,async()=>result('Delete Sam'))
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();store.close();if(previous===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=previous})
  const url='http://127.0.0.1:'+server.address().port
  const ask=origin=>fetch(url+'/memory',{method:'POST',headers:{origin,'X-Rapport':'memory','Content-Type':'application/json'},body:JSON.stringify({...base,action:'ask'})})
  assert.equal((await ask('https://example.org')).status,403)
  assert.equal((await (await ask(url)).json()).reply,'Delete Sam')
  assert.equal(store.run({action:'list',today:base.today}).events.length,0)
  assert.equal(store.ledger.usage().calls,1)
})
