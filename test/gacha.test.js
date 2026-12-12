import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/ui/store.js';
import { DRAW_COST, poolOf, draw } from '../js/ui/gacha.js';
import { mulberry32 } from '../js/sim/rng.js';

const fresh = coins => { const s = createStore(null).state; s.coins = coins; return s; };

test('뽑기 한 번은 코인 300개', () => assert.equal(DRAW_COST, 300));

test('처음에는 이동경을 뺀 선수 32명이 풀에 있다', () => {
  const pool = poolOf(fresh(0));
  assert.equal(pool.length, 32);
  assert.ok(pool.every(x => x.type === 'player'));
  assert.ok(!pool.some(x => x.id === 10));
});

test('코인이 모자라면 뽑히지 않는다', () => {
  const s = fresh(99);
  assert.equal(draw(s, mulberry32(1)), null);
  assert.equal(s.coins, 99);
  assert.deepEqual(s.players, [10]);
});

test('뽑으면 코인이 줄고 가진 것에 들어가며 풀에서 빠진다', () => {
  const s = fresh(DRAW_COST + 150), got = draw(s, mulberry32(2));
  assert.equal(s.coins, 150);
  assert.ok(s.players.includes(got.id));
  assert.ok(!poolOf(s).some(x => x.type === got.type && x.id === got.id));
});

test('32번 뽑으면 다 모으고, 같은 것이 두 번 나오지 않는다', () => {
  const s = fresh(DRAW_COST * 50), rnd = mulberry32(7), seen = new Set();
  for (let i = 0; i < 32; i++) {
    const got = draw(s, rnd);
    assert.notEqual(got, null, `${i + 1}번째`);
    const key = got.type + ':' + got.id;
    assert.ok(!seen.has(key), key);
    seen.add(key);
  }
  assert.equal(s.players.length, 33);
  assert.equal(poolOf(s).length, 0);
  assert.equal(draw(s, rnd), null);
  assert.equal(s.coins, DRAW_COST * 18);
});
