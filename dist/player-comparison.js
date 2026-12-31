(() => {
  const H = window.HBSTV;
  const esc = escapeHtml;
  const ranks = player => [...new Map(player.rankings.map(row => [row.year, row.rank])).entries()].sort((a,b)=>a[0]-b[0]);
  const medal = (year, rank) => `<div class="pc-medal"><small>${year}</small><b class="pc-place pc-place-${rank ? Math.min(rank,4) : 0}" aria-label="${rank ? 'Posição '+rank : 'Sem classificação'}">${rank ?? '—'}</b></div>`;
  window.renderPlayerComparisonEntry = player => {
    const history = ranks(player);
    const wins = history.filter(([,rank])=>rank===1).length;
    return `<section class="gp-section pc-section"><div class="gp-section-head"><div><h3>Top 20 History</h3><p class="pc-count">${history.length} ${history.length===1?'aparição':'aparições'} · ${wins}× Top 1</p></div><button type="button" class="hub-button" data-compare-player="${esc(player.id)}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h15m-4-4 4 4-4 4m5 6H5m4-4-4 4 4 4"/></svg>Comparar</button></div>${history.length ? '<div class="pc-medals">'+history.map(([year,rank])=>`<div class="pc-medal"><b class="pc-place pc-place-${Math.min(rank,4)}" aria-label="Posição ${rank}">${rank}</b><small>${year}</small></div>`).join('')+'</div>' : '<p class="gp-empty">Sem participação documentada.</p>'}</section>`;
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'pc-dialog';
  dialog.setAttribute('aria-labelledby','pc-heading');
  const metricLabels = ['Títulos','Tier S+','Tier S','Majors','MVPs','EVPs','Participações no Top 20','Vezes no Top 1','Melhor posição','Primeiro ano','Último ano'];
  const legacy = player => {
    const titles = window.getPlayerTitleRecords(player);
    const events = titles.map(row=>H.event(row.id));
    const history = ranks(player);
    return [titles.length,events.filter(e=>e?.tier==='S+').length,events.filter(e=>e?.tier==='S').length,
      events.filter(e=>e?.major).length,window.getPlayerAwardRecords(player,'mvps').length,window.getPlayerAwardRecords(player,'evps').length,
      history.length,history.filter(([,rank])=>rank===1).length,history.length?'#'+Math.min(...history.map(([,rank])=>rank)):'—',
      history[0]?.[0]??'—',history.at(-1)?.[0]??'—'];
  };
  const number = (value, suffix='') => Number.isFinite(value) ? new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(value)+suffix : '—';
  const kd = value => Number.isFinite(value) ? value.toFixed(2)+'%' : '—';
  const table = (names, labels, left, right) => `<table class="pc-table"><thead><tr><th scope="col">Métrica</th><th scope="col">${esc(names[0])}</th><th scope="col">${esc(names[1])}</th></tr></thead><tbody>${labels.map((label,i)=>`<tr><th scope="row">${esc(label)}</th><td>${esc(left[i])}</td><td>${esc(right[i])}</td></tr>`).join('')}</tbody></table>`;
  async function load(kind, id) {
    try {
      const response = await fetch('/api/'+kind+'?player='+encodeURIComponent(id));
      return response.ok ? (await response.json()).records || [] : [];
    } catch {return [];}
  }
  async function performance(host, players) {
    const [accounts, competitive] = await Promise.all(['account-stats','player-stats'].map(kind=>Promise.all(players.map(p=>load(kind,p.id)))));
    const snapshots = accounts.map(rows=>rows[0]);
    const names = players.map(p=>p.name);
    if (snapshots.some(Boolean)) {
      const dates = snapshots.map(row=>row?.capturedAt || row?.approvedAt?.slice(0,10) || 'Sem registro');
      host.insertAdjacentHTML('beforeend',`<h3>Conta in-game</h3>${table(names,['Data da coleta','Rating All-Time','K/D in-game'],...snapshots.map((row,i)=>[dates[i],number(row?.allTimeRating?.value),kd(row?.kd)]))}`);
    }
    const key = row => JSON.stringify([row.source,row.mode,row.scope,row.period,row.ratingVersion??null,row.scope==='cumulative'?row.collected_at:null]);
    const sorted = [...competitive[0]].sort((a,b)=>b.collected_at.localeCompare(a.collected_at));
    const left = sorted.find(row=>competitive[1].some(other=>key(other)===key(row)));
    const right = left && competitive[1].filter(row=>key(row)===key(left)).sort((a,b)=>b.collected_at.localeCompare(a.collected_at))[0];
    if (left && right) {
      host.insertAdjacentHTML('beforeend',`<h3>Desempenho competitivo</h3><p>${esc([left.source,left.mode,left.scope==='monthly'?'Mensal':'Acumulado',left.period,left.ratingVersion].filter(Boolean).join(' · '))}</p>${table(names,['Rating Atual','K/D competitivo','Win rate','MMR'],...[left,right].map(row=>[number(row.rating),kd(row.kd),number(row.winRate,'%'),number(row.mmr)]))}`);
    } else if (competitive.some(rows=>rows.length)) {
      host.insertAdjacentHTML('beforeend','<p>Sem recorte competitivo aprovado em comum.</p>');
    }
    if (!host.children.length) host.textContent='Sem estatísticas aprovadas disponíveis para comparação.';
  }
  function render(players) {
    const history = players.map(p=>new Map(ranks(p)));
    const years = [...new Set(history.flatMap(map=>[...map.keys()]))].sort((a,b)=>a-b);
    const regions = new Intl.DisplayNames(['pt-BR'],{type:'region'});
    dialog.querySelector('[data-pc-results]').innerHTML = `<div class="pc-pair">${players.map((p,i)=>{
      const photo=window.getPlayerPortrait(p.id);
      const hof=window.isHallOfFamePlayer(p);
      const country=p.nationality||p.rankings.at(0)?.country;
      return `<section class="pc-player${hof?' pc-hof':''}"><h3>${esc(p.name)}</h3><p>${esc([country?regions.of(country):'País sem registro',p.retired?'Aposentado':p.active?'Em atividade':'Status sem registro',hof?'Hall of Fame':''].filter(Boolean).join(' · '))}</p>${photo?`<img src="${esc(photo.src)}" alt="${esc(photo.alt)}">`:'<div class="pc-no-photo">Sem retrato</div>'}<h4>Top 20 History</h4>${years.length?`<div class="pc-medals">${years.map(year=>medal(year,history[i].get(year))).join('')}</div>`:'<p>Sem participação documentada.</p>'}</section>`;
    }).join('')}</div><h3>Legado histórico</h3>${table(players.map(p=>p.name),metricLabels,...players.map(legacy))}<div class="pc-performance" aria-live="polite"></div>`;
    void performance(dialog.querySelector('.pc-performance'),players);
  }
  document.addEventListener('click', event=>{
    const button = event.target.closest('[data-compare-player]');
    if (!button) return;
    if (!dialog.isConnected) document.body.append(dialog);
    const all = [...H.db.players].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    const options = all.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
    dialog.innerHTML=`<header><h2 id="pc-heading">HBSTV · Player Comparison</h2><form method="dialog"><button class="hub-button">Fechar</button></form></header><div class="pc-pair pc-selectors"><label>Jogador 1<select>${options}</select></label><label>Jogador 2<select>${options}</select></label></div><div data-pc-results></div>`;
    const [left,right]=dialog.querySelectorAll('select');
    left.value=button.dataset.comparePlayer;
    right.value=(H.person(left.value==='shelzz'?'4i20':'shelzz')||all.find(p=>p.id!==left.value)).id;
    const update=()=>render([H.person(left.value),H.person(right.value)]);
    left.onchange=right.onchange=update;
    dialog.showModal();
    update();
  });
})();
