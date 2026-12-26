const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const elements = {};
const context = vm.createContext({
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
console.log('Rapport scenario tests passed');
