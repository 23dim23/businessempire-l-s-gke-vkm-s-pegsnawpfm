import {
  BOARD_TILES,
  CHANCE_CARDS,
  COLOR_GROUPS,
  COMMUNITY_CARDS,
  GROUP_META,
  MAX_HOUSES,
  STARTING_MONEY,
  resolveHubSkin,
} from '../data/board';
import {
  GameSnapshot,
  HubUser,
  LogEntry,
  PlayerState,
  PropertyGroup,
  PropertyState,
  TileDef,
} from '../types/game';

const STORAGE_KEY = 'business_empire_monopoly_save_v1';
const SAVE_VERSION = 1;

export function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialProperties(): Record<number, PropertyState> {
  const props: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (tile.type === 'property' || tile.type === 'railroad' || tile.type === 'utility') {
      props[tile.id] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }
  return props;
}

export function createInitialPlayers(user?: HubUser | null): PlayerState[] {
  const humanName = user?.username?.trim() || 'Вы';
  const humanSkin = resolveHubSkin(user?.equippedSkins);

  return [
    {
      id: 'human',
      name: humanName,
      roleLabel: 'Игрок',
      isBot: false,
      skinId: humanSkin,
      avatarUrl: user?.avatarUrl,
      money: STARTING_MONEY,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      doublesStreak: 0,
    },
    {
      id: 'bot_1',
      name: 'Виктор',
      roleLabel: 'Агрессор',
      isBot: true,
      personality: 'aggressor',
      skinId: 'bot_crimson',
      money: STARTING_MONEY,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      doublesStreak: 0,
    },
    {
      id: 'bot_2',
      name: 'Елена',
      roleLabel: 'Инвестор',
      isBot: true,
      personality: 'investor',
      skinId: 'bot_emerald',
      money: STARTING_MONEY,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      doublesStreak: 0,
    },
    {
      id: 'bot_3',
      name: 'Артём',
      roleLabel: 'Тактик',
      isBot: true,
      personality: 'tactician',
      skinId: 'bot_amber',
      money: STARTING_MONEY,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      doublesStreak: 0,
    },
  ];
}

export function createInitialGameSnapshot(
  user?: HubUser | null,
  botSpeed: 1 | 2 = 1
): GameSnapshot {
  const introLog: LogEntry = {
    id: `log_init_${Date.now()}`,
    turn: 1,
    text: 'Партия началась. Все игроки получили по $1 500.',
    tone: 'accent',
  };

  return {
    version: SAVE_VERSION,
    startedAtMs: Date.now(),
    elapsedSec: 0,
    turnNumber: 1,
    activePlayerIndex: 0,
    turnPhase: 'ROLL',
    hasRolledThisTurn: false,
    lastDice: [1, 1],
    extraTurnPending: false,
    players: createInitialPlayers(user),
    properties: createInitialProperties(),
    chanceDeck: shuffleIds(CHANCE_CARDS.map((c) => c.id)),
    communityDeck: shuffleIds(COMMUNITY_CARDS.map((c) => c.id)),
    logs: [introLog],
    pendingPurchase: null,
    debt: null,
    auction: null,
    winnerId: null,
    botSpeed,
    activeBoosters: [],
    eliminatedBots: 0,
  };
}

export function getGroupTiles(group: PropertyGroup): TileDef[] {
  return BOARD_TILES.filter((t) => t.group === group);
}

export function getOwnedInGroup(
  group: PropertyGroup,
  playerId: string,
  properties: Record<number, PropertyState>
): number[] {
  return getGroupTiles(group)
    .filter((t) => properties[t.id]?.ownerId === playerId)
    .map((t) => t.id);
}

export function hasFullGroup(
  group: PropertyGroup,
  playerId: string,
  properties: Record<number, PropertyState>
): boolean {
  const groupTiles = getGroupTiles(group);
  if (groupTiles.length === 0) return false;
  return groupTiles.every((t) => properties[t.id]?.ownerId === playerId);
}

export function hasAnyMortgagedInGroup(
  group: PropertyGroup,
  properties: Record<number, PropertyState>
): boolean {
  return getGroupTiles(group).some((t) => properties[t.id]?.mortgaged);
}

export function getGroupTotalHouses(
  group: PropertyGroup,
  properties: Record<number, PropertyState>
): number {
  return getGroupTiles(group).reduce((sum, t) => sum + (properties[t.id]?.houses ?? 0), 0);
}

export function getMonopoliesCount(
  playerId: string,
  properties: Record<number, PropertyState>
): number {
  return COLOR_GROUPS.filter((g) => hasFullGroup(g, playerId, properties)).length;
}

export function getMortgageValue(tile: TileDef): number {
  return Math.floor((tile.price ?? 0) * 0.5);
}

export function getUnmortgageCost(tile: TileDef): number {
  return Math.ceil((tile.price ?? 0) * 0.55);
}

export function getHouseSellValue(tile: TileDef): number {
  return Math.floor((tile.houseCost ?? 0) * 0.5);
}

export function calculateRent(
  tile: TileDef,
  properties: Record<number, PropertyState>,
  diceSum: number
): number {
  const state = properties[tile.id];
  if (!state || !state.ownerId || state.mortgaged) return 0;

  if (tile.type === 'railroad' && tile.rent) {
    const owned = getOwnedInGroup('railroad', state.ownerId, properties).length;
    return tile.rent[Math.max(0, Math.min(3, owned - 1))];
  }

  if (tile.type === 'utility') {
    const owned = getOwnedInGroup('utility', state.ownerId, properties).length;
    const mult = owned >= 2 ? 10 : 4;
    return diceSum * mult;
  }

  if (tile.type === 'property' && tile.rent && tile.group) {
    if (state.houses > 0) {
      return tile.rent[Math.min(state.houses, 5)];
    }
    const base = tile.rent[0];
    if (hasFullGroup(tile.group, state.ownerId, properties)) {
      return base * 2;
    }
    return base;
  }

  return 0;
}

export function calculateOwnPropertyBonus(
  tile: TileDef,
  houses: number
): number {
  const base = Math.max(15, Math.round((tile.price ?? 60) * 0.1));
  return base + houses * 10;
}

export function canBuildHouse(
  tileId: number,
  player: PlayerState,
  properties: Record<number, PropertyState>
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  const state = properties[tileId];
  if (!tile || tile.type !== 'property' || !tile.group || !tile.houseCost || !state) {
    return { ok: false, reason: 'Нельзя строить на этой клетке' };
  }
  if (state.ownerId !== player.id) {
    return { ok: false, reason: 'Вы не владелец' };
  }
  if (!hasFullGroup(tile.group, player.id, properties)) {
    return { ok: false, reason: 'Нужна вся цветовая группа' };
  }
  if (hasAnyMortgagedInGroup(tile.group, properties)) {
    return { ok: false, reason: 'Есть заложенная клетка в группе' };
  }
  if (state.houses >= MAX_HOUSES) {
    return { ok: false, reason: 'Уже построен отель' };
  }
  if (player.money < tile.houseCost) {
    return { ok: false, reason: `Нужно $${tile.houseCost}` };
  }

  const groupTiles = getGroupTiles(tile.group);
  const minHouses = Math.min(...groupTiles.map((t) => properties[t.id]?.houses ?? 0));
  if (state.houses > minHouses) {
    return { ok: false, reason: 'Стройте равномерно по группе' };
  }
  return { ok: true };
}

export function canSellHouse(
  tileId: number,
  playerId: string,
  properties: Record<number, PropertyState>
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  const state = properties[tileId];
  if (!tile || tile.type !== 'property' || !tile.group || !state || state.ownerId !== playerId) {
    return { ok: false };
  }
  if (state.houses <= 0) {
    return { ok: false, reason: 'Нет построек' };
  }
  const groupTiles = getGroupTiles(tile.group);
  const maxHouses = Math.max(...groupTiles.map((t) => properties[t.id]?.houses ?? 0));
  if (state.houses < maxHouses) {
    return { ok: false, reason: 'Продавайте равномерно' };
  }
  return { ok: true };
}

export function canMortgage(
  tileId: number,
  playerId: string,
  properties: Record<number, PropertyState>
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  const state = properties[tileId];
  if (!tile || !state || state.ownerId !== playerId) return { ok: false };
  if (state.mortgaged) return { ok: false, reason: 'Уже в залоге' };
  if (tile.group && getGroupTotalHouses(tile.group, properties) > 0 && tile.type === 'property') {
    return { ok: false, reason: 'Сначала продайте постройки в группе' };
  }
  return { ok: true };
}

export function canUnmortgage(
  tileId: number,
  player: PlayerState,
  properties: Record<number, PropertyState>
): { ok: boolean; reason?: string } {
  const tile = BOARD_TILES[tileId];
  const state = properties[tileId];
  if (!tile || !state || state.ownerId !== player.id) return { ok: false };
  if (!state.mortgaged) return { ok: false };
  const cost = getUnmortgageCost(tile);
  if (player.money < cost) return { ok: false, reason: `Нужно $${cost}` };
  return { ok: true };
}

export function getPlayerProperties(
  playerId: string,
  properties: Record<number, PropertyState>
): TileDef[] {
  return BOARD_TILES.filter((t) => properties[t.id]?.ownerId === playerId);
}

export function calculatePlayerNetWorth(
  player: PlayerState,
  properties: Record<number, PropertyState>
): number {
  if (player.bankrupt) return 0;
  let total = player.money;
  for (const tile of BOARD_TILES) {
    const state = properties[tile.id];
    if (state?.ownerId === player.id) {
      if (state.mortgaged) {
        total += getMortgageValue(tile);
      } else {
        total += tile.price ?? 0;
      }
      if (state.houses > 0 && tile.houseCost) {
        total += state.houses * tile.houseCost;
      }
    }
  }
  return total;
}

export function calculatePlayerMaxLiquidation(
  player: PlayerState,
  properties: Record<number, PropertyState>
): number {
  let raise = player.money;
  for (const tile of BOARD_TILES) {
    const state = properties[tile.id];
    if (state?.ownerId === player.id) {
      if (state.houses > 0 && tile.houseCost) {
        raise += state.houses * getHouseSellValue(tile);
      }
      if (!state.mortgaged) {
        raise += getMortgageValue(tile);
      }
    }
  }
  return raise;
}

export function calculateFinishScore(params: {
  won: boolean;
  netWorth: number;
  monopolies: number;
  eliminatedBots: number;
  durationSec: number;
}): number {
  const base = params.won ? 600 : 120;
  const wealthPart = Math.min(2000, Math.round(params.netWorth * 0.25));
  const monoPart = params.monopolies * 180;
  const elimPart = params.eliminatedBots * 220;
  const raw = base + wealthPart + monoPart + elimPart;
  const safeDuration = Math.max(1, Math.round(params.durationSec));
  return Math.max(0, Math.min(raw, safeDuration * 90));
}

export function findNearestTile(fromTileId: number, target: 'railroad' | 'utility'): number {
  for (let step = 1; step <= 40; step += 1) {
    const idx = (fromTileId + step) % 40;
    if (BOARD_TILES[idx].type === target) return idx;
  }
  return fromTileId;
}

export function getNextAlivePlayerIndex(
  currentIndex: number,
  players: PlayerState[]
): number {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const idx = (currentIndex + offset) % players.length;
    if (!players[idx].bankrupt) return idx;
  }
  return currentIndex;
}

export function getAlivePlayers(players: PlayerState[]): PlayerState[] {
  return players.filter((p) => !p.bankrupt);
}

export function getGroupLabel(group?: PropertyGroup): string {
  if (!group) return '';
  return GROUP_META[group].name;
}

export function formatMoney(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return amount < 0 ? `−$${formatted}` : `$${formatted}`;
}

export function saveGameSnapshot(snapshot: GameSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameSnapshot(): GameSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameSnapshot;
    if (!parsed || parsed.version !== SAVE_VERSION) return null;
    if (!Array.isArray(parsed.players) || parsed.players.length !== 4) return null;
    if (parsed.turnPhase === 'GAME_OVER') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
