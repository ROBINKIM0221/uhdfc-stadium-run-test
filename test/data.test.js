import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLAYERS, byNo, START_PLAYER } from '../js/data/players.js';
import { FACE_COLORS } from '../js/data/face-colors.js';
import { KITS, GK_KITS, kitById, START_KITS, opponentKits } from '../js/data/kits.js';
import { mulberry32 } from '../js/sim/rng.js';

const HEX = /^#[0-9a-f]{6}$/i;
const root = new URL('..', import.meta.url);

test('선수는 33명이고 번호가 겹치지 않는다', () => {
  assert.equal(PLAYERS.length, 33);
  assert.equal(new Set(PLAYERS.map(p => p.no)).size, 33);
  const count = pos => PLAYERS.filter(p => p.pos === pos).length;
  assert.deepEqual([count('FW'), count('MF'), count('DF'), count('GK')], [5, 11, 11, 6]);
  assert.equal(byNo(START_PLAYER).name, '이동경');
});

test('선수마다 얼굴 사진 둘과 피부색·머리색이 있다', () => {
  for (const p of PLAYERS) {
    for (const f of [`img/face/${p.no}.png`, `img/head/${p.no}.png`, `img/card/${p.no}.jpg`]) assert.ok(fs.existsSync(new URL(f, root)), f);
    assert.match(FACE_COLORS[p.no].skin, HEX);
    assert.match(FACE_COLORS[p.no].hair, HEX);
  }
});

test('달리는 데 쓰는 얼굴 사진은 다 합쳐 600KB 를 넘지 않는다', () => {
  const total = PLAYERS.reduce((s, p) => s + fs.statSync(new URL(`img/face/${p.no}.png`, root)).size, 0);
  assert.ok(total <= 600 * 1024, `${Math.round(total / 1024)}KB`);
});

test('유니폼은 홈 하나와 골키퍼 하나', () => {
  assert.deepEqual(KITS.map(k => k.id), ['home']);
  assert.deepEqual(GK_KITS.map(k => k.id), ['gk26h']);
  for (const k of [...KITS, ...GK_KITS]) for (const key of ['jersey', 'trim', 'number', 'shorts', 'sock', 'boot']) assert.match(k[key], HEX, `${k.id}.${key}`);
  assert.deepEqual(START_KITS, ['home', 'gk26h']);
  assert.equal(kitById('away'), undefined);
});

test('막는 쪽도 홈을 입고, 골키퍼는 골키퍼 유니폼을 입는다', () => {
  assert.deepEqual(Object.fromEntries(Object.entries(opponentKits()).map(([k, v]) => [k, v.id])), { field: 'home', gk: 'gk26h' });
});

test('선수마다 키와 몸무게가 있고 사람의 체격 범위다', () => {
  for (const p of PLAYERS) {
    assert.ok(p.cm >= 160 && p.cm <= 205, `${p.name} ${p.cm}cm`);
    assert.ok(p.kg >= 55 && p.kg <= 115, `${p.name} ${p.kg}kg`);
  }
  assert.deepEqual([byNo(9).cm, byNo(9).kg], [196, 108]);
});

test('유니폼의 색은 모두 #RRGGBB 다(사람 모델에 칠할 때 그대로 읽는다)', () => {
  for (const kit of [...KITS, ...GK_KITS])
    for (const [key, value] of Object.entries(kit))
      if (typeof value === 'string' && value.startsWith('#')) assert.match(value, /^#[0-9A-F]{6}$/i, `${kit.id}.${key}`);
});
