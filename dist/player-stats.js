(() => {
  const esc = escapeHtml;
  const metrics = [
    ['roundSwing', 'Round swing', 'Impacto na probabilidade de vitória do round', '%'],
    ['dpr', 'DPR', 'Mortes por round', ''],
    ['kast', 'KAST', 'Rounds com kill, assistência, sobrevivência ou troca', '%'],
    ['multiKill', 'Multi-kill', 'Rounds com duas ou mais eliminações', '%'],
    ['adr', 'ADR', 'Dano médio por round', ''],
    ['kpr', 'KPR', 'Eliminações por round', '']
  ];
  const skills = [
    ['firepower', 'Firepower', 'Poder de fogo'],
    ['entrying', 'Entrying', 'Atuação como primeiro contato'],
    ['trading', 'Trading', 'Trocas de eliminações'],
    ['opening', 'Opening', 'Duelos de abertura'],
    ['closing', 'Closing', 'Fechamento de rounds'],
    ['sniping', 'Sniping', 'Atuação com sniper'],
    ['clutching', 'Clutching', 'Desempenho em situações de clutch']
  ];
  const shelzzSkills = {firepower:82, entrying:68, opening:70, sniping:30, trading:68, closing:85, clutching:85};
  const skillsFor = (playerId, recorded) => playerId === 'shelzz' ? shelzzSkills : recorded;
  const skillSource = playerId => playerId === 'shelzz' ? 'Avaliação editorial HBSTV.' : 'Pontuação informada na fonte.';
  // Match statistics must be supplied independently from career achievements.
  // A record is displayed only when it has an identified source.
  window.HBSTV_PLAYER_PERFORMANCE = window.HBSTV_PLAYER_PERFORMANCE || {};
  const number = value => typeof value === 'number' && Number.isFinite(value);
  const format = (value, suffix = '') => number(value)
    ? new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2}).format(value) + suffix : '—';
  const modes = {queue:'Queue',cvc:'CvC',tournament:'Torneio'};
  const display = format;
  const displayKd = value => number(value) ? value.toFixed(2)+'%' : '—';
  function showSnapshot(panel, rows, selected) {
    const latest = rows[selected];
    const history = rows.filter(row => row.mode === latest.mode && row.scope === latest.scope && row.scope === 'monthly' && row.period !== latest.period);
    panel.querySelector('.ps-status').textContent = 'Dados documentados';
    panel.querySelector('.ps-scope').innerHTML = `<span>${esc(modes[latest.mode])}</span><span>${latest.scope==='monthly'?'Mensal':'Acumulado'} · ${esc(latest.period)}</span>`;
    const ratings = panel.querySelectorAll('.ps-ratings > div');
    ratings[0].querySelector('b').textContent = display(latest.tRating);
    const tournamentRating = latest.tournamentRating;
    const estimated = !number(latest.rating) && number(tournamentRating?.value);
    const rankedOrCw = ['queue','cvc'].includes(latest.mode) && number(latest.rating)
      && latest.rating >= 0 && latest.rating <= 100;
    panel.querySelector('[data-current-rating]').textContent = estimated
      ? tournamentRating.value.toFixed(2) + '%' : display(latest.rating, rankedOrCw ? '%' : '');
    panel.querySelector('[data-current-arc]').setAttribute('stroke-dasharray',
      `${estimated ? Math.min(100, Math.max(0, tournamentRating.value)) : rankedOrCw ? latest.rating : 0} 100`);
    panel.querySelector('[data-current-caption]').textContent = estimated
      ? 'Torneio · Estimativa HBSTV'
      : rankedOrCw ? 'Rating com recorte em Rankeds e CWs'
      : latest.ratingVersion || `${modes[latest.mode]} · ${latest.period}`;
    ratings[1].querySelector('b').textContent = display(latest.ctRating);
    panel.querySelectorAll('.ps-metric').forEach((card,i)=>{
      const [key,,description,suffix] = metrics[i];
      card.querySelector('strong').textContent = display(latest[key],suffix);
      card.querySelector('small').textContent = number(latest[key]) ? description : 'Sem registro';
    });
    panel.querySelectorAll('.ps-skill').forEach((card,i)=>{
      const value = skillsFor(panel.dataset.playerId, latest.skills)?.[skills[i][0]];
      const available = number(value) && value>=0 && value<=100;
      card.classList.toggle('is-unrecorded', !available);
      card.querySelector('summary small').textContent = available ? `${format(value)}%` : '—';
      card.querySelector('details p').textContent = skills[i][2] + '. ' + (available ? skillSource(panel.dataset.playerId) : 'Pontuação ainda não registrada.');
      const track = card.querySelector('.ps-skill-track');
      track.querySelector('span').style.width = available ? value+'%' : '0%';
      if (available) {
        track.removeAttribute('aria-hidden');
        track.setAttribute('role','meter');
        track.setAttribute('aria-label',skills[i][1]);
        track.setAttribute('aria-valuemin','0');
        track.setAttribute('aria-valuemax','100');
        track.setAttribute('aria-valuenow',String(value));
      } else {
        for (const attribute of ['role','aria-label','aria-valuemin','aria-valuemax','aria-valuenow']) track.removeAttribute(attribute);
        track.setAttribute('aria-hidden','true');
      }
    });
    const fields = [['matches','Partidas'],['kills','Kills'],['deaths','Deaths'],['kd','K/D'],['winRate','Win rate','%'],['wins','Vitórias'],['losses','Derrotas'],['mmr','MMR'],['maps','Mapas']];
    const info = panel.querySelector('[data-competitive-summary]');
    info.innerHTML = `<label>Recorte <select>${rows.map((row,i)=>`<option value="${i}"${i===selected?' selected':''}>${esc(modes[row.mode])} · ${row.scope==='monthly'?'Mensal':'Acumulado'} · ${esc(row.period)}</option>`).join('')}</select></label>
      <div class="ps-career"><h4>Desempenho competitivo</h4><div>${fields.map(([key,label,suffix])=>`<div><b>${key==='kd'?displayKd(latest[key]):display(latest[key],suffix)}</b><span>${label}</span></div>`).join('')}<div><b>${esc(latest.level || '—')}</b><span>Nível competitivo</span></div></div></div>
      <p class="ps-source">Fonte: ${esc(latest.source)} · Coleta: ${esc(latest.collected_at)} · Atualização: ${esc(latest.approved_at.slice(0,10))}</p>
      <p class="ps-source">Overall HBSTV · — <span class="ps-unavailable">Em validação</span></p>
      ${history.length ? `<details><summary>Histórico mensal · ${esc(modes[latest.mode])}</summary><ul>${history.map(row=>`<li>${esc(row.period)} · Rating ${display(row.rating)} · K/D ${displayKd(row.kd)} · Partidas ${display(row.matches)}</li>`).join('')}</ul></details>` : ''}`;
    const details = (title, items, columns) => !items?.length ? '' : `<details open><summary>${title} · ${items.length}</summary><ul>${items.map(item=>`<li><strong>${esc(item.label)}</strong> · ${columns.map(column=>column(item)).join(' · ')}</li>`).join('')}</ul></details>`;
    info.insertAdjacentHTML('beforeend',
      details('Por mapa · agregado do StrikeHub',latest.mapStats,[
        row=>`${display(row.matches)} partidas`,row=>`Vitórias ${display(row.winRate,'%')}`,
        row=>`K/D ${displayKd(row.kd)}`,row=>`Rating ${display(row.rating)}`
      ]));
    info.querySelector('select').onchange = event => showSnapshot(panel, rows, Number(event.target.value));
    panel.querySelector('.ps-note')?.remove();
  }
  async function loadSnapshots(panel) {
    if (!panel || panel.dataset.statsLoaded) return;
    panel.dataset.statsLoaded = 'true';
    const documented = window.HBSTV_DOCUMENTED_COMPETITIVE_STATS?.[panel.dataset.playerId] || [];
    let records = [];
    try {
      const response = await fetch('/api/player-stats?player='+encodeURIComponent(panel.dataset.playerId));
      if (!response.ok) throw new Error('Stats unavailable');
      records = (await response.json()).records || [];
    } catch {
      if (!documented.length) delete panel.dataset.statsLoaded;
    }
    const recorte = row => [row.mode, row.scope, row.period].join(':');
    const combined = new Map(documented.map(row => [recorte(row), row]));
    for (const row of records) {
      const key = recorte(row);
      const fallback = combined.get(key);
      combined.set(key, fallback && !number(row.rating)
        ? {...row, rating: fallback.rating, ratingVersion: fallback.ratingVersion}
        : row);
    }
    const sorted = [...combined.values()].sort((a,b)=>b.collected_at.localeCompare(a.collected_at));
    if (sorted.length) showSnapshot(panel, sorted, 0);
  }
  window.renderHofStatsNavigation = () => `<nav class="hof-view-tabs" role="tablist" aria-label="Visualização do jogador"><button type="button" role="tab" aria-selected="true" tabindex="0" data-hof-view="overview">Perfil</button><button type="button" role="tab" aria-selected="false" tabindex="-1" data-hof-view="stats">Player stats</button></nav>`;
  window.renderHofPlayerStats = (player, summary = {}) => {
    if (!player) return '';
    const raw = window.HBSTV_PLAYER_PERFORMANCE[player.id];
    const data = raw && typeof raw.source === 'string' && raw.source.trim() ? raw : {};
    const hasMetrics = ['rating', 'tRating', 'ctRating', ...metrics.map(row => row[0])].some(key => number(data[key]));
    const titleCount = summary.titleCount ?? window.getPlayerTitleRecords?.(player)?.length ?? player.titles.length;
    const mvpCount = window.getPlayerAwardRecords?.(player,'mvps').length ?? player.mvps.length;
    const evpCount = window.getPlayerAwardRecords?.(player,'evps').length ?? player.evps.length;
    const rankings = summary.rankings || player.rankings;
    const country = player.nationality || player.country || player.rankings.find(row => row.country)?.country;
    let countryLabel = 'Nacionalidade sem registro';
    try { if (country) countryLabel = /^[a-z]{2}$/i.test(country) ? new Intl.DisplayNames(['pt-BR'], {type:'region'}).of(country.toUpperCase()) : country; } catch {}
    const hallOfFame = summary.isHallOfFame ?? window.isHallOfFamePlayer?.(player) ?? player.hallOfFame ?? false;
    const realName = summary.realName || player.realNames.at(-1) || '';
    const portrait = window.renderPlayerPortrait?.(player.name) || '<img src="assets/player-silhouette.svg" alt="Retrato não disponível">';
    return `<section class="hof-player-stats" data-hof-panel="stats" data-player-id="${esc(player.id)}" role="tabpanel" aria-label="Player stats" hidden>
      <div class="ps-heading"><div><span class="eyebrow">HBSTV · DESEMPENHO</span><h3>Player stats</h3></div><span class="ps-status">${hasMetrics ? 'Dados documentados' : 'Aguardando estatísticas'}</span></div>
      <div class="ps-dashboard">
        <div class="ps-portrait">${hallOfFame?'<span class="ps-hof">HoF</span>':''}${portrait}<div class="ps-player-name"><strong>${esc(player.name)}</strong>${realName ? `<span>${esc(realName)}</span>` : ''}<small>${esc(countryLabel)}</small></div></div>
        <div class="ps-main">
      <div class="ps-rating-pair">
        <div class="ps-all-time-rating"><h4>Rating All-Time</h4><div class="ps-all-time-gauge"><svg viewBox="0 0 140 70" aria-hidden="true"><path d="M 3,68 A 67,65 0 0,1 137,68"/><path data-all-time-arc d="M 3,68 A 67,65 0 0,1 137,68" pathLength="100" stroke-dasharray="0 100"/></svg><b data-all-time-value>—</b></div><small data-all-time-caption>Em calibração · acumulado da conta</small></div>
        <div class="ps-current-rating"><h4>Rating Atual</h4><div class="ps-all-time-gauge"><svg viewBox="0 0 140 70" aria-hidden="true"><path d="M 3,68 A 67,65 0 0,1 137,68"/><path data-current-arc d="M 3,68 A 67,65 0 0,1 137,68" pathLength="100" stroke-dasharray="0 100"/></svg><b data-current-rating>${format(data.rating)}</b></div><small data-current-caption>${number(data.rating)?'Rating StrikeHub':'Sem registro competitivo'}</small></div>
      </div>
      <div data-account-stats></div>
        </div>
      </div>
      <div class="ps-competitive">
        <div data-competitive-summary></div>
        <div class="ps-performance"><div class="ps-scope"><span>Métricas competitivas avançadas</span><span>${esc(data.period || 'Sem recorte registrado')}</span></div>
          <div class="ps-ratings"><div><b>${format(data.tRating)}</b><span>T rating</span></div><div><b>${format(data.ctRating)}</b><span>CT rating</span></div></div>
          <div class="ps-metrics">${metrics.map(([key, label, description, suffix]) => `<div class="ps-metric" title="${esc(description)}"><strong>${format(data[key],suffix)}</strong><span>${label}</span><small>${number(data[key]) ? esc(description) : 'Sem registro'}</small></div>`).join('')}</div>
        </div>
      </div>
      ${!hasMetrics ? '<p class="ps-note">As métricas de partidas ainda não foram registradas. Títulos e prêmios não são usados para estimar rating ou habilidades.</p>' : ''}
      <p class="ps-source ps-unavailable">— Estatística indisponível para o recorte.</p>
      <div class="ps-skills">${skills.map(([key, label, description]) => { const value = skillsFor(player.id, data.skills)?.[key], available = number(value) && value >= 0 && value <= 100; return `<div class="ps-skill${available ? '' : ' is-unrecorded'}"><details><summary><span>${label}</span><small>${available ? `${format(value)}%` : 'Sem registro'}</small></summary><p>${description}. ${available ? skillSource(player.id) : 'Pontuação ainda não registrada.'}</p></details><div class="ps-skill-track" ${available ? `role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"` : 'aria-hidden="true"'}><span style="width:${available ? value : 0}%"></span></div></div>`; }).join('')}</div>
      <div data-account-submit></div>
      <div class="ps-career"><h4>Histórico documentado</h4><div>${[[titleCount,'Títulos'],[mvpCount,'MVPs'],[evpCount,'EVPs'],[rankings.length,'Top 20 anuais']].map(([value,label])=>`<div><b>${esc(value)}</b><span>${label}</span></div>`).join('')}</div></div>
      ${data.source ? `<p class="ps-source">Fonte: ${esc(data.source)}</p>` : ''}
    </section>`;
  };
  function activate(button) {
    const profile = button.closest('.hof-profile');
    if (!profile) return;
    const view = button.dataset.hofView;
    profile.querySelectorAll('[data-hof-view]').forEach(tab => {
      const active = tab === button;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    profile.querySelectorAll('[data-hof-panel]').forEach(panel => panel.hidden = panel.dataset.hofPanel !== view);
    const identity = profile.querySelector('.hof-identity');
    if (identity) identity.hidden = view === 'stats';
    const shortcuts = profile.closest('.hub-full-profile')?.querySelector('.mobile-profile-tabs');
    if (shortcuts) shortcuts.hidden = view === 'stats';
    if (view === 'stats') {
      const panel=profile.querySelector('[data-hof-panel="stats"]');
      void loadSnapshots(panel);
      void window.loadAccountStats?.(panel);
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-hof-view]');
    if (button) activate(button);
  });
  document.addEventListener('keydown', event => {
    const button = event.target.closest('[data-hof-view]');
    if (!button || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...button.parentElement.querySelectorAll('[data-hof-view]')];
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(button) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[index].focus();
    activate(tabs[index]);
  });
})();
