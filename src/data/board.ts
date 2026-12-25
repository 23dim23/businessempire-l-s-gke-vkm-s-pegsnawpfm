import { ChanceCard, PropertyGroup, TileDef, TokenSkin, TokenSkinId } from '../types/game';

export const GROUP_META: Record<
  PropertyGroup,
  { name: string; color: string; bgSoft: string; textColor: string; size: number }
> = {
  brown: { name: 'Коричневая', color: '#8B5A2B', bgSoft: 'rgba(139,90,43,0.18)', textColor: '#D6A16B', size: 2 },
  lightblue: { name: 'Голубая', color: '#38BDF8', bgSoft: 'rgba(56,189,248,0.16)', textColor: '#7DD3FC', size: 3 },
  pink: { name: 'Розовая', color: '#EC4899', bgSoft: 'rgba(236,72,153,0.16)', textColor: '#F472B6', size: 3 },
  orange: { name: 'Оранжевая', color: '#F97316', bgSoft: 'rgba(249,115,22,0.18)', textColor: '#FB923C', size: 3 },
  red: { name: 'Красная', color: '#EF4444', bgSoft: 'rgba(239,68,68,0.18)', textColor: '#F87171', size: 3 },
  yellow: { name: 'Жёлтая', color: '#EAB308', bgSoft: 'rgba(234,179,8,0.18)', textColor: '#FACC15', size: 3 },
  green: { name: 'Зелёная', color: '#22C55E', bgSoft: 'rgba(34,197,94,0.18)', textColor: '#4ADE80', size: 3 },
  darkblue: { name: 'Синяя', color: '#2563EB', bgSoft: 'rgba(37,99,235,0.22)', textColor: '#60A5FA', size: 2 },
  railroad: { name: 'Транспорт', color: '#64748B', bgSoft: 'rgba(100,116,139,0.2)', textColor: '#CBD5E1', size: 4 },
  utility: { name: 'Коммун.', color: '#06B6D4', bgSoft: 'rgba(6,182,212,0.18)', textColor: '#22D3EE', size: 2 },
};

export const COLOR_GROUPS: PropertyGroup[] = [
  'brown',
  'lightblue',
  'pink',
  'orange',
  'red',
  'yellow',
  'green',
  'darkblue',
];

export const BOARD_TILES: TileDef[] = [
  { id: 0, type: 'go', name: 'Старт (GO)', shortName: 'СТАРТ', icon: 'flag' },
  {
    id: 1,
    type: 'property',
    name: 'Газета',
    shortName: 'Газета',
    group: 'brown',
    price: 60,
    rent: [4, 14, 40, 100, 180, 280],
    houseCost: 50,
    icon: 'newspaper',
  },
  { id: 2, type: 'community', name: 'Общественная казна', shortName: 'Казна', icon: 'briefcase' },
  {
    id: 3,
    type: 'property',
    name: 'Пекарня',
    shortName: 'Пекарня',
    group: 'brown',
    price: 60,
    rent: [6, 22, 65, 190, 330, 460],
    houseCost: 50,
    icon: 'store',
  },
  { id: 4, type: 'tax', name: 'Подоходный налог', shortName: 'Налог', taxAmount: 200, icon: 'percent' },
  {
    id: 5,
    type: 'railroad',
    name: 'Северный вокзал',
    shortName: 'Вокзал',
    group: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    icon: 'train',
  },
  {
    id: 6,
    type: 'property',
    name: 'Радиоцентр',
    shortName: 'Радио',
    group: 'lightblue',
    price: 100,
    rent: [8, 32, 95, 275, 410, 560],
    houseCost: 50,
    icon: 'mic',
  },
  { id: 7, type: 'chance', name: 'Шанс', shortName: 'Шанс', icon: 'help' },
  {
    id: 8,
    type: 'property',
    name: 'Кофейня',
    shortName: 'Кофейня',
    group: 'lightblue',
    price: 100,
    rent: [8, 32, 95, 275, 410, 560],
    houseCost: 50,
    icon: 'coffee',
  },
  {
    id: 9,
    type: 'property',
    name: 'Фотостудия',
    shortName: 'Фото',
    group: 'lightblue',
    price: 120,
    rent: [10, 42, 105, 310, 460, 620],
    houseCost: 50,
    icon: 'camera',
  },
  { id: 10, type: 'jail', name: 'Тюрьма / Визит', shortName: 'ТЮРЬМА', icon: 'lock' },
  {
    id: 11,
    type: 'property',
    name: 'Кинотеатр',
    shortName: 'Кино',
    group: 'pink',
    price: 140,
    rent: [12, 55, 160, 460, 640, 780],
    houseCost: 100,
    icon: 'clapperboard',
  },
  {
    id: 12,
    type: 'utility',
    name: 'Электростанция',
    shortName: 'Электро',
    group: 'utility',
    price: 150,
    icon: 'zap',
  },
  {
    id: 13,
    type: 'property',
    name: 'Типография',
    shortName: 'Печать',
    group: 'pink',
    price: 140,
    rent: [12, 55, 160, 460, 640, 780],
    houseCost: 100,
    icon: 'printer',
  },
  {
    id: 14,
    type: 'property',
    name: 'Рекламное агентство',
    shortName: 'Реклама',
    group: 'pink',
    price: 160,
    rent: [14, 65, 190, 510, 720, 920],
    houseCost: 100,
    icon: 'megaphone',
  },
  {
    id: 15,
    type: 'railroad',
    name: 'Морской порт',
    shortName: 'Порт',
    group: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    icon: 'ship',
  },
  {
    id: 16,
    type: 'property',
    name: 'Угольные рудники',
    shortName: 'Уголь',
    group: 'orange',
    price: 180,
    rent: [16, 75, 210, 560, 760, 960],
    houseCost: 100,
    icon: 'pickaxe',
  },
  { id: 17, type: 'community', name: 'Общественная казна', shortName: 'Казна', icon: 'briefcase' },
  {
    id: 18,
    type: 'property',
    name: 'Лесопилка',
    shortName: 'Лес',
    group: 'orange',
    price: 180,
    rent: [16, 75, 210, 560, 760, 960],
    houseCost: 100,
    icon: 'trees',
  },
  {
    id: 19,
    type: 'property',
    name: 'Литейный завод',
    shortName: 'Завод',
    group: 'orange',
    price: 200,
    rent: [18, 85, 230, 620, 820, 1020],
    houseCost: 100,
    icon: 'factory',
  },
  { id: 20, type: 'parking', name: 'Бесплатная парковка', shortName: 'ОТДЫХ', icon: 'coffee' },
  {
    id: 21,
    type: 'property',
    name: 'Нефтяная вышка',
    shortName: 'Нефть',
    group: 'red',
    price: 220,
    rent: [20, 95, 260, 710, 890, 1080],
    houseCost: 150,
    icon: 'fuel',
  },
  { id: 22, type: 'chance', name: 'Шанс', shortName: 'Шанс', icon: 'help' },
  {
    id: 23,
    type: 'property',
    name: 'Логистический хаб',
    shortName: 'Логист.',
    group: 'red',
    price: 220,
    rent: [20, 95, 260, 710, 890, 1080],
    houseCost: 150,
    icon: 'truck',
  },
  {
    id: 24,
    type: 'property',
    name: 'Автоконцерн',
    shortName: 'Авто',
    group: 'red',
    price: 240,
    rent: [22, 105, 310, 770, 940, 1140],
    houseCost: 150,
    icon: 'car',
  },
  {
    id: 25,
    type: 'railroad',
    name: 'Грузовой терминал',
    shortName: 'Карго',
    group: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    icon: 'truck',
  },
  {
    id: 26,
    type: 'property',
    name: 'Золотые прииски',
    shortName: 'Золото',
    group: 'yellow',
    price: 260,
    rent: [26, 120, 350, 830, 1010, 1220],
    houseCost: 150,
    icon: 'coins',
  },
  {
    id: 27,
    type: 'property',
    name: 'Ювелирный дом',
    shortName: 'Ювелир',
    group: 'yellow',
    price: 260,
    rent: [26, 120, 350, 830, 1010, 1220],
    houseCost: 150,
    icon: 'crown',
  },
  {
    id: 28,
    type: 'utility',
    name: 'Водоканал',
    shortName: 'Вода',
    group: 'utility',
    price: 150,
    icon: 'droplet',
  },
  {
    id: 29,
    type: 'property',
    name: 'Отель-курорт',
    shortName: 'Курорт',
    group: 'yellow',
    price: 280,
    rent: [28, 130, 380, 880, 1060, 1280],
    houseCost: 150,
    icon: 'palmtree',
  },
  { id: 30, type: 'go_to_jail', name: 'В тюрьму!', shortName: 'В ТЮРЬМУ', icon: 'shield-alert' },
  {
    id: 31,
    type: 'property',
    name: 'Телеканал',
    shortName: 'ТВ',
    group: 'green',
    price: 300,
    rent: [32, 145, 420, 940, 1150, 1360],
    houseCost: 200,
    icon: 'tv',
  },
  {
    id: 32,
    type: 'property',
    name: 'Дата-центр',
    shortName: 'Дата',
    group: 'green',
    price: 300,
    rent: [32, 145, 420, 940, 1150, 1360],
    houseCost: 200,
    icon: 'server',
  },
  { id: 33, type: 'community', name: 'Общественная казна', shortName: 'Казна', icon: 'briefcase' },
  {
    id: 34,
    type: 'property',
    name: 'Фарм-лаборатория',
    shortName: 'Фарма',
    group: 'green',
    price: 320,
    rent: [36, 165, 480, 1050, 1260, 1480],
    houseCost: 200,
    icon: 'flask',
  },
  {
    id: 35,
    type: 'railroad',
    name: 'Аэроэкспресс',
    shortName: 'Аэро',
    group: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    icon: 'plane',
  },
  { id: 36, type: 'chance', name: 'Шанс', shortName: 'Шанс', icon: 'help' },
  {
    id: 37,
    type: 'property',
    name: 'Алмазные шахты',
    shortName: 'Алмазы',
    group: 'darkblue',
    price: 360,
    rent: [42, 195, 540, 1180, 1420, 1680],
    houseCost: 200,
    icon: 'gem',
  },
  { id: 38, type: 'tax', name: 'Налог на роскошь', shortName: 'Роскошь', taxAmount: 100, icon: 'coins' },
  {
    id: 39,
    type: 'property',
    name: 'Инвестбанк',
    shortName: 'Банк',
    group: 'darkblue',
    price: 420,
    rent: [55, 225, 650, 1480, 1820, 2200],
    houseCost: 200,
    icon: 'landmark',
  },
];

export const CHANCE_CARDS: ChanceCard[] = [
  {
    id: 'ch_1',
    deck: 'chance',
    title: 'Переход на Старт',
    description: 'Отправляйтесь на клетку «Старт» и получите $200.',
    effect: { kind: 'move_to', tileId: 0, collectGo: true },
  },
  {
    id: 'ch_2',
    deck: 'chance',
    title: 'Контракт с автоконцерном',
    description: 'Направляйтесь в «Автоконцерн». При прохождении Старта получите $200.',
    effect: { kind: 'move_to', tileId: 24, collectGo: true },
  },
  {
    id: 'ch_3',
    deck: 'chance',
    title: 'Премьера в кинотеатре',
    description: 'Отправляйтесь в «Кинотеатр». При прохождении Старта получите $200.',
    effect: { kind: 'move_to', tileId: 11, collectGo: true },
  },
  {
    id: 'ch_4',
    deck: 'chance',
    title: 'Логистический приоритет',
    description: 'Перейдите на ближайший транспортный узел.',
    effect: { kind: 'move_nearest', target: 'railroad' },
  },
  {
    id: 'ch_5',
    deck: 'chance',
    title: 'Аудит энергосетей',
    description: 'Перейдите на ближайшее коммунальное предприятие.',
    effect: { kind: 'move_nearest', target: 'utility' },
  },
  {
    id: 'ch_6',
    deck: 'chance',
    title: 'Дивиденды акций',
    description: 'Банк выплачивает вам квартальные дивиденды в размере $50.',
    effect: { kind: 'money', amount: 50 },
  },
  {
    id: 'ch_7',
    deck: 'chance',
    title: 'Юридический иммунитет',
    description: 'Карта освобождения из тюрьмы. Можно сохранить или продать.',
    effect: { kind: 'jail_free' },
  },
  {
    id: 'ch_8',
    deck: 'chance',
    title: 'Пересмотр маршрута',
    description: 'Сделайте 3 шага назад.',
    effect: { kind: 'move_relative', delta: -3 },
  },
  {
    id: 'ch_9',
    deck: 'chance',
    title: 'Налоговая проверка',
    description: 'Вы отправляетесь прямо в тюрьму без прохождения Старта.',
    effect: { kind: 'go_to_jail' },
  },
  {
    id: 'ch_10',
    deck: 'chance',
    title: 'Капитальный ремонт',
    description: 'Оплатите $25 за каждый филиал и $100 за каждый отель.',
    effect: { kind: 'repairs', perHouse: 25, perHotel: 100 },
  },
  {
    id: 'ch_11',
    deck: 'chance',
    title: 'Штраф за нарушение',
    description: 'Оплатите административный штраф $15.',
    effect: { kind: 'money', amount: -15 },
  },
  {
    id: 'ch_12',
    deck: 'chance',
    title: 'Собрание в Инвестбанке',
    description: 'Отправляйтесь на клетку «Инвестбанк».',
    effect: { kind: 'move_to', tileId: 39, collectGo: false },
  },
  {
    id: 'ch_13',
    deck: 'chance',
    title: 'Совет директоров',
    description: 'Вы выбраны председателем. Выплатите каждому игроку по $50.',
    effect: { kind: 'money_each_player', amount: -50 },
  },
  {
    id: 'ch_14',
    deck: 'chance',
    title: 'Удачная сделка',
    description: 'Ваши инвестиции принесли прибыль $150.',
    effect: { kind: 'money', amount: 150 },
  },
];

export const COMMUNITY_CARDS: ChanceCard[] = [
  {
    id: 'cc_1',
    deck: 'community',
    title: 'Возвращение на Старт',
    description: 'Отправляйтесь на клетку «Старт» и получите $200.',
    effect: { kind: 'move_to', tileId: 0, collectGo: true },
  },
  {
    id: 'cc_2',
    deck: 'community',
    title: 'Банковская ошибка',
    description: 'Пересчёт в вашу пользу! Получите $200.',
    effect: { kind: 'money', amount: 200 },
  },
  {
    id: 'cc_3',
    deck: 'community',
    title: 'Консультация эксперта',
    description: 'Оплатите услуги аудитора: $50.',
    effect: { kind: 'money', amount: -50 },
  },
  {
    id: 'cc_4',
    deck: 'community',
    title: 'Продажа доли стартапа',
    description: 'Вы выручили $50 от частичной продажи акций.',
    effect: { kind: 'money', amount: 50 },
  },
  {
    id: 'cc_5',
    deck: 'community',
    title: 'Адвокатский ордер',
    description: 'Бесплатный выход из тюрьмы. Можно сохранить на будущее.',
    effect: { kind: 'jail_free' },
  },
  {
    id: 'cc_6',
    deck: 'community',
    title: 'Арест счетов',
    description: 'Вы немедленно отправляетесь в тюрьму.',
    effect: { kind: 'go_to_jail' },
  },
  {
    id: 'cc_7',
    deck: 'community',
    title: 'Корпоративный фонд',
    description: 'Получите $100 по итогам квартального отчёта.',
    effect: { kind: 'money', amount: 100 },
  },
  {
    id: 'cc_8',
    deck: 'community',
    title: 'Налоговый вычет',
    description: 'Государство возвращает вам $20.',
    effect: { kind: 'money', amount: 20 },
  },
  {
    id: 'cc_9',
    deck: 'community',
    title: 'Юбилей компании',
    description: 'Каждый игрок дарит вам по $10.',
    effect: { kind: 'money_each_player', amount: 10 },
  },
  {
    id: 'cc_10',
    deck: 'community',
    title: 'Страховая выплата',
    description: 'Страховой полис закрыт. Получите $100.',
    effect: { kind: 'money', amount: 100 },
  },
  {
    id: 'cc_11',
    deck: 'community',
    title: 'Медицинский взнос',
    description: 'Оплатите страховку сотрудников: $100.',
    effect: { kind: 'money', amount: -100 },
  },
  {
    id: 'cc_12',
    deck: 'community',
    title: 'Реновация фасадов',
    description: 'Оплатите $40 за каждый филиал и $115 за каждый отель.',
    effect: { kind: 'repairs', perHouse: 40, perHotel: 115 },
  },
  {
    id: 'cc_13',
    deck: 'community',
    title: 'Грант на развитие',
    description: 'Второе место в конкурсе бизнес-проектов. Получите $10.',
    effect: { kind: 'money', amount: 10 },
  },
  {
    id: 'cc_14',
    deck: 'community',
    title: 'Премия за экспансию',
    description: 'Наследство и бонус инвесторов: получите $100.',
    effect: { kind: 'money', amount: 100 },
  },
];

export const ALL_CARDS_MAP: Record<string, ChanceCard> = [...CHANCE_CARDS, ...COMMUNITY_CARDS].reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<string, ChanceCard>
);

export const TOKEN_SKINS: Record<TokenSkinId, TokenSkin> = {
  default_electric: {
    id: 'default_electric',
    label: 'Неон-Агент',
    color: '#00D2FF',
    borderColor: '#E0F2FE',
    glowColor: 'rgba(0,210,255,0.55)',
    glyph: '◆',
  },
  skin_classic_sneak: {
    id: 'skin_classic_sneak',
    label: 'Классик',
    color: '#38BDF8',
    borderColor: '#F8FAFC',
    glowColor: 'rgba(56,189,248,0.5)',
    glyph: '●',
  },
  skin_night_electric: {
    id: 'skin_night_electric',
    label: 'Ночной Электрик',
    color: '#00F0FF',
    borderColor: '#0B0E14',
    glowColor: 'rgba(0,240,255,0.65)',
    glyph: '⚡',
  },
  skin_cobalt_agent: {
    id: 'skin_cobalt_agent',
    label: 'Кобальт',
    color: '#3B82F6',
    borderColor: '#BFDBFE',
    glowColor: 'rgba(59,130,246,0.6)',
    glyph: '▲',
  },
  skin_golden_prankster: {
    id: 'skin_golden_prankster',
    label: 'Золотая Корона',
    color: '#F5B942',
    borderColor: '#FEF3C7',
    glowColor: 'rgba(245,185,66,0.65)',
    glyph: '★',
  },
  bot_crimson: {
    id: 'bot_crimson',
    label: 'Агрессор',
    color: '#F43F5E',
    borderColor: '#FFE4E6',
    glowColor: 'rgba(244,63,94,0.5)',
    glyph: '■',
  },
  bot_emerald: {
    id: 'bot_emerald',
    label: 'Инвестор',
    color: '#10B981',
    borderColor: '#D1FAE5',
    glowColor: 'rgba(16,185,129,0.5)',
    glyph: '●',
  },
  bot_amber: {
    id: 'bot_amber',
    label: 'Тактик',
    color: '#F59E0B',
    borderColor: '#FEF3C7',
    glowColor: 'rgba(245,158,11,0.5)',
    glyph: '▲',
  },
};

export function resolveHubSkin(equippedSkins?: string[]): TokenSkinId {
  if (!equippedSkins || equippedSkins.length === 0) return 'default_electric';
  const priority: TokenSkinId[] = [
    'skin_golden_prankster',
    'skin_night_electric',
    'skin_cobalt_agent',
    'skin_classic_sneak',
  ];
  for (const id of priority) {
    if (equippedSkins.includes(id)) return id;
  }
  return 'default_electric';
}

export const SHOP_BOOSTERS = [
  {
    itemId: 'cons_coin_x2',
    title: 'Монеты ×2',
    context: 'Удвоитель награды монетами за партию в Бизнес-Империи',
  },
  {
    itemId: 'cons_xp_boost',
    title: 'Буст XP +50%',
    context: 'Дополнительный опыт за победу и завершение партии',
  },
];

export const STARTING_MONEY = 1500;
export const GO_SALARY = 200;
export const JAIL_FEE = 50;
export const JAIL_TILE_ID = 10;
export const MAX_HOUSES = 5; // 5 = hotel
export const GAME_ID = 'monopoly';
export const GAME_VERSION = '1.0.0';

/**
 * Returns 1-indexed CSS grid row/col on an 11x11 board perimeter.
 * Tile 0 (GO) is bottom-right (row 11, col 11), moving clockwise.
 */
export function getTileGridPosition(tileId: number): {
  row: number;
  col: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (tileId === 0) return { row: 11, col: 11, side: 'corner' };
  if (tileId > 0 && tileId < 10) return { row: 11, col: 11 - tileId, side: 'bottom' };
  if (tileId === 10) return { row: 11, col: 1, side: 'corner' };
  if (tileId > 10 && tileId < 20) return { row: 11 - (tileId - 10), col: 1, side: 'left' };
  if (tileId === 20) return { row: 1, col: 1, side: 'corner' };
  if (tileId > 20 && tileId < 30) return { row: 1, col: 1 + (tileId - 20), side: 'top' };
  if (tileId === 30) return { row: 1, col: 11, side: 'corner' };
  return { row: 1 + (tileId - 30), col: 11, side: 'right' };
}
