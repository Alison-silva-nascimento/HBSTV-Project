import canonical from '../stats-catalog.mjs';

const fold = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ids = new Set(canonical.players.map(player => player.id));
const aliases = new Map();
for (const player of canonical.players) {
  for (const nick of [player.id, player.name, ...player.aliases]) {
    const key = fold(nick);
    if (!aliases.has(key)) aliases.set(key, new Set());
    aliases.get(key).add(player.id);
  }
}
for (const [alias, target] of Object.entries(canonical.aliases)) {
  const candidates = aliases.get(fold(target));
  if (!candidates) continue;
  aliases.set(fold(alias), new Set([...(aliases.get(fold(alias)) || []), ...candidates]));
}

const counts = ['kills','deaths','matches','wins','losses','maps'];
const metrics = ['rating','tRating','ctRating','kd','winRate','mmr','roundSwing','dpr','kast','multiKill','adr','kpr'];
const skills = ['firepower','entrying','trading','opening','closing','sniping','utility','clutching'];
const detailLists = ['mapStats','matchHistory','tournamentStats'];
const modes = ['queue','cvc','tournament'];
const scopes = ['monthly','cumulative'];
function withDerivedMetrics(data) {
  const result = {...data};
  const matches = data.matchHistory;
  if (matches?.length && (data.matches == null || data.matches === matches.length)) {
    result.matches ??= matches.length;
    for (const key of ['kills','deaths']) {
      if (matches.every(row => Number.isFinite(row[key]))) result[key] ??= matches.reduce((sum,row)=>sum+row[key],0);
    }
    if (matches.every(row => ['win','loss'].includes(row.result))) {
      result.wins ??= matches.filter(row=>row.result==='win').length;
      result.losses ??= matches.filter(row=>row.result==='loss').length;
    }
  }
  if (result.kd == null && Number.isFinite(result.kills) && result.deaths > 0) {
    result.kd = result.kills / result.deaths;
  }
  if (result.winRate == null && Number.isFinite(result.wins) && result.matches > 0) {
    result.winRate = 100 * result.wins / result.matches;
  }
  return result;
}
const invalid = message => { throw new Error('Cadastro inválido: ' + message); };
const validText = (value, size) => typeof value === 'string' && value.trim() && value.length <= size;
const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
function numeric(key, value) {
  const bounded = ['winRate','kast','multiKill','roundSwing',...skills].includes(key);
  if (typeof value !== 'number' || !Number.isFinite(value) || value < (key === 'roundSwing' ? -100 : key === 'mmr' ? -Infinity : 0) ||
    (bounded && value > 100) || (counts.includes(key) && !Number.isSafeInteger(value))) invalid(`campo ${key}`);
  return value;
}

export function normalizeImport(input, links = new Map()) {
  if (input?.source !== 'StrikeHub/Aetherium' || !Array.isArray(input.records) || input.records.length < 1 || input.records.length > 500) invalid('informe a fonte e de 1 a 500 registros JSON');
  const seen = new Set(), external = new Map();
  return input.records.map((row, index) => {
    if (!validText(row?.nick, 100) || !validDate(row.collectedAt) || !modes.includes(row.mode) || !scopes.includes(row.scope) ||
      !(row.scope === 'monthly' ? /^\d{4}-(0[1-9]|1[0-2])$/.test(row.period) && row.period <= row.collectedAt.slice(0, 7) : validDate(row.period) && row.period <= row.collectedAt) ||
      (row.externalId != null && !validText(row.externalId, 100)) ||
      (row.playerId != null && !ids.has(row.playerId))) invalid(`identidade, modalidade ou período na linha ${index + 1}`);
    const nick = row.nick.trim(), externalId = row.externalId?.trim() ?? null;
    const linked = externalId && links.get(externalId);
    const candidates = [...(aliases.get(fold(nick)) || [])];
    if (linked && row.playerId && linked !== row.playerId) invalid(`vínculo externo conflitante na linha ${index + 1}`);
    const playerId = linked || row.playerId || (candidates.length === 1 ? candidates[0] : null);
    const key = JSON.stringify([playerId || externalId || fold(nick), row.mode, row.scope, row.period]);
    if (seen.has(key)) invalid(`registro duplicado na linha ${index + 1}`);
    seen.add(key);
    if (externalId && playerId) {
      if (external.has(externalId) && external.get(externalId) !== playerId) invalid('um ID externo aponta para dois jogadores');
      external.set(externalId, playerId);
    }
    const data = {};
    for (const field of [...counts, ...metrics]) if (row[field] != null) data[field] = numeric(field, row[field]);
    for (const field of ['level','ratingVersion']) {
      if (row[field] == null) continue;
      if (!validText(row[field], 120)) invalid(`campo ${field}`);
      data[field] = row[field];
    }
    if (row.skills != null) {
      if (typeof row.skills !== 'object' || Array.isArray(row.skills)) invalid('habilidades');
      data.skills = Object.fromEntries(skills.filter(key => row.skills[key] != null).map(key => [key, numeric(key, row.skills[key])]));
    }
    for (const field of detailLists) {
      if (row[field] == null) continue;
      if (!Array.isArray(row[field]) || row[field].length > 200) invalid(`campo ${field}`);
      data[field] = row[field].map(item => {
        if (!validText(item?.id, 120) || !validText(item.label, 120)) invalid(`identificador ou rótulo em ${field}`);
        if (item.date != null && !validDate(item.date)) invalid('data da partida');
        if (item.result != null && !['win','loss'].includes(item.result)) invalid('resultado da partida');
        return {id:item.id,label:item.label,...(item.date?{date:item.date}:{}),...(item.result?{result:item.result}:{}),...Object.fromEntries([...counts,...metrics].filter(key => item[key] != null).map(key => [key,numeric(key,item[key])]))};
      });
      if (new Set(data[field].map(item => item.id)).size !== data[field].length) invalid(`duplicidade em ${field}`);
    }
    if (data.matches != null && ((data.wins || 0) + (data.losses || 0) > data.matches)) invalid('vitórias e derrotas excedem partidas');
    if (!Object.keys(data).some(key => typeof data[key] === 'number' || detailLists.includes(key) && data[key].length || key === 'skills' && Object.keys(data.skills).length || key === 'level')) invalid('linha sem estatísticas');
    return {playerId, candidates, needsReview: !linked && !row.playerId, nick, externalId, mode:row.mode, scope:row.scope, period:row.period, collectedAt:row.collectedAt, data};
  });
}

export function experimentalOverall({matches, percentiles, ratingVerified}) {
  const weights = [0.40, 0.25, 0.20, 0.15];
  if (!ratingVerified || !Number.isSafeInteger(matches) || matches < 10 || !Array.isArray(percentiles) ||
    percentiles.length !== weights.length || percentiles.some(value => !Number.isFinite(value) || value < 0 || value > 100)) return null;
  const value = percentiles.reduce((sum, score, i) => sum + score * weights[i], 0);
  return {value:Math.round(value * 100) / 100, version:'experimental-v1', matches};
}

export async function statsRequest({request, db, path, readBody, authorize, json}) {
  const method = request.method, url = new URL(request.url);
  if (path === 'player-stats' && method === 'GET') {
    const id = url.searchParams.get('player');
    if (!ids.has(id)) return json({error:'Jogador não encontrado.'},404);
    const {results} = await db.prepare(`
      WITH revisions AS (
        SELECT s.*, b.source, b.approved_at,
          ROW_NUMBER() OVER(PARTITION BY s.mode,s.scope,s.period ORDER BY s.collected_at DESC,b.approved_at DESC,b.id DESC) AS revision
        FROM player_stat_snapshots s JOIN player_stat_batches b ON b.id=s.batch_id
        WHERE s.player_id=? AND b.approved_at IS NOT NULL
      ), history AS (
        SELECT *, ROW_NUMBER() OVER(PARTITION BY mode,scope ORDER BY period DESC) AS position
        FROM revisions WHERE revision=1
      )
      SELECT source,mode,scope,period,collected_at,approved_at,payload FROM history WHERE position<=12
      ORDER BY mode,scope,period DESC`).bind(id).all();
    return json({records:results.map(({payload,...row})=>{
      const summary = JSON.parse(payload);
      const metrics = withDerivedMetrics(summary);
      const tournamentRating = row.mode === 'tournament' && metrics.rating == null &&
        metrics.matches >= 10 && Number.isFinite(metrics.kills) && Number.isFinite(metrics.deaths) &&
        metrics.kills + metrics.deaths > 0
        ? {value: 100 * metrics.kills / (metrics.kills + metrics.deaths), version: 'hbstv-tournament-efficiency-v1'}
        : null;
      return {...row, ...metrics, ...(tournamentRating ? {tournamentRating} : {})};
    })});
  }
  if (!['player-stats/preview','player-stats/approve'].includes(path) || method !== 'POST') return json({error:'Rota não encontrada.'},404);
  if (!await authorize()) return json({error:'Acesso de revisão inválido.'},401);
  const input = await readBody();
  const {results} = await db.prepare('SELECT external_id,player_id FROM player_stat_links WHERE source=?').bind('StrikeHub/Aetherium').all();
  const rows = normalizeImport(input, new Map(results.map(row => [row.external_id,row.player_id])));
  // Canonical ordering makes repeated imports independent of file row or field order.
  const snapshots = rows.map(({candidates,needsReview,...row})=>row).map(row=>JSON.stringify(row)).sort();
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(snapshots.join('\n')));
  const id = Array.from(new Uint8Array(bytes), byte=>byte.toString(16).padStart(2,'0')).join('');
  const existing = await db.prepare('SELECT approved_at FROM player_stat_batches WHERE id=?').bind(id).first();
  if (path.endsWith('/preview')) {
    const prior = await db.prepare(`
      SELECT s.player_id,s.mode,s.scope,s.period,s.collected_at,s.payload
      FROM player_stat_snapshots s JOIN player_stat_batches b ON b.id=s.batch_id
      WHERE b.source=? AND b.approved_at IS NOT NULL
        AND EXISTS (SELECT 1 FROM json_each(?) wanted
          WHERE json_extract(wanted.value,'$.playerId')=s.player_id
            AND json_extract(wanted.value,'$.mode')=s.mode
            AND json_extract(wanted.value,'$.scope')=s.scope
            AND json_extract(wanted.value,'$.period')=s.period)
      ORDER BY s.collected_at DESC,b.approved_at DESC,b.id DESC`)
      .bind(input.source,JSON.stringify(rows.map(({playerId,mode,scope,period})=>({playerId,mode,scope,period})))).all();
    const keyOf = row => JSON.stringify([row.playerId || row.player_id,row.mode,row.scope,row.period]);
    const latest = new Map();
    for (const row of prior.results) if (!latest.has(keyOf(row))) latest.set(keyOf(row),row);
    const preview = rows.map(row=>{
      const previous = latest.get(keyOf(row));
      const comparison = !previous ? 'new' : !Object.keys(row.data).some(key=>JSON.stringify(row.data[key])!==JSON.stringify(JSON.parse(previous.payload)[key])) &&
        Object.keys(row.data).length===Object.keys(JSON.parse(previous.payload)).length ? 'same-metrics' : 'changed-metrics';
      return {...row,data:withDerivedMetrics(row.data),comparison,previousCollection:previous?.collected_at ?? null};
    });
    return json({id,alreadyPublished:!!existing,unresolved:rows.filter(row=>row.needsReview || !row.playerId).length,rows:preview});
  }
  if (input.previewId !== id || input.authorizedUse !== true || !validText(input.reviewer, 100) ||
    rows.some(row=>row.needsReview || !row.playerId)) invalid('confirme a prévia, autorização, revisor e todos os vínculos');
  if (existing) return json({id,status:'already-published'});
  const now = new Date().toISOString();
  const statements = [db.prepare('INSERT INTO player_stat_batches VALUES (?,?,?,?,?)').bind(id,input.source,now,now,input.reviewer.trim())];
  const newLinks = new Map();
  for (const row of rows) {
    statements.push(db.prepare('INSERT INTO player_stat_snapshots VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(id,row.playerId,row.externalId,row.nick,row.mode,row.scope,row.period,row.collectedAt,JSON.stringify(row.data)));
    if (row.externalId && !results.some(link=>link.external_id===row.externalId)) newLinks.set(row.externalId,row);
  }
  for (const [externalId,row] of newLinks) statements.push(db.prepare('INSERT INTO player_stat_links VALUES (?,?,?,?,?,?)')
    .bind(input.source,externalId,row.playerId,row.nick,id,now));
  try { await db.batch(statements); }
  catch (error) {
    if (await db.prepare('SELECT id FROM player_stat_batches WHERE id=?').bind(id).first()) return json({id,status:'already-published'});
    throw error;
  }
  return json({id,status:'published',count:rows.length},201);
}
