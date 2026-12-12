// 울산 HD FC 유니폼. 필드는 2026 홈 한 벌(구단이 공개한 사진의 디자인), 골키퍼는 한 벌.
// 사람 모델에는 바탕 위에 옆판(panel)·어깨 세 줄(shoulder)·옷깃(collar)·소매 끝(cuff)·무늬(pattern)·
// 가슴 스폰서 글씨(sponsor, badge 면 위에 큰 HD)·한 가지 색 엠블럼(crest, 없으면 스폰서 색)·목에서 겨드랑이로 가는 선(piping)을 그린다. 골키퍼 유니폼은 긴소매다.
// 무늬(pattern): pin 가는 세로 줄. patchK 면 왼쪽 소매에 리그 패치.
// 등 마킹: 등번호 안의 호랑이 무늬, 깃 아래 구호(motto), 아래 스폰서(back, 'HD' 면 로고).
export const KITS = [
  { id: 'home',   name: '홈',     jersey: '#1D47B8', trim: '#F5D31C', number: '#F5D31C', shorts: '#1D47B8', sock: '#1D47B8', boot: '#F6F6F1',
    shoulder: '#F5D31C', collar: '#F5D31C', cuff: '#F5D31C', pattern: 'pin', sponsor: 'HD현대일렉트릭', sponsorColor: '#F5D31C', shortTrim: '#F5D31C', sockBand: '#F5D31C',
    back: 'HD', piping: '#F5D31C', motto: '그래! 역시! 최강 울산', patchK: true },
];
export const GK_KITS = [
  { id: 'gk26h', name: '26 홈',   gk: true, jersey: '#D7297F', trim: '#C9DD35', number: '#FFFFFF', shorts: '#B21C66', sock: '#D7297F', boot: '#1A1A1A', sponsor: 'HD현대일렉트릭', back: 'HD' },
];
const ALL = [...KITS, ...GK_KITS];

export const START_KITS = ['home', 'gk26h'];
export const kitById = id => ALL.find(k => k.id === id);

// 막는 쪽 차림
export const opponentKits = () => ({ field: KITS[0], gk: GK_KITS[0] });
