const $=id=>document.getElementById(id)
// Each example pairs a shared detail and its source with three possible openers.
const people=[
['Elena Torres','CFO · Juniper','In passing','First place in soccer','“Elena! First place! How did your daughter’s team celebrate?”','Give her a moment to tell the story.','Last week Elena told you her daughter’s team was one win away. This morning she shared the result. Save the budget pitch for your meeting.','Shared by Elena · Team chat','Congratulations to your daughter’s team on taking first place. How was the match?','Elena! First place! How did your daughter’s team celebrate?','First place! Who lost their voice first, you or the coach?'],

['David Brooks','Summit Logistics','Cowboys Mode','Playoff update','The Cowboys have been eliminated from playoff contention.','Send condolences.','David enjoys friendly football banter. Ask about the pilot rollout at the next account review.','Demo sports feed · David opted in to banter','Hope you’re doing well. Looking forward to our pilot review.','I saw the Cowboys news. How are you holding up?','My annual condolences. Same time next year? 🏈'],
['Jennifer Park','Atlas Freight','Overdue','Pricing comparison','You promised a pricing comparison last Thursday.','Confirm the numbers before sharing.','Compare annual and monthly plans. Finance still needs to confirm the discount.','Call notes · Thursday deadline','I owe you the pricing comparison. I’m verifying the discount and will confirm timing today.','Thanks for your patience on pricing. I’m double-checking the discount.','I’m giving the numbers one last workout. Thanks for bearing with me!'],
['Sarah Chen','Harbor Labs','Friday','Graduation','Sarah’s daughter graduates on Friday.','Send a personal note.','Sarah shared this milestone and welcomed a note. Save the renewal discussion for next week.','Personal note · Shared with permission','Congratulations to your family on Friday’s graduation.','Congratulations to your daughter! Hope you all have a wonderful Friday.','Time to cheer loudly and take far too many photos. Congratulations!'],
['Michael Reed','Pine Works','Gift review','Gifting policy','Michael’s favorite whisky is back in stock.','Check the account’s gift rules.','Partner anniversary coming up. This account prohibits alcohol and limits gifts to $25. Dietary details stay private.','Demo inventory · Account policy','Thank you for another year of partnership.','It’s been a pleasure working with you this year. Thank you!','Another year of teamwork and remarkably few meetings about meetings. Thank you!'],
['Robert Ellis','Fieldstone','47 days','Reconnect','It’s been 47 days since your last conversation.','Ask how the migration went.','Robert planned to move three teams to the new platform. Ask what worked before proposing more seats.','CRM activity · Demo snapshot','How did the three-team migration go? I’d welcome your feedback.','How did the move go for your three teams? Anything I can help with?','Did all three teams make the move in one piece? Happy to help with any loose ends.'],
['Maya Lin','Design mentor','Career','Portfolio feedback','Your mentor had one question about your portfolio.','Show her what changed.','Maya asked who actually uses your project. You rewrote the opening around a customer story.','Mentoring session · Last Tuesday','I revised the introduction based on your question. Could I share the new version?','Maya, you asked who this helps. I rewrote the first page around one customer. Can I show you?','I finally retired my wall of jargon. Want to see the new opening?'],
['Jordan Bell','Managing partner','Quick tip','Gift search','The blue scarf Jordan mentioned is back in stock.','Pass along the tip without buying anything.','Jordan asked for a heads-up if you spotted the scarf his wife liked. The downtown store listed it this morning.','Conversation with Jordan · Sample store listing','The downtown Nordstrom listed the scarf you mentioned this morning. You may want to call first.','Jordan, I spotted that blue scarf you were looking for at Nordstrom downtown. Hope it’s still there!','Scarf alert! Downtown Nordstrom just listed the blue one. Fingers crossed!']]
// These sample commitments remain open even after a draft is approved.
const demoPromises=new Set(['Jennifer Park','Jordan Bell'])
let demoFilter='', quiet=false
let view=0,id=0,state={},log=[],query=''
const tabs=['Briefing','People','Activity','Why Alistair']
function resetDemo(){demoFilter='';globalThis.clearVoice?.();state={};log=[];id=view=0;query='';render()}
function go(n){demoFilter='';view=n;query='';render()}
function rec(){return state[id]??={tone:id===1?2:1,status:'',draft:null,privateOff:false}}
function record(action){log.unshift([people[id][0],action,new Date().toLocaleTimeString()])}
function choose(i){if(!visibleDemo(i)){demoFilter='';query=''}id=i;render();if(innerWidth<=800)$('detail').scrollIntoView({behavior:'smooth'})}
function visibleDemo(i){
  return (!demoFilter||(state[i]?.status||'Review')===demoFilter)&&
    people[i].slice(0,2).join(' ').toLowerCase().includes(query)
}
function list(){
globalThis.refreshBar?.()
$('list').innerHTML=people.map(([name,org,tag,event],i)=>visibleDemo(i)?'<button class="person '+(id===i?'active':'')+'" onclick="choose('+i+')"><span class=avatar>'+name.split(' ').map(a=>a[0]).join('')+'</span><span><b>'+name+'</b><small>'+org+' · '+(quiet||state[i]?.privateOff?'Work check-in':event)+'</small></span><em>'+(state[i]?.status||(state[i]?.privateOff?'Review':tag))+'</em></button>':'').join('')||'<p>No matching contacts.</p>'
}
function changeTone(n){let r=rec();if(r.status==='Approved')record('Approval cleared by tone change');r.tone=n;r.draft=null;r.status='';render()}
function edit(){if(demoFilter&&demoFilter!=='Review')demoFilter='';let r=rec();if(r.status==='Approved')record('Approval cleared by edit');r.draft=$('draft').value;r.status='';$('copy').disabled=true;$('approve').textContent='Approve draft';$('approve').disabled=!r.draft.trim();$('msg').textContent='Edited · Approval required';list()}
function act(status){let r=rec();if(status==='Approved'&&!$('draft').value.trim())return;r.draft=$('draft').value;r.status=status;record(status+' · '+$('tone').value);render()}
function privacy(){let r=rec();r.privateOff=!r.privateOff;r.status='';r.draft=null;record(r.privateOff?'Personal details hidden':'Personal details restored');render()}
async function copyDraft(){if(rec().status!=='Approved')return;try{await navigator.clipboard.writeText($('draft').value);$('msg').textContent='Copied. Nothing sent.'}catch{$('draft').select();$('msg').textContent='Use your device’s Copy command.'}}
function gift(){let a=['Blocked · Alcohol is prohibited.','Blocked · Food requires a separate dietary review.','Blocked · $32 exceeds the $25 limit.','Eligible · $18 stationery, subject to human review.'][$('gift').selectedIndex];$('result').textContent=a;record('Gift check · '+a)}
function render(){
if(globalThis.inPersonal?.())return
globalThis.refreshBar?.()
$('nav').innerHTML=tabs.map((t,i)=>'<button class="'+(view===i?'active':'')+'" onclick="go('+i+')">'+t+'</button>').join('')
if(view===3){
$('app').innerHTML=`<section class="intro wide"><div class=label>Why Alistair</div>
<h1>We’re all selling something.</h1>
<article><h2>A product. An idea. A chance to prove yourself.</h2>
<p>You’ve practiced your pitch. Then you run into the CFO on the way to coffee. You have ten seconds.</p>
<button onclick="quickBrief()">Elevator Mode · 15s</button><div class=hero><div class=label>Last week</div><b>“My daughter’s team is one win away from first place.”</b><p>This morning, she told the team they won.</p></div>
<h2>“How did they celebrate?”</h2>
<p>That’s the whole conversation. Let her tell you about the game. The budget proposal can wait.</p>
<p>When someone remembers a little thing you told them weeks ago, you know they were listening. That’s why I built Alistair.</p>
<button class=primary onclick="view=0;choose(0)">Try the hallway conversation →</button>
<h3>It started with 200 New Year’s cards.</h3>
<p>I kept names and little details in a spreadsheet. I wanted to remember when to add “Hugs to Frankie” at the end of a note. I still wanted to write the note myself.</p>
<p>Alistair is for anyone with a reason to follow up, from a job seeker thanking a mentor to a founder pitching an idea.</p>
<button onclick="view=0;choose(6)">Follow up with a mentor</button> <button onclick="view=0;choose(7)">Pass along a gift tip</button>
</article></section>`;return}
if(view===2){$('app').innerHTML='<section class="intro wide"><div class=label>Session history</div><h1>Activity</h1><article>'+(log.map(([n,a,t])=>'<p><small>'+t+'</small> · <b>'+n+'</b><br>'+a+'</p>').join('<hr>')||'No actions yet. Review a draft or check a gift to start.')+'</article></section>';return}
const match=people.findIndex((_,i)=>visibleDemo(i))
if(match>=0&&!visibleDemo(id))id=match
let p=people[id],r=rec(),off=quiet||r.privateOff,approved=r.status==='Approved'
$('app').innerHTML=`<div class=grid><section><h3 id=contacts>People to remember</h3>${view?'<input id=search aria-label="Search contacts" placeholder="Search name or company">':''}<div id=list></div></section>
<article id=detail><a class=jump href=#contacts>Choose a person ↓</a><div class=label>${p[1]} · Relationship brief</div><h2>${p[0]}</h2>
<button onclick="quickBrief()">Elevator Mode · 15s</button><div class=hero><div class=label>${off?'Work check-in':id===1?'🏈 Cowboys Mode':id===0?'By the coffee machine':p[2]}</div><b>${off?'Personal context is off.':p[4]}</b><p>${off?'Use a business-only check-in.':''+(id===1?'Suggested action: ':'')+p[5]}${!off&&id===1?'<br>Recurrence: Annually.':''}</p></div>
<p>${off?'Personal notes are excluded from this draft.':p[6]}</p><small>${off?'Account directory':p[7]}</small>
${id===4&&!off?'<details open><summary>Gift policy check</summary><select id=gift aria-label="Gift"><option>Whisky · $22</option><option>Cookies · $14</option><option>Notebook · $32</option><option>Stationery · $18</option></select> <button onclick="gift()">Check</button><p id=result role=status></p></details>':''}
<div class=row style="margin-top:20px"><b>In your own words</b><select id=tone aria-label="Tone" onchange="changeTone(this.selectedIndex)"><option>Professional</option><option>Friendly</option><option>Playful</option></select></div>
<textarea id=draft aria-label="Message draft" oninput="edit()"></textarea>
<div class=actions><button class=primary id=approve onclick="act('Approved')" ${approved?'disabled':''}>${approved?'Approved ✓':'Approve draft'}</button><button id=copy onclick="copyDraft()" ${approved?'':'disabled'}>Copy</button><button onclick="act('Tomorrow')">${id===1&&!off?'Too soon?':'Tomorrow'}</button></div>
<p role=status id=msg>${approved?'Approved for copying. Nothing sent.':r.status?'Set aside for tomorrow in this demo.':'Review required before copying.'}</p>
<button onclick="privacy()">${off?'Restore demo context':'Use work details only'}</button></article></div>`
$('tone').selectedIndex=r.tone;$('draft').value=r.draft??(off?['Could we find time to catch up?','How are things going with your team?','Ready for a quick catch-up?'][r.tone]:p[8+r.tone]);list()
$('approve').disabled=approved||!$('draft').value.trim();if(quiet){
  $('detail').innerHTML='<div class=label>Discretion on</div><h2>'+p[0]+'</h2><p>'+p[1]+'</p><p>Personal details and drafts are hidden.</p><button onclick="quickBrief()">Quick brief</button>'
}
if(match<0)$('detail').innerHTML='<h2>No matching people</h2><button onclick="go(0)">Show all</button>'
if(view){$('search').value=query;$('search').oninput=e=>{query=e.target.value.toLowerCase();render();$('search').focus()}}
}
render()
