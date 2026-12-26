'use strict'
;(()=>{
  const panel=$('conversation'),scope=$('scopeAI'),box=$('contextText'),question=$('question')
  let turns=[], choices=[], generation=0, pending, enabled=false
  const hints={
    Ask:'Who should I follow up with first, and why?',
    Brief:'Give me a 30-second meeting brief and a natural opener.',
    Rehearse:'Play a skeptical CFO. Ask me one question about my proposal.'
  }
  const notice=text=>{$('chatError').textContent=text}
  function controls(busy){
    for(const id of ['chatMic','sendChat','purpose','chatTone','scopeAI','contextText','question','autoTurn','replay'])
      $(id).disabled=busy
    $('sendChat').disabled=busy||!enabled
    $('chatMic').disabled=busy||!enabled
    $('sendChat').textContent=busy?'Thinking…':'Ask '+assistant.current.name
  }
  async function updateUsage(){
    const key=generation
    try{
      const data=await addressBook.call('usage')
      if(!panel.open||key!==generation)return
      enabled=data.enabled
      const dollars=n=>'$'+n.toFixed(5).replace(/0{1,3}$/,'')
      $('usage').textContent='OpenAI today (UTC) · '+(data.inputs+data.outputs).toLocaleString()+
        ' tokens · '+dollars(data.estimate)+' estimated of '+dollars(data.limit)+
        (data.held?' · '+dollars(data.held)+' reserved':'')+' · ElevenLabs separate'
      if(!enabled)notice('Add OPENAI_API_KEY to your private .env and restart Zenisen. Guided voice still works.')
    }catch{
      if(key===generation)notice('Start the updated local server and reopen this window.')
    }finally{if(key===generation&&!pending)controls(false)}
  }
  function wipe(){
    generation++
    pending?.abort()
    pending=null
    turns=[]
    $('thread').replaceChildren()
    $('replay').hidden=true
    $('autoTurn').checked=false
    notice('')
    controls(false)
  }
  function replaceContext(){
    wipe()
    const c=choices[scope.selectedIndex]
    box.value=c?.text||''
    $('inspect').open=!!box.value
    $('inspect').hidden=!box.value
    $('contextSummary').textContent='Review shared text'+(c?.limited?' · first entries only':'')
    updateUsage()
  }
  function setChoices(i){
    choices=[{name:'No contact data',text:''}]
    const personal=inPersonal()
    if(!quiet){
      if(personal){
        const row=saved().find(r=>r.id===chosen)
        if(row)choices.push({name:row.name,text:[row.name,row.role,row.promise,row.due,row.notes].filter(Boolean).join('\n')})
      }else{
        const p=people[i]
        if(p&&!state[i]?.privateOff)choices.push({name:p[0],text:[p[0],p[1],p[4],p[5],p[6]].join('\n')})
      }
      const work=personal?saved().filter(r=>r.promise).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))
        .map(r=>[r.name,r.promise,r.due||'unscheduled'].join(' · ')):
        people.filter((p,j)=>demoPromises.has(p[0])&&!state[j]?.privateOff).map(p=>p[0]+' · '+p[4]+' '+p[6])
      if(work.length){
        const lines=[]
        for(const item of work){
          if([...lines,item].join('\n').length>4800)break
          lines.push(item)
        }
        choices.push({name:'Open commitments ('+lines.length+' of '+work.length+')',text:lines.join('\n'),limited:lines.length<work.length})
      }
    }
    scope.replaceChildren(...choices.map((c,j)=>new Option(c.name,j)))
    scope.selectedIndex=personal?0:choices.findIndex(c=>c.name===people[i]?.[0])>0?1:0
    replaceContext()
  }
  function draw(){
    $('thread').replaceChildren()
    for(const item of turns){
      for(const [key,cls] of [['question','userText'],['reply','response']]){
        const node=document.createElement('div')
        node.className='turn '+cls
        node.textContent=item[key]
        $('thread').append(node)
      }
    }
    $('thread').scrollTop=$('thread').scrollHeight
    $('replay').hidden=!turns.length
  }
  function playback(){
    if(turns.length&&!quiet)openVoice(null,turns.at(-1).reply)
  }
  async function ask(play=false){
    const text=question.value.trim()
    if(!enabled||pending)return
    if(!text||text.length>1200)return notice('Ask a question of up to 1,200 characters.')
    const key=generation
    controls(true)
    notice('')
    pending=new AbortController()
    try{
      const res=await fetch('/memory',{method:'POST',signal:pending.signal,
        headers:{'Content-Type':'application/json','X-Rapport':'memory'},
        body:JSON.stringify({action:'ask',confirmed:true,today:addressBook.day(),
          assistantName:assistant.current.name,mode:$('purpose').value,tone:$('chatTone').value,question:text,history:turns,context:box.value})})
      if(!res.ok)throw Error(await res.text()||'Request declined. Try a shorter question.')
      const {reply}=await res.json()
      if(key!==generation)return
      turns=[...turns,{question:text,reply}].slice(-3)
      question.value=''
      draw()
      $('inspect').open=false
      if(play)playback()
    }catch(e){
      if(key===generation)notice(e.message)
    }finally{
      if(key===generation){
        pending=null
        controls(false)
        updateUsage()
      }
    }
  }
  $('chatStart').onclick=()=>{
    if(quiet)return
    const i=Number($('who').value)
    $('voice').close()
    enabled=false
    $('usage').textContent='Checking daily budget…'
    $('purpose').value='Ask'
    $('chatTone').value=assistant.current.personality
    question.placeholder=hints.Ask
    panel.showModal()
    setChoices(i)
  }
  $('chatMic').onclick=()=>openVoice(text=>{
    question.value=text
    if($('autoTurn').checked)ask(true)
  })
  $('sendChat').onclick=()=>ask()
  $('clearChat').onclick=()=>{wipe();question.value='';updateUsage()}
  $('replay').onclick=playback
  $('purpose').onchange=()=>{question.placeholder=hints[$('purpose').value]}
  scope.onchange=replaceContext
  box.oninput=()=>{wipe();if(!enabled)updateUsage()}
  $('endChat').onclick=()=>panel.close()
  panel.onclose=()=>{
    wipe()
    choices=[]
    scope.replaceChildren()
    question.value=box.value=''
    $('usage').textContent=''
  }
})()
