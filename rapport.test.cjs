const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const elements = {};
const context = vm.createContext({
  assistant:{current:{name:'Reginald'},ending:'Shall we begin?'},
  assert, innerWidth: 1200,
  document: {getElementById: id => elements[id] ??= {value:''}}
});
vm.runInContext(fs.readFileSync('app.js','utf8'), context);
vm.runInContext(`
assert.equal(people.length,8);
assert.match($('app').innerHTML,/first place/i);
for(let i=0;i<people.length;i++){
  choose(i);
  for(let n=0;n<3;n++){
    changeTone(n);
    assert.ok($('draft').value.length>10);
  }
}
choose(0);
act('Approved');
assert.equal(rec().status,'Approved');
$('draft').value='A changed greeting';
edit();
assert.equal(rec().status,'');
assert.ok($('copy').disabled);
privacy();
assert.doesNotMatch($('app').innerHTML + $('draft').value,/soccer|daughter/);
choose(1);
assert.match($('app').innerHTML,/Recurrence: Annually/);
act('Tomorrow');
assert.equal(rec().status,'Tomorrow');
choose(4);
for(let i=0;i<4;i++){
  $('gift').selectedIndex=i;
  gift();
  assert.ok($('result').textContent.startsWith(i===3?'Eligible':'Blocked'));
}
go(1);query='sarah';list();
assert.doesNotMatch($('list').innerHTML,/Brooks/);
go(2);go(3);
assert.match($('app').innerHTML,/Frankie/);
resetDemo();
assert.equal(log.length,0);
`, context);
console.log('Zenisen scenario tests passed');

for (const file of ['voice.js','workspace.js']) {
  vm.runInContext(fs.readFileSync(file,'utf8'),context)
}
vm.runInContext(`
assert.match(greeting(),/8 relationships need your attention. 2 outstanding commitments/)
assert.match(welcome(new Date(2027,0,4,9),'Tracy',8,2,true),/Good morning, Tracy/)
assert.match(answer('Reginald, Jordan Bell, quickly',0).reply,/scarf/)
for(const seconds of [15,30,60]){
  for(let i=0;i<people.length;i++)assert.ok(demoBrief(i,seconds).split(/\\s+/).length<=2*seconds)
}
state[0].status='Approved'
assert.match(greeting(),/7 relationships/)
demoFilter='Approved'
assert.ok(visibleDemo(0))
assert.ok(!visibleDemo(1))
mine=true
snapshot4={rows:[{id:'a',name:'Sam',promise:'Call later'}],alerts:[{id:'a',day:'2026-12-01'},{id:'a',day:'2026-12-01'}]}
globalThis.addressBook={day:()=>'2026-12-26'}
assert.match(greeting(),/1 relationship needs your attention. 1 outstanding commitment/)
assert.doesNotMatch(greeting(),/Tracy|football/)
quiet=true
assert.doesNotMatch(demoBrief(7,60),/scarf/)
assert.doesNotMatch(personalBrief(snapshot4.rows[0],60),/Sam|Call/)
`,context)
console.log('Workspace checks passed')
