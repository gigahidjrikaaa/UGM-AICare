import * as Phaser from 'phaser';
import { TypingEngine } from '../systems/TypingEngine';
import { CombatSystem } from '../systems/CombatSystem';
import { EventBridge } from '../utils/EventBridge';
import type { StatsPanel, StatsData } from '../ui/StatsPanel';
import type { UpgradePanel } from '../ui/UpgradePanel';
import type { AlliesPanel } from '../ui/AlliesPanel';
import { createCombatUIPanels } from './combat/panelConfigs';
import {
  loadCombatGameState,
  saveCombatGameState,
  type GameState,
} from './combat/types';
import {
  drawMonsterHPBar,
  renderSentenceCharacters,
  spawnDamageNumber,
} from './combat/visuals';

/**
 * CombatScene - Main typing combat gameplay
 *
 * Features:
 * - TypeRacer-style typing combat
 * - Upgrades system (CARE currency)
 * - Allies system (JOY currency)
 * - Real-time WPM tracking
 * - Combo system
 * - Stage progression with boss battles
 */
export class CombatScene extends Phaser.Scene {
  private typingEngine!: TypingEngine;
  private combatSystem!: CombatSystem;
  private eventBridge!: EventBridge;
  private gameState!: GameState;

  private monster!: Phaser.GameObjects.Sprite;
  private monsterHPBar!: Phaser.GameObjects.Graphics;
  private monsterHPText!: Phaser.GameObjects.Text;
  private sentenceText: Phaser.GameObjects.Text[] = [];
  private sentenceContainer!: Phaser.GameObjects.Container;

  private statsPanel!: StatsPanel;
  private upgradePanel!: UpgradePanel;
  private alliesPanel!: AlliesPanel;

  private allyDPSTimer?: Phaser.Time.TimerEvent;

  constructor() {
    super({ key: 'CombatScene' });
  }

  init() {
    console.log('[CombatScene] Initializing...');

    this.eventBridge = EventBridge.getInstance();
    this.gameState = loadCombatGameState();

    const sentencesDB = this.cache.json.get('sentences');
    this.typingEngine = new TypingEngine(sentencesDB || { sentences: [] });
    this.combatSystem = new CombatSystem(this.gameState.stage);

    const monster = this.combatSystem.getMonster();
    this.gameState.monster = {
      hp: monster.hp,
      maxHp: monster.maxHp,
      name: monster.name,
      isBoss: monster.type === 'boss',
    };
  }

  create() {
    console.log('[CombatScene] Creating UI...');

    this.add.rectangle(0, 0, 1920, 1080, 0x001d58).setOrigin(0, 0);

    this.add
      .text(960, 40, 'CareQuest Combat - Type to Attack!', {
        fontSize: '32px',
        color: '#FFCA40',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.createMonster();
    this.createTypingInterface();

    const panels = createCombatUIPanels(
      this,
      this.gameState,
      (key) => this.purchaseUpgrade(key),
      (key) => this.purchaseAlly(key)
    );
    this.statsPanel = panels.statsPanel;
    this.upgradePanel = panels.upgradePanel;
    this.alliesPanel = panels.alliesPanel;

    this.setupTimers();
    this.input.keyboard!.on('keydown', this.handleKeyPress, this);
    this.getNewSentence();
  }

  private createMonster(): void {
    this.monster = this.add.sprite(960, 300, 'monster-placeholder');
    this.monster.setScale(this.gameState.monster.isBoss ? 4 : 3);
    this.monster.setTint(this.gameState.monster.isBoss ? 0xff0000 : 0xff6666);

    this.add.rectangle(960, 480, 600, 45, 0x001d58).setStrokeStyle(3, 0xffca40);
    this.monsterHPBar = this.add.graphics();
    this.monsterHPText = this.add
      .text(960, 480, '', {
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.updateMonsterHP();
  }

  private createTypingInterface(): void {
    this.sentenceContainer = this.add.container(960, 700);
    const bg = this.add.rectangle(0, 0, 1650, 180, 0x222222).setStrokeStyle(2, 0xffca40);
    this.sentenceContainer.add(bg);
    this.sentenceText = [];

    const instructions = this.add
      .text(
        0,
        75,
        'Type the sentence above - Backspace to correct - 100% accuracy = CRIT!',
        { fontSize: '14px', color: '#aaaaaa' }
      )
      .setOrigin(0.5);
    this.sentenceContainer.add(instructions);
  }

  private setupTimers(): void {
    this.allyDPSTimer = this.time.addEvent({
      delay: 1000,
      callback: this.applyAllyDPS,
      callbackScope: this,
      loop: true,
    });
  }

  private handleKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      saveCombatGameState(this.gameState);
      this.scene.start('MenuScene');
      return;
    }

    const result = this.typingEngine.handleKeyPress(event.key);
    this.sentenceText = renderSentenceCharacters(
      this,
      this.sentenceContainer,
      this.sentenceText,
      this.typingEngine['currentSentence'],
      result.input
    );
    this.updateUI();

    this.gameState.currentWPM = result.wpm;

    if (result.isComplete) {
      this.onSentenceComplete(result);
    }
  }

  private onSentenceComplete(result: { wpm: number; accuracy: number; mistakes: number }): void {
    const damage = this.combatSystem.calculateDamage({
      wpm: result.wpm,
      accuracy: result.accuracy / 100,
      isCritical: result.accuracy === 100,
      combo: this.gameState.combo,
      upgrades: {
        typingPower: this.gameState.upgrades.typingPower.level,
        criticalInsight: this.gameState.upgrades.criticalInsight.level,
        comboMastery: this.gameState.upgrades.comboMastery.level,
      },
    });

    this.combatSystem.applyDamage(damage);
    const monster = this.combatSystem.getMonster();
    this.gameState.monster.hp = monster.hp;

    spawnDamageNumber(this, damage, result.accuracy === 100);
    this.cameras.main.shake(200, result.accuracy === 100 ? 0.02 : 0.01);

    this.gameState.combo = result.mistakes === 0 ? this.gameState.combo + 1 : 0;

    this.updateMonsterHP();
    this.updateUI();

    if (this.combatSystem.isMonsterDefeated()) {
      this.onMonsterDefeated();
    } else {
      this.time.delayedCall(500, () => {
        this.getNewSentence();
        this.typingEngine.reset();
      });
    }
  }

  private onMonsterDefeated(): void {
    const joyReward = 10 + this.gameState.stage * 2;
    const careReward = 5 + this.gameState.stage;
    const harmonyReward = this.gameState.monster.isBoss ? 5 : 1;

    this.gameState.resources.joy += joyReward;
    this.gameState.resources.care += careReward;
    this.gameState.resources.harmony += harmonyReward;

    this.tweens.add({
      targets: this.monster,
      alpha: 0,
      scale: 0,
      duration: 500,
      onComplete: () => {
        this.gameState.stage++;
        this.combatSystem = new CombatSystem(this.gameState.stage);

        const monster = this.combatSystem.getMonster();
        this.gameState.monster = {
          hp: monster.hp,
          maxHp: monster.maxHp,
          name: monster.name,
          isBoss: monster.type === 'boss',
        };

        this.monster.setAlpha(1).setScale(this.gameState.monster.isBoss ? 4 : 3);
        this.monster.setTint(this.gameState.monster.isBoss ? 0xff0000 : 0xff6666);

        this.updateMonsterHP();
        this.getNewSentence();
        this.updateUI();
      },
    });
  }

  private getNewSentence(): void {
    const difficulty = Math.min(5, Math.floor(this.gameState.stage / 2) + 1);
    this.typingEngine.getSentence({ difficulty, category: 'Affirmations', language: 'en' });
    this.sentenceText.forEach((char) => char.destroy());
    this.sentenceText = [];
  }

  private updateMonsterHP(): void {
    drawMonsterHPBar(
      this.monsterHPBar,
      this.monsterHPText,
      this.gameState.monster.hp,
      this.gameState.monster.maxHp
    );
  }

  private applyAllyDPS(): void {
    const totalDPS =
      this.gameState.allies.therapist.count * 2 +
      this.gameState.allies.counselor.count * 10 +
      this.gameState.allies.supporter.count * 50;

    if (totalDPS > 0) {
      this.combatSystem.applyDamage(totalDPS);
      const monster = this.combatSystem.getMonster();
      this.gameState.monster.hp = monster.hp;
      this.updateMonsterHP();

      if (this.combatSystem.isMonsterDefeated()) {
        this.onMonsterDefeated();
      }
    }
  }

  private purchaseUpgrade(key: string): void {
    const upgrade = this.gameState.upgrades[key];
    if (!upgrade) return;

    if (this.gameState.resources.care >= upgrade.cost) {
      this.gameState.resources.care -= upgrade.cost;
      upgrade.level++;
      upgrade.cost = Math.floor(upgrade.cost * 1.15);

      this.upgradePanel.updateUpgrade(key, upgrade.level, upgrade.cost);
      this.upgradePanel.updateResources({ care: this.gameState.resources.care });
      this.updateUI();
    }
  }

  private purchaseAlly(key: string): void {
    const ally = this.gameState.allies[key];
    if (!ally) return;

    if (this.gameState.resources.joy >= ally.cost) {
      this.gameState.resources.joy -= ally.cost;
      ally.count++;
      ally.cost = Math.floor(ally.cost * 1.15);

      this.alliesPanel.updateAlly(key, ally.count, ally.cost);
      this.alliesPanel.updateResources({ joy: this.gameState.resources.joy });
      this.updateUI();
    }
  }

  private updateUI(): void {
    const statsData: StatsData = {
      joy: this.gameState.resources.joy,
      care: this.gameState.resources.care,
      harmony: this.gameState.resources.harmony,
      wpm: this.gameState.currentWPM,
      combo: this.gameState.combo,
      stage: this.gameState.stage,
      monsterName: this.gameState.monster.name,
    };

    this.statsPanel.update(statsData);
  }

  shutdown() {
    saveCombatGameState(this.gameState);
    this.input.keyboard!.off('keydown', this.handleKeyPress, this);
    if (this.allyDPSTimer) this.allyDPSTimer.destroy();
  }
}
