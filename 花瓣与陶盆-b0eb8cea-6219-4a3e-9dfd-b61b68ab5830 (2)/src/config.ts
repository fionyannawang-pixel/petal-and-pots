import type {
  BouquetQuality,
  CommonFlowerId,
  CustomerArchetypeConfig,
  DecorConfig,
  DecorType,
  FaceAccessory,
  FlowerConfig,
  FlowerId,
  FlowerRarity,
  HairStyle,
  HatStyle,
  HybridFlowerId,
  KeepsakeDecorType,
  OutfitStyle,
  PetType,
  ShopDecorType,
  ShopUpgradeConfig,
  ShopUpgradeId,
  SignatureBouquetConfig,
} from './types';

export const RARITY_CONFIG: Record<
  FlowerRarity,
  { label: string; icon: string; color: string; bg: string; border: string }
> = {
  common: {
    label: '常见',
    icon: '🌼',
    color: '#4d7c0f',
    bg: '#f2f7e4',
    border: '#8da277',
  },
  uncommon: {
    label: '珍稀',
    icon: '💠',
    color: '#0f766e',
    bg: '#e6f7f5',
    border: '#5ea8a0',
  },
  rare: {
    label: '稀有',
    icon: '🌟',
    color: '#7e22ce',
    bg: '#f5ebff',
    border: '#a855f7',
  },
  mythic: {
    label: '传说',
    icon: '✨',
    color: '#b45309',
    bg: '#fef3c7',
    border: '#eab308',
  },
};

export const FLOWERS: Record<FlowerId, FlowerConfig> = {
  // --- 8 Common Varieties ---
  daisy: {
    id: 'daisy',
    name: '雏菊',
    spriteKey: 'flower_daisy',
    imagePath: 'assets/sprites/flower_daisy.png',
    seedCost: 6,
    baseValue: 22,
    growthSeconds: 10,
    color: '#fff7d6',
    description: '清新质朴的白色小雏菊，生长迅速，最受日常邻里喜爱。',
    flowerLanguage: '纯真与清晨的问候',
    rarity: 'common',
  },
  bluebell: {
    id: 'bluebell',
    name: '蓝铃花',
    spriteKey: 'flower_bluebell',
    imagePath: 'assets/sprites/flower_bluebell.png',
    seedCost: 9,
    baseValue: 30,
    growthSeconds: 12,
    color: '#6b8ce6',
    description: '垂坠如林间小风铃的钴蓝花朵，微风拂过便轻轻摇曳。',
    flowerLanguage: '恒久的温柔与守望',
    rarity: 'common',
  },
  sunflower: {
    id: 'sunflower',
    name: '向日葵',
    spriteKey: 'flower_sunflower',
    imagePath: 'assets/sprites/flower_sunflower.png',
    seedCost: 10,
    baseValue: 34,
    growthSeconds: 14,
    color: '#f7c948',
    description: '温暖明亮的金黄向日葵，总能把阳光带进小屋。',
    flowerLanguage: '向阳而生的热烈与欢喜',
    rarity: 'common',
  },
  tulip: {
    id: 'tulip',
    name: '郁金香',
    spriteKey: 'flower_tulip',
    imagePath: 'assets/sprites/flower_tulip.png',
    seedCost: 12,
    baseValue: 38,
    growthSeconds: 15,
    color: '#f28c8c',
    description: '柔美珊瑚粉的郁金香，常用于节日与春日礼赠。',
    flowerLanguage: '含蓄的祝福与体贴',
    rarity: 'common',
  },
  hydrangea: {
    id: 'hydrangea',
    name: '绣球花',
    spriteKey: 'flower_hydrangea',
    imagePath: 'assets/sprites/flower_hydrangea.png',
    seedCost: 14,
    baseValue: 44,
    growthSeconds: 16,
    color: '#9bb4e8',
    description: '淡蓝与粉紫交织的丰盈花球，如雨后云朵般轻柔。',
    flowerLanguage: '团圆与心意相通',
    rarity: 'common',
  },
  lavender: {
    id: 'lavender',
    name: '薰衣草',
    spriteKey: 'flower_lavender',
    imagePath: 'assets/sprites/flower_lavender.png',
    seedCost: 15,
    baseValue: 46,
    growthSeconds: 17,
    color: '#a78bfa',
    description: '散发宁静草本清香的紫色花穗，深受旅人青睐。',
    flowerLanguage: '静候时光的宁静香气',
    rarity: 'common',
  },
  lisianthus: {
    id: 'lisianthus',
    name: '洋桔梗',
    spriteKey: 'flower_lisianthus',
    imagePath: 'assets/sprites/flower_lisianthus.png',
    seedCost: 16,
    baseValue: 50,
    growthSeconds: 17,
    color: '#f5d2b8',
    description: '奶油香槟色荷叶边花瓣，气质典雅，常作庆典主花。',
    flowerLanguage: '不变的真挚承诺',
    rarity: 'common',
  },
  rose: {
    id: 'rose',
    name: '玫瑰',
    spriteKey: 'flower_rose',
    imagePath: 'assets/sprites/flower_rose.png',
    seedCost: 18,
    baseValue: 56,
    growthSeconds: 19,
    color: '#d94f5c',
    description: '丝绒般浓郁的红玫瑰，是高级花束与稀客订单的珍品。',
    flowerLanguage: '炽热真挚的心意',
    rarity: 'common',
  },

  // --- 3 Uncommon Hybrid Varieties ---
  babys_breath: {
    id: 'babys_breath',
    name: '满天星',
    spriteKey: 'flower_babys_breath',
    imagePath: 'assets/sprites/flower_babys_breath.png',
    seedCost: 24,
    baseValue: 74,
    growthSeconds: 16,
    color: '#fffbf0',
    description: '如碎雪星辰般轻盈的奶白小花簇，能点亮任何一束手捧花。',
    flowerLanguage: '甘愿陪伴的温柔星火',
    rarity: 'uncommon',
    parents: ['daisy', 'bluebell'],
    breedHint: '雏菊 + 蓝铃花 相邻培育，或撒魔法培育肥',
  },
  white_camellia: {
    id: 'white_camellia',
    name: '白山茶',
    spriteKey: 'flower_white_camellia',
    imagePath: 'assets/sprites/flower_white_camellia.png',
    seedCost: 28,
    baseValue: 86,
    growthSeconds: 18,
    color: '#f7f1e3',
    description: '象牙白重瓣山茶，花心点缀温暖金蕊，清冷又端庄。',
    flowerLanguage: '无声却深沉的敬意',
    rarity: 'uncommon',
    parents: ['rose', 'lisianthus'],
    breedHint: '玫瑰 + 洋桔梗 相邻培育，或撒魔法培育肥',
  },
  lily_of_valley: {
    id: 'lily_of_valley',
    name: '晨露铃兰',
    spriteKey: 'flower_lily_of_valley',
    imagePath: 'assets/sprites/flower_lily_of_valley.png',
    seedCost: 30,
    baseValue: 92,
    growthSeconds: 18,
    color: '#dff5ec',
    description: '沾着薄荷绿晨露的铃兰花串，传说能为收花人带来好运。',
    flowerLanguage: '幸福必将如约归来',
    rarity: 'uncommon',
    parents: ['bluebell', 'hydrangea'],
    breedHint: '蓝铃花 + 绣球花 相邻培育，或撒魔法培育肥',
  },

  // --- 6 Rare Hybrid Varieties ---
  golden_tulip: {
    id: 'golden_tulip',
    name: '金边郁金香',
    spriteKey: 'flower_golden_tulip',
    imagePath: 'assets/sprites/flower_golden_tulip.png',
    seedCost: 36,
    baseValue: 102,
    growthSeconds: 19,
    color: '#f5b963',
    description: '珊瑚粉花瓣边缘镶着蜂蜜金边的优雅郁金香，象征温暖与丰收。',
    flowerLanguage: '秋日麦浪与金色喜悦',
    rarity: 'rare',
    parents: ['tulip', 'sunflower'],
    breedHint: '郁金香 + 向日葵 相邻培育，或对郁金香撒培育肥',
  },
  sun_camellia: {
    id: 'sun_camellia',
    name: '琥珀山茶',
    spriteKey: 'flower_sun_camellia',
    imagePath: 'assets/sprites/flower_sun_camellia.png',
    seedCost: 38,
    baseValue: 108,
    growthSeconds: 20,
    color: '#ee9b52',
    description: '层层叠叠的暖橘琥珀山茶花，花心透出朝阳般的蜜糖光泽。',
    flowerLanguage: '永不熄灭的炉火与暖意',
    rarity: 'rare',
    parents: ['sunflower', 'rose'],
    breedHint: '向日葵 + 玫瑰 相邻培育，或对向日葵撒培育肥',
  },
  moon_lily: {
    id: 'moon_lily',
    name: '月光铃兰',
    spriteKey: 'flower_moon_lily',
    imagePath: 'assets/sprites/flower_moon_lily.png',
    seedCost: 40,
    baseValue: 114,
    growthSeconds: 20,
    color: '#cfe8f7',
    description: '如珍珠般莹润的淡蓝铃兰，微风拂过仿佛能听见月下风铃声。',
    flowerLanguage: '月色深处的思念与回响',
    rarity: 'rare',
    parents: ['daisy', 'lavender'],
    breedHint: '雏菊 + 薰衣草 相邻培育，或对雏菊撒培育肥',
  },
  starry_rose: {
    id: 'starry_rose',
    name: '星空玫瑰',
    spriteKey: 'flower_starry_rose',
    imagePath: 'assets/sprites/flower_starry_rose.png',
    seedCost: 42,
    baseValue: 122,
    growthSeconds: 21,
    color: '#5b4b9c',
    description: '夜空蓝紫花瓣上洒落细碎金星的梦幻玫瑰，稀客愿出高价收藏。',
    flowerLanguage: '跨越星河的奇迹邂逅',
    rarity: 'rare',
    parents: ['rose', 'lavender'],
    breedHint: '玫瑰 + 薰衣草 相邻培育，或对玫瑰撒培育肥',
  },
  jade_hyacinth: {
    id: 'jade_hyacinth',
    name: '翡翠风信子',
    spriteKey: 'flower_jade_hyacinth',
    imagePath: 'assets/sprites/flower_jade_hyacinth.png',
    seedCost: 44,
    baseValue: 128,
    growthSeconds: 21,
    color: '#4fb8a6',
    description: '如森林碧玉般通透的翠青风信子，花香清冽甘甜。',
    flowerLanguage: '重生与林间秘境的回音',
    rarity: 'rare',
    parents: ['hydrangea', 'lavender'],
    breedHint: '绣球花 + 薰衣草 相邻培育，或对绣球花撒培育肥',
  },
  dew_peony: {
    id: 'dew_peony',
    name: '晨露牡丹',
    spriteKey: 'flower_dew_peony',
    imagePath: 'assets/sprites/flower_dew_peony.png',
    seedCost: 48,
    baseValue: 138,
    growthSeconds: 22,
    color: '#f08c9d',
    description: '霞粉与蜜桃色层叠盛放的重瓣牡丹，瓣尖凝着晶莹晨露。',
    flowerLanguage: '盛放的荣光与真挚祝福',
    rarity: 'rare',
    parents: ['tulip', 'rose'],
    breedHint: '郁金香 + 玫瑰 相邻培育，或对郁金香/玫瑰撒培育肥',
  },

  // --- 2 Mythic Varieties ---
  stardust_cornflower: {
    id: 'stardust_cornflower',
    name: '星尘矢车菊',
    spriteKey: 'flower_stardust_cornflower',
    imagePath: 'assets/sprites/flower_stardust_cornflower.png',
    seedCost: 56,
    baseValue: 172,
    growthSeconds: 24,
    color: '#3f52b5',
    description: '深蓝宝石般锯齿花瓣上覆着细碎金粉，仅在星光花房传说中出现。',
    flowerLanguage: '星辰庇佑的永恒誓言',
    rarity: 'mythic',
    parents: ['bluebell', 'lavender'],
    breedHint: '蓝铃花 + 薰衣草 相邻培育（撒魔法培育肥成功率大增！）',
  },
  aurora_lily: {
    id: 'aurora_lily',
    name: '极光月百合',
    spriteKey: 'flower_aurora_lily',
    imagePath: 'assets/sprites/flower_aurora_lily.png',
    seedCost: 60,
    baseValue: 188,
    growthSeconds: 25,
    color: '#b8a2e8',
    description: '花瓣流转着淡紫、碧青与玫瑰金的极光晕彩，是镇上最珍稀的秘宝花。',
    flowerLanguage: '黎明前最温柔的奇迹之光',
    rarity: 'mythic',
    parents: ['lisianthus', 'sunflower'],
    breedHint: '洋桔梗 + 向日葵 相邻培育（撒魔法培育肥成功率大增！）',
  },
};

export const COMMON_FLOWERS: FlowerConfig[] = [
  FLOWERS.daisy,
  FLOWERS.bluebell,
  FLOWERS.sunflower,
  FLOWERS.tulip,
  FLOWERS.hydrangea,
  FLOWERS.lavender,
  FLOWERS.lisianthus,
  FLOWERS.rose,
];

export const UNCOMMON_FLOWERS: FlowerConfig[] = [
  FLOWERS.babys_breath,
  FLOWERS.white_camellia,
  FLOWERS.lily_of_valley,
];

export const RARE_FLOWERS: FlowerConfig[] = [
  FLOWERS.golden_tulip,
  FLOWERS.sun_camellia,
  FLOWERS.moon_lily,
  FLOWERS.starry_rose,
  FLOWERS.jade_hyacinth,
  FLOWERS.dew_peony,
];

export const MYTHIC_FLOWERS: FlowerConfig[] = [
  FLOWERS.stardust_cornflower,
  FLOWERS.aurora_lily,
];

export const HYBRID_FLOWERS: FlowerConfig[] = [
  ...UNCOMMON_FLOWERS,
  ...RARE_FLOWERS,
  ...MYTHIC_FLOWERS,
];

export const FLOWER_LIST: FlowerConfig[] = [...COMMON_FLOWERS, ...HYBRID_FLOWERS];

export interface BreedingRecipe {
  parents: [CommonFlowerId, CommonFlowerId];
  result: HybridFlowerId;
}

export const BREEDING_RECIPES: BreedingRecipe[] = [
  { parents: ['daisy', 'bluebell'], result: 'babys_breath' },
  { parents: ['rose', 'lisianthus'], result: 'white_camellia' },
  { parents: ['bluebell', 'hydrangea'], result: 'lily_of_valley' },
  { parents: ['tulip', 'sunflower'], result: 'golden_tulip' },
  { parents: ['sunflower', 'rose'], result: 'sun_camellia' },
  { parents: ['daisy', 'lavender'], result: 'moon_lily' },
  { parents: ['rose', 'lavender'], result: 'starry_rose' },
  { parents: ['hydrangea', 'lavender'], result: 'jade_hyacinth' },
  { parents: ['tulip', 'rose'], result: 'dew_peony' },
  { parents: ['bluebell', 'lavender'], result: 'stardust_cornflower' },
  { parents: ['lisianthus', 'sunflower'], result: 'aurora_lily' },
];

export const SIGNATURE_BOUQUETS: SignatureBouquetConfig[] = [
  {
    id: 'morning_breeze',
    name: '晨曦微风',
    flowers: ['daisy', 'bluebell'],
    bonusPct: 16,
    description: '雏菊与蓝铃花的清新搭配，仿佛推开窗就能闻到露水草香。',
    lore: '桂花婆婆年轻时最爱包扎的早安花束。',
  },
  {
    id: 'festival_sun',
    name: '庆典暖阳',
    flowers: ['sunflower', 'tulip'],
    bonusPct: 16,
    description: '向日葵与郁金香交织出明媚暖色调，为镇上庆典添彩。',
    lore: '画家苏禾用来调配广场壁画暖光的灵感来源。',
  },
  {
    id: 'rainy_cloud',
    name: '雨后云笺',
    flowers: ['hydrangea', 'lisianthus'],
    bonusPct: 18,
    description: '绣球与洋桔梗柔和相拥，温柔雅致，最适合赠予挚友。',
    lore: '小镇书店老板常在雨天订购的窗台花束。',
  },
  {
    id: 'velvet_letter',
    name: '绒花情书',
    flowers: ['rose', 'babys_breath'],
    bonusPct: 20,
    description: '炽热红玫瑰被繁星般的满天星轻轻托起，浪漫动人。',
    lore: '信使阿风奔跑送出过最多的一束告白花礼。',
  },
  {
    id: 'first_snow_tea',
    name: '初雪山茶',
    flowers: ['white_camellia', 'lily_of_valley'],
    bonusPct: 22,
    description: '白山茶与晨露铃兰清雅脱俗，如冬末初春的一缕茶香。',
    lore: '老花匠压花笔记里被折角收藏的经典配方。',
  },
  {
    id: 'emerald_dream',
    name: '翡翠梦境',
    flowers: ['jade_hyacinth', 'moon_lily'],
    bonusPct: 24,
    description: '翠青风信子伴随月光铃兰，仿佛置身静谧森林秘境。',
    lore: '传闻能让失眠旅人安然入梦的治愈花艺。',
  },
  {
    id: 'peony_crown',
    name: '霞露华冠',
    flowers: ['dew_peony', 'golden_tulip'],
    bonusPct: 25,
    description: '晨露牡丹与金边郁金香雍容璀璨，是庆典压轴的华美花束。',
    lore: '舞台总监薇薇安一眼便惊叹的谢幕花礼。',
  },
  {
    id: 'aurora_sonata',
    name: '星尘极光曲',
    flowers: ['stardust_cornflower', 'aurora_lily'],
    bonusPct: 30,
    description: '传说级双花共鸣，星尘蓝与极光紫交辉，堪称花艺绝唱。',
    lore: '百年星光温室重现人间的见证。',
  },
];

export const COLLECTION_MILESTONES: Array<{
  count: number;
  title: string;
  rewardCoins: number;
  rewardFertilizer: number;
  rewardPotions?: number;
}> = [
  { count: 5, title: '初级花艺师图鉴', rewardCoins: 80, rewardFertilizer: 2 },
  { count: 9, title: '温室培育学徒', rewardCoins: 160, rewardFertilizer: 3, rewardPotions: 1 },
  { count: 13, title: '稀有花房培育家', rewardCoins: 260, rewardFertilizer: 4, rewardPotions: 1 },
  { count: 16, title: '秘境花语大师', rewardCoins: 380, rewardFertilizer: 5, rewardPotions: 2 },
  { count: 19, title: '全图鉴传奇花匠', rewardCoins: 560, rewardFertilizer: 6, rewardPotions: 3 },
];

export const QUALITY_CONFIG: Record<
  BouquetQuality,
  { label: string; icon: string; color: string; bg: string; valueMult: number; tipBonus: number; xpBonus: number }
> = {
  normal: {
    label: '普通',
    icon: '🌿',
    color: '#5a6b48',
    bg: '#e8eedd',
    valueMult: 1.0,
    tipBonus: 0,
    xpBonus: 0,
  },
  exquisite: {
    label: '精致',
    icon: '✨',
    color: '#b45309',
    bg: '#fef3c7',
    valueMult: 1.28,
    tipBonus: 0.15,
    xpBonus: 6,
  },
  perfect: {
    label: '完美',
    icon: '👑',
    color: '#9333ea',
    bg: '#f3e8ff',
    valueMult: 1.55,
    tipBonus: 0.3,
    xpBonus: 14,
  },
};

export const WRAPPINGS = [
  { id: 'kraft', name: '原木牛皮纸', color: '#d4a373', bonus: 4 },
  { id: 'sage', name: '鼠尾草丝带', color: '#8da277', bonus: 6 },
  { id: 'blush', name: '蜜桃手绘纸', color: '#e8a598', bonus: 8 },
  { id: 'starry', name: '星光绒布', color: '#7c6a9c', bonus: 12 },
];

export const SHOP_DECORS: Record<ShopDecorType, DecorConfig> = {
  rug: {
    type: 'rug',
    name: '拼布暖毯',
    spriteKey: 'decor_rug',
    imagePath: 'assets/sprites/decor_rug.png',
    cost: 65,
    charmBonus: 5,
    description: '手工拼布地毯，让花店地板更温暖舒适（售价+5%）。',
    scale: 0.72,
    isFloorMat: true,
  },
  table: {
    type: 'table',
    name: '圆木茶桌',
    spriteKey: 'decor_table',
    imagePath: 'assets/sprites/decor_table.png',
    cost: 90,
    charmBonus: 8,
    description: '摆着蕾丝与陶瓷茶壶的小圆桌，提升客人好感（售价+8%）。',
    scale: 0.44,
  },
  lamp: {
    type: 'lamp',
    name: '暖光落地灯',
    spriteKey: 'decor_lamp',
    imagePath: 'assets/sprites/decor_lamp.png',
    cost: 110,
    charmBonus: 10,
    description: '傍晚点亮温暖琥珀灯光，减缓晚间体力消耗（售价+10%）。',
    scale: 0.56,
    emitsWarmGlow: true,
  },
  shelf: {
    type: 'shelf',
    name: '木质双层花架',
    spriteKey: 'decor_shelf',
    imagePath: 'assets/sprites/decor_shelf.png',
    cost: 130,
    charmBonus: 12,
    description: '摆满迷你多肉的复古花架，吸引更多稀客光顾（售价+12%）。',
    scale: 0.48,
  },
};

export const KEEPSAKE_DECORS: Record<KeepsakeDecorType, DecorConfig> = {
  ks_grandma_bookmark: {
    type: 'ks_grandma_bookmark',
    name: '老花匠的压花书签',
    spriteKey: 'keepsake_grandma_bookmark',
    imagePath: 'assets/sprites/keepsake_grandma_bookmark.png',
    cost: 0,
    charmBonus: 6,
    description: '夹着四十年前蓝铃干花的暖黄书签画架，承载着小镇钟楼的温柔记忆（售价+6%）。',
    scale: 0.34,
    isKeepsake: true,
    storyCharId: 'grandma',
    unlockHint: '完成桂花婆婆第 2 章剧情解锁',
  },
  ks_grandma_emblem: {
    type: 'ks_grandma_emblem',
    name: '祖母绿花语徽章',
    spriteKey: 'keepsake_grandma_emblem',
    imagePath: 'assets/sprites/keepsake_grandma_emblem.png',
    cost: 0,
    charmBonus: 9,
    description: '小镇花艺公会遗留的祖母绿徽章礼盒，象征失落花语在此重获新生（售价+9%）。',
    scale: 0.3,
    isKeepsake: true,
    storyCharId: 'grandma',
    unlockHint: '完成桂花婆婆第 3 章剧情解锁',
  },
  ks_painter_scroll: {
    type: 'ks_painter_scroll',
    name: '庆典水彩画卷',
    spriteKey: 'keepsake_painter_scroll',
    imagePath: 'assets/sprites/keepsake_painter_scroll.png',
    cost: 0,
    charmBonus: 7,
    description: '苏禾亲手绘制的广场壁画画架，角落里藏着温暖发光的小花店（售价+7%）。',
    scale: 0.42,
    isKeepsake: true,
    storyCharId: 'painter',
    unlockHint: '完成画家苏禾第 2 章剧情解锁',
  },
  ks_painter_brooch: {
    type: 'ks_painter_brooch',
    name: '金穗画笔胸针',
    spriteKey: 'keepsake_painter_brooch',
    imagePath: 'assets/sprites/keepsake_painter_brooch.png',
    cost: 0,
    charmBonus: 9,
    description: '玻璃罩中珍藏的庆典金穗胸针，见证了花艺与水彩的完美共鸣（售价+9%）。',
    scale: 0.32,
    isKeepsake: true,
    storyCharId: 'painter',
    unlockHint: '完成画家苏禾第 3 章剧情解锁',
  },
  ks_traveler_lantern: {
    type: 'ks_traveler_lantern',
    name: '星纹黄铜提灯',
    spriteKey: 'keepsake_traveler_lantern',
    imagePath: 'assets/sprites/keepsake_traveler_lantern.png',
    cost: 0,
    charmBonus: 8,
    description: '旅人诺亚珍藏的星象提灯，傍晚散发暖光并减缓晚间体力消耗（售价+8%）。',
    scale: 0.34,
    isKeepsake: true,
    storyCharId: 'traveler',
    unlockHint: '完成神秘旅人诺亚第 2 章剧情解锁',
    emitsWarmGlow: true,
  },
  ks_traveler_key: {
    type: 'ks_traveler_key',
    name: '星光温室钥匙',
    spriteKey: 'keepsake_traveler_key',
    imagePath: 'assets/sprites/keepsake_traveler_key.png',
    cost: 0,
    charmBonus: 10,
    description: '丝绒枕上系着紫罗兰丝带的黄铜钥匙，铭刻着《花瓣与陶盆》的百年羁绊（售价+10%）。',
    scale: 0.3,
    isKeepsake: true,
    storyCharId: 'traveler',
    unlockHint: '完成神秘旅人诺亚第 3 章剧情解锁',
  },
  ks_courier_badge: {
    type: 'ks_courier_badge',
    name: '疾风邮差徽章',
    spriteKey: 'keepsake_courier_badge',
    imagePath: 'assets/sprites/keepsake_courier_badge.png',
    cost: 0,
    charmBonus: 8,
    description: '嵌着羽毛的铜质邮差纪念摆台，象征花店与镇邮局的极速默契（售价+8%）。',
    scale: 0.3,
    isKeepsake: true,
    storyCharId: 'courier',
    unlockHint: '完成信使阿风第 2 章剧情解锁',
  },
};

export const KEEPSAKE_DECOR_LIST: DecorConfig[] = Object.values(KEEPSAKE_DECORS);

export const DECORS: Record<DecorType, DecorConfig> = {
  ...SHOP_DECORS,
  ...KEEPSAKE_DECORS,
};

/**
 * Curated front-edge display spots along the bottom-front border of the isometric shop floor,
 * where placed story keepsakes naturally showcase without blocking pots or customer paths.
 */
export const KEEPSAKE_FRONT_SLOTS: Array<{ x: number; y: number }> = [
  { x: 512, y: 904 },
  { x: 436, y: 856 },
  { x: 588, y: 856 },
  { x: 360, y: 808 },
  { x: 664, y: 808 },
  { x: 322, y: 760 },
  { x: 702, y: 760 },
];

export const SHOP_UPGRADES: Record<ShopUpgradeId, ShopUpgradeConfig> = {
  pot_cap: {
    id: 'pot_cap',
    name: '扩建花架空间',
    icon: '🪴',
    maxLevel: 4,
    costs: [90, 160, 260, 380],
    description: '扩充花店可摆放的陶土花盆上限，种下更多鲜花与杂交组合。',
    levelLabels: ['上限 8 盆', '上限 10 盆', '上限 12 盆', '上限 14 盆', '上限 16 盆'],
  },
  price_boost: {
    id: 'price_boost',
    name: '精品花艺招牌',
    icon: '💐',
    maxLevel: 4,
    costs: [110, 200, 320, 480],
    description: '打响手绘花店口碑，永久提升所有花束与订单的售价加成。',
    levelLabels: ['售价 +0%', '售价 +12%', '售价 +24%', '售价 +38%', '售价 +55%'],
  },
  stamina_cap: {
    id: 'stamina_cap',
    name: '元气茶歇角',
    icon: '☕',
    maxLevel: 4,
    costs: [85, 150, 240, 350],
    description: '升级即刻恢复体力并永久提高店员体力上限，营业更从容。',
    levelLabels: ['基础上限', '上限 +20', '上限 +40', '上限 +65', '上限 +95'],
  },
  greenhouse_mist: {
    id: 'greenhouse_mist',
    name: '温润花房喷雾',
    icon: '🌿',
    maxLevel: 3,
    costs: [120, 230, 360],
    description: '清甜花香让客人更有耐心，同时加快花盆内的鲜花成长速度。',
    levelLabels: ['基础状态', '耐心+18% · 成长+15%', '耐心+35% · 成长+30%', '耐心+55% · 成长+45%'],
  },
  rare_nursery: {
    id: 'rare_nursery',
    name: '稀有育种温室',
    icon: '🌟',
    maxLevel: 3,
    costs: [140, 260, 420],
    description: 'Lv.1 解锁直接种植已发现的杂交珍稀/稀有/传说花种；更高等级大幅提升变异率！',
    levelLabels: ['基础变异率', '解锁珍稀直种 · 变异+15%', '变异率 +30%', '变异率 +45%'],
  },
};

export const SHOP_UPGRADE_LIST: ShopUpgradeConfig[] = [
  SHOP_UPGRADES.pot_cap,
  SHOP_UPGRADES.price_boost,
  SHOP_UPGRADES.stamina_cap,
  SHOP_UPGRADES.greenhouse_mist,
  SHOP_UPGRADES.rare_nursery,
];

export const POT_PRICE = 55;
export const POTION_PRICE = 35;
export const FERTILIZER_PRICE = 25;

export const PET_OPTIONS: { type: PetType; name: string; spriteKey: string; imagePath: string; desc: string }[] = [
  {
    type: 'cat',
    name: '三花猫「橘子」',
    spriteKey: 'pet_cat',
    imagePath: 'assets/sprites/pet_cat.png',
    desc: '头顶小叶子的粘人三花猫，喜欢在阳光里打盹。',
  },
  {
    type: 'bunny',
    name: '垂耳兔「团子」',
    spriteKey: 'pet_bunny',
    imagePath: 'assets/sprites/pet_bunny.png',
    desc: '耳畔别着粉花的奶油垂耳兔，蹦蹦跳跳迎接客人。',
  },
  {
    type: 'puppy',
    name: '柯基犬「豆豆」',
    spriteKey: 'pet_puppy',
    imagePath: 'assets/sprites/pet_puppy.png',
    desc: '系着绿色方巾的小柯基，摇着尾巴守护花盆。',
  },
  {
    type: 'fox',
    name: '小狐狸「栗子」',
    spriteKey: 'pet_fox',
    imagePath: 'assets/sprites/pet_fox.png',
    desc: '围着鼠尾草绿围巾的暖橘小狐狸，总爱嗅闻新开的花。',
  },
  {
    type: 'hedgehog',
    name: '小刺猬「糯米」',
    spriteKey: 'pet_hedgehog',
    imagePath: 'assets/sprites/pet_hedgehog.png',
    desc: '背上顶着小洋甘菊的圆滚滚刺猬，害羞又治愈。',
  },
];

export const HAIR_STYLES: { id: HairStyle; name: string; icon: string }[] = [
  { id: 'curly', name: '森系自然卷', icon: '🌸' },
  { id: 'twin_buns', name: '元气双丸子', icon: '🍡' },
  { id: 'braids', name: '田园麻花辫', icon: '🌾' },
  { id: 'bob', name: '甜美短波波', icon: '🍄' },
  { id: 'ponytail', name: '清爽高马尾', icon: '🎀' },
  { id: 'long_wavy', name: '温柔长卷发', icon: '✨' },
];

export const HAIR_COLORS: { name: string; hex: string }[] = [
  { name: '栗子红棕', hex: '#9e5a38' },
  { name: '蜂蜜浅金', hex: '#e2b25c' },
  { name: '草莓甜粉', hex: '#e48ea0' },
  { name: '抹茶茶青', hex: '#6c916d' },
  { name: '薰衣草紫', hex: '#947ec2' },
  { name: '焦糖橘棕', hex: '#cf743e' },
  { name: '奶油银白', hex: '#ece3d5' },
  { name: '星空墨蓝', hex: '#43557a' },
];

export const OUTFIT_STYLES: {
  id: OutfitStyle;
  name: string;
  desc: string;
  dressColor: string;
  apronColor: string;
  accentColor: string;
}[] = [
  {
    id: 'sage_apron',
    name: '鼠尾草园艺裙',
    desc: '经典暖杏衬衣配鼠尾草绿口袋围裙',
    dressColor: '#faecd6',
    apronColor: '#7f996c',
    accentColor: '#d98a6c',
  },
  {
    id: 'peach_dress',
    name: '蜜桃碎花裙',
    desc: '温柔蜜桃粉长裙配奶油蕾丝围裙',
    dressColor: '#f3b3a5',
    apronColor: '#fff5e4',
    accentColor: '#d66853',
  },
  {
    id: 'butter_overall',
    name: '奶油背带裙',
    desc: '鹅黄针织衫配焦糖灯芯绒背带裙',
    dressColor: '#fce59e',
    apronColor: '#b97b4b',
    accentColor: '#8da277',
  },
  {
    id: 'sky_sailor',
    name: '晴空水手裙',
    desc: '雾霾蓝水手领连衣裙配白色蝴蝶结',
    dressColor: '#a8cbe3',
    apronColor: '#5c84a6',
    accentColor: '#e88b76',
  },
  {
    id: 'berry_lolita',
    name: '浆果蕾丝裙',
    desc: '莓果红泡泡袖裙配双层荷叶边围裙',
    dressColor: '#d16b78',
    apronColor: '#fdf2e9',
    accentColor: '#f2c14e',
  },
  {
    id: 'starry_cloak',
    name: '星月花房斗篷',
    desc: '暮紫星纹披肩配金边长裙',
    dressColor: '#6d5e94',
    apronColor: '#4e4273',
    accentColor: '#f4c95d',
  },
];

export const HAT_OPTIONS: { id: HatStyle; name: string; icon: string }[] = [
  { id: 'none', name: '无头饰', icon: '🌿' },
  { id: 'straw', name: '田园草帽', icon: '👒' },
  { id: 'beret', name: '焦糖画家帽', icon: '🎨' },
  { id: 'flower_crown', name: '森系花环', icon: '💐' },
  { id: 'ribbon_bow', name: '大蝴蝶结', icon: '🎀' },
  { id: 'cat_ears', name: '毛绒猫耳箍', icon: '🐱' },
  { id: 'daisy_clip', name: '双边雏菊夹', icon: '🌼' },
  { id: 'witch_hat', name: '花房尖尖帽', icon: '🧙' },
];

export const ACCESSORY_OPTIONS: { id: FaceAccessory; name: string; icon: string }[] = [
  { id: 'none', name: '无配饰', icon: '✨' },
  { id: 'glasses', name: '圆框金丝镜', icon: '👓' },
  { id: 'freckles', name: '元气小雀斑', icon: '☀️' },
  { id: 'scarf', name: '暖绒格围巾', icon: '🧣' },
  { id: 'flower_bag', name: '斜挎小花篮', icon: '🧺' },
];

/**
 * Isometric floor diamond coordinates on the 1024x1024 shop_bg.png:
 * Top corner ~(512, 372), bottom corner ~(512, 956), left ~(92, 650), right ~(920, 650).
 * Center: (512, 664), half-width: 400, half-height: 278 — covers the entire wooden floor
 * including the bottom-front display edge without clipping off the floor slab.
 */
export const FLOOR_CENTER_X = 512;
export const FLOOR_CENTER_Y = 664;
export const FLOOR_HALF_W = 400;
export const FLOOR_HALF_H = 278;

export function clampToFloor(x: number, y: number): { x: number; y: number } {
  const dx = (x - FLOOR_CENTER_X) / FLOOR_HALF_W;
  const dy = (y - FLOOR_CENTER_Y) / FLOOR_HALF_H;
  const dist = Math.abs(dx) + Math.abs(dy);
  if (dist <= 0.91) {
    return { x: Math.round(x), y: Math.round(y) };
  }
  const scale = 0.91 / dist;
  return {
    x: Math.round(FLOOR_CENTER_X + dx * scale * FLOOR_HALF_W),
    y: Math.round(FLOOR_CENTER_Y + dy * scale * FLOOR_HALF_H),
  };
}

export function snapToIsoGrid(x: number, y: number): { x: number; y: number } {
  const cellW = 76;
  const cellH = 48;
  const relX = x - FLOOR_CENTER_X;
  const relY = y - FLOOR_CENTER_Y;
  const u = Math.round((relX / (cellW / 2) + relY / (cellH / 2)) / 2);
  const v = Math.round((relY / (cellH / 2) - relX / (cellW / 2)) / 2);
  const snappedX = FLOOR_CENTER_X + (u - v) * (cellW / 2);
  const snappedY = FLOOR_CENTER_Y + (u + v) * (cellH / 2);
  return clampToFloor(snappedX, snappedY);
}

/**
 * Differentiated Customer Archetypes:
 * - impatient: 64%~74% patience, faster decay (1.12x~1.20x), higher fast-service tip (1.24x~1.35x)
 * - normal: 100% patience, 1.0x decay, 1.12x fast tip
 * - patient: 136%~158% patience, slower decay (0.84x~0.90x), brings cozy lore & story moments
 */
export const CUSTOMER_ARCHETYPES: CustomerArchetypeConfig[] = [
  {
    id: 'girl',
    name: '林小晴',
    title: '邻家女孩',
    spriteKey: 'customer_girl',
    imagePath: 'assets/sprites/customer_girl.png',
    type: 'regular',
    badgeLabel: '日常订单',
    temperament: 'normal',
    temperamentLabel: '🌼 随和',
    patienceMult: 1.0,
    patienceDecayRate: 1.0,
    fastTipMult: 1.12,
    bio: '住在街角阁楼的活泼女孩，喜欢把新鲜小花插在窗台玻璃瓶里。',
    preferredPool: ['daisy', 'bluebell', 'sunflower', 'tulip'],
    greetings: [
      '下午好呀！想买一束放在窗台的小花～',
      '闻到花香就走过来了，能帮我包一束花吗？',
      '今天天气真好，想挑几支鲜花带回家！',
    ],
  },
  {
    id: 'grandma',
    name: '桂花婆婆',
    title: '寻找失落花语的老花匠',
    spriteKey: 'customer_grandma',
    imagePath: 'assets/sprites/customer_grandma.png',
    type: 'regular',
    badgeLabel: '慢客稀赏',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    patienceMult: 1.58,
    patienceDecayRate: 0.84,
    fastTipMult: 1.16,
    bio: '年轻时曾照料过镇上的钟楼花园，总带着一本泛黄的压花笔记慢慢赏花。',
    preferredPool: ['daisy', 'bluebell', 'hydrangea', 'lisianthus'],
    greetings: [
      '不急不急，小店主慢慢来，我闻闻花香就很舒心啦～',
      '这木头屋子的花香，让我想起四十年前的钟楼花圃呢。',
      '呀，你的陶盆养得真精神！能替婆婆包一束雅致的花吗？',
    ],
    storyCharId: 'grandma',
  },
  {
    id: 'courier',
    name: '信使阿风',
    title: '急匆匆的镇上信使',
    spriteKey: 'customer_courier',
    imagePath: 'assets/sprites/customer_courier.png',
    type: 'festival',
    badgeLabel: '加急速递',
    temperament: 'impatient',
    temperamentLabel: '⏳ 急性子',
    patienceMult: 0.64,
    patienceDecayRate: 1.2,
    fastTipMult: 1.35,
    bio: '背着邮差包满镇飞奔的快递信使，赶时间但只要服务够快就会大方给高额小费！',
    preferredPool: ['daisy', 'sunflower', 'tulip', 'rose'],
    greetings: [
      '呼哧呼哧——赶着送下一封加急信！拜托越快包好越好，小费管够！',
      '没时间啦没时间啦！收件人等着这束花呢，快帮我扎一束！',
    ],
    storyCharId: 'courier',
  },
  {
    id: 'baker',
    name: '甜点师阿麦',
    title: '赶着出炉的面包甜点师',
    spriteKey: 'customer_baker',
    imagePath: 'assets/sprites/customer_baker.png',
    type: 'festival',
    badgeLabel: '节日订单',
    temperament: 'impatient',
    temperamentLabel: '⏳ 急性子',
    patienceMult: 0.74,
    patienceDecayRate: 1.12,
    fastTipMult: 1.26,
    bio: '隔壁面包房的招牌师傅，烤箱里的可颂只剩几分钟就要出炉，所以总是很着急！',
    preferredPool: ['sunflower', 'tulip', 'rose', 'lisianthus'],
    greetings: [
      '烤箱里的布里欧修马上就要出炉啦！麻烦动作快点帮我包一束庆典花～',
      '面包店周年庆快开张了！快点帮我配好这束花，我请你吃热腾腾的司康！',
    ],
  },
  {
    id: 'painter',
    name: '画家苏禾',
    title: '筹备镇上庆典的年轻画家',
    spriteKey: 'customer_painter',
    imagePath: 'assets/sprites/customer_painter.png',
    type: 'festival',
    badgeLabel: '艺术灵感',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    patienceMult: 1.38,
    patienceDecayRate: 0.9,
    fastTipMult: 1.15,
    bio: '戴着画家帽的温柔青年，正为丰收花海庆典绘制广场壁画，喜欢在店里静静速写。',
    preferredPool: ['sunflower', 'hydrangea', 'tulip', 'lisianthus', 'bluebell'],
    greetings: [
      '你慢慢包扎就好，我正好趁着阳光勾两笔花店的速写～',
      '这几朵花的配色太适合庆典壁画了，可以替我组一束写生花吗？',
    ],
    storyCharId: 'painter',
  },
  {
    id: 'director',
    name: '舞台总监薇薇安',
    title: '赶时间的剧场总监',
    spriteKey: 'customer_noble',
    imagePath: 'assets/sprites/customer_noble.png',
    type: 'rare',
    badgeLabel: '急单贵客',
    temperament: 'impatient',
    temperamentLabel: '⏳ 急性子',
    patienceMult: 0.68,
    patienceDecayRate: 1.16,
    fastTipMult: 1.38,
    bio: '对舞台花艺极其讲究的剧场总监，演出开场在即，迅速交付将赢得丰厚赏金！',
    preferredPool: ['rose', 'lisianthus', 'hydrangea', 'lavender'],
    greetings: [
      '大幕还有十分钟就要拉开！请以最快速度替我准备好谢幕花束，报酬绝不会少！',
      '时间就是舞台的生命！这束花务必精美且迅速！',
    ],
  },
  {
    id: 'traveler',
    name: '星语旅人诺亚',
    title: '守护老屋秘密的神秘旅人',
    spriteKey: 'customer_noble',
    imagePath: 'assets/sprites/customer_noble.png',
    type: 'rare',
    badgeLabel: '稀有访客',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    patienceMult: 1.46,
    patienceDecayRate: 0.86,
    fastTipMult: 1.18,
    bio: '披着星纹斗篷的温和旅人，似乎熟知这座木质花屋百年前作为星光温室的往事。',
    preferredPool: ['lavender', 'rose', 'bluebell', 'hydrangea'],
    greetings: [
      '循着温柔的花香而来……不必匆忙，好花值得细细等待。',
      '这间木屋的星光气息越来越浓了，若能制成这束花，必有厚礼相赠。',
    ],
    storyCharId: 'traveler',
  },
];

export const CUSTOMER_WAIT_SLOTS = [
  { x: 645, y: 585 },
  { x: 565, y: 535 },
];

export const DOOR_POS = { x: 710, y: 545 };
