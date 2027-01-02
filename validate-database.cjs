const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ctx={window:{}};for(const f of ['database-data.js','general-players-data.js'])vm.runInNewContext(fs.readFileSync('dist/'+f,'utf8'),ctx);const d=ctx.window.HBSTV_DATABASE;
assert(d.players.length>=230);assert.equal(new Set(d.players.map(p=>p.id)).size,d.players.length);assert.equal(new Set(d.events.map(e=>e.id)).size,d.events.length);const ids=new Set(d.players.map(p=>p.id));for(const e of d.events){assert(e.year>=2017);assert(e.title&&e.organizer&&e.sources.length);for(const field of ['roster','mvps','evps']){assert.equal(new Set(e[field]).size,e[field].length);for(const id of e[field])assert(ids.has(id));}for(const t of e.winners)assert(d.teams.some(x=>x.id===t));}assert.equal(d.events.filter(e=>e.major).length,8);assert(d.events.some(e=>e.year===2018&&e.title.includes('2.0')&&e.winners.includes('gc2018')));const michel=d.players.find(p=>p.id==='michel');assert(michel&&michel.aliases.includes('robertinha'));assert(!d.players.some(p=>p.id==='robertinha'));assert(d.aliases.robertinha==='Michel');for(const id of ['gt2021','gt2023','gc2018','gc2019'])assert(d.teams.some(t=>t.id===id));assert.equal(d.players.reduce((sum,p)=>sum+p.rankings.length,0),160);
const ebs=d.events.find(e=>e.id==='2020:ebss1');assert.equal(ebs.title,'EBS | SEASON 1 2020');assert.equal(ebs.winners.join(','),'ibp');assert.equal(ebs.roster.join(','),'roggers,sun,madara,pao,sadzera');assert.equal(ebs.mvps.join(','),'sun');
const mundial=d.events.find(e=>e.id==='2020:tslmundial'),clubs=d.events.find(e=>e.id==='2020:tslmundialclubs');assert.equal(mundial.title,'TSL | WORLD CUP 2020');assert.equal(mundial.winners.join(','),'selecaobr2020');assert.equal(mundial.roster.join(','),'rn,sharp,scream,force,nescau,ryota,conjure');assert.equal(clubs.title,'TSL | MUNDIAL CLUBS 2020');assert.equal(clubs.winners.join(','),'st');assert.equal(clubs.roster.join(','),'yoda,sharp,oskar,passarin,badzera,sadzera');assert(!d.players.some(p=>p.id==='sharp1'||p.id==='sharpo1'));assert.equal(d.aliases.sharp1,'SharP');
const mundial2018=d.events.find(e=>e.id==='2018:tslmundial');assert.equal(mundial2018.title,'TSL | WORLD CUP 2018');assert.equal(mundial2018.winners.join(','),'selecaobr2018');assert.equal(mundial2018.roster.join(','),'shelzz,4i2o,strong,pasha,fabri,hardzera,kmblack,andr3');
const mundial2021=d.events.find(e=>e.id==='2021:mundial');assert.equal(mundial2021.title,'LHA | WORLD CUP 2021');assert.equal(mundial2021.winners.join(','),'selecaobr2021');assert.equal(mundial2021.roster.join(','),'rn,mary,roggers,scream,ryota,sharp');
const sharp=d.players.find(p=>p.id==='sharp');assert.equal(sharp.mvps.map(r=>r.id).sort().join(','),['2020:gseproleague','2020:suvohloftuscup','2020:tslmundial','2020:tslmundialclubs','2020:tslnodus','2021:mundial','2021:riseleaderssone'].sort().join(','));for(const id of ['2020:acecup','2020:mawares','2020:tslrenovatedgameleague'])assert(sharp.evps.some(r=>r.id===id));assert(sharp.titles.some(r=>r.id==='2020:gseproleague'&&r.teamId==='pentaesports'));assert(!sharp.titles.some(r=>r.id==='2020:gse2proleague'));assert(!sharp.titles.some(r=>r.id==='2020:gsetour'));
const pasha=d.players.find(p=>p.id==='pasha');assert.equal(pasha.hallOfFame,true);assert.equal(pasha.titles.filter(r=>r.teamId==='razer').map(r=>r.id).sort().join(','),['major:ba4b48dba7cb6e5526a7','2018:tslhardnesleague','2018:tslmajorcup'].sort().join(','));
const rn=d.players.find(p=>p.id==='rn');assert(rn.titles.some(r=>r.id==='2022:llpstrikeonesfive'));assert(!(rn.historicalTitles||[]).some(r=>r.year===2021&&/LLP|STRIKE ONE/i.test(r.title)));
for(const id of ['2023:lcbchampionship','2023:gtrsuperleague','2023:lnelancup']){const event=d.events.find(e=>e.id===id);assert.equal(event.winners.join(','),'fnx');assert.equal(event.roster.join(','),id==='2023:lcbchampionship'?'fugly,scream,doge,conjure,doria,misuuta,almeida,seven,gah':'almeida,jhou,gah,misuuta,seven,ghost,doria,raku');}assert(d.teams.some(t=>t.id==='fnx'));assert(d.teams.some(t=>t.id==='fenix'));assert(!d.players.some(p=>p.id==='misuutaa'||p.id==='misutaa'));
const sansey=d.players.find(p=>p.id==='sansey');assert.equal(sansey.name,'SanSey');assert(sansey.realNames.includes('Alisson'));assert.equal(sansey.nationality,'BR');assert.equal(sansey.retired,true);assert.equal(sansey.hallOfFame,true);assert.equal(sansey.epithet,'The Sniper Demo');assert(sansey.rankings.some(r=>r.year===2017&&r.rank===1));for(const id of ['real','wa'])assert(sansey.teams.some(t=>t.id===id&&t.years.includes(2017)));
if(process.argv[2]){const exportData=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));assert.equal(exportData.schemaVersion,1);assert(exportData.events.every(e=>e.roster.every(id=>ids.has(id))));}console.log('Registry identities, 88 linked events, 8 Majors and 160 annual positions verified.');

assert(!d.players.some(p=>p.id==='misutaa'));assert(d.aliases.misutaa==='misuuta');assert(d.players.find(p=>p.id==='misuuta').aliases.some(a=>a.toLowerCase()==='misutaa'));

const masters = d.events.find(event => event.id === '2021:gsemasters');
const mastersRoster = [...masters.roster, ...(masters.rosterReference?.players || [])];
for (const id of ['rn', 'inovate']) assert(!mastersRoster.includes(id));
for (const id of ['nescau', 'zenn']) {
  assert(mastersRoster.includes(id));
  assert(d.players.find(player => player.id === id).titles.some(title => title.id === masters.id));
}
const shelzz = d.players.find(player => player.id === 'shelzz');
const llpTitles = [...shelzz.titles, ...(shelzz.historicalTitles || [])]
  .filter(title => title.year === 2024 && /^LLP\s*\|/.test(title.title));
assert.deepEqual([...new Set(llpTitles.map(title => title.id))], ['2024:llpstrikeones4']);
const normalizeTitle = require('./research/reconcile-historical-titles.cjs').normalizeTitle;
for (const player of d.players) for (const field of ['mvps', 'evps']) {
  const eventIds = new Set();
  const editions = new Set();
  for (const record of player[field]) {
    const event = d.events.find(event => event.id === record.id);
    assert(event?.[field].includes(player.id), player.id + ' ' + field + ' ' + record.id);
    const edition = normalizeTitle(event.title, event.year)?.key || event.id;
    assert(!eventIds.has(record.id) && !editions.has(edition), player.id + ' ' + field + ' ' + edition);
    eventIds.add(record.id);
    editions.add(edition);
  }
}

const extreme2018=d.events.find(e=>e.id==='2018:tslextrememasters');
assert.equal(extreme2018.winners.join(','),'crazyshadows');
assert.equal(extreme2018.roster.join(','),'cookie,h2d,andr3,fabri,kmblack,fooxy,s1mple,coldzeragod,whartog');
assert.equal(extreme2018.mvps.join(','),'andr3');
assert.equal(extreme2018.evps.join(','),'kurt,kmblack,s1mple,h2d,over');
assert(!d.players.find(p=>p.id==='4i2o').mvps.some(r=>r.id===extreme2018.id));
assert.equal(d.players.find(p=>p.id==='cookie').realNames.at(-1),'Djeni');
for(const id of extreme2018.roster)assert(d.players.find(p=>p.id===id).titles.some(r=>r.id===extreme2018.id&&r.teamId==='crazyshadows'));

assert(!d.events.some(e=>e.id==='2020:gse2proleague'));

assert(!d.events.some(e=>e.id==='2019:gseminor'));assert(!sharp.historicalTitles.some(r=>/minor/i.test(r.title)&&r.year===2019));assert(d.events.find(e=>e.id==='2019:gseevolutionchampionshipiiminor').mvps.includes('aerial'));

const chaosTeam=d.teams.find(t=>t.id==='chaos'),fnxPlayer=d.players.find(p=>p.id==='fnx');const fnxExcludedChaosTitles=new Set(['2023:gscproleague','2023:gscproseries','2023:whlesls2']);for(const title of chaosTeam.titles)assert.equal(fnxPlayer.titles.filter(r=>r.id===title.id&&r.teamId==='chaos').length,fnxExcludedChaosTitles.has(title.id)?0:1);for(const id of fnxExcludedChaosTitles)assert(!(fnxPlayer.historicalTitles||[]).some(r=>r.id===id));
