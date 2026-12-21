const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../public/lumapulse-model.js');

test('demostración mantiene cinco equipos y datos separados', () => {
  const data = model.createDemo(new Date('2026-12-20T12:00:00Z').getTime());
  assert.equal(data.machines.length, 5);
  assert.ok(data.events.length > 100);
  assert.ok(data.events.every(e => e.machineId.startsWith('demo-') && e.end > e.start));
});
test('economía excluye paradas sin revisar y programadas', () => {
  const events = [
    { start: 0, end: 3600000, state: 'produciendo' },
    { start: 3600000, end: 7200000, state: 'detenida', reviewed: true, planned: false },
    { start: 7200000, end: 10800000, state: 'detenida', reviewed: false, planned: false },
    { start: 10800000, end: 14400000, state: 'detenida', reviewed: true, planned: true },
    { start: 14400000, end: 18000000, state: 'desconocida' }
  ];
  const result = model.stats(events,0,18000000,100,0.5);
  assert.equal(result.loss,100); assert.equal(result.recovery,50);
  assert.equal(result.utilization,25); assert.equal(result.unknown,1);
});
test('se rechaza señal no calibrada, saturada o con pérdidas', () => {
  const good={rms_a_unverified:1,adc_rail_warning:false,missed_samples:0,calibrated:true};
  assert.equal(model.validSample(good),true);
  assert.equal(model.validSample({...good,calibrated:false}),false);
  assert.equal(model.validSample({...good,missed_samples:1}),false);
  assert.equal(model.validSample({...good,adc_rail_warning:true}),false);
});
test('umbral solo se sugiere con distribuciones separadas y datos suficientes', () => {
  const arr = n => Array(20).fill(n);
  assert.equal(model.suggestThresholds({off:arr(0),idle:arr(1),run:arr(2)}).available,true);
  assert.equal(model.suggestThresholds({off:arr(1),idle:arr(1),run:arr(2)}).available,false);
  assert.equal(model.suggestThresholds({off:[0],idle:arr(1),run:arr(2)}).available,false);
});
test('pareto excluye eventos no confirmados y programados', () => {
  const data=[
    {start:0,end:3600000,state:'detenida',reviewed:true,planned:false,reason:'Otros'},
    {start:0,end:3600000,state:'detenida',reviewed:false,planned:false,reason:'Falla'},
    {start:0,end:3600000,state:'detenida',reviewed:true,planned:true,reason:'Limpieza'}
  ];
  assert.deepEqual(model.pareto(data,0,3600000,10),[{reason:'Otros',loss:10}]);
});
