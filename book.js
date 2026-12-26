'use strict'
;(()=>{
  const book=$('book'),form=$('personForm'),directory=$('directory')
  const fields={name:'personName',role:'personRole',notes:'personNotes',birthday:'personBirthday',promise:'personPromise',due:'personDue'}
  let snapshot,editing,version=0
  function day(){
    const d=new Date()
    return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
  }
  async function call(action,data={}){
    const r=await fetch('/memory',{method:'POST',headers:{'Content-Type':'application/json','X-Rapport':'memory'},
      body:JSON.stringify({action,today:day(),...data})})
    if(!r.ok)throw Error(await r.text()||'Start Rapport with npm start.')
    return r.json()
  }
  function message(text){
    $('bookStatus').textContent=text
    if(text)book.scrollTop=0
  }
  function button(text,fn){
    const b=document.createElement('button')
    b.textContent=text
    b.onclick=fn
    return b
  }
  function entry(parent,text){
    const div=document.createElement('div')
    div.className='entry row'
    const label=document.createElement('span')
    label.textContent=text
    div.append(label)
    $(parent).append(div)
    return div
  }
  const identity=row=>({id:row?.id,version:row?.version,approved:true})
  function showRows(){
    const q=$('findPerson').value.toLowerCase()
    $('rows').replaceChildren()
    for(const r of snapshot.rows){
      if(!(r.name+' '+r.role).toLowerCase().includes(q))continue
      const line=entry('rows',[r.name,r.role].filter(Boolean).join(' · '))
      const controls=document.createElement('div')
      controls.append(button('Hear brief',()=>{
        const text=[r.name,r.role,r.promise,r.due,r.notes].filter(Boolean).join('. ').slice(0,800)
        if(confirm('Send this briefing to ElevenLabs for audio?\n\n'+text))openVoice(null,text)
      }),button('Review',()=>editPerson(r)))
      line.append(controls)
    }
    if(!$('rows').childElementCount)$('rows').textContent=q?'No matching contacts.':'Add your first contact above.'
  }
  function showList(){
    form.hidden=true
    directory.hidden=false
    $('alerts').replaceChildren()
    for(const a of snapshot.alerts){
      const r=snapshot.rows.find(x=>x.id===a.id)
      const date=!a.day?'Unscheduled':a.day===day()?'Today':a.day<day()?'Overdue · '+a.day:a.day
      const row=entry('alerts',date+' · '+r.name+' — '+a.label)
      if(a.task)row.append(button('Done',async()=>{
        if(!confirm('Complete this commitment and clear the follow-up?'))return
        try{await call('complete',identity(r));await load()}catch(e){message(e.message)}
      }))
    }
    if(!snapshot.alerts.length)$('alerts').textContent='No reminders yet.'
    $('historyList').replaceChildren()
    for(const e of snapshot.events){
      const person=snapshot.rows.find(r=>r.id===e.ref)
      entry('historyList',new Date(e.at).toLocaleString()+' · '+e.action+' · '+(person?.name||'Removed contact'))
    }
    showRows()
  }
  async function load(seed){
    const current=++version
    message('')
    try{
      const data=await call('list')
      if(version!==current)return
      snapshot=data
      $('bookOpen').textContent='My contacts'+(data.alerts.filter(a=>a.day&&a.day<=day()).length?' • Due':'')
      if(seed)editPerson(seed)
      else showList()
    }catch{message('Could not load contacts. Run npm start and open http://127.0.0.1:8787.')}
  }
  function editPerson(row={}){
    version++
    editing=row
    message('')
    form.reset()
    $('parse').disabled=!snapshot.ai
    $('aiHint').textContent=snapshot.ai?'Optional. Only the transcript goes to OpenAI when you click Suggest.':'Optional AI extraction needs OPENAI_API_KEY in .env. You can fill the fields manually.'
    for(const [key,el] of Object.entries(fields))$(el).value=row[key]||''
    $('deletePerson').hidden=!row.id
    $('formTitle').textContent=row.id?'Review contact':'New contact'
    directory.hidden=true
    form.hidden=false
    book.scrollTop=0
  }
  $('dictate').onclick=()=>openVoice(text=>{
    $('raw').value=[$('raw').value,text].filter(Boolean).join(' ')
  })
  $('append').onclick=()=>{
    const next=[$('personNotes').value,$('raw').value].filter(Boolean).join('\n')
    if(next.length>1200)return message('Shorten your notes to 1,200 characters.')
    $('personNotes').value=next
    $('consent').checked=false
    $('raw').value=''
  }
  $('parse').onclick=async()=>{
    const current=version
    if(!$('raw').value.trim())return message('Dictate or type a note first.')
    $('parse').disabled=true
    message('Preparing suggestions…')
    try{
      const data=await call('extract',{text:$('raw').value})
      if(current!==version)return
      for(const [key,el] of Object.entries(fields)){
        if(!$(el).value&&data[key])$(el).value=data[key]
      }
      $('consent').checked=false
      message('Only empty fields were filled. Check the name, dates and notes before saving.')
    }catch(e){if(version===current)message(e.message)}
    finally{if(version===current)$('parse').disabled=false}
  }
  form.oninput=e=>{if(e.target!==$('consent'))$('consent').checked=false}
  form.onsubmit=async e=>{
    e.preventDefault()
    const data=Object.fromEntries(Object.entries(fields).map(([k,el])=>[k,$(el).value.trim()]))
    if(!editing.id&&snapshot.rows.some(r=>r.name.toLowerCase()===data.name.toLowerCase())&&
       !confirm('A contact with this name exists. Save a separate contact?'))return
    $('savePerson').disabled=true
    try{
      await call('save',{...identity(editing),data,consent:$('consent').checked})
      $('findPerson').value=''
      form.reset()
      await load()
    }catch(e){message(e.message)}
    finally{$('savePerson').disabled=false}
  }
  $('deletePerson').onclick=async()=>{
    if(!confirm('Permanently delete this contact and their reminders?'))return
    try{await call('delete',identity(editing));form.reset();await load()}catch(e){message(e.message)}
  }
  $('cancelPerson').onclick=()=>{form.reset();load()}
  $('addPerson').onclick=()=>editPerson()
  $('findPerson').oninput=showRows
  $('bookClose').onclick=()=>book.close()
  book.onclose=()=>{
    version++
    form.reset()
    editing=snapshot=null
    for(const id of ['rows','alerts','historyList'])$(id).replaceChildren()
  }
  globalThis.openBook=seed=>{
    form.hidden=directory.hidden=true
    $('findPerson').value=''
    book.showModal()
    load(seed)
  }
  $('bookOpen').onclick=()=>openBook()
  if(location.protocol==='http:')call('list').then(data=>{
    if(data.alerts.some(a=>a.day&&a.day<=day()))$('bookOpen').textContent='My contacts • Due'
  }).catch(()=>{})
})()
