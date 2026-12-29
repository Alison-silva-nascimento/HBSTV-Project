import '../../dist/registry-core.js';
import {statsRequest} from './player-statistics.mjs';
import {accountStatsRequest} from './account-statistics.mjs';

const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const digest=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
async function admin(request,env){
  if(!env.ADMIN_TOKEN||env.ADMIN_TOKEN.length<24)return false;
  const token=request.headers.get('Authorization')||'';
  if(token.length>1024)return false;
  const a=await digest(token),b=await digest('Bearer '+env.ADMIN_TOKEN);
  let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
async function body(request){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw Error('Envie os dados como JSON.');
  const reader=request.body?.getReader();if(!reader)throw Error('Cadastro vazio.');
  const chunks=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>750000){await reader.cancel();throw Error('Cadastro muito grande.');}chunks.push(value);}
  const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  try{return JSON.parse(new TextDecoder().decode(bytes));}catch{throw Error('JSON inválido.');}
}
export async function onRequest({request,env}){
  const url=new URL(request.url),path=url.pathname.replace(/^\/api\//,'');
  if(!env.DB)return json({error:'O serviço de sugestões ainda não foi configurado.'},503);
  try{
    if(path==='records.js'&&request.method==='GET'){
      const {results}=await env.DB.prepare("SELECT id,payload FROM submissions WHERE status='approved' ORDER BY reviewed_at,id").all();
      const rows=results.map(r=>({id:r.id,payload:JSON.parse(r.payload)}));
      return new Response('window.HBSTV_APPROVED='+JSON.stringify(rows).replace(/</g,'\\u003c')+';',{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    }
    if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return json({error:'Origem inválida.'},403);
    if(path==='account-stats'||path.startsWith('account-stats/')){
      const rateLimit=async()=>{
        const day=new Date().toISOString().slice(0,10),ip=request.headers.get('CF-Connecting-IP')||'local';
        const hash=Array.from(await digest('account-stats:'+ip+day),n=>n.toString(16).padStart(2,'0')).join('');
        const result=await env.DB.prepare('INSERT INTO submission_limits(bucket,count) VALUES (?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(day+':'+hash).first();
        return result.count<=5;
      };
      return await accountStatsRequest({request,env,path,json,readBody:()=>body(request),authorize:()=>admin(request,env),rateLimit});
    }
    if(path==='player-stats'||path.startsWith('player-stats/')){
      return await statsRequest({request,db:env.DB,path,json,readBody:()=>body(request),authorize:()=>admin(request,env)});
    }
    if(path==='submissions'&&request.method==='POST'){
      const input=await body(request);if(input.website)return json({error:'Cadastro inválido.'},400);
      const payload=globalThis.HBSTV_REGISTRY.validate(input);
      const day=new Date().toISOString().slice(0,10),ip=request.headers.get('CF-Connecting-IP')||'local';
      const hash=Array.from(await digest(ip+day)).map(n=>n.toString(16).padStart(2,'0')).join(''),bucket=day+':'+hash;
      const limit=await env.DB.prepare('INSERT INTO submission_limits(bucket,count) VALUES (?,1) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket).first();
      if(limit.count>10)return json({error:'Limite diário de 10 envios atingido. Tente amanhã.'},429);
      const id=crypto.randomUUID();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO submissions(id,payload,created_at) VALUES (?,?,?)').bind(id,JSON.stringify(payload),new Date().toISOString()),
        env.DB.prepare('DELETE FROM submission_limits WHERE bucket < ?').bind(day)
      ]);
      return json({id,status:'pending'},201);
    }
    if(path.startsWith('review')){
      if(!await admin(request,env))return json({error:'Acesso de revisão inválido.'},401);
      if(path==='review'&&request.method==='GET'){
        const {results}=await env.DB.prepare("SELECT * FROM submissions ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 200").all();
        return json({submissions:results.map(r=>({...r,payload:JSON.parse(r.payload)}))});
      }
      if(path==='review'&&request.method==='POST'){
        const input=await body(request);
        if(typeof input.id!=='string'||!['approved','rejected'].includes(input.status))return json({error:'Revisão inválida.'},400);
        const row=await env.DB.prepare('SELECT * FROM submissions WHERE id=?').bind(input.id).first();if(!row)return json({error:'Sugestão não encontrada.'},404);
        if(input.expectedStatus!==row.status)return json({error:'Este registro mudou. Atualize a fila antes de revisar.'},409);
        const payload=input.status==='approved'?globalThis.HBSTV_REGISTRY.validate(input.payload):JSON.parse(row.payload);
        const reason=String(input.reason||'').trim().slice(0,1000);
        const result=await env.DB.prepare('UPDATE submissions SET payload=?,status=?,reviewed_at=?,reason=? WHERE id=? AND status=?').bind(JSON.stringify(payload),input.status,new Date().toISOString(),reason,input.id,row.status).run();
        if(result.meta.changes!==1)return json({error:'Outra revisão ocorreu. Atualize a fila.'},409);
        return json({id:input.id,status:input.status});
      }
    }
    return json({error:'Rota não encontrada.'},404);
  }catch(error){
    if(error instanceof SyntaxError||/inválid|Informe|limite|Logo|Arquivo|Cadastro|Indicação|Nick|Tag|caracteres|Envie|JSON|maior/.test(error.message))return json({error:error.message},400);
    console.error('Registry API:',error);return json({error:'Não foi possível concluir. Tente novamente em instantes.'},503);
  }
}
