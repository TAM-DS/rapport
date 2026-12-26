// Preferences belong to this browser. The hosted demo uses only local device voices.
const assistant = (() => {
  const el = id => document.getElementById(id)
  const full = !!el('talk')
  const synth = window.speechSynthesis
  const key = 'zenisen.assistant.v1'
  const defaults = {name:'Reginald', personality:'Friendly', voice:full?'default':''}
  const validName = s => typeof s==='string' && s.length<=24 && /^\p{L}[\p{L}\p{M}'’ -]*$/u.test(s)
  const endings = new Map([
    ['Friendly','Shall we begin?'],
    ['Professional','Let’s review your priorities.'],
    ['Playful','Shall we make someone’s day?']
  ])
  let profile = {...defaults}
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if(validName(saved?.name) && endings.has(saved.personality) && typeof saved.voice==='string')
      profile = saved
  } catch {}
  const dialog = el('personalize')
  const accent = el('accent')
  const voice = el('voiceChoice')
  const message = s => el('assistantStatus').textContent=s
  const deviceVoices = () => (synth?.getVoices()||[]).filter(v=>v.localService && /^en[-_]/i.test(v.lang))
  const deviceKey = v => 'local:'+v.voiceURI
  let cloud=[], preview, audio, playing=false
  function stop(){
    preview?.abort()
    if(audio){ audio.pause(); URL.revokeObjectURL(audio.src); audio=null }
    if(playing){ synth.cancel(); playing=false }
  }
  function speak(text,id,onError){
    const v = deviceVoices().find(v=>deviceKey(v)===id)
    if(!v) return onError('Voice unavailable. Choose an installed English voice in Assistant settings.')
    const line = new SpeechSynthesisUtterance(text)
    line.voice=v
    line.lang=v.lang
    line.onerror=()=>{if(playing) onError('Could not play this device voice. Try another voice.')}
    playing=true
    synth.speak(line)
  }
  const regions = {GB:'British',US:'American',AU:'Australian',IN:'Indian',IE:'Irish',ZA:'South African',CA:'Canadian',NZ:'New Zealand'}
  function choices(){
    const list = deviceVoices().map(v=>{
      const region=v.lang.split(/[-_]/)[1].toUpperCase()
      return {id:deviceKey(v),label:v.name+' · Device',accent:regions[region]||v.lang}
    })
    if(full) list.unshift({id:'default',label:'Original · ElevenLabs',accent:'British'},...cloud)
    return list
  }
  function populate(id,group){
    const list=choices()
    const accents=[...new Set(list.map(v=>v.accent))]
    accent.replaceChildren(...accents.map(a=>new Option(a,a)))
    accent.value=group||list.find(v=>v.id===id)?.accent||accents[0]||''
    const options=list.filter(v=>v.accent===accent.value)
    voice.replaceChildren(...options.map(v=>new Option(v.label,v.id)))
    if(options.some(v=>v.id===id)) voice.value=id
    else if(id){
      voice.add(new Option('Saved voice · reload voices',id))
      voice.value=id
    }
    if(!accents.length) accent.add(new Option('No local English accents',''))
    if(!options.length&&!id) voice.add(new Option('No installed English voices',''))
    sample()
  }
  function sample(){
    stop()
    const name=el('assistantName').value.trim()
    el('sampleLine').textContent='Good morning. I’m '+(name||defaults.name)+'. You have two commitments. '+endings.get(el('personality').value)
    el('hearSample').disabled=!choices().some(v=>v.id===voice.value)||!validName(name)
    message(!full&&!voice.value?'Install an English device voice to enable audio.':full&&voice.value&&!choices().some(v=>v.id===voice.value)?'Load voices to preview your saved selection.':'')
  }
  function fill(p){
    el('assistantName').value=p.name
    el('personality').value=p.personality
    populate(p.voice)
  }
  function update(){
    const name=profile.name
    el('assistantSettings').textContent='Assistant · '+name
    if(!full)window.refreshIntro?.()
    if(full){
      el('talkName').textContent=name
      el('quickTitle').textContent=name+'’s briefing'
      el('chatStart').textContent='Ask '+name+' · OpenAI'
      el('aiTitle').textContent=el('sendChat').textContent='Ask '+name
    }
  }
  el('assistantSettings').onclick=()=>{fill(profile);dialog.showModal()}
  dialog.onclose=stop
  el('cancelSettings').onclick=()=>dialog.close()
  el('restoreSettings').onclick=()=>fill(defaults)
  accent.onchange=()=>populate('',accent.value)
  voice.onchange=el('personality').onchange=el('assistantName').oninput=sample
  synth?.addEventListener('voiceschanged',()=>{if(dialog.open)populate(voice.value)})
  if(full) el('loadVoices').onclick=async()=>{
    const button=el('loadVoices')
    button.disabled=true
    message('Loading voices…')
    try{
      const res=await fetch('/voice/list',{method:'POST',headers:{'X-Rapport':'voice'}})
      if(!res.ok)throw Error()
      cloud=await res.json()
      populate(voice.value)
      message(cloud.length+' ElevenLabs voices loaded. Choose an accent to filter them.')
    }catch{message('Check ElevenLabs Voices read access. The original and device voices still work.')}
    finally{button.disabled=false}
  }
  el('hearSample').onclick=async()=>{
    stop()
    const line=el('sampleLine').textContent
    message('')
    if(voice.value.startsWith('local:'))return speak(line,voice.value,message)
    if(!full)return
    const request=preview=new AbortController()
    message('Preparing preview…')
    try{
      const res=await fetch('/voice/say',{method:'POST',body:line,signal:request.signal,
        headers:{'X-Rapport':'voice','X-Zenisen-Voice':voice.value}})
      if(!res.ok)throw Error()
      const blob=await res.blob()
      if(request.signal.aborted)return
      audio=new Audio(URL.createObjectURL(blob))
      await audio.play()
      message('')
    }catch{if(!request.signal.aborted)message('Unable to play this preview. Check the voice and your credits.')}
  }
  el('assistantForm').onsubmit=e=>{
    e.preventDefault()
    const name=el('assistantName').value.trim()
    if(!validName(name))return message('Start with a letter. Use letters, spaces, apostrophes or hyphens.')
    profile={name,voice:voice.value,personality:el('personality').value}
    update()
    try{localStorage.setItem(key,JSON.stringify(profile))}
    catch{alert('Saved for this session only. Browser storage is unavailable.')}
    dialog.close()
  }
  update()
  return {get current(){return profile},get ending(){return endings.get(profile.personality)},stop,speak}
})()
