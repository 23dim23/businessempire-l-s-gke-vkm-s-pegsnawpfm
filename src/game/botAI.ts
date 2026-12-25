import { BOARD_TILES, COLOR_GROUPS, JAIL_FEE } from '../data/board';
import {
  AuctionState,
  PlayerState,
  PropertyState,
  TileDef,
  TradeOffer,
} from '../types/game';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  getGroupTiles,
  getGroupTotalHouses,
  getMortgageValue,
  getOwnedInGroup,
  getUnmortgageCost,
  hasFullGroup,
} from './engine';

interface PersonalityProfile {
  cashReserve: number;
  maxBidRatio: number;
  buyAggressiveThreshold: number;
  tradeGreedyFactor: number; // higher = demands more value in trades
}

const PROFILES: Record<'aggressor' | 'investor' | 'tactician', PersonalityProfile> = {
  aggressor: {
    cashReserve: 50,
    maxBidRatio: 1.32,
    buyAggressiveThreshold: 0,
    tradeGreedyFactor: 0.96,
  },
  investor: {
    cashReserve: 250,
    maxBidRatio: 1.05,
    buyAggressiveThreshold: 120,
    tradeGreedyFactor: 1.16,
  },
  tactician: {
    cashReserve: 140,
    maxBidRatio: 1.2,
    buyAggressiveThreshold: 40,
    tradeGreedyFactor: 1.05,
  },
};

function getProfile(bot: PlayerState): PersonalityProfile {
  return PROFILES[bot.personality ?? 'tactician'];
}

function wouldCompleteMonopoly(
  tile: TileDef,
  playerId: string,
  properties: Record<number, PropertyState>
): boolean {
  if (!tile.group) return false;
  const groupTiles = getGroupTiles(tile.group);
  const owned = getOwnedInGroup(tile.group, playerId, properties);
  return owned.length === groupTiles.length - 1;
}

function wouldBlockOpponentMonopoly(
  tile: TileDef,
  playerId: string,
  players: PlayerState[],
  properties: Record<number, PropertyState>
): boolean {
  if (!tile.group) return false;
  const groupTiles = getGroupTiles(tile.group);
  return players.some((p) => {
    if (p.id === playerId || p.bankrupt) return false;
    const oppOwned = getOwnedInGroup(tile.group!, p.id, properties);
    return oppOwned.length === groupTiles.length - 1;
  });
}

export function shouldBotBuy(
  bot: PlayerState,
  tile: TileDef,
  players: PlayerState[],
  properties: Record<number, PropertyState>
): boolean {
  const price = tile.price ?? 0;
  if (bot.money < price) return false;

  const profile = getProfile(bot);
  const completes = wouldCompleteMonopoly(tile, bot.id, properties);
  const blocks = wouldBlockOpponentMonopoly(tile, bot.id, players, properties);

  if (completes || blocks) {
    return bot.money >= price;
  }

  if (bot.personality === 'aggressor') {
    return bot.money - price >= 25;
  }

  if (tile.type === 'railroad') {
    const owned = getOwnedInGroup('railroad', bot.id, properties).length;
    if (owned >= 1) return bot.money - price >= 40;
  }

  return bot.money - price >= profile.buyAggressiveThreshold;
}

export function getBotAuctionBid(
  bot: PlayerState,
  auction: AuctionState,
  players: PlayerState[],
  properties: Record<number, PropertyState>
): number | null {
  const tile = BOARD_TILES[auction.tileId];
  const price = tile.price ?? 100;
  const profile = getProfile(bot);

  let mult = profile.maxBidRatio;
  if (wouldCompleteMonopoly(tile, bot.id, properties)) {
    mult += 0.35;
  } else if (wouldBlockOpponentMonopoly(tile, bot.id, players, properties)) {
    mult += 0.2;
  }

  const maxAffordable = Math.max(0, bot.money - (bot.personality === 'investor' ? 90 : 15));
  const ceiling = Math.min(maxAffordable, Math.round(price * mult));
  const minNext = auction.currentBid === 0 ? 10 : auction.currentBid + 10;

  if (minNext > ceiling) return null;

  const step = auction.currentBid < price * 0.6 && minNext + 40 <= ceiling ? 50 : 10;
  const nextBid = auction.currentBid === 0 ? Math.min(Math.max(10, Math.round(price * 0.3 / 10) * 10), ceiling) : auction.currentBid + step;
  return nextBid <= ceiling ? nextBid : minNext;
}

export function getBotJailDecision(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): 'card' | 'pay' | 'roll' {
  if (bot.jailFreeCards > 0) return 'card';

  const ownedCount = Object.values(properties).filter((p) => p.ownerId === bot.id).length;
  const unownedCount = Object.values(properties).filter((p) => p.ownerId === null).length;

  // Early game: pay to grab free properties quickly
  if (unownedCount > 8 && bot.money >= JAIL_FEE + 150) {
    return 'pay';
  }
  // Late game: stay in jail to dodge high rents
  if (ownedCount > 0 && unownedCount <= 5) {
    return 'roll';
  }
  if (bot.jailTurns >= 2 && bot.money >= JAIL_FEE) {
    return 'pay';
  }
  return 'roll';
}

export function getBotBuildAction(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): number | null {
  const profile = getProfile(bot);

  // First try unmortgaging key monopoly properties if rich
  for (const group of COLOR_GROUPS) {
    if (!hasFullGroup(group, bot.id, properties)) continue;
    for (const tile of getGroupTiles(group)) {
      if (properties[tile.id]?.mortgaged) {
        const check = canUnmortgage(tile.id, bot, properties);
        if (check.ok && bot.money - getUnmortgageCost(tile) >= profile.cashReserve) {
          return -tile.id - 1; // encoded unmortgage signal (not used directly below)
        }
      }
    }
  }

  // Prefer orange/red/lightblue/yellow monopolies with high ROI
  const candidates: { tileId: number; cost: number; priority: number }[] = [];
  for (const group of COLOR_GROUPS) {
    if (!hasFullGroup(group, bot.id, properties)) continue;
    for (const tile of getGroupTiles(group)) {
      const check = canBuildHouse(tile.id, bot, properties);
      if (check.ok && tile.houseCost) {
        const after = bot.money - tile.houseCost;
        const houses = properties[tile.id]?.houses ?? 0;
        const reserveNeeded = houses >= 3 ? profile.cashReserve * 0.6 : profile.cashReserve;
        if (after >= reserveNeeded) {
          const roiBoost = group === 'orange' || group === 'red' ? 30 : group === 'yellow' ? 20 : 10;
          candidates.push({
            tileId: tile.id,
            cost: tile.houseCost,
            priority: roiBoost + (5 - houses) * 8 + (tile.price ?? 0) * 0.05,
          });
        }
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates[0].tileId;
}

export function getBotUnmortgageAction(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): number | null {
  const profile = getProfile(bot);
  for (const tile of BOARD_TILES) {
    const state = properties[tile.id];
    if (state?.ownerId === bot.id && state.mortgaged) {
      const cost = getUnmortgageCost(tile);
      const isMono = tile.group && hasFullGroup(tile.group, bot.id, properties);
      const needed = isMono ? profile.cashReserve * 0.7 : profile.cashReserve + 80;
      if (bot.money - cost >= needed) {
        return tile.id;
      }
    }
  }
  return null;
}

export function getBotLiquidationStep(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): { type: 'mortgage' | 'sell_house'; tileId: number } | null {
  // First mortgage non-monopoly unbuilt properties (lowest value first)
  const mortgageCandidates = BOARD_TILES.filter((t) => {
    const st = properties[t.id];
    if (!st || st.ownerId !== bot.id || st.mortgaged) return false;
    return canMortgage(t.id, bot.id, properties).ok;
  }).sort((a, b) => {
    const aMono = a.group && hasFullGroup(a.group, bot.id, properties) ? 1 : 0;
    const bMono = b.group && hasFullGroup(b.group, bot.id, properties) ? 1 : 0;
    if (aMono !== bMono) return aMono - bMono;
    return (a.price ?? 0) - (b.price ?? 0);
  });

  if (mortgageCandidates.length > 0) {
    return { type: 'mortgage', tileId: mortgageCandidates[0].id };
  }

  // Then sell houses from monopolies evenly (highest house count / lowest ROI first)
  const houseCandidates = BOARD_TILES.filter((t) =>
    canSellHouse(t.id, bot.id, properties).ok
  ).sort((a, b) => (properties[b.id]?.houses ?? 0) - (properties[a.id]?.houses ?? 0));

  if (houseCandidates.length > 0) {
    return { type: 'sell_house', tileId: houseCandidates[0].id };
  }

  return null;
}

function estimateTileValueForOwner(
  tileId: number,
  targetPlayerId: string,
  receivingIds: number[],
  losingIds: number[],
  properties: Record<number, PropertyState>
): number {
  const tile = BOARD_TILES[tileId];
  const state = properties[tileId];
  const basePrice = tile.price ?? 0;
  let value = state?.mortgaged ? getMortgageValue(tile) : basePrice;

  if (!tile.group) return value;

  if (tile.type === 'railroad') {
    const currentOwned = getOwnedInGroup('railroad', targetPlayerId, properties).length;
    const bonus = receivingIds.includes(tileId) ? currentOwned * 45 : (currentOwned - 1) * 40;
    return value + Math.max(0, bonus);
  }

  if (tile.type === 'utility') {
    const currentOwned = getOwnedInGroup('utility', targetPlayerId, properties).length;
    return value + (currentOwned >= 1 ? 40 : 0);
  }

  const groupTiles = getGroupTiles(tile.group);
  const currentOwned = getOwnedInGroup(tile.group, targetPlayerId, properties);
  const afterSet = new Set(
    currentOwned.filter((id) => !losingIds.includes(id))
  );
  receivingIds.forEach((id) => {
    if (BOARD_TILES[id]?.group === tile.group) afterSet.add(id);
  });

  // Completing a monopoly is hugely valuable
  if (afterSet.size === groupTiles.length && currentOwned.length < groupTiles.length) {
    value *= 2.05;
  } else if (currentOwned.length === groupTiles.length && afterSet.size < groupTiles.length) {
    // Breaking own monopoly is very expensive
    value *= 2.6;
  } else if (afterSet.size >= groupTiles.length - 1) {
    value *= 1.3;
  }

  return value;
}

export function evaluateTradeOffer(
  offer: TradeOffer,
  bot: PlayerState,
  properties: Record<number, PropertyState>
): { accepted: boolean; scoreRatio: number; reason: string } {
  const profile = getProfile(bot);

  // Refuse trading properties with buildings
  const hasBuilt = [...offer.offerProperties, ...offer.requestProperties].some((id) => {
    const tile = BOARD_TILES[id];
    return tile?.group && getGroupTotalHouses(tile.group, properties) > 0 && tile.type === 'property';
  });
  if (hasBuilt) {
    return {
      accepted: false,
      scoreRatio: 0,
      reason: 'Нельзя обменивать клетки с построенными филиалами.',
    };
  }

  // Bot cannot pay more money than it owns
  if (offer.requestMoney > bot.money) {
    return {
      accepted: false,
      scoreRatio: 0,
      reason: `У ${bot.name} недостаточно наличных ($${bot.money}).`,
    };
  }

  // Value received by bot (offerProperties + offerMoney + offerJailCards)
  let incomingValue = offer.offerMoney + offer.offerJailCards * 65;
  for (const id of offer.offerProperties) {
    incomingValue += estimateTileValueForOwner(
      id,
      bot.id,
      offer.offerProperties,
      offer.requestProperties,
      properties
    );
  }

  // Value given up by bot (requestProperties + requestMoney + requestJailCards)
  let outgoingValue = offer.requestMoney + offer.requestJailCards * 65;
  for (const id of offer.requestProperties) {
    outgoingValue += estimateTileValueForOwner(
      id,
      bot.id,
      offer.offerProperties,
      offer.requestProperties,
      properties
    );
  }

  // Avoid giving away a property that completes opponent's monopoly cheaply
  let opponentGetsMonoPenalty = 0;
  for (const id of offer.requestProperties) {
    const tile = BOARD_TILES[id];
    if (tile.group && tile.type === 'property') {
      const oppOwned = getOwnedInGroup(tile.group, offer.fromId, properties);
      const groupSize = getGroupTiles(tile.group).length;
      if (oppOwned.length + offer.requestProperties.filter((x) => BOARD_TILES[x].group === tile.group).length >= groupSize) {
        opponentGetsMonoPenalty += (tile.price ?? 100) * 0.65;
      }
    }
  }
  outgoingValue += opponentGetsMonoPenalty;

  if (outgoingValue === 0 && incomingValue > 0) {
    return { accepted: true, scoreRatio: 2, reason: 'Выгодный подарок принят.' };
  }

  const ratio = outgoingValue > 0 ? incomingValue / outgoingValue : 0;
  const accepted = ratio >= profile.tradeGreedyFactor;

  if (accepted) {
    return { accepted: true, scoreRatio: ratio, reason: `${bot.name} считает сделку выгодной и согласен.` };
  }
  if (ratio >= 0.85) {
    return { accepted: false, scoreRatio: ratio, reason: `${bot.name} просит немного больше выгоды.` };
  }
  return { accepted: false, scoreRatio: ratio, reason: `${bot.name} отклонил невыгодное предложение.` };
}

export function maybeGenerateBotTradeOffer(
  bot: PlayerState,
  human: PlayerState,
  properties: Record<number, PropertyState>,
  turnNumber: number
): TradeOffer | null {
  if (human.bankrupt || turnNumber < 4 || Math.random() > 0.22) return null;

  for (const group of COLOR_GROUPS) {
    const groupTiles = getGroupTiles(group);
    if (getGroupTotalHouses(group, properties) > 0) continue;

    const botOwned = getOwnedInGroup(group, bot.id, properties);
    if (botOwned.length === groupTiles.length - 1) {
      const missingTile = groupTiles.find((t) => properties[t.id]?.ownerId === human.id);
      if (!missingTile || properties[missingTile.id]?.mortgaged) continue;

      const offerCash = Math.round((missingTile.price ?? 100) * (bot.personality === 'aggressor' ? 1.55 : 1.3));
      if (bot.money >= offerCash + 80) {
        return {
          id: `trade_bot_${Date.now()}`,
          fromId: bot.id,
          toId: human.id,
          offerMoney: offerCash,
          requestMoney: 0,
          offerProperties: [],
          requestProperties: [missingTile.id],
          offerJailCards: 0,
          requestJailCards: 0,
        };
      }
    }
  }
  return null;
}
