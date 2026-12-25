import type * as Phaser from 'phaser';

export function drawMonsterHPBar(
  hpBar: Phaser.GameObjects.Graphics,
  hpText: Phaser.GameObjects.Text,
  hp: number,
  maxHp: number
): void {
  const percentage = hp / maxHp;

  hpBar.clear();

  const color = percentage > 0.5 ? 0xffca40 : percentage > 0.25 ? 0xffb020 : 0xff4400;
  hpBar.fillStyle(color);
  hpBar.fillRect(660, 465, 600 * percentage, 30);

  hpText.setText(`${Math.ceil(hp)} / ${maxHp} HP`);
}

export function renderSentenceCharacters(
  scene: Phaser.Scene,
  container: Phaser.GameObjects.Container,
  existingChars: Phaser.GameObjects.Text[],
  sentence: string,
  typed: string
): Phaser.GameObjects.Text[] {
  existingChars.forEach((char) => char.destroy());
  const nextChars: Phaser.GameObjects.Text[] = [];

  let xOffset = -(sentence.length * 8);

  for (let i = 0; i < sentence.length; i++) {
    const char = sentence[i];
    const isTyped = i < typed.length;
    const isCorrect = isTyped && typed[i] === char;
    const isIncorrect = isTyped && typed[i] !== char;

    const color = isCorrect ? '#00ff00' : isIncorrect ? '#ff0000' : '#ffffff';
    const backgroundColor = isTyped ? (isCorrect ? '#003300' : '#330000') : '#000000';

    const charText = scene.add
      .text(xOffset, -20, char, {
        fontSize: '24px',
        color,
        backgroundColor,
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0, 0.5);

    container.add(charText);
    nextChars.push(charText);
    xOffset += 16;
  }

  return nextChars;
}

export function spawnDamageNumber(
  scene: Phaser.Scene,
  damage: number,
  isCrit: boolean
): void {
  const label = isCrit ? `CRIT! -${Math.round(damage)}` : `-${Math.round(damage)}`;
  const text = scene.add
    .text(960, 300, label, {
      fontSize: isCrit ? '48px' : '32px',
      color: isCrit ? '#ffff00' : '#ffffff',
      stroke: '#000000',
      strokeThickness: 4,
      fontStyle: 'bold',
    })
    .setOrigin(0.5);

  scene.tweens.add({
    targets: text,
    y: text.y - 100,
    alpha: 0,
    duration: 1500,
    onComplete: () => text.destroy(),
  });
}
