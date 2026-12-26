import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openMemory,extract,reminders} from './memory.mjs'
import {makeServer} from './server.mjs'
import {once} from 'node:events'
const today='2026-12-26'
const data={name:'Sam Lee',role:'Atlas',notes:'Sailing',birthday:'01-03',promise:'Send proposal',due:'2026-12-25'}
const input={today,data,action:'save',approved:true,consent:true}
test('review, restart, reminders, conflict protection, completion and erasure',t=>{
  const folder=mkdtempSync(join(tmpdir(),'rapport-'))
  const path=join(folder,'test.db')
  let store=openMemory(path)
  t.after(()=>{store.close();rmSync(folder,{recursive:true})})
  const list=()=>store.run({action:'list',today})
  assert.throws(()=>store.run({...input,consent:false}))
  assert.throws(()=>store.run({...input,approved:false}))
  assert.throws(()=>store.run({...input,data:{...data,due:'2026-02-29'}}))
  assert.equal(list().rows.length,0)
  store.run(input)
  store.close()
  store=openMemory(path)
  const {id,version,notes}=list().rows[0]
  assert.equal(notes,data.notes)
  assert.deepEqual(list().alerts.map(a=>a.day),['2026-12-25','2027-01-03'])
  store.run({...input,id,version,data:{...data,role:'Founder'}})
  assert.throws(()=>store.run({...input,id,version}),/changed/)
  store.run({...input,id,version:2,action:'complete'})
  assert.equal(list().alerts.length,1)
  store.run({...input,id,version:3,action:'delete'})
  assert.equal(list().rows.length,0)
  assert.equal(list().alerts.length,0)
  assert.equal(list().events.length,4)
  assert.ok(!JSON.stringify(list().events).includes('Sam Lee'))
})
test('annual dates and current-day alerts',()=>{
  assert.equal(reminders([{birthday:'02-29'}],'2027-03-01')[0].day,'2027-03-01')
  assert.equal(reminders([{birthday:'02-29'}],'2028-01-01')[0].day,'2028-02-29')
})
test('optional structured extraction has no write access',async()=>{
  const payload={today,text:'Sam Lee at Atlas'}
  await assert.rejects(extract(payload,''),/OPENAI_API_KEY/)
  const result=await extract(payload,'mock',async(url,opts)=>{
    const request=JSON.parse(opts.body)
    assert.equal(request.store,false)
    assert.equal(request.text.format.strict,true)
    assert.equal(request.input,payload.text)
    return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}]})
  })
  assert.deepEqual(result,data)
})
test('local API blocks foreign origins and does not expose database files',async t=>{
  const store=openMemory(':memory:')
  const server=makeServer({},store)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();store.close()})
  const url='http://127.0.0.1:'+server.address().port
  const post=origin=>fetch(url+'/memory',{method:'POST',body:JSON.stringify(input),headers:{origin,'Content-Type':'application/json','X-Rapport':'memory'}})
  assert.equal((await post('https://example.org')).status,403)
  assert.equal((await post(url)).status,200)
  assert.equal((await fetch(url+'/contacts.sqlite')).status,404)
})
