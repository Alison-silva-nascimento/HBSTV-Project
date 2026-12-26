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
    ['utility', 'Utility', 'Uso de utilitários']
  ];
  // Match statistics must be supplied independently from career achievements.
  // A record is displayed only when it has an identified source.
  window.HBSTV_PLAYER_PERFORMANCE = window.HBSTV_PLAYER_PERFORMANCE || {};
  const number = value => typeof value === 'number' && Number.isFinite(value);
  const format = (value, suffix = '') => number(value)
    ? new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2}).format(value) + suffix : '—';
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
    return `<section class="hof-player-stats" data-hof-panel="stats" role="tabpanel" aria-label="Player stats" hidden>
      <div class="ps-heading"><div><span class="eyebrow">HBSTV · DESEMPENHO</span><h3>Player stats</h3></div><span class="ps-status">${hasMetrics ? 'Dados documentados' : 'Aguardando estatísticas'}</span></div>
      <div class="ps-dashboard">
        <div class="ps-portrait">${hallOfFame?'<span class="ps-hof">HoF</span>':''}${portrait}<div class="ps-player-name"><strong>${esc(player.name)}</strong>${realName ? `<span>${esc(realName)}</span>` : ''}<small>${esc(countryLabel)}</small></div></div>
        <div class="ps-performance"><div class="ps-scope"><span>${number(data.maps) ? `${data.maps} mapas` : 'Mapas sem registro'}</span><span>${esc(data.period || 'Histórico de carreira')}</span></div>
          <div class="ps-ratings"><div><b>${format(data.tRating)}</b><span>T rating</span></div><div class="ps-rating"><strong>${format(data.rating)}</strong><span>Rating</span><small>${esc(data.ratingVersion || 'Sem versão registrada')}</small></div><div><b>${format(data.ctRating)}</b><span>CT rating</span></div></div>
          <div class="ps-metrics">${metrics.map(([key, label, description, suffix]) => `<div class="ps-metric" title="${esc(description)}"><strong>${format(data[key],suffix)}</strong><span>${label}</span><small>${number(data[key]) ? esc(description) : 'Sem registro'}</small></div>`).join('')}</div>
        </div>
      </div>
      ${!hasMetrics ? '<p class="ps-note">As métricas de partidas ainda não foram registradas. Títulos e prêmios não são usados para estimar rating ou habilidades.</p>' : ''}
      <div class="ps-skills">${skills.map(([key, label, description]) => { const value = data.skills?.[key], available = number(value) && value >= 0 && value <= 100; return `<div class="ps-skill${available ? '' : ' is-unrecorded'}"><details><summary><span>${label}</span><small>${available ? `${format(value)}/100` : 'Sem registro'}</small></summary><p>${description}. ${available ? 'Pontuação informada na fonte do registro.' : 'Pontuação ainda não registrada.'}</p></details><div class="ps-skill-track" ${available ? `role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"` : 'aria-hidden="true"'}><span style="width:${available ? value : 0}%"></span></div></div>`; }).join('')}</div>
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
