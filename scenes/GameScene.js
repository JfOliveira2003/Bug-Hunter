class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.currentLevel = data.level || 1;
    GameState.currentLevel = this.currentLevel;
    this._transitioning = false;
  }

  create() {
    const WORLD_WIDTH = 2400;
    const WORLD_HEIGHT = 540;

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Background com grade
    this.drawBackground(WORLD_WIDTH, WORLD_HEIGHT);

    // Grupos
    this.platforms = this.physics.add.staticGroup();
    this.spikes = this.physics.add.staticGroup();
    this.enemies = this.physics.add.group();
    this.crystals = this.physics.add.group({ allowGravity: false, immovable: true });
    this.patches = this.physics.add.group({ allowGravity: false });
    this.enemyProjs = this.physics.add.group({ allowGravity: false });

    // Constrói a fase (cria platforms, enemies, crystals, portal)
    this.crystalsTotal = 0;
    this.crystalsCollected = 0;
    this.lastLockWarning = 0;
    this.buildLevel();

    // Portal começa bloqueado se houver cristais pra coletar
    this.portalUnlocked = (this.crystalsTotal === 0);
    if (!this.portalUnlocked) {
      this.portal.setTint(0x553366);
      this.portal.setAlpha(0.55);
    } else {
      this.startPortalPulse();
    }

    // Player
    this.player = this.physics.add.sprite(80, 400, 'player');
    this.player.setCollideWorldBounds(true);
    this.player.setMaxVelocity(280, 800);
    this.player.setDragX(800);

    // Câmera segue o player
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    // Colisões
    this.physics.add.collider(this.player, this.platforms);
    // Inimigos colidem com plataformas, exceto os voadores (que atravessam)
    this.physics.add.collider(this.enemies, this.platforms, null,
      (enemy) => enemy.kind !== 'flyer');
    this.physics.add.collider(this.patches, this.platforms, p => p.destroy());
    this.physics.add.collider(this.enemyProjs, this.platforms, p => p.destroy());

    this.physics.add.overlap(this.player, this.enemies, this.onEnemyTouch, null, this);
    this.physics.add.overlap(this.player, this.enemyProjs, this.onProjHit, null, this);
    this.physics.add.overlap(this.player, this.crystals, this.collectCrystal, null, this);
    this.physics.add.overlap(this.patches, this.enemies, this.onPatchHitEnemy, null, this);
    this.physics.add.overlap(this.player, this.spikes, this.onSpikeHit, null, this);
    this.physics.add.overlap(this.player, this.portal, this.onPortal, null, this);

    // HUD (fixo na câmera)
    this.createHUD();

    // Controles
    this.cursors = this.input.keyboard.createCursorKeys();
    this.shootKey = this.input.keyboard.addKey('X');

    // Estado do player
    this.invulnerableUntil = 0;
    this.facing = 1;
    this.lastShot = 0;

    // Texto de introdução da fase
    this.showIntro();
    Sounds.play('levelStart');
  }

  // ---------- CONSTRUÇÃO DE NÍVEIS ----------

  buildLevel() {
    if (this.currentLevel === 1) this.buildUserland();
    else this.buildMemoryHeap();
  }

  buildUserland() {
    // Chão contínuo
    for (let x = 0; x < 2400; x += 64) {
      this.platforms.create(x + 32, 524, 'ground').refreshBody();
    }

    // Plataformas flutuantes
    [
      [350, 430], [550, 360], [780, 420], [1000, 350],
      [1200, 420], [1450, 380], [1700, 420], [1900, 350], [2150, 410]
    ].forEach(([x, y]) => this.platforms.create(x, y, 'platform').refreshBody());

    // Walker bugs
    [400, 850, 1230, 1550, 1850].forEach(x => this.spawnWalker(x, 480));

    // Drones voadores (atiram no player)
    [[700, 270, 130], [1500, 260, 130]].forEach(([x, y, r]) => this.spawnFlyer(x, y, r));

    // Espinhos: armadilhas de morte instantânea no chão
    [620, 1100, 1620, 2050].forEach(x => this.spawnSpikes(x, 500));

    // Cristais (alguns no chão, outros em plataformas)
    [[300, 480], [550, 320], [780, 380], [1000, 310], [1450, 340], [1700, 380], [1900, 310], [2150, 370]].forEach(
      ([x, y]) => this.spawnCrystal(x, y)
    );

    // Portal no final
    this.portal = this.physics.add.staticSprite(2320, 470, 'portal');
  }

  buildMemoryHeap() {
    // Chão contínuo (sem buracos pra evitar frustração)
    for (let x = 0; x < 2400; x += 64) {
      this.platforms.create(x + 32, 524, 'ground').refreshBody();
    }

    // Plataformas em alturas variadas, exigindo pulos precisos
    [
      [250, 440], [380, 340], [520, 240],
      [700, 360], [900, 280], [1080, 380],
      [1250, 280], [1430, 380], [1600, 280],
      [1780, 380], [1950, 280], [2120, 380], [2280, 280]
    ].forEach(([x, y]) => this.platforms.create(x, y, 'platform').refreshBody());

    // Mix de walkers (no chão) e jumpers (em plataformas altas)
    [350, 900, 1400, 1900, 2200].forEach(x => this.spawnWalker(x, 480));
    [[520, 200], [1250, 240], [1780, 340], [2280, 240]].forEach(([x, y]) => this.spawnJumper(x, y));

    // Drones voadores (fase 2 tem mais e mais agressivos)
    [[450, 180, 130], [1100, 160, 150], [1800, 180, 130]].forEach(([x, y, r]) => this.spawnFlyer(x, y, r));

    // Espinhos: fase 2 é mais perigosa, espalha mais armadilhas
    [450, 800, 1180, 1530, 1850, 2050].forEach(x => this.spawnSpikes(x, 500));

    // Cristais
    [
      [380, 300], [520, 200], [700, 320], [900, 240],
      [1250, 240], [1430, 340], [1600, 240], [1950, 240], [2120, 340], [2280, 240]
    ].forEach(([x, y]) => this.spawnCrystal(x, y));

    // Portal
    this.portal = this.physics.add.staticSprite(2350, 470, 'portal');
  }

  // ---------- SPAWNERS ----------

  spawnWalker(x, y) {
    const bug = this.enemies.create(x, y, 'bug');
    bug.setCollideWorldBounds(true);
    bug.setVelocityX(70);
    bug.setBounce(1, 0);
    bug.kind = 'walker';
    bug.hp = 1;
  }

  spawnJumper(x, y) {
    const bug = this.enemies.create(x, y, 'jumper');
    bug.setCollideWorldBounds(true);
    bug.kind = 'jumper';
    bug.hp = 2;
    bug.nextJump = this.time.now + Phaser.Math.Between(800, 1800);
  }

  spawnFlyer(x, y, range) {
    const bug = this.enemies.create(x, y, 'flyer');
    bug.body.setAllowGravity(false);
    bug.body.setVelocity(0, 0);
    bug.setCollideWorldBounds(false);
    bug.kind = 'flyer';
    bug.hp = 2;
    bug.centerX = x;
    bug.centerY = y;
    bug.range = range || 120;
    bug.phase = Phaser.Math.Between(0, 6280);
    bug.nextShot = this.time.now + Phaser.Math.Between(1500, 2800);
    return bug;
  }

  spawnSpikes(x, y) {
    const s = this.spikes.create(x, y, 'spikes');
    // Hitbox um pouco menor que o visual: dá tolerância ao pular por cima
    s.body.setSize(28, 10);
    s.body.setOffset(2, 5);
    s.refreshBody();
    return s;
  }

  spawnCrystal(x, y) {
    const c = this.crystals.create(x, y, 'crystal');
    this.crystalsTotal++;
    this.tweens.add({
      targets: c,
      y: y - 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  // ---------- HUD ----------

  createHUD() {
    this.hpText = this.add.text(16, 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '20px',
      color: '#ff3366'
    }).setScrollFactor(0);

    this.scoreText = this.add.text(16, 42, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '20px',
      color: '#ffee00'
    }).setScrollFactor(0);

    this.levelText = this.add.text(this.scale.width - 16, 14, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '20px',
      color: '#00ff9d'
    }).setOrigin(1, 0).setScrollFactor(0);

    this.crystalText = this.add.text(this.scale.width - 16, 42, '', {
      fontFamily: 'Courier New, monospace',
      fontSize: '20px',
      color: '#ffee00'
    }).setOrigin(1, 0).setScrollFactor(0);

    this.updateHUD();
  }

  updateHUD() {
    const fullHearts = '♥ '.repeat(GameState.hp);
    const emptyHearts = '· '.repeat(GameState.maxHp - GameState.hp);
    this.hpText.setText('HP  ' + fullHearts + emptyHearts);
    this.scoreText.setText('SCORE  ' + GameState.score.toString().padStart(6, '0'));
    const name = this.currentLevel === 1 ? 'USERLAND' : 'MEMORY HEAP';
    this.levelText.setText(`FASE ${this.currentLevel}/3 · ${name}`);
    if (this.crystalText) {
      const done = this.crystalsCollected >= this.crystalsTotal && this.crystalsTotal > 0;
      this.crystalText.setColor(done ? '#00ff9d' : '#ffee00');
      this.crystalText.setText(`★ ${this.crystalsCollected}/${this.crystalsTotal}`);
    }
  }

  drawBackground(w, h) {
    const bg = this.add.graphics();
    bg.fillStyle(0x0a0e1a, 1).fillRect(0, 0, w, h);
    bg.lineStyle(1, 0x1a2a4a, 0.5);
    for (let x = 0; x < w; x += 32) bg.lineBetween(x, 0, x, h);
    for (let y = 0; y < h; y += 32) bg.lineBetween(0, y, w, y);
    bg.setDepth(-10);
  }

  showIntro() {
    const name = this.currentLevel === 1 ? 'USERLAND' : 'MEMORY HEAP';
    const intro = this.add.text(this.scale.width / 2, this.scale.height / 2,
      `FASE ${this.currentLevel}\n${name}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '44px',
        color: '#00ff9d',
        align: 'center',
        stroke: '#003322',
        strokeThickness: 4
      }).setOrigin(0.5).setScrollFactor(0).setDepth(100);

    this.tweens.add({
      targets: intro,
      alpha: 0,
      duration: 1200,
      delay: 1000,
      onComplete: () => intro.destroy()
    });
  }

  // ---------- LOOP PRINCIPAL ----------

  update(time) {
    if (this._transitioning) return;

    // Movimento horizontal
    if (this.cursors.left.isDown) {
      this.player.setAccelerationX(-1500);
      this.player.setFlipX(true);
      this.facing = -1;
    } else if (this.cursors.right.isDown) {
      this.player.setAccelerationX(1500);
      this.player.setFlipX(false);
      this.facing = 1;
    } else {
      this.player.setAccelerationX(0);
    }

    // Pulo
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.cursors.space);
    if (jumpPressed && onGround) {
      this.player.setVelocityY(-470);
      Sounds.play('jump');
    }

    // Atirar
    if (Phaser.Input.Keyboard.JustDown(this.shootKey) && time > this.lastShot + 240) {
      this.shoot();
      Sounds.play('shoot');
      this.lastShot = time;
    }

    // IA dos inimigos
    this.enemies.children.iterate(bug => {
      if (!bug || !bug.active) return;
      if (bug.kind === 'walker') {
        if (bug.body.blocked.left) bug.setVelocityX(70);
        if (bug.body.blocked.right) bug.setVelocityX(-70);
      } else if (bug.kind === 'jumper') {
        if (bug.body.blocked.down && time > bug.nextJump) {
          bug.setVelocityY(-360);
          bug.setVelocityX(Phaser.Math.Between(-100, 100));
          bug.nextJump = time + Phaser.Math.Between(1500, 2400);
        }
      } else if (bug.kind === 'flyer') {
        // Patrulha senoidal: horizontal mais amplo, vertical em onda
        const t = (time + bug.phase) * 0.001;
        bug.x = bug.centerX + Math.cos(t * 0.9) * bug.range;
        bug.y = bug.centerY + Math.sin(t * 1.6) * 30;
        // Vira pra olhar o player
        bug.setFlipX(this.player.x < bug.x);

        if (time > bug.nextShot) {
          bug.nextShot = time + Phaser.Math.Between(2200, 3500);
          this.flyerShoot(bug);
        }
      }
    });

    // Pisca durante invulnerabilidade
    this.player.setAlpha(time < this.invulnerableUntil ? 0.4 : 1);
  }

  // ---------- AÇÕES ----------

  shoot() {
    const proj = this.patches.create(this.player.x + this.facing * 16, this.player.y, 'patch');
    proj.body.setAllowGravity(false);
    proj.setVelocityX(this.facing * 520);
    this.time.delayedCall(1400, () => { if (proj.active) proj.destroy(); });
  }

  flyerShoot(bug) {
    const dx = this.player.x - bug.x;
    const dy = this.player.y - bug.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const speed = 220;
    const proj = this.enemyProjs.create(bug.x, bug.y + 8, 'errorProj');
    proj.body.setAllowGravity(false);
    proj.setVelocity(dx / len * speed, dy / len * speed);
    Sounds.play('flyerShoot');
    this.time.delayedCall(3500, () => { if (proj.active) proj.destroy(); });
  }

  onPatchHitEnemy(patch, enemy) {
    patch.destroy();
    enemy.hp--;
    if (enemy.hp <= 0) {
      this.cameras.main.shake(60, 0.004);
      enemy.destroy();
      GameState.score += 10;
      this.updateHUD();
      Sounds.play('kill');
    } else {
      enemy.setTint(0xffffff);
      this.time.delayedCall(100, () => enemy.clearTint && enemy.clearTint());
      Sounds.play('hit');
    }
  }

  onEnemyTouch(player, enemy) {
    if (this.time.now < this.invulnerableUntil) return;

    // "Stomp": cair em cima derrota o inimigo
    if (player.body.velocity.y > 80 && player.y < enemy.y - 4) {
      enemy.destroy();
      player.setVelocityY(-280);
      GameState.score += 10;
      this.updateHUD();
      Sounds.play('stomp');
      return;
    }

    this.damagePlayer(1, enemy.x);
  }

  onProjHit(player, proj) {
    if (this.time.now < this.invulnerableUntil) return;
    proj.destroy();
    this.damagePlayer(1, proj.x);
  }

  onSpikeHit() {
    if (this._transitioning) return;
    this._transitioning = true;
    GameState.hp = 0;
    this.updateHUD();

    Sounds.play('spikeDeath');

    // Efeito de morte: tint vermelho + pequeno salto + shake + fade
    this.player.setTint(0xff2244);
    this.player.setVelocity(0, -360);
    this.player.body.setAllowGravity(true);
    this.cameras.main.shake(300, 0.018);
    this.cameras.main.fade(900, 80, 4, 8);

    this.time.delayedCall(950, () => this.scene.start('GameOverScene'));
  }

  collectCrystal(player, c) {
    c.destroy();
    GameState.score += 50;
    this.crystalsCollected++;
    this.updateHUD();
    Sounds.play('crystal');

    if (!this.portalUnlocked && this.crystalsCollected >= this.crystalsTotal) {
      this.unlockPortal();
    }
  }

  unlockPortal() {
    this.portalUnlocked = true;
    Sounds.play('portalUnlock');

    // Desbloqueio visual: flash + clearTint + pulse contínuo
    this.portal.clearTint();
    this.tweens.add({
      targets: this.portal,
      alpha: { from: 0.55, to: 1 },
      duration: 400,
      ease: 'Cubic.easeOut',
      onComplete: () => this.startPortalPulse()
    });

    const msg = this.add.text(this.scale.width / 2, 110,
      '★ PORTAL DESBLOQUEADO ★', {
        fontFamily: 'Courier New, monospace',
        fontSize: '24px',
        color: '#00ff9d',
        stroke: '#003322',
        strokeThickness: 4
      }).setOrigin(0.5).setScrollFactor(0).setDepth(100);

    this.tweens.add({
      targets: msg,
      alpha: 0,
      y: 80,
      duration: 1800,
      delay: 300,
      onComplete: () => msg.destroy()
    });
  }

  startPortalPulse() {
    this.tweens.add({
      targets: this.portal,
      scale: { from: 1, to: 1.08 },
      alpha: { from: 1, to: 0.75 },
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  showLockedWarning() {
    if (this.time.now - this.lastLockWarning < 1500) return;
    this.lastLockWarning = this.time.now;

    Sounds.play('portalLocked');

    const remaining = this.crystalsTotal - this.crystalsCollected;
    const msg = this.add.text(this.scale.width / 2, 110,
      `! COLETE TODAS AS ESTRELAS ! ${this.crystalsCollected}/${this.crystalsTotal}`, {
        fontFamily: 'Courier New, monospace',
        fontSize: '20px',
        color: '#ff3366',
        stroke: '#330011',
        strokeThickness: 4
      }).setOrigin(0.5).setScrollFactor(0).setDepth(100);

    this.tweens.add({
      targets: msg,
      alpha: 0,
      y: 90,
      duration: 1400,
      onComplete: () => msg.destroy()
    });

    // Empurra o player pra trás pra ele não ficar grudado no portal
    const dir = (this.player.x < this.portal.x) ? -1 : 1;
    this.player.setVelocityX(dir * 220);
    this.player.setVelocityY(-200);
  }

  damagePlayer(amount, fromX) {
    if (this._transitioning) return;
    GameState.hp = Math.max(0, GameState.hp - amount);
    this.invulnerableUntil = this.time.now + 1000;
    this.cameras.main.shake(120, 0.008);

    // Knockback
    const dir = (this.player.x < fromX) ? -1 : 1;
    this.player.setVelocityX(dir * 240);
    this.player.setVelocityY(-220);

    this.updateHUD();

    if (GameState.hp <= 0) {
      this._transitioning = true;
      Sounds.play('hurt');
      this.cameras.main.fade(500, 50, 4, 8);
      this.time.delayedCall(550, () => this.scene.start('GameOverScene'));
    } else {
      Sounds.play('hurt');
    }
  }

  onPortal() {
    if (this._transitioning) return;

    if (!this.portalUnlocked) {
      this.showLockedWarning();
      return;
    }

    this._transitioning = true;
    GameState.score += 500;
    GameState.hp = GameState.maxHp;
    Sounds.play('portal');
    this.cameras.main.fade(600, 0, 0, 0);
    this.time.delayedCall(620, () => {
      if (this.currentLevel === 1) {
        this.scene.start('GameScene', { level: 2 });
      } else {
        this.scene.start('BossScene');
      }
    });
  }
}
