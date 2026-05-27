// Estado global compartilhado entre as cenas
const GameState = {
  score: 0,
  hp: 5,
  maxHp: 5,
  currentLevel: 1,
  reset() {
    this.score = 0;
    this.hp = this.maxHp;
    this.currentLevel = 1;
  }
};

const config = {
  type: Phaser.AUTO,
  width: 960,
  height: 540,
  parent: 'game-container',
  backgroundColor: '#0a0e1a',
  pixelArt: false,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 900 },
      debug: false
    }
  },
  scene: [BootScene, MenuScene, GameScene, BossScene, GameOverScene, VictoryScene]
};

new Phaser.Game(config);
