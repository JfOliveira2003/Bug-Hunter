// Cena de boot: gera todas as texturas via código (sem assets externos)
class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Player: retângulo verde-ciano com "olho" branco
    this.makeSprite('player', 24, 32, g => {
      g.fillStyle(0x003322, 1).fillRect(0, 0, 24, 32);
      g.fillStyle(0x00ff9d, 1).fillRect(2, 2, 20, 28);
      g.fillStyle(0xffffff, 1).fillRect(14, 8, 5, 5);
      g.fillStyle(0x000000, 1).fillRect(16, 10, 2, 2);
    });

    // Walker bug: vermelho com perninhas
    this.makeSprite('bug', 28, 20, g => {
      g.fillStyle(0x440011, 1).fillRect(0, 0, 28, 20);
      g.fillStyle(0xff3366, 1).fillRect(2, 2, 24, 14);
      g.fillStyle(0xffffff, 1).fillRect(20, 5, 3, 3);
      g.fillStyle(0x000000, 1).fillRect(21, 6, 1, 1);
      g.fillStyle(0xff3366, 1);
      g.fillRect(4, 17, 2, 3).fillRect(12, 17, 2, 3).fillRect(20, 17, 2, 3);
    });

    // Jumper bug: roxo
    this.makeSprite('jumper', 24, 24, g => {
      g.fillStyle(0x220044, 1).fillRect(0, 0, 24, 24);
      g.fillStyle(0xaa55ff, 1).fillRect(2, 2, 20, 20);
      g.fillStyle(0xffee00, 1).fillRect(6, 8, 4, 4).fillRect(14, 8, 4, 4);
      g.fillStyle(0x000000, 1).fillRect(7, 9, 2, 2).fillRect(15, 9, 2, 2);
    });

    // Flyer (drone voador): inimigo aéreo, atira projéteis
    this.makeSprite('flyer', 36, 20, g => {
      // Asas claras (triangulares laterais)
      g.fillStyle(0x88ccee, 1);
      g.fillTriangle(0, 5, 8, 0, 8, 11);
      g.fillTriangle(35, 5, 28, 0, 28, 11);
      // Antena no topo
      g.fillStyle(0x88ccee, 1).fillRect(17, 0, 2, 4);
      // Corpo escuro (borda)
      g.fillStyle(0x113355, 1).fillRect(6, 4, 24, 12);
      // Corpo médio
      g.fillStyle(0x336699, 1).fillRect(8, 6, 20, 8);
      // Olho vermelho ameaçador
      g.fillStyle(0xff3366, 1).fillRect(22, 8, 5, 4);
      g.fillStyle(0xffffff, 1).fillRect(24, 9, 2, 2);
      // Detalhe inferior (turbina)
      g.fillStyle(0xffee00, 0.6).fillRect(12, 14, 4, 2).fillRect(20, 14, 4, 2);
    });

    // Boss: enorme, vermelho ameaçador
    this.makeSprite('boss', 96, 96, g => {
      g.fillStyle(0x330011, 1).fillRect(0, 0, 96, 96);
      g.fillStyle(0xff0055, 1).fillRect(4, 4, 88, 88);
      g.fillStyle(0x660022, 1).fillRect(12, 12, 72, 72);
      // Olhos
      g.fillStyle(0xffee00, 1).fillRect(22, 30, 14, 14).fillRect(60, 30, 14, 14);
      g.fillStyle(0x000000, 1).fillRect(26, 34, 6, 6).fillRect(64, 34, 6, 6);
      // Boca dentada
      g.fillStyle(0x000000, 1).fillRect(24, 60, 48, 12);
      g.fillStyle(0xff0055, 1);
      for (let i = 0; i < 6; i++) g.fillRect(26 + i * 8, 60, 3, 6);
    });

    // Plataforma flutuante
    this.makeSprite('platform', 64, 24, g => {
      g.fillStyle(0x4488cc, 1).fillRect(0, 0, 64, 24);
      g.fillStyle(0x224466, 1).fillRect(2, 2, 60, 20);
      g.fillStyle(0x66aaee, 1).fillRect(2, 2, 60, 2);
    });

    // Chão
    this.makeSprite('ground', 64, 32, g => {
      g.fillStyle(0x335577, 1).fillRect(0, 0, 64, 32);
      g.fillStyle(0x1a3050, 1).fillRect(0, 4, 64, 28);
      g.fillStyle(0x224466, 1).fillRect(8, 12, 6, 6).fillRect(40, 18, 8, 4);
    });

    // Projétil do player (patch)
    this.makeSprite('patch', 14, 14, g => {
      g.fillStyle(0x00ffee, 1).fillCircle(7, 7, 6);
      g.fillStyle(0xffffff, 1).fillCircle(7, 7, 2);
    });

    // Projétil de inimigo
    this.makeSprite('errorProj', 16, 16, g => {
      g.fillStyle(0xff3366, 1).fillCircle(8, 8, 7);
      g.fillStyle(0xffee00, 1).fillCircle(8, 8, 3);
    });

    // Cristal de dados (colecionável)
    this.makeSprite('crystal', 16, 20, g => {
      g.fillStyle(0xffee00, 1);
      g.beginPath();
      g.moveTo(8, 0); g.lineTo(16, 10); g.lineTo(8, 20); g.lineTo(0, 10);
      g.closePath(); g.fillPath();
      g.fillStyle(0xffffff, 0.6).fillRect(6, 4, 2, 6);
    });

    // Espinhos (armadilha de morte instantânea)
    this.makeSprite('spikes', 32, 16, g => {
      // Base escura
      g.fillStyle(0x222222, 1).fillRect(0, 13, 32, 3);
      // 4 pontas afiadas
      g.fillStyle(0xbbbbbb, 1);
      for (let i = 0; i < 4; i++) {
        g.fillTriangle(i * 8, 15, i * 8 + 4, 0, i * 8 + 8, 15);
      }
      // Brilho central nas pontas
      g.fillStyle(0xffffff, 1);
      for (let i = 0; i < 4; i++) {
        g.fillTriangle(i * 8 + 3, 12, i * 8 + 4, 2, i * 8 + 5, 12);
      }
      // Reflexo vermelho de "perigo"
      g.fillStyle(0xff3344, 0.4);
      for (let i = 0; i < 4; i++) {
        g.fillTriangle(i * 8 + 1, 13, i * 8 + 4, 5, i * 8 + 7, 13);
      }
    });

    // Portal (saída de fase)
    this.makeSprite('portal', 36, 72, g => {
      g.fillStyle(0x9933ff, 1).fillRect(0, 0, 36, 72);
      g.fillStyle(0xcc66ff, 1).fillRect(4, 4, 28, 64);
      g.fillStyle(0xee99ff, 1).fillRect(10, 10, 16, 52);
      g.fillStyle(0xffffff, 0.8).fillRect(14, 16, 8, 40);
    });
  }

  // Helper: cria uma textura a partir de uma função que desenha em Graphics
  makeSprite(key, w, h, drawFn) {
    const g = this.add.graphics();
    drawFn(g);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  create() {
    this.scene.start('MenuScene');
  }
}
