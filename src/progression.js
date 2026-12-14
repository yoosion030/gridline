export const SLOTS = {
  theme: { name: '테마', items: [
    { id: 'court', name: '철망 운동회', sky: 0xb9e4ee, fog: 0xc9e9da, grass: 0x9cc97c, leaves: 0x67a968 },
    { id: 'night', name: '별빛 운동회', sky: 0x172344, fog: 0x303968, grass: 0x354e59, leaves: 0x395b63 },
    { id: 'peach', name: '복숭아 운동회', sky: 0xf8b6a1, fog: 0xf8ccac, grass: 0xbda47a, leaves: 0xda8b8b },
  ] },
  player: { name: '꼬마 선수', items: [
    { id: 'starter', name: '기본 선수', shirt: 0xe46659, cap: 0x395c80 },
    { id: 'frog', name: '우비 개구리', shirt: 0xf5ce53, cap: 0x75ad63 },
    { id: 'rabbit', name: '달토끼 선수', shirt: 0x8d78da, cap: 0xf0e9f5 },
  ] },
  mascot: { name: '마스코트', items: [
    { id: 'otter', name: '아기 수달', ball: 0xe5f45e },
    { id: 'squirrel', name: '다람쥐', ball: 0xfeb45d, marking: 0xffeec8 },
    { id: 'panda', name: '레서판다', ball: 0x86e4fb, marking: 0xe9fbff },
  ] },
};

export const STORAGE_KEY = 'ccl-game.progression';
const BASE_XP = 10;
const XP_PER_POINT = 2;
const XP_PER_LEVEL = 30;

export function levelAt(xp) {
  return 1 + Math.floor(xp / XP_PER_LEVEL);
}

export function xpToNextLevel(xp) {
  return XP_PER_LEVEL - xp % XP_PER_LEVEL;
}

export function loadProfile(getStorage) {
  const equipped = Object.fromEntries(Object.entries(SLOTS).map(([slot, { items }]) => [slot, items[0].id]));
  const fresh = { version: 1, xp: 0, tickets: 0, lastRound: null, equipped, owned: Object.values(equipped) };
  try {
    const saved = JSON.parse(getStorage().getItem(STORAGE_KEY));
    return saved?.version === 1 ? saved : fresh;
  } catch {
    return fresh;
  }
}

export function settleRound(profile, roundId, score) {
  if (profile.lastRound === roundId) return null;
  const scoreXp = score * XP_PER_POINT;
  const xp = profile.xp + BASE_XP + scoreXp;
  const tickets = levelAt(xp) - levelAt(profile.xp);
  return {
    profile: { ...profile, xp, tickets: profile.tickets + tickets, lastRound: roundId },
    reward: { baseXp: BASE_XP, scoreXp, tickets },
  };
}

export function availableItems(profile, slot) {
  return SLOTS[slot].items.filter(({ id }) => !profile.owned.includes(id));
}

export function openCapsule(profile, slot) {
  const available = availableItems(profile, slot);
  if (profile.tickets < 1 || !available.length) return null;
  const item = available[Math.floor(Math.random() * available.length)];
  return {
    profile: { ...profile, tickets: profile.tickets - 1, owned: [...profile.owned, item.id] },
    item,
  };
}

export function equipItem(profile, slot, id) {
  if (!profile.owned.includes(id) || !SLOTS[slot].items.some((item) => item.id === id)) return profile;
  return { ...profile, equipped: { ...profile.equipped, [slot]: id } };
}
