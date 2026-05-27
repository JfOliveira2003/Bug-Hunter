class BossScene extends Phaser.Scene {
  constructor() {
    super('BossScene');
  }

  init() {
    this._transitioning = false;
    GameState.currentLevel = 3;
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;
    this.physics.world.setBounds(0, 0, W, H);
    this.cameras.main.setBounds(0, 0, W, H);

    this.drawBackground(W, H);

    // Arena: chão + 3 plataformas
    this.platforms = this.physics.add.staticGroup();
    for (let x = 0; x < W; x += 64) {
      this.platforms.create(x + 32, H - 16, 'ground').refreshBody();
    }
    [[150, 400], [W - 150, 400], [W / 2, 280]].forEach(([x, y]) => {
      this.platforms.create(x, y, 'platform').refreshBody();
    });

    // Grupos
    this.patches = this.physics.add.group({ allowGravity: false });
    this.enemyProjs = this.physics.add.group({ allowGravity: false });

    // Player
    this.player = this.physics.add.sprite(100, 420, 'player');
    this.player.setCollideWorldBounds(true);
    this.player.setMaxVelocity(280, 800);
    this.player.setDragX(800);

    // Boss
    this.boss = this.physics.add.sprite(W - 150, 200, 'boss');
    this.boss.setCollideWorldBounds(true);
    this.boss.setBounce(0.1, 0);
    this.boss.setDragX(200);
    this.boss.maxHp = 35;
    this.boss.hp = this.boss.maxHp;
    this.boss.nextAction = this.time.now + 1800;
    this.boss.facing = -1;

    // Colisões
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.boss, this.platforms);
    this.physics.add.collider(this.patches, this.platforms, p => p.destroy());
    this.physics.add.collider(this.enemyProjs, this.platforms, p => p.destroy());

    this.physics.add.overlap(this.patches, this.boss, this.onPatchHitBoss, null, this);
    this.physics.add.overlap(this.player, this.boss, this.onBossTouch, null, this);
    this.physics.add.overlap(this.player, this.enemyProjs, this.onProjHit, null, this);

    // HUD
    this.createHUD();

    // Controles
    this.cursors = this.input.keyboard.createCursorKeys();
    this.shootKey = this.input.keyboard.addKey('X');
    this.lastShot = 0;
    this.invulnerableUntil = 0;
    this.facing = 1;

    // Intro
    this.showIntro();
    Sounds.play('levelStart');
  }

  drawBackground(w, h) {
    const bg = this.add.graphics();
    bg.fillStyle(0x180a14, 1).fillRect(0, 0, w, h);
    bg.lineStyle(1, 0x441122, 0.4);
    for (let x = 0; x < w; x += 32) bg.lineBetween(x, 0, x, h);
    for (let y = 0; y < h; y += 32) bg.lineBetween(0, y, w, y);
    bg.setDepth(-10);
  }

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

    // Barra de HP do boss
    const barW = 480;
    const cx = this.scale.width / 2;
    this.add.rectangle(cx, 30, barW + 4, 22, 0x000000).setStrokeStyle(2, 0xff3366).setScrollFactor(0);
    this.bossHpFill = this.add.rectangle(cx - barW / 2, 30, barW, 16, 0xff3366)
      .setOrigin(0, 0.5).setScrollFactor(0);
    this.bossHpFillMax = barW;

    this.add.text(cx, 56, '!! KERNEL PANIC !!', {
      fontFamily: 'Courier New, monospace',
      fontSize: '14px',
      color: '#ff3366'
    }).setOrigin(0.5).setScrollFactor(0);

    this.updateHUD();
  }

  updateHUD() {
    const fullHearts = '♥ '.repeat(GameState.hp);
    const emptyHearts = '· '.repeat(GameState.maxHp - GameState.hp);
    this.hpText.setText('HP  ' + fullHearts + emptyHearts);
    this.scoreText.setText('SCORE  ' + GameState.score.toString().padStart(6, '0'));
    this.bossHpFill.width = this.bossHpFillMax * (this.boss.hp / this.boss.maxHp);
  }

  showIntro() {
    const intro = this.add.text(this.scale.width / 2, this.scale.height / 2,
      'FASE 3\nKERNEL PANIC', {
        fontFamily: 'Courier New, monospace',
        fontSize: '46px',
        color: '#ff3366',
        align: 'center',
        stroke: '#330011',
        strokeThickness: 4
      }).setOrigin(0.5).setScrollFactor(0).setDepth(100);

    this.tweens.add({
      targets: intro,
      alpha: 0,
      duration: 1400,
      delay: 1200,
      onComplete: () => intro.destroy()
    });
  }

  // ---------- LOOP ----------

  update(time) {
    if (this._transitioning) return;

    // Movimento do player (igual GameScene)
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

    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const jumpPressed = Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.cursors.space);
    if (jumpPressed && onGround) {
      this.player.setVelocityY(-470);
      Sounds.play('jump');
    }

    if (Phaser.Input.Keyboard.JustDown(this.shootKey) && time > this.lastShot + 220) {
      this.shoot();
      Sounds.play('shoot');
      this.lastShot = time;
    }

    // IA do boss
    this.updateBoss(time);

    this.player.setAlpha(time < this.invulnerableUntil ? 0.4 : 1);
  }

  updateBoss(time) {
    if (!this.boss.active) return;

    // Vira pra olhar o player
    this.boss.setFlipX(this.player.x < this.boss.x);

    if (time < this.boss.nextAction) return;

    const hpRatio = this.boss.hp / this.boss.maxHp;
    let action;
    if (hpRatio > 0.66) {
      action = Phaser.Math.RND.pick(['shoot', 'jump']);
    } else if (hpRatio > 0.33) {
      action = Phaser.Math.RND.pick(['shoot', 'shoot', 'jump', 'spread']);
    } else {
      // Rage mode: ataques mais frequentes e perigosos
      action = Phaser.Math.RND.pick(['rage', 'spread', 'jump', 'shoot']);
    }
    this.bossAction(action);

    const delay = hpRatio > 0.33 ? Phaser.Math.Between(1400, 1900) : Phaser.Math.Between(900, 1400);
    this.boss.nextAction = time + delay;
  }

  bossAction(action) {
    const bx = this.boss.x, by = this.boss.y;

    if (action === 'shoot') {
      this.fireProjectile(bx, by, this.player.x, this.player.y, 240);
      Sounds.play('bossShoot');
    }

    else if (action === 'spread') {
      [-0.35, -0.15, 0, 0.15, 0.35].forEach(angle => {
        this.fireProjectile(bx, by, this.player.x, this.player.y, 220, angle);
      });
      Sounds.play('bossShoot');
    }

    else if (action === 'jump') {
      if (this.boss.body.blocked.down) {
        this.boss.setVelocityY(-520);
        this.boss.setVelocityX(this.player.x > this.boss.x ? 220 : -220);
        Sounds.play('bossJump');
      }
    }

    else if (action === 'rage') {
      // Disparo em 360° (8 direções)
      this.cameras.main.shake(200, 0.012);
      Sounds.play('bossRage');
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const proj = this.enemyProjs.create(bx, by, 'errorProj');
        proj.body.setAllowGravity(false);
        proj.setVelocity(Math.cos(a) * 200, Math.sin(a) * 200);
        this.time.delayedCall(3500, () => { if (proj.active) proj.destroy(); });
      }
    }
  }

  fireProjectile(fromX, fromY, toX, toY, speed, angleOffset = 0) {
    const dx = toX - fromX, dy = toY - fromY;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const cos = Math.cos(angleOffset), sin = Math.sin(angleOffset);
    const nx = dx / len, ny = dy / len;
    const vx = (nx * cos - ny * sin) * speed;
    const vy = (nx * sin + ny * cos) * speed;
    const proj = this.enemyProjs.create(fromX, fromY, 'errorProj');
    proj.body.setAllowGravity(false);
    proj.setVelocity(vx, vy);
    this.time.delayedCall(3500, () => { if (proj.active) proj.destroy(); });
  }

  // ---------- AÇÕES ----------

  shoot() {
    const proj = this.patches.create(this.player.x + this.facing * 16, this.player.y, 'patch');
    proj.body.setAllowGravity(false);
    proj.setVelocityX(this.facing * 520);
    this.time.delayedCall(1400, () => { if (proj.active) proj.destroy(); });
  }

  onPatchHitBoss(patch, boss) {
    this.boss.hp--;
    // this.cameras.main.shake(50, 0.003);
    // boss.setTint(0xffffff);
    this.time.delayedCall(70, () => boss.clearTint());
    GameState.score += 20;
    this.updateHUD();
    Sounds.play('bossHit');
    if (this.boss.hp <= 0){

      this.defeatBoss();
    }
  }

  onBossTouch(player, boss) {
    if (this.time.now < this.invulnerableUntil) return;
    this.damagePlayer(2, boss.x);
  }

  onProjHit(player, proj) {
    if (this.time.now < this.invulnerableUntil) return;
    proj.destroy();
    this.damagePlayer(1, proj.x);
  }

  damagePlayer(amount, fromX) {
    if (this._transitioning) return;
    GameState.hp = Math.max(0, GameState.hp - amount);
    this.invulnerableUntil = this.time.now + 1200;
    this.cameras.main.shake(150, 0.01);

    const dir = (this.player.x < fromX) ? -1 : 1;
    this.player.setVelocityX(dir * 260);
    this.player.setVelocityY(-220);

    this.updateHUD();

    if (GameState.hp <= 0) {
      this._transitioning = true;
      Sounds.play('hurt');
      this.cameras.main.fade(600, 50, 4, 8);
      this.time.delayedCall(620, () => this.scene.start('GameOverScene'));
    } else {
      Sounds.play('hurt');
    }
  }

  defeatBoss() {
    if (this._transitioning) return;
    this._transitioning = true;
    GameState.score += 1500;

    Sounds.play('bossDefeat');

    this.boss.body.enable = false;
    this.enemyProjs.clear(true, true);

    // Sequência dramática de explosão
    this.cameras.main.shake(800, 0.02);
    this.tweens.add({
      targets: this.boss,
      alpha: 0,
      scale: 1.6,
      angle: 360,
      duration: 1400,
      ease: 'Cubic.easeIn'
    });

    // Flashes piscantes
    let flashes = 0;
    const flashTimer = this.time.addEvent({
      delay: 100,
      repeat: 12,
      callback: () => {
        const flash = this.add.rectangle(this.scale.width / 2, this.scale.height / 2,
          this.scale.width, this.scale.height,
          flashes++ % 2 === 0 ? 0xffffff : 0xff3366, 0.3).setScrollFactor(0).setDepth(50);
        this.time.delayedCall(80, () => flash.destroy());
      }
    });

    this.time.delayedCall(1800, () => {
      this.cameras.main.fade(600, 255, 255, 255);
    });
    this.time.delayedCall(2500, () => this.scene.start('VictoryScene'));
  }
}
