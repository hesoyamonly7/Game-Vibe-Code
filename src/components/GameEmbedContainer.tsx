import React, { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { Volume2, VolumeX, Pause, Play, ChevronLeft, ChevronRight, RefreshCw, Trophy, Sparkles, BookOpen } from "lucide-react";
import gameConfig from "../game-config.json";
import { audioManager } from "../utils/audio";

interface GameEmbedContainerProps {
  onGameWon?: (rewardCode: string) => void;
}

export const GameEmbedContainer: React.FC<GameEmbedContainerProps> = ({ onGameWon }) => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);

  // Synchronized States with React HUD
  const [playerHP, setPlayerHP] = useState<number>(gameConfig.player.max_health);
  const [bossHP, setBossHP] = useState<number>(gameConfig.boss_level.hp);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  
  // Game Quest Flows
  const [cutsceneIndex, setCutsceneIndex] = useState<number>(0);
  const [showCutscene, setShowCutscene] = useState<boolean>(true);
  const [gameWon, setGameWon] = useState<boolean>(false);
  const [gameOver, setGameOver] = useState<boolean>(false);

  // Dynamic Scale Factor for Responsive sizing
  const [scaleFactor, setScaleFactor] = useState<number>(1);

  // Virtual control inputs
  const virtualControlsRef = useRef({
    left: false,
    right: false,
    jump: false,
    shoot: false,
  });

  // Event bridge to React state to prevent stale closures
  const gameEventsRef = useRef({
    onGameOver: () => {},
    onVictory: () => {},
    onPlayerHealthChanged: (hp: number) => {},
    onBossHealthChanged: (hp: number) => {},
  });

  // Always update current event handlers with the latest React states on every render pass
  useEffect(() => {
    gameEventsRef.current.onGameOver = () => setGameOver(true);
    gameEventsRef.current.onVictory = () => {
      setGameWon(true);
      if (onGameWon) onGameWon(gameConfig.boss_level.reward_code);
    };
    gameEventsRef.current.onPlayerHealthChanged = (hp: number) => setPlayerHP(hp);
    gameEventsRef.current.onBossHealthChanged = (hp: number) => setBossHP(hp);
  }, [onGameWon, setGameOver, setPlayerHP, setBossHP, setGameWon]);

  // Handle responsive scaling
  useEffect(() => {
    const handleResize = () => {
      if (!gameContainerRef.current) return;
      const width = window.innerWidth;
      const height = window.innerHeight;

      // Fit 800x600 in viewport
      const scaleW = width / 830;
      const scaleH = height / 640;
      const minScale = Math.min(1, scaleW, scaleH);
      setScaleFactor(minScale);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sync mute state to audio manager
  useEffect(() => {
    audioManager.setMuted(isMuted);
  }, [isMuted]);

  // Handle virtual buttons down/up
  const setControl = (key: "left" | "right" | "jump" | "shoot", value: boolean) => {
    virtualControlsRef.current[key] = value;
  };

  // Main Phaser game engine setup
  useEffect(() => {
    if (showCutscene || gameOver || gameWon) {
      if (phaserGameRef.current) {
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
      }
      return;
    }

    if (phaserGameRef.current) return;

    // Create a standard Phaser game config
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.WEBGL,
      width: 800,
      height: 600,
      parent: "game-canvas-container",
      backgroundColor: "#162211", // Deep mossy forest green
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      physics: {
        default: "arcade",
        arcade: {
          gravity: { y: 900, x: 0 },
          debug: false,
        },
      },
      scene: {
        preload: function (this: Phaser.Scene) {
          // Generate Yudistira's 2D Pixel Art Cozy Forest Scribe spritesheet programmatically
          const canvasY = document.createElement("canvas");
          canvasY.width = 32 * 15; // 15 frames total
          canvasY.height = 42;
          const ctxY = canvasY.getContext("2d")!;

          for (let i = 0; i < 15; i++) {
            const x = i * 32;
            const bob = (i >= 0 && i <= 3) ? (i % 2) : 0; // Gentle bobbing for idle
            
            // Draw flowing dark brown/golden sage hair
            ctxY.fillStyle = "#5c3f15";
            ctxY.beginPath();
            ctxY.arc(x + 16, 12 + bob, 7, 0, Math.PI * 2);
            ctxY.fill();
            
            // Mystical Crown/Blangkon with leaf markings (Gold with emerald green glowing gemstone)
            ctxY.fillStyle = "#df9f1b";
            ctxY.fillRect(x + 8, 8 + bob, 16, 3);
            ctxY.fillStyle = "#4ade80"; // Bright emerald gem
            ctxY.fillRect(x + 15, 5 + bob, 3, 3);

            // Sage forehead runic focus band
            ctxY.fillStyle = "#eab308";
            ctxY.fillRect(x + 11, 12 + bob, 10, 2);
            
            // Cozy Forest / Travel Robes (Lush Sage Green and Autumn Orange decorations)
            ctxY.fillStyle = "#2e4a20";
            ctxY.fillRect(x + 9, 18 + bob, 14, 12);
            
            // Sacred Kalimasada heart symbol (bright green/gold circle on chest)
            ctxY.fillStyle = "#fbbf24";
            ctxY.beginPath();
            ctxY.arc(x + 16, 23 + bob, 3, 0, Math.PI * 2);
            ctxY.fill();
            
            // Wooden travel waist scroll belt
            ctxY.fillStyle = "#854d0e";
            ctxY.fillRect(x + 8, 29 + bob, 16, 3);
            
            // Hand-woven Batik sarong (warm terracotta brown and gold details)
            ctxY.fillStyle = "#9a3412";
            ctxY.fillRect(x + 8, 32 + bob, 16, 10);
            
            // Legs and footprints
            if (i >= 4 && i <= 9) {
              // Running state: alternating wooden sandals
              const walkCycle = (i % 2 === 0);
              ctxY.fillStyle = "#b45309";
              ctxY.fillRect(x + (walkCycle ? 9 : 17), 36, 6, 6);
              ctxY.fillStyle = "#78350f";
              ctxY.fillRect(x + (walkCycle ? 17 : 9), 36, 6, 6);
            } else if (i >= 10 && i <= 14) {
              // Cast Attack: outstretched hand summoning glowing Kalimasada natural gold-green rune
              ctxY.fillStyle = "#df9f1b";
              ctxY.fillRect(x + 20, 19 + bob, 8, 3);
              
              // Pulsating white/emerald sacred nature rune
              ctxY.fillStyle = "#ffffff";
              ctxY.beginPath();
              ctxY.arc(x + 29, 20 + bob, 3 + (i - 10), 0, Math.PI * 2);
              ctxY.fill();
              ctxY.strokeStyle = "#4ade80";
              ctxY.lineWidth = 1.5;
              ctxY.stroke();
            } else {
              // Idle state: aligned comfortable sandals
              ctxY.fillStyle = "#78350f";
              ctxY.fillRect(x + 10, 36 + bob, 5, 6);
              ctxY.fillRect(x + 17, 36 + bob, 5, 6);
            }
          }
          this.textures.addSpriteSheet("yudistira_sheet", canvasY as any, {
            frameWidth: 32,
            frameHeight: 42
          });

          // Generate Moss-overgrown Sengkuni Warden 64x64 spritesheet
          const canvasB = document.createElement("canvas");
          canvasB.width = 64 * 6; // 6 frames total
          canvasB.height = 64;
          const ctxB = canvasB.getContext("2d")!;

          for (let i = 0; i < 6; i++) {
            const x = i * 64;
            const isAttacking = i >= 3;
            // Introduce organic jitter during attack phase
            const jitterX = isAttacking ? Math.floor(Math.sin(i * 10) * 4) : 0;
            const jitterY = isAttacking ? Math.floor(Math.cos(i * 10) * 4) : 0;

            // Ancient carved bark wood head-shield (dark brown structure)
            ctxB.fillStyle = "#3e2723";
            ctxB.beginPath();
            ctxB.arc(x + 32 + jitterX, 32 + jitterY, 20, 0, Math.PI * 2);
            ctxB.fill();

            // Overgrown moss layer (lush green overlays)
            ctxB.fillStyle = "#22c55e";
            ctxB.fillRect(x + 18 + jitterX, 16 + jitterY, 28, 6);
            ctxB.fillRect(x + 14 + jitterX, 26 + jitterY, 6, 12);
            ctxB.fillRect(x + 44 + jitterX, 26 + jitterY, 6, 12);

            // Sacred golden protective crown patterns (Javanese Wayang style)
            ctxB.fillStyle = "#d97706";
            ctxB.beginPath();
            ctxB.moveTo(x + 32 + jitterX, 3 + jitterY);
            ctxB.lineTo(x + 14 + jitterX, 17 + jitterY);
            ctxB.lineTo(x + 50 + jitterX, 17 + jitterY);
            ctxB.closePath();
            ctxB.fill();

            // Ancient shining golden-green ruby focus eyes
            ctxB.fillStyle = isAttacking ? "#ffffff" : "#fbbf24";
            ctxB.fillRect(x + 22 + jitterX, 28 + jitterY, 7, 5);
            ctxB.fillRect(x + 35 + jitterX, 28 + jitterY, 7, 5);
            
            // Radiant nature sparkles when charging attacks
            if (isAttacking) {
              ctxB.fillStyle = "#4ade80";
              ctxB.beginPath();
              ctxB.arc(x + 32, 32, 26, 0, Math.PI * 2);
              ctxB.stroke();
            }
          }
          this.textures.addSpriteSheet("sengkuni_boss", canvasB as any, {
            frameWidth: 64,
            frameHeight: 64
          });

          // Generate small wood_bug minion (24x24 frames, 4 frames total)
          const canvasM = document.createElement("canvas");
          canvasM.width = 24 * 4;
          canvasM.height = 24;
          const ctxM = canvasM.getContext("2d")!;
          for (let i = 0; i < 4; i++) {
            const x = i * 24;
            const wave = Math.sin(i * Math.PI / 2) * 2;
            
            // Outer mystical spore aura (Pink/magenta glow)
            ctxM.fillStyle = "rgba(236, 72, 153, 0.4)";
            ctxM.beginPath();
            ctxM.arc(x + 12, 12 + wave, 10, 0, Math.PI * 2);
            ctxM.fill();

            // Core fiery seed (glowing violet body)
            ctxM.fillStyle = "#a855f7";
            ctxM.beginPath();
            ctxM.arc(x + 12, 12 + wave, 6, 0, Math.PI * 2);
            ctxM.fill();

            // Little warning amber crown spikes
            ctxM.fillStyle = "#fbbf24";
            ctxM.fillRect(x + 10, 2 + wave, 4, 3);
            ctxM.fillRect(x + 4, 12 + wave, 2, 2);
            ctxM.fillRect(x + 18, 12 + wave, 2, 2);
            
            // Glowing radioactive cyan eyes
            ctxM.fillStyle = "#22d3ee";
            ctxM.fillRect(x + 8, 10 + wave, 3, 3);
            ctxM.fillRect(x + 13, 10 + wave, 3, 3);
          }
          this.textures.addSpriteSheet("wood_bug", canvasM as any, {
            frameWidth: 24,
            frameHeight: 24
          });
        },
        create: function (this: any) {
          const self = this;
          
          // Reset game metrics with events bridge callback
          gameEventsRef.current.onPlayerHealthChanged(gameConfig.player.max_health);
          gameEventsRef.current.onBossHealthChanged(gameConfig.boss_level.hp);

          // Wood-forest procedural background elements
          this.forestGraphics = this.add.graphics();
          this.fireflies = [];

          // Initialize firefly particle effects (cozy forest vibes)
          for (let i = 0; i < 25; i++) {
            this.fireflies.push({
              x: Phaser.Math.Between(0, 800),
              y: Phaser.Math.Between(0, 600),
              speed: Phaser.Math.FloatBetween(0.4, 1.2),
              size: Phaser.Math.FloatBetween(1.5, 3.5),
              angle: Phaser.Math.FloatBetween(0, Math.PI * 2)
            });
          }

          // Nature Platforms
          this.platforms = this.physics.add.staticGroup();

          // Draw ground modeled as mossy soil with forest grass
          const groundGraphics = this.make.graphics({ x: 0, y: 0, add: false });
          // Foundation soil (Deep brown)
          groundGraphics.fillStyle(0x3e2723, 1);
          groundGraphics.fillRect(0, 5, 800, 35);
          // Moss grassland top layer (Fresh green with detailed gold pattern)
          groundGraphics.fillStyle(0x2e7d32, 1);
          groundGraphics.fillRect(0, 0, 800, 10);
          groundGraphics.fillStyle(0xfbc02d, 1);
          // Draw decorative ancient carvings on ground side
          for (let j = 0; j < 800; j += 40) {
            groundGraphics.fillRect(j, 10, 4, 3);
          }
          groundGraphics.generateTexture("ground", 800, 40);
          
          const ground = this.platforms.create(400, 580, "ground");
          ground.refreshBody();

          // Mossy ancient wood logs/vines platforms
          const platformGraphics = this.make.graphics({ x: 0, y: 0, add: false });
          platformGraphics.fillStyle(0x5d4037, 1); // Rugged wood brown
          platformGraphics.fillRect(0, 4, 200, 16);
          platformGraphics.fillStyle(0x388e3c, 1); // Mossy green top
          platformGraphics.fillRect(0, 0, 200, 4);
          platformGraphics.fillStyle(0xfbc02d, 1); // Golden vines edge
          platformGraphics.fillRect(0, 18, 200, 2);
          platformGraphics.generateTexture("platform-gold-vine", 200, 20);

          const platBlueGraphics = this.make.graphics({ x: 0, y: 0, add: false });
          platBlueGraphics.fillStyle(0x4e342e, 1); // Ancient mahogany wood
          platBlueGraphics.fillRect(0, 4, 240, 16);
          platBlueGraphics.fillStyle(0x1b5e20, 1); // Deep clover moss top
          platBlueGraphics.fillRect(0, 0, 240, 4);
          platBlueGraphics.fillStyle(0xeab308, 1); // Gold accents
          platBlueGraphics.fillRect(40, 10, 160, 2);
          platBlueGraphics.generateTexture("platform-elder-wood", 240, 20);

          // Configure cozy floating levels
          this.platforms.create(180, 430, "platform-gold-vine");
          this.platforms.create(600, 410, "platform-gold-vine");
          this.platforms.create(400, 290, "platform-elder-wood");
          this.platforms.create(150, 190, "platform-gold-vine");
          
          // Create animations
          this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNumbers('yudistira_sheet', { start: 0, end: 3 }),
            frameRate: 5,
            repeat: -1
          });

          this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNumbers('yudistira_sheet', { start: 4, end: 9 }),
            frameRate: 10,
            repeat: -1
          });

          this.anims.create({
            key: 'attack',
            frames: this.anims.generateFrameNumbers('yudistira_sheet', { start: 10, end: 14 }),
            frameRate: 14,
            repeat: 0
          });

          this.anims.create({
            key: 'boss_idle',
            frames: this.anims.generateFrameNumbers('sengkuni_boss', { start: 0, end: 2 }),
            frameRate: 4,
            repeat: -1
          });

          this.anims.create({
            key: 'boss_attack',
            frames: this.anims.generateFrameNumbers('sengkuni_boss', { start: 3, end: 5 }),
            frameRate: 7,
            repeat: -1
          });

          this.anims.create({
            key: 'bug_crawl',
            frames: this.anims.generateFrameNumbers('wood_bug', { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
          });

          // Player Yudistira setup
          this.player = this.physics.add.sprite(100, 450, "yudistira_sheet");
          this.player.setScale(1.25);
          this.player.setCollideWorldBounds(true);
          this.player.setBounce(0.04);

          // Align collision body precisely with feet
          this.player.setSize(22, 38);
          this.player.setOffset(5, 4);
          this.player.play('idle');

          // Health / Properties
          this.playerHP = gameConfig.player.max_health;
          this.isInvincible = false;

          // Object groups
          this.playerBullets = this.physics.add.group();
          this.bossProjectiles = this.physics.add.group();
          this.minions = this.physics.add.group();

          // Boss Sengkuni Warden setup
          this.boss = this.physics.add.sprite(680, 250, "sengkuni_boss");
          this.boss.setScale(1.4); // Giant presence
          this.boss.setCollideWorldBounds(true);
          this.boss.body.setAllowGravity(false);
          this.boss.setSize(48, 52);
          this.boss.setOffset(8, 6);
          this.boss.play('boss_idle');
          this.bossHP = gameConfig.boss_level.hp;
          this.bossDirection = 1;

          // Floating animation counter
          this.bossFloatTimer = 0;

          // Physics Collisions
          this.physics.add.collider(this.player, this.platforms);
          this.physics.add.collider(this.boss, this.platforms);
          this.physics.add.collider(this.minions, this.platforms);

          // Spawn helper for small forest minions (wood bugs)
          this.spawnMinion = (x: number, y: number, minX: number, maxX: number) => {
            const minion = this.minions.create(x, y, "wood_bug");
            minion.setScale(1.25);
            minion.setCollideWorldBounds(true);
            minion.setBounce(0.04);
            minion.setSize(18, 18);
            minion.setOffset(3, 3);
            
            // Custom motion coordinates/directions
            minion.initialX = x;
            minion.initialY = y;
            minion.minX = minX;
            minion.maxX = maxX;
            minion.direction = Math.random() > 0.5 ? 1 : -1;
            
            minion.play('bug_crawl');
          };

          // Distribute wood bug minions on platforms & floor
          this.spawnMinion(180, 400, 100, 260); // Platform 1
          this.spawnMinion(600, 380, 520, 680); // Platform 2
          this.spawnMinion(400, 260, 300, 500); // Platform 3
          this.spawnMinion(320, 540, 50, 450);  // Left Floor Patrol
          this.spawnMinion(520, 540, 450, 750); // Right Floor Patrol

          // Player sacred rune hit small forest minion
          this.physics.add.overlap(this.playerBullets, this.minions, (bullet: any, minion: any) => {
            bullet.destroy();
            audioManager.playEnemyHit();

            // Fire sparks explosion effects
            const flash = this.add.graphics();
            flash.fillStyle(0xec4899, 0.9);
            flash.fillCircle(minion.x, minion.y, 14);
            this.time.delayedCall(100, () => flash.destroy());

            // Safely capture parameters for cooldown respawn
            const initialX = minion.initialX;
            const initialY = minion.initialY;
            const minX = minion.minX;
            const maxX = minion.maxX;

            minion.destroy();

            // Re-spawn small minion after 4 seconds of cooldown
            this.time.delayedCall(4000, () => {
              if (gameOver || gameWon || !this.sys.isActive()) return;
              this.spawnMinion(initialX, initialY, minX, maxX);
            });
          }, undefined, this);

          // Small minion touch player -> Damage
          this.physics.add.overlap(this.player, this.minions, () => {
            if (this.isInvincible) return;
            this.takeDamage();
          }, undefined, this);

          // Player sacred rune hit Boss Sengkuni
          this.physics.add.overlap(this.playerBullets, this.boss, (b: any, bullet: any) => {
            bullet.destroy();
            this.bossHP -= 15;
            gameEventsRef.current.onBossHealthChanged(Math.max(0, this.bossHP));
            
            audioManager.playEnemyHit();

            // Flash Boss
            this.boss.setTint(0xffd54f); // Golden amber highlight
            this.time.delayedCall(120, () => {
              this.boss.clearTint();
            });

            // Sparkling golden autumn leaf explosion
            const flash = this.add.graphics();
            flash.fillStyle(0xeab308, 0.9);
            flash.fillTriangle(
              b.x + Phaser.Math.Between(-15, 15), b.y + Phaser.Math.Between(-15, 15),
              b.x + Phaser.Math.Between(-15, 15), b.y + Phaser.Math.Between(-15, 15),
              b.x + Phaser.Math.Between(-15, 15), b.y + Phaser.Math.Between(-15, 15)
            );
            this.time.delayedCall(100, () => flash.destroy());

            if (this.bossHP <= 0) {
              this.triggerVictory();
            }
          }, undefined, this);

          // Boss projectile hit player
          this.physics.add.overlap(this.bossProjectiles, this.player, (p: any, proj: any) => {
            if (this.isInvincible) return;
            proj.destroy();
            this.takeDamage();
          }, undefined, this);

          // Physical touch damage
          this.physics.add.overlap(this.player, this.boss, () => {
            if (this.isInvincible) return;
            this.takeDamage();
          }, undefined, this);

          // Controls & Key bindings
          this.cursors = this.input.keyboard.createCursorKeys();
          this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            space: Phaser.Input.Keyboard.KeyCodes.SPACE
          });
          
          this.keyF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
          this.keyX = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.X);

          // Prevent spacebar scrolling
          this.input.keyboard.addCapture([
            Phaser.Input.Keyboard.KeyCodes.SPACE,
            Phaser.Input.Keyboard.KeyCodes.UP,
            Phaser.Input.Keyboard.KeyCodes.DOWN,
            Phaser.Input.Keyboard.KeyCodes.LEFT,
            Phaser.Input.Keyboard.KeyCodes.RIGHT
          ]);

          this.lastFireTime = 0;
          this.lastBossAttackTime = 0;

          // Action closures
          this.triggerFire = () => {
            const now = this.time.now;
            if (now - this.lastFireTime < 300) return;
            this.lastFireTime = now;

            audioManager.playShoot();

            // Create sacred green/gold spiral rune bullet
            const bulletG = this.make.graphics({ x: 0, y: 0, add: false });
            bulletG.fillStyle(0x10b981, 1);
            bulletG.fillCircle(8, 8, 8);
            bulletG.lineStyle(2.5, 0xfbbf24, 1);
            bulletG.strokeCircle(8, 8, 8);
            // Draw runic crosshair in bullet
            bulletG.fillStyle(0xffffff, 1);
            bulletG.fillRect(6, 6, 4, 4);
            bulletG.generateTexture("energy-blast", 16, 16);

            const isFacingLeft = this.player.flipX;
            const spawnX = isFacingLeft ? this.player.x - 20 : this.player.x + 20;
            const bulletVelocity = isFacingLeft ? -480 : 480;

            const bullet = this.playerBullets.create(spawnX, this.player.y, "energy-blast");
            bullet.body.setAllowGravity(false);
            bullet.setVelocityX(bulletVelocity);

            this.time.delayedCall(1600, () => {
              if (bullet.active) bullet.destroy();
            });
          };

          this.triggerJump = () => {
            if (this.player.body.touching.down) {
              this.player.setVelocityY(-520);
              audioManager.playJump();
            }
          };

          this.takeDamage = () => {
            this.playerHP--;
            gameEventsRef.current.onPlayerHealthChanged(Math.max(0, this.playerHP));
            
            audioManager.playPlayerHit();

            if (this.playerHP <= 0) {
              this.triggerGameOver();
            } else {
              this.isInvincible = true;
              this.player.setAlpha(0.4);
              this.time.delayedCall(1500, () => {
                this.isInvincible = false;
                this.player.setAlpha(1);
              });
            }
          };

          this.triggerVictory = () => {
            audioManager.playVictory();
            this.boss.destroy();
            
            // Magical leaves & glowing rune burst
            const particles = this.add.graphics();
            for (let i = 0; i < 50; i++) {
              const rx = Phaser.Math.Between(520, 780);
              const ry = Phaser.Math.Between(100, 380);
              const h = Phaser.Math.Between(6, 16);
              particles.fillStyle(Phaser.Math.RND.pick([0x22c55e, 0xeab308, 0x10b981]), 0.85);
              particles.fillRect(rx, ry, h, h);
            }
            this.time.delayedCall(1200, () => particles.destroy());

            gameEventsRef.current.onVictory();
          };

          this.triggerGameOver = () => {
            audioManager.playDefeat();
            gameEventsRef.current.onGameOver();
          };
          
          this.instructText = this.add.text(400, 40, 'Kalahkan Sengkuni Warden! Hindari duri kayu mistik!', {
            fontSize: '15px',
            fontFamily: 'Outfit',
            color: '#fef3c7',
            stroke: '#7c2d12',
            strokeThickness: 3
          }).setOrigin(0.5);
        },

        update: function (this: any, time: number, delta: number) {
          if (gameOver || gameWon) return;

          // Render Cozy Forest woodland scenery procedurally
          this.forestGraphics.clear();
          
          // Draw giant silhouette ancient trees background
          this.forestGraphics.fillStyle(0x0e170a, 0.4); // Distant trees
          this.forestGraphics.fillRect(60, 0, 70, 600);
          this.forestGraphics.fillRect(280, 0, 95, 600);
          this.forestGraphics.fillRect(580, 0, 80, 600);
          
          // Draw hanging vines
          this.forestGraphics.lineStyle(3, 0x1b4311, 0.6);
          this.forestGraphics.lineBetween(120, 0, 120, 180);
          this.forestGraphics.lineBetween(620, 0, 620, 240);
          
          // Animate and render sweet glowing golden fireflies
          this.forestGraphics.fillStyle(0xfde047, 0.7);
          this.fireflies.forEach((ff: any) => {
            // Organic wave motion
            ff.angle += Phaser.Math.FloatBetween(-0.04, 0.04);
            ff.x += Math.cos(ff.angle) * ff.speed;
            ff.y += Math.sin(ff.angle) * ff.speed + 0.3; // Gentle downward drift
            
            // Loop coordinate space inside width bounds
            if (ff.x < 0) ff.x = 800;
            if (ff.x > 800) ff.x = 0;
            if (ff.y > 600) ff.y = 0;
            if (ff.y < 0) ff.y = 600;

            const glowSize = ff.size + Math.sin(time * 0.005 + ff.x) * 1.5;
            this.forestGraphics.fillCircle(ff.x, ff.y, Math.max(1, glowSize));
          });

          // 1. Player logic
          const speed = 250;
          let isMovingLeft = this.cursors.left.isDown || this.wasd.left.isDown || virtualControlsRef.current.left;
          let isMovingRight = this.cursors.right.isDown || this.wasd.right.isDown || virtualControlsRef.current.right;
          let isJumpPressed = this.cursors.up.isDown || this.wasd.up.isDown || this.wasd.space.isDown || virtualControlsRef.current.jump;
          let isShootPressed = this.keyF.isDown || this.keyX.isDown || virtualControlsRef.current.shoot;

          if (isMovingLeft) {
            this.player.setVelocityX(-speed);
            this.player.setFlipX(true);
            if (!isShootPressed) this.player.play('run', true);
          } else if (isMovingRight) {
            this.player.setVelocityX(speed);
            this.player.setFlipX(false);
            if (!isShootPressed) this.player.play('run', true);
          } else {
            this.player.setVelocityX(0);
            if (!isShootPressed) this.player.play('idle', true);
          }

          if (isJumpPressed) {
            this.triggerJump();
          }

          if (isShootPressed) {
            this.player.play('attack', true);
            this.triggerFire();
          }

          // 1.5 Update small minions patrol movement
          if (this.minions) {
            this.minions.getChildren().forEach((minion: any) => {
              if (minion.x <= minion.minX) {
                minion.direction = 1;
                minion.setFlipX(false);
              } else if (minion.x >= minion.maxX) {
                minion.direction = -1;
                minion.setFlipX(true);
              }
              minion.setVelocityX(minion.direction * 110);
            });
          }

          // 2. Sengkuni Warden peaceful hovering floating mechanics
          this.bossFloatTimer += delta * 0.0016;
          this.boss.y = 250 + Math.sin(this.bossFloatTimer) * 70;

          // 3. Boss toxic wood spine attacks
          if (time - this.lastBossAttackTime > 1900) {
            this.lastBossAttackTime = time;

            this.boss.play('boss_attack', true);
            this.time.delayedCall(800, () => {
              if (this.boss && this.boss.active) {
                this.boss.play('boss_idle', true);
              }
            });

            // Make a moss thorn orb projectile
            const orbG = this.make.graphics({ x: 0, y: 0, add: false });
            orbG.fillStyle(0x4ade80, 1); // Emerald green core
            orbG.fillCircle(8, 8, 7);
            orbG.lineStyle(2, 0xd97706, 1); // Autumn gold spiky outline
            orbG.strokeRect(4, 4, 8, 8);
            orbG.generateTexture("woods-orb", 16, 16);

            const proj = this.bossProjectiles.create(this.boss.x - 30, this.boss.y, "woods-orb");
            proj.body.setAllowGravity(false);
            
            const angle = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y);
            this.physics.velocityFromRotation(angle, 320, proj.body.velocity);

            this.time.delayedCall(3000, () => {
              if (proj.active) proj.destroy();
            });
          }
        },
      },
    };

    const game = new Phaser.Game(config);
    phaserGameRef.current = game;

    return () => {
      if (game) {
        game.destroy(true);
        phaserGameRef.current = null;
      }
    };
  }, [showCutscene, gameOver, gameWon]);

  // Sync Pause State to Phaser Engine
  useEffect(() => {
    if (phaserGameRef.current) {
      if (isPaused) {
        phaserGameRef.current.scene.pause("default");
        phaserGameRef.current.loop.sleep();
      } else {
        phaserGameRef.current.scene.resume("default");
        phaserGameRef.current.loop.wake();
      }
    }
  }, [isPaused]);

  // Restart Quest Action
  const restartQuest = () => {
    setPlayerHP(gameConfig.player.max_health);
    setBossHP(gameConfig.boss_level.hp);
    setGameOver(false);
    setGameWon(false);
    setIsPaused(false);
    setShowCutscene(false);
  };

  const handleCutsceneNext = () => {
    if (cutsceneIndex < gameConfig.cutscene_intro.length - 1) {
      setCutsceneIndex(prev => prev + 1);
    } else {
      setShowCutscene(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#1c120c] text-[#fbf1dc] p-4 select-none relative overflow-hidden">
      
      {/* Ancient Forest Decorative Background Vines overlay */}
      <div className="absolute top-0 left-0 right-0 h-4 bg-gradient-to-b from-[#2e4a20] to-transparent opacity-60 z-0 pointer-events-none" />
      <div className="absolute top-4 left-4 text-[10px] tracking-widest font-mono text-[#8c7456] opacity-35 z-0 select-none hidden xl:block">
        AMARTA ANCIENT SCRIBE ARCHIVES — LILUSH 2026
      </div>

      {/* Outer Cozy Wooden Framed Wrapper - styled after Lilush 2026 UI Concept Exploration */}
      <div 
        ref={gameContainerRef}
        className="relative overflow-hidden bg-[#241a13] rounded-2xl border-[10px] border-[#5d4037] shadow-[0_15px_40px_rgba(20,10,5,0.8)] transition-all duration-300"
        style={{
          width: "800px",
          height: "600px",
          transform: `scale(${scaleFactor})`,
          transformOrigin: "center center",
          margin: "auto 0",
        }}
        id="yudistira-game-wrapper"
      >
        {/* Game WebGL Component */}
        <div id="game-canvas-container" className="w-full h-full" />

        {/* 1. HUD OVERLAY: TOP LEFT — COZY HEALTH GAUGE FROM THE REFERENCE IMAGE */}
        {!showCutscene && !gameOver && !gameWon && (
          <div className="absolute top-4 left-4 z-20 flex items-center gap-3 p-3.5 rounded-2xl bg-[#4e3629]/95 border-2 border-[#b58c54] shadow-[0_6px_12px_rgba(0,0,0,0.5)]">
            {/* Heart symbol frame matching the layout */}
            <div className="w-10 h-10 rounded-xl bg-[#2e1c12] border-2 border-[#856142] flex items-center justify-center relative">
              <div className="w-6 h-6 bg-[#dc2626] rounded-full flex items-center justify-center relative animate-pulse shadow-[0_0_8px_#ef4444]">
                <span className="text-[10px] font-sans font-bold text-[#fbf1dc]">{playerHP}</span>
              </div>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <span className="text-xs uppercase font-serif tracking-widest text-[#f0dfc8] font-bold">
                {gameConfig.player.name}
              </span>
              
              {/* Cozy progress dots */}
              <div className="flex items-center gap-1.5 bg-[#25150e] p-1.5 rounded-lg border border-[#785b40]">
                {[...Array(gameConfig.player.max_health)].map((_, i) => (
                  <div
                    key={i}
                    className={`w-4 h-3.5 rounded transition-all duration-300 ${
                      i < playerHP 
                        ? "bg-[#22c55e] border border-[#a3e635] shadow-[0_0_6px_#22c55e]" 
                        : "bg-[#451a03] border border-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. HUD OVERLAY: TOP RIGHT — MUTE, PAUSE, & BOSS LIFE BAR */}
        {!showCutscene && !gameOver && !gameWon && (
          <div className="absolute top-4 right-4 z-20 flex gap-2 items-center">
            {/* Cozy wooden boss health HUD */}
            <div className="hidden sm:flex flex-col gap-1 px-4 py-2 rounded-2xl bg-[#4e3629]/95 border-2 border-[#b58c54] shadow-[0_6px_12px_rgba(0,0,0,0.5)] mr-2">
              <span className="text-[10px] font-serif text-[#fbc02d] font-bold uppercase tracking-widest">
                {gameConfig.boss_level.name}
              </span>
              <div className="w-28 bg-[#25150e] border border-[#856142] rounded-full h-3.5 overflow-hidden p-0.5">
                <div 
                  className="bg-gradient-to-r from-red-700 to-[#eab308] h-full rounded-full transition-all duration-300"
                  style={{ width: `${(bossHP / gameConfig.boss_level.hp) * 100}%` }}
                />
              </div>
            </div>

            {/* Mute Button */}
            <button
              id="btn-mute"
              onClick={() => setIsMuted(!isMuted)}
              className="p-2.5 rounded-xl bg-[#4e3629] hover:bg-[#634839] border-2 border-[#b58c54] text-[#fbf1dc] transition-all cursor-pointer active:scale-95"
              title={isMuted ? "Unmute" : "Mute Sound"}
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-[#f87171]" /> : <Volume2 className="w-5 h-5 text-[#fbc02d]" />}
            </button>

            {/* Pause Button */}
            <button
              id="btn-pause"
              onClick={() => setIsPaused(!isPaused)}
              className="p-2.5 rounded-xl bg-[#4e3629] hover:bg-[#634839] border-2 border-[#b58c54] text-[#fbf1dc] transition-all cursor-pointer active:scale-95"
              title={isPaused ? "Buka Game" : "Jeda Game"}
            >
              {isPaused ? <Play className="w-5 h-5 text-[#4ade80]" /> : <Pause className="w-5 h-5 text-[#fbc02d]" />}
            </button>
          </div>
        )}

        {/* 3. HUD OVERLAY: BOTTOM — COZY ROUNDED WOODEN BUTTONS */}
        {!showCutscene && !gameOver && !gameWon && !isPaused && (
          <div className="absolute bottom-5 left-0 right-0 z-20 px-6 flex justify-between items-end select-none pointer-events-none md:opacity-0 md:hover:opacity-100 transition-opacity duration-300">
            {/* Left/Right controls (Pointer-events-auto reactivates touch) */}
            <div className="flex gap-4 pointer-events-auto">
              <button
                id="virtual-left"
                onTouchStart={() => setControl("left", true)}
                onTouchEnd={() => setControl("left", false)}
                onMouseDown={() => setControl("left", true)}
                onMouseUp={() => setControl("left", false)}
                onMouseLeave={() => setControl("left", false)}
                className="w-14 h-14 rounded-full flex items-center justify-center bg-[#4e3629] border-2 border-[#b58c54] text-[#fbf1dc] active:scale-90 active:bg-[#634839] shadow-[0_5px_10px_rgba(0,0,0,0.6)] cursor-pointer"
              >
                <ChevronLeft className="w-8 h-8 text-[#fbc02d]" />
              </button>
              <button
                id="virtual-right"
                onTouchStart={() => setControl("right", true)}
                onTouchEnd={() => setControl("right", false)}
                onMouseDown={() => setControl("right", true)}
                onMouseUp={() => setControl("right", false)}
                onMouseLeave={() => setControl("right", false)}
                className="w-14 h-14 rounded-full flex items-center justify-center bg-[#4e3629] border-2 border-[#b58c54] text-[#fbf1dc] active:scale-90 active:bg-[#634839] shadow-[0_5px_10px_rgba(0,0,0,0.6)] cursor-pointer"
              >
                <ChevronRight className="w-8 h-8 text-[#fbc02d]" />
              </button>
            </div>

            {/* Jump and Shoot Button actions */}
            <div className="flex gap-4 pointer-events-auto">
              <button
                id="virtual-jump"
                onTouchStart={() => setControl("jump", true)}
                onTouchEnd={() => setControl("jump", false)}
                onMouseDown={() => setControl("jump", true)}
                onMouseUp={() => setControl("jump", false)}
                onMouseLeave={() => setControl("jump", false)}
                className="w-16 h-14 rounded-2xl flex items-center justify-center bg-[#4e3629] border-2 border-[#b58c54] text-[#fbf1dc] active:scale-90 active:bg-[#634839] shadow-[0_5px_10px_rgba(0,0,0,0.6)] cursor-pointer"
              >
                <span className="text-xs font-serif font-bold text-[#fde047]">LOMPAT</span>
              </button>
              <button
                id="virtual-shoot"
                onTouchStart={() => setControl("shoot", true)}
                onTouchEnd={() => setControl("shoot", false)}
                onMouseDown={() => setControl("shoot", true)}
                onMouseUp={() => setControl("shoot", false)}
                onMouseLeave={() => setControl("shoot", false)}
                className="w-14 h-14 rounded-full flex items-center justify-center bg-[#4e3629] border-2 border-[#b58c54] text-[#fbf1dc] active:scale-90 active:bg-[#634839] shadow-[0_5px_10px_rgba(0,0,0,0.6)] cursor-pointer"
              >
                <Sparkles className="w-6 h-6 text-[#4ade80]" />
              </button>
            </div>
          </div>
        )}

        {/* 4. OVERLAY DIALOGS: GRAND PAPYRUS JOURNAL SCHEME FOR INTRO CUTSCENE SCREEN */}
        {showCutscene && (
          <div 
            id="cutscene-dialog-screen"
            className="absolute inset-0 z-30 flex flex-col justify-end p-8 bg-center"
            style={{
              backgroundImage: "linear-gradient(to top, rgba(28,18,12,0.98) 40%, rgba(55,36,24,0.85) 100%)",
            }}
          >
            {/* Elegant Ancient Title Frame from reference layout */}
            <div className="absolute top-12 left-0 right-0 text-center">
              <div className="inline-block px-10 py-3.5 bg-[#2b5115] border-2 border-[#d9a05b] rounded-xl shadow-[0_10px_20px_rgba(0,0,0,0.4)]">
                <h1 className="text-xl font-serif font-black tracking-[0.25em] text-[#fbf1dc] uppercase">
                  {gameConfig.metadata.name}
                </h1>
                <p className="text-[10px] font-sans tracking-widest text-[#fde047] uppercase font-bold mt-1">
                  STAGE MYTHOLOGY: {gameConfig.metadata.theme}
                </p>
              </div>
            </div>

            {/* Grand Parchment Journal dialog box styled after Lilush concept */}
            <div className="w-full max-w-2xl mx-auto rounded-3xl border-4 border-[#b58c54] bg-[#fbf1dc] p-7 shadow-[0_20px_40px_rgba(0,0,0,0.8)] relative text-amber-950">
              
              {/* Green active journal header banner */}
              <div className="flex justify-between items-center mb-4 border-b-2 border-dashed border-[#b58c54]/65 pb-3">
                <div className="flex items-center gap-1.5 text-xs font-serif tracking-wider font-bold text-[#2e4a20] uppercase">
                  <BookOpen className="w-4 h-4 text-[#2e4a20]" />
                  <span>Naskah Sejarah Kuno Terbuka</span>
                </div>
                <span className="text-[10px] font-mono text-amber-800 font-bold bg-[#efe0c8] px-2.5 py-1 rounded">
                  Halaman {cutsceneIndex + 1} / {gameConfig.cutscene_intro.length}
                </span>
              </div>

              {/* Speaker Label with antique styling */}
              <p className="text-lg font-serif font-bold text-[#854d0e] mb-2 tracking-wide uppercase">
                {gameConfig.cutscene_intro[cutsceneIndex].speaker}
              </p>

              {/* Speech narrative */}
              <p className="text-[#3f200c] leading-relaxed text-base italic font-serif min-h-[55px] font-medium">
                "{gameConfig.cutscene_intro[cutsceneIndex].dialog}"
              </p>

              <div className="mt-6 flex justify-end">
                <button
                  id="btn-dialog-next"
                  onClick={handleCutsceneNext}
                  className="px-6 py-3 bg-[#2e4a20] hover:bg-[#3d632a] text-[#fbf1dc] font-serif font-bold text-xs uppercase tracking-wider rounded-xl border-2 border-[#b58c54] shadow-[0_6px_12px_rgba(46,74,32,0.3)] transition-all hover:scale-105 cursor-pointer"
                >
                  {cutsceneIndex === gameConfig.cutscene_intro.length - 1 ? "Mulai Petualangan" : "Buka Catatan Lanjut »"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. OVERLAY DIALOGS: ESCROLL FANTASY DEFEAT SCREEN */}
        {gameOver && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-8 bg-black/85 backdrop-blur-sm">
            <div className="text-center max-w-md p-8 rounded-3xl border-4 border-[#9a3412] bg-[#fdf2e9] text-amber-950 shadow-[0_20px_45px_rgba(0,0,0,0.9)]">
              <div className="w-16 h-16 rounded-full bg-[#fae8ff] border-2 border-[#9a3412] flex items-center justify-center mx-auto mb-4 animate-bounce">
                <RefreshCw className="w-8 h-8 text-[#9a3412]" />
              </div>
              <h2 className="text-2xl font-serif font-black tracking-wider text-[#9a3412] uppercase mb-3">
                Kisah Terhenti
              </h2>
              <p className="text-sm font-serif text-[#5c3e2e] mb-6 leading-relaxed">
                Yudistira dikalahkan oleh penjaga suci Sengkuni Warden. Lembar sejarah waktu terselimuti kegelapan abadi hutan purba!
              </p>
              <button
                id="btn-retry"
                onClick={restartQuest}
                className="w-full py-3.5 bg-[#9a3412] hover:bg-[#b45309] text-[#fbf1dc] font-serif font-bold text-xs uppercase tracking-widest rounded-xl border-2 border-[#b58c54] shadow-[0_8px_15px_rgba(154,52,18,0.4)] transition-all hover:scale-[1.02] cursor-pointer"
              >
                Tulis Ulang Sejarah (Coba Lagi)
              </button>
            </div>
          </div>
        )}

        {/* 6. OVERLAY DIALOGS: GRAND MYSTIC SCRIBE VICTORY SCREEN */}
        {gameWon && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-8 bg-[#160e0a]/98 backdrop-blur-sm">
            <div className="text-center max-w-md p-8 rounded-3xl border-4 border-[#b58c54] bg-[#fbf1dc] text-amber-950 shadow-[0_25px_50px_rgba(0,0,0,0.95)] relative overflow-hidden">
              
              {/* Soft mossy background gradients */}
              <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#22c55e]/15 rounded-full blur-3xl animate-pulse" />
              <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-[#fbbf24]/10 rounded-full blur-3xl animate-pulse" />

              <div className="w-16 h-16 rounded-full bg-[#e8f5e9] border border-[#22c55e] flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Trophy className="w-8 h-8 text-[#1b5e20] drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]" />
              </div>

              <h2 className="text-3xl font-serif font-black tracking-widest text-[#245417] uppercase mb-1">
                Kisah Gemilang!
              </h2>
              <p className="text-[10px] font-sans text-amber-800 font-black uppercase tracking-widest mb-4">
                Sengkuni Warden Dimurnikan
              </p>

              <p className="text-sm font-serif text-[#3f200c] mb-6 leading-relaxed">
                Yudistira berhasil memurnikan gerbang waktu Amarta dan mengembalikan keseimbangan aliran alam semesta.
              </p>

              {/* Runic claim scroll panel */}
              <div className="p-4 rounded-2xl bg-[#efe0c8] border-2 border-[#b58c54] flex flex-col items-center gap-2 mb-6">
                <span className="text-[9px] font-sans font-black uppercase tracking-widest text-amber-900">
                  SANDI AKSARA PERINGATAN KEMENANGAN
                </span>
                <span className="text-2xl font-mono font-black text-[#5c3e2e] bg-[#fbf1dc] px-5 py-2.5 rounded-lg border border-[#b58c54] tracking-widest shadow-inner">
                  {gameConfig.boss_level.reward_code}
                </span>
                <div className="flex items-center gap-1 mt-1 text-[10px] text-[#2e4a20] font-sans font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Salin sandi ini untuk klaim berkah!</span>
                </div>
              </div>

              <button
                id="btn-play-again"
                onClick={restartQuest}
                className="w-full py-3.5 bg-[#2e4a20] hover:bg-[#3d632a] text-[#fbf1dc] font-serif font-bold text-xs uppercase tracking-widest rounded-xl border-2 border-[#b58c54] shadow-[0_8px_15px_rgba(46,74,32,0.3)] transition-all hover:scale-[1.02] cursor-pointer"
              >
                Menjelajah Lagi
              </button>
            </div>
          </div>
        )}

        {/* 7. PAUSED SCREEN OVERLAY */}
        {isPaused && !gameOver && !gameWon && !showCutscene && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#1c120c]/85 backdrop-blur-sm">
            <h3 className="text-xl font-serif font-bold tracking-widest uppercase text-[#fbf1dc]">
              PETUALANGAN DI-JEDA
            </h3>
            <p className="text-xs font-serif text-[#8c7456] mt-2">
              Klik tombol Jeda di kanan atas untuk memulihkan alir waktu
            </p>
          </div>
        )}
      </div>

      {/* Auxiliary Instructions footer */}
      <div 
        className="w-full max-w-2xl mt-4 p-5 rounded-2xl border-2 border-[#5d4037] bg-[#2e1d13] font-serif text-xs text-[#dcd1bc]"
        style={{
          transform: `scale(${scaleFactor})`,
          transformOrigin: "top center",
        }}
      >
        <div className="flex flex-col sm:flex-row justify-between gap-4 text-[11.5px]">
          <div>
            <span className="text-[#fde047] font-bold block mb-1">🎮 GERAK KEYBOARD (Desktop)</span>
            <ul className="list-disc pl-4 space-y-0.5 text-[#beb09c]">
              <li>Langkah: Kunci <kbd className="px-1.5 py-0.5 rounded bg-[#4e3629] border border-[#8c7456] text-white">A / D</kbd> atau tombol panah <kbd className="px-1.5 py-0.5 rounded bg-[#4e3629] border border-[#8c7456] text-white">← / →</kbd></li>
              <li>Lompat: Kunci <kbd className="px-1.5 py-0.5 rounded bg-[#4e3629] border border-[#8c7456] text-white">W / Spasi</kbd> atau <kbd className="px-1.5 py-0.5 rounded bg-[#4e3629] border border-[#8c7456] text-white">↑</kbd></li>
              <li>Mantra: Kunci <kbd className="px-1.5 py-0.5 rounded bg-[#4e3629] border border-[#8c7456] text-white">F / X</kbd></li>
            </ul>
          </div>
          <div>
            <span className="text-[#fde047] font-bold block mb-1">📱 GERAK SENTUH (Mobile/Tablets)</span>
            <ul className="list-disc pl-4 space-y-0.5 text-[#beb09c]">
              <li>Tekan tombol kapur kayu di kiri bawah untuk melangkah ke kanan/kiri.</li>
              <li>Tekan tombol <span className="text-[#fde047] font-bold">LOMPAT</span> dan <span className="text-[#4ade80] font-bold">SACRED RUNE</span> di kanan bawah.</li>
            </ul>
          </div>
        </div>
      </div>

    </div>
  );
};
