import {converse} from './brain.mjs'
import {localStore,extract} from './memory.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {ElevenLabsClient} from '@elevenlabs/elevenlabs-js'

const assets = new Map([['/', 'index.html'], ['/index.html','index.html'],
  ['/assistant.js','assistant.js'], ['/app.js','app.js'], ['/voice.js','voice.js'], ['/book.js','book.js'], ['/workspace.js','workspace.js'], ['/conversation.js','conversation.js']])

export function makeServer(client,store,sendAI=fetch) {
  let calls = []
  let voices
  const original='JBFqnCBsd6RMkjVDRZzb'
  async function catalog(){
    const page=await client.voices.search({pageSize:100},{maxRetries:0,timeoutInSeconds:12})
    voices=page.voices.filter(v=>v.voiceId && v.voiceId!==original).map(v=>{
      const tag=v.labels?.accent?.trim()||'Unspecified'
      return {id:v.voiceId,label:v.name+' · ElevenLabs',accent:tag[0].toUpperCase()+tag.slice(1)}
    })
    return voices
  }
  return createServer(async (req,res)=>{
    const host = '127.0.0.1:' + req.socket.localPort
    const send = (status,body='',type='text/plain')=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
        'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'"})
      res.end(body)
    }
    try {
      if(req.headers.host!==host) return send(403)
      if(req.method==='GET' && assets.has(req.url)){
        const file=assets.get(req.url)
        return send(200, await readFile(new URL(file,import.meta.url)),
          (file.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8')
      }
      if(req.url==='/memory' && req.method==='POST' && store){
        if(req.headers.origin!=='http://'+host || req.headers['x-rapport']!=='memory' ||
          req.headers['content-type']!=='application/json') return send(403)
        let length=0
        const chunks=[]
        for await(const chunk of req){
          length+=chunk.length
          if(length>65536)return send(413)
          chunks.push(chunk)
        }
        let input
        try{input=JSON.parse(Buffer.concat(chunks).toString())}catch{return send(400)}
        try{
          if(input.action==='usage')return send(200,JSON.stringify({...store.ledger.usage(),enabled:Boolean(process.env.OPENAI_API_KEY)}),'application/json')
          if(input.action==='extract'||input.action==='ask'){
            calls=calls.filter(t=>Date.now()-t<60000)
            if(calls.length>=20)return send(429,'Please wait a minute.')
            calls.push(Date.now())
            const operation=input.action==='ask'?converse:extract
            const result=await operation(input,process.env.OPENAI_API_KEY,store.ledger.metered(sendAI))
            return send(200,JSON.stringify(result),'application/json')
          }
          return send(200,JSON.stringify(store.run(input)),'application/json')
        }catch(e){return send(e.publicStatus||500,e.publicStatus?e.message:'Could not finish. Check your input and try again.')}
      }
      if(req.method!=='POST'||!['/voice/hear','/voice/say','/voice/list'].includes(req.url)) return send(404)
      if(req.headers.origin!=='http://'+host || req.headers['x-rapport']!=='voice') return send(403)
      calls=calls.filter(t=>Date.now()-t<60000)
      if(calls.length>=20)return send(429,'Pause for a minute before trying again.')
      calls.push(Date.now())
      if(req.url==='/voice/list')return send(200,JSON.stringify(await catalog()),'application/json')
      const hear=req.url==='/voice/hear'
      const type=req.headers['content-type']?.split(';')[0]
      if(hear?!['audio/webm','audio/mp4','audio/ogg'].includes(type):type!=='text/plain')return send(415)
      const parts=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>(hear?2000000:3200))return send(413)
        parts.push(chunk)
      }
      const body=Buffer.concat(parts)
      if(!size || (!hear && (!body.toString().trim()||body.toString().length>800))) return send(400)
      const opts={maxRetries:0,timeoutInSeconds:30}
      if(hear){
        const file=new File([body],'turn.'+type.split('/')[1],{type})
        const reply=await client.speechToText.convert({file,modelId:'scribe_v3'},opts)
        return send(200,reply.text?.trim()||'')
      }
      const requested=req.headers['x-zenisen-voice']??'default'
      if(requested!=='default' && !(voices??await catalog()).some(v=>v.id===requested))
        return send(400,'Choose an available voice in Assistant settings.')
      const audio=await client.textToSpeech.convert(requested==='default'?original:requested,
        {text:body.toString(),modelId:'eleven_flash_v2_5',outputFormat:'mp3_44100_128'},opts)
      return send(200,Buffer.from(await new Response(audio).arrayBuffer()),'audio/mpeg')
    }catch(e){
      const hint=({401:'Check the API key and credit balance.',403:'Check the key permissions.',429:'Try again in a minute.'})[e.statusCode]
      send(502,hint||'Voice service unavailable. Check your connection and remaining credits.')
    }
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.env.ELEVENLABS_API_KEY)throw Error('Missing ELEVENLABS_API_KEY in .env')
  makeServer(new ElevenLabsClient(),localStore()).listen(8787,'127.0.0.1',()=>console.log('Zenisen → http://127.0.0.1:8787'))
}
