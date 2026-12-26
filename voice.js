// Voice turns are grounded in the selected demo profile. No transcript is executable.
const notes = new Map()
function stripAssistant(text){
  const name=assistant.current.name.toLowerCase()
  const words=text.trim().replace(/^hey[, ]+/i,'')
  for(const prefix of [name,'reginald','giles','rapport','alistair']){
    if(words.toLowerCase().startsWith(prefix)&&/^[, :]/.test(words.slice(prefix.length)))
      return words.slice(prefix.length).replace(/^[, :]+/,'')
  }
  return text.trim()
}
function answer(text, selected) {
  text=stripAssistant(text)
  const matches = people.flatMap(([name], i) =>
    new RegExp('\\b'+name.split(' ')[0]+'\\b','i').test(text) ? [i] : [])
  if(matches.length>1)return {i:selected,reply:'Please ask about one person at a time.'}
  const i=matches[0]??selected
  const [name,org,,,event,action,context]=people[i]
  const off=quiet||state[i]?.privateOff
  const saved=notes.get(i)||[]
  const input=text
  if(typeof demoBrief==='function'&&/\b(elevator|quickly|hallway|executive)\b/i.test(input)){
    return {i,reply:demoBrief(i,/executive/i.test(input)?60:/hallway/i.test(input)?30:15)}
  }
  const note=input.match(/^(?:please )?(?:remember(?! me\b)|(?:add |take |make |save )?(?:a )?note|remind me)(?: that)?[,: ]+(.+)/i)
  const ask=/^(?:what|when|who|how|why|tell|read|give|can|could|brief|prepare|summarize|help|any|and|draft|suggest|play|repeat)\b/i.test(input)
  if(!input || /^\[.*\]$/.test(input))return {i,reply:'I missed that. Please try again.'}
  if(off)return {i,reply:name+', '+org+'. Work-only mode is on. Personal notes and drafts are hidden.'}
  if(note||!ask){
    const draft=note?.[1]||input
    return {i,draft,reply:'I heard a note for '+name+'. Review it before saving.'}
  }
  if(/\b(notes?|promis\w*|commitments?|follow.up|owe)\b/i.test(input))
    return {i,reply:name+'. '+(saved.length?saved.slice(-2).join('. '):'No session notes yet. '+context)}
  if(/\b(say|opener|draft|message|start|introduce|greet)\b/i.test(input))
    return {i,reply:'You could say, '+people[i][8+(state[i]?.tone??(i===1?2:1))]}
  return {i,reply:name+', '+org+'. '+context+' '+action+(saved.length?' Latest note: '+saved.at(-1):'')}
}
function setupVoice(){
  const dialog=$('voice'),who=$('who'),mic=$('mic'),player=$('player')
  let ticket=0, recorder, timer, request, audioURL
  const current=()=>Number(who.value)
  function phase(value){
    for(const key of ['voiceWave','barWave']){
      if(value)$(key).dataset.phase=value
      else delete $(key).dataset.phase
    }
  }
  player.onplaying=()=>phase('speaking')
  player.onpause=player.onended=()=>phase()
  const status=s=>{
    $('voiceState').textContent=s
    phase(s.startsWith('Listening')?'listening':/Transcribing|Preparing/.test(s)?'thinking':null)
  }
  function memory(){
    const hidden=globalThis.inPersonal?.()||quiet||state[current()]?.privateOff
    const lines=notes.get(current())||[]
    $('memory').textContent=hidden?'Work-only mode':lines.join(' · ')||'No saved notes.'
    $('forget').disabled=hidden||!lines.length
  }
  function controls(busy){
    who.disabled=busy||!$('review').hidden
    mic.disabled=who.disabled
    $('readBrief').disabled=who.disabled
    $('cancelTurn').hidden=!busy
  }
  function stopTracks(rec){rec?.stream.getTracks().forEach(t=>t.stop())}
  function resetTurn(){
    assistant.stop()
    ticket++
    clearTimeout(timer)
    request?.abort()
    if(recorder?.state==='recording')recorder.stop()
    stopTracks(recorder)
    recorder=null
    player.pause()
    player.removeAttribute('src')
    if(audioURL)URL.revokeObjectURL(audioURL)
    player.hidden=true
    mic.className=''
    mic.textContent='● Start talking'
    $('review').hidden=$('reply').hidden=true
    $('note').value=$('heard').textContent=$('reply').textContent=''
    controls(false)
    status('')
    memory()
  }
  globalThis.clearVoice=()=>{notes.clear();resetTurn()}
  let capture,spoken
  globalThis.openVoice=(receive=null,brief=null)=>{
    const personal=globalThis.inPersonal?.()
    $('who').replaceChildren()
    if(!personal)people.forEach(([name],i)=>who.add(new Option(name,i)))
    $('chatStart').hidden=!!(spoken||quiet||receive&&receive!==personalRequest)
    capture=receive
    spoken=brief
    for(const key of ['aboutWho','examples','sessionNotes','readBrief'])$(key).hidden=!!(capture||spoken)
    $('sessionNotes').hidden=!!(capture||spoken||quiet)
    $('examples').textContent=personal?'':'Try “'+assistant.current.name+', Jordan Bell, quickly”, “What should I say?” or “Remember that I promised a proposal Friday.”'
    $('voiceHelp').textContent=receive&&receive!==personalRequest?'Dictate a short message.':spoken?'':personal&&capture?'Say “Brief me on” and a saved first name, or dictate new details for review.':''
    mic.hidden=!!spoken
    $('voiceTitle').textContent=capture?(personal?'Talk to '+assistant.current.name:'Dictate details'):spoken?'Your briefing':'Talk to '+assistant.current.name
    who.value=String(id)
    resetTurn()
    dialog.showModal()
    if(spoken)processTurn(ticket)
    if(location.protocol==='file:')status('Start the local server with npm start and open http://127.0.0.1:8787.')
  }
  async function post(route,body,type){
    request=new AbortController()
    const res=await fetch('/voice/'+route,{method:'POST',body,signal:request.signal,
      headers:{'Content-Type':type,'X-Rapport':'voice',...(route==='say'?{'X-Zenisen-Voice':assistant.current.voice}:{})}})
    if(!res.ok)throw Error(res.status===502||res.status===429?await res.text():'Check the Zenisen server and recording format.')
    return res
  }
  async function processTurn(token,blob){
    controls(true)
    try{
      let text='Brief me'
      if(blob){
        status('Transcribing…')
        text=await (await post('hear',blob,blob.type)).text()
        if(token!==ticket)return
        $('heard').textContent='You: '+text
      }
      if(capture){
        if(!text.trim())return status('Nothing heard. Try again.')
        dialog.close()
        capture(text)
        return
      }
      const result=spoken?{i:current(),reply:spoken}:answer(text,current())
      who.value=String(result.i)
      memory()
      if(result.draft){
        $('review').hidden=false
        $('target').textContent=people[result.i][0]
        $('note').value=result.draft
      }
      const reply=result.reply.slice(0,800)
      $('reply').textContent=reply
      $('reply').hidden=false
      if(assistant.current.voice.startsWith('local:')){
        status('')
        return assistant.speak(reply,assistant.current.voice,status)
      }
      status('Preparing audio…')
      const sound=await (await post('say',reply,'text/plain')).blob()
      if(token!==ticket)return
      player.src=audioURL=URL.createObjectURL(sound)
      player.hidden=false
      status('')
      try{await player.play()}catch{if(token===ticket)status('Press play to hear the reply.')}
    }catch(err){if(token===ticket)status(err.message)}
    finally{if(token===ticket)controls(false)}
  }
  mic.onclick=async()=>{
    if(recorder?.state==='recording'){recorder.stop();return}
    resetTurn()
    const token=ticket
    controls(true)
    status('Requesting microphone…')
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(token!==ticket){stream.getTracks().forEach(t=>t.stop());return}
      const mimeType=['audio/webm','audio/mp4','audio/ogg'].find(t=>MediaRecorder.isTypeSupported(t))
      if(!mimeType)throw Error()
      const rec=recorder=new MediaRecorder(stream,{mimeType})
      const chunks=[]
      rec.ondataavailable=e=>chunks.push(e.data)
      rec.onerror=()=>{if(token===ticket){resetTurn();status('Recording failed. Try again.')}}
      rec.onstop=()=>{
        stopTracks(rec)
        if(token!==ticket)return
        clearTimeout(timer)
        recorder=null
        mic.textContent='● Start talking'
        mic.className=''
        processTurn(token,new Blob(chunks,{type:mimeType}))
      }
      rec.start()
      mic.disabled=false
      mic.className='recording'
      mic.textContent='■ Stop & submit'
      status('Listening · up to 30 seconds')
      timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},30000)
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      if(token===ticket){resetTurn();status('Allow microphone access in a current browser on the local server.')}
    }
  }
  $('readBrief').onclick=()=>{resetTurn();processTurn(ticket)}
  $('keepNote').onclick=()=>{
    if(!$('note').value.trim())return
    dialog.close()
    openBook({name:people[current()][0],role:people[current()][1],notes:$('note').value})
  }
  $('saveNote').onclick=()=>{
    const note=$('note').value.trim()
    if(!note||note.length>450)return status('Use 1 to 450 characters.')
    const i=current()
    notes.set(i,[...(notes.get(i)||[]),note])
    resetTurn()
    status('Saved for '+people[i][0]+' until refresh or reset.')
  }
  $('forget').onclick=()=>{notes.delete(current());resetTurn();status('Notes cleared.')}
  $('discard').onclick=$('cancelTurn').onclick=who.onchange=resetTurn
  $('closeVoice').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    resetTurn()
    $('who').replaceChildren()
    $('memory').textContent=''
    $('examples').textContent=''
    spoken=capture=null
  }
  window.addEventListener('pagehide',resetTurn)
}
if(typeof window!=='undefined')setupVoice()
