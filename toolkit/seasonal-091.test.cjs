const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('Local calendar, Easter rollover and ordinary days',()=>{
 const source=fs.readFileSync(__dirname+'/seasonal91.js','utf8');
 const when=vm.runInNewContext(source.slice(source.indexOf('function occasion'),source.indexOf('const paths'))+';occasion');
 for(const [date,expected] of Object.entries({'2026-04-03':'egg','2026-04-06':'egg','2026-04-07':'','2027-03-28':'egg','2026-12-24':'snow','2026-10-31':'web','2026-12-31':'firework','2027-01-01':'firework','2026-02-14':'heart','2026-04-22':'earth','2026-06-21':'sun','2026-09-23':'leaf'}))
  assert.equal(when(new Date(date+'T12:00:00')),expected,date);
});
