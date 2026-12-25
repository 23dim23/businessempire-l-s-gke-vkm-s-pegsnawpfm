export type TileType =
  | 'go'
  | 'property'
  | 'railroad'
  | 'utility'
  | 'chance'
  | 'community'
  | 'tax'
  | 'jail'
  | 'parking'
  | 'go_to_jail';

export type PropertyGroup =
  | 'brown'
  | 'lightblue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkblue'
  | 'railroad'
  | 'utility';

export interface TileDef {
  id: number;
  type: TileType;
  name: string;
  shortName: string;
  group?: PropertyGroup;
  price?: number;
  rent?: number[]; // [base, 1 house, 2 houses, 3 houses, 4 houses, hotel] for properties; [1, 2, 3, 4] for railroads
  houseCost?: number;
  taxAmount?: number;
  icon: string;
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0-4 houses, 5 = hotel
  mortgaged: boolean;
}

export type BotPersonality = 'aggressor' | 'investor' | 'tactician';

export type TokenSkinId =
  | 'default_electric'
  | 'skin_classic_sneak'
  | 'skin_night_electric'
  | 'skin_cobalt_agent'
  | 'skin_golden_prankster'
  | 'bot_crimson'
  | 'bot_emerald'
  | 'bot_amber';

export interface TokenSkin {
  id: TokenSkinId;
  label: string;
  color: string;
  borderColor: string;
  glowColor: string;
  glyph: string;
}

export interface PlayerState {
  id: string;
  name: string;
  roleLabel: string;
  isBot: boolean;
  personality?: BotPersonality;
  skinId: TokenSkinId;
  avatarUrl?: string;
  money: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  bankrupt: boolean;
  doublesStreak: number;
  eliminatedOnTurn?: number;
}

export type CardDeckType = 'chance' | 'community';

export type CardEffect =
  | { kind: 'money'; amount: number }
  | { kind: 'move_to'; tileId: number; collectGo?: boolean }
  | { kind: 'move_relative'; delta: number }
  | { kind: 'move_nearest'; target: 'railroad' | 'utility' }
  | { kind: 'go_to_jail' }
  | { kind: 'jail_free' }
  | { kind: 'repairs'; perHouse: number; perHotel: number }
  | { kind: 'money_each_player'; amount: number }; // positive = collect from each, negative = pay each

export interface ChanceCard {
  id: string;
  deck: CardDeckType;
  title: string;
  description: string;
  effect: CardEffect;
}

export type TurnPhase =
  | 'ROLL'
  | 'MOVING'
  | 'RESOLVE_TILE'
  | 'ACTION'
  | 'AUCTION'
  | 'DEBT_RESOLUTION'
  | 'END_TURN'
  | 'BOT_THINKING'
  | 'GAME_OVER';

export interface AuctionState {
  tileId: number;
  currentBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
  passedIds: string[];
  history: { playerName: string; action: string; amount?: number }[];
  roundCount: number;
}

export interface DebtState {
  debtorId: string;
  creditorId: string | null; // null = bank
  amount: number;
  reason: string;
  returnPhase: 'ACTION' | 'END_TURN';
}

export interface TradeOffer {
  id: string;
  fromId: string;
  toId: string;
  offerMoney: number;
  requestMoney: number;
  offerProperties: number[];
  requestProperties: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export interface LogEntry {
  id: string;
  turn: number;
  text: string;
  tone: 'info' | 'money' | 'danger' | 'accent' | 'gold';
}

export interface ActiveCardReveal {
  card: ChanceCard;
  playerId: string;
  appliedSummary: string;
}

export interface ActivePurchaseOffer {
  tileId: number;
  price: number;
}

export interface GameSnapshot {
  version: number;
  startedAtMs: number;
  elapsedSec: number;
  turnNumber: number;
  activePlayerIndex: number;
  turnPhase: TurnPhase;
  hasRolledThisTurn: boolean;
  lastDice: [number, number];
  extraTurnPending: boolean;
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  chanceDeck: string[];
  communityDeck: string[];
  logs: LogEntry[];
  pendingPurchase: ActivePurchaseOffer | null;
  debt: DebtState | null;
  auction: AuctionState | null;
  winnerId: string | null;
  botSpeed: 1 | 2;
  activeBoosters: string[];
  eliminatedBots: number;
}

export type ToastKind = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  title: string;
  body?: string;
  kind: ToastKind;
}

export interface HubUser {
  id: number;
  username: string;
  avatarUrl?: string;
  equippedSkins?: string[];
}

export interface HubInitPayload {
  sessionToken: string;
  gameId: string;
  user: HubUser;
  locale?: string;
  soundEnabled?: boolean;
  theme?: string;
}
