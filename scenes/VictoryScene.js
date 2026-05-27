class VictoryScene extends Phaser.Scene {
  constructor() {
    super('VictoryScene');
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0a1a14');
    Sounds.play('victory');

    // Confete caindo
    const colors = [0x00ff9d, 0xffee00, 0x00ffee, 0xff66cc, 0xffffff];
    for (let i = 0; i < 100; i++) {
      const c = this.add.rectangle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(-300, 0),
        Phaser.Math.Between(3, 7),
        Phaser.Math.Between(3, 10),
        Phaser.Math.RND.pick(colors)
      ).setAngle(Phaser.Math.Between(0, 360));

      this.tweens.add({
        targets: c,
        y: height + 60,
        x: c.x + Phaser.Math.Between(-120, 120),
        angle: c.angle + 720,
        duration: Phaser.Math.Between(2800, 5500),
        delay: Phaser.Math.Between(0, 2500),
        repeat: -1,
        ease: 'Linear'
      });
    }

    this.add.text(width / 2, 130, 'VITÓRIA', {
      fontFamily: 'Courier New, monospace',
      fontSize: '96px',
      color: '#00ff9d',
      stroke: '#003322',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, 210, '> sistema restaurado.', {
      fontFamily: 'Courier New, monospace',
      fontSize: '22px',
      color: '#66ccaa'
    }).setOrigin(0.5);

    this.add.text(width / 2, 250, 'KERNEL PANIC foi neutralizado.', {
      fontFamily: 'Courier New, monospace',
      fontSize: '18px',
      color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, 350, `SCORE FINAL  ${GameState.score.toString().padStart(6, '0')}`, {
      fontFamily: 'Courier New, monospace',
      fontSize: '32px',
      color: '#ffee00'
    }).setOrigin(0.5);

    // Avaliação baseada no score
    const rank = this.computeRank(GameState.score);
    this.add.text(width / 2, 400, `RANK:  ${rank}`, {
      fontFamily: 'Courier New, monospace',
      fontSize: '20px',
      color: '#00ffee'
    }).setOrigin(0.5);

    const prompt = this.add.text(width / 2, 480,
      '[ ENTER ] jogar de novo     [ ESC ] menu', {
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

  computeRank(score) {
    if (score >= 4500) return 'S · root access';
    if (score >= 3500) return 'A · senior dev';
    if (score >= 2500) return 'B · pleno';
    if (score >= 1800) return 'C · junior';
    return 'D · estagiário';
  }
}
