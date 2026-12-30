(() => {
const data=window.HBSTV_PLAYER_INDEX,esc=escapeHtml;if(!data)return;
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const key=s=>norm(data.aliases[norm(s)]||s).replace(/0/g,'o');
const records=new Map(data.players.map(p=>[p.id,p]));
window.getRegisteredPlayerId=name=>{const id=key(name);return records.has(id)?id:null;};
const empty='<p class="gp-empty">Sem registro disponível.</p>';
const title=s=>s.replace(/\s*\[TIER[^\]]*\]/gi,'').replace(/\s*\|\s*/g,' | ');
window.isPlayerMajorTitle = record => record.major || window.HBSTV.event(record.id)?.major || /[Ⓜ🅼]/u.test(record.title);
function events(rows, kind) {
  if (!rows.length) return empty;
  const cards = rows.map(record => {
    const event = window.HBSTV.event(record.id);
    const major = window.isPlayerMajorTitle(record);
    const name = title(record.title);
    const label = name + ' · ' + record.year + ' · ' + kind;
    const classes = 'gp-title gp-trophy' + (major ? ' gp-major' : '');
    const badge = major && kind === 'TÍTULO' ? 'MAJOR' : kind;
    const content = `<b class="gp-award-kind">${badge}</b>${window.renderEventEmblem?.(event||record)||''}<strong class="gp-trophy-org">${esc(window.getTitleOrganization?.(name).short||'—')}</strong><small class="gp-trophy-year">${record.year}</small>${window.renderTournamentTier?.(event||record)||''}`;
    if (!event) return `<span class="${classes}" role="img" aria-label="${esc(label)}" title="${esc(label)}">${content}</span>`;
    return `<a href="${window.HBSTV.eventHref(event.id)}" data-entity-close class="${classes}" title="${esc(label)}" aria-label="${esc(label)} — abrir campeonato">${content}</a>`;
  });
  return `<div class="gp-titles gp-trophy-gallery gp-award-gallery" aria-label="${esc(kind)}">${cards.join('')}</div>`;
}
window.getPlayerTitleRecords = player => {
  if (!player) return [];
  const titles = new Map();
  for (const record of [...(player.historicalTitles || []), ...(player.seasonTitles || []), ...player.titles]) {
    const edition = window.HBSTV?.event(record.id);
    if (!edition || titles.get(edition.id)?.teamId && !record.teamId) continue;
    titles.set(edition.id, {...record, id: edition.id, title: edition.title, year: edition.year, major: edition.major});
  }
  return [...titles.values()].sort((a,b) => b.year - a.year);
};
window.getPlayerAwardRecords = (player, kind) => {
 if(!player || !['mvps','evps','mvs'].includes(kind))return [];
 const H=window.HBSTV,registered=H?.db?.events;
 const rows=new Map();
 for(const record of player[kind]||[]){
   const event=H?.event(record.id)||registered?.find(event=>event.id===record.id);
   if(registered && (!event || !event[kind]?.includes(player.id)))continue;
   rows.set(event?.id||record.id,event?{...record,id:event.id,title:event.title,year:event.year,major:event.major}:record);
 }
 for(const event of registered||[])if(event[kind]?.includes(player.id))rows.set(event.id,{id:event.id,title:event.title,year:event.year,major:event.major,source:'owner-confirmed'});
 return [...rows.values()].sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title,'pt-BR'));
};
window.renderPlayerTitleCards = (player, fallback = []) => {
  const rows = window.getPlayerTitleRecords(player, fallback);
  return `<section class="gp-section"><div class="gp-section-head"><h3>Títulos conquistados</h3><span>${rows.length} REGISTROS</span></div>${events(rows,'TÍTULO')}</section>`;
};
function teamEmblem(id){const t=[...window.HBSTV_TEAMS,...(window.HBSTV_TEAM_TAGS||[])].find(t=>t.id===id),l=t?.logo;if(!l)return `<span class="gp-team-initials" aria-hidden="true">${esc((t?.name||id).slice(0,2))}</span>`;const c=l.crop;return `<span class="gp-team-emblem"><img src="${esc(l.src)}" alt="" loading="lazy" style="width:${100/c.w}%;height:${100/c.h}%;left:${-100*c.x/c.w}%;top:${-100*c.y/c.h}%"></span>`;}
window.renderPlayerTeamCards = (player, legacyTags = []) => {
  const teams = [...window.HBSTV_TEAMS, ...(window.HBSTV_TEAM_TAGS || [])];
  const memberships = new Map((player?.teams || []).map(team => [team.id, team]));
  for (const tag of legacyTags) {
    const normalized = norm(tag);
    if (normalized === 'ntc' && ['rn','inovate'].includes(player?.id)) continue;
    const lookupTag = normalized === 'st' ? 'saintsteam' : normalized;
    const candidates = teams.filter(team =>
      [team.id, team.name, ...(team.aliases || []), ...(team.searchAliases || [])]
        .some(label => norm(label) === lookupTag));
    if (candidates.some(team => memberships.has(team.id))) continue;
    if (candidates.length === 1) {
      const team = candidates[0];
      memberships.set(team.id, {id: team.id, name: team.name, years: []});
    } else {
      const emblemId = ['gt','legendaryteam','gc','goblinscheating'].includes(normalized)
        ? candidates.find(team => team.id === 'gc2018' && team.logo)?.id || candidates.find(team => team.logo)?.id
        : undefined;
      memberships.set('tag:' + normalized, {name: tag, years: [], emblemId});
    }
  }
  const orderedMemberships = [...memberships.values()].sort((a,b) => {
    const newestA = a.years?.length ? Math.max(...a.years) : -Infinity;
    const newestB = b.years?.length ? Math.max(...b.years) : -Infinity;
    return newestB - newestA || a.name.localeCompare(b.name, 'pt-BR');
  });
  const cards = orderedMemberships.map(team => {
    const seasons = [...team.years].sort((a,b) => b-a);
    const label = [team.name, ...seasons].join(' · ');
    const emblem = team.id || team.emblemId ? teamEmblem(team.id || team.emblemId) :
      `<span class="gp-team-initials" aria-hidden="true">${esc(team.name.slice(0,2))}</span>`;
    const content = `${emblem}<strong>${esc(team.name)}</strong>${seasons.length ? '<small>' + seasons.join(' · ') + '</small>' : ''}`;
    return team.id
      ? `<a class="gp-team-tile" href="#time/${encodeURIComponent(team.id)}" data-entity-close title="${esc(label)}">${content}</a>`
      : `<span class="gp-team-tile">${content}</span>`;
  });
  return `<section class="gp-section"><div class="gp-section-head"><h3>Equipes no histórico</h3><span>${cards.length} ${cards.length === 1 ? 'EQUIPE' : 'EQUIPES'}</span></div>${cards.length ? '<div class="gp-teams gp-team-gallery">' + cards.join('') + '</div>' : empty}</section>`;
};
window.renderDocumentedPlayerAwards = player => {
  if (!player) return '';
  return [['MVPs', 'MVP', player.mvps], ['EVPs', 'EVP', player.evps], ['MVS · Melhor sniper', 'MVS', player.mvs]]
    .filter(([, , records]) => records?.length)
    .map(([heading, kind, records]) => `<section class="gp-section"><div class="gp-section-head"><h3>${heading}</h3><span>${records.length} REGISTROS</span></div>${events(records,kind)}</section>`).join('');
};
window.isHallOfFamePlayer = player => !!player && (player.hallOfFame === true || (typeof players !== 'undefined' && players.some(p => key(p.name) === player.id)));
window.renderUnifiedPlayerProfile = (p, summary = {}) => {
 const hallOfFame = summary.isHallOfFame ?? window.isHallOfFamePlayer(p);
 const titles = window.getPlayerTitleRecords(p, summary.titles || []);
 const rankings = summary.rankings || p.rankings;
 const mvpRecords=window.getPlayerAwardRecords(p,'mvps'),evpRecords=window.getPlayerAwardRecords(p,'evps');
 const mvps=mvpRecords.length;
 const realName = p.realNames.at(-1) || summary.realName || '';
 const awards = [...p.awards];
 for(const award of summary.legacyAwards || [])for(const year of award.years){
   if(!awards.some(row => row.year === year && row.category === award.category))awards.push({category:award.category,year});
 }
 awards.sort((a,b)=>b.year-a.year||a.category.localeCompare(b.category,'pt-BR'));
 const performanceSummary = {...summary,titleCount:titles.length,mvps,rankings,realName,isHallOfFame:hallOfFame};
 const awardContent = awards.length ? `<div class="gp-awards">${awards.map(row=>{
   const body=`<span aria-hidden="true">♜</span><div><strong>${esc(row.category)}</strong><small>${row.year}${row.series?' · '+esc(row.series):''}</small></div>`;
   return row.source ? `<a href="#acervo/${esc(row.source)}" data-entity-close>${body}<i>↗</i></a>` : `<div class="gp-award-record">${body}</div>`;
 }).join('')}</div>` : empty;
 return `<div class="hof-profile gp-profile unified-player-profile${hallOfFame?' is-hall-of-fame':''}">
 <div class="hof-identity"><div class="hof-portrait${window.getPlayerPortrait?.(p.name)?' has-player-photo':''}" role="img" aria-label="Retrato de ${esc(p.name)}">${window.renderPlayerPortrait?.(p.name)||''}<span class="hof-player-label">${hallOfFame?'HoF':'JOGADOR'}</span><span class="hof-portrait-footer">HBSTV.ORG</span></div><div class="hof-bio"><span class="eyebrow">HBSTV · PERFIL DE JOGADOR</span><h2>${esc(p.name)}</h2>${realName?`<p class="hof-real-name">${esc(realName)}</p>`:''}${window.renderPlayerProfileFacts(p,performanceSummary)}</div></div>
 ${window.renderHofStatsNavigation()}
 <div data-hof-panel="overview" role="tabpanel" aria-label="Perfil">
 ${window.renderPlayerAchievementRibbon?.(p)||''}
 ${window.renderPlayerComparisonEntry?.(p)||''}
 <div class="gp-metrics"><div><b>${titles.length}</b><span>Títulos registrados</span></div><div><b>${mvps}</b><span>MVPs</span></div><div><b>${evpRecords.length}</b><span>EVPs</span></div><div><b>${rankings.length}</b><span>Top 20 anuais</span></div></div>
 ${awards.length?`<section class="gp-section"><div class="gp-section-head"><h3>Awards vencidos</h3><span>${awards.length} REGISTROS</span></div>${awardContent}</section>`:''}
 <section class="gp-section"><div class="gp-section-head"><h3>MVPs</h3><span>${mvpRecords.length} REGISTROS</span></div>${events(mvpRecords,'MVP')}</section>
 <section class="gp-section"><div class="gp-section-head"><h3>EVPs</h3><span>${evpRecords.length} REGISTROS</span></div>${events(evpRecords,'EVP')}</section>
 ${p.mvs?.length?`<section class="gp-section"><div class="gp-section-head"><h3>MVS · Melhor sniper</h3><span>${p.mvs.length} REGISTROS</span></div>${events(p.mvs,'MVS')}</section>`:''}


 ${window.renderPlayerTitleCards(p,summary.titles||[])}${window.renderPlayerTeamCards(p,summary.teams||[])}
 <p class="gp-source-note">Dados do acervo competitivo do HBSTV. MVPs e EVPs são contados por campeonato; MVS não entra nessas contagens. Campos sem registro não indicam ausência de conquistas.</p>
 </div>${window.renderHofPlayerStats(p,performanceSummary)}</div>`;
};
window.showRegisteredPlayerProfile=id=>{
 const p=records.get(key(id));if(!p)return false;
 document.querySelector('#detail').classList.remove('image-dialog');document.querySelector('#detail').classList.add('profile-dialog','registered-player-dialog');
 showDetail(window.renderUnifiedPlayerProfile(p));
 return true;
};

document.querySelector('#detail').addEventListener('close',()=>document.querySelector('#detail').classList.remove('registered-player-dialog'));
})();
