(() => {
const esc=escapeHtml;
function refreshRegisteredMvpLeaders(){
const mvpTotal=p=>window.getPlayerAwardRecords(window.HBSTV?.person(p.name),'mvps').length;
const mvpLeaders=[...players].filter(p=>mvpTotal(p)>0).sort((a,b)=>mvpTotal(b)-mvpTotal(a)||a.name.localeCompare(b.name,'pt-BR')).slice(0,3);
document.querySelector('#ranking').innerHTML=`<div class="section-head"><h2>Legado em números</h2></div><span class="small-label">MVPs · HALL OF FAME</span>${mvpLeaders.map((p,i)=>`<button class="rank-row mvp-leader" data-player="${players.indexOf(p)}"><b>${String(i+1).padStart(2,'0')}</b>${window.renderPlayerAvatar(p.name,'avatar')}<strong>${esc(p.name)}<small>${esc(p.label)}</small></strong><em>${mvpTotal(p)}</em></button>`).join('')}<p>Os três jogadores com mais MVPs registrados no Hall of Fame.</p><a class="full-link" href="#acervo/hall-of-fame">Ver Hall of Fame completo ↗</a>`;
if(typeof renderPlayerCards==='function')renderPlayerCards(normalizeText(document.querySelector('#search').value.trim()));
}
if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',refreshRegisteredMvpLeaders,{once:true});else refreshRegisteredMvpLeaders();
const isMajorTitle=title=>/[Ⓜ🅼]/u.test(title);
const cup='<svg viewBox="0 0 32 38" aria-hidden="true"><path d="M8 3h16v12c0 6-4 10-8 10S8 21 8 15V3Zm0 3H3v6c0 6 4 8 8 8M24 6h5v6c0 6-4 8-8 8M16 25v7M9 34h14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="m16 8 1.5 3 3.5.5-2.5 2.5.5 3.5-3-1.5-3 1.5.5-3.5-2.5-2.5 3.5-.5Z" fill="currentColor"/></svg>';
function stats(p){
 const text=p.text,archiveMajor=text.match(/(?:-?\s*)(\d+)\s*x?\s*MAJOR CHAMPION/i)?.[1]||text.match(/x\s*(\d+)\s*MAJOR CHAMPION/i)?.[1];
 const teams=text.match(/TEAMS\s*\n\s*\[([^\]]+)\]/i)?.[1]?.trim().split(/[\s,]+/).filter(Boolean)||[];
 const rankings=[];const prefix=text.split(/RECORDES|PREMIAÇÕES|TEAMS|PRINCIPAIS/i)[0];
 for(const match of prefix.matchAll(/TOP\s*(\d+)\s*(?:em\s*)?((?:\(20\d{2}\)\s*)+)/gi))for(const y of match[2].matchAll(/20\d{2}/g))rankings.push({rank:Number(match[1]),year:Number(y[0])});
 for(const match of prefix.matchAll(/#(\d+)\s+(20\d{2})/g))rankings.push({rank:Number(match[1]),year:Number(match[2])});
 const rankKey=value=>normalizeText(value).replace(/0/g,'o').replace(/[^a-z0-9]/g,'');
 for(const [year,entries] of Object.entries(window.RANKS_PLAYER_RANKINGS||{})){const entry=entries.find(e=>rankKey(e.name)===rankKey(p.name));if(entry)rankings.push({year:Number(year),rank:entry.rank});}
 const verified=window.HBSTV?.person(p.name)?.rankings;
 const unique=(verified?verified.map(r=>({year:r.year,rank:r.rank})):[...new Map(rankings.map(r=>[r.year,r])).values()]).sort((a,b)=>b.year-a.year);
 const marker=text.search(/PRINCIPAIS T[ÍI]TULOS/i);const titles=marker<0?[]:text.slice(marker).split(/🥇/).slice(1).flatMap(s=>s.split('\n')).map(s=>s.trim()).filter(s=>s&&/20\d{2}/.test(s));
 const player=window.HBSTV?.person(p.name);
 const titleRecords=window.getPlayerTitleRecords?.(player,titles);
 const mvps=window.getPlayerAwardRecords?.(player,'mvps').length??player?.mvps?.length??0;
 const titleCount=titleRecords?.length ?? p.titles ?? 0;
 const major=player&&titleRecords&&window.isPlayerMajorTitle ? titleRecords.filter(window.isPlayerMajorTitle).length : archiveMajor;
 return {major,mvps,teams,rankings:unique,titles,titleCount,titleRecords,retired:player?.retired || /APOSENTADO/i.test(p.full),displayName:player?.name||p.name,realName:player?.realNames.at(-1)||(p.registeredOnly ? '' : p.full.replace(/(?:´´|“|”|"|''|‘)[^´“”"‘]+?(?:´´|“|”|"|''|‘)/g,'').replace(/\[APOSENTADO\]/gi,'').trim()),epithet:player?.epithet,best:unique.length?Math.min(...unique.map(r=>r.rank)):null};
}
function identity(p,s){const name=s.displayName||p.name;return `<div class="hof-identity"><div class="hof-portrait${window.getPlayerPortrait?.(name)?' has-player-photo':''}" aria-label="Retrato de ${esc(name)}">${window.renderPlayerPortrait?.(name)||''}<span class="hof-player-label">HoF</span><span class="hof-monogram">${esc(name.slice(0,2).toUpperCase())}</span><span class="hof-portrait-footer">HALL OF FAME<br><b>HBSTV.ORG</b></span></div><div class="hof-bio"><span class="eyebrow">${esc(s.epithet||p.label)}</span><h2>${esc(name)}</h2>${s.realName?`<p class="hof-real-name">${esc(s.realName)}</p>`:''}${window.renderPlayerProfileFacts(window.HBSTV?.person(name),s)}</div></div>`;}
window.showPlayerProfile=p=>{
 const s=stats(p),record=window.HBSTV?.person(p.name);
 if(!record)return;
 document.querySelector('#detail').classList.remove('image-dialog');
 document.querySelector('#detail').classList.add('profile-dialog','registered-player-dialog');
 showDetail(window.renderUnifiedPlayerProfile(record,{...s,isHallOfFame:true,legacyAwards:window.getPlayerAwards?.(p)||[]}));
};
window.renderHallSection=blocks=>{const heading=blocks.find(b=>b.type==='heading'&&b.level===4)?.text;const p=players.find(p=>p.full===heading);if(!p)return '';const s=stats(p);return `<div class="hof-collection-profile is-hall-of-fame">${identity(p,s)}<button class="hof-open-profile" data-hof-profile="${players.indexOf(p)}">Ver perfil completo · Conquistas e recordes ↗</button></div>`;};
document.addEventListener('click',e=>{const b=e.target.closest('[data-hof-profile]');if(b)window.showPlayerProfile(players[Number(b.dataset.hofProfile)]);});
document.querySelector('#detail').addEventListener('close',()=>document.querySelector('#detail').classList.remove('profile-dialog'));
})();
