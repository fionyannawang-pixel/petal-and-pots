import Phaser from 'phaser';
import { ShopScene } from './scenes/ShopScene';
import { gameState } from './state';
import { shopAudio } from './audio';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // ignore font ready fallback
  }

  await gameState.init();
  const hud = new HudController();

  const isFileProtocol = window.location.protocol === 'file:';

  const config: Phaser.Types.Core.GameConfig = {
    type: isFileProtocol ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#f6f0e4',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    loader: isFileProtocol
      ? {
          imageLoadType: 'HTMLImageElement',
        }
      : undefined,
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [ShopScene],
  };

  const phaserGame = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return {
        screen: gameState.screen,
        score: gameState.coins,
        coins: gameState.coins,
        day: gameState.day,
        level: gameState.level,
        stamina: gameState.stamina,
        maxStamina: gameState.maxStamina,
        timeOfDay: Number(gameState.timeOfDay.toFixed(3)),
        isLastOrderOvertime: gameState.isLastOrderOvertime,
        paused: gameState.paused,
        manualPaused: gameState.manualPaused,
        autoPaused: gameState.isAutoPaused,
        activeModal: gameState.activeModal,
        combo: gameState.combo,
        bestCombo: gameState.bestCombo,
        fertilizers: gameState.fertilizers,
        placementMode: gameState.placementMode,
        decorateMode: gameState.decorateMode,
        activeCustomers: gameState.customers.length,
        potsCount: gameState.pots.length,
        maxPots: gameState.getMaxPots(),
        discoveredCount: gameState.discoveredFlowers.length,
        totalFlowers: Object.keys(gameState.inventory).length,
        discoveredBouquetsCount: gameState.discoveredBouquets.length,
        pendingStoriesCount: gameState.getPendingStoryCount(),
        completedChaptersCount: Object.keys(gameState.story.completedChapters).length,
        keepsakesCount: gameState.story.keepsakes.length,
        decorsCount: gameState.decors.length,
        placedKeepsakesCount: gameState.getPlacedKeepsakeCount(),
        bouquetsCount: gameState.bouquets.length,
        hasSavedGame: gameState.hasSavedGame,
        savedRestMode: gameState.savedRestMode,
        hasPendingReceipt: gameState.pendingDaySummary !== null,
        muted: shopAudio.isMuted(),
        camera: {
          zoom: Number(gameState.cameraZoom.toFixed(3)),
          targetZoom: Number(gameState.cameraTargetZoom.toFixed(3)),
          centerX: Math.round(gameState.cameraCenterX),
          centerY: Math.round(gameState.cameraCenterY),
        },
        player: {
          x: Math.round(gameState.shopkeeperX),
          y: Math.round(gameState.shopkeeperY),
          name: gameState.shopkeeper.name,
          petType: gameState.shopkeeper.petType,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 10));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        gameState.step(dt);
      }
    },
    pause() {
      gameState.setManualPaused(true);
    },
    resume() {
      gameState.setManualPaused(false);
    },
    startGame() {
      gameState.startGame();
    },
    openModal(modal: string) {
      hud.openModal(modal as any);
    },
    closeModal() {
      hud.closeModal();
    },
    triggerStory(chapterId?: string) {
      return gameState.openStoryChapter(chapterId);
    },
    setZoom(zoom: number) {
      gameState.emit('camera-set-zoom', zoom);
    },
    resetCamera() {
      gameState.emit('camera-reset');
    },
    closeDay(earlyClose = false, reason?: string) {
      gameState.closeDay(earlyClose, reason ?? (earlyClose ? '体力耗尽啦！小店只好提前打烊休息，明天记得常备魔法药水哦～' : '夜幕降临，温暖的小花店圆满结束今日营业！'));
    },
  };
}

void boot();
