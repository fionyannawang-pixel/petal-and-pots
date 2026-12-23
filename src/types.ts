export type CommonFlowerId =
  | 'sunflower'
  | 'tulip'
  | 'lavender'
  | 'rose'
  | 'daisy'
  | 'bluebell'
  | 'hydrangea'
  | 'lisianthus';

export type UncommonFlowerId = 'babys_breath' | 'white_camellia' | 'lily_of_valley';

export type RareFlowerId =
  | 'starry_rose'
  | 'golden_tulip'
  | 'moon_lily'
  | 'sun_camellia'
  | 'jade_hyacinth'
  | 'dew_peony';

export type MythicFlowerId = 'stardust_cornflower' | 'aurora_lily';

export type HybridFlowerId = UncommonFlowerId | RareFlowerId | MythicFlowerId;
export type FlowerId = CommonFlowerId | HybridFlowerId;
export type FlowerRarity = 'common' | 'uncommon' | 'rare' | 'mythic';

export type PetType = 'cat' | 'bunny' | 'puppy' | 'fox' | 'hedgehog';
export type ShopDecorType = 'rug' | 'table' | 'lamp' | 'shelf';
export type KeepsakeDecorType =
  | 'ks_grandma_bookmark'
  | 'ks_grandma_emblem'
  | 'ks_painter_scroll'
  | 'ks_painter_brooch'
  | 'ks_traveler_lantern'
  | 'ks_traveler_key'
  | 'ks_courier_badge';
export type DecorType = ShopDecorType | KeepsakeDecorType;
export type PlacementMode = 'grid' | 'free';
export type CareMode = 'gentle' | 'quick';
export type CustomerType = 'regular' | 'festival' | 'rare' | 'story';
export type PatienceTemperament = 'impatient' | 'normal' | 'patient';
export type StoryCharacterId = 'grandma' | 'painter' | 'traveler' | 'courier';

export type HairStyle = 'curly' | 'twin_buns' | 'braids' | 'bob' | 'ponytail' | 'long_wavy';
export type OutfitStyle =
  | 'sage_apron'
  | 'peach_dress'
  | 'butter_overall'
  | 'sky_sailor'
  | 'berry_lolita'
  | 'starry_cloak';
export type HatStyle =
  | 'none'
  | 'straw'
  | 'beret'
  | 'flower_crown'
  | 'ribbon_bow'
  | 'cat_ears'
  | 'daisy_clip'
  | 'witch_hat';
export type FaceAccessory = 'none' | 'glasses' | 'freckles' | 'scarf' | 'flower_bag';

export type BouquetQuality = 'normal' | 'exquisite' | 'perfect';
export type ShopUpgradeId = 'pot_cap' | 'price_boost' | 'stamina_cap' | 'greenhouse_mist' | 'rare_nursery';
export type DailyGoalType = 'serve' | 'sell' | 'coins' | 'combo' | 'harvest' | 'quality_craft';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface FlowerConfig {
  id: FlowerId;
  name: string;
  spriteKey: string;
  imagePath: string;
  seedCost: number;
  baseValue: number;
  growthSeconds: number;
  color: string;
  description: string;
  flowerLanguage: string;
  rarity: FlowerRarity;
  parents?: [CommonFlowerId, CommonFlowerId];
  breedHint?: string;
}

export interface SignatureBouquetConfig {
  id: string;
  name: string;
  flowers: FlowerId[];
  bonusPct: number;
  description: string;
  lore: string;
}

export interface CustomerArchetypeConfig {
  id: string;
  name: string;
  title: string;
  spriteKey: string;
  imagePath: string;
  type: 'regular' | 'festival' | 'rare';
  badgeLabel: string;
  temperament: PatienceTemperament;
  temperamentLabel: string;
  patienceMult: number;
  patienceDecayRate: number;
  fastTipMult: number;
  bio: string;
  preferredPool: FlowerId[];
  greetings: string[];
  storyCharId?: StoryCharacterId;
}

export interface DecorConfig {
  type: DecorType;
  name: string;
  spriteKey: string;
  imagePath: string;
  cost: number;
  charmBonus: number;
  description: string;
  scale: number;
  isFloorMat?: boolean;
  isKeepsake?: boolean;
  storyCharId?: StoryCharacterId;
  unlockHint?: string;
  emitsWarmGlow?: boolean;
}

export interface ShopUpgradeConfig {
  id: ShopUpgradeId;
  name: string;
  icon: string;
  maxLevel: number;
  costs: number[];
  description: string;
  levelLabels: string[];
}

export interface ShopkeeperConfig {
  name: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  hatStyle: HatStyle;
  accessory: FaceAccessory;
  petType: PetType;
  /** Legacy fields kept optional for smooth v1 save migration */
  hairTint?: number;
  outfitTint?: number;
}

export interface PotItem {
  id: string;
  x: number;
  y: number;
  flowerId: FlowerId | null;
  /** 0 = empty, 1 = seedling, 2 = bud, 3 = blooming */
  stage: 0 | 1 | 2 | 3;
  growthProgress: number; // 0..1
  watered: boolean;
  fertilized?: boolean;
}

export interface DecorItem {
  id: string;
  type: DecorType;
  x: number;
  y: number;
}

export interface CustomerOrder {
  id: string;
  archetypeId: string;
  customerName: string;
  spriteKey: string;
  imagePath: string;
  type: CustomerType;
  badgeLabel: string;
  temperament: PatienceTemperament;
  temperamentLabel: string;
  patienceDecayRate: number;
  fastTipMult: number;
  requestedFlowers: FlowerId[];
  rewardCoins: number;
  rewardXp: number;
  patience: number;
  maxPatience: number;
  dialogue: string;
  slotIndex: number;
  storyCharId?: StoryCharacterId;
  isStoryOrder?: boolean;
  storyOrderId?: string;
}

export interface CraftedBouquet {
  id: string;
  flowers: FlowerId[];
  wrapId: string;
  wrapName: string;
  name: string;
  value: number;
  quality: BouquetQuality;
  signatureId?: string;
}

export interface DailyGoal {
  id: string;
  type: DailyGoalType;
  label: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardFertilizer?: number;
  rewardPotions?: number;
  claimed: boolean;
}

export interface DialogueState {
  speaker: string;
  text: string;
  portrait: string;
  customerId?: string;
}

export interface DaySummary {
  day: number;
  shopkeeperName: string;
  closingTimeText: string;
  closingTag: string;
  coinsEarned: number;
  bonusCoinsEarned: number;
  bouquetsSold: number;
  customersServed: number;
  perfectCrafted: number;
  maxCombo: number;
  flowersHarvested: number;
  rareHarvested: number;
  newFlowersDiscovered: FlowerId[];
  goalsCompleted: number;
  goalsTotal: number;
  totalCoins: number;
  shopLevel: number;
  charmBonusPct: number;
  earlyClose: boolean;
  reason: string;
  canDismiss?: boolean;
}

// =========================================================
// STORY SYSTEM TYPES
// =========================================================
export interface StoryKeepsake {
  id: string;
  name: string;
  icon: string;
  desc: string;
  characterId: StoryCharacterId;
}

export interface StoryOrderBlueprint {
  id: string;
  characterId: StoryCharacterId;
  title: string;
  flowers: FlowerId[];
  dialogue: string;
  rewardCoins: number;
}

export interface StoryBeat {
  speaker: string;
  portrait: string;
  text: string;
}

export interface StoryChoiceReward {
  coins?: number;
  fertilizers?: number;
  potions?: number;
  flowers?: Partial<Record<FlowerId, number>>;
  keepsake?: StoryKeepsake;
  storyOrder?: StoryOrderBlueprint;
}

export interface StoryChoice {
  id: string;
  label: string;
  hint: string;
  affinityDelta: number;
  responseSpeaker: string;
  responseText: string;
  branchTag: string;
  branchFlag?: string;
  rewards?: StoryChoiceReward;
}

export interface StoryChapterConfig {
  id: string;
  characterId: StoryCharacterId;
  chapterNum: number;
  title: string;
  subtitle: string;
  sceneBanner: string;
  triggerHint: string;
  beats: StoryBeat[];
  choices: StoryChoice[];
}

export interface StoryCharacterConfig {
  id: StoryCharacterId;
  name: string;
  role: string;
  spriteKey: string;
  imagePath: string;
  temperament: PatienceTemperament;
  temperamentLabel: string;
  favoriteFlower: FlowerId;
  bio: string;
}

export interface CompletedChapterRecord {
  chapterId: string;
  choiceId: string;
  choiceLabel: string;
  branchTag: string;
  dayCompleted: number;
}

export interface StorySaveState {
  affinities: Record<StoryCharacterId, number>;
  completedChapters: Record<string, CompletedChapterRecord>;
  flags: string[];
  keepsakes: StoryKeepsake[];
  pendingChapterIds: string[];
  pendingStoryOrders: StoryOrderBlueprint[];
  completedStoryOrderIds: string[];
}

export interface GameSaveState {
  schemaVersion: number;
  day: number;
  level: number;
  xp: number;
  coins: number;
  stamina: number;
  maxStamina: number;
  potions: number;
  fertilizers: number;
  placementMode: PlacementMode;
  careMode: CareMode;
  selectedSeed: FlowerId;
  shopkeeper: ShopkeeperConfig;
  inventory: Record<FlowerId, number>;
  bouquets: CraftedBouquet[];
  pots: PotItem[];
  decors: DecorItem[];
  discoveredFlowers: FlowerId[];
  discoveredBouquets: string[];
  servedArchetypes: Record<string, number>;
  claimedMilestones: number[];
  upgrades: Record<ShopUpgradeId, number>;
  dailyGoals: DailyGoal[];
  bestCombo: number;
  totalBouquetsSold: number;
  story: StorySaveState;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    coins: number;
    day: number;
    level: number;
    stamina: number;
    maxStamina: number;
    timeOfDay: number;
    isLastOrderOvertime: boolean;
    paused: boolean;
    manualPaused: boolean;
    autoPaused: boolean;
    activeModal: string | null;
    combo: number;
    bestCombo: number;
    fertilizers: number;
    placementMode: PlacementMode;
    decorateMode: boolean;
    activeCustomers: number;
    potsCount: number;
    maxPots: number;
    discoveredCount: number;
    totalFlowers: number;
    discoveredBouquetsCount: number;
    pendingStoriesCount: number;
    completedChaptersCount: number;
    keepsakesCount: number;
    camera: { zoom: number; targetZoom: number; centerX: number; centerY: number };
    player: { x: number; y: number; name: string; petType: PetType };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openModal(modal: string): void;
  closeModal(): void;
  triggerStory?(chapterId?: string): boolean;
  setZoom?(zoom: number): void;
  resetCamera?(): void;
  closeDay?(earlyClose?: boolean, reason?: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
