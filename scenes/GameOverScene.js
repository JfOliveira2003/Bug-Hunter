class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#1a0408');
    Sounds.play('gameOver');

    // Linhas de "erro" piscando no fundo
    for (let i = 0; i < 12; i++) {
      const y = Phaser.Math.Between(0, height);
      const line = this.add.rectangle(width / 2, y, width, 2, 0xff3366, 0.15);
      this.tweens.add({
        targets: line,
        alpha: { from: 0, to: 0.4 },
        duration: Phaser.Math.Between(300, 800),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 1500)
      });
    }

    this.add.text(width / 2, 160, 'GAME OVER', {
      fontFamily: 'Courier New, monospace',
      fontSize: '84px',
      color: '#ff3366',
      stroke: '#330011',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, 230, '> segmentation fault (core dumped)', {
      fontFamily: 'Courier New, monospace',
      fontSize: '18px',
      color: '#aa3344'
    }).setOrigin(0.5);

    this.add.text(width / 2, 310, `SCORE FINAL  ${GameState.score.toString().padStart(6, '0')}`, {
      fontFamily: 'Courier New, monospace',
      fontSize: '26px',
      color: '#ffee00'
    }).setOrigin(0.5);

    const levelName = ['', 'USERLAND', 'MEMORY HEAP', 'KERNEL PANIC'][GameState.currentLevel] || '';
    this.add.text(width / 2, 350, `Fase alcançada: ${GameState.currentLevel}/3  (${levelName})`, {
      fontFamily: 'Courier New, monospace',
      fontSize: '16px',
      color: '#ffffff'
    }).setOrigin(0.5);

    const prompt = this.add.text(width / 2, 460,
      '[ ENTER ] tentar de novo     [ ESC ] menu', {
        fontFamily: 'Courier New, monospace',
        fontSize: '18px',
        color: '#ffffff'
      }).setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: { from: 1, to: 0.4 },
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      GameState.reset();
      this.scene.start('GameScene', { level: 1 });
    });
    this.input.keyboard.once('keydown-ESC', () => {
      GameState.reset();
      this.scene.start('MenuScene');
    });
  }
}
