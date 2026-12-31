const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {test} = require('node:test');

function setup(profiles = false) {
  const context = {window:{}, Intl, document:{addEventListener() {}, querySelector() { return {addEventListener() {}}; }},
    escapeHtml: value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))};
  for (const file of ['archive-data','database-data','player-stats']) {
    vm.runInNewContext(fs.readFileSync(`dist/${file}.js`, 'utf8'), context);
  }
  if (profiles) {
    const window = context.window, db = window.HBSTV_DATABASE;
    const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
    window.HBSTV_PLAYER_INDEX = {players:db.players, aliases:db.aliases};
    window.HBSTV_TEAMS = db.teams;
    window.HBSTV = {
      db,
      key: value => normalize(db.aliases[normalize(value)] || value).replace(/0/g,'o'),
      event: id => db.events.find(event => event.id === id),
      eventHref: id => '#campeonato/' + encodeURIComponent(id)
    };
    for (const file of ['player-profile-facts','general-players']) {
      vm.runInNewContext(fs.readFileSync(`dist/${file}.js`, 'utf8'), context);
    }
  }
  return context.window;
}

test('every Hall of Fame player can render stats with unrecorded match metrics', () => {
  const window = setup(), db = window.HBSTV_DATABASE;
  const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const key = value => normalize(db.aliases[normalize(value)] || value).replace(/0/g,'o');
  const ids = new Set(db.players.filter(player => player.hallOfFame).map(player => player.id));
  for (const page of window.RANKS_ARCHIVE.pages.filter(page => /^hall-of-fame/.test(page.slug))) {
    for (const section of page.sections) {
      const full = section.blocks.find(block => block.type === 'heading' && block.level === 4)?.text;
      if (!full) continue;
      const nick = full.match(/(?:´´|“|”|"|''|‘)([^´“”"‘]+?)(?:´´|“|”|"|''|‘)/)?.[1]?.trim() || full;
      ids.add(key(nick));
    }
  }
  assert(ids.size >= 29);
  for (const id of ids) {
    const player = db.players.find(player => player.id === id);
    assert(player, id);
    const html = window.renderHofPlayerStats(player);
    assert(html.includes('data-hof-panel="stats"'), id);
    assert(html.includes('Aguardando estatísticas'), id);
    assert.equal((html.match(/class="ps-metric"/g) || []).length, 6, id);
    assert.equal((html.match(/class="ps-skill(?: |")/g) || []).length, 7, id);
    assert(html.includes('Clutching'), id);
    if (id === 'shelzz') {
      assert.deepEqual([...html.matchAll(/aria-valuenow="(\d+)"/g)].map(match=>Number(match[1])), [82,68,68,70,85,30,85]);
    } else {
      assert(!html.includes('role="meter"'), id);
    }
  }
});

test('documented zero values render as zero, while missing values stay unrecorded', () => {
  const window = setup(), player = window.HBSTV_DATABASE.players.find(player => player.id === 'rn');
  window.HBSTV_PLAYER_PERFORMANCE.rn = {source:'Registro de teste', rating:0, roundSwing:0, skills:{firepower:0}};
  const html = window.renderHofPlayerStats(player);
  assert(html.includes('Dados documentados'));
  assert(html.includes('<strong>0%</strong>'));
  assert(html.includes('aria-valuenow="0"'));
  assert(html.includes('Fonte: Registro de teste'));
  assert(html.includes('Sem registro'));
});

test('unattributed stats and invalid skill values are not rendered as performance', () => {
  const window = setup(), player = window.HBSTV_DATABASE.players.find(player => player.id === 'rn');
  window.HBSTV_PLAYER_PERFORMANCE.rn = {rating:1.95, skills:{firepower:95}};
  let html = window.renderHofPlayerStats(player);
  assert(html.includes('Aguardando estatísticas'));
  assert(!html.includes('95%'));
  window.HBSTV_PLAYER_PERFORMANCE.rn = {source:'<img>', skills:{firepower:101, utility:-1}};
  html = window.renderHofPlayerStats(player);
  assert(!html.includes('role="meter"'));
  assert(html.includes('Fonte: &lt;img&gt;'));
});

test('all players share the same section order and both profile views', () => {
  const window = setup(true);
  for (const player of window.HBSTV_DATABASE.players) {
    const html = window.renderUnifiedPlayerProfile(player);
    const headings = [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(match => match[1]).filter(label => label !== 'MVS · Melhor sniper');
    assert.deepEqual(headings, [...(player.awards.length?['Awards vencidos']:[]),'MVPs','EVPs','Títulos conquistados','Equipes no histórico','Player stats'], player.name);
    assert(html.includes('data-hof-view="overview"'), player.name);
    assert(html.includes('data-hof-view="stats"'), player.name);
    assert(html.includes('<dt>Top 20</dt>'), player.name);
    assert(!html.includes('Melhor posição anual'), player.name);
    assert(!html.includes('Top 20 · Histórico anual'), player.name);
    assert(html.includes('Títulos registrados</span>'), player.name);
    assert(html.includes('Top 20 anuais</span>'), player.name);
  }
});

test('normal and HoF profiles use the same template with distinct theme and tag', () => {
  const window = setup(true), player = window.HBSTV_DATABASE.players.find(player => player.id === 'pedrin');
  const normal = window.renderUnifiedPlayerProfile(player, {isHallOfFame:false});
  const hof = window.renderUnifiedPlayerProfile(player, {isHallOfFame:true});
  assert(!normal.includes('gp-profile unified-player-profile is-hall-of-fame'));
  assert(hof.includes('gp-profile unified-player-profile is-hall-of-fame'));
  assert(normal.includes('<span class="hof-player-label">JOGADOR</span>'));
  assert(hof.includes('<span class="hof-player-label">HoF</span>'));
  assert(!normal.includes('class="ps-hof"'));
  assert(hof.includes('class="ps-hof"'));
  const baseHeadings = html => [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(match => match[1]);
  assert.deepEqual(baseHeadings(normal), baseHeadings(hof));
});

test('compact Top 20 shows all recorded seasons and keeps country fallback', () => {
  const window = setup(true), player = window.HBSTV_DATABASE.players.find(player => player.id === 'shelzz');
  const rankings = player.rankings.map(({year,rank}) => ({year,rank}));
  const facts = window.renderPlayerProfileFacts(player, {rankings});
  for (const ranking of rankings) {
    assert(facts.includes(`<b>#${ranking.rank}</b> <small>(${ranking.year})</small>`));
  }
  assert(facts.includes('<dt>Nacionalidade</dt><dd>Brasil</dd>'));
});

test('Major Champion precedes MVP and EVP rows and only documented Major awards count', () => {
  const window = setup(true), db = window.HBSTV_DATABASE;
  for (const player of db.players) {
    const facts = window.renderPlayerProfileFacts(player);
    assert(facts.includes('<dt>Major Champion</dt>'), player.name);
    assert(!facts.includes('Conquistas de Majors'), player.name);
    for (const [field,label] of [['mvps','Major MVP'],['evps','Major EVP']]) {
      const ids = new Set(player[field].filter(record => record.major || db.events.find(event => event.id === record.id)?.major).map(record => record.id));
      for (const event of db.events.filter(event => event.major && event[field].includes(player.id))) ids.add(event.id);
      assert.equal(facts.includes(`<dt>${label}</dt>`), ids.size > 0, player.name + ' ' + label);
      if (ids.size) {
        assert(facts.includes(`${ids.size}× ${label}`), player.name);
        assert(facts.indexOf('<dt>Major Champion</dt>') < facts.indexOf(`<dt>${label}</dt>`));
      }
    }
  }
});

test('Major awards deduplicate editions and do not infer Major status from the tournament name', () => {
  const window = setup(true), db = window.HBSTV_DATABASE;
  const major = db.events.find(event => event.major);
  const ordinary = db.events.find(event => /MAJOR CUP/i.test(event.title) && !event.major);
  assert(ordinary);
  const original = window.HBSTV.event;
  window.HBSTV.event = id => id === 'old-major-id' ? major : original(id);
  const player = {id:'test-fixture', name:'Teste', teams:[], titles:[], awards:[], rankings:[],
    mvps:[{id:major.id,major:true},{id:'old-major-id',major:true}],
    evps:[{id:ordinary.id,title:ordinary.title,major:false}]};
  const html = window.renderPlayerProfileFacts(player);
  assert(html.includes('1× Major MVP'));
  assert(!html.includes('<dt>Major EVP</dt>'));
});


test('profile counters ignore historical MVP totals and count only linked editions', () => {
  const window = setup(true), db = window.HBSTV_DATABASE;
  for(const p of db.players){
    const records=window.getPlayerAwardRecords(p,'mvps');
    assert.equal(records.length,new Set(db.events.filter(e=>e.mvps.includes(p.id)).map(e=>e.id)).size,p.name);
    const profile=window.renderUnifiedPlayerProfile(p,{mvps:9999});
    assert(profile.includes(`<b>${records.length}</b><span>MVPs</span>`),p.name);
    assert(profile.includes(`<dt>MVPs Registrados</dt><dd>${records.length}</dd>`),p.name);
    assert(!profile.includes('>9999<'),p.name);
  }
});

test('approved championship additions and edits update title, MVP and EVP counters without duplication', () => {
  const window=setup(true),db=window.HBSTV_DATABASE,core=require('../dist/registry-core.js');
  const p=db.players.find(p=>p.id==='4i2o'),other=db.players.find(p=>p.id==='rn');
  const titlesBefore=window.getPlayerTitleRecords(p).length,mvpsBefore=window.getPlayerAwardRecords(p,'mvps').length,evpsBefore=window.getPlayerAwardRecords(p,'evps').length;
  const payload={eventId:'',title:'TEST | Profile Update',year:2026,organizer:'TEST',teamName:'Test team',teamTag:'PROFILE_TEST',roster:[p.name],mvps:[p.name],evps:[other.name],major:false,note:'Local test fixture',logo:'',teamLogo:''};
  core.project(db,[{id:'profile-test',payload}]);
  core.project(db,[{id:'profile-test',payload}]);
  assert.equal(window.getPlayerTitleRecords(p).length,titlesBefore+1);
  assert.equal(window.getPlayerAwardRecords(p,'mvps').length,mvpsBefore+1);
  assert(window.renderUnifiedPlayerProfile(p).includes(`<b>${mvpsBefore+1}</b><span>MVPs</span>`));
  core.project(db,[{id:'profile-test',payload:{...payload,mvps:[other.name],evps:[p.name]}}]);
  assert.equal(window.getPlayerTitleRecords(p).length,titlesBefore+1);
  assert.equal(window.getPlayerAwardRecords(p,'mvps').length,mvpsBefore);
  assert.equal(window.getPlayerAwardRecords(p,'evps').length,evpsBefore+1);
  const html=window.renderUnifiedPlayerProfile(p);
  assert(html.includes(`<b>${evpsBefore+1}</b><span>EVPs</span>`));
  assert(html.includes(`<b>${titlesBefore+1}</b><span>Títulos registrados</span>`));
});

test('award sections are omitted when empty and legacy documented awards remain visible', () => {
  const window=setup(true),p=window.HBSTV_DATABASE.players.find(p=>p.awards.length===0);
  assert(!window.renderUnifiedPlayerProfile(p).includes('<h3>Awards vencidos</h3>'));
  const legacy=[{category:'Categoria de teste',years:[2020]}];
  const html=window.renderUnifiedPlayerProfile(p,{legacyAwards:legacy});
  assert(html.includes('<h3>Awards vencidos</h3>'));
  assert(html.includes('Categoria de teste'));
});

test('HoF initialization waits for deferred registry helpers before rendering MVP leaders', () => {
  const callbacks = new Map(), output = {innerHTML:''};
  const context = {window:{}, players:[{name:'4i20',mvps:22,label:'THE GOAT'}],
    escapeHtml:value=>String(value), normalizeText:value=>String(value).toLowerCase(),
    document:{readyState:'interactive',
      addEventListener(type,handler) { callbacks.set(type,handler); },
      querySelector(selector) { return selector === '#ranking' ? output : {value:'',addEventListener() {}}; }}
  };
  vm.runInNewContext(fs.readFileSync('dist/profiles.js','utf8'),context);
  assert.equal(typeof context.window.showPlayerProfile,'function');
  assert(callbacks.has('DOMContentLoaded'));
  assert.equal(output.innerHTML,'');
  context.window.HBSTV={person:()=>({mvps:Array(9).fill({})})};
  context.window.getPlayerAwardRecords=player=>player.mvps;
  context.window.renderPlayerAvatar=()=>'';
  callbacks.get('DOMContentLoaded')();
  assert(output.innerHTML.includes('<em>9</em>'));
  assert(!output.innerHTML.includes('<em>22</em>'));
});
