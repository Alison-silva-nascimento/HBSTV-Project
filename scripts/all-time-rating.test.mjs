import {test} from 'node:test';
import assert from 'node:assert/strict';
import {experimentalAllTime} from '../functions/api/all-time-rating.mjs';

test('ShelzZ calibration and weighting',()=>{
  const row={kills:119395,deaths:86713,headshots:71765,hours:837};
  assert.deepEqual(experimentalAllTime(row),{value:53.2,version:'hbstv-all-time-exp-1',confidence:'alta',flags:[]});
  assert.equal(experimentalAllTime({...row,hours:1}).value,experimentalAllTime(row).value);
  assert.equal(experimentalAllTime({...row,hours:1}).confidence,'limitada');
});
test('sample floor, missing values and outlier limits',()=>{
  assert.equal(experimentalAllTime({kills:499,deaths:300,headshots:200}),null);
  assert.equal(experimentalAllTime({kills:500,deaths:0,headshots:200}),null);
  assert.equal(experimentalAllTime({kills:500,deaths:200,headshots:501}),null);
  assert.equal(experimentalAllTime({kills:1000,deaths:1,headshots:1000}).value,100);
  assert.equal(experimentalAllTime({kills:500,deaths:1000,headshots:0}).value,0);
});
