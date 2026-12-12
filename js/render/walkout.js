// 뽑기 입장: 게임 경기장의 왼쪽 관중석 밑 선수 입구. 경기장 조명이 꺼진 채 입구 안만 밝고, 문이 열리면 선수가 빛 속에서 걸어 나온다(실루엣).
// 펼치는 순간 경기장 조명이 켜지며 카메라가 가슴 위로 다가가고, 선수가 멈춰 서서 세리머니를 한다. 걸음과 세리머니는 뽑을 때마다 고른다.
// 게임 장면에 입구를 세워 두고, 도는 동안은 그 장면을 이 카메라로 그린다.
import * as THREE from './three.js';
import { loadPlayer, createBody } from './player-model.js';
import { roundHead, loadFace } from './heads.js';
import { byNo } from '../data/players.js';
import { kitById } from '../data/kits.js';
import { FACE_COLORS } from '../data/face-colors.js';

// 입구: 관중석 앞벽(x = -11)에서 경기장 쪽으로 나온 상자. 도는 동안만 보인다
const GATE_Z = 3;                 // 입구 가운데
const FRONT = -9.8;               // 문이 달린 앞면
const BACK = -10.95;              // 입구 안쪽 끝의 빛나는 벽. 관중석 앞벽(x -11, 높이 2m)보다 앞에 둬야 가려지지 않는다
const OPEN_W = 2.4, OPEN_H = 2.6; // 문이 열리는 구멍
const START = -12.2, STOP = -7.2; // 선수가 걷기 시작하는 자리(빛 벽 뒤)와 멈춰 서는 자리(x). 광고판(x -7.6)의 틈을 지나 트랙 끝에 선다
const WALK = 2.6;                 // 단서가 다 나오는 시간. 그때까지 멈춰 설 자리에 닿는다
const DOOR = [0.15, 0.85];        // 문이 열리기 시작하고 다 열리는 시각(초)
const GO = 0.45;                  // 선수가 걷기 시작하는 시각
const DIM = 0.3;                  // 조명이 켜지기 전 경기장 밝기(노출에 곱한다)
// 걸음: 동작과, 1배로 틀 때 몸이 나아가는 속도(모델 단위 cm/s, 동작 원본의 엉덩이가 간 거리 / 길이).
// 정한 거리를 정한 시간에 가도록 트는 빠르기를 맞춰야 발이 바닥에서 미끄러지지 않는다
const GAITS = [{ clip: 'walk', speed: 160.5 }, { clip: 'jog', speed: 232.7 }];
// 조명이 켜진 뒤의 세리머니. 끝나면 처음과 FADE 초 동안 섞어 되풀이한다(모두 선 자세로 시작하고 끝난다)
const POSES = ['winBox', 'winJoy', 'cheer', 'rally', 'excited', 'flex', 'armsBack', 'clap', 'wave'];
const FADE = 0.35;
const HEAD_R = 0.12;
const LOOK_WALK = 0.25, LOOK_LIT = 0.7;      // 머리를 카메라 쪽으로 돌리는 정도: 걸을 때, 멈춘 뒤
const GLOW = new THREE.Color('#FFF0CF'), GLOW_LIT = new THREE.Color('#8A7B5E');   // 입구 빛: 어두울 때, 경기장 조명이 켜진 뒤(선수가 빛에 묻히지 않게 낮춘다)
const EMBLEM = new URL('../../img/emblem.png', import.meta.url).href;

const canvasTexture = (w, h, paint) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const glowTexture = () => canvasTexture(128, 128, (g, n) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  r.addColorStop(0, 'rgba(255,240,210,1)'); r.addColorStop(0.4, 'rgba(255,225,170,.4)'); r.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = r; g.fillRect(0, 0, n, n);
});
// 문 한 짝: 남색 판에 노란 테, 가운데 엠블럼. mirror 면 노란 세로줄이 반대쪽(가운데로 만나는 쪽)에 온다
const doorTexture = (img, mirror) => canvasTexture(256, 512, (g, w, h) => {
  const r = g.createLinearGradient(0, 0, 0, h);
  r.addColorStop(0, '#16307A'); r.addColorStop(1, '#0B1B4A');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#F5D31C'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.fillStyle = '#F5D31C'; g.fillRect(mirror ? 24 : w - 38, 24, 14, h - 48);
  if (img) { const ew = w * 0.5, eh = ew * img.height / img.width; g.drawImage(img, (w - ew) / 2, h * 0.36 - eh / 2, ew, eh); }
});
const signTexture = () => canvasTexture(1024, 160, (g, w, h) => {
  g.fillStyle = '#0B1B4A'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#F5D31C'; g.fillRect(0, h - 10, w, 10);
  g.font = "700 104px 'Barlow Condensed', 'Arial Narrow', Impact, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('ULSAN HD FC', w / 2, h / 2 - 2);
});
const ease = x => 1 - (1 - x) ** 3;
const clamp01 = x => Math.min(1, Math.max(0, x));

// 입구 상자. 앞면은 +x 를 본다. 문 두 짝(경첩을 돌려 연다)과 바닥에 비치는 빛(spill)을 준다
function buildGate() {
  const group = new THREE.Group();
  const navy = new THREE.MeshLambertMaterial({ color: '#0E2052' });
  const dark = new THREE.MeshLambertMaterial({ color: '#070D22' });
  const trim = new THREE.MeshLambertMaterial({ color: '#F5D31C' });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(d, h, w), m); o.position.set(x, y, z); group.add(o); return o; };
  const depth = FRONT - BACK, mid = (FRONT + BACK) / 2, side = OPEN_W / 2 + 0.35, H = OPEN_H + 0.75;
  // 바깥 껍데기: 양옆 벽, 문 위 띠. 안쪽 바닥·옆은 어둡게
  for (const s of [-1, 1]) box(0.7, H, depth, navy, mid, H / 2, GATE_Z + s * side);
  box(OPEN_W, H - OPEN_H, depth, navy, mid, (H + OPEN_H) / 2, GATE_Z);
  box(OPEN_W, 0.02, depth, dark, mid, 0.01, GATE_Z);
  for (const s of [-1, 1]) box(0.02, OPEN_H, depth, dark, mid, OPEN_H / 2, GATE_Z + s * (OPEN_W / 2 - 0.01));
  // 구멍 둘레의 노란 테
  for (const s of [-1, 1]) box(0.08, OPEN_H, 0.04, trim, FRONT + 0.01, OPEN_H / 2, GATE_Z + s * (OPEN_W / 2 + 0.04));
  box(OPEN_W + 0.16, 0.08, 0.04, trim, FRONT + 0.01, OPEN_H + 0.04, GATE_Z);
  // 위 간판
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(OPEN_W + 1.2, 0.4).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: signTexture() }));
  sign.position.set(FRONT + 0.02, OPEN_H + 0.38, GATE_Z);
  group.add(sign);
  // 안쪽 끝의 빛나는 벽. 경기장이 어두워도 밝게 보이도록 톤 매핑을 거치지 않는다
  const light = new THREE.Mesh(new THREE.PlaneGeometry(OPEN_W, OPEN_H).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFF0CF', toneMapped: false, fog: false }));
  light.position.set(BACK, OPEN_H / 2, GATE_Z);
  group.add(light);
  // 문 두 짝: 경첩을 구멍 양 끝에 두고, 판은 경첩에서 가운데 쪽으로 뻗는다. 열면 경기장 쪽(+x)으로 돈다
  const leaf = OPEN_W / 2, doors = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(FRONT + 0.03, 0, GATE_Z + s * leaf);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, OPEN_H, leaf), new THREE.MeshLambertMaterial({ map: doorTexture(null, s > 0) }));
    panel.position.set(0, OPEN_H / 2, -s * leaf / 2);
    hinge.add(panel);
    group.add(hinge);
    doors.push({ hinge, panel, s });
  }
  // 문틈으로 나와 바닥에 비치는 빛
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    map: glowTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  spill.position.set(FRONT + 2.6, 0.02, GATE_Z);
  group.add(spill);
  new THREE.ImageLoader().load(EMBLEM, img => {
    for (const d of doors) { d.panel.material.map.dispose(); d.panel.material.map = doorTexture(img, d.s > 0); }
  });
  group.visible = false;
  return { group, doors, spill, glow: light.material.color };
}

export function createWalkout(ctx) {
  const { scene, renderer } = ctx;
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  const gate = buildGate();
  // 조명이 켜진 뒤 선수 앞을 비추는 빛. 빛의 수가 바뀌면 재질을 모두 다시 엮으므로 처음부터 세기 0 으로 둔다
  const key = new THREE.DirectionalLight('#ffffff', 0);
  key.position.set(STOP + 6, 4, GATE_Z + 2); key.target.position.set(STOP, 1, GATE_Z);
  scene.add(gate.group, key, key.target);

  let body = null, t = 0, litAt = -1, active = false, who = null, faced = false;
  let gait = GAITS[0], rate = 1, pose = POSES[0];
  let bones = [], saved = [], hips = null;
  const hipsSaved = new THREE.Vector3();
  loadPlayer().then(loaded => {
    body = createBody(loaded);
    body.root.visible = body.anchor.visible = false;
    scene.add(body.root, body.anchor);
    body.root.rotation.y = Math.PI / 2;   // 모델은 +z 를 본다. 경기장 쪽(+x)을 보게 돌린다
    body.root.traverse(o => { if (o.isBone) bones.push(o); });
    saved = bones.map(() => new THREE.Quaternion());
    hips = bones.find(o => o.name.endsWith('Hips'));
  }, () => {});
  // 동작 a 의 ta 초 자세와 b 의 tb 초 자세를 w(0..1)만큼 섞어 뼈에 넣는다
  const blend = (a, ta, b, tb, w) => {
    body.mocap(a, ta);
    bones.forEach((o, i) => saved[i].copy(o.quaternion)); hipsSaved.copy(hips.position);
    body.mocap(b, tb);
    bones.forEach((o, i) => o.quaternion.slerp(saved[i], 1 - w)); hips.position.lerp(hipsSaved, 1 - w);
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const show = on => {
    active = on; gate.group.visible = on; key.intensity = 0;
    if (body) body.root.visible = body.anchor.visible = on;
  };

  const aim = new THREE.Vector3(), at = new THREE.Vector3();
  const walk = {
    get active() { return active; },
    // 선수 no 가 유니폼 kit 을 입고 걸어 나온다. 사람 모델이 아직 없으면 false
    start(no, kit) {
      if (!body) return false;
      const p = byNo(no);
      who = no; t = 0; litAt = -1; faced = false;
      body.dress({ kit: kitById(kit), no, name: p.name, cm: p.cm, kg: p.kg, ...FACE_COLORS[no] });
      gait = pick(GAITS); pose = pick(POSES);
      rate = (STOP - START) / (WALK - GO) / (gait.speed * body.root.scale.z);   // 몸 크기만큼 보폭도 달라진다
      body.setFace(null);   // 사진이 오기 전에는 모델의 머리. 어두운 동안이라 바뀌어도 티가 안 난다
      loadFace(no, true).catch(() => {});
      show(true);
      return true;
    },
    // 펼치는 순간: 조명이 켜지고 카메라가 다가가며 선수가 멈춰 선다
    reveal() { if (active && litAt < 0) { litAt = t; t = Math.max(t, WALK); } },
    stop() { show(false); },
    frame(dt, width, height) {
      t += Math.min(dt, 0.1);
      ctx.boardGapAt(GATE_Z);
      const since = litAt < 0 ? -1 : t - litAt, go = clamp01((t - GO) / (WALK - GO));
      body.root.position.set(START + (STOP - START) * go, 0, GATE_Z);
      if (since >= 0) {
        const L = body.clips.get(pose).duration - FADE, k = since % L;
        if (since >= L && k < FADE) blend(pose, L + k, pose, k, k / FADE); else body.mocap(pose, k);
      } else body.mocap(gait.clip, (Math.max(0, t - GO) * rate) % body.clips.get(gait.clip).duration);
      if (!faced && who !== null) { const face = roundHead(who, HEAD_R); if (face) { body.setFace(face); faced = true; } }

      // 문: 정한 동안 경기장 쪽으로 활짝 열린다. 열린 만큼 바닥에 빛이 번지고, 조명이 켜지면 사그라든다
      const open = ease(clamp01((t - DOOR[0]) / (DOOR[1] - DOOR[0])));
      for (const d of gate.doors) d.hinge.rotation.y = -d.s * open * Math.PI * 0.55;
      gate.spill.material.opacity = 0.85 * open * (since < 0 ? 1 : Math.exp(-since * 2));

      // 카메라. 걸을 때: 잔디 위 낮은 자리에서 입구를 보며 천천히 다가가고, 손에 든 듯 조금 흔들린다.
      // 켜진 뒤: 가슴 위가 차도록 바짝 다가간 자리로 끊어 넘어가 천천히 더 다가간다
      body.root.updateMatrixWorld(true);
      if (since < 0) {
        const u = clamp01(t / WALK);
        camera.position.set(STOP + 5.2 - 0.8 * u, 1.0 + 0.02 * Math.sin(t * 1.9), GATE_Z + 0.4 + 0.12 * Math.sin(t * 0.7));
        aim.set(FRONT - 0.6, 1.5, GATE_Z);
      } else {
        const e = ease(Math.min(1, since / 2.5)), headY = body.head.getWorldPosition(at).y;
        camera.position.set(STOP + 3.4 - 0.3 * e, headY - 0.15, GATE_Z - 0.35 + 0.1 * e);   // 팔을 머리 위로 뻗어도 손이 화면 안에 든다
        aim.set(STOP, headY - 0.3, GATE_Z);
      }
      camera.lookAt(aim);
      body.look(camera.position, since < 0 ? LOOK_WALK : LOOK_LIT * ease(Math.min(1, since / 0.6)));
      body.placeFace(camera, true);

      // 빛: 켜지기 전에는 노출을 낮춰 경기장을 어둡게 하고 입구 빛만 남긴다. 켜지는 순간 잠깐 넘치게 밝혔다가 가라앉는다
      const lit = since < 0 ? 0 : clamp01(since / 0.2), flash = since < 0 ? 0 : 0.6 * Math.exp(-since * 4);
      key.intensity = 1.4 * lit;
      gate.glow.copy(GLOW).lerp(GLOW_LIT, lit);
      if (camera.aspect !== width / height) { camera.aspect = width / height; camera.updateProjectionMatrix(); }
      const exposure = renderer.toneMappingExposure;
      renderer.toneMappingExposure = exposure * (DIM + (1 - DIM) * lit) * (1 + flash);
      renderer.render(scene, camera);
      renderer.toneMappingExposure = exposure;
    },
  };
  return walk;
}
