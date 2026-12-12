// 뽑기. 코인을 내고 아직 없는 선수 가운데 하나를 같은 확률로 얻는다. 같은 선수가 다시 나오지 않는다.
import { PLAYERS } from '../data/players.js';

export const DRAW_COST = 300;

// 지금 뽑힐 수 있는 것
export const poolOf = state => PLAYERS.filter(p => !state.players.includes(p.no)).map(p => ({ type: 'player', id: p.no }));

// 뽑은 것을 돌려준다. 코인이 모자라거나 다 모았으면 null
export function draw(state, rnd) {
  const pool = poolOf(state);
  if (state.coins < DRAW_COST || !pool.length) return null;
  const got = pool[Math.floor(rnd() * pool.length)];
  state.coins -= DRAW_COST;
  state.players.push(got.id);
  return got;
}
