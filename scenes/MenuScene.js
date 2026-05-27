class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    const { width, height } = this.scale;

    // Grade animada de fundo
    this.gridGraphics = this.add.graphics();
    this.gridOffset = 0;

    // Título
    const title = this.add.text(width / 2, 130, 'BUG HUNTER', {
      fontFamily: 'Courier New, monospace',
      fontSize: '78px',
      color: '#00ff9d',
      stroke: '#003322',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      y: 124,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.add.text(width / 2, 190, '> debugando o sistema corrompido <', {
      fontFamily: 'Courier New, monospace',
      fontSize: '18px',
      color: '#66ccaa'
    }).setOrigin(0.5);

    // Instruções
    const instructions = [
      '[ ←  → ]  mover',
      '[ ↑  ou  ESPACO ]  pular',
      '[ X ]  disparar patch',
      '[ M ]  mutar / ativar som',
      '',
      'Derrote bugs, colete dados e alcance o portal.',
      'Sobreviva ao KERNEL PANIC para vencer o jogo.'
    ];

    this.add.text(width / 2, 320, instructions.join('\n'), {
      fontFamily: 'Courier New, monospace',
      fontSize: '16px',
      color: '#ffffff',
      align: 'center',
      lineSpacing: 8
    }).setOrigin(0.5);

    // Botão de início (texto piscante)
    const startText = this.add.text(width / 2, 470, '[ PRESSIONE ENTER PARA INICIAR ]', {
      fontFamily: 'Courier New, monospace',
      fontSize: '22px',
      color: '#ffee00'
    }).setOrigin(0.5);

    this.tweens.add({
      targets: startText,
      alpha: { from: 1, to: 0.3 },
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      Sounds.unlock();
      Sounds.play('menuStart');
      GameState.reset();
      this.scene.start('GameScene', { level: 1 });
    });
  }

  update() {
    // Anima a grade do fundo deslocando lentamente
    this.gridOffset = (this.gridOffset + 0.4) % 40;
    this.gridGraphics.clear();
    this.gridGraphics.lineStyle(1, 0x00ff9d, 0.08);
    for (let x = -40 + this.gridOffset; x < this.scale.width; x += 40) {
      this.gridGraphics.lineBetween(x, 0, x, this.scale.height);
    }
    for (let y = -40 + this.gridOffset; y < this.scale.height; y += 40) {
      this.gridGraphics.lineBetween(0, y, this.scale.width, y);
    }
  }
}
