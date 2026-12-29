import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {experimentalOverall,normalizeImport,statsRequest} from '../functions/api/player-statistics.mjs';

const record = {nick:'jrg', externalId:'fixture-1', mode:'queue', scope:'monthly',
  period:'2026-11', collectedAt:'2026-12-01', matches:12, wins:7, rating:1.24};
const input = row => ({source:'StrikeHub/Aetherium',records:[row]});

test('aliases are review suggestions and unknown names never create profiles',()=>{
  const [row] = normalizeImport(input(record));
  assert.equal(row.playerId,'s1mple');
  assert.equal(row.needsReview,true);
  assert.equal(normalizeImport(input({...record,nick:'nobody_fixture'}))[0].playerId,null);
  assert.equal(normalizeImport(input({...record,nick:'Changed'}),new Map([['fixture-1','s1mple']]))[0].playerId,'s1mple');
  assert.throws(()=>normalizeImport(input({...record,playerId:'rn'}),new Map([['fixture-1','s1mple']])),/conflitante/);
});

test('missing values are omitted, zeros are kept and invalid input is rejected',()=>{
  const [row] = normalizeImport(input({...record,kills:0,deaths:null}));
  assert.equal(row.data.kills,0);
  assert(!('deaths' in row.data));
  for (const patch of [{wins:20},{winRate:110},{matches:2.5},{collectedAt:'2026-02-30'},{scope:'invalid'}]) {
    assert.throws(()=>normalizeImport(input({...record,...patch})),/inválido/);
  }
  assert.throws(()=>normalizeImport({...input(record),records:[record,record]}),/duplicado/);
});

test('Overall is experimental, requires verified inputs and an adequate sample',()=>{
  const valid = {matches:10,ratingVerified:true,percentiles:[100,80,50,20]};
  assert.deepEqual(experimentalOverall(valid),{value:73,version:'experimental-v1',matches:10});
  assert.equal(experimentalOverall({...valid,matches:9}),null);
  assert.equal(experimentalOverall({...valid,ratingVerified:false}),null);
  assert.equal(experimentalOverall({...valid,percentiles:[100,80,50]}),null);
});

test('preview, approval, idempotency, monthly history and failed transaction',async()=>{
  const sqlite = new DatabaseSync(':memory:');
  try {
    sqlite.exec(readFileSync('migrations/0002_player_statistics.sql','utf8'));
    const db = {
      prepare(sql) {
        return {bind(...args) {
          const stmt = sqlite.prepare(sql);
          return {all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>stmt.run(...args)};
        }};
      },
      batch(statements) {
        sqlite.exec('BEGIN');
        try {statements.forEach(statement=>statement.run());sqlite.exec('COMMIT');}
        catch(error){sqlite.exec('ROLLBACK');throw error;}
      }
    };
    const call = (path,payload,authorized=true)=>statsRequest({
      request:new Request('https://local.test/api/'+path,{method:payload?'POST':'GET'}),
      db,path:path.split('?')[0],readBody:()=>payload,authorize:()=>authorized,
      json:(data,status=200)=>({data,status})
    });
    const publish = async row=>{
      const payload = input(row);
      const preview = await call('player-stats/preview',payload);
      return call('player-stats/approve',{...payload,previewId:preview.data.id,authorizedUse:true,reviewer:'Teste'});
    };
    const confirmed = {...record,playerId:'s1mple',kills:215,deaths:160};
    assert.equal((await call('player-stats/preview',input(confirmed),false)).status,401);
    assert.equal((await call('player-stats?player=s1mple')).data.records.length,0);
    await assert.rejects(publish(record),/vínculos/);
    assert.equal((await publish(confirmed)).status,201);
    assert.equal((await publish(confirmed)).data.status,'already-published');
    assert.equal((await publish({...record,period:'2026-12',collectedAt:'2027-01-01',rating:1.3})).status,201);
    sqlite.exec("CREATE TRIGGER fixture_failure BEFORE INSERT ON player_stat_snapshots BEGIN SELECT RAISE(ABORT, 'failed'); END");
    await assert.rejects(publish({...record,period:'2027-01',collectedAt:'2027-02-01'}),/failed/);
    const {records} = (await call('player-stats?player=s1mple')).data;
    assert.deepEqual(records.map(row=>[row.period,row.rating]),[['2026-12',1.3],['2026-11',1.24]]);
    assert.equal(records[1].kd,215/160);
    assert.equal(records[1].winRate,100*7/12);
    assert.equal(records[0].kd,undefined);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM player_stat_batches').get().n,2);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM player_stat_links').get().n,1);
  } finally {sqlite.close();}
});
