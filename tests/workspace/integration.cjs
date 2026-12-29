const assert = require('node:assert/strict'), fs = require('node:fs');
const html = fs.readFileSync('dist/index.html', 'utf8');
assert(Buffer.from(html.split('id="training-copy" type="application/octet-stream">')[1].split('</script>')[0], 'base64').equals(fs.readFileSync('dist/training.html')));
const moduleCode = html.split('<script>')[1].split('</script>')[0].split('init().catch(')[0];
const nodes = {}, set = (name, value) => { document.getElementById(name).value = value; };
const document = { getElementById: k => nodes[k] ??= { value: '', innerHTML: '', open: false, focus() { }, close() { this.open = false; }, showModal() { this.open = true; } } };
const location = { protocol: 'file:' };
global.window = global;
global.scrollTo = global.addEventListener = () => { };
const mock = { preventDefault() { } };
eval(moduleCode + `
;(async()=>{
 let saved=[],downloads=[];
 saveLocal=async(c,r)=>{saved.push(structuredClone(c));return r+1};
 download=(name,txt,type)=>downloads.push([name,txt]);
 let c=sample();assert(validCampaign(c));data.push(c);active=c.id;mode='local';
 for(let k of Object.keys(routes)){go(k);assert($('main').innerHTML.length>220,k)}
 go('overview');let t=rollup();assert.deepEqual([t.ready,t.held,t.suppressed,t.prepared],[34,9,5,0]);
 go('desk');document.querySelectorAll=()=>c.regions.map(r=>({value:r.id}));
 confirmExport();set('operator','Ops');set('why','Verified');$('verified').checked=true;
 await prepareFile(mock);assert.equal(downloads.length,1);assert.equal(c.releases.length,2);assert.equal(rollup().prepared,34);assert.equal(picks().length,0);
 assert(!downloads[0][1].includes('M00038'));assert(!downloads[0][1].includes('M00016'));assert.equal(new Set(c.releases.flatMap(x=>x.ids)).size,34);
 outcome(0);set('delivered','18');set('evidence','manual report');record(mock,0);assert.equal(rollup().delivered,18);
 go('audience');Audience.edit(0,true);set('auPermission','no');set('auRegion',c.regions[0].id);Audience.saveEdit();assert.equal(c.people[0].consent,'no');
 await repeatExport(0);assert.equal(downloads.length,1);
 go('work');set('wk-reason','approved');set('wk-by','owner');$('wk-confirm').checked=true;
 Work.decide(0,'qa',2);Work.decide(0,'approve',2);assert(Work.ready(c,c.regions[0].id).ok);
 await repeatExport(0);assert.equal(downloads.length,2);assert(!downloads[1][1].includes('M00001'));
 const a=c.assets[2];for(const k of ['subject','body','owner','due'])set('wk-'+k,a[k]);set('wk-change','fixed path');Work.fix(2);Work.saveProof(2);
 assert.equal(c.assets[2].version,3);Work.decide(2,'qa',3);Work.decide(2,'approve',3);assert.equal(rollup().ready,9);
 go('events');Events.change(10,'add');assert(c.sessions[0].waitlist.includes(c.people[10].id));
 await repeatExport(0,true);assert($('csvView').value.includes('M00002'));assert(!$('csvView').value.includes('M00001'));closeModal();go('report');reportCSV();backup();const file=downloads.at(-1)[1];assert(validCampaign(JSON.parse(file).campaign));
 await $('backupfile').onchange({target:{files:[{size:file.length,text:async()=>file}]}});restoreCopy();
 assert(C()!==c);assert.equal(rollup().prepared,34);assert.equal(rollup().ready,0);
 let r=C();toggleArchive(r.id);assert(r.archived);toggleArchive(r.id);assert(!r.archived);
 await saveChain;assert.equal(failures.size,0);assert(saved.every(validCampaign));console.log('All 7 pages, 34 prepared, 9 held, 5 suppressed, dedup, withdrawal, re-review, session waitlist, CSV and JSON, restore, archive + '+saved.length+' commits passed');
 const test=sample();test.people=Array.from({length:12000},(_,i)=>({id:uid(),key:'M'+(i+100000),region:test.regions[i%2].id,consent:'yes'}));test.sessions=[];data=[test];active=test.id;go('desk');document.querySelectorAll=()=>test.regions.map(r=>({value:r.id}));await prepareFile(mock);assert.equal(rollup().prepared,12000);assert(validCampaign(C()));console.log('12k data and history bytes',JSON.stringify(C()).length);
 clearTimeout(toastTimer)
})().catch(e=>{console.error(e);process.exitCode=1})
`);
