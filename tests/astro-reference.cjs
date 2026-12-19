const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
global.window=global;
global.Astronomy=require(process.env.ASTRO_ENGINE_MODULE||'astronomy-engine');
for(const file of ['astro-engine.js','astro-events.js','astro-reading.js','year-guide.js','chart-wheel.js']) vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});
const fixtures=[
 {date:'1985-03-31',time:'16:30',zone:'America/Costa_Rica',latitude:9.93,longitude:-84.08,return_latitude:9.93,return_longitude:-84.08},
 {date:'1990-07-12',time:'01:20',zone:'America/New_York',latitude:40.71,longitude:-74.01,return_latitude:51.50,return_longitude:-0.12},
 {date:'1980-01-02',time:'03:31',zone:'Australia/Sydney',latitude:-33.86,longitude:151.21,return_latitude:-33.86,return_longitude:151.21},
 {date:'2000-02-29',time:'22:30',zone:'Asia/Kolkata',latitude:22.57,longitude:88.36,return_latitude:64.14,return_longitude:-21.94}
];
assert.throws(()=>AstroEngine.birthInstant({...fixtures[1],date:'2027-11-07',time:'01:30'}),/ambigua/);
assert.throws(()=>AstroEngine.birthInstant({...fixtures[1],date:'2027-03-14',time:'02:30'}),/inexistente/);
assert.equal(AstroEngine.angles(new Date('2027-01-01Z'),69,19).houses.length,0);
const checked=fixtures.map(p=>({
 p,instant:AstroEngine.birthInstant(p).toISOString(),natal:AstroEngine.natal(p),
 chart:AstroEngine.chart(p),returns:[2026,2027].map(y=>AstroEngine.solarReturn(p,y))
}));
const guide=YearGuide.generate(fixtures[0]);
assert(guide.annual.length>0);
const cross=guide.annual.find(h=>new Date(h.end).getUTCMonth()>new Date(h.start).getUTCMonth()&&new Date(h.start).getUTCFullYear()===2027);
assert(cross);
assert(guide.months[new Date(cross.start).getUTCMonth()].includes(cross));
assert(guide.months[new Date(cross.end).getUTCMonth()].includes(cross));
assert(YearGuide.sections(guide.annual,true).every(area=>area.entries.length<=5));
assert(guide.months.every(hits=>YearGuide.sections(hits).every(area=>area.entries.length<=3)));
const events=AstroEvents.annual();
assert.deepEqual(events.filter(e=>e.label.startsWith('Eclipse')).map(e=>e.date.slice(0,10)),['2027-02-06','2027-02-20','2027-07-18','2027-08-02','2027-08-17']);
console.log(JSON.stringify({checked,events}));
