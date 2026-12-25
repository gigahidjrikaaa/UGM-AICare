import type * as Phaser from 'phaser';
import { StatsPanel } from '../../ui/StatsPanel';
import { UpgradePanel, type Upgrade } from '../../ui/UpgradePanel';
import { AlliesPanel, type Ally } from '../../ui/AlliesPanel';
import type { GameState } from './types';

export function createCombatUIPanels(
  scene: Phaser.Scene,
  gameState: GameState,
  onPurchaseUpgrade: (key: string) => void,
  onPurchaseAlly: (key: string) => void
): {
  statsPanel: StatsPanel;
  upgradePanel: UpgradePanel;
  alliesPanel: AlliesPanel;
} {
  const statsPanel = new StatsPanel({
    scene,
    x: 20,
    y: 150,
    width: 250,
    height: 280,
  });

  const upgrades: Upgrade[] = [
    {
      key: 'typingPower',
      name: 'Typing Power',
      icon: '⚔️',
      description: '+10% damage',
      level: gameState.upgrades.typingPower.level,
      cost: gameState.upgrades.typingPower.cost,
      baseCost: 10,
      maxLevel: 50,
      effect: '+10% damage per level',
    },
    {
      key: 'criticalInsight',
      name: 'Critical Insight',
      icon: '💎',
      description: '+15% crit damage',
      level: gameState.upgrades.criticalInsight.level,
      cost: gameState.upgrades.criticalInsight.cost,
      baseCost: 15,
      maxLevel: 50,
      effect: '+15% crit damage per level',
    },
    {
      key: 'comboMastery',
      name: 'Combo Mastery',
      icon: '⚡',
      description: '+2% combo effect',
      level: gameState.upgrades.comboMastery.level,
      cost: gameState.upgrades.comboMastery.cost,
      baseCost: 12,
      maxLevel: 50,
      effect: '+2% combo effectiveness',
    },
  ];

  const upgradePanel = new UpgradePanel({
    scene,
    x: 1350,
    y: 150,
    width: 550,
    height: 280,
    upgrades,
    resources: { care: gameState.resources.care },
    onPurchase: onPurchaseUpgrade,
  });

  const allies: Ally[] = [
    {
      key: 'therapist',
      name: 'Therapist',
      icon: '👨‍⚕️',
      description: 'Passive DPS',
      count: gameState.allies.therapist.count,
      cost: gameState.allies.therapist.cost,
      baseCost: 50,
      dps: 2,
    },
    {
      key: 'counselor',
      name: 'Counselor',
      icon: '👩‍🏫',
      description: 'Passive DPS',
      count: gameState.allies.counselor.count,
      cost: gameState.allies.counselor.cost,
      baseCost: 200,
      dps: 10,
    },
    {
      key: 'supporter',
      name: 'Support Group',
      icon: '👥',
      description: 'Passive DPS',
      count: gameState.allies.supporter.count,
      cost: gameState.allies.supporter.cost,
      baseCost: 1000,
      dps: 50,
    },
  ];

  const alliesPanel = new AlliesPanel({
    scene,
    x: 1350,
    y: 450,
    width: 550,
    height: 280,
    allies,
    resources: { joy: gameState.resources.joy },
    onPurchase: onPurchaseAlly,
  });

  return { statsPanel, upgradePanel, alliesPanel };
}
