const fs=require('node:fs'),vm=require('node:vm');const c={window:{}};for(const f of ['archive-data.js','team-years-data.js'])vm.runInNewContext(fs.readFileSync('dist/'+f,'utf8'),c);
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={st:'ST',saintsteam:'ST',csr:'CRAZY SHADOWS',pentasports:'PENTA eSports',thunder:"THUNDERZ GAMING",tz:"THUNDERZ GAMING",ast:'ASTRALIS',pc:'PRIMEIRO COMANDO',ve:'VANGUARD ELITE',sw:'SHADOW WARRIOR',p4:'PIR4TAS',ei:'ESTADO ISLÂMICO',stt:'STOMPA TOP TEAM',rz:'CONTROL Z',controlz:'CONTROL Z',ik:'IK Legends',iklegends:'IK Legends',exe:'EXE Team',exeteam:'EXE Team',sdp:'SDP Interlude',sdpinterlude:'SDP Interlude',viss:'Vissionary',visionary:'Vissionary',vissionary:'Vissionary',miracle:'Miracle',mi:'Miracle',chaos:'Chaos',chaossportsclub:'Chaos',chs:'Chaos',gt:'Legendary Team',legendaryteam:'Legendary Team',sv:'Svicious',svicious:'Svicious',infinity:'Team Infinity',teaminfinity:'Team Infinity',fy:'Team Infinity',penta:'PENTA eSports',pentaesports:'PENTA eSports',pnt:'PENTA eSports',tempstormy:'Temp Stormy / Goblins Cheating',tempstormygoblinscheating:'Temp Stormy / Goblins Cheating',goblinscheating:'Temp Stormy / Goblins Cheating',gc:'Temp Stormy / Goblins Cheating',tsy:'Temp Stormy / Goblins Cheating',razer:'RAZER',raz3r:'RAZER',raz3rteam:'RAZER',rz3r:'RAZER'};
const teams=new Map();
function team(name,year){const raw=norm(name),gt=/^(gt|legendaryteam|gt2021|gt2023|legendaryteam2021|legendaryteam2023)$/.test(raw),gtYear=/2021$/.test(raw)||Number(year)===2021?2021:2023,gc=/goblinscheating|tempstormy|^(gc|gc2018|gc2019|tsy)$/.test(raw),gcYear=raw==='gc2018'||Number(year)===2018?2018:2019,penta2018=/^(penta|pentasports|pentaesports|pentaesports2018)$/.test(raw)&&Number(year)===2018,selecaoYear=/^(selecaobr|selecaobrasileira)$/.test(raw)&&[2018,2020,2021].includes(Number(year))?Number(year):null,label=gt?'GT '+gtYear:gc?(gcYear===2018?'GC 2018':'Temp Stormy / GC 2019'):penta2018?'PENTA eSports 2018':selecaoYear?'SELEÇÃO BR '+selecaoYear:(aliases[raw]||String(name).trim()),id=gt?'gt'+gtYear:gc?'gc'+gcYear:penta2018?'pentaesports2018':selecaoYear?'selecaobr'+selecaoYear:norm(label);if(!teams.has(id))teams.set(id,{id,name:label,aliases:[],titles:[],members:[],rankings:[]});const t=teams.get(id);if(!t.aliases.some(a=>norm(a)===norm(name)))t.aliases.push(name);return t;}
const cleanNick=s=>String(s).match(/(?:´´|“|"|'')([^´“”"']+)(?:´´|”|"|'')/)?.[1]?.trim()||String(s).replace(/^[\s´“”"']+|[\s´“”"']+$/g,'').trim();
const nickAliases=JSON.parse(fs.readFileSync('research/player-aliases.json','utf8'));
const nickKey=s=>norm(nickAliases[norm(cleanNick(s))]||cleanNick(s)).replace(/0/g,'o');
function member(t,label,year,source){const name=cleanNick(label);if(!name)return;const id=nickKey(name);let p=t.members.find(p=>p.id===id);if(!p){p={id,name:nickAliases[norm(name)]||name,years:[],sources:[]};t.members.push(p);}if(Number.isInteger(year)&&!p.years.includes(year))p.years.push(year);if(!p.sources.includes(source))p.sources.push(source);}
function titleKey(title,year){let s=String(title).toLowerCase().replace(/\[.*?\]/g,'').replace(/\b25\b/g,'2025').replace(/\b20\d{2}\b/g,'').replace(/gamezone/g,'gz').replace(/\bseason\s*/g,'s').replace(/\bleague season\s*/g,'league s').replace(/\bbrasil\b|\bbrazil\b/g,'').replace(/dream\s*hack/g,'dreamhack').replace(/invitational league/g,'invitational').replace(/major premiere 1\b/g,'major premiere').replace(/major league/g,'major').replace(/eletronic sports league/g,'esl').replace(/electronic sports league/g,'esl').replace(/\bgse\s*\|?\s*major extreme masters|\bgse\s*\|?\s*extreme masters major/g,'gse brasil extreme masters');if(/bcn.*finals/.test(s))s='bcn finals';s=s.replace(/gz\s*\|?\s*psl/g,'gz pro series league');s=s.replace(/lcs\s*\|?\s*lcs/g,'lcs');if(year===2019&&/^gse.*major/.test(s.trim()))s='gse brasil extreme masters';return year+':'+norm(s).replace(/^tslforcefieldleague$/,'tslforcefield').replace(/^tslapsproseries$/,'tslapsleague');}
function addTitle(t,r){const id=titleKey(r.title,r.year),existing=t.titles.find(x=>x.id===id);if(existing){if(r.blocks?.length&&!existing.blocks?.length)Object.assign(existing,r);existing.major=existing.major||r.major;return;}t.titles.push({id,...r});}
for(const r of c.window.RANKS_TEAM_YEARS.rankings)for(const item of r.teams){const t=team(item.name,r.year);t.logo||={src:r.sourceImage,crop:item.logoCrop};t.rankings.push({year:r.year,rank:item.rank});for(const label of item.roster)member(t,label,r.year,'top-1-teams-of-years');}
if(teams.has('gc2019')&&teams.has('gc2018'))teams.get('gc2019').extraLogo=teams.get('gc2018').logo;
for(const r of c.window.RANKS_TEAM_YEARS.champions){const t=team(r.name,r.year);t.logo||={src:r.sourceImage,crop:r.logoCrop};for(const label of r.roster)member(t,label,r.year,'top-1-teams-of-years');for(const title of r.titles)addTitle(t,{title,year:r.year,source:'top-1-teams-of-years',major:/SUVOH Major|RANK S Major League|TSL Major Premiere 1|Major Extreme Masters/i.test(title),roster:[],summary:true});}
function championship(title,year,blocks,source,major=false){const text=blocks.filter(b=>b.type==='text').map(b=>b.text).join('\n'),winner=text.match(/CAMPE[ÃA]O\s*\[\s*([^\]]+)/i)?.[1]?.trim();if(!winner)return;const t=team(winner,year),after=text.split(/(?:^|\n)\s*PLAYERS\s*(?:\n|$)/i)[1]||'',roster=after.split('\n').map(s=>s.trim()).filter(s=>s&&!/CAMPE|FINAL|MVP|EVP|PLAYERS|https:/i.test(s)).map(cleanNick);for(const name of roster)member(t,name,year,source);addTitle(t,{title,year,source,major,roster,blocks});}
for(const p of c.window.RANKS_ARCHIVE.pages.filter(p=>/^events-/.test(p.slug)))for(const s of p.sections){const title=s.blocks.find(b=>b.level===4)?.text||s.title;championship(title,Number(p.slug.match(/\d{4}/)[0]),s.blocks,p.slug,/RANK S.*Major|WHL.*MAJOR/i.test(title));}
const majorPage=c.window.RANKS_ARCHIVE.pages.find(p=>p.slug==='major-history');let pending=[];for(const b of majorPage.blocks){pending.push(b);if(b.type==='text'&&/^FINAL/i.test(b.text)){const title=pending.find(b=>b.level===4)?.text||'Major';championship(title,Number(title.match(/20\d{2}/)?.[0]),pending,'major-history',true);pending=[];}}
const majorRosters=JSON.parse(fs.readFileSync('research/major-winning-rosters.json','utf8'));
for(const row of majorRosters){const t=team(row.winner,row.year),candidates=t.titles.filter(r=>r.year===row.year&&r.major),r=candidates.find(r=>r.id===titleKey(row.title,row.year))||(candidates.length===1?candidates[0]:null);if(!r)throw new Error('Major roster could not be matched: '+row.title);r.legacyEventId=r.id;r.id='major:'+row.sourceImage.split('/').pop().replace(/\.[^.]+$/,'');r.roster=[...new Map([...r.roster,...row.roster].map(name=>[nickKey(name),name])).values()];r.rosterSourceImage=row.sourceImage;for(const name of row.roster)member(t,name,row.year,'major-history');}
for(const row of JSON.parse(fs.readFileSync('research/player-career-corrections.json','utf8')))member(team(row.team,row.year),row.player,row.year,row.source);
for (const row of JSON.parse(fs.readFileSync('research/team-record-corrections.json','utf8'))) {
  if(row.exclusiveWinner)for(const existingTeam of teams.values())existingTeam.titles=existingTeam.titles.filter(record=>!row.titles.some(title=>record.id===titleKey(title,row.year)));
  const t = team(row.team,row.year);
  if (row.seasonLineup) t.seasonLineup = {year:row.year,players:row.players};
  for (const name of row.players) member(t,name,row.year,row.source);
  for (const title of row.titles) {
    const existing = t.titles.find(record => record.id === titleKey(title,row.year));
    if (existing && row.rosterConfirmed) {
      existing.roster = [...new Map([...existing.roster,...row.players].map(name => [nickKey(name),name])).values()];
      existing.sourceNote = row.source;
      existing.manual = true;
      continue;
    }
    addTitle(t,{title,year:row.year,source:'owner-confirmed',sourceNote:row.source,manual:true,major:false,roster:row.rosterConfirmed?row.players:[]});
  }
}
for(const t of teams.values()){t.searchAliases=Object.entries(aliases).filter(([a,label])=>norm(label)===t.id).map(([a])=>a);if(/^gt(2021|2023)$/.test(t.id))t.searchAliases=['gt','legendaryteam',t.id,'legendaryteam'+t.id.slice(2)];if(t.id==='gc2018')t.searchAliases=['gc','gc2018','goblinscheating','goblinscheating2018'];if(t.id==='gc2019')t.searchAliases=['gc','gc2019','goblinscheating','goblinscheating2019','tempstormy','tsy'];t.titles.sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title));t.members.forEach(p=>p.years.sort((a,b)=>b-a));t.members.sort((a,b)=>Math.max(...b.years)-Math.max(...a.years)||a.name.localeCompare(b.name));t.rankings.sort((a,b)=>b.year-a.year);}
const infinity = teams.get('teaminfinity');
const ntc = teams.get('ntc');
const ntcTitles = new Set(['2021:gsemasters', '2021:lcbproleague', '2021:pnlpeninsulacup']);
ntc.titles.push(...infinity.titles.filter(title => ntcTitles.has(title.id)));
infinity.titles = infinity.titles.filter(title => !ntcTitles.has(title.id));
ntc.members = ntc.members.filter(member => member.id !== 'rn');
if(teams.has("iklegends"))teams.get("iklegends").name="IK";
for(const t of teams.values())for(const r of t.titles)if(r.rosterSourceImage==="assets/archive/188f48896736e07cbe4d.jpeg")r.roster=r.roster.filter(n=>!/^hard(zera)?$/i.test(n));
for(const t of teams.values())for(const r of t.titles)if(r.rosterSourceImage==="assets/archive/7713f3c1b8fa50d7e849.jpeg")r.title="GSE | Brasil Extreme Masters MAJOR";
for(const t of teams.values())for(const r of t.titles){if(r.rosterSourceImage==="assets/archive/188f48896736e07cbe4d.jpeg")r.title="TSL | MAJOR PREMIERE 2.0";if(r.rosterSourceImage==="assets/archive/ba4b48dba7cb6e5526a7.jpeg")r.title="TSL | MAJOR PREMIERE";}
for(const t of teams.values())for(const r of t.titles)if(r.id==="2018:tslhardnesleague")r.title="TSL | Hardness Pro League";
for(const t of teams.values())for(const r of t.titles)if(r.rosterSourceImage==="assets/archive/4ed7f41456f8697e77c6.jpg")r.title="GSE | MAJOR Adrenaline";
for(const t of teams.values())for(const r of t.titles)if(r.id==="2021:gsemasters")r.title="GSE | Masters Inverno";
for(const t of teams.values())for(const r of t.titles)if(r.rosterSourceImage==="assets/archive/007759b02a7d7543b0a1.jpeg")r.title="SUVOH | MAJOR";
for(const t of teams.values())for(const r of t.titles)if(r.rosterSourceImage==="assets/archive/86ed67893904be137a59.jpeg")r.title="TSL | MAJOR";
for(const t of teams.values())for(const r of t.titles)if(r.id==="2018:tslcbbs20")r.title="TSL | CBBS 2.0";
for(const t of teams.values())for(const r of t.titles)if(r.id==="2018:tslmajorcup")r.title="TSL | MAJOR CUP";
if (teams.has('pn')) teams.get('pn').logo = {src:'assets/pn-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('yeah')) teams.get('yeah').logo = {src:'assets/yeah-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('ence')) teams.get('ence').logo = {src:'assets/ence-logo-transparent.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('less')) teams.get('less').logo = {src:'assets/less-logo.jpeg', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('clt')) teams.get('clt').logo = {src:'assets/clt-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('wa')) teams.get('wa').logo = {src:'assets/wa-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('csl')) teams.get('csl').logo = {src:'assets/csl-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('kc')) teams.get('kc').logo = {src:'assets/kc-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('d2w')) teams.get('d2w').logo = {src:'assets/d2w-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('pure')) teams.get('pure').logo = {src:'assets/pure-logo.png', crop:{x:0,y:0,w:1,h:1}};
const systemMouse = teams.get('systemmouse');
systemMouse.aliases.push('SYM');
systemMouse.searchAliases.push('sym');
systemMouse.logo = {src:'assets/system-mouse-logo.jpeg', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('00')) teams.get('00').logo = {src:'assets/00-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('ntc')) teams.get('ntc').logo = {src:'assets/ntc-logo-gold.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('sx')) teams.get('sx').logo = {src:'assets/sx-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('g2')) teams.get('g2').logo = {src:'assets/g2-logo-2026.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('fanatic')) teams.get('fanatic').logo = {src:'assets/fanatic-logo-2026.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('chaos2020') && teams.has('chaos')) teams.get('chaos2020').logo = teams.get('chaos').logo;
if (teams.has('pentaesports2018') && teams.has('pentaesports')) teams.get('pentaesports2018').logo = teams.get('pentaesports').logo;
if (teams.has('ibp')) teams.get('ibp').logo = {src:'assets/ibp-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('skl')) teams.get('skl').logo = {src:'assets/skl-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('trs')) teams.get('trs').logo = {src:'assets/trs-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('selecaobr2020')) teams.get('selecaobr2020').logo = {src:'assets/selecao-br-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('selecaobr2018')) teams.get('selecaobr2018').logo = {src:'assets/selecao-br-logo.png', crop:{x:0,y:0,w:1,h:1}};
if (teams.has('selecaobr2021')) teams.get('selecaobr2021').logo = {src:'assets/selecao-br-logo.png', crop:{x:0,y:0,w:1,h:1}};
const goblins2019 = teams.get('gc2019');
const hardnessSeason2 = goblins2019.titles.find(title => title.id === '2019:gsehardnessproleagues2');
hardnessSeason2.title = 'GSE | Hardness Pro League Season 2';
const goblinsTitles = goblins2019.titles.filter(title => title.major || title === hardnessSeason2);
const stormy = {
  id: 'tsy2019',
  name: 'TSY',
  seasonLineup: {year: 2019, players: ['amz', 'RN', 'SanSey', 'Ryota', 'WhezZ', 'FeeH', 'SicK', 'DrakeN']},
  aliases: ['Temp Stormy', 'TSY', 'Temp Stormy / GC 2019', 'Temp Stormy / Goblins Cheating'],
  searchAliases: ['tempstormy', 'tsy', 'tsy2019'],
  titles: goblins2019.titles.filter(title => !goblinsTitles.includes(title)),
  members: goblins2019.members.filter(member => member.sources.includes('top-1-teams-of-years')),
  rankings: goblins2019.rankings,
  logo: goblins2019.logo
};
teams.set(stormy.id, stormy);
goblins2019.name = 'GC 2019';
goblins2019.aliases = ['GC 2019', 'Goblins Cheating', 'GC'];
goblins2019.searchAliases = ['gc', 'gc2019', 'goblinscheating', 'goblinscheating2019'];
goblins2019.titles = goblinsTitles;
goblins2019.members = goblins2019.members.filter(member => member.sources.some(source => source !== 'top-1-teams-of-years'));
goblins2019.rankings = [];
goblins2019.logo = goblins2019.extraLogo;
delete goblins2019.extraLogo;
// Apply confirmed edition identities after historical team generations are separated.
for(const row of JSON.parse(fs.readFileSync('research/tournament-edition-corrections.json','utf8'))){
 for(const t of teams.values())t.titles=t.titles.filter(r=>![row.previousId,row.id].includes(r.id));
 const t=teams.get(row.teamId);if(!t)throw Error('Unknown corrected champion '+row.teamId);
 t.titles.push({id:row.id,title:row.title,year:row.year,source:'owner-confirmed',sourceNote:'Edição, campeão e elenco corrigidos pelo responsável pelo site.',manual:true,major:false,roster:row.roster});
 for(const name of row.roster)member(t,name,row.year,'owner-confirmed');
 t.titles.sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title));
}
if(teams.has('st')&&teams.get('saintsteam')?.logo)teams.get('st').logo=teams.get('saintsteam').logo;
for(const row of JSON.parse(fs.readFileSync('research/team-record-corrections.json','utf8'))){if(!row.displayName)continue;const t=team(row.team,row.year);t.name=row.displayName;if(!t.aliases.includes(row.displayName))t.aliases.push(row.displayName);if(!t.searchAliases.includes(norm(row.displayName)))t.searchAliases.push(norm(row.displayName));}
for(const id of ['tecz','tecz2019'])if(teams.has(id))teams.get(id).logo={src:'assets/tecz-logo.png',crop:{x:0,y:0,w:1,h:1}};
if(teams.has('v7'))teams.get('v7').logo={src:'assets/v7-logo.png',crop:{x:0,y:0,w:1,h:1}};
if(teams.has('csl'))teams.get('csl').logo={src:'assets/csl-logo.png',crop:{x:0,y:0,w:1,h:1}};
if(teams.has('dvl'))teams.get('dvl').logo={src:'assets/dvl-logo.png',crop:{x:0,y:0,w:1,h:1}};
if(teams.has('sp3t'))teams.get('sp3t').logo={src:'assets/sp3t-logo-updated.png',crop:{x:0,y:0,w:1,h:1}};
if(teams.has('st')){const st=teams.get('st');st.name='SAINTS TEAM';for(const alias of ['ST','SAINTS TEAM'])if(!st.aliases.includes(alias))st.aliases.push(alias);for(const alias of ['st','saintsteam'])if(!st.searchAliases.includes(alias))st.searchAliases.push(alias);}
if(teams.has('astralis2018')&&teams.get('astralis')?.logo)teams.get('astralis2018').logo=teams.get('astralis').logo;
if(teams.has('astralis')){const ast=teams.get('astralis');ast.name='AST 2020';if(!ast.aliases.includes('AST 2020'))ast.aliases.push('AST 2020');if(!ast.searchAliases.includes('ast2020'))ast.searchAliases.push('ast2020');}
const csrBase=teams.get('crazyshadows');
for(const row of JSON.parse(fs.readFileSync('research/csr-seasons.json','utf8'))){
 const t={...csrBase,id:row.id,name:row.name,aliases:['CSR','CRAZY SHADOWS',row.name,'CRAZY SHADOWS '+row.year],searchAliases:['csr','crazyshadows',norm(row.name)],titles:csrBase.titles.filter(r=>r.year===row.year),rankings:csrBase.rankings.filter(r=>r.year===row.year),members:csrBase.members.filter(m=>m.years.includes(row.year)).map(m=>({...m,years:[row.year],sources:[...m.sources]})),seasonLineup:{year:row.year,players:row.roster}};
 for(const name of row.roster)member(t,name,row.year,'owner-confirmed');
 teams.set(row.id,t);
}
for(const [teamId,playerId] of Object.entries(JSON.parse(fs.readFileSync('research/team-captains.json','utf8')))){const t=teams.get(teamId);if(!t||!t.members.some(m=>m.id===playerId))throw Error('Unknown captain membership: '+teamId+' / '+playerId);t.captainId=playerId;}
const ik = teams.get('iklegends');
const sdp = teams.get('sdpinterlude');
for (const [season, config] of Object.entries(JSON.parse(fs.readFileSync('research/sdp-seasons.json', 'utf8')))) {
  const year = Number(season);
  const titles = sdp.titles.filter(title => title.year === year);
  for (const title of titles) {
    title.roster = config.champions[title.id];
    if (!title.roster) throw Error('Missing SDP roster: ' + title.id);
    title.manual = true;
  }
  const team = {
    ...sdp, id: config.id, name: 'SDP ' + season, titles, members: [],
    aliases: config.id === sdp.id ? [...sdp.aliases, 'SDP 2025'] : ['SDP 2024'],
    searchAliases: [...sdp.searchAliases, 'sdp' + season],
    rankings: sdp.rankings.filter(ranking => ranking.year === year),
    seasonLineup: {year, players: config.lineup},
    iglId: 'jhou'
  };
  for (const name of [...config.lineup, ...titles.flatMap(title => title.roster)]) member(team, name, year, 'owner-confirmed');
  teams.set(team.id, team);
}
teams.get('luvv').iglId = 'mary';
teams.get('gt2023').iglId = 'helix';
teams.get('pure').iglId = 'shelzz';
ik.members = ik.members.filter(member => {
  if (member.id !== 'cheaprain') return true;
  member.years = member.years.filter(year => year !== 2025);
  return member.years.length > 0;
});
const mergedTournamentIds = new Set(JSON.parse(fs.readFileSync('research/disputed-tournaments.json', 'utf8'))
  .filter(row => row.status === 'merged').map(row => row.id));
for (const team of teams.values()) team.titles = team.titles.filter(title => !mergedTournamentIds.has(title.id));
for (const id of ['crazyshadows', 'crazyshadows2019']) {
  const csr = teams.get(id);
  for (const title of csr.titles) {
    if (!title.roster.some(name => nickKey(name) === 'whartog')) {
      title.roster.push('Whartog');
      title.manual = true;
    }
    member(csr, 'Whartog', title.year, 'owner-confirmed');
  }
}

if(teams.has('csl2020'))teams.get('csl2020').logo={src:'assets/csl-logo.png',crop:{x:0,y:0,w:1,h:1}};
const cslBase=teams.get('csl');
for(const config of [
 {id:'csl',year:2021,captain:'Guh',roster:['Guh','Gah','c0njure','ScreaM','SharP','ry0ta','Fugly','Ezeq','Felpera','Jigsaw']},
 {id:'csl2024',year:2024,captain:'4i20',roster:['4i20','Aspen','Amber','h0pe','Neguin','Shiver']}
]){
 const t={...cslBase,id:config.id,name:'CSL '+config.year,aliases:['CSL','CSL '+config.year],searchAliases:['csl','csl'+config.year],titles:cslBase.titles.filter(r=>r.year===config.year),rankings:cslBase.rankings.filter(r=>r.year===config.year),members:[],seasonLineup:{year:config.year,players:config.roster},captainId:nickKey(config.captain),iglId:nickKey(config.captain)};
 for(const name of config.roster)member(t,name,config.year,'owner-confirmed');
 teams.set(t.id,t);
}

const ikPedrin=teams.get('iklegends');ikPedrin.members=ikPedrin.members.filter(m=>{if(m.id!=='pedrin')return true;m.years=m.years.filter(y=>y!==2025);return m.years.length>0;});for(const title of ikPedrin.titles.filter(t=>t.year===2025))title.roster=title.roster.filter(n=>nickKey(n)!=='pedrin');
const list=[...teams.values()].sort((a,b)=>b.titles.length-a.titles.length||a.name.localeCompare(b.name));fs.writeFileSync('dist/team-profiles-data.js','window.HBSTV_TEAMS = '+JSON.stringify(list,null,2)+';\n');console.log(JSON.stringify({teams:list.length,titles:list.reduce((s,t)=>s+t.titles.length,0),memberships:list.reduce((s,t)=>s+t.members.length,0),championshipsWithRoster:list.flatMap(t=>t.titles).filter(r=>r.roster.length).length}));
