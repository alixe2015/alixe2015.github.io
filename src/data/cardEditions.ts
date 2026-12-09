import { CardEdition, PostcardEntry, PostcardTheme, SensoryDimension } from '../types';

export interface EditionPresetImage {
  label: string;
  url: string;
}

export interface EditionConfig {
  id: CardEdition;
  name: string;
  stageLabel: string;
  audienceSummary: string;
  focusDirection: string;
  isPriorityCore: boolean;
  priorityTag?: string;
  sealTitle: string;
  sealEnglish: string;
  sealColorHex: string;
  accentTextClass: string;
  defaultTheme: PostcardTheme;
  defaultDimension: SensoryDimension;
  defaultMoodTag: string;
  defaultLocation: string;
  recipientPlaceholder: string;
  occasionPlaceholder: string;
  senderPlaceholder: string;
  noteLabel: string;
  notePlaceholder: string;
  audioGuideHint: string;
  prompts: string[];
  presetImages: EditionPresetImage[];
}

export const CARD_EDITIONS: EditionConfig[] = [
  {
    id: 'fushou',
    name: '《福寿卡》',
    stageLabel: '老年人 · 一老核心',
    audienceSummary: '老年人及长辈家属 / 敬老公益',
    focusDirection: '亲情记忆留存，长辈寄托',
    isPriorityCore: true,
    priorityTag: '核心价值 · 一老',
    sealTitle: '福寿安康',
    sealEnglish: 'LONGEVITY',
    sealColorHex: '#9b2c2c',
    accentTextClass: 'text-[#9b2c2c] dark:text-[#f5b4b4]',
    defaultTheme: 'warm-paper',
    defaultDimension: 'unspoken',
    defaultMoodTag: '岁月荣光',
    defaultLocation: '故乡庭院 · 温暖窗前',
    recipientPlaceholder: '如：84岁 · 留给小孙女与全家',
    occasionPlaceholder: '如：八十大寿留念 / 银发记忆留存',
    senderPlaceholder: '如：外婆亲声口述 / 女儿陪录',
    noteLabel: '长辈寄托与传家说明（大字高清排版，便于老人与后辈共读）',
    notePlaceholder: '写下长辈一生最骄傲的回忆，或最想嘱咐儿孙记住的一句贴心话...',
    audioGuideHint: '录一段长辈真实乡音、嘱托或温和笑声（支持家属陪录）',
    prompts: [
      '走过这一生，最想嘱咐儿孙记住的一句贴心话是什么？',
      '年轻时最难忘的一场风雪、一张合影或最引以为傲的事是什么？',
      '此刻听见晚辈叫您一声，心里最安稳、最牵挂的念想是什么？',
    ],
    presetImages: [
      { label: '金秋晨光天安门', url: '/src/assets/images/scenic_tiananmen_autumn_1796788221680.jpg' },
      { label: '万里长城朝阳', url: '/src/assets/images/scenic_great_wall_sunrise_1796788219503.jpg' },
      { label: '长辈慈祥肖像', url: '/src/assets/images/elder_sample_portrait_1796788222076.jpg' },
      { label: '桂林山水故土', url: '/src/assets/images/scenic_guilin_river_mist_1796788220118.jpg' },
    ],
  },
  {
    id: 'fusui',
    name: '《福岁卡》',
    stageLabel: '青少年 · 一小核心',
    audienceSummary: '青少年、儿童与家长亲子',
    focusDirection: '成长岁月记录，亲子感情交流',
    isPriorityCore: true,
    priorityTag: '核心价值 · 一小',
    sealTitle: '岁岁向荣',
    sealEnglish: 'GROWTH',
    sealColorHex: '#1e6b52',
    accentTextClass: 'text-[#1e6b52] dark:text-[#86d9ba]',
    defaultTheme: 'polaroid',
    defaultDimension: 'adventure',
    defaultMoodTag: '向阳生长',
    defaultLocation: '林荫小道 · 放学归途',
    recipientPlaceholder: '如：9岁 · 寄给18岁时的自己',
    occasionPlaceholder: '如：小学三年级秋游 / 十岁成长礼',
    senderPlaceholder: '如：妈妈陪小满一起录',
    noteLabel: '成长岁时记录与亲子对话说明（记下此刻身高、心愿或父母寄语）',
    notePlaceholder: '记下今年新学会的本领、小小心愿，或爸爸妈妈想封存到成年再拆开的一句话...',
    audioGuideHint: '录下孩子此时此刻清脆的声音，或亲子一问一答的双声道回忆',
    prompts: [
      '这一岁学会了什么新本领？有什么悄悄话想留给长大后的自己听？',
      '此刻牵着孩子的手走路，爸爸妈妈最舍不得遗忘哪个小动作？',
      '今年最勇敢的一次尝试是什么？还记得当时风吹在脸上的感觉吗？',
    ],
    presetImages: [
      { label: '暖阳林荫亲子行', url: '/src/assets/images/fusui_youth_growth_walk_1796808045637.jpg' },
      { label: '逆光拾起银杏叶', url: '/src/assets/images/daily_sunset_hands_leaf_1792073758668.jpg' },
      { label: '清晨水杯微光', url: '/src/assets/images/daily_morning_kitchen_light_1792073759655.jpg' },
      { label: '金色麦浪故野', url: '/src/assets/images/scenic_golden_wheat_homeland_1796788220847.jpg' },
    ],
  },
  {
    id: 'fuxin',
    name: '《福心卡》',
    stageLabel: '年轻人 · 恋爱表白',
    audienceSummary: '恋爱伴侣 / 告白纪念人群',
    focusDirection: '青年恋爱表白，仪式感表达',
    isPriorityCore: false,
    sealTitle: '心心相印',
    sealEnglish: 'HEARTFELT',
    sealColorHex: '#b83b65',
    accentTextClass: 'text-[#b83b65] dark:text-[#f5a7c0]',
    defaultTheme: 'warm-paper',
    defaultDimension: 'breath',
    defaultMoodTag: '怦然心动',
    defaultLocation: '街角咖啡座 · 黄昏灯影',
    recipientPlaceholder: '如：致阿澈 · 相识第365天',
    occasionPlaceholder: '如：告白仪式 / 恋爱周年纪念',
    senderPlaceholder: '如：在街头偷偷为你录',
    noteLabel: '心意说明与告白信笺（正面定格照片，背面封存心跳原声）',
    notePlaceholder: '写下平时当面有点害羞没说出口的心里话，留作两个人的有声信物...',
    audioGuideHint: '读出那句藏在心底的表白或约定，真实呼吸声就是最好的仪式感',
    prompts: [
      '第一次心跳加速或想牵住对方手的那一秒，周围是什么声音？',
      '如果把今天当成恋爱里的一个小仪式，最想亲口对Ta说哪句话？',
      '平时总觉得肉麻说不出口的喜欢，趁现在用真实的声音留下来吧。',
    ],
    presetImages: [
      { label: '黄昏花束与信笺', url: '/src/assets/images/fuxin_youth_love_letter_1796808045168.jpg' },
      { label: '雨夜霓虹漫步', url: '/src/assets/images/daily_night_rain_lights_1792074478766.jpg' },
      { label: '海边潮落足迹', url: '/src/assets/images/daily_seaside_steps_dusk_1792073758759.jpg' },
      { label: '篝火微光对视', url: '/src/assets/images/daily_bonfire_spark_1792074478702.jpg' },
    ],
  },
  {
    id: 'fule',
    name: '《福乐卡》',
    stageLabel: '成年人 · 节日祝福',
    audienceSummary: '亲友同事 / 节日问候礼赠',
    focusDirection: '人与人感情交流，节日祝福传递',
    isPriorityCore: false,
    sealTitle: '喜乐常安',
    sealEnglish: 'BLESSING',
    sealColorHex: '#a3681e',
    accentTextClass: 'text-[#a3681e] dark:text-[#ecc888]',
    defaultTheme: 'sepia',
    defaultDimension: 'tactile',
    defaultMoodTag: '欢聚暖意',
    defaultLocation: '灯笼庭院 · 晚茶桌畔',
    recipientPlaceholder: '如：致远方的老友与师长',
    occasionPlaceholder: '如：中秋家宴 / 新春贺岁问候',
    senderPlaceholder: '如：举杯时为你录下',
    noteLabel: '照片说明与节日问候语（替代千篇一律的群发文字祝福）',
    notePlaceholder: '写下最近的生活近况和诚挚问候，寄给好久不见却一直惦记的人...',
    audioGuideHint: '录一段真挚的节日问候、碰杯声或老友重逢的爽朗笑声',
    prompts: [
      '忙碌一年，趁佳节或茶叙最想亲口对老友或家人道出哪句祝福？',
      '眼前这盏茶、这桌灯火里，有什么瞬间让你想立刻拍下来发给对方？',
      '不用客套的群发模板，直接用自己的声音喊出对方的名字问好吧。',
    ],
    presetImages: [
      { label: '庭院灯笼晚茶', url: '/src/assets/images/fule_adult_festival_tea_1796808045640.jpg' },
      { label: '雨窗粗陶热咖', url: '/src/assets/images/daily_coffee_rain_window_1792073757711.jpg' },
      { label: '林间篝火围炉', url: '/src/assets/images/daily_bonfire_spark_1792074478702.jpg' },
      { label: '晨光窗前桌面', url: '/src/assets/images/daily_morning_kitchen_light_1792073759655.jpg' },
    ],
  },
];

export const CARD_EDITION_MAP: Record<CardEdition, EditionConfig> = CARD_EDITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CardEdition, EditionConfig>
);

export function resolveCardEdition(card: Pick<PostcardEntry, 'edition' | 'welfareMode'>): CardEdition {
  if (card.edition && CARD_EDITION_MAP[card.edition]) {
    return card.edition;
  }
  if (card.welfareMode) {
    return 'fushou';
  }
  return 'fule';
}
