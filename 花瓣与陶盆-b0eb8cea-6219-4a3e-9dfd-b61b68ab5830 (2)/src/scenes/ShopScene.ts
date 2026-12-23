import Phaser from 'phaser';
import {
  CUSTOMER_WAIT_SLOTS,
  DECORS,
  DOOR_POS,
  FLOOR_CENTER_X,
  FLOOR_CENTER_Y,
  FLOOR_HALF_H,
  FLOOR_HALF_W,
  FLOWER_LIST,
  FLOWERS,
  PET_OPTIONS,
} from '../config';
import { gameState } from '../state';
import { STORY_CHARACTERS } from '../story';
import { shopAudio } from '../audio';
import {
  ALL_ACCESSORY_SPRITES,
  registerPreloadedAccessoryImage,
  renderShopkeeperToCanvas,
} from '../shopkeeperAvatar';
import type { BouquetQuality, CustomerOrder, DecorItem, FlowerId, PotItem } from '../types';

interface PotVisual {
  container: Phaser.GameObjects.Container;
  fertGlow: Phaser.GameObjects.Arc;
  potSprite: Phaser.GameObjects.Sprite;
  flowerSprite: Phaser.GameObjects.Image;
  badgeText: Phaser.GameObjects.Text;
  progressBg: Phaser.GameObjects.Rectangle;
  progressFill: Phaser.GameObjects.Rectangle;
}

interface DecorVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  lampGlow?: Phaser.GameObjects.Arc;
}

interface CustomerVisual {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  bubble: Phaser.GameObjects.Container;
  patienceFill: Phaser.GameObjects.Rectangle;
  patienceMaxW: number;
  urgentIcon: Phaser.GameObjects.Text;
  order: CustomerOrder;
}

export class ShopScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private gridOverlay!: Phaser.GameObjects.Graphics;
  private nightOverlay!: Phaser.GameObjects.Rectangle;

  private shopkeeperContainer!: Phaser.GameObjects.Container;
  private shopkeeperSprite!: Phaser.GameObjects.Image;
  private shopkeeperTarget = { x: 470, y: 580 };

  private petContainer!: Phaser.GameObjects.Container;
  private petSprite!: Phaser.GameObjects.Image;
  private petTarget = { x: 545, y: 690 };
  private petWanderTimer = 2.5;

  private potVisuals = new Map<string, PotVisual>();
  private decorVisuals = new Map<string, DecorVisual>();
  private customerVisuals = new Map<string, CustomerVisual>();

  private resizeHandler?: () => void;
  private wheelDomHandler?: (e: WheelEvent) => void;
  private stateListeners: Array<{ event: string; fn: (...args: any[]) => void }> = [];

  // Camera zoom & pan state
  private readonly MIN_USER_ZOOM = 0.85;
  private readonly MAX_USER_ZOOM = 3.0;
  private baseZoom = 1;
  private baseCenterX = 512;
  private baseCenterY = 535;
  private currentUserZoom = 1;
  private targetUserZoom = 1;
  private currentCenterX = 512;
  private currentCenterY = 535;
  private targetCenterX = 512;
  private targetCenterY = 535;

  // Panning & pinch gesture state
  private isPanning = false;
  private panCandidate = false;
  private didPan = false;
  private panPointerId = -1;
  private panStartX = 0;
  private panStartY = 0;
  private lastPanX = 0;
  private lastPanY = 0;
  private isPinching = false;
  private prevPinchDist = 0;
  private prevPinchMidX = 0;
  private prevPinchMidY = 0;
  private activeObjectDrag = false;
  private suppressClickUntil = 0;

  constructor() {
    super('ShopScene');
  }

  preload(): void {
    this.load.image('shop_bg', 'assets/backgrounds/shop_bg.png');
    this.load.image('shopkeeper', 'assets/sprites/shopkeeper.png');
    for (const acc of ALL_ACCESSORY_SPRITES) {
      this.load.image(acc.key, acc.path);
    }
    for (const p of PET_OPTIONS) {
      this.load.image(p.spriteKey, p.imagePath);
    }
    this.load.image('customer_girl', 'assets/sprites/customer_girl.png');
    this.load.image('customer_baker', 'assets/sprites/customer_baker.png');
    this.load.image('customer_noble', 'assets/sprites/customer_noble.png');
    this.load.image('customer_grandma', 'assets/sprites/customer_grandma.png');
    this.load.image('customer_painter', 'assets/sprites/customer_painter.png');
    this.load.image('customer_courier', 'assets/sprites/customer_courier.png');

    this.load.spritesheet('pot_states', 'assets/sprites/pot_states_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });

    for (const f of FLOWER_LIST) {
      this.load.image(f.spriteKey, f.imagePath);
    }

    for (const d of Object.values(DECORS)) {
      this.load.image(d.spriteKey, d.imagePath);
    }

    this.load.image('bouquet_icon', 'assets/sprites/bouquet_icon.png');
    this.load.image('potion_icon', 'assets/sprites/potion_icon.png');
  }

  create(): void {
    // Register Phaser-preloaded watercolor accessory sprites for instant zero-flash compositing
    for (const acc of ALL_ACCESSORY_SPRITES) {
      if (this.textures.exists(acc.key)) {
        const src = this.textures.get(acc.key).getSourceImage();
        if (src instanceof HTMLImageElement) {
          registerPreloadedAccessoryImage(acc.key, src);
        }
      }
    }

    // Clear any stale maps and camera flags on scene restart
    this.potVisuals.clear();
    this.decorVisuals.clear();
    this.customerVisuals.clear();
    this.currentUserZoom = 1;
    this.targetUserZoom = 1;
    this.isPanning = false;
    this.panCandidate = false;
    this.didPan = false;
    this.panPointerId = -1;
    this.isPinching = false;
    this.activeObjectDrag = false;
    this.suppressClickUntil = 0;

    this.cameras.main.setBackgroundColor('#f6f0e4');

    // Enable 2nd touch pointer for pinch-to-zoom and disable right-click menu on canvas
    this.input.addPointer(1);
    this.input.mouse?.disableContextMenu();

    // 1. Background cottage room
    this.bgImage = this.add.image(512, 512, 'shop_bg').setDepth(0);

    // 2. Isometric placement grid (shown in decorate + grid-snap mode)
    this.gridOverlay = this.add.graphics().setDepth(5).setVisible(false);
    this.drawIsoGrid();

    // 3. Shopkeeper character (customizable avatar texture)
    this.shopkeeperContainer = this.add.container(470, 580).setDepth(580);
    this.shopkeeperSprite = this.add.image(0, 0, 'shopkeeper').setOrigin(0.5, 0.94).setScale(0.56);
    this.shopkeeperContainer.add([this.shopkeeperSprite]);
    this.refreshShopkeeperAppearance();

    // 4. Pet companion
    this.petContainer = this.add.container(545, 690).setDepth(690);
    const petKey = PET_OPTIONS.find((p) => p.type === gameState.shopkeeper.petType)?.spriteKey ?? 'pet_cat';
    this.petSprite = this.add.image(0, 0, petKey).setOrigin(0.5, 0.88).setScale(0.28);
    this.petSprite.setInteractive({ useHandCursor: true });
    this.petSprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (gameState.screen !== 'playing') return;
      if (!pointer.wasTouch && pointer.button !== 0) return;
      if (this.shouldSuppressClick(pointer)) return;
      shopAudio.playTap();
      this.spawnFloatingText(this.petContainer.x, this.petContainer.y - 45, '💕 贴贴~', '#d66853');
      this.tweens.add({
        targets: this.petSprite,
        scaleY: 0.33,
        duration: 110,
        yoyo: true,
      });
    });
    this.petContainer.add(this.petSprite);

    // 5. Day/night atmospheric lighting overlay (oversized to cover any zoom/pan)
    this.nightOverlay = this.add
      .rectangle(512, 512, 2600, 2600, 0x261d45, 0)
      .setDepth(2000)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);

    // 6. Initial sync of decors, pots, customers
    this.syncDecors();
    this.syncPots();
    this.syncCustomers();
    this.updateGridVisibility();

    // 7. Subscribe to state events
    this.bindStateEvent('pots-changed', () => this.syncPots());
    this.bindStateEvent('decors-changed', () => this.syncDecors());
    this.bindStateEvent('customers-changed', () => this.syncCustomers());
    this.bindStateEvent('shopkeeper-changed', () => this.refreshShopkeeperAppearance());
    this.bindStateEvent('decorate-mode-changed', () => {
      this.updateGridVisibility();
      this.syncPots();
      this.syncDecors();
    });
    this.bindStateEvent('placement-mode-changed', () => this.updateGridVisibility());
    this.bindStateEvent('customer-served', (payload: { earned: number; combo?: number; quality?: BouquetQuality }) => {
      this.spawnFloatingText(this.shopkeeperContainer.x, this.shopkeeperContainer.y - 115, `+${payload.earned} 🪙`, '#d97706');
      if (payload.combo && payload.combo >= 2) {
        this.spawnFloatingText(
          this.shopkeeperContainer.x,
          this.shopkeeperContainer.y - 148,
          `🔥 连击 ×${payload.combo}!`,
          '#dc2626'
        );
      }
      this.spawnSparkles(
        this.shopkeeperContainer.x,
        this.shopkeeperContainer.y - 60,
        payload.quality === 'perfect' ? 0xc084fc : 0xfbbf24
      );
    });
    this.bindStateEvent('rare-mutated', (payload: { pot: PotItem; flowerId: FlowerId }) => {
      this.spawnFloatingText(
        payload.pot.x,
        payload.pot.y - 98,
        `🌟 稀有变异：${FLOWERS[payload.flowerId].name}！`,
        '#7c3aed'
      );
      this.spawnSparkles(payload.pot.x, payload.pot.y - 46, 0xc084fc);
      this.spawnSparkles(payload.pot.x, payload.pot.y - 46, 0xfbbf24);
    });
    this.bindStateEvent('camera-zoom-step', (delta: number) => {
      this.zoomAtScreenPoint(this.targetUserZoom + delta, this.scale.width / 2, this.scale.height / 2);
    });
    this.bindStateEvent('camera-set-zoom', (zoom: number) => {
      this.zoomAtScreenPoint(zoom, this.scale.width / 2, this.scale.height / 2);
    });
    this.bindStateEvent('camera-reset', () => {
      this.resetCameraView();
    });

    // 8. Responsive camera framing & zoom/pan input controls
    this.updateCameraLayout(true);
    this.setupCameraControls();

    this.resizeHandler = () => this.updateCameraLayout(false);
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.wheelDomHandler && this.game.canvas) {
        this.game.canvas.removeEventListener('wheel', this.wheelDomHandler);
      }
      for (const { event, fn } of this.stateListeners) {
        gameState.off(event, fn);
      }
      this.stateListeners = [];
    });
  }

  private bindStateEvent(event: string, fn: (...args: any[]) => void): void {
    gameState.on(event, fn);
    this.stateListeners.push({ event, fn });
  }

  private shouldSuppressClick(pointer: Phaser.Input.Pointer): boolean {
    return (
      this.didPan ||
      this.isPanning ||
      this.isPinching ||
      this.time.now < this.suppressClickUntil ||
      pointer.getDistance() > 14
    );
  }

  private setupCameraControls(): void {
    // Prevent browser page zoom on trackpad pinch (ctrl+wheel) over the canvas
    if (this.game.canvas) {
      this.wheelDomHandler = (e: WheelEvent) => {
        if (gameState.screen !== 'playing') return;
        e.preventDefault();
      };
      this.game.canvas.addEventListener('wheel', this.wheelDomHandler, { passive: false });
    }

    // Track object drag in decorate mode so camera pan never fights furniture dragging
    this.input.on('dragstart', () => {
      this.activeObjectDrag = true;
      this.isPanning = false;
      this.panCandidate = false;
    });
    this.input.on('dragend', () => {
      this.activeObjectDrag = false;
    });

    // Mouse wheel & trackpad pinch zoom centered on cursor
    this.input.on(
      'wheel',
      (pointer: Phaser.Input.Pointer, _gameObjects: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => {
        if (gameState.screen !== 'playing') return;
        if (Math.abs(dy) < 0.01) return;
        const domEvent = pointer.event as WheelEvent | undefined;
        let factor: number;
        if (domEvent?.ctrlKey) {
          // Trackpad pinch gesture
          factor = Math.exp(-dy * 0.01);
        } else {
          // Standard mouse wheel
          const step = Math.max(-1.2, Math.min(1.2, dy / 100));
          factor = Math.pow(1.16, -step);
        }
        this.zoomAtScreenPoint(this.targetUserZoom * factor, pointer.x, pointer.y);
      }
    );

    // Pointer down: detect pinch start, middle/right pan, or left/touch pan candidate
    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        if (gameState.screen !== 'playing') return;

        const p1 = this.input.pointer1;
        const p2 = this.input.pointer2;
        if (p1.isDown && p2.isDown) {
          this.isPinching = true;
          this.isPanning = false;
          this.panCandidate = false;
          this.didPan = true;
          this.prevPinchDist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
          this.prevPinchMidX = (p1.x + p2.x) * 0.5;
          this.prevPinchMidY = (p1.y + p2.y) * 0.5;
          return;
        }

        const isMiddleOrRight = pointer.middleButtonDown() || pointer.rightButtonDown();
        if (isMiddleOrRight) {
          this.isPanning = true;
          this.panCandidate = false;
          this.didPan = true;
          this.panPointerId = pointer.id;
          this.panStartX = pointer.x;
          this.panStartY = pointer.y;
          this.lastPanX = pointer.x;
          this.lastPanY = pointer.y;
          if (this.game.canvas) this.game.canvas.style.cursor = 'grabbing';
          return;
        }

        // Left-click or single-finger touch: do not compete with draggable furniture in decorate mode
        if (gameState.decorateMode && currentlyOver.length > 0) {
          this.panCandidate = false;
          return;
        }

        this.panCandidate = true;
        this.isPanning = false;
        this.didPan = false;
        this.panPointerId = pointer.id;
        this.panStartX = pointer.x;
        this.panStartY = pointer.y;
        this.lastPanX = pointer.x;
        this.lastPanY = pointer.y;
      }
    );

    // Pointer move: handle pinch-to-zoom or drag-to-pan
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (gameState.screen !== 'playing') return;

      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (this.isPinching && p1.isDown && p2.isDown) {
        const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        const midX = (p1.x + p2.x) * 0.5;
        const midY = (p1.y + p2.y) * 0.5;

        if (this.prevPinchDist > 10 && dist > 10) {
          const scaleFactor = dist / this.prevPinchDist;
          this.zoomAtScreenPoint(this.targetUserZoom * scaleFactor, midX, midY, true);
        }

        // Also pan with two-finger midpoint movement
        const effZoom = this.baseZoom * this.currentUserZoom;
        const mdx = midX - this.prevPinchMidX;
        const mdy = midY - this.prevPinchMidY;
        if (effZoom > 0 && (Math.abs(mdx) > 0.1 || Math.abs(mdy) > 0.1)) {
          const clamped = this.clampCenter(
            this.currentCenterX - mdx / effZoom,
            this.currentCenterY - mdy / effZoom,
            this.currentUserZoom
          );
          this.currentCenterX = clamped.x;
          this.currentCenterY = clamped.y;
          this.targetCenterX = clamped.x;
          this.targetCenterY = clamped.y;
          this.applyCameraTransform();
        }

        this.prevPinchDist = dist;
        this.prevPinchMidX = midX;
        this.prevPinchMidY = midY;
        return;
      }

      if (this.activeObjectDrag) {
        this.isPanning = false;
        this.panCandidate = false;
        return;
      }

      if (pointer.id !== this.panPointerId || !pointer.isDown) return;

      if (!this.isPanning && this.panCandidate) {
        const travel = Phaser.Math.Distance.Between(this.panStartX, this.panStartY, pointer.x, pointer.y);
        if (travel > 8 && (this.targetUserZoom > 1.02 || this.currentUserZoom > 1.02)) {
          this.isPanning = true;
          this.didPan = true;
          this.lastPanX = pointer.x;
          this.lastPanY = pointer.y;
          if (this.game.canvas) this.game.canvas.style.cursor = 'grabbing';
        }
      }

      if (this.isPanning) {
        const dx = pointer.x - this.lastPanX;
        const dy = pointer.y - this.lastPanY;
        this.lastPanX = pointer.x;
        this.lastPanY = pointer.y;

        const effZoom = this.baseZoom * this.currentUserZoom;
        if (effZoom > 0) {
          const clamped = this.clampCenter(
            this.currentCenterX - dx / effZoom,
            this.currentCenterY - dy / effZoom,
            this.currentUserZoom
          );
          this.currentCenterX = clamped.x;
          this.currentCenterY = clamped.y;
          this.targetCenterX = clamped.x;
          this.targetCenterY = clamped.y;
          this.applyCameraTransform();
        }
      }
    });

    const endPointerGesture = (pointer: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (this.isPinching && (!p1.isDown || !p2.isDown)) {
        this.isPinching = false;
        this.suppressClickUntil = this.time.now + 140;
      }

      if (pointer.id === this.panPointerId) {
        if (this.didPan || this.isPanning) {
          this.suppressClickUntil = this.time.now + 80;
        }
        this.isPanning = false;
        this.panCandidate = false;
        this.didPan = false;
        this.panPointerId = -1;
        if (this.game.canvas) this.game.canvas.style.cursor = '';
      }
    };

    this.input.on('pointerup', endPointerGesture);
    this.input.on('pointerupoutside', endPointerGesture);
  }

  private clampCenter(cx: number, cy: number, userZoom: number): { x: number; y: number } {
    if (userZoom <= 1.02) {
      return { x: this.baseCenterX, y: this.baseCenterY };
    }

    const effZoom = Math.max(0.1, this.baseZoom * userZoom);
    const halfVisW = this.scale.width / effZoom / 2;
    const halfVisH = this.scale.height / effZoom / 2;

    const panRatio = Math.min(1, (userZoom - 1.0) / 1.2);
    const maxPanX = Math.max(120 * panRatio, Math.min(400, 512 - halfVisW + 120));
    const maxPanY = Math.max(120 * panRatio, Math.min(380, 512 - halfVisH + 100));

    return {
      x: Phaser.Math.Clamp(cx, this.baseCenterX - maxPanX, this.baseCenterX + maxPanX),
      y: Phaser.Math.Clamp(cy, this.baseCenterY - maxPanY, this.baseCenterY + maxPanY),
    };
  }

  private zoomAtScreenPoint(nextUserZoom: number, screenX: number, screenY: number, immediate = false): void {
    const clampedZoom = Phaser.Math.Clamp(nextUserZoom, this.MIN_USER_ZOOM, this.MAX_USER_ZOOM);
    const oldEffZoom = Math.max(0.1, this.baseZoom * this.targetUserZoom);
    const newEffZoom = Math.max(0.1, this.baseZoom * clampedZoom);

    // Keep the world point under (screenX, screenY) anchored during zoom
    const offsetX = screenX - this.scale.width * 0.5;
    const offsetY = screenY - this.scale.height * 0.5;
    const anchorWorldX = this.targetCenterX + offsetX / oldEffZoom;
    const anchorWorldY = this.targetCenterY + offsetY / oldEffZoom;

    const rawCenterX = anchorWorldX - offsetX / newEffZoom;
    const rawCenterY = anchorWorldY - offsetY / newEffZoom;
    const clampedCenter = this.clampCenter(rawCenterX, rawCenterY, clampedZoom);

    this.targetUserZoom = clampedZoom;
    this.targetCenterX = clampedCenter.x;
    this.targetCenterY = clampedCenter.y;

    if (immediate) {
      this.currentUserZoom = clampedZoom;
      this.currentCenterX = clampedCenter.x;
      this.currentCenterY = clampedCenter.y;
      this.applyCameraTransform();
    }

    this.syncCameraStateToHud();
  }

  private resetCameraView(): void {
    this.targetUserZoom = 1;
    this.targetCenterX = this.baseCenterX;
    this.targetCenterY = this.baseCenterY;
    this.syncCameraStateToHud();
  }

  private applyCameraTransform(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    cam.setZoom(this.baseZoom * this.currentUserZoom);
    cam.centerOn(this.currentCenterX, this.currentCenterY);
    gameState.cameraZoom = this.currentUserZoom;
    gameState.cameraCenterX = this.currentCenterX;
    gameState.cameraCenterY = this.currentCenterY;
  }

  private syncCameraStateToHud(): void {
    gameState.cameraZoom = this.currentUserZoom;
    gameState.cameraTargetZoom = this.targetUserZoom;
    gameState.cameraCenterX = this.currentCenterX;
    gameState.cameraCenterY = this.currentCenterY;
    gameState.emit('camera-changed', {
      zoom: this.targetUserZoom,
      minZoom: this.MIN_USER_ZOOM,
      maxZoom: this.MAX_USER_ZOOM,
    });
  }

  private updateCameraLayout(resetCenter = false): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cam = this.cameras.main;
    if (!cam) return;

    // Fit the core isometric cottage area (including the bottom-front wooden floor edge)
    const isPortrait = h > w;
    const targetW = isPortrait ? 920 : 1040;
    const targetH = isPortrait ? 1100 : 980;
    const zoom = Math.min(w / targetW, h / targetH);
    this.baseZoom = Math.max(0.38, Math.min(1.45, zoom));
    // Shift camera slightly so the bottom-front floor edge sits cleanly above the dialogue bar
    this.baseCenterX = 512;
    this.baseCenterY = isPortrait ? 542 : 556;

    if (resetCenter) {
      this.currentCenterX = this.baseCenterX;
      this.currentCenterY = this.baseCenterY;
      this.targetCenterX = this.baseCenterX;
      this.targetCenterY = this.baseCenterY;
    } else {
      const clampedCur = this.clampCenter(this.currentCenterX, this.currentCenterY, this.currentUserZoom);
      const clampedTgt = this.clampCenter(this.targetCenterX, this.targetCenterY, this.targetUserZoom);
      this.currentCenterX = clampedCur.x;
      this.currentCenterY = clampedCur.y;
      this.targetCenterX = clampedTgt.x;
      this.targetCenterY = clampedTgt.y;
    }

    this.applyCameraTransform();
    this.syncCameraStateToHud();
  }

  private drawIsoGrid(): void {
    const g = this.gridOverlay;
    g.clear();
    g.lineStyle(2, 0x6b8e4e, 0.45);
    const cellW = 76;
    const cellH = 48;
    for (let u = -6; u <= 6; u++) {
      for (let v = -6; v <= 6; v++) {
        const cx = FLOOR_CENTER_X + (u - v) * (cellW / 2);
        const cy = FLOOR_CENTER_Y + (u + v) * (cellH / 2);
        const dx = Math.abs(cx - FLOOR_CENTER_X) / FLOOR_HALF_W;
        const dy = Math.abs(cy - FLOOR_CENTER_Y) / FLOOR_HALF_H;
        if (dx + dy > 0.91) continue;

        g.beginPath();
        g.moveTo(cx, cy - cellH / 2);
        g.lineTo(cx + cellW / 2, cy);
        g.lineTo(cx, cy + cellH / 2);
        g.lineTo(cx - cellW / 2, cy);
        g.closePath();
        g.strokePath();
      }
    }
  }

  private updateGridVisibility(): void {
    this.gridOverlay.setVisible(gameState.decorateMode && gameState.placementMode === 'grid');
  }

  private refreshShopkeeperAppearance(): void {
    const cfg = gameState.shopkeeper;
    const isDefault =
      (cfg.hairColor || '#9e5a38').toLowerCase() === '#9e5a38' &&
      (cfg.outfitStyle || 'sage_apron') === 'sage_apron' &&
      cfg.hatStyle === 'none' &&
      cfg.accessory === 'none';

    this.shopkeeperSprite.clearTint();
    if (isDefault) {
      this.shopkeeperSprite.setTexture('shopkeeper').setOrigin(0.5, 0.92).setScale(0.52);
    } else {
      const baseSrc = this.textures.exists('shopkeeper')
        ? (this.textures.get('shopkeeper').getSourceImage() as CanvasImageSource)
        : undefined;
      const avatarCanvas = renderShopkeeperToCanvas(cfg, baseSrc);
      const texKey = 'shopkeeper_custom';
      if (this.textures.exists(texKey)) {
        this.textures.remove(texKey);
      }
      this.textures.addCanvas(texKey, avatarCanvas);
      this.shopkeeperSprite.setTexture(texKey).setOrigin(0.5, 0.96).setScale(0.52);
    }

    // Update pet sprite
    const petKey = PET_OPTIONS.find((p) => p.type === cfg.petType)?.spriteKey ?? 'pet_cat';
    if (this.petSprite && this.textures.exists(petKey) && this.petSprite.texture.key !== petKey) {
      this.petSprite.setTexture(petKey);
    }
  }

  private syncDecors(): void {
    const activeIds = new Set(gameState.decors.map((d) => d.id));
    for (const [id, vis] of this.decorVisuals) {
      if (!activeIds.has(id)) {
        vis.container.destroy();
        this.decorVisuals.delete(id);
      }
    }

    for (const decor of gameState.decors) {
      let vis = this.decorVisuals.get(decor.id);
      const cfg = DECORS[decor.type];
      if (!cfg) continue;
      if (!vis) {
        const container = this.add.container(decor.x, decor.y);

        if (cfg.isKeepsake) {
          // Subtle warm contact shadow so keepsake displays sit naturally on the wooden planks
          const shadow = this.add.ellipse(0, 2, 54, 24, 0x3b2314, 0.22);
          container.add(shadow);
        }

        const sprite = this.add
          .image(0, 0, cfg.spriteKey)
          .setOrigin(0.5, cfg.isFloorMat ? 0.5 : cfg.isKeepsake ? 0.88 : 0.85)
          .setScale(cfg.scale);

        let lampGlow: Phaser.GameObjects.Arc | undefined;
        if (cfg.emitsWarmGlow) {
          const glowY = cfg.isKeepsake ? -38 : -68;
          const glowR = cfg.isKeepsake ? 54 : 70;
          lampGlow = this.add.circle(0, glowY, glowR, 0xffcc66, 0).setBlendMode(Phaser.BlendModes.ADD);
          container.add(lampGlow);
        }
        container.add(sprite);

        sprite.setInteractive({ useHandCursor: true, draggable: true });
        sprite.on('drag', (pointer: Phaser.Input.Pointer) => {
          if (!gameState.decorateMode) return;
          const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
          const snapped = gameState.moveDecor(decor.id, worldPt.x, worldPt.y);
          if (snapped) {
            container.setPosition(snapped.x, snapped.y);
            container.setDepth(cfg.isFloorMat ? 12 : snapped.y);
          }
        });
        sprite.on('dragend', () => {
          if (gameState.decorateMode) shopAudio.playTap();
        });

        if (cfg.isKeepsake) {
          sprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
            if (gameState.screen !== 'playing' || gameState.decorateMode) return;
            if (!pointer.wasTouch && pointer.button !== 0) return;
            if (this.shouldSuppressClick(pointer)) return;
            shopAudio.playTap();
            this.tweens.add({
              targets: sprite,
              scaleY: cfg.scale * 1.12,
              scaleX: cfg.scale * 0.94,
              duration: 110,
              yoyo: true,
            });
            this.spawnFloatingText(container.x, container.y - 68, `✨ ${cfg.name}`, '#b45309');
            this.spawnSparkles(container.x, container.y - 34, 0xfbbf24);
            const charCfg = cfg.storyCharId ? STORY_CHARACTERS[cfg.storyCharId] : undefined;
            const speaker = charCfg ? `🎁 故事信物 · ${charCfg.name}赠礼` : `🎁 故事信物`;
            gameState.setDialogue(
              speaker,
              `「${cfg.name}」：${cfg.description}`,
              cfg.imagePath
            );
          });
        }

        vis = { container, sprite, lampGlow };
        this.decorVisuals.set(decor.id, vis);
      }

      vis.container.setPosition(decor.x, decor.y);
      vis.container.setDepth(cfg.isFloorMat ? 12 : decor.y);
      this.input.setDraggable(vis.sprite, gameState.decorateMode);
    }
  }

  private syncPots(): void {
    const activeIds = new Set(gameState.pots.map((p) => p.id));
    for (const [id, vis] of this.potVisuals) {
      if (!activeIds.has(id)) {
        vis.container.destroy();
        this.potVisuals.delete(id);
      }
    }

    for (const pot of gameState.pots) {
      let vis = this.potVisuals.get(pot.id);
      if (!vis) {
        vis = this.createPotVisual(pot);
        this.potVisuals.set(pot.id, vis);
      }
      this.updatePotVisual(pot, vis);
    }
  }

  private createPotVisual(pot: PotItem): PotVisual {
    const container = this.add.container(pot.x, pot.y).setDepth(pot.y);
    const fertGlow = this.add.circle(0, -18, 34, 0xfbbf24, 0.28).setVisible(false);
    const potSprite = this.add.sprite(0, 0, 'pot_states', 0).setOrigin(0.5, 0.85).setScale(0.19);
    const flowerSprite = this.add.image(0, -48, 'flower_sunflower').setOrigin(0.5, 0.72).setScale(0.24).setVisible(false);

    const progressBg = this.add.rectangle(0, 14, 46, 7, 0x432818, 0.85).setVisible(false);
    const progressFill = this.add.rectangle(-21, 14, 42, 4, 0x8da277, 1).setOrigin(0, 0.5).setVisible(false);

    const badgeText = this.add
      .text(0, -76, '', {
        fontFamily: 'VarelaRound, PingFang SC, Microsoft YaHei, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fffdf7',
        stroke: '#432818',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add([fertGlow, potSprite, flowerSprite, progressBg, progressFill, badgeText]);

    // Generous hit area for easy clicking & tapping on phones
    potSprite.setInteractive(
      new Phaser.Geom.Rectangle(90, 120, 330, 360),
      Phaser.Geom.Rectangle.Contains
    );
    potSprite.input!.cursor = 'pointer';

    potSprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (gameState.screen !== 'playing' || gameState.decorateMode) return;
      if (!pointer.wasTouch && pointer.button !== 0) return;
      if (this.shouldSuppressClick(pointer)) return;
      const result = gameState.interactWithPot(pot.id);
      if (result) {
        this.shopkeeperTarget = { x: pot.x + 42, y: pot.y - 6 };
        this.tweens.add({
          targets: container,
          scaleX: 1.12,
          scaleY: 0.9,
          duration: 95,
          yoyo: true,
        });
        const color =
          result.action === 'water'
            ? '#2563eb'
            : result.action === 'harvest'
              ? '#d97706'
              : result.action === 'fertilize'
                ? '#9333ea'
                : '#4d7c0f';
        this.spawnFloatingText(pot.x, pot.y - 72, result.text, color);
        if (result.action === 'water') {
          this.spawnSparkles(pot.x, pot.y - 36, 0x60a5fa);
        } else if (result.action === 'harvest') {
          this.spawnSparkles(pot.x, pot.y - 45, 0xfbbf24);
        } else if (result.action === 'fertilize') {
          this.spawnSparkles(pot.x, pot.y - 36, 0xc084fc);
        } else {
          this.spawnSparkles(pot.x, pot.y - 25, 0x8da277);
        }
      }
    });

    potSprite.on('drag', (pointer: Phaser.Input.Pointer) => {
      if (!gameState.decorateMode) return;
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const snapped = gameState.movePot(pot.id, worldPt.x, worldPt.y);
      if (snapped) {
        container.setPosition(snapped.x, snapped.y);
        container.setDepth(snapped.y);
      }
    });

    potSprite.on('dragend', () => {
      if (gameState.decorateMode) shopAudio.playTap();
    });

    return { container, fertGlow, potSprite, flowerSprite, badgeText, progressBg, progressFill };
  }

  private updatePotVisual(pot: PotItem, vis: PotVisual): void {
    vis.container.setPosition(pot.x, pot.y);
    vis.container.setDepth(pot.y);
    vis.potSprite.setFrame(pot.stage);
    this.input.setDraggable(vis.potSprite, gameState.decorateMode);

    const flowerCfg = pot.flowerId ? FLOWERS[pot.flowerId] : null;
    const isHybridBloom = Boolean(pot.stage === 3 && flowerCfg && flowerCfg.rarity !== 'common');
    vis.fertGlow.setVisible(Boolean(pot.fertilized) || isHybridBloom);
    const glowColor =
      flowerCfg?.rarity === 'mythic'
        ? 0xf59e0b
        : flowerCfg?.rarity === 'rare'
          ? 0xc084fc
          : flowerCfg?.rarity === 'uncommon'
            ? 0x2dd4bf
            : 0xfbbf24;
    vis.fertGlow.setFillStyle(glowColor, isHybridBloom ? 0.36 : 0.26);

    if (pot.stage === 3 && pot.flowerId && flowerCfg) {
      vis.flowerSprite.setTexture(flowerCfg.spriteKey).setVisible(true);
      const rareBadge =
        flowerCfg.rarity === 'mythic'
          ? `✨ ${flowerCfg.name}`
          : flowerCfg.rarity === 'rare'
            ? `🌟 ${flowerCfg.name}`
            : flowerCfg.rarity === 'uncommon'
              ? `💠 ${flowerCfg.name}`
              : '✨ 采收';
      vis.badgeText.setPosition(0, -96).setText(rareBadge).setVisible(!gameState.decorateMode);
      vis.progressBg.setVisible(false);
      vis.progressFill.setVisible(false);
    } else if ((pot.stage === 1 || pot.stage === 2) && pot.flowerId) {
      vis.flowerSprite.setVisible(false);
      const fertTag = pot.fertilized ? ' ✨' : '';
      const txt = gameState.fertilizerMode && !pot.fertilized ? '✨ 点击撒肥' : pot.watered ? `🌱${fertTag}` : `💧 浇水${fertTag}`;
      vis.badgeText.setPosition(0, -64).setText(txt).setVisible(!gameState.decorateMode);
      vis.progressBg.setVisible(true);
      vis.progressFill.setVisible(true).setDisplaySize(Math.max(4, 42 * pot.growthProgress), 4);
      vis.progressFill.setFillStyle(pot.fertilized ? 0xc084fc : 0x8da277, 1);
    } else {
      vis.flowerSprite.setVisible(false);
      vis.badgeText.setPosition(0, -56).setText(gameState.decorateMode ? '✋ 拖动' : '➕ 种植').setVisible(true);
      vis.progressBg.setVisible(false);
      vis.progressFill.setVisible(false);
    }
  }

  private syncCustomers(): void {
    const activeIds = new Set(gameState.customers.map((c) => c.id));
    for (const [id, vis] of this.customerVisuals) {
      if (!activeIds.has(id)) {
        this.tweens.add({
          targets: vis.container,
          x: DOOR_POS.x,
          y: DOOR_POS.y,
          alpha: 0,
          duration: 380,
          onComplete: () => vis.container.destroy(),
        });
        this.customerVisuals.delete(id);
      }
    }

    for (const order of gameState.customers) {
      if (this.customerVisuals.has(order.id)) continue;
      const slot = CUSTOMER_WAIT_SLOTS[order.slotIndex] ?? CUSTOMER_WAIT_SLOTS[0];
      const container = this.add.container(DOOR_POS.x, DOOR_POS.y).setDepth(slot.y);
      const sprite = this.add.image(0, 0, order.spriteKey).setOrigin(0.5, 0.9).setScale(0.5);

      // Hand-drawn speech bubble showing requested flowers + temperament cue + patience bar
      const bubble = this.add.container(0, -148);
      const bw = Math.max(106, 50 + order.requestedFlowers.length * 36);
      const bg = this.add.graphics();
      const borderColor = order.isStoryOrder ? 0x7e22ce : order.temperament === 'impatient' ? 0xb45309 : 0x432818;
      bg.fillStyle(order.isStoryOrder ? 0xfaf2ff : 0xfffaf0, 0.98);
      bg.lineStyle(3, borderColor, 1);
      bg.fillRoundedRect(-bw / 2, -32, bw, 66, 14);
      bg.strokeRoundedRect(-bw / 2, -32, bw, 66, 14);
      // Tail
      bg.fillTriangle(-6, 34, 6, 34, 0, 43);
      bubble.add(bg);

      const badgeColor = order.isStoryOrder
        ? '#7e22ce'
        : order.temperament === 'impatient'
          ? '#c2410c'
          : order.temperament === 'patient'
            ? '#0f766e'
            : order.type === 'rare'
              ? '#7c3aed'
              : order.type === 'festival'
                ? '#d97706'
                : '#637950';

      const topTag = order.isStoryOrder
        ? `📖 剧情 · ${order.temperamentLabel}`
        : `${order.temperamentLabel}`;

      const badge = this.add
        .text(0, -39, topTag, {
          fontFamily: 'VarelaRound, PingFang SC, Microsoft YaHei, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fffdf7',
          backgroundColor: badgeColor,
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);
      bubble.add(badge);

      const startX = -((order.requestedFlowers.length - 1) * 34) / 2;
      order.requestedFlowers.forEach((fid, i) => {
        const icon = this.add.image(startX + i * 34, -5, FLOWERS[fid].spriteKey).setScale(0.14);
        bubble.add(icon);
      });

      // Patience bar inside bottom of speech bubble
      const patienceMaxW = bw - 22;
      const patienceBg = this.add.rectangle(0, 22, patienceMaxW + 4, 9, 0x432818, 0.88);
      const patienceFill = this.add
        .rectangle(-patienceMaxW / 2, 22, patienceMaxW, 5, 0x65a30d, 1)
        .setOrigin(0, 0.5);
      const urgentIcon = this.add
        .text(bw / 2 - 2, -30, order.temperament === 'impatient' ? '⏳' : '💦', { fontSize: '17px' })
        .setOrigin(0.5)
        .setVisible(false);
      bubble.add([patienceBg, patienceFill, urgentIcon]);

      container.add([sprite, bubble]);

      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (gameState.screen !== 'playing') return;
        if (!pointer.wasTouch && pointer.button !== 0) return;
        if (this.shouldSuppressClick(pointer)) return;
        const match = gameState.findMatchingBouquet(order);
        if (match) {
          gameState.serveCustomer(order.id, match.id);
        } else {
          shopAudio.playTap();
          gameState.setDialogue(
            `${order.customerName}（${order.badgeLabel} · ${order.temperamentLabel}）`,
            `${order.dialogue} 需要：${order.requestedFlowers.map((f) => FLOWERS[f].name).join(' + ')}`,
            order.imagePath,
            order.id
          );
          gameState.emit('open-craft-for-order', order.id);
        }
      });

      this.tweens.add({
        targets: container,
        x: slot.x,
        y: slot.y,
        duration: 650,
        ease: 'Cubic.easeOut',
        onUpdate: () => container.setDepth(container.y),
      });

      this.customerVisuals.set(order.id, { container, sprite, bubble, patienceFill, patienceMaxW, urgentIcon, order });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color = '#432818'): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'VarelaRound, PingFang SC, Microsoft YaHei, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color,
        stroke: '#fffaf0',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(2500);

    this.tweens.add({
      targets: t,
      y: y - 48,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private spawnSparkles(x: number, y: number, color: number): void {
    for (let i = 0; i < 8; i++) {
      const dot = this.add.circle(x, y, 4 + Math.random() * 3, color, 0.95).setDepth(2400);
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const dist = 24 + Math.random() * 28;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.2,
        duration: 520 + Math.random() * 180,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    gameState.step(dt);

    // Smooth camera zoom & pan interpolation
    const zoomDiff = Math.abs(this.targetUserZoom - this.currentUserZoom);
    const centerDiff = Math.hypot(this.targetCenterX - this.currentCenterX, this.targetCenterY - this.currentCenterY);
    if (zoomDiff > 0.0005 || centerDiff > 0.1) {
      const alpha = 1 - Math.exp(-14 * dt);
      if (zoomDiff <= 0.001) {
        this.currentUserZoom = this.targetUserZoom;
      } else {
        this.currentUserZoom = Phaser.Math.Linear(this.currentUserZoom, this.targetUserZoom, alpha);
      }
      if (centerDiff <= 0.2) {
        this.currentCenterX = this.targetCenterX;
        this.currentCenterY = this.targetCenterY;
      } else {
        this.currentCenterX = Phaser.Math.Linear(this.currentCenterX, this.targetCenterX, alpha);
        this.currentCenterY = Phaser.Math.Linear(this.currentCenterY, this.targetCenterY, alpha);
      }
      const clamped = this.clampCenter(this.currentCenterX, this.currentCenterY, this.currentUserZoom);
      this.currentCenterX = clamped.x;
      this.currentCenterY = clamped.y;
      this.applyCameraTransform();
    }

    const isPaused = gameState.paused;

    if (!isPaused) {
      // Smoothly move shopkeeper toward last interacted pot
      const sk = this.shopkeeperContainer;
      const dx = this.shopkeeperTarget.x - sk.x;
      const dy = this.shopkeeperTarget.y - sk.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const step = Math.min(dist, 165 * dt);
        sk.x += (dx / dist) * step;
        sk.y += (dy / dist) * step;
        sk.setDepth(sk.y);
        this.shopkeeperSprite.y = Math.sin(time * 0.014) * 3;
      } else {
        this.shopkeeperSprite.y = Math.sin(time * 0.004) * 1.8;
      }
      gameState.shopkeeperX = sk.x;
      gameState.shopkeeperY = sk.y;

      // Gentle pet wandering
      this.petWanderTimer -= dt;
      if (this.petWanderTimer <= 0) {
        this.petWanderTimer = 3.5 + Math.random() * 4;
        this.petTarget = {
          x: 420 + Math.random() * 210,
          y: 615 + Math.random() * 130,
        };
      }
      const pdx = this.petTarget.x - this.petContainer.x;
      const pdy = this.petTarget.y - this.petContainer.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist > 4) {
        const pstep = Math.min(pdist, 46 * dt);
        this.petContainer.x += (pdx / pdist) * pstep;
        this.petContainer.y += (pdy / pdist) * pstep;
        this.petContainer.setDepth(this.petContainer.y);
        this.petSprite.setFlipX(pdx < -2);
        this.petSprite.y = Math.sin(time * 0.012) * 2.5;
      } else {
        this.petSprite.y = Math.sin(time * 0.0045) * 1.2;
      }
    }

    // Gentle idle bob on blooming flowers & progress bars
    for (const pot of gameState.pots) {
      const vis = this.potVisuals.get(pot.id);
      if (!vis) continue;
      if (pot.stage === 3) {
        if (!isPaused) {
          vis.flowerSprite.setAngle(Math.sin(time * 0.003 + pot.x) * 4);
        }
      } else if (pot.stage === 1 || pot.stage === 2) {
        vis.progressFill.setDisplaySize(Math.max(4, 42 * pot.growthProgress), 4);
      }
      if (vis.fertGlow.visible && !isPaused) {
        vis.fertGlow.setScale(0.92 + Math.sin(time * 0.006 + pot.x) * 0.1);
      }
    }

    // Update customer patience progress bars & low-patience nudge
    for (const vis of this.customerVisuals.values()) {
      const ratio = Phaser.Math.Clamp(vis.order.patience / Math.max(1, vis.order.maxPatience), 0, 1);
      vis.patienceFill.setDisplaySize(Math.max(2, vis.patienceMaxW * ratio), 5);
      const barColor = ratio > 0.5 ? 0x65a30d : ratio > 0.25 ? 0xf59e0b : 0xdc2626;
      vis.patienceFill.setFillStyle(barColor, 1);
      if (ratio < 0.25) {
        vis.urgentIcon.setVisible(true);
        vis.bubble.x = isPaused ? 0 : Math.sin(time * 0.032) * 2.5;
      } else {
        vis.urgentIcon.setVisible(false);
        vis.bubble.x = 0;
      }
    }

    // Natural Day/Night lighting atmosphere
    const t = gameState.timeOfDay;
    let nightAlpha = 0;
    let tintColor = 0xffd2a1;
    if (t < 0.15) {
      // Soft golden morning
      tintColor = 0xffe4b8;
      nightAlpha = (1 - t / 0.15) * 0.12;
    } else if (t > 0.62 && t <= 0.84) {
      // Warm amber sunset
      tintColor = 0xe88b5a;
      nightAlpha = ((t - 0.62) / 0.22) * 0.24;
    } else if (t > 0.84) {
      // Cozy evening twilight
      tintColor = 0x3b3366;
      nightAlpha = 0.24 + ((t - 0.84) / 0.16) * 0.28;
    }
    this.nightOverlay.setFillStyle(tintColor, nightAlpha);

    // Light up any placed floor lamps during sunset & evening
    const lampAlpha = t > 0.6 ? Math.min(0.42, (t - 0.6) * 1.1) : 0;
    for (const vis of this.decorVisuals.values()) {
      if (vis.lampGlow) {
        vis.lampGlow.setAlpha(lampAlpha);
      }
    }
  }
}
