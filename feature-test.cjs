const fs=require('node:fs'), assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||'combined.js','utf8').split('init().catch(')[0];
let nodes={};const document={getElementById:id=>nodes[id]??={focus(){},close(){this.open=false},showModal(){this.open=true}}};
global.window=global;global.addEventListener=global.scrollTo=()=>{};const location={protocol:'file:'};
eval(src+'\n;('+function(){
 const c=sample();data.push(c);active=c.id;mode='local';
 go('work','timeline');assert.match($('main').innerHTML,/Launch timeline/);
 assert.match($('main').innerHTML,/Destination mismatch/);
 assert.throws(()=>Live.summary(c,1));c.demo=false;
 assert.deepEqual(Live.summary(c,3),{name:c.name,due:c.due,ready:34,held:9,suppressed:5,revision:3});
 const s=c.sessions[0]; c.sessions.push({...s,id:uid(),title:'A different session'});
 assert.equal(Plan.rows(c).filter(x=>x.issue.includes('overlap')).length,2);
 c.tasks[1].due='2020-01-01T10:30';c.tasks[1].status='blocked';
 assert.match(Plan.rows(c).find(x=>x.type==='Task'&&!x.done).issue,/Blocked.*Overdue/);
 s.title='Résumé, demo; '+('🎤'.repeat(80))+'\r\nATTENDEE:forbidden';
 const rows=Plan.rows(c).filter(x=>!x.done),ics=Plan.ics(c,rows);
 assert(ics.includes('DTEND:'));assert(!ics.includes('M00001'));assert(!ics.includes('\r\nATTENDEE:'));assert(!ics.includes('Confirm campaign requirements'));
 assert(ics.split('\r\n').every(l=>Buffer.byteLength(l)<=75));assert.equal(ics.match(/BEGIN:VEVENT/g).length,rows.length);
 assert.equal(new Set(ics.match(/^UID:.+$/gm)).size,rows.length);
 Plan.set('Session');Plan.preview();let file;download=(n,t)=>file=t;Plan.save();
 assert.equal(file.match(/BEGIN:VEVENT/g).length,2);
 console.log('Timeline filters, conflict alerts, metadata allowlist, examples, ICS escaping, folding and export passed.')
}.toString()+')()');
