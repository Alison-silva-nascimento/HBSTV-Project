import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {accountMetrics,accountWarnings,validateAccountStats,imageEvidence,accountStatsRequest} from '../functions/api/account-statistics.mjs';

const fixture={playerId:'shelzz', accountId:'6318', level:123, kills:119395, deaths:86713, headshots:71765, hours:837, reportedKd:1.38, reportedHk:60.1};
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB1sAAAAASUVORK5CYII=';

test('calculates documented account ratios without inventing a rating',()=>{
  const data=accountMetrics(validateAccountStats(fixture));
  assert.equal(data.kd.toFixed(2),'1.38');
  assert.equal(data.headshotRate.toFixed(1),'60.1');
  assert(!('rating' in data));
  assert.equal(accountMetrics({...fixture,deaths:0}).kd,null);
  assert.throws(()=>validateAccountStats({...fixture,headshots:200000}),/headshots/);
  assert.throws(()=>validateAccountStats({...fixture,hours:-1}),/hours/);
  assert.equal(accountWarnings({...fixture,reportedKd:9},{kills:130000}).length,2);
  assert.equal(imageEvidence(png).type,'image/png');
  assert.throws(()=>imageEvidence('bm90IGFuIGltYWdl'),/PNG ou JPEG/);
});

test('moderation gates publication, archives history and keeps evidence private',async()=>{
  const sqlite=new DatabaseSync(':memory:'), files=new Map();
  try{
    sqlite.exec(readFileSync('migrations/0003_account_statistics.sql','utf8'));
    const DB={prepare(query){return{bind(...args){const q=sqlite.prepare(query);return{
      first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})
    };}};},batch(statements){sqlite.exec('BEGIN');try{const rows=statements.map(s=>s.run());sqlite.exec('COMMIT');return rows;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
    const storage={put:(key,bytes)=>files.set(key,bytes),head:key=>files.get(key),get:key=>files.has(key)?{body:files.get(key)}:null};
    const call=(route,input,admin=false)=>accountStatsRequest({
      request:new Request('https://local.test/api/'+route,{method:input?'POST':'GET'}),path:route.split('?')[0],
      env:{DB,PLAYER_STATS_EVIDENCE:storage,ADMIN_TOKEN:'development-only-test-secret'},
      readBody:()=>input,authorize:()=>admin,rateLimit:()=>true,json:(data,status=200)=>({data,status})
    });
    const created=await call('account-stats/submit',{...fixture,image:png});
    assert.equal(created.status,201);
    const {id}=created.data;
    assert.equal((await call('account-stats/submit',{...fixture,image:png})).status,409);
    assert.equal((await call('account-stats?player=shelzz')).data.records.length,0);
    assert.equal((await call('account-stats/review/evidence?id='+id)).status,401);
    assert.equal((await call('account-stats/review/evidence?id='+id,undefined,true)).status,200);
    assert.equal((await call('account-stats/review',{id,expectedStatus:'pending',status:'reviewing'},true)).status,200);
    await assert.rejects(call('account-stats/review',{id,expectedStatus:'reviewing',status:'rejected'},true),/motivo/);
    assert.equal((await call('account-stats/review',{id,expectedStatus:'reviewing',status:'approved',confirmedAccount:true},true)).status,200);
    const {records}= (await call('account-stats?player=shelzz')).data;
    assert.equal(records[0].kills,fixture.kills);
    assert(!('accountId' in records[0]));
    assert(!('rating' in records[0]));
    assert.equal((await call('account-stats/review?id='+id,undefined,true)).data.history.length,2);
    assert.equal((await call('account-stats/review',{id,expectedStatus:'reviewing',status:'approved',confirmedAccount:true},true)).status,409);
  }finally{sqlite.close();}
});

test('same rating pipeline for three canonical profiles and approved revisions only',async()=>{
  const sqlite=new DatabaseSync(':memory:'), files=new Map();
  try{
    sqlite.exec(readFileSync('migrations/0003_account_statistics.sql','utf8'));
    const DB={prepare(query){return{bind(...args){const q=sqlite.prepare(query);return{
      first:()=>q.get(...args),all:()=>({results:q.all(...args)}),run:()=>({meta:q.run(...args)})
    };}};},batch(statements){sqlite.exec('BEGIN');try{const rows=statements.map(s=>s.run());sqlite.exec('COMMIT');return rows;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
    const storage={put:(key,bytes)=>files.set(key,bytes),head:key=>files.get(key)};
    const env={DB,PLAYER_STATS_EVIDENCE:storage,ADMIN_TOKEN:'development-only-test-secret',HBSTV_LOCAL_ALL_TIME:'true'};
    const call=(route,input,hostname='localhost')=>accountStatsRequest({
      request:new Request('http://'+hostname+'/api/'+route,{method:input?'POST':'GET'}),path:route.split('?')[0],
      env,readBody:()=>input,authorize:()=>true,rateLimit:()=>true,json:(data,status=200)=>({data,status})
    });
    let serial=0;
    async function send(profile,stats,date,status){
      // Make unique fixture evidence without altering the PNG signature.
      const file=Buffer.concat([Buffer.from(png,'base64'),Buffer.from(String(++serial))]).toString('base64');
      const submitted=await call('account-stats/submit',{...profile,...stats,capturedAt:date,image:file});
      assert.equal(submitted.status,201);
      assert.equal((await call('account-stats/status?id='+submitted.data.id)).data.status,'pending');
      const reviewed=await call('account-stats/review',{id:submitted.data.id,expectedStatus:'pending',
        status,confirmedAccount:true,reason:status==='rejected'?'Fixture rejeitada':''});
      assert.equal(reviewed.status,200);
    }
    for(const [i,playerId] of ['shelzz','rn','bondrewd'].entries()){
      const profile={playerId,accountId:String(800+i),nick:'Fixture '+i};
      const route='account-stats?player='+playerId;
      await send(profile,{kills:600,deaths:600,headshots:240,hours:10},'2025-01-01','approved');
      assert.equal((await call(route)).data.records[0].allTimeRating.value,30);
      await send(profile,{kills:1200,deaths:800,headshots:600,hours:20},'2025-02-01','approved');
      await send(profile,{kills:2000,deaths:900,headshots:1000},'2025-03-01','rejected');
      const {records}=(await call(route)).data;
      assert.deepEqual(records.map(row=>row.allTimeRating.value),[52.5,30]);
      assert.equal(records[0].kd,1.5);
      assert.equal(records[0].headshotRate,50);
      assert.equal((await call(route,undefined,'hbstv.pages.dev')).data.records[0].allTimeRating.value,52.5);
    }
    await send({playerId:'bondrewd',accountId:'802'},{kills:100},'2025-04-01','approved');
    assert.equal((await call('account-stats?player=bondrewd')).data.records[0].allTimeRating,null);
  }finally{sqlite.close();}
});
