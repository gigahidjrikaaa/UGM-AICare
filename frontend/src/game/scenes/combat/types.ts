export interface GameState {
  stage: number;
  resources: { joy: number; care: number; harmony: number };
  upgrades: Record<string, { level: number; cost: number }>;
  allies: Record<string, { count: number; cost: number }>;
  combo: number;
  currentWPM: number;
  monster: { hp: number; maxHp: number; name: string; isBoss: boolean };
}

const STORAGE_KEY = 'carequest_combat_state';

export function loadCombatGameState(): GameState {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved) as GameState;
  }

  return {
    stage: 1,
    resources: { joy: 100, care: 50, harmony: 10 },
    upgrades: {
      typingPower: { level: 0, cost: 10 },
      criticalInsight: { level: 0, cost: 15 },
      comboMastery: { level: 0, cost: 12 },
    },
    allies: {
      therapist: { count: 0, cost: 50 },
      counselor: { count: 0, cost: 200 },
      supporter: { count: 0, cost: 1000 },
    },
    combo: 0,
    currentWPM: 0,
    monster: { hp: 100, maxHp: 100, name: 'Gloom', isBoss: false },
  };
}

export function saveCombatGameState(state: GameState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
