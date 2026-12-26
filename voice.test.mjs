import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {ElevenLabsClient} from '@elevenlabs/elevenlabs-js'
import {makeServer} from './server.mjs'

function demo(){
  const dom={}
  const ctx=vm.createContext({
  assistant:{current:{name:'Reginald'},ending:'Shall we begin?'},document:{getElementById:id=>dom[id]??={}}})
  for(const path of ['app.js','voice.js'])vm.runInContext(readFileSync(path,'utf8'),ctx)
  return code=>vm.runInContext(code,ctx)
}
test('spoken requests stay scoped to a contact',()=>{
  const run=demo()
  assert.match(run('answer("Brief me on Elena",2).reply'),/daughter/)
  assert.match(run('answer("What should I say?",1).reply'),/condolences/)
  assert.match(run('answer("Brief me on Michael and Sarah",1).reply'),/one person/)
  assert.equal(run('answer("Remember that I promised a proposal Friday",0).draft'),'I promised a proposal Friday')
  assert.equal(run('notes.size'),0)
  run('notes.set(0,["private"]);state[0].privateOff=true')
  assert.doesNotMatch(run('answer("Read my notes",0).reply'),/private|daughter/)
})
async function listen(server,t){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  return 'http://127.0.0.1:'+server.address().port
}
test('server only serves approved files, rejects foreign origins and caps data',async t=>{
  const url=await listen(makeServer({}),t)
  for(const file of ['.env','.git/config','server.mjs','%2eenv','package.json']){
    assert.equal((await fetch(url+'/'+file)).status,404)
  }
  for(const file of ['','voice.js','app.js'])assert.equal((await fetch(url+'/'+file)).status,200)
  const send=(origin,body)=>fetch(url+'/voice/say',{method:'POST',headers:{origin,'x-rapport':'voice'},body})
  assert.equal((await send('https://example.org','test')).status,403)
  assert.equal((await send(url,'x'.repeat(801))).status,400)
  assert.equal((await send(url,'x'.repeat(4000))).status,413)
})
test('real SDK against local fixture only, with no provider credentials',async t=>{
  const baseUrl=await listen(createServer(async(req,res)=>{
    const chunks=[]
    for await(const b of req)chunks.push(b)
    const content=Buffer.concat(chunks).toString()
    if(req.url.startsWith('/v1/speech-to-text')){
      assert.match(content,/scribe_v3/)
      assert.match(content,/fixture-bytes/)
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify({text:'Brief me on Elena',language_code:'eng',language_probability:1,words:[]}))
    }else{
      assert.match(req.url,/^\/v1\/text-to-speech\//)
      assert.match(content,/eleven_flash_v2_5/)
      res.setHeader('Content-Type','audio/mpeg')
      res.end('fixture-response')
    }
  }),t)
  const url=await listen(makeServer(new ElevenLabsClient({baseUrl,apiKey:'test-only'})),t)
  for(const [path,type,body,expected] of [
    ['hear','audio/mp4','fixture-bytes','Brief me on Elena'],
    ['hear','audio/webm','fixture-bytes','Brief me on Elena'],
    ['say','text/plain','Hello','fixture-response']]){
    const res=await fetch(url+'/voice/'+path,{method:'POST',headers:{origin:url,'x-rapport':'voice','content-type':type},body})
    assert.equal(await res.text(),expected)
  }
})

test('only selected library voices reach synthesis, including after restart',async t=>{
  const used=[]
  const url=await listen(makeServer({
    voices:{search:async()=>({voices:[{voiceId:'abc',name:'Sam',labels:{accent:'irish'},private:'secret'}]})},
    textToSpeech:{convert:async id=>{used.push(id);return new Uint8Array([1])}}
  }),t)
  const post=(path,id,origin=url)=>fetch(url+'/voice/'+path,{method:'POST',body:'Hello',
    headers:{origin,'x-rapport':'voice','x-zenisen-voice':id}})
  assert.equal((await post('list','abc','https://example.org')).status,403)
  assert.equal((await post('say','abc')).status,200)
  assert.deepEqual(await (await post('list','abc')).json(),[{id:'abc',label:'Sam · ElevenLabs',accent:'Irish'}])
  assert.equal((await post('say','other')).status,400)
  assert.deepEqual(used,['abc'])
})
test('assistant prefix is removed before matching a contact',()=>{
  const run=demo()
  run("assistant.current.name='Sarah'")
  assert.match(run('answer("Hey Sarah, brief me on Elena",1).reply'),/daughter/)
})
