import EventEmitter from 'eventemitter3';
import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import {
  BREEDING_RECIPES,
  COLLECTION_MILESTONES,
  CUSTOMER_ARCHETYPES,
  CUSTOMER_WAIT_SLOTS,
  DECORS,
  FERTILIZER_PRICE,
  FLOWERS,
  HYBRID_FLOWERS,
  KEEPSAKE_DECORS,
  KEEPSAKE_FRONT_SLOTS,
  POT_PRICE,
  POTION_PRICE,
  QUALITY_CONFIG,
  SHOP_UPGRADES,
  SIGNATURE_BOUQUETS,
  WRAPPINGS,
  clampToFloor,
  snapToIsoGrid,
} from './config';
import { createDefaultStoryState, getChapterById, STORY_CHAPTERS, STORY_CHARACTERS } from './story';
import { shopAudio } from './audio';
import { onShopkeeperSpriteReady, renderShopkeeperPortraitUrl } from './shopkeeperAvatar';
import type {
  BouquetQuality,
  CareMode,
  CraftedBouquet,
  CustomerOrder,
  DailyGoal,
  DailyGoalType,
  DaySummary,
  DecorItem,
  DecorType,
  DialogueState,
  FlowerId,
  GameSaveState,
  GameScreen,
  HybridFlowerId,
  KeepsakeDecorType,
  PlacementMode,
  PotItem,
  ShopUpgradeId,
  ShopkeeperConfig,
  StoryChoice,
  StorySaveState,
} from './types';

const SAVE_KEY = 'petal_pots_save_v1';
const DAY_DURATION_SECONDS = 150; // 08:00 -> 20:00

function createDefaultInventory(): Record<FlowerId, number> {
  return {
    daisy: 1,
    bluebell: 1,
    sunflower: 1,
    tulip: 0,
    hydrangea: 0,
    lavender: 0,
    lisianthus: 0,
    rose: 0,
    babys_breath: 0,
    white_camellia: 0,
    lily_of_valley: 0,
    starry_rose: 0,
    golden_tulip: 0,
    moon_lily: 0,
    sun_camellia: 0,
    jade_hyacinth: 0,
    dew_peony: 0,
    stardust_cornflower: 0,
    aurora_lily: 0,
  };
}

function createDefaultUpgrades(): Record<ShopUpgradeId, number> {
  return {
    pot_cap: 0,
    price_boost: 0,
    stamina_cap: 0,
    greenhouse_mist: 0,
    rare_nursery: 0,
  };
}

function createDefaultShopkeeper(): ShopkeeperConfig {
  return {
    name: '小花',
    hairStyle: 'curly',
    hairColor: '#9e5a38',
    outfitStyle: 'sage_apron',
    hatStyle: 'none',
    accessory: 'none',
    petType: 'cat',
  };
}

let uidCounter = 100;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function buildDailyGoalsForDay(day: number): DailyGoal[] {
  const scale = Math.min(3, Math.floor((day - 1) / 2));
  const candidates: Array<() => DailyGoal> = [
    () => ({
      id: nextId('goal'),
      type: 'serve',
      label: `招待 ${2 + scale} 位上门客人`,
      target: 2 + scale,
      progress: 0,
      rewardCoins: 45 + scale * 20,
      rewardFertilizer: 1,
      claimed: false,
    }),
    () => ({
      id: nextId('goal'),
      type: 'coins',
      label: `今日赚取 ${120 + scale * 70} 金币`,
      target: 120 + scale * 70,
      progress: 0,
      rewardCoins: 55 + scale * 25,
      rewardPotions: 1,
      claimed: false,
    }),
    () => ({
      id: nextId('goal'),
      type: 'combo',
      label: `达成 ${2 + Math.min(2, scale)} 连击服务`,
      target: 2 + Math.min(2, scale),
      progress: 0,
      rewardCoins: 60 + scale * 20,
      rewardFertilizer: 1,
      claimed: false,
    }),
    () => ({
      id: nextId('goal'),
      type: 'quality_craft',
      label: `亲手包扎 ${1 + Math.min(2, scale)} 束「精致」或「完美」花束`,
      target: 1 + Math.min(2, scale),
      progress: 0,
      rewardCoins: 50 + scale * 20,
      rewardFertilizer: 1,
      claimed: false,
    }),
    () => ({
      id: nextId('goal'),
      type: 'harvest',
      label: `收获 ${4 + scale * 2} 朵鲜花`,
      target: 4 + scale * 2,
      progress: 0,
      rewardCoins: 40 + scale * 15,
      rewardFertilizer: 1,
      claimed: false,
    }),
    () => ({
      id: nextId('goal'),
      type: 'sell',
      label: `售出 ${2 + scale} 束鲜花`,
      target: 2 + scale,
      progress: 0,
      rewardCoins: 50 + scale * 20,
      claimed: false,
    }),
  ];

  // Pick 3 distinct goals deterministically varied by day
  const picked: DailyGoal[] = [];
  const used = new Set<number>();
  // Always include 'serve' or 'quality_craft' first for core loop engagement
  const firstIdx = day % 2 === 1 ? 0 : 3;
  used.add(firstIdx);
  picked.push(candidates[firstIdx]());

  while (picked.length < 3) {
    const idx = Math.floor(Math.random() * candidates.length);
    if (!used.has(idx)) {
      used.add(idx);
      picked.push(candidates[idx]());
    }
  }
  return picked;
}

function createDefaultSave(): GameSaveState {
  return {
    schemaVersion: 3,
    day: 1,
    level: 1,
    xp: 0,
    coins: 160,
    stamina: 100,
    maxStamina: 100,
    potions: 1,
    fertilizers: 2,
    placementMode: 'grid',
    careMode: 'gentle',
    selectedSeed: 'sunflower',
    shopkeeper: createDefaultShopkeeper(),
    inventory: createDefaultInventory(),
    bouquets: [],
    pots: [
      { id: 'pot_1', x: 355, y: 610, flowerId: 'sunflower', stage: 3, growthProgress: 1, watered: true, fertilized: false },
      { id: 'pot_2', x: 445, y: 685, flowerId: 'daisy', stage: 2, growthProgress: 0.65, watered: false, fertilized: false },
      { id: 'pot_3', x: 295, y: 690, flowerId: 'bluebell', stage: 1, growthProgress: 0.25, watered: false, fertilized: false },
      { id: 'pot_4', x: 385, y: 765, flowerId: null, stage: 0, growthProgress: 0, watered: false, fertilized: false },
    ],
    decors: [
      { id: 'decor_1', type: 'rug', x: 512, y: 640 },
      { id: 'decor_2', type: 'table', x: 512, y: 625 },
    ],
    discoveredFlowers: ['daisy', 'bluebell', 'sunflower'],
    discoveredBouquets: [],
    servedArchetypes: {},
    claimedMilestones: [],
    upgrades: createDefaultUpgrades(),
    dailyGoals: buildDailyGoalsForDay(1),
    bestCombo: 0,
    totalBouquetsSold: 0,
    story: createDefaultStoryState(),
  };
}

export class GameStateManager extends EventEmitter {
  public screen: GameScreen = 'title';
  public manualPaused = false;
  public activeModal: string | null = null;
  public decorateMode = false;
  public fertilizerMode = false;

  public shopkeeperX = 470;
  public shopkeeperY = 580;

  public cameraZoom = 1;
  public cameraTargetZoom = 1;
  public cameraCenterX = 512;
  public cameraCenterY = 535;

  public get isAutoPaused(): boolean {
    return this.activeModal !== null || this.decorateMode;
  }

  public get paused(): boolean {
    return this.manualPaused || this.isAutoPaused;
  }

  public set paused(value: boolean) {
    this.setManualPaused(value);
  }

  public setManualPaused(value: boolean): void {
    const next = Boolean(value);
    if (this.manualPaused === next) return;
    this.manualPaused = next;
    this.emit('pause-changed');
  }

  public toggleManualPause(): boolean {
    this.manualPaused = !this.manualPaused;
    this.emit('pause-changed');
    return this.manualPaused;
  }

  public setActiveModal(modal: string | null): void {
    if (this.activeModal === modal) return;
    this.activeModal = modal;
    this.emit('pause-changed');
  }

  public day = 1;
  public level = 1;
  public xp = 0;
  public coins = 160;
  public stamina = 100;
  public maxStamina = 100;
  public potions = 1;
  public fertilizers = 2;

  public timeOfDay = 0; // 0..1 (08:00 to 20:00)
  public isLastOrderOvertime = false;
  public placementMode: PlacementMode = 'grid';
  public careMode: CareMode = 'gentle';
  public selectedSeed: FlowerId = 'sunflower';

  public shopkeeper: ShopkeeperConfig = createDefaultShopkeeper();
  public shopkeeperPortraitUrl = 'assets/sprites/shopkeeper.png';
  public inventory: Record<FlowerId, number> = createDefaultInventory();
  public bouquets: CraftedBouquet[] = [];
  public pots: PotItem[] = createDefaultSave().pots;
  public decors: DecorItem[] = createDefaultSave().decors;
  public discoveredFlowers: FlowerId[] = ['daisy', 'bluebell', 'sunflower'];
  public discoveredBouquets: string[] = [];
  public servedArchetypes: Record<string, number> = {};
  public claimedMilestones: number[] = [];
  public upgrades: Record<ShopUpgradeId, number> = createDefaultUpgrades();
  public dailyGoals: DailyGoal[] = buildDailyGoalsForDay(1);
  public story: StorySaveState = createDefaultStoryState();

  public combo = 0;
  public maxComboToday = 0;
  public bestCombo = 0;
  public totalBouquetsSold = 0;

  public customers: CustomerOrder[] = [];
  public dialogue: DialogueState = {
    speaker: '主理人 · 小花',
    text: '欢迎来到花瓣与陶盆！点击空花盆种下花种，浇水收获鲜花，在花束工坊亲手包扎招待客人吧～',
    portrait: 'assets/sprites/shopkeeper.png',
  };

  public dayCoinsEarned = 0;
  public dayBonusCoinsEarned = 0;
  public dayBouquetsSold = 0;
  public dayCustomersServed = 0;
  public dayFlowersHarvested = 0;
  public dayRareHarvested = 0;
  public dayPerfectCrafted = 0;
  public dayNewFlowersDiscovered: FlowerId[] = [];
  public pendingDaySummary: DaySummary | null = null;
  public hasSavedGame = false;
  public savedRestMode = false;
  public growthBoostTimer = 0;
  private lowStaminaWarned = false;
  private customerSpawnCooldown = 2.2;
  private unsubAutoSave: (() => void) | null = null;
  private unsubSpriteReady: (() => void) | null = null;

  public async init(): Promise<void> {
    let loaded = await loadState<GameSaveState | null>(SAVE_KEY, null);
    if (!loaded || typeof loaded !== 'object') {
      // Direct localStorage fallback check for local file:// or standalone browser sessions
      try {
        const rawStr = globalThis.localStorage?.getItem(SAVE_KEY);
        if (rawStr) {
          const parsed = JSON.parse(rawStr);
          if (parsed && typeof parsed === 'object') {
            loaded = parsed as GameSaveState;
          }
        }
      } catch {
        // ignore storage errors in restricted iframes
      }
    }
    if (loaded && typeof loaded === 'object') {
      this.hasSavedGame = true;
      this.hydrate(loaded);
    } else {
      this.hasSavedGame = false;
      this.hydrate(createDefaultSave());
    }
    this.refreshShopkeeperPortrait();
    this.unsubSpriteReady = onShopkeeperSpriteReady(() => {
      this.refreshShopkeeperPortrait();
      this.emit('dialogue-changed', this.dialogue);
      this.emit('state-changed');
    });
    this.unsubAutoSave = registerAutoSave(
      () => {
        if (!this.hasSavedGame && this.screen === 'title') return undefined;
        return { [SAVE_KEY]: this.serialize() };
      },
      {
        intervalMs: 12000,
      }
    );
    this.emit('state-changed');
  }

  public dispose(): void {
    this.unsubAutoSave?.();
    this.unsubAutoSave = null;
    this.unsubSpriteReady?.();
    this.unsubSpriteReady = null;
  }

  public refreshShopkeeperPortrait(): void {
    try {
      this.shopkeeperPortraitUrl = renderShopkeeperPortraitUrl(this.shopkeeper);
      if (this.dialogue.speaker.startsWith('主理人')) {
        this.dialogue.portrait = this.shopkeeperPortraitUrl;
      }
    } catch {
      this.shopkeeperPortraitUrl = 'assets/sprites/shopkeeper.png';
    }
  }

  private hydrate(raw: Partial<GameSaveState> | null): void {
    const def = createDefaultSave();
    if (!raw || typeof raw !== 'object') return;
    this.day = Number.isFinite(raw.day) && (raw.day as number) >= 1 ? (raw.day as number) : def.day;
    this.level = Number.isFinite(raw.level) && (raw.level as number) >= 1 ? (raw.level as number) : def.level;
    this.xp = Number.isFinite(raw.xp) && (raw.xp as number) >= 0 ? (raw.xp as number) : def.xp;
    this.coins = Number.isFinite(raw.coins) && (raw.coins as number) >= 0 ? (raw.coins as number) : def.coins;
    this.maxStamina = Number.isFinite(raw.maxStamina) && (raw.maxStamina as number) >= 50 ? (raw.maxStamina as number) : def.maxStamina;
    this.stamina = Number.isFinite(raw.stamina) ? Math.max(20, Math.min(this.maxStamina, raw.stamina as number)) : this.maxStamina;
    this.potions = Number.isFinite(raw.potions) && (raw.potions as number) >= 0 ? (raw.potions as number) : def.potions;
    this.fertilizers = Number.isFinite(raw.fertilizers) && (raw.fertilizers as number) >= 0 ? (raw.fertilizers as number) : def.fertilizers;
    this.placementMode = raw.placementMode === 'free' ? 'free' : 'grid';
    this.careMode = raw.careMode === 'quick' ? 'quick' : 'gentle';
    this.selectedSeed = raw.selectedSeed && FLOWERS[raw.selectedSeed] ? raw.selectedSeed : def.selectedSeed;

    if (raw.shopkeeper && typeof raw.shopkeeper === 'object') {
      const sk = raw.shopkeeper;
      this.shopkeeper = {
        ...createDefaultShopkeeper(),
        name: typeof sk.name === 'string' && sk.name.trim() ? sk.name.trim() : '小花',
        hairStyle: sk.hairStyle ?? 'curly',
        hairColor: sk.hairColor ?? '#9e5a38',
        outfitStyle: sk.outfitStyle ?? 'sage_apron',
        hatStyle: sk.hatStyle ?? 'none',
        accessory: sk.accessory ?? 'none',
        petType: sk.petType ?? 'cat',
      };
    }

    if (raw.inventory && typeof raw.inventory === 'object') {
      this.inventory = { ...createDefaultInventory(), ...raw.inventory };
    }
    if (Array.isArray(raw.bouquets)) {
      this.bouquets = raw.bouquets.slice(0, 14).map((b) => ({
        ...b,
        quality: b.quality ?? 'normal',
      }));
    }
    if (Array.isArray(raw.pots) && raw.pots.length > 0) {
      this.pots = raw.pots.map((p) => ({
        ...p,
        fertilized: Boolean(p.fertilized),
        ...clampToFloor(Number.isFinite(p.x) ? p.x : 440, Number.isFinite(p.y) ? p.y : 640),
      }));
    }
    if (Array.isArray(raw.decors)) {
      this.decors = raw.decors
        .filter((d) => DECORS[d.type])
        .map((d) => ({
          ...d,
          ...clampToFloor(Number.isFinite(d.x) ? d.x : 512, Number.isFinite(d.y) ? d.y : 640),
        }));
    }
    if (Array.isArray(raw.discoveredFlowers)) {
      this.discoveredFlowers = Array.from(new Set(raw.discoveredFlowers.filter((f) => Boolean(FLOWERS[f]))));
    }
    if (Array.isArray(raw.discoveredBouquets)) {
      this.discoveredBouquets = Array.from(new Set(raw.discoveredBouquets.filter((b) => typeof b === 'string')));
    }
    if (raw.servedArchetypes && typeof raw.servedArchetypes === 'object') {
      this.servedArchetypes = { ...raw.servedArchetypes };
    }
    if (Array.isArray(raw.claimedMilestones)) {
      this.claimedMilestones = raw.claimedMilestones.filter((n) => Number.isFinite(n));
    }
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      this.upgrades = { ...createDefaultUpgrades(), ...raw.upgrades };
    }
    if (Array.isArray(raw.dailyGoals) && raw.dailyGoals.length > 0) {
      this.dailyGoals = raw.dailyGoals;
    } else {
      this.dailyGoals = buildDailyGoalsForDay(this.day);
    }
    if (raw.story && typeof raw.story === 'object') {
      const defStory = createDefaultStoryState();
      this.story = {
        affinities: { ...defStory.affinities, ...(raw.story.affinities ?? {}) },
        completedChapters: { ...(raw.story.completedChapters ?? {}) },
        flags: Array.isArray(raw.story.flags) ? [...raw.story.flags] : [],
        keepsakes: Array.isArray(raw.story.keepsakes) ? [...raw.story.keepsakes] : [],
        pendingChapterIds: Array.isArray(raw.story.pendingChapterIds) ? [...raw.story.pendingChapterIds] : [],
        pendingStoryOrders: Array.isArray(raw.story.pendingStoryOrders) ? [...raw.story.pendingStoryOrders] : [],
        completedStoryOrderIds: Array.isArray(raw.story.completedStoryOrderIds)
          ? [...raw.story.completedStoryOrderIds]
          : [],
      };
    } else {
      this.story = createDefaultStoryState();
    }
    this.bestCombo = Number.isFinite(raw.bestCombo) ? (raw.bestCombo as number) : 0;
    this.totalBouquetsSold = Number.isFinite(raw.totalBouquetsSold) ? (raw.totalBouquetsSold as number) : 0;
    this.dialogue.speaker = `主理人 · ${this.shopkeeper.name}`;
  }

  public serialize(): GameSaveState {
    return {
      schemaVersion: 3,
      day: this.day,
      level: this.level,
      xp: this.xp,
      coins: this.coins,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
      potions: this.potions,
      fertilizers: this.fertilizers,
      placementMode: this.placementMode,
      careMode: this.careMode,
      selectedSeed: this.selectedSeed,
      shopkeeper: { ...this.shopkeeper },
      inventory: { ...this.inventory },
      bouquets: this.bouquets.map((b) => ({ ...b })),
      pots: this.pots.map((p) => ({ ...p })),
      decors: this.decors.map((d) => ({ ...d })),
      discoveredFlowers: [...this.discoveredFlowers],
      discoveredBouquets: [...this.discoveredBouquets],
      servedArchetypes: { ...this.servedArchetypes },
      claimedMilestones: [...this.claimedMilestones],
      upgrades: { ...this.upgrades },
      dailyGoals: this.dailyGoals.map((g) => ({ ...g })),
      bestCombo: this.bestCombo,
      totalBouquetsSold: this.totalBouquetsSold,
      story: {
        affinities: { ...this.story.affinities },
        completedChapters: { ...this.story.completedChapters },
        flags: [...this.story.flags],
        keepsakes: this.story.keepsakes.map((k) => ({ ...k })),
        pendingChapterIds: [...this.story.pendingChapterIds],
        pendingStoryOrders: this.story.pendingStoryOrders.map((o) => ({ ...o, flowers: [...o.flowers] })),
        completedStoryOrderIds: [...this.story.completedStoryOrderIds],
      },
    };
  }

  public async saveNow(): Promise<void> {
    const payload = this.serialize();
    this.hasSavedGame = true;
    try {
      globalThis.localStorage?.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // ignore SecurityError or quota issues in restricted iframes
    }
    try {
      await saveState(SAVE_KEY, payload);
    } catch {
      // ignore host storage errors so UI flows never hang
    }
  }

  public saveSoon(): void {
    void this.saveNow();
  }

  public async resetNewGame(): Promise<void> {
    try {
      globalThis.localStorage?.removeItem(SAVE_KEY);
    } catch {
      // ignore storage errors in restricted iframes
    }
    await deleteState(SAVE_KEY);
    this.hydrate(createDefaultSave());
    this.timeOfDay = 0;
    this.manualPaused = false;
    this.isLastOrderOvertime = false;
    this.decorateMode = false;
    this.fertilizerMode = false;
    this.combo = 0;
    this.maxComboToday = 0;
    this.dayCoinsEarned = 0;
    this.dayBonusCoinsEarned = 0;
    this.dayBouquetsSold = 0;
    this.dayCustomersServed = 0;
    this.dayFlowersHarvested = 0;
    this.dayRareHarvested = 0;
    this.dayPerfectCrafted = 0;
    this.dayNewFlowersDiscovered = [];
    this.pendingDaySummary = null;
    this.customers = [];
    this.customerSpawnCooldown = 2.0;
    this.lowStaminaWarned = false;
    this.growthBoostTimer = 0;
    this.hasSavedGame = false;
    this.savedRestMode = false;
    this.refreshShopkeeperPortrait();
    this.emit('pots-changed');
    this.emit('decors-changed');
    this.emit('customers-changed');
    this.emit('shopkeeper-changed');
    this.emit('pause-changed');
    this.emit('state-changed');
    this.startGame();
  }

  public getXpToNext(): number {
    return 60 + (this.level - 1) * 45;
  }

  public getMaxPots(): number {
    return 8 + (this.upgrades.pot_cap ?? 0) * 2;
  }

  public getUpgradePriceBonusPct(): number {
    const map = [0, 12, 24, 38, 55];
    return map[Math.min(map.length - 1, this.upgrades.price_boost ?? 0)];
  }

  public getCharmBonusPct(): number {
    let bonusPct = 0;
    for (const d of this.decors) {
      bonusPct += DECORS[d.type]?.charmBonus ?? 0;
    }
    return Math.min(bonusPct, 80);
  }

  public getCharmMultiplier(): number {
    return 1 + (this.getCharmBonusPct() + this.getUpgradePriceBonusPct()) / 100;
  }

  public getGrowthMultiplier(): number {
    const map = [1, 1.15, 1.3, 1.45];
    return map[Math.min(map.length - 1, this.upgrades.greenhouse_mist ?? 0)];
  }

  public getPatienceMultiplier(): number {
    const map = [1, 1.18, 1.35, 1.55];
    return map[Math.min(map.length - 1, this.upgrades.greenhouse_mist ?? 0)];
  }

  public getRareChanceBonus(): number {
    const map = [0, 0.15, 0.3, 0.45];
    return map[Math.min(map.length - 1, this.upgrades.rare_nursery ?? 0)];
  }

  public canPlantRareSeeds(): boolean {
    return (this.upgrades.rare_nursery ?? 0) >= 1;
  }

  public getComboBonusPct(): number {
    if (this.combo <= 1) return 0;
    return Math.min(60, (this.combo - 1) * 10);
  }

  public getClaimableGoalCount(): number {
    return this.dailyGoals.filter((g) => !g.claimed && g.progress >= g.target).length;
  }

  public getClaimableMilestoneCount(): number {
    return COLLECTION_MILESTONES.filter(
      (m) => this.discoveredFlowers.length >= m.count && !this.claimedMilestones.includes(m.count)
    ).length;
  }

  public hasLamp(): boolean {
    return this.decors.some((d) => Boolean(DECORS[d.type]?.emitsWarmGlow));
  }

  public hasUnlockedKeepsake(keepsakeId: KeepsakeDecorType): boolean {
    return this.story.keepsakes.some((k) => k.id === keepsakeId);
  }

  public isKeepsakePlaced(keepsakeId: KeepsakeDecorType): boolean {
    return this.decors.some((d) => d.type === keepsakeId);
  }

  public getPlacedKeepsakeCount(): number {
    return this.decors.filter((d) => Boolean(DECORS[d.type]?.isKeepsake)).length;
  }

  public getUnplacedKeepsakeCount(): number {
    return this.story.keepsakes.filter((k) => {
      const id = k.id as KeepsakeDecorType;
      return Boolean(KEEPSAKE_DECORS[id]) && !this.isKeepsakePlaced(id);
    }).length;
  }

  public startGame(): void {
    shopAudio.unlockAndStartBgm();
    shopAudio.playTap();
    this.screen = 'playing';
    this.savedRestMode = false;
    this.manualPaused = false;
    this.decorateMode = false;
    this.pendingDaySummary = null;
    if (this.customers.length === 0) {
      this.customerSpawnCooldown = 1.6;
    }
    const greeting =
      this.day > 1
        ? `早安！欢迎回到第 ${this.day} 天营业，今日目标已就绪，用心照料每一盆花招待客人吧～`
        : '新的一天开始啦！点击陶盆种植或浇水，相邻种不同花朵或撒「培育肥」还能培育稀有品种哦～';
    this.setDialogue(`主理人 · ${this.shopkeeper.name}`, greeting, this.shopkeeperPortraitUrl);
    this.emit('pause-changed');
    this.emit('game-started');
    this.emit('state-changed');
    this.saveSoon();
  }

  public setDialogue(speaker: string, text: string, portrait: string, customerId?: string): void {
    this.dialogue = { speaker, text, portrait, customerId };
    this.emit('dialogue-changed', this.dialogue);
  }

  public toast(message: string): void {
    this.emit('toast', message);
  }

  private recordGoalProgress(type: DailyGoalType, deltaOrVal: number, isAbsoluteMax = false): void {
    let newlyCompleted: DailyGoal | null = null;
    for (const g of this.dailyGoals) {
      if (g.type !== type || g.claimed) continue;
      const wasDone = g.progress >= g.target;
      g.progress = isAbsoluteMax ? Math.max(g.progress, deltaOrVal) : Math.min(g.target, g.progress + deltaOrVal);
      if (!wasDone && g.progress >= g.target) {
        newlyCompleted = g;
      }
    }
    if (newlyCompleted) {
      shopAudio.playPerfect();
      this.toast(`🎯 每日目标完成：「${newlyCompleted.label}」！快去「目标」领奖～`);
    }
  }

  public claimDailyGoal(goalId: string): boolean {
    const goal = this.dailyGoals.find((g) => g.id === goalId);
    if (!goal || goal.claimed || goal.progress < goal.target) return false;
    goal.claimed = true;
    this.coins += goal.rewardCoins;
    const extras: string[] = [`+${goal.rewardCoins}🪙`];
    if (goal.rewardFertilizer) {
      this.fertilizers += goal.rewardFertilizer;
      extras.push(`+${goal.rewardFertilizer}培育肥`);
    }
    if (goal.rewardPotions) {
      this.potions += goal.rewardPotions;
      extras.push(`+${goal.rewardPotions}药水`);
    }
    shopAudio.playCoin();
    this.toast(`🎁 已领取目标奖励：${extras.join(' ')}`);
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public claimCollectionMilestone(count: number): boolean {
    const m = COLLECTION_MILESTONES.find((x) => x.count === count);
    if (!m || this.claimedMilestones.includes(count) || this.discoveredFlowers.length < count) return false;
    this.claimedMilestones.push(count);
    this.coins += m.rewardCoins;
    this.fertilizers += m.rewardFertilizer;
    if (m.rewardPotions) this.potions += m.rewardPotions;
    shopAudio.playUpgrade();
    this.toast(`🏆 领取图鉴奖励「${m.title}」：+${m.rewardCoins}🪙 +${m.rewardFertilizer}培育肥！`);
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  private resolveBloomMutation(pot: PotItem): HybridFlowerId | null {
    if (!pot.flowerId || FLOWERS[pot.flowerId].rarity !== 'common') return null;

    // 1. Check adjacent pots (within 135px) for breeding pairs
    const neighborFlowers = new Set<FlowerId>();
    for (const other of this.pots) {
      if (other.id === pot.id || !other.flowerId || other.stage === 0) continue;
      if (Math.hypot(other.x - pot.x, other.y - pot.y) <= 135) {
        neighborFlowers.add(other.flowerId);
      }
    }

    const matchingRecipes: HybridFlowerId[] = [];
    for (const r of BREEDING_RECIPES) {
      const [p1, p2] = r.parents;
      if ((pot.flowerId === p1 && neighborFlowers.has(p2)) || (pot.flowerId === p2 && neighborFlowers.has(p1))) {
        matchingRecipes.push(r.result);
      }
    }

    const baseBonus = this.getRareChanceBonus() + (this.careMode === 'gentle' ? 0.12 : 0);

    if (matchingRecipes.length > 0) {
      const picked = matchingRecipes[Math.floor(Math.random() * matchingRecipes.length)];
      const rarityPenalty = FLOWERS[picked].rarity === 'mythic' ? -0.08 : FLOWERS[picked].rarity === 'uncommon' ? 0.08 : 0;
      const chance = Math.min(0.95, Math.max(0.18, 0.34 + rarityPenalty + baseBonus + (pot.fertilized ? 0.45 : 0)));
      if (Math.random() < chance) {
        return picked;
      }
    }

    // 2. Solo mutation with magic fertilizer
    const soloMatches = BREEDING_RECIPES.filter((r) => r.parents.includes(pot.flowerId as any)).map((r) => r.result);
    if (soloMatches.length > 0 && pot.fertilized) {
      const soloChance = Math.min(0.84, 0.48 + baseBonus);
      if (Math.random() < soloChance) {
        return soloMatches[Math.floor(Math.random() * soloMatches.length)];
      }
    }

    return null;
  }

  private finishPotBloom(pot: PotItem): boolean {
    pot.stage = 3;
    pot.watered = true;
    const mutated = this.resolveBloomMutation(pot);
    pot.fertilized = false;
    if (mutated) {
      pot.flowerId = mutated;
      shopAudio.playRareBloom();
      const tierLabel =
        FLOWERS[mutated].rarity === 'mythic'
          ? '传说级变异'
          : FLOWERS[mutated].rarity === 'uncommon'
            ? '珍稀变异'
            : '稀有变异';
      this.toast(`🌟 ${tierLabel}！陶盆里绽放出了「${FLOWERS[mutated].name}」！`);
      this.emit('rare-mutated', { pot, flowerId: mutated });
      return true;
    }
    return false;
  }

  public step(dt: number): void {
    if (this.screen !== 'playing' || this.pendingDaySummary || this.paused) return;

    // 1. Grow planted pots
    let potVisualChanged = false;
    const boostMult = this.growthBoostTimer > 0 ? 1.85 : 1.0;
    const careMult = this.careMode === 'quick' ? 1.25 : 1.0;
    const upgradeMult = this.getGrowthMultiplier();

    for (const pot of this.pots) {
      if (!pot.flowerId || pot.stage === 0 || pot.stage === 3) continue;
      const cfg = FLOWERS[pot.flowerId];
      const waterBonus = pot.watered ? 1.55 : 0.45;
      const fertBonus = pot.fertilized ? 1.35 : 1.0;
      const prevStage = pot.stage;
      pot.growthProgress = Math.min(
        1,
        pot.growthProgress + (dt / cfg.growthSeconds) * waterBonus * boostMult * careMult * upgradeMult * fertBonus
      );

      if (pot.growthProgress >= 1) {
        this.finishPotBloom(pot);
      } else if (pot.growthProgress >= 0.5) {
        pot.stage = 2;
      } else {
        pot.stage = 1;
      }
      if (pot.stage !== prevStage) {
        potVisualChanged = true;
      }
    }

    if (potVisualChanged) {
      this.emit('pots-changed');
    }

    // 2. Advance natural day/night cycle
    this.timeOfDay = Math.min(1, this.timeOfDay + dt / DAY_DURATION_SECONDS);
    if (this.growthBoostTimer > 0) {
      this.growthBoostTimer = Math.max(0, this.growthBoostTimer - dt);
    }

    // 3. Customer spawning & differentiated patience decay
    if (this.customers.length < 2 && this.timeOfDay < 0.9 && !this.isLastOrderOvertime) {
      this.customerSpawnCooldown -= dt;
      if (this.customerSpawnCooldown <= 0) {
        this.spawnCustomer();
        this.customerSpawnCooldown = 14 + Math.random() * 8;
      }
    }

    let customersChanged = false;
    let customerLeftByPatience = false;
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const decay = Number.isFinite(c.patienceDecayRate) ? c.patienceDecayRate : 1.0;
      c.patience -= dt * decay;
      if (c.patience <= 0) {
        this.customers.splice(i, 1);
        customersChanged = true;
        customerLeftByPatience = true;
        const hadCombo = this.combo > 0;
        this.combo = 0;
        shopAudio.playWarning();
        this.toast(
          hadCombo
            ? `💨 ${c.customerName} 耐心耗尽离开啦，连击中断了～`
            : `${c.customerName} 等了一会儿，挥手离开啦～`
        );
        this.emit('state-changed');
      }
    }
    if (customersChanged) {
      this.emit('customers-changed');
    }

    // 4. Check natural nightfall closing (must finish last order before clocking out)
    if (this.timeOfDay >= 1) {
      if (this.customers.length > 0) {
        if (!this.isLastOrderOvertime) {
          this.isLastOrderOvertime = true;
          shopAudio.playBell();
          this.toast('🌙 已到打烊时间，完成最后一单即可下班！');
          this.setDialogue(
            `主理人 · ${this.shopkeeper.name}`,
            `已经 20:00 打烊时间啦！门口已挂上停止接单牌，招待完最后 ${this.customers.length} 位客人就可以安心下班啦～`,
            this.shopkeeperPortraitUrl
          );
          this.emit('state-changed');
        }
      } else {
        const reason = this.isLastOrderOvertime
          ? customerLeftByPatience
            ? '最后一位客人挥手离开啦，夜幕低垂，小花店今日打烊休息～'
            : '最后一单已圆满完成！夜幕低垂，温暖的小花店安心下班啦～'
          : '夜幕降临，温暖的小花店圆满结束今日营业！';
        this.closeDay(false, reason);
      }
    }

    this.emit('tick');
  }

  private consumeStamina(baseCost: number): boolean {
    let cost = baseCost;
    if (this.timeOfDay > 0.72 && this.hasLamp()) {
      cost = Math.max(1, cost - 1);
    }
    this.stamina = Math.max(0, this.stamina - cost);

    if (this.stamina <= 25 && this.stamina > 0 && !this.lowStaminaWarned) {
      this.lowStaminaWarned = true;
      shopAudio.playWarning();
      this.toast('⚠️ 体力偏低！可点击右上角「药水」恢复体力～');
      this.setDialogue(
        `主理人 · ${this.shopkeeper.name}`,
        '呼……有点累啦，体力快不足了！要不要喝一瓶魔法蜂蜜药水恢复精神呢？',
        this.shopkeeperPortraitUrl
      );
    }

    this.emit('state-changed');

    if (this.stamina <= 0) {
      this.closeDay(true, '体力耗尽啦！小店只好提前打烊休息，明天记得常备魔法药水哦～');
      return false;
    }
    return true;
  }

  public toggleFertilizerMode(): void {
    if (!this.fertilizerMode && this.fertilizers <= 0) {
      shopAudio.playWarning();
      this.toast('背包里没有魔法培育肥啦，可在「药水屋」购买哦～');
      return;
    }
    this.fertilizerMode = !this.fertilizerMode;
    shopAudio.playTap();
    if (this.fertilizerMode) {
      this.toast('✨ 已拿起「魔法培育肥」，点击成长中的花盆即可撒肥提高稀有变异率！');
    }
    this.emit('state-changed');
  }

  public interactWithPot(potId: string): { action: string; x: number; y: number; text: string } | null {
    if (this.paused) {
      shopAudio.playWarning();
      this.toast('⏸ 游戏已暂停，无法照料花盆');
      return null;
    }

    const pot = this.pots.find((p) => p.id === potId);
    if (!pot) return null;

    // If holding magic fertilizer and clicking a growing pot
    if (this.fertilizerMode && (pot.stage === 1 || pot.stage === 2)) {
      if (pot.fertilized) {
        this.toast('这盆花已经撒过魔法培育肥啦！');
        return null;
      }
      if (this.fertilizers <= 0) {
        this.fertilizerMode = false;
        this.toast('魔法培育肥用完啦！');
        this.emit('state-changed');
        return null;
      }
      this.fertilizers -= 1;
      pot.fertilized = true;
      if (this.fertilizers <= 0) {
        this.fertilizerMode = false;
      }
      shopAudio.playPotion();
      this.emit('pots-changed');
      this.emit('state-changed');
      this.saveSoon();
      return { action: 'fertilize', x: pot.x, y: pot.y, text: '✨ 撒上培育肥!' };
    }

    if (pot.stage === 0) {
      // Plant selected seed
      const cfg = FLOWERS[this.selectedSeed];
      if (cfg.rarity !== 'common' && !this.canPlantRareSeeds()) {
        shopAudio.playWarning();
        this.toast('升级「稀有育种温室 Lv.1」后才能直接种植杂交珍稀/稀有花种哦！');
        return null;
      }
      if (this.coins < cfg.seedCost) {
        shopAudio.playWarning();
        this.toast(`金币不足！购买「${cfg.name}」种子需要 ${cfg.seedCost} 金币`);
        return null;
      }
      this.coins -= cfg.seedCost;
      pot.flowerId = cfg.id;
      pot.stage = 1;
      pot.growthProgress = 0.08;
      pot.watered = false;
      pot.fertilized = false;
      shopAudio.playPlant();
      this.consumeStamina(this.careMode === 'gentle' ? 3 : 4);
      this.emit('pots-changed');
      this.emit('state-changed');
      this.saveSoon();
      return { action: 'plant', x: pot.x, y: pot.y, text: `种下 ${cfg.name}` };
    }

    if (pot.stage === 1 || pot.stage === 2) {
      // Water / care
      const tiredMult = this.stamina <= 15 ? 0.65 : 1.0;
      const boost = (this.careMode === 'quick' ? 0.42 : 0.34) * tiredMult;
      pot.watered = true;
      pot.growthProgress = Math.min(1, pot.growthProgress + boost);
      let mutated = false;
      let bloomed = false;
      if (pot.growthProgress >= 1) {
        bloomed = true;
        mutated = this.finishPotBloom(pot);
      } else if (pot.growthProgress >= 0.5) {
        pot.stage = 2;
      }
      shopAudio.playWater();
      this.consumeStamina(this.careMode === 'gentle' ? 4 : 6);
      this.emit('pots-changed');
      this.emit('state-changed');
      const tip = mutated
        ? `🌟 变异：${FLOWERS[pot.flowerId!].name}！`
        : this.stamina <= 15
          ? '疲惫浇水...'
          : bloomed
            ? '盛开啦！✨'
            : '浇水 +成长';
      return { action: 'water', x: pot.x, y: pot.y, text: tip };
    }

    if (pot.stage === 3 && pot.flowerId) {
      // Harvest!
      const flowerId = pot.flowerId;
      const cfg = FLOWERS[flowerId];
      const qty = this.careMode === 'gentle' && Math.random() < 0.25 ? 2 : 1;
      this.inventory[flowerId] = (this.inventory[flowerId] ?? 0) + qty;
      this.dayFlowersHarvested += qty;
      const isNew = !this.discoveredFlowers.includes(flowerId);
      if (isNew) {
        this.discoveredFlowers.push(flowerId);
        if (!this.dayNewFlowersDiscovered.includes(flowerId)) {
          this.dayNewFlowersDiscovered.push(flowerId);
        }
        this.toast(`📖 图鉴解锁新品种：「${cfg.name}」！`);
      }
      if (cfg.rarity !== 'common') {
        this.dayRareHarvested += qty;
      }
      pot.flowerId = null;
      pot.stage = 0;
      pot.growthProgress = 0;
      pot.watered = false;
      pot.fertilized = false;
      this.addXp(cfg.rarity === 'mythic' ? 24 : cfg.rarity === 'rare' ? 14 : cfg.rarity === 'uncommon' ? 10 : 6);
      this.recordGoalProgress('harvest', qty);
      shopAudio.playHarvest();
      this.consumeStamina(2);
      if (isNew) {
        this.evaluateStoryTriggers(true);
      }
      this.emit('pots-changed');
      this.emit('state-changed');
      this.saveSoon();
      return { action: 'harvest', x: pot.x, y: pot.y, text: `收获 ${cfg.name} ×${qty}` };
    }

    return null;
  }

  public movePot(potId: string, rawX: number, rawY: number): { x: number; y: number } | null {
    const pot = this.pots.find((p) => p.id === potId);
    if (!pot) return null;
    const pos = this.placementMode === 'grid' ? snapToIsoGrid(rawX, rawY) : clampToFloor(rawX, rawY);
    pot.x = pos.x;
    pot.y = pos.y;
    this.saveSoon();
    return pos;
  }

  public moveDecor(decorId: string, rawX: number, rawY: number): { x: number; y: number } | null {
    const decor = this.decors.find((d) => d.id === decorId);
    if (!decor) return null;
    const pos = this.placementMode === 'grid' ? snapToIsoGrid(rawX, rawY) : clampToFloor(rawX, rawY);
    decor.x = pos.x;
    decor.y = pos.y;
    this.saveSoon();
    return pos;
  }

  public hasFlowersInInventory(flowerIds: FlowerId[]): boolean {
    const counts: Partial<Record<FlowerId, number>> = {};
    for (const f of flowerIds) {
      counts[f] = (counts[f] ?? 0) + 1;
    }
    return Object.entries(counts).every(([fid, needed]) => (this.inventory[fid as FlowerId] ?? 0) >= (needed ?? 0));
  }

  public findSignatureBouquet(flowerIds: FlowerId[]) {
    const sorted = [...flowerIds].sort();
    return SIGNATURE_BOUQUETS.find((sig) => {
      const req = [...sig.flowers].sort();
      return req.length === sorted.length && req.every((f, i) => f === sorted[i]);
    });
  }

  public craftBouquet(flowerIds: FlowerId[], wrapId: string, quality: BouquetQuality = 'normal'): CraftedBouquet | null {
    if (flowerIds.length === 0 || flowerIds.length > 3) return null;

    if (!this.hasFlowersInInventory(flowerIds)) {
      shopAudio.playWarning();
      this.toast('鲜花数量不足，快去采收对应的鲜花吧！');
      return null;
    }

    for (const f of flowerIds) {
      this.inventory[f] -= 1;
    }

    const wrap = WRAPPINGS.find((w) => w.id === wrapId) ?? WRAPPINGS[0];
    const qCfg = QUALITY_CONFIG[quality];
    const sig = this.findSignatureBouquet(flowerIds);
    const sigMult = sig ? 1 + sig.bonusPct / 100 : 1.0;
    const baseVal = flowerIds.reduce((sum, f) => sum + FLOWERS[f].baseValue, 0) + wrap.bonus;
    const names = Array.from(new Set(flowerIds.map((f) => FLOWERS[f].name)));
    const bouquet: CraftedBouquet = {
      id: nextId('bq'),
      flowers: [...flowerIds],
      wrapId: wrap.id,
      wrapName: wrap.name,
      name: sig ? `「${sig.name}」` : `${names.join('·')}花束`,
      value: Math.round(baseVal * qCfg.valueMult * sigMult * this.getCharmMultiplier()),
      quality,
      signatureId: sig?.id,
    };

    if (sig && !this.discoveredBouquets.includes(sig.id)) {
      this.discoveredBouquets.push(sig.id);
      this.toast(`📖 解锁招牌花束图鉴：「${sig.name}」（售价 +${sig.bonusPct}%）！`);
    } else {
      this.toast(`💐 包扎完成：[${qCfg.label}] ${bouquet.name}！`);
    }

    this.bouquets.push(bouquet);
    if (quality === 'perfect') {
      this.dayPerfectCrafted += 1;
      shopAudio.playPerfect();
    } else {
      shopAudio.playCraft();
    }
    if (quality === 'exquisite' || quality === 'perfect') {
      this.recordGoalProgress('quality_craft', 1);
    }
    this.addXp(10 + qCfg.xpBonus + (sig ? 6 : 0));
    this.consumeStamina(6);
    this.emit('state-changed');
    this.saveSoon();
    return bouquet;
  }

  public matchesOrder(bouquet: CraftedBouquet, order: CustomerOrder): boolean {
    const req = [...order.requestedFlowers].sort();
    const got = [...bouquet.flowers].sort();
    if (req.length !== got.length) return false;
    return req.every((f, idx) => f === got[idx]);
  }

  public findMatchingBouquet(order: CustomerOrder): CraftedBouquet | undefined {
    // Prefer highest quality matching bouquet
    const qualityRank: Record<BouquetQuality, number> = { perfect: 3, exquisite: 2, normal: 1 };
    const matches = this.bouquets.filter((b) => this.matchesOrder(b, order));
    matches.sort((a, b) => qualityRank[b.quality] - qualityRank[a.quality]);
    return matches[0];
  }

  public canQuickCraftForOrder(order: CustomerOrder): boolean {
    return this.hasFlowersInInventory(order.requestedFlowers);
  }

  public serveCustomer(customerId: string, bouquetId?: string): boolean {
    const idx = this.customers.findIndex((c) => c.id === customerId);
    if (idx === -1) return false;
    const order = this.customers[idx];

    let bouquetIdx = -1;
    if (bouquetId) {
      bouquetIdx = this.bouquets.findIndex((b) => b.id === bouquetId);
    } else {
      const best = this.findMatchingBouquet(order);
      if (best) bouquetIdx = this.bouquets.findIndex((b) => b.id === best.id);
    }

    if (bouquetIdx === -1) {
      shopAudio.playWarning();
      this.toast('还没有匹配的花束哦，快去「花束工坊」包扎吧！');
      return false;
    }

    const bouquet = this.bouquets[bouquetIdx];
    const isExact = this.matchesOrder(bouquet, order);
    const qCfg = QUALITY_CONFIG[bouquet.quality ?? 'normal'];

    // Update combo
    if (isExact) {
      this.combo += 1;
      this.maxComboToday = Math.max(this.maxComboToday, this.combo);
      this.bestCombo = Math.max(this.bestCombo, this.combo);
    } else {
      this.combo = 0;
    }

    const comboMult = 1 + this.getComboBonusPct() / 100;
    const patienceRatio = order.patience / Math.max(1, order.maxPatience);
    const speedTipMult = patienceRatio >= 0.5 ? order.fastTipMult : 1.0;
    const qualityMult = isExact ? 1 + qCfg.tipBonus : 1.0;

    const baseEarned = isExact ? order.rewardCoins : Math.round(bouquet.value * 0.8);
    const earned = Math.round(baseEarned * this.getCharmMultiplier() * qualityMult * comboMult * speedTipMult);
    const bonusCoins = Math.max(0, earned - baseEarned);

    this.bouquets.splice(bouquetIdx, 1);
    this.customers.splice(idx, 1);
    this.coins += earned;
    this.dayCoinsEarned += earned;
    this.dayBonusCoinsEarned += bonusCoins;
    this.dayBouquetsSold += 1;
    this.dayCustomersServed += 1;
    this.totalBouquetsSold += 1;
    this.servedArchetypes[order.archetypeId] = (this.servedArchetypes[order.archetypeId] ?? 0) + 1;
    this.addXp((isExact ? order.rewardXp : 10) + qCfg.xpBonus);

    // Story character affinity & story order completion
    if (order.storyCharId) {
      const bonusAff = order.isStoryOrder ? 14 : 6;
      this.story.affinities[order.storyCharId] = Math.min(100, (this.story.affinities[order.storyCharId] ?? 0) + bonusAff);
    }
    if (order.isStoryOrder && order.storyOrderId) {
      this.story.pendingStoryOrders = this.story.pendingStoryOrders.filter((o) => o.id !== order.storyOrderId);
      if (!this.story.completedStoryOrderIds.includes(order.storyOrderId)) {
        this.story.completedStoryOrderIds.push(order.storyOrderId);
      }
    }

    // Update daily goals
    this.recordGoalProgress('serve', 1);
    this.recordGoalProgress('sell', 1);
    this.recordGoalProgress('coins', earned);
    if (this.combo > 0) {
      this.recordGoalProgress('combo', this.combo, true);
    }

    if (this.combo >= 2) {
      shopAudio.playCombo(this.combo);
    } else {
      shopAudio.playCoin();
    }

    this.consumeStamina(4);

    const bonusTags: string[] = [];
    if (bouquet.quality !== 'normal') bonusTags.push(`${qCfg.icon}${qCfg.label}`);
    if (this.combo >= 2) bonusTags.push(`🔥连击×${this.combo}`);
    if (speedTipMult > 1) {
      const tipPct = Math.round((speedTipMult - 1) * 100);
      bonusTags.push(order.temperament === 'impatient' ? `⚡极速重赏+${tipPct}%` : `⚡贴心小费+${tipPct}%`);
    }
    if (order.isStoryOrder) bonusTags.push('📖剧情达成');
    const bonusNote = bonusTags.length > 0 ? ` [${bonusTags.join(' · ')}]` : '';

    const reply = isExact
      ? bouquet.quality === 'perfect'
        ? `天哪，这束完美包扎的花简直像艺术品！太谢谢你啦！（+${earned}🪙${bonusNote}）`
        : order.temperament === 'impatient' && speedTipMult > 1
          ? `好快的手速！没耽误我的行程，额外小费请务必收下！（+${earned}🪙${bonusNote}）`
          : `哇，正是我想要的花束！太美啦，谢谢你！（+${earned}🪙${bonusNote}）`
      : `虽然和我想的稍有不同，但也很精致呢！（+${earned}🪙）`;

    this.setDialogue(order.customerName, reply, order.imagePath);
    this.emit('customer-served', { order, earned, combo: this.combo, quality: bouquet.quality });
    this.emit('customers-changed');
    this.emit('state-changed');
    this.saveSoon();

    // Check if serving unlocked a new story chapter!
    this.evaluateStoryTriggers(true);

    if (this.isLastOrderOvertime && this.customers.length === 0 && !this.pendingDaySummary) {
      this.closeDay(false, '最后一单已圆满完成！夜幕低垂，温暖的小花店安心下班啦～');
    }
    return true;
  }

  public sellFreeBouquet(bouquetId: string): boolean {
    const idx = this.bouquets.findIndex((b) => b.id === bouquetId);
    if (idx === -1) return false;
    const b = this.bouquets[idx];
    this.bouquets.splice(idx, 1);
    this.coins += b.value;
    this.dayCoinsEarned += b.value;
    this.dayBouquetsSold += 1;
    this.totalBouquetsSold += 1;
    this.recordGoalProgress('sell', 1);
    this.recordGoalProgress('coins', b.value);
    shopAudio.playCoin();
    this.toast(`在柜台寄售「${QUALITY_CONFIG[b.quality].label}·${b.name}」，赚取 ${b.value} 金币！`);
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public buyPot(): boolean {
    const maxPots = this.getMaxPots();
    if (this.pots.length >= maxPots) {
      this.toast(`花盆数量已达到当前上限（${maxPots}盆），可在「店铺升级」扩建花架空间！`);
      return false;
    }
    if (this.coins < POT_PRICE) {
      shopAudio.playWarning();
      this.toast(`金币不足！需要 ${POT_PRICE} 金币`);
      return false;
    }
    this.coins -= POT_PRICE;
    const offset = this.pots.length * 22;
    const pos = snapToIsoGrid(380 + (offset % 180), 610 + ((offset * 2) % 140));
    this.pots.push({
      id: nextId('pot'),
      x: pos.x,
      y: pos.y,
      flowerId: null,
      stage: 0,
      growthProgress: 0,
      watered: false,
      fertilized: false,
    });
    shopAudio.playCoin();
    this.toast('🪴 购入新陶土花盆！可在「摆放家具」中自由挪动位置～');
    this.emit('pots-changed');
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public buyDecor(type: DecorType): boolean {
    const cfg = DECORS[type];
    if (!cfg) return false;
    if (this.coins < cfg.cost) {
      shopAudio.playWarning();
      this.toast(`金币不足！购买「${cfg.name}」需要 ${cfg.cost} 金币`);
      return false;
    }
    this.coins -= cfg.cost;
    const pos = snapToIsoGrid(470 + (Math.random() - 0.5) * 140, 620 + (Math.random() - 0.5) * 90);
    this.decors.push({
      id: nextId('decor'),
      type,
      x: pos.x,
      y: pos.y,
    });
    shopAudio.playCoin();
    this.toast(`🏡 已购入「${cfg.name}」，花店更加温馨啦！`);
    this.emit('decors-changed');
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public placeKeepsake(keepsakeId: KeepsakeDecorType): boolean {
    const cfg = KEEPSAKE_DECORS[keepsakeId];
    if (!cfg) return false;
    if (!this.hasUnlockedKeepsake(keepsakeId)) {
      shopAudio.playWarning();
      this.toast(`尚未获得「${cfg.name}」，${cfg.unlockHint ?? '推进故事剧情即可解锁'}！`);
      return false;
    }
    if (this.isKeepsakePlaced(keepsakeId)) {
      this.toast(`「${cfg.name}」已经摆放在花店里啦，可在摆放模式中自由拖动位置～`);
      return false;
    }

    // Pick an unoccupied front-edge display slot so keepsakes showcase cleanly along the bottom-front border
    const occupied = [
      ...this.decors.map((d) => ({ x: d.x, y: d.y })),
      ...this.pots.map((p) => ({ x: p.x, y: p.y })),
    ];
    let chosen = KEEPSAKE_FRONT_SLOTS[0];
    let foundOpen = false;
    for (const slot of KEEPSAKE_FRONT_SLOTS) {
      const tooClose = occupied.some((o) => Math.hypot(o.x - slot.x, o.y - slot.y) < 52);
      if (!tooClose) {
        chosen = slot;
        foundOpen = true;
        break;
      }
    }
    if (!foundOpen) {
      const idx = this.getPlacedKeepsakeCount() % KEEPSAKE_FRONT_SLOTS.length;
      const base = KEEPSAKE_FRONT_SLOTS[idx];
      chosen = clampToFloor(base.x + (Math.random() - 0.5) * 40, base.y - 36);
    }

    const pos = this.placementMode === 'grid' ? snapToIsoGrid(chosen.x, chosen.y) : clampToFloor(chosen.x, chosen.y);
    this.decors.push({
      id: nextId('keepsake'),
      type: keepsakeId,
      x: pos.x,
      y: pos.y,
    });
    shopAudio.playPerfect();
    this.toast(`🎁 已将故事信物「${cfg.name}」摆放在花店中（售价+${cfg.charmBonus}%）！`);
    this.emit('decors-changed');
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public removeKeepsake(keepsakeId: KeepsakeDecorType): boolean {
    const idx = this.decors.findIndex((d) => d.type === keepsakeId);
    if (idx === -1) return false;
    const cfg = KEEPSAKE_DECORS[keepsakeId];
    this.decors.splice(idx, 1);
    shopAudio.playTap();
    this.toast(`📦 已将「${cfg?.name ?? '故事信物'}」收进纪念盒，随时可再次摆放～`);
    this.emit('decors-changed');
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public buyUpgrade(id: ShopUpgradeId): boolean {
    const cfg = SHOP_UPGRADES[id];
    const currentLv = this.upgrades[id] ?? 0;
    if (!cfg || currentLv >= cfg.maxLevel) return false;
    const cost = cfg.costs[currentLv];
    if (this.coins < cost) {
      shopAudio.playWarning();
      this.toast(`金币不足！升级「${cfg.name}」需要 ${cost} 金币`);
      return false;
    }
    this.coins -= cost;
    this.upgrades[id] = currentLv + 1;

    if (id === 'stamina_cap') {
      const gain = currentLv < 2 ? 20 : currentLv === 2 ? 25 : 30;
      this.maxStamina += gain;
      this.stamina = Math.min(this.maxStamina, this.stamina + gain);
    }

    shopAudio.playUpgrade();
    this.toast(`⬆️ 「${cfg.name}」已升级至 Lv.${this.upgrades[id]}！${cfg.levelLabels[this.upgrades[id]]}`);
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public buyFertilizer(): boolean {
    if (this.coins < FERTILIZER_PRICE) {
      shopAudio.playWarning();
      this.toast(`金币不足！需要 ${FERTILIZER_PRICE} 金币`);
      return false;
    }
    this.coins -= FERTILIZER_PRICE;
    this.fertilizers += 1;
    shopAudio.playCoin();
    this.toast('✨ 购入1袋魔法培育肥！在底部选种条点击「培育肥」即可撒在花盆上～');
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public buyPotion(starEdition = false): boolean {
    const price = starEdition ? 60 : POTION_PRICE;
    if (this.coins < price) {
      shopAudio.playWarning();
      this.toast(`金币不足！需要 ${price} 金币`);
      return false;
    }
    this.coins -= price;
    if (starEdition) {
      this.stamina = this.maxStamina;
      this.growthBoostTimer = 35;
      this.lowStaminaWarned = false;
      shopAudio.playPotion();
      this.toast('✨ 饮用星光精力药水：体力全满，35秒内鲜花加速绽放！');
    } else {
      this.potions += 1;
      shopAudio.playCoin();
      this.toast('🧪 购入1瓶蜂蜜魔法药水！');
    }
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public usePotion(): boolean {
    if (this.potions <= 0) {
      shopAudio.playWarning();
      this.toast('背包里没有药水啦，先购买一瓶吧！');
      return false;
    }
    this.potions -= 1;
    this.stamina = Math.min(this.maxStamina, this.stamina + 48);
    if (this.stamina > 25) {
      this.lowStaminaWarned = false;
    }
    shopAudio.playPotion();
    this.toast('🍯 喝下蜂蜜魔法药水，恢复 48 点体力！');
    this.setDialogue(
      `主理人 · ${this.shopkeeper.name}`,
      '甜甜的蜂蜜魔力涌上来了，浑身又充满干劲啦！',
      this.shopkeeperPortraitUrl
    );
    this.emit('state-changed');
    this.saveSoon();
    return true;
  }

  public updateShopkeeper(patch: Partial<ShopkeeperConfig>): void {
    this.shopkeeper = { ...this.shopkeeper, ...patch };
    this.refreshShopkeeperPortrait();
    if (this.dialogue.speaker.startsWith('主理人')) {
      this.dialogue.speaker = `主理人 · ${this.shopkeeper.name}`;
      this.dialogue.portrait = this.shopkeeperPortraitUrl;
    }
    this.emit('shopkeeper-changed');
    this.emit('dialogue-changed', this.dialogue);
    this.emit('state-changed');
    this.saveSoon();
  }

  public togglePlacementMode(): void {
    this.placementMode = this.placementMode === 'grid' ? 'free' : 'grid';
    shopAudio.playTap();
    this.emit('placement-mode-changed');
    this.emit('state-changed');
    this.saveSoon();
  }

  public setDecorateMode(enabled: boolean): void {
    this.decorateMode = enabled;
    if (enabled) this.fertilizerMode = false;
    shopAudio.playTap();
    this.emit('decorate-mode-changed', enabled);
    this.emit('pause-changed');
    this.emit('state-changed');
  }

  public setCareMode(mode: CareMode): void {
    this.careMode = mode;
    shopAudio.playTap();
    this.toast(mode === 'gentle' ? '🌿 已切换：细心照料（更省体力，更高双倍收获与变异率）' : '💧 已切换：快速浇灌（鲜花生长更快）');
    this.emit('state-changed');
    this.saveSoon();
  }

  public setSelectedSeed(flowerId: FlowerId): void {
    this.selectedSeed = flowerId;
    this.fertilizerMode = false;
    shopAudio.playTap();
    this.emit('state-changed');
  }

  private addXp(amount: number): void {
    this.xp += amount;
    while (this.xp >= this.getXpToNext()) {
      this.xp -= this.getXpToNext();
      this.level += 1;
      this.maxStamina += 10;
      this.stamina = this.maxStamina;
      this.toast(`🌟 花店升级至 Lv.${this.level}！体力上限提升至 ${this.maxStamina}！`);
    }
  }

  // =========================================================
  // STORY SYSTEM: TRIGGERS, CHOICES & REWARDS
  // =========================================================
  public getPendingStoryCount(): number {
    return this.story.pendingChapterIds.filter((id) => !this.story.completedChapters[id]).length;
  }

  private isChapterConditionMet(chapterId: string): boolean {
    const done = this.story.completedChapters;
    const doneOrders = this.story.completedStoryOrderIds;
    const totalServed = Object.values(this.servedArchetypes).reduce((a, b) => a + b, 0);
    const hybridDiscovered = this.discoveredFlowers.filter((f) => FLOWERS[f]?.rarity !== 'common');
    const rareOrMythicDiscovered = this.discoveredFlowers.filter(
      (f) => FLOWERS[f]?.rarity === 'rare' || FLOWERS[f]?.rarity === 'mythic'
    );
    const mythicDiscovered = this.discoveredFlowers.filter((f) => FLOWERS[f]?.rarity === 'mythic');
    const impatientServed =
      (this.servedArchetypes.courier ?? 0) +
      (this.servedArchetypes.baker ?? 0) +
      (this.servedArchetypes.director ?? 0);

    switch (chapterId) {
      case 'grandma_ch1':
        return totalServed >= 1 || this.day >= 2;
      case 'grandma_ch2':
        return Boolean(done.grandma_ch1) && (doneOrders.includes('order_grandma_ch1') || this.discoveredFlowers.includes('babys_breath'));
      case 'grandma_ch3':
        return Boolean(done.grandma_ch2) && (this.discoveredFlowers.length >= 8 || (this.story.affinities.grandma ?? 0) >= 50);
      case 'painter_ch1':
        return this.day >= 2 || this.totalBouquetsSold >= 3;
      case 'painter_ch2':
        return Boolean(done.painter_ch1) && doneOrders.includes('order_painter_ch1');
      case 'painter_ch3':
        return Boolean(done.painter_ch2) && (this.day >= 4 || this.totalBouquetsSold >= 8);
      case 'traveler_ch1':
        return hybridDiscovered.length >= 1 || this.day >= 3;
      case 'traveler_ch2':
        return Boolean(done.traveler_ch1) && (doneOrders.includes('order_traveler_ch1') || rareOrMythicDiscovered.length >= 2);
      case 'traveler_ch3':
        return Boolean(done.traveler_ch2) && (mythicDiscovered.length >= 1 || this.discoveredFlowers.length >= 12);
      case 'courier_ch1':
        return impatientServed >= 1 || this.day >= 2;
      case 'courier_ch2':
        return Boolean(done.courier_ch1) && (doneOrders.includes('order_courier_ch1') || this.bestCombo >= 3);
      default:
        return false;
    }
  }

  public evaluateStoryTriggers(autoPrompt = false): void {
    let newlyQueuedId: string | null = null;
    for (const ch of STORY_CHAPTERS) {
      if (this.story.completedChapters[ch.id]) continue;
      if (this.story.pendingChapterIds.includes(ch.id)) continue;
      if (this.isChapterConditionMet(ch.id)) {
        this.story.pendingChapterIds.push(ch.id);
        if (!newlyQueuedId) newlyQueuedId = ch.id;
      }
    }

    if (newlyQueuedId) {
      const ch = getChapterById(newlyQueuedId);
      if (ch) {
        const charName = STORY_CHARACTERS[ch.characterId].name;
        this.toast(`📜 新剧情触发：${charName}「${ch.title}」！`);
        this.emit('state-changed');
        this.saveSoon();
        if (autoPrompt && this.screen === 'playing' && !this.activeModal && !this.pendingDaySummary) {
          this.emit('open-story-event', newlyQueuedId);
        }
      }
    }
  }

  public openStoryChapter(chapterId?: string): boolean {
    const targetId = chapterId ?? this.story.pendingChapterIds[0] ?? 'grandma_ch1';
    const ch = getChapterById(targetId);
    if (!ch) return false;
    this.emit('open-story-event', ch.id);
    return true;
  }

  public chooseStoryOption(
    chapterId: string,
    choiceId: string
  ): { choice: StoryChoice; rewardLines: string[] } | null {
    const ch = getChapterById(chapterId);
    if (!ch) return null;
    const choice = ch.choices.find((c) => c.id === choiceId);
    if (!choice) return null;

    const alreadyCompleted = Boolean(this.story.completedChapters[chapterId]);
    const rewardLines: string[] = [];

    if (!alreadyCompleted) {
      this.story.completedChapters[chapterId] = {
        chapterId,
        choiceId: choice.id,
        choiceLabel: choice.label,
        branchTag: choice.branchTag,
        dayCompleted: this.day,
      };
      this.story.pendingChapterIds = this.story.pendingChapterIds.filter((id) => id !== chapterId);

      // Affinity
      const prevAff = this.story.affinities[ch.characterId] ?? 0;
      this.story.affinities[ch.characterId] = Math.min(100, prevAff + choice.affinityDelta);
      rewardLines.push(`♥ ${STORY_CHARACTERS[ch.characterId].name}好感 +${choice.affinityDelta}`);

      if (choice.branchFlag && !this.story.flags.includes(choice.branchFlag)) {
        this.story.flags.push(choice.branchFlag);
      }

      const r = choice.rewards;
      if (r) {
        if (r.coins) {
          this.coins += r.coins;
          this.dayCoinsEarned += r.coins;
          rewardLines.push(`🪙 +${r.coins} 金币`);
        }
        if (r.fertilizers) {
          this.fertilizers += r.fertilizers;
          rewardLines.push(`✨ +${r.fertilizers} 魔法培育肥`);
        }
        if (r.potions) {
          this.potions += r.potions;
          rewardLines.push(`🍯 +${r.potions} 蜂蜜药水`);
        }
        if (r.flowers) {
          for (const [fid, qty] of Object.entries(r.flowers)) {
            const flowerId = fid as FlowerId;
            if (!FLOWERS[flowerId] || !qty) continue;
            this.inventory[flowerId] = (this.inventory[flowerId] ?? 0) + qty;
            if (!this.discoveredFlowers.includes(flowerId)) {
              this.discoveredFlowers.push(flowerId);
            }
            rewardLines.push(`🌸 +${qty} ${FLOWERS[flowerId].name}`);
          }
        }
        if (r.keepsake && !this.story.keepsakes.some((k) => k.id === r.keepsake!.id)) {
          this.story.keepsakes.push({ ...r.keepsake });
          rewardLines.push(`${r.keepsake.icon} 故事信物「${r.keepsake.name}」（可在装饰中装扮小店！）`);
        }
        if (
          r.storyOrder &&
          !this.story.pendingStoryOrders.some((o) => o.id === r.storyOrder!.id) &&
          !this.story.completedStoryOrderIds.includes(r.storyOrder.id)
        ) {
          this.story.pendingStoryOrders.push({ ...r.storyOrder, flowers: [...r.storyOrder.flowers] });
          rewardLines.push(`📖 解锁专属剧情委托「${r.storyOrder.title}」`);
          // Encourage spawning this story customer soon
          this.customerSpawnCooldown = Math.min(this.customerSpawnCooldown, 3.0);
        }
      }

      shopAudio.playUpgrade();
      this.emit('state-changed');
      this.saveSoon();
    }

    return { choice, rewardLines };
  }

  public spawnCustomer(): void {
    const usedSlots = new Set(this.customers.map((c) => c.slotIndex));
    const slotIndex = CUSTOMER_WAIT_SLOTS.findIndex((_, i) => !usedSlots.has(i));
    if (slotIndex === -1) return;

    // 1. Prioritize pending Story Order if that character isn't already waiting in the shop
    const pendingStoryOrder = this.story.pendingStoryOrders.find(
      (so) => !this.customers.some((c) => c.storyOrderId === so.id)
    );
    if (pendingStoryOrder) {
      const charCfg = STORY_CHARACTERS[pendingStoryOrder.characterId];
      const arch = CUSTOMER_ARCHETYPES.find((a) => a.storyCharId === pendingStoryOrder.characterId) ?? CUSTOMER_ARCHETYPES[1];
      const basePatience = 115;
      const maxPatience = Math.round(basePatience * arch.patienceMult * this.getPatienceMultiplier());
      const order: CustomerOrder = {
        id: nextId('cust'),
        archetypeId: arch.id,
        customerName: charCfg.name,
        spriteKey: charCfg.spriteKey,
        imagePath: charCfg.imagePath,
        type: 'story',
        badgeLabel: '剧情委托',
        temperament: arch.temperament,
        temperamentLabel: arch.temperamentLabel,
        patienceDecayRate: arch.patienceDecayRate,
        fastTipMult: arch.fastTipMult,
        requestedFlowers: [...pendingStoryOrder.flowers],
        rewardCoins: pendingStoryOrder.rewardCoins,
        rewardXp: 36,
        patience: maxPatience,
        maxPatience,
        dialogue: pendingStoryOrder.dialogue,
        slotIndex,
        storyCharId: pendingStoryOrder.characterId,
        isStoryOrder: true,
        storyOrderId: pendingStoryOrder.id,
      };
      this.customers.push(order);
      shopAudio.playBell();
      this.setDialogue(
        `${order.customerName}（📖 剧情委托 · ${order.temperamentLabel}）`,
        `${order.dialogue} 需要：${order.requestedFlowers.map((f) => FLOWERS[f].name).join(' + ')}`,
        order.imagePath,
        order.id
      );
      this.emit('customers-changed');
      this.emit('state-changed');
      return;
    }

    // 2. Pick from differentiated customer archetypes (avoid duplicating same archetype simultaneously)
    const activeArchIds = new Set(this.customers.map((c) => c.archetypeId));
    const hasShelf = this.decors.some((d) => d.type === 'shelf');
    const rareChance = hasShelf ? 0.28 : 0.18;
    const roll = Math.random();

    let tierPool = CUSTOMER_ARCHETYPES.filter((a) => !activeArchIds.has(a.id));
    if (roll < rareChance) {
      const rares = tierPool.filter((a) => a.type === 'rare');
      if (rares.length > 0) tierPool = rares;
    } else if (roll < rareChance + 0.42) {
      const fests = tierPool.filter((a) => a.type === 'festival');
      if (fests.length > 0) tierPool = fests;
    } else {
      const regs = tierPool.filter((a) => a.type === 'regular');
      if (regs.length > 0) tierPool = regs;
    }

    const archetype = tierPool[Math.floor(Math.random() * tierPool.length)] ?? CUSTOMER_ARCHETYPES[0];
    const discoveredHybrids = HYBRID_FLOWERS.filter((hf) => this.discoveredFlowers.includes(hf.id)).map((hf) => hf.id);

    const pool: FlowerId[] =
      archetype.type === 'rare'
        ? [...archetype.preferredPool, ...discoveredHybrids]
        : archetype.type === 'festival'
          ? [...archetype.preferredPool, ...discoveredHybrids.slice(0, 2)]
          : [...archetype.preferredPool];

    const count = archetype.type === 'regular' ? (Math.random() < 0.5 ? 1 : 2) : 2;
    const requestedFlowers: FlowerId[] = [];
    for (let i = 0; i < count; i++) {
      requestedFlowers.push(pool[Math.floor(Math.random() * pool.length)]);
    }

    const baseCoins = requestedFlowers.reduce((s, f) => s + FLOWERS[f].baseValue, 0);
    const typeMult = archetype.type === 'rare' ? 1.75 : archetype.type === 'festival' ? 1.4 : 1.18;
    const rewardCoins = Math.round(baseCoins * typeMult);
    const rewardXp = archetype.type === 'rare' ? 34 : archetype.type === 'festival' ? 22 : 14;
    const greeting = archetype.greetings[Math.floor(Math.random() * archetype.greetings.length)];
    const basePatience = 95;
    const maxPatience = Math.round(basePatience * archetype.patienceMult * this.getPatienceMultiplier());

    const order: CustomerOrder = {
      id: nextId('cust'),
      archetypeId: archetype.id,
      customerName: archetype.name,
      spriteKey: archetype.spriteKey,
      imagePath: archetype.imagePath,
      type: archetype.type,
      badgeLabel: archetype.badgeLabel,
      temperament: archetype.temperament,
      temperamentLabel: archetype.temperamentLabel,
      patienceDecayRate: archetype.patienceDecayRate,
      fastTipMult: archetype.fastTipMult,
      requestedFlowers,
      rewardCoins,
      rewardXp,
      patience: maxPatience,
      maxPatience,
      dialogue: greeting,
      slotIndex,
      storyCharId: archetype.storyCharId,
    };

    this.customers.push(order);
    shopAudio.playBell();
    this.setDialogue(
      `${order.customerName}（${order.badgeLabel} · ${order.temperamentLabel}）`,
      `${order.dialogue} 需要：${order.requestedFlowers.map((f) => FLOWERS[f].name).join(' + ')}`,
      order.imagePath,
      order.id
    );
    this.emit('customers-changed');
    this.emit('state-changed');
  }

  public closeDay(earlyClose: boolean, reason: string): void {
    if (this.pendingDaySummary) return;
    const wasOvertime = this.isLastOrderOvertime;
    this.isLastOrderOvertime = false;
    shopAudio.playDayEnd();
    const goalsCompleted = this.dailyGoals.filter((g) => g.progress >= g.target).length;
    const closingTag =
      earlyClose && this.stamina <= 0
        ? '体力耗尽提前打烊'
        : earlyClose || (!wasOvertime && this.timeOfDay < 0.99)
          ? '提前打烊休息'
          : '正常打烊';
    const closingTimeText = this.timeOfDay >= 0.99 || wasOvertime ? '20:00' : this.getFormattedClock().text;

    this.pendingDaySummary = {
      day: this.day,
      shopkeeperName: this.shopkeeper.name,
      closingTimeText,
      closingTag,
      coinsEarned: this.dayCoinsEarned,
      bonusCoinsEarned: this.dayBonusCoinsEarned,
      bouquetsSold: this.dayBouquetsSold,
      customersServed: this.dayCustomersServed,
      perfectCrafted: this.dayPerfectCrafted,
      maxCombo: this.maxComboToday,
      flowersHarvested: this.dayFlowersHarvested,
      rareHarvested: this.dayRareHarvested,
      newFlowersDiscovered: [...this.dayNewFlowersDiscovered],
      goalsCompleted,
      goalsTotal: this.dailyGoals.length,
      totalCoins: this.coins,
      shopLevel: this.level,
      charmBonusPct: this.getCharmBonusPct() + this.getUpgradePriceBonusPct(),
      earlyClose,
      reason,
    };
    this.emit('day-ended', this.pendingDaySummary);
    this.emit('state-changed');
    this.saveSoon();
  }

  private prepareNextDayMorning(): void {
    this.day += 1;
    this.timeOfDay = 0;
    this.manualPaused = false;
    this.isLastOrderOvertime = false;
    this.stamina = this.maxStamina;
    this.lowStaminaWarned = false;
    this.dayCoinsEarned = 0;
    this.dayBonusCoinsEarned = 0;
    this.dayBouquetsSold = 0;
    this.dayCustomersServed = 0;
    this.dayFlowersHarvested = 0;
    this.dayRareHarvested = 0;
    this.dayPerfectCrafted = 0;
    this.dayNewFlowersDiscovered = [];
    this.combo = 0;
    this.maxComboToday = 0;
    this.pendingDaySummary = null;
    this.customers = [];
    this.customerSpawnCooldown = 2.0;
    this.dailyGoals = buildDailyGoalsForDay(this.day);

    // Morning dew slightly refreshes planted pots
    for (const pot of this.pots) {
      if (pot.flowerId && pot.stage > 0 && pot.stage < 3) {
        pot.growthProgress = Math.min(1, pot.growthProgress + 0.2);
        if (pot.growthProgress >= 1) this.finishPotBloom(pot);
        else if (pot.growthProgress >= 0.5) pot.stage = 2;
      }
    }
  }

  public startNextDay(): void {
    shopAudio.playTap();
    this.savedRestMode = false;
    this.prepareNextDayMorning();

    this.setDialogue(
      `主理人 · ${this.shopkeeper.name}`,
      `早安！第 ${this.day} 天营业开始，新的每日目标已刷新，今天也要用心照料每一盆花哦～`,
      this.shopkeeperPortraitUrl
    );
    this.emit('pause-changed');
    this.emit('pots-changed');
    this.emit('customers-changed');
    this.emit('state-changed');
    this.saveSoon();

    // Check if the new day triggers any new story chapters
    this.evaluateStoryTriggers(true);
  }

  public async saveAndRestForNextTime(): Promise<void> {
    shopAudio.playPerfect();
    const completedDay = this.pendingDaySummary?.day ?? this.day;
    this.prepareNextDayMorning();
    this.screen = 'title';
    this.savedRestMode = true;
    this.decorateMode = false;
    this.fertilizerMode = false;
    await this.saveNow();

    this.emit('pause-changed');
    this.emit('pots-changed');
    this.emit('customers-changed');
    this.emit('returned-to-rest', { completedDay, nextDay: this.day });
    this.emit('state-changed');
    this.toast('💾 进度已保存！下次打开即可继续营业');
  }

  public getFormattedClock(): { icon: string; text: string } {
    if (this.isLastOrderOvertime) {
      return { icon: '🌙', text: '20:00 · 最后一单' };
    }
    const totalMinutes = Math.floor(8 * 60 + this.timeOfDay * 12 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = Math.floor((totalMinutes % 60) / 10) * 10;
    const text = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    const icon = hours < 11 ? '🌅' : hours < 16 ? '☀️' : hours < 18 ? '🌇' : '🌙';
    return { icon, text };
  }
}

export const gameState = new GameStateManager();
