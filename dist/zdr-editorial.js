(() => {
  const id = 'zdr-player-of-the-month-2026-12';
  const image = 'assets/zdr-player-of-the-month-2026-12.jpeg';
  const title = 'ZDR é o Player of the Month de dezembro de 2026';
  const rating = 1.59;
  window.HBSTV_DOCUMENTED_COMPETITIVE_STATS = {
    zdr: [{
      mode: 'tournament', scope: 'monthly', period: '2026-12',
      rating, ratingVersion: 'Rating 3.0 · Dezembro de 2026',
      source: 'Arte da premiação Player of the Month · GSN Evo Storm 1.0',
      collected_at: '2026-12-30', approved_at: '2026-12-30'
    }]
  };
  window.renderZdrArticle = () => `<header class="hub-header"><span class="eyebrow">PLAYER OF THE MONTH · DEZEMBRO DE 2026</span><h2>${title}</h2><p>Alyson “ZDR” foi MVP da GSN Evo Storm 1.0 e encerrou a competição como vice-campeão.</p></header>
    <article class="hub-article editorial-article rn-season-article">
      <figure class="editorial-top1-figure"><img src="${image}" alt="Arte da premiação de ZDR em dezembro de 2026" width="1199" height="1312" decoding="async"><figcaption>Alyson “ZDR” · Player of the Month de dezembro de 2026.</figcaption></figure>
      <p>O mês de dezembro rendeu a Alyson “ZDR”, também conhecido como Zeldris, o prêmio de Player of the Month. Na GSN Evo Storm 1.0, ele foi eleito MVP e terminou o torneio como vice-campeão.</p>
      <h3>Rating 3.0 de 1,59</h3>
      <p>A arte da premiação registra 1,59 no Rating 3.0. O valor está disponível no Rating Atual do perfil de ZDR, no recorte de torneio de dezembro de 2026.</p>
      <div class="editorial-actions"><a class="hub-button" href="#jogador/zdr">Ver perfil de ZDR ↗</a></div>
    </article>`;
  window.HBSTV_EDITORIAL_FEATURES.unshift({
    id, title, category: 'Player of the Month', season: 2026, mark: 'ZDR',
    text: 'ZDR fechou dezembro com Rating 3.0 de 1,59, MVP e vice-campeonato na GSN Evo Storm 1.0.',
    stats: [['Rating 3.0', '1,59'], ['GSN Evo Storm 1.0', 'MVP']]
  });
})();
