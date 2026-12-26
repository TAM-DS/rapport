// Estimates use about two spoken words per second. Short briefs need no padding.
function shorten(text,seconds){
  const words=text.trim().split(/\s+/)
  const n=2*seconds
  return (words.length>n?words.slice(0,n).join(' ')+'…':text).slice(0,800)
}
function welcome(now,name,attention,tasks,football=false){
  const time=now.getHours()<12?'morning':now.getHours()<18?'afternoon':'evening'
  return 'Good '+time+(name?', '+name:'')+". I’m "+assistant.current.name+". "+
    (attention?attention+(attention===1?' relationship needs':' relationships need')+' your attention. ':'You’re all caught up. ')+
    (tasks?tasks+(tasks===1?' outstanding commitment. ':' outstanding commitments. '):'No outstanding commitments. ')+
    (football?'And one football-related condolence. ':'')+assistant.ending
}
const shortDemo=[
  'Her daughter’s team took first place. Ask how they celebrated. Save the budget proposal for your meeting.',
  'The Cowboys missed the playoffs. Friendly banter is welcome. Ask about the pilot rollout at your next review.',
  'You owe her a pricing comparison. Confirm the discount with finance before you send it.',
  'Her daughter graduates Friday. Send congratulations. The renewal can wait until next week.',
  'The anniversary is coming up. No alcohol. Stay under twenty-five dollars and check gift policy.',
  'It’s been forty-seven days. Ask how his three-team migration went before discussing more seats.',
  'She asked who uses your project. Show her the revised opening about one customer.',
  'He asked about a blue scarf for his wife. Downtown Nordstrom listed it this morning. Suggest calling first.'
]
function demoBrief(i,seconds){
  const p=people[i]
  const title=p[0]+', '+p[1]+'. '
  if(quiet||state[i]?.privateOff)return title+'Personal context is hidden.'
  const tone=state[i]?.tone??(i===1?2:1)
  const opener=i===1&&tone===2?'Shall I retrieve last year’s condolences, or would you prefer something original?':p[8+tone]
  const body=seconds===15?shortDemo[i]:seconds===30?shortDemo[i]+' Try asking: '+opener:
    p[4]+' '+p[6]+' '+p[5]+' You could say: '+opener+' '+(notes.get(i)?.at(-1)||'')
  return shorten(title+body,seconds)
}
function personalBrief(r,seconds){
  if(quiet)return 'You have selected a saved contact. Details are hidden while discretion is on.'
  const due=r.promise?'Follow up'+(r.due?' by '+r.due:'')+': '+r.promise:''
  return shorten([r.name,r.role,due,r.notes,seconds===60&&r.birthday?'Birthday: '+r.birthday:''].filter(Boolean).join('. '),seconds)
}

let mine=false, snapshot4=null, chosen='', privateFilter='', loadVersion=0
const preference={
  get(key){try{return localStorage.getItem('rapport-'+key)}catch{return null}},
  set(key,value){try{localStorage.setItem('rapport-'+key,value)}catch{}}
}
function inPersonal(){return mine}
const saved=()=>snapshot4?.rows||[]
const dueIds=()=>new Set((snapshot4?.alerts||[]).filter(a=>a.day&&a.day<=addressBook.day()).map(a=>a.id))
function matchesPrivate(r){
  if(privateFilter==='Due')return dueIds().has(r.id)
  if(privateFilter==='Commitments')return !!r.promise
  return true
}
function elm(tag,text,cls){
  const e=document.createElement(tag)
  e.textContent=text
  if(cls)e.className=cls
  return e
}
function action4(title,fn,cls){
  const b=elm('button',title,cls)
  b.onclick=fn
  return b
}
function refreshBar(){
  const groups=mine?
    [['','All',saved().length],['Due','Due',dueIds().size],['Commitments','Commitments',saved().filter(r=>r.promise).length]]:
    [['Review','Awaiting review'],['Tomorrow','Tomorrow'],['Approved','Approved']].map(([key,label])=>
      [key,label,people.filter((_,i)=>(state[i]?.status||'Review')===key).length])
  $('filters').replaceChildren(...groups.map(([key,label,n])=>{
    const pressed=(mine?privateFilter:demoFilter)===key
    const btn=action4(n+' '+label,()=>{
      if(mine){privateFilter=pressed?'':key;drawPersonal()}
      else{demoFilter=pressed?'':key;query='';view=0;render()}
    })
    btn.setAttribute('aria-pressed',String(pressed))
    return btn
  }))
  $('dayTitle').textContent='Your '+new Date().toLocaleDateString('en-US',{weekday:'long'})+' Briefing'
  $('hello').disabled=$('talk').disabled=mine&&!snapshot4
  $('scope').textContent=mine?'Local contacts · Stored on this computer':'Eight fictional contacts · Demo changes clear on refresh'
  $('bookOpen').hidden=!mine||quiet
  $('reset').hidden=mine
  $('nav').hidden=mine
}
function greeting(){
  const waiting=i=>!state[i]?.status
  const count=mine?dueIds().size:people.filter((_,i)=>waiting(i)).length
  // Two demo promises: Jennifer’s pricing and Jordan’s requested stock update.
  const tasks=mine?saved().filter(r=>r.promise).length:people.filter(p=>demoPromises.has(p[0])).length
  const name=quiet?'':preference.get(mine?'personalName':'name')??(mine?'':'Tracy')
  return welcome(new Date(),name,count,tasks,!mine&&!quiet&&!state[1]?.privateOff&&waiting(1))
}
function quickBrief(seconds=15,contact=null){
  const row=contact||saved().find(r=>r.id===chosen)
  if(mine&&!row)return
  $('length').value=String(seconds)
  const update=()=>{
    const n=Number($('length').value)
    $('preview').textContent=mine?personalBrief(row,n):demoBrief(id,n)
  }
  $('length').onchange=update
  update()
  $('playQuick').onclick=()=>openVoice(null,$('preview').textContent)
  $('quick').showModal()
}
function drawPersonal(){
  refreshBar()
  const rows=saved().filter(matchesPrivate)
  const active=rows.find(r=>r.id===chosen)||rows[0]
  chosen=active?.id||''
  $('app').innerHTML='<div class=grid><section><div class=row><h3>People to remember</h3></div><div id=personalList></div></section><article id=detail></article></div>'
  const panel=$('detail')
  if(!quiet)$('personalList').previousElementSibling.append(action4('+ New contact',()=>openBook({})))
  if(!active){
    panel.append(elm('h2',privateFilter?'Nothing in this filter':'Your personal briefing'),
      elm('p',privateFilter?'Choose All to see your contacts.':quiet?'Turn off discretion to add a contact.':'Add someone by voice or type their details. Only approved contacts appear here.'))
    return
  }
  for(const r of rows){
    const button=action4('',()=>{chosen=r.id;drawPersonal();if(innerWidth<=800)$('detail').scrollIntoView()},'person'+(r===active?' active':''))
    const name=elm('span',r.name)
    name.append(elm('small',quiet?'Details hidden':r.role))
    button.append(elm('span',r.name.slice(0,1).toUpperCase(),'avatar'),name,
      elm('em',dueIds().has(r.id)?'Due':r.promise?'Follow-up':'Saved'))
    $('personalList').append(button)
  }
  panel.append(elm('div','My Workspace','label'),elm('h2',active.name))
  if(quiet){panel.append(elm('p','Discretion is on. Contact details and audio previews are hidden.'));return}
  panel.append(elm('p',active.role),action4('Elevator Mode · 15s',()=>quickBrief(),'primary'))
  const summary=elm('div','','hero')
  summary.append(elm('div','Next commitment','label'),elm('b',active.promise||'No open commitment'),elm('span',active.due))
  panel.append(summary,elm('p',active.notes))
  if(active.birthday)panel.append(elm('p','Birthday · '+active.birthday))
  panel.append(action4('Review contact',()=>openBook(active)))
}
async function reloadPersonal(){
  if(!mine)return
  const ticket=++loadVersion
  try{
    const next=await addressBook.call('list')
    if(!mine||ticket!==loadVersion)return
    snapshot4=next
    drawPersonal()
  }catch{
    if(!mine||ticket!==loadVersion)return
    snapshot4=null
    refreshBar()
    $('app').textContent='My Workspace needs the local server. Run npm start and open http://127.0.0.1:8787.'
  }
}
function switchSpace(value){
  mine=value==='mine'
  $('space').value=mine?'mine':'demo'
  preference.set('space',$('space').value)
  loadVersion++
  chosen=privateFilter=demoFilter=query=''
  snapshot4=null
  view=0
  $('app').replaceChildren()
  $('quick').close()
  $('playQuick').onclick=null
  $('preview').textContent=''
  $('length').onchange=null
  if(mine){$('nav').replaceChildren();refreshBar();reloadPersonal()}
  else render()
}
function personalRequest(text){
  text=stripAssistant(text)
  const matches=saved().filter(r=>text.toLowerCase().split(/[^\p{L}\p{N}'-]+/u).includes(r.name.toLowerCase().split(' ')[0]))
  if(/\b(brief|elevator|quickly|hallway|executive)\b/i.test(text)){
    if(matches.length!==1){alert('Choose one saved contact and tap Elevator Mode, or say a unique first name.');return}
    quickBrief(/executive/i.test(text)?60:/hallway/i.test(text)?30:15,matches[0])
  }else openBook({transcript:text})
}
function startWorkspace(){
  for(const key of ['voiceWave','barWave']){
    for(const [i,h] of [5,11,18,10,21,15,6].entries()){
      const line=elm('i','')
      line.style.setProperty('--h',h+'px')
      line.style.setProperty('--d',(-i*.11)+'s')
      $(key).append(line)
    }
  }
  $('space').onchange=e=>switchSpace(e.target.value)
  $('hello').onclick=()=>openVoice(null,greeting())
  $('talk').onclick=()=>{
    if(mine){
      if(!snapshot4)return
      if(quiet)return openVoice(null,greeting())
      openVoice(personalRequest)
    }else openVoice()
  }
  $('quiet').checked=quiet=preference.get('quiet')==='1'
  $('quiet').onchange=e=>{
    quiet=e.target.checked
    preference.set('quiet',quiet?'1':'0')
    if(mine&&snapshot4)drawPersonal()
    else if(mine)reloadPersonal()
    else render()
  }
  $('setName').onclick=()=>{
    const name=prompt('How should '+assistant.current.name+' address you? This name stays in this browser and is included in audio requests. Leave blank to omit.',preference.get(mine?'personalName':'name')??(mine?'':'Tracy'))
    if(name!==null)preference.set(mine?'personalName':'name',name.trim().slice(0,40))
  }
  $('quick').onclose=()=>{
    $('preview').textContent=''
    $('length').onchange=null
    $('playQuick').onclick=null
  }
  switchSpace(preference.get('space'))
}
if(typeof window!=='undefined')startWorkspace()
