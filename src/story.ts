import type {
  StoryChapterConfig,
  StoryCharacterConfig,
  StoryCharacterId,
  StorySaveState,
} from './types';

export const STORY_CHARACTERS: Record<StoryCharacterId, StoryCharacterConfig> = {
  grandma: {
    id: 'grandma',
    name: '桂花婆婆',
    role: '寻找失落花语的老花匠',
    spriteKey: 'customer_grandma',
    imagePath: 'assets/sprites/customer_grandma.png',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    favoriteFlower: 'babys_breath',
    bio: '曾在小镇钟楼花圃工作了四十年的慈祥老花匠，随身带着一本泛黄的压花笔记，希望能找回记忆里失传的温情花语。',
  },
  painter: {
    id: 'painter',
    name: '苏禾',
    role: '筹备镇上庆典的年轻画家',
    spriteKey: 'customer_painter',
    imagePath: 'assets/sprites/customer_painter.png',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    favoriteFlower: 'hydrangea',
    bio: '刚搬来小镇不久的青年水彩画家，正负责「丰收花海庆典」的广场主壁画，常来花店寻找自然色彩的灵感。',
  },
  traveler: {
    id: 'traveler',
    name: '诺亚',
    role: '守护老屋秘密的神秘旅人',
    spriteKey: 'customer_noble',
    imagePath: 'assets/sprites/customer_noble.png',
    temperament: 'patient',
    temperamentLabel: '🍃 慢条斯理',
    favoriteFlower: 'starry_rose',
    bio: '身披星纹斗篷的植物学者兼旅人。他曾是这座百年木屋旧主人的学徒，默默守护着「星光温室」的传说。',
  },
  courier: {
    id: 'courier',
    name: '阿风',
    role: '风风火火的镇上信使',
    spriteKey: 'customer_courier',
    imagePath: 'assets/sprites/customer_courier.png',
    temperament: 'impatient',
    temperamentLabel: '⏳ 急性子',
    favoriteFlower: 'rose',
    bio: '全镇跑得最快的年轻邮差，总是争分夺秒把每一封手写信和花礼准时送到居民手中。',
  },
};

export const STORY_CHARACTER_LIST: StoryCharacterConfig[] = [
  STORY_CHARACTERS.grandma,
  STORY_CHARACTERS.painter,
  STORY_CHARACTERS.traveler,
  STORY_CHARACTERS.courier,
];

export function getAffinityRank(affinity: number): { label: string; hearts: string } {
  if (affinity >= 75) return { label: '知己挚友', hearts: '♥♥♥♥' };
  if (affinity >= 45) return { label: '亲切熟客', hearts: '♥♥♥♡' };
  if (affinity >= 20) return { label: '温暖相识', hearts: '♥♥♡♡' };
  return { label: '初遇问候', hearts: '♥♡♡♡' };
}

export function createDefaultStoryState(): StorySaveState {
  return {
    affinities: {
      grandma: 10,
      painter: 5,
      traveler: 5,
      courier: 5,
    },
    completedChapters: {},
    flags: [],
    keepsakes: [],
    pendingChapterIds: [],
    pendingStoryOrders: [],
    completedStoryOrderIds: [],
  };
}

export const STORY_CHAPTERS: StoryChapterConfig[] = [
  // =========================================================
  // 桂花婆婆 · 3 Chapters
  // =========================================================
  {
    id: 'grandma_ch1',
    characterId: 'grandma',
    chapterNum: 1,
    title: '泛黄的压花笔记',
    subtitle: '失落花语的开端',
    sceneBanner: '☀️ 午后暖阳透过木窗，桂花婆婆轻轻翻开一本夹满干花的旧笔记本。',
    triggerHint: '完成任意 1 笔客人订单，或进入第 2 天营业后触发',
    beats: [
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '孩子，闻着你店里的泥土与花香，婆婆心里一下子静了下来。四十年前，镇上钟楼旁也有这样一座小花圃……',
      },
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '你看这本压花笔记，好多页都被雨水浸淡了。我只记得当年最受欢迎的一束花，是用雏菊和蓝铃花配成的「晨曦微风」。',
      },
    ],
    choices: [
      {
        id: 'grandma_ch1_a',
        label: '🫖 沏一壶热花茶，请婆婆细细讲讲往事',
        hint: '好感 ++ · 获赠蓝铃花与金币 · 开启婆婆的专属委托',
        affinityDelta: 22,
        responseSpeaker: '桂花婆婆',
        responseText: '哎呀，真是个贴心的孩子！喝了你的茶，我又想起好多细节呢。过会儿婆婆再来向你订一束「晨曦微风」，好吗？',
        branchTag: '茶香聆听',
        branchFlag: 'grandma_tea',
        rewards: {
          coins: 45,
          flowers: { bluebell: 2, daisy: 1 },
          storyOrder: {
            id: 'order_grandma_ch1',
            characterId: 'grandma',
            title: '婆婆的晨曦微风',
            flowers: ['daisy', 'bluebell'],
            dialogue: '孩子，我把当年的绸带带来了，能帮婆婆包一束「雏菊 + 蓝铃花」吗？',
            rewardCoins: 115,
          },
        },
      },
      {
        id: 'grandma_ch1_b',
        label: '📖 仔细临摹干花标本，整理进花店图鉴',
        hint: '好感 + · 获赠魔法培育肥×2 · 开启婆婆的专属委托',
        affinityDelta: 16,
        responseSpeaker: '桂花婆婆',
        responseText: '太好啦！有人愿意把这些老花语记进图鉴里，它们就不会再失传了。这两袋我珍藏的培育肥送给你试试杂交吧！',
        branchTag: '图鉴记录',
        branchFlag: 'grandma_archive',
        rewards: {
          fertilizers: 2,
          flowers: { bluebell: 1 },
          storyOrder: {
            id: 'order_grandma_ch1',
            characterId: 'grandma',
            title: '婆婆的晨曦微风',
            flowers: ['daisy', 'bluebell'],
            dialogue: '我来取那束「雏菊 + 蓝铃花」啦，不着急，慢慢包就好～',
            rewardCoins: 115,
          },
        },
      },
    ],
  },
  {
    id: 'grandma_ch2',
    characterId: 'grandma',
    chapterNum: 2,
    title: '钟楼下的满天星',
    subtitle: '记忆拼图渐次清晰',
    sceneBanner: '🌤️ 桂花婆婆捧着刚刚包好的花束，眼眶微微泛红，嘴角却满是笑意。',
    triggerHint: '完成桂花婆婆的「晨曦微风」剧情委托，或发现「满天星」后触发',
    beats: [
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '就是这个味道！当年钟楼守钟人临走前，把雏菊与蓝铃花种在相邻的陶盆里，竟开出了满天繁星般的奶白小花……',
      },
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '他叫它「满天星」，说是愿每个晚归的旅人抬头都有微光相伴。如今我年纪大了，想把这枚压花书签托付给懂花的人。',
      },
    ],
    choices: [
      {
        id: 'grandma_ch2_a',
        label: '🌟 约定在花店培育出「满天星」送给钟楼',
        hint: '好感 ++ · 获得信物「压花书签」+ 培育肥×2 + 80🪙',
        affinityDelta: 24,
        responseSpeaker: '桂花婆婆',
        responseText: '好孩子！雏菊和蓝铃花种在相邻陶盆里就能杂交出满天星。等它盛开那天，我们一起放在钟楼窗台！',
        branchTag: '星火约定',
        branchFlag: 'grandma_promise',
        rewards: {
          coins: 80,
          fertilizers: 2,
          keepsake: {
            id: 'ks_grandma_bookmark',
            name: '老花匠的压花书签',
            icon: '🔖',
            desc: '夹着四十年前蓝铃干花的暖黄书签，承载着小镇钟楼的温柔记忆。',
            characterId: 'grandma',
          },
        },
      },
      {
        id: 'grandma_ch2_b',
        label: '💐 建议把满天星的故事印成花束小卡片',
        hint: '好感 + · 获得信物「压花书签」+ 蜂蜜药水×1 + 110🪙',
        affinityDelta: 18,
        responseSpeaker: '桂花婆婆',
        responseText: '这个主意真妙！让每一位买花的镇民都能读到这段花语，守钟人知道了也会很开心吧。',
        branchTag: '花语卡片',
        branchFlag: 'grandma_cards',
        rewards: {
          coins: 110,
          potions: 1,
          keepsake: {
            id: 'ks_grandma_bookmark',
            name: '老花匠的压花书签',
            icon: '🔖',
            desc: '夹着四十年前蓝铃干花的暖黄书签，承载着小镇钟楼的温柔记忆。',
            characterId: 'grandma',
          },
        },
      },
    ],
  },
  {
    id: 'grandma_ch3',
    characterId: 'grandma',
    chapterNum: 3,
    title: '跨越四十年的花信',
    subtitle: '老花匠的传承',
    sceneBanner: '🌇 夕阳洒满木屋，桂花婆婆郑重递出一个系着丝带的木盒。',
    triggerHint: '完成第 2 章，且图鉴发现 ≥ 8 种花卉（或桂花婆婆好感 ≥ 50）',
    beats: [
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '看着你的小花店一天比一天热闹，连失传多年的稀有花朵都重新绽放了，婆婆心里说不出的欢喜。',
      },
      {
        speaker: '桂花婆婆',
        portrait: 'assets/sprites/customer_grandma.png',
        text: '这枚祖母绿花语徽章，是当年小镇花艺公会的纪念。从今天起，就由你来续写这本压花笔记吧！',
      },
    ],
    choices: [
      {
        id: 'grandma_ch3_a',
        label: '🌿 郑重接过徽章，邀请婆婆常来做花店顾问',
        hint: '好感 MAX · 获得信物「祖母绿花语徽章」+ 200🪙 + 培育肥×3 + 药水×1',
        affinityDelta: 30,
        responseSpeaker: '桂花婆婆',
        responseText: '呵呵，那婆婆以后可要天天来蹭热茶喝啦！愿你的花瓣与陶盆永远温暖常青～',
        branchTag: '薪火相传',
        branchFlag: 'grandma_heir',
        rewards: {
          coins: 200,
          fertilizers: 3,
          potions: 1,
          keepsake: {
            id: 'ks_grandma_emblem',
            name: '祖母绿花语徽章',
            icon: '🏅',
            desc: '小镇花艺公会遗留的复古胸针，象征失落花语在此重获新生。',
            characterId: 'grandma',
          },
        },
      },
    ],
  },

  // =========================================================
  // 画家苏禾 · 3 Chapters
  // =========================================================
  {
    id: 'painter_ch1',
    characterId: 'painter',
    chapterNum: 1,
    title: '褪色的广场壁画',
    subtitle: '庆典色彩的难题',
    sceneBanner: '🎨 年轻画家苏禾抱着画板走进花店，眉间沾着一点天蓝色水彩。',
    triggerHint: '进入第 2 天营业，或累计售出 3 束花后触发',
    beats: [
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '你好呀，店主！我正在帮镇上重绘「丰收花海庆典」的广场壁画，可是画到中央花坛时怎么调色都觉得少了点生命力……',
      },
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '我想请你以花艺师的眼光帮我选定主色调——你觉得今年庆典的壁画，应该呈现怎样的花海气息？',
      },
    ],
    choices: [
      {
        id: 'painter_ch1_warm',
        label: '🌻 推荐「暖阳金橙系」：向日葵与郁金香的热烈欢歌',
        hint: '决定壁画暖色路线 · 好感 ++ · 开启苏禾专属写生委托',
        affinityDelta: 20,
        responseSpeaker: '苏禾',
        responseText: '太棒了！向日葵的琥珀金配珊瑚粉郁金香，一定能让整个广场亮起来！我回头就来向你订一束写生样本！',
        branchTag: '暖阳壁画',
        branchFlag: 'mural_warm',
        rewards: {
          coins: 50,
          flowers: { sunflower: 1, tulip: 1 },
          storyOrder: {
            id: 'order_painter_ch1',
            characterId: 'painter',
            title: '庆典暖阳写生束',
            flowers: ['sunflower', 'tulip'],
            dialogue: '画架支好啦！请帮我包一束「向日葵 + 郁金香」，我要照着它给壁画上色～',
            rewardCoins: 130,
          },
        },
      },
      {
        id: 'painter_ch1_pastel',
        label: '💠 推荐「柔雾蓝紫系」：绣球花与洋桔梗的梦幻诗意',
        hint: '决定壁画柔彩路线 · 好感 ++ · 开启苏禾专属写生委托',
        affinityDelta: 20,
        responseSpeaker: '苏禾',
        responseText: '好温柔的配色！淡蓝绣球搭配香槟色洋桔梗，像清晨的薄雾一样治愈！我马上去准备画布，回头来取花束！',
        branchTag: '柔雾壁画',
        branchFlag: 'mural_pastel',
        rewards: {
          coins: 50,
          flowers: { hydrangea: 1, lisianthus: 1 },
          storyOrder: {
            id: 'order_painter_ch1',
            characterId: 'painter',
            title: '雨后云笺写生束',
            flowers: ['hydrangea', 'lisianthus'],
            dialogue: '调色盘洗干净啦！请帮我包一束「绣球花 + 洋桔梗」，就等你这抹灵感色彩了～',
            rewardCoins: 145,
          },
        },
      },
      {
        id: 'painter_ch1_sketch',
        label: '🏡 邀请他坐在花店茶桌旁，边赏花边构思',
        hint: '好感 + · 获赠培育肥×2 · 开启苏禾专属写生委托',
        affinityDelta: 16,
        responseSpeaker: '苏禾',
        responseText: '真可以吗？你店里的木头香味太让人放松了！这两袋我在集市淘来的培育肥就当茶位费啦！',
        branchTag: '店中写生',
        branchFlag: 'mural_cozy',
        rewards: {
          fertilizers: 2,
          storyOrder: {
            id: 'order_painter_ch1',
            characterId: 'painter',
            title: '庆典暖阳写生束',
            flowers: ['sunflower', 'tulip'],
            dialogue: '构图完成啦！帮我包一束「向日葵 + 郁金香」做最后的色彩参考吧～',
            rewardCoins: 130,
          },
        },
      },
    ],
  },
  {
    id: 'painter_ch2',
    characterId: 'painter',
    chapterNum: 2,
    title: '画布上的晨露光影',
    subtitle: '壁画初具雏形',
    sceneBanner: '🖼️ 苏禾展开一卷手绘水彩草图，画面角落里竟画着你的木质小花店！',
    triggerHint: '完成苏禾的写生委托后触发',
    beats: [
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '多亏了你包扎的写生花束，广场壁画已经画完大半了！你看，我还偷偷把《花瓣与陶盆》的木屋窗台画进了右下角。',
      },
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '不过庆典开幕那天，镇长希望壁画前能摆放一束真正能呼应画面的焦点花礼，你觉得该怎么点睛？',
      },
    ],
    choices: [
      {
        id: 'painter_ch2_a',
        label: '✨ 用稀有杂交花朵作为视觉焦点，惊艳全镇',
        hint: '好感 ++ · 获得信物「庆典水彩画卷」+ 培育肥×2 + 95🪙',
        affinityDelta: 24,
        responseSpeaker: '苏禾',
        responseText: '绝妙的想法！听说把郁金香和向日葵相邻培育就能绽放「金边郁金香」，我这就把它的金色光泽预留在画布中心！',
        branchTag: '稀有聚焦',
        branchFlag: 'painter_rare_focus',
        rewards: {
          coins: 95,
          fertilizers: 2,
          keepsake: {
            id: 'ks_painter_scroll',
            name: '庆典水彩画卷',
            icon: '🎨',
            desc: '苏禾亲手绘制的广场壁画定稿卷轴，角落里藏着温暖发光的小花店。',
            characterId: 'painter',
          },
        },
      },
      {
        id: 'painter_ch2_b',
        label: '🎀 让镇上孩子们一起把小花插在壁画花架上',
        hint: '好感 ++ · 获得信物「庆典水彩画卷」+ 蜂蜜药水×1 + 120🪙',
        affinityDelta: 22,
        responseSpeaker: '苏禾',
        responseText: '画面和现实连在一起的感觉太动人了！这卷水彩初稿送给你留念，开幕那天你一定要来做特邀嘉宾！',
        branchTag: '共创花墙',
        branchFlag: 'painter_community',
        rewards: {
          coins: 120,
          potions: 1,
          keepsake: {
            id: 'ks_painter_scroll',
            name: '庆典水彩画卷',
            icon: '🎨',
            desc: '苏禾亲手绘制的广场壁画定稿卷轴，角落里藏着温暖发光的小花店。',
            characterId: 'painter',
          },
        },
      },
    ],
  },
  {
    id: 'painter_ch3',
    characterId: 'painter',
    chapterNum: 3,
    title: '花海庆典的开幕',
    subtitle: '全镇的掌声与花香',
    sceneBanner: '🎊 丰收花海庆典盛大揭幕，广场上飘满五彩纸屑与芬芳花瓣！',
    triggerHint: '完成第 2 章，且进入第 4 天营业（或累计售出 8 束花）后触发',
    beats: [
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '揭幕成功啦！好多镇民一眼就认出了画里的《花瓣与陶盆》，说最近路过你家窗台总觉得心情特别治愈！',
      },
      {
        speaker: '苏禾',
        portrait: 'assets/sprites/customer_painter.png',
        text: '庆典委员会把这笔谢礼和这枚金穗画笔胸针颁给了我们俩——没有你的花朵，这幅画绝不会这么鲜活。',
      },
    ],
    choices: [
      {
        id: 'painter_ch3_a',
        label: '🥂 举杯同庆，约定明年庆典继续携手合作！',
        hint: '好感 MAX · 获得信物「金穗画笔胸针」+ 220🪙 + 晨露牡丹×1',
        affinityDelta: 30,
        responseSpeaker: '苏禾',
        responseText: '一言为定！等冬天飘雪时，我还想来你店里画一幅《冬日暖灯花房》呢！',
        branchTag: '庆典搭档',
        branchFlag: 'painter_partner',
        rewards: {
          coins: 220,
          flowers: { dew_peony: 1 },
          keepsake: {
            id: 'ks_painter_brooch',
            name: '金穗画笔胸针',
            icon: '🖌️',
            desc: '丰收花海庆典颁发的纪念胸针，见证了花艺与水彩的完美共鸣。',
            characterId: 'painter',
          },
        },
      },
    ],
  },

  // =========================================================
  // 神秘旅人诺亚 · 3 Chapters
  // =========================================================
  {
    id: 'traveler_ch1',
    characterId: 'traveler',
    chapterNum: 1,
    title: '阁楼钥匙与星光花香',
    subtitle: '木质老屋的百年秘密',
    sceneBanner: '🌙 暮色微凉，披着星纹斗篷的旅人诺亚轻轻抚过花店的橡木门框。',
    triggerHint: '发现任意 1 种杂交花卉（珍稀/稀有/传说），或进入第 3 天营业后触发',
    beats: [
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '原来这座老屋迎来了新的主理人……你可知道，一百年前这里曾是学者们追寻「星尘花」的星光温室？',
      },
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '你的照料手法唤醒了土壤里沉睡的微光。如果愿意，我想把老师留下的半份星图育种笔记交给你。',
      },
    ],
    choices: [
      {
        id: 'traveler_ch1_a',
        label: '✨ 好奇追问星光温室的传说，接下育种考题',
        hint: '好感 ++ · 获赠薰衣草×2 + 培育肥×2 · 开启诺亚专属委托',
        affinityDelta: 22,
        responseSpeaker: '诺亚',
        responseText: '你的眼里闪烁着真正的求知欲。把玫瑰与薰衣草种在相邻陶盆，或许就能唤醒星光。先替我准备一束薰衣草与玫瑰吧。',
        branchTag: '探秘星图',
        branchFlag: 'traveler_curious',
        rewards: {
          fertilizers: 2,
          flowers: { lavender: 2 },
          storyOrder: {
            id: 'order_traveler_ch1',
            characterId: 'traveler',
            title: '星光前奏花束',
            flowers: ['lavender', 'rose'],
            dialogue: '星象将至，可以替我包扎一束「薰衣草 + 玫瑰」用来唤醒老屋的花香记忆吗？',
            rewardCoins: 175,
          },
        },
      },
      {
        id: 'traveler_ch1_b',
        label: '🌿 微笑表示比起传说，更想守护当下每朵花的温柔',
        hint: '好感 ++ · 获赠 90🪙 + 蜂蜜药水×1 · 开启诺亚专属委托',
        affinityDelta: 20,
        responseSpeaker: '诺亚',
        responseText: '……说得真好。老师当年也常说，奇迹从不在远方，只在日复一日的耐心浇灌里。我过会儿来向你定制一束花。',
        branchTag: '守护当下',
        branchFlag: 'traveler_gentle',
        rewards: {
          coins: 90,
          potions: 1,
          storyOrder: {
            id: 'order_traveler_ch1',
            characterId: 'traveler',
            title: '星光前奏花束',
            flowers: ['lavender', 'rose'],
            dialogue: '又见面了，店主。能为我包一束「薰衣草 + 玫瑰」吗？我不赶时间。',
            rewardCoins: 175,
          },
        },
      },
    ],
  },
  {
    id: 'traveler_ch2',
    characterId: 'traveler',
    chapterNum: 2,
    title: '月光下的玻璃花房',
    subtitle: '传说花卉的线索',
    sceneBanner: '🌌 地板缝隙间隐约浮现出古老的星象刻痕，诺亚点亮了一盏提灯。',
    triggerHint: '完成诺亚的专属委托，或发现 ≥ 2 种稀有/传说花卉后触发',
    beats: [
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '你包扎的花束让星纹共鸣了！看，老师留下的最后两道传说配方终于显现——',
      },
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '「蓝铃花 + 薰衣草」可孕育星尘矢车菊，「洋桔梗 + 向日葵」则能呼唤极光月百合。你想先收藏哪份馈赠？',
      },
    ],
    choices: [
      {
        id: 'traveler_ch2_a',
        label: '🌠 接受星尘育种礼包（魔法培育肥×3 + 蓝铃/薰衣草）',
        hint: '好感 ++ · 助力冲刺传说花卉 · 获得信物「星纹提灯」',
        affinityDelta: 24,
        responseSpeaker: '诺亚',
        responseText: '祝你的陶盆早日绽放星尘与极光！这盏伴我行过山海的星纹提灯，就留在温室里为你照路吧。',
        branchTag: '追寻传说',
        branchFlag: 'traveler_mythic_hunt',
        rewards: {
          fertilizers: 3,
          flowers: { bluebell: 1, lavender: 1 },
          keepsake: {
            id: 'ks_traveler_lantern',
            name: '星纹黄铜提灯',
            icon: '🏮',
            desc: '旅人诺亚珍藏的星象提灯，灯芯散发着淡淡薰衣草清香。',
            characterId: 'traveler',
          },
        },
      },
      {
        id: 'traveler_ch2_b',
        label: '🪙 接受旅人资助经费（160🪙 + 蜂蜜药水×2）',
        hint: '好感 + · 充实店铺资金 · 获得信物「星纹提灯」',
        affinityDelta: 18,
        responseSpeaker: '诺亚',
        responseText: '扩建花架、添置暖灯，同样是让老屋重焕生机的好办法。期待见证你创造的奇迹。',
        branchTag: '复兴老屋',
        branchFlag: 'traveler_rebuild',
        rewards: {
          coins: 160,
          potions: 2,
          keepsake: {
            id: 'ks_traveler_lantern',
            name: '星纹黄铜提灯',
            icon: '🏮',
            desc: '旅人诺亚珍藏的星象提灯，灯芯散发着淡淡薰衣草清香。',
            characterId: 'traveler',
          },
        },
      },
    ],
  },
  {
    id: 'traveler_ch3',
    characterId: 'traveler',
    chapterNum: 3,
    title: '星尘重燃之夜',
    subtitle: '温室传说圆满落幕',
    sceneBanner: '✨ 满屋花香在月色中轻轻发光，诺亚摘下兜帽，露出了如释重负的微笑。',
    triggerHint: '完成第 2 章，且发现任意传说花（或图鉴 ≥ 12 种）后触发',
    beats: [
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '我寻找了十年的星光温室，原来从未消失——它只是在等待一位真正热爱草木的守护者。',
      },
      {
        speaker: '诺亚',
        portrait: 'assets/sprites/customer_noble.png',
        text: '这把阁楼的黄铜钥匙从此正式归你所有。以后我不再是匆匆过客，而是你花店的常客朋友。',
      },
    ],
    choices: [
      {
        id: 'traveler_ch3_a',
        label: '🗝️ 收下星光温室钥匙，欢迎诺亚随时回家喝茶',
        hint: '好感 MAX · 获得信物「星光温室钥匙」+ 260🪙 + 星尘矢车菊×1',
        affinityDelta: 30,
        responseSpeaker: '诺亚',
        responseText: '谢谢你，主理人。今晚的星光，比百年前的任何一夜都要温暖。',
        branchTag: '星光永续',
        branchFlag: 'traveler_finale',
        rewards: {
          coins: 260,
          flowers: { stardust_cornflower: 1 },
          keepsake: {
            id: 'ks_traveler_key',
            name: '星光温室钥匙',
            icon: '🗝️',
            desc: '系着紫罗兰丝带的古老黄铜钥匙，铭刻着《花瓣与陶盆》的百年羁绊。',
            characterId: 'traveler',
          },
        },
      },
    ],
  },

  // =========================================================
  // 信使阿风 · 2 Chapters
  // =========================================================
  {
    id: 'courier_ch1',
    characterId: 'courier',
    chapterNum: 1,
    title: '迟到五分钟的告白花束',
    subtitle: '风风火火的求助',
    sceneBanner: '💨 木门砰地被推开，信使阿风气喘吁吁地冲了进来，帽子都跑歪了！',
    triggerHint: '招待任意急性子客人，或进入第 2 天营业后触发',
    beats: [
      {
        speaker: '信使阿风',
        portrait: 'assets/sprites/customer_courier.png',
        text: '救命啊店主！刚才过石桥时躲一只窜出来的小橘猫，我把客人托付的告白玫瑰摔散了，离约定时间只剩五分钟！',
      },
      {
        speaker: '信使阿风',
        portrait: 'assets/sprites/customer_courier.png',
        text: '要是迟到了，人家一辈子的幸福可就耽误在我手里了！店主快帮我想想办法！',
      },
    ],
    choices: [
      {
        id: 'courier_ch1_fast',
        label: '⚡ 立刻修剪新鲜花枝，十秒包出一束更精美的花！',
        hint: '好感 ++ · 获赠 75🪙 + 玫瑰×1 · 开启阿风加急委托',
        affinityDelta: 22,
        responseSpeaker: '信使阿风',
        responseText: '哇塞！你的手速也太神了吧！比原来那束还漂亮十倍！等我送完这趟，立马把镇上的花礼急单全介绍给你！',
        branchTag: '神速救急',
        branchFlag: 'courier_speed',
        rewards: {
          coins: 75,
          flowers: { rose: 1 },
          storyOrder: {
            id: 'order_courier_ch1',
            characterId: 'courier',
            title: '阿风的疾风告白急单',
            flowers: ['rose', 'tulip'],
            dialogue: '又来急单啦！需要「玫瑰 + 郁金香」，动作快的话小费翻倍给你！',
            rewardCoins: 155,
          },
        },
      },
      {
        id: 'courier_ch1_calm',
        label: '🍯 先递一杯蜂蜜水让他顺顺气，再附上一张手写祝福卡',
        hint: '好感 ++ · 获赠蜂蜜药水×1 + 55🪙 · 开启阿风加急委托',
        affinityDelta: 20,
        responseSpeaker: '信使阿风',
        responseText: '咕嘟咕嘟——呼，心脏终于不乱跳了！连手写卡片都替我想到了，收信人肯定会感动哭的！',
        branchTag: '暖心卡片',
        branchFlag: 'courier_card',
        rewards: {
          coins: 55,
          potions: 1,
          storyOrder: {
            id: 'order_courier_ch1',
            characterId: 'courier',
            title: '阿风的疾风告白急单',
            flowers: ['rose', 'tulip'],
            dialogue: '这次我稳稳跑过来的！拜托帮我包一束「玫瑰 + 郁金香」吧！',
            rewardCoins: 155,
          },
        },
      },
    ],
  },
  {
    id: 'courier_ch2',
    characterId: 'courier',
    chapterNum: 2,
    title: '全镇最快的花香速递',
    subtitle: '金牌速递合作达成',
    sceneBanner: '📮 阿风得意地拍拍邮差包，递来一封盖着红蜡印的感谢信！',
    triggerHint: '完成阿风的加急委托（或达成 ≥ 3 连击）后触发',
    beats: [
      {
        speaker: '信使阿风',
        portrait: 'assets/sprites/customer_courier.png',
        text: '大捷报！那对恋人成功牵手啦，还特地写信夸咱们《花瓣与陶盆》的花又鲜又快！',
      },
      {
        speaker: '信使阿风',
        portrait: 'assets/sprites/customer_courier.png',
        text: '我决定把这枚「疾风邮差徽章」送给你！以后只要看到我进店，尽管拿出最快手速，绝对赚得盆满钵满！',
      },
    ],
    choices: [
      {
        id: 'courier_ch2_a',
        label: '🤝 击掌成交！正式结成「花香速递同盟」',
        hint: '好感 MAX · 获得信物「疾风邮差徽章」+ 180🪙 + 药水×1 + 培育肥×2',
        affinityDelta: 30,
        responseSpeaker: '信使阿风',
        responseText: '耶！花香配疾风，全镇第一组合正式出道！我先去送下一班信啦，回头见！',
        branchTag: '速递同盟',
        branchFlag: 'courier_ally',
        rewards: {
          coins: 180,
          potions: 1,
          fertilizers: 2,
          keepsake: {
            id: 'ks_courier_badge',
            name: '疾风邮差徽章',
            icon: '🪶',
            desc: '嵌着小小羽毛的铜质邮差徽章，象征《花瓣与陶盆》与镇邮局的极速默契。',
            characterId: 'courier',
          },
        },
      },
    ],
  },
];

export function getChapterById(id: string): StoryChapterConfig | undefined {
  return STORY_CHAPTERS.find((c) => c.id === id);
}

export function getChaptersByCharacter(charId: StoryCharacterId): StoryChapterConfig[] {
  return STORY_CHAPTERS.filter((c) => c.characterId === charId).sort((a, b) => a.chapterNum - b.chapterNum);
}
