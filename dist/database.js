(()=>{const db=window.HBSTV_DATABASE;if(!db)return;const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');const key=s=>norm(db.aliases[norm(s)]||s).replace(/0/g,'o');
const people=new Map(db.players.map(p=>[p.id,p])),events=new Map(db.events.map(e=>[e.id,e]));
events.set('hof:2024:XMS:dreammastersstar', events.get('2024:xmsxbstvdreammastersstars'));
const tierStyles = {'S+':'s-plus', S:'s', 1:'one', 2:'two'};
window.renderTournamentTier = record => {
  const tier = window.HBSTV.event(record.id)?.tier ?? record.tier;
  if (!Object.hasOwn(tierStyles, tier)) return '';
  return `<span class="tournament-tier tier-${tierStyles[tier]}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2h6v5a3 3 0 0 1-6 0V2Zm0 1H2v2a3 3 0 0 0 3 3m6-5h3v2a3 3 0 0 1-3 3m-3 2v3m-3 1h6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"/></svg>Tier ${tier}</span>`;
};
window.HBSTV={db,key,person:s=>people.get(key(s)),event:id=>events.get(({ '2019:tslcbbs20':'2019:tslcbbs30', '2020:pnlpeninsulacup': '2021:pnlpeninsulacup', '2019:tslhardnessproleague': '2019:gsehpls3', '2019:gsegpls2': '2018:tslhardnessproleagues2', '2019:gsehardnessproleagues2': '2018:tslhardnessproleagues2', '2021:suvohloftuscup': '2021:suvohloftuscups3', '2021:suvohloftuscupedicaodaluvv': '2021:suvohloftuscups2' })[id] || id),playerHref:s=>'#jogador/'+encodeURIComponent(key(s)),eventHref:id=>'#campeonato/'+encodeURIComponent(id),name:s=>people.get(key(s))?.name||s};
if (typeof players !== 'undefined') for (const p of db.players.filter(p => p.hallOfFame)) {
  if (players.some(h => key(h.name) === p.id)) continue;
  const full = p.name;
  players.push({name:p.name, full, initial:p.name[0], label:'HALL OF FAME', text:'',
    registeredOnly:true, blocks:[{type:'heading',level:4,text:full}]});
}
window.HBSTV_PLAYER_INDEX.players=db.players;window.HBSTV_PLAYER_INDEX.aliases=db.aliases;window.HBSTV_TEAMS=db.teams;
const infinity = db.teams.find(team => team.id === 'teaminfinity');
window.HBSTV_TEAM_TAGS = infinity && !db.teams.some(team => team.id === 'ntc') ? [{
  ...infinity, id: 'ntc', name: 'NTC', aliases: ['NTC', 'Não Tem Como'], searchAliases: [],
  logo: {src: 'assets/ntc-logo-gold.png', crop: {x:0,y:0,w:1,h:1}},
  members: infinity.members.filter(player => !['inovate','rn'].includes(player.id)),
  relatedTeam: infinity.id
}] : [];
window.renderPlayerAnnualFacts=rows=>rows.length?`<div class="player-annual-facts"><dt>Top 20 por ano</dt><dd><span class="player-annual-count">${rows.length} ${rows.length===1?'edição':'edições'}</span><span class="player-annual-results">${[...rows].sort((a,b)=>b.year-a.year).map(r=>`<span class="player-annual-result" aria-label="Posição ${r.rank} em ${r.year}"><b>#${r.rank}</b> <small>${r.year}</small></span>`).join('')}</span></dd></div>`:'';
})();
