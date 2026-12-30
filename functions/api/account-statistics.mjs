import catalog from '../stats-catalog.mjs';
import {experimentalAllTime} from './all-time-rating.mjs';

const players = new Set(catalog.players.map(p=>p.id));
const statuses = ['reviewing','approved','rejected','needs_correction'];
const fields = ['level','kills','deaths','headshots','hours','reportedKd','reportedHk'];
const invalid = detail => { throw Error('Cadastro inválido: '+detail); };
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  byte=>byte.toString(16).padStart(2,'0')).join('');

export function accountMetrics(payload) {
  const kd = payload.deaths > 0 ? payload.kills / payload.deaths : null;
  const headshotRate = payload.kills > 0 && payload.headshots != null ? 100 * payload.headshots / payload.kills : null;
  return {...payload,kd:payload.kills == null ? null : kd,headshotRate,methodology:'in-game-ratios-v1'};
}

export function validateAccountStats(input) {
  if (!players.has(input?.playerId) || typeof input.accountId !== 'string' || !/^\d{1,24}$/.test(input.accountId)) invalid('jogador ou ID da conta');
  const out = {playerId:input.playerId,accountId:input.accountId};
  if (input.nick != null && (typeof input.nick !== 'string' || input.nick.length > 100)) invalid('nick');
  if (input.nick) out.nick=input.nick.trim();
  for (const key of ['capturedAt','accountCreatedAt']) {
    const date=input[key];
    if (!date) continue;
    if (typeof date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date ||
      date>new Date().toISOString().slice(0,10)) invalid(key);
    out[key]=date;
  }
  for (const key of fields) {
    const value=input[key];
    if (value == null) continue;
    if (!Number.isFinite(value) || value<0 || (['level','kills','deaths','headshots'].includes(key) && !Number.isSafeInteger(value))) invalid(key);
    out[key]=value;
  }
  if (!['kills','deaths','headshots','level','hours'].some(key=>out[key]!=null)) invalid('informe uma estatística da captura');
  if (out.headshots>out.kills) invalid('headshots excedem kills');
  return out;
}

export function accountWarnings(input, previous={}) {
  const {kd,headshotRate}=accountMetrics(input);
  const warnings=[];
  if (kd!=null && input.reportedKd!=null && Math.abs(kd-input.reportedKd)>.015) warnings.push('K/D informado difere do cálculo.');
  if (headshotRate!=null && input.reportedHk!=null && Math.abs(headshotRate-input.reportedHk)>1) warnings.push('H/K informado difere do cálculo em pontos percentuais.');
  for (const key of ['kills','deaths','headshots','hours','level']) if (input[key]!=null && input[key]<previous[key]) warnings.push('Redução no acumulado: '+key);
  return warnings;
}

export function imageEvidence(base64) {
  if (typeof base64!=='string' || base64.length>640000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) invalid('imagem ausente ou grande demais');
  let bytes;
  try {bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));} catch {invalid('imagem inválida');}
  const png=[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n) &&
    bytes.length>=33 && String.fromCharCode(...bytes.slice(12,16))==='IHDR';
  const jpg=bytes.length>=8 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255 && bytes.at(-2)===255 && bytes.at(-1)===217;
  if (!png && !jpg) invalid('envie PNG ou JPEG');
  return {bytes,type:png?'image/png':'image/jpeg'};
}

const uriId = value => typeof value==='string' && /^[0-9a-f-]{36}$/.test(value);
export async function accountStatsRequest({request,env,path,readBody,authorize,json,rateLimit}) {
  const db=env.DB, url=new URL(request.url), method=request.method;
  if (path==='account-stats' && method==='GET') {
    const experimentalLocal = env.HBSTV_LOCAL_ALL_TIME === 'true' &&
      ['127.0.0.1','localhost','[::1]'].includes(url.hostname);
    const player=url.searchParams.get('player');
    if (!players.has(player)) return json({error:'Jogador não encontrado.'},404);
    const {results}=await db.prepare(`
      SELECT r.payload,r.reviewed_at,s.content_type FROM account_stat_reviews r
      JOIN account_stat_submissions s ON s.id=r.submission_id
      WHERE s.player_id=? AND r.status='approved'
      ORDER BY COALESCE(json_extract(r.payload,'$.capturedAt'),s.submitted_at) DESC,r.reviewed_at DESC LIMIT 12`).bind(player).all();
    const records=results.map(row=>{
      const {accountId,playerId,nick,accountCreatedAt,reportedKd,reportedHk,...data}=JSON.parse(row.payload);
      return {...accountMetrics(data),approvedAt:row.reviewed_at,
        ...(row.content_type === 'application/x-hbstv-manual' ? {manual:true} : {}),
        ...(experimentalLocal ? {allTimeRating:experimentalAllTime(data)} : {})};
    });
    return json({records,submissionsEnabled:!!(env.PLAYER_STATS_EVIDENCE && env.ADMIN_TOKEN?.length>=24)});
  }
  if (path==='account-stats/status' && method==='GET') {
    const id=url.searchParams.get('id');
    if (!uriId(id)) return json({error:'Protocolo inválido.'},400);
    const row=await db.prepare('SELECT status,submitted_at FROM account_stat_submissions WHERE id=?').bind(id).first();
    return row?json(row):json({error:'Protocolo não encontrado.'},404);
  }
  if (path==='account-stats/submit' && method==='POST') {
    const storage=env.PLAYER_STATS_EVIDENCE;
    if (!storage || !(env.ADMIN_TOKEN?.length>=24)) return json({error:'Envio de capturas ainda indisponível.'},503);
    if (!await rateLimit()) return json({error:'Limite diário de envios atingido.'},429);
    const input=await readBody(), data=validateAccountStats(input);
    const {bytes,type}=imageEvidence(input.image);
    const key='account-stats/'+await digest(bytes);
    if (await db.prepare('SELECT id FROM account_stat_submissions WHERE evidence_key=?').bind(key).first()) return json({error:'Esta captura já foi enviada.'},409);
    const id=crypto.randomUUID(), now=new Date().toISOString();
    await storage.put(key,bytes,{httpMetadata:{contentType:type}});
    try {
      await db.prepare('INSERT INTO account_stat_submissions(id,evidence_key,content_type,player_id,account_id,payload,submitted_at) VALUES (?,?,?,?,?,?,?)')
        .bind(id,key,type,data.playerId,data.accountId,JSON.stringify(data),now).run();
    } catch (error) {
      if (await db.prepare('SELECT id FROM account_stat_submissions WHERE evidence_key=?').bind(key).first()) return json({error:'Esta captura já foi enviada.'},409);
      throw error;
    }
    return json({id,status:'pending'},201);
  }
  if (!path.startsWith('account-stats/review')) return json({error:'Rota não encontrada.'},404);
  if (!await authorize()) return json({error:'Acesso de revisão inválido.'},401);
  if (path==='account-stats/review/manual' && method==='POST') {
    const data=validateAccountStats(await readBody());
    const id=crypto.randomUUID(), now=new Date().toISOString(), payload=JSON.stringify(data);
    const result=await db.batch([
      db.prepare('INSERT OR IGNORE INTO account_stat_links VALUES (?,?,?)').bind(data.accountId,data.playerId,now),
      db.prepare(`INSERT INTO account_stat_submissions (id,evidence_key,content_type,player_id,account_id,payload,submitted_at,status)
        SELECT ?,?,'application/x-hbstv-manual',?,?,?,?,'approved'
        WHERE EXISTS(SELECT 1 FROM account_stat_links WHERE account_id=? AND player_id=?)`)
        .bind(id,'manual:'+id,data.playerId,data.accountId,payload,now,data.accountId,data.playerId),
      db.prepare(`INSERT INTO account_stat_reviews SELECT ?,id,'approved',?,'Cadastro administrativo manual',?
        FROM account_stat_submissions WHERE id=?`).bind(crypto.randomUUID(),payload,now,id)
    ]);
    if (!result[1].meta.changes) return json({error:'Conta já vinculada a outro perfil.'},409);
    return json({saved:true},201);
  }
  if (path==='account-stats/review/evidence' && method==='GET') {
    const id=url.searchParams.get('id');
    if (!uriId(id)) return json({error:'Protocolo inválido.'},400);
    const row=await db.prepare('SELECT evidence_key,content_type FROM account_stat_submissions WHERE id=?').bind(id).first();
    const file=row && await env.PLAYER_STATS_EVIDENCE?.get(row.evidence_key);
    if (!file) return json({error:'Evidência indisponível.'},404);
    return new Response(file.body,{headers:{'Content-Type':row.content_type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  if (path==='account-stats/review' && method==='GET') {
    const id=url.searchParams.get('id');
    if (!id) {
      const {results}=await db.prepare("SELECT id,player_id,status,submitted_at FROM account_stat_submissions WHERE content_type!='application/x-hbstv-manual' ORDER BY submitted_at DESC LIMIT 100").all();
      return json({submissions:results});
    }
    if (!uriId(id)) return json({error:'Protocolo inválido.'},400);
    const row=await db.prepare('SELECT * FROM account_stat_submissions WHERE id=?').bind(id).first();
    if (!row) return json({error:'Protocolo não encontrado.'},404);
    const previous=await db.prepare(`SELECT r.payload FROM account_stat_reviews r JOIN account_stat_submissions s ON s.id=r.submission_id
      WHERE s.player_id=? AND r.status='approved' ORDER BY r.reviewed_at DESC LIMIT 1`).bind(row.player_id).first();
    const {results}=await db.prepare('SELECT status,payload,reason,reviewed_at FROM account_stat_reviews WHERE submission_id=? ORDER BY reviewed_at DESC').bind(id).all();
    const data=JSON.parse(row.payload), prior=previous?JSON.parse(previous.payload):null;
    const link=await db.prepare('SELECT player_id FROM account_stat_links WHERE account_id=?').bind(row.account_id).first();
    const warnings=accountWarnings(data,prior||{});
    if (link && link.player_id!==row.player_id) warnings.push('ID da conta vinculado a outro jogador.');
    if (prior && prior.accountId!==row.account_id) warnings.push('Conta diferente da última coleta.');
    return json({id,status:row.status,data,prior,warnings,history:results.map(item=>({...item,payload:JSON.parse(item.payload)}))});
  }
  if (path==='account-stats/review' && method==='POST') {
    const input=await readBody();
    if (!uriId(input.id)||!statuses.includes(input.status)) invalid('revisão');
    const row=await db.prepare('SELECT * FROM account_stat_submissions WHERE id=?').bind(input.id).first();
    const amendment=input.amend===true && input.expectedStatus==='approved' && input.status==='approved';
    if (!row || row.status!==input.expectedStatus || row.status==='rejected' || (row.status==='approved'&&!amendment)) return json({error:'A solicitação mudou ou foi encerrada.'},409);
    const reason=typeof input.reason==='string'?input.reason.trim().slice(0,1000):'';
    if (['rejected','needs_correction'].includes(input.status)&&!reason) invalid('informe o motivo');
    const data=input.payload?validateAccountStats(input.payload):JSON.parse(row.payload);
    if (amendment && (!reason || !input.payload || data.accountId!==row.account_id)) invalid('informe o motivo e preserve a conta da correção');
    if (data.playerId!==row.player_id) invalid('o perfil da solicitação não pode ser trocado');
    const now=new Date().toISOString(), reviewId=crypto.randomUUID();
    const statements=[db.prepare(`INSERT INTO account_stat_reviews SELECT ?,id,?,?,?,? FROM account_stat_submissions WHERE id=? AND status=?`)
      .bind(reviewId,input.status,JSON.stringify(data),reason,now,row.id,row.status)];
    if (input.status==='approved') {
      if (input.confirmedAccount!==true) invalid('confirme a conta e a evidência');
      if (!await env.PLAYER_STATS_EVIDENCE?.head(row.evidence_key)) return json({error:'Evidência indisponível.'},409);
      const link=await db.prepare('SELECT player_id FROM account_stat_links WHERE account_id=?').bind(data.accountId).first();
      if (link && link.player_id!==data.playerId) return json({error:'Conta já vinculada a outro perfil.'},409);
      if (!link) statements.push(db.prepare(`INSERT INTO account_stat_links SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM account_stat_reviews WHERE id=?)`)
        .bind(data.accountId,data.playerId,now,reviewId));
    }
    statements.push(db.prepare('UPDATE account_stat_submissions SET status=?,payload=?,account_id=? WHERE id=? AND EXISTS(SELECT 1 FROM account_stat_reviews WHERE id=?)')
      .bind(input.status,JSON.stringify(data),data.accountId,row.id,reviewId));
    const result=await db.batch(statements);
    if (result[0].meta.changes!==1) return json({error:'Outra revisão foi registrada.'},409);
    return json({id:row.id,status:input.status});
  }
  return json({error:'Rota não encontrada.'},404);
}
