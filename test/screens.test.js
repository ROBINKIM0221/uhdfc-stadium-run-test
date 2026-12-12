import test from 'node:test';
import assert from 'node:assert/strict';
import { fmt, drawNote, wornKit } from '../js/ui/screens.js';

test('숫자는 세 자리마다 쉼표를 찍는다', () => {
  assert.equal(fmt(0), '0');
  assert.equal(fmt(999), '999');
  assert.equal(fmt(1234), '1,234');
  assert.equal(fmt(1234567), '1,234,567');
});

test('뽑기 버튼의 작은 글: 모자라면 몇 개 더, 되면 값', () => {
  assert.equal(drawNote(0), '300개 더');
  assert.equal(drawNote(299), '1개 더');
  assert.equal(drawNote(300), '코인 300');
  assert.equal(drawNote(2500), '코인 300');
});

test('뽑을 것이 남지 않았으면 코인과 상관없이 다 모았다고 적는다', () => {
  assert.equal(drawNote(0, 0), '다 모았어요');
  assert.equal(drawNote(5000, 0), '다 모았어요');
  assert.equal(drawNote(299, 3), '1개 더');
  assert.equal(drawNote(300, 3), '코인 300');
});

test('골키퍼는 골키퍼 유니폼을, 나머지는 필드 유니폼을 입는다', () => {
  const state = { player: 10, kit: 'home', gkKit: 'gk26h' };
  assert.equal(wornKit(state), 'home');
  assert.equal(wornKit({ ...state, player: 21 }), 'gk26h');
});

