import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Dices,
  Home,
  KeyRound,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ALL_CARDS_MAP,
  BOARD_TILES,
  CHANCE_CARDS,
  COMMUNITY_CARDS,
  GO_SALARY,
  JAIL_FEE,
  JAIL_TILE_ID,
  resolveHubSkin,
} from './data/board';
import {
  ActiveCardReveal,
  AuctionState,
  GameSnapshot,
  HubUser,
  LogEntry,
  ToastKind,
  ToastMessage,
  TradeOffer,
} from './types/game';
import {
  calculateFinishScore,
  calculateOwnPropertyBonus,
  calculatePlayerMaxLiquidation,
  calculatePlayerNetWorth,
  calculateRent,
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  clearSavedGame,
  createInitialGameSnapshot,
  findNearestTile,
  formatMoney,
  getAlivePlayers,
  getHouseSellValue,
  getMonopoliesCount,
  getMortgageValue,
  getNextAlivePlayerIndex,
  getUnmortgageCost,
  loadGameSnapshot,
  saveGameSnapshot,
  shuffleIds,
} from './game/engine';
import {
  evaluateTradeOffer,
  getBotAuctionBid,
  getBotBuildAction,
  getBotJailDecision,
  getBotLiquidationStep,
  getBotUnmortgageAction,
  maybeGenerateBotTradeOffer,
  shouldBotBuy,
} from './game/botAI';
import { hubBridge } from './services/hubBridge';
import { soundEngine } from './services/audio';
import { Board } from './components/Board';
import { PlayerCards } from './components/PlayerCards';
import { TileModal } from './components/TileModal';
import { AuctionModal } from './components/AuctionModal';
import { AssetsModal } from './components/AssetsModal';
import { IncomingTradeModal, TradeModal } from './components/TradeModal';
import { CardRevealModal } from './components/CardRevealModal';
import { StartScreen } from './components/StartScreen';
import { GameOverModal } from './components/GameOverModal';
import { ToastHost } from './components/ToastHost';

type AppScreen = 'start' | 'playing';

function makeLog(turn: number, text: string, tone: LogEntry['tone'] = 'info'): LogEntry {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    turn,
    text,
    tone,
  };
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('start');
  const [hubUser, setHubUser] = useState<HubUser | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [paused, setPaused] = useState<boolean>(false);
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => Boolean(loadGameSnapshot()));
  const [activeBoosters, setActiveBoosters] = useState<string[]>([]);
  const [game, setGame] = useState<GameSnapshot>(() => createInitialGameSnapshot(null));

  // UI transient states
  const [diceRolling, setDiceRolling] = useState<boolean>(false);
  const [zoomed, setZoomed] = useState<boolean>(false);
  const [selectedTileId, setSelectedTileId] = useState<number | null>(null);
  const [showAssets, setShowAssets] = useState<boolean>(false);
  const [showTrade, setShowTrade] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [cardReveal, setCardReveal] = useState<ActiveCardReveal | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<TradeOffer | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [finishScore, setFinishScore] = useState<number>(0);

  // Refs for stable async state-machine execution
  const gameRef = useRef<GameSnapshot>(game);
  const pausedRef = useRef<boolean>(paused);
  const screenRef = useRef<AppScreen>(screen);
  const cardRevealRef = useRef<ActiveCardReveal | null>(cardReveal);
  const incomingTradeRef = useRef<TradeOffer | null>(incomingTrade);
  const timersRef = useRef<number[]>([]);
  const afterCardActionRef = useRef<(() => void) | null>(null);
  const finishReportedRef = useRef<boolean>(false);

  gameRef.current = game;
  pausedRef.current = paused;
  screenRef.current = screen;
  cardRevealRef.current = cardReveal;
  incomingTradeRef.current = incomingTrade;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (pausedRef.current) return;
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const pushToast = useCallback((title: string, body?: string, kind: ToastKind = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, body, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const commitGame = useCallback((updater: (prev: GameSnapshot) => GameSnapshot): GameSnapshot => {
    const next = updater(gameRef.current);
    gameRef.current = next;
    setGame(next);
    return next;
  }, []);

  // Append log cleanly
  const addLog = useCallback(
    (text: string, tone: LogEntry['tone'] = 'info') => {
      commitGame((prev) => ({
        ...prev,
        logs: [...prev.logs.slice(-39), makeLog(prev.turnNumber, text, tone)],
      }));
    },
    [commitGame]
  );

  // Elapsed timer tick while actively playing and unpaused
  useEffect(() => {
    if (screen !== 'playing' || paused || game.turnPhase === 'GAME_OVER') return;
    const interval = window.setInterval(() => {
      commitGame((prev) => ({
        ...prev,
        elapsedSec: prev.elapsedSec + 1,
      }));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [screen, paused, game.turnPhase, commitGame]);

  // Save snapshot to localStorage when settled
  useEffect(() => {
    if (screen !== 'playing') return;
    if (game.turnPhase === 'GAME_OVER') {
      clearSavedGame();
      setHasSavedGame(false);
      return;
    }
    if (game.turnPhase !== 'MOVING') {
      saveGameSnapshot(game);
      setHasSavedGame(true);
    }
  }, [game, screen]);

  // Sync audio toggle
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Forward declarations for mutually recursive turn handlers
  const advanceTurnRef = useRef<() => void>(() => {});
  const runBotTurnRef = useRef<() => void>(() => {});
  const stepAuctionRef = useRef<() => void>(() => {});
  const handleBotDebtRef = useRef<(botId: string) => void>(() => {});

  // Finish game helper
  const triggerGameOver = useCallback(
    (winnerId: string | null) => {
      clearAllTimers();
      const snap = gameRef.current;
      const human = snap.players.find((p) => p.id === 'human');
      const humanWon = winnerId === 'human';
      const durationSec = Math.max(1, snap.elapsedSec || Math.round((Date.now() - snap.startedAtMs) / 1000));
      const netWorth = human ? calculatePlayerNetWorth(human, snap.properties) : 0;
      const monopoliesCount = human ? getMonopoliesCount(human.id, snap.properties) : 0;
      const eliminatedBots = snap.players.filter((p) => p.isBot && p.bankrupt).length;

      const score = calculateFinishScore({
        won: humanWon,
        netWorth,
        monopolies: monopoliesCount,
        eliminatedBots,
        durationSec,
      });

      setFinishScore(score);
      setShowAssets(false);
      setShowTrade(false);
      setSelectedTileId(null);
      setCardReveal(null);
      setIncomingTrade(null);

      commitGame((prev) => ({
        ...prev,
        turnPhase: 'GAME_OVER',
        winnerId,
        pendingPurchase: null,
        auction: null,
        debt: null,
        logs: [
          ...prev.logs.slice(-39),
          makeLog(
            prev.turnNumber,
            humanWon
              ? 'Поздравляем! Вы победили всех соперников!'
              : `Побеждает ${prev.players.find((p) => p.id === winnerId)?.name ?? 'соперник'}.`,
            humanWon ? 'gold' : 'danger'
          ),
        ],
      }));

      if (humanWon) {
        soundEngine.playVictory();
      } else {
        soundEngine.playBankrupt();
      }

      clearSavedGame();
      setHasSavedGame(false);

      if (!finishReportedRef.current) {
        finishReportedRef.current = true;
        hubBridge.finishGame({
          score,
          result: humanWon ? 'win' : 'loss',
          durationSec,
          telemetry: {
            cheatFlag: false,
            turns: snap.turnNumber,
            finalNetWorth: netWorth,
            monopoliesCount,
            eliminatedBots,
          },
        });
      }
    },
    [clearAllTimers, commitGame]
  );

  // Bankruptcy processing
  const executeBankruptcy = useCallback(
    (debtorId: string, creditorId: string | null, reason: string) => {
      soundEngine.playBankrupt();
      commitGame((prev) => {
        const debtor = prev.players.find((p) => p.id === debtorId);
        if (!debtor || debtor.bankrupt) return prev;

        const nextProps = { ...prev.properties };
        const nextPlayers = prev.players.map((p) => ({ ...p }));
        const debtorObj = nextPlayers.find((p) => p.id === debtorId)!;
        const creditorObj = creditorId ? nextPlayers.find((p) => p.id === creditorId) : null;

        // Clear all houses/hotels if bankrupt to bank; transfer properties if owed to creditor
        for (const key of Object.keys(nextProps)) {
          const tileId = Number(key);
          const prop = nextProps[tileId];
          if (prop.ownerId === debtorId) {
            if (creditorObj && !creditorObj.bankrupt) {
              nextProps[tileId] = { ...prop, ownerId: creditorObj.id, houses: 0 };
            } else {
              nextProps[tileId] = { ownerId: null, houses: 0, mortgaged: false };
            }
          }
        }

        if (creditorObj && !creditorObj.bankrupt) {
          creditorObj.money += Math.max(0, debtorObj.money);
          creditorObj.jailFreeCards += debtorObj.jailFreeCards;
        }

        debtorObj.money = 0;
        debtorObj.jailFreeCards = 0;
        debtorObj.bankrupt = true;
        debtorObj.eliminatedOnTurn = prev.turnNumber;

        return {
          ...prev,
          players: nextPlayers,
          properties: nextProps,
          debt: null,
          pendingPurchase: null,
          extraTurnPending: debtorId === prev.players[prev.activePlayerIndex].id ? false : prev.extraTurnPending,
          eliminatedBots: nextPlayers.filter((p) => p.isBot && p.bankrupt).length,
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `${debtorObj.name} объявлен банкротом (${reason}).`, 'danger'),
          ],
        };
      });

      const snap = gameRef.current;
      const alive = getAlivePlayers(snap.players);
      const human = snap.players.find((p) => p.id === 'human');

      if (human?.bankrupt) {
        const winner = alive[0]?.id ?? null;
        schedule(() => triggerGameOver(winner), 350);
        return;
      }

      if (alive.length <= 1) {
        schedule(() => triggerGameOver(alive[0]?.id ?? 'human'), 350);
        return;
      }

      setShowAssets(false);
      schedule(() => advanceTurnRef.current(), 450);
    },
    [commitGame, schedule, triggerGameOver]
  );

  // Charge a player an amount; enters DEBT_RESOLUTION if insufficient funds
  const chargePlayer = useCallback(
    (
      debtorId: string,
      creditorId: string | null,
      amount: number,
      reason: string,
      onSettled: () => void
    ) => {
      if (amount <= 0) {
        onSettled();
        return;
      }
      const snap = gameRef.current;
      const debtor = snap.players.find((p) => p.id === debtorId);
      if (!debtor || debtor.bankrupt) {
        onSettled();
        return;
      }

      if (debtor.money >= amount) {
        soundEngine.playPay();
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) => {
            if (p.id === debtorId) return { ...p, money: p.money - amount };
            if (creditorId && p.id === creditorId) return { ...p, money: p.money + amount };
            return p;
          }),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(
              prev.turnNumber,
              creditorId
                ? `${debtor.name} платит ${formatMoney(amount)} (${reason}).`
                : `${debtor.name} оплатил ${formatMoney(amount)} (${reason}).`,
              debtor.isBot ? 'info' : 'danger'
            ),
          ],
        }));
        onSettled();
        return;
      }

      // Insufficient cash -> check bankruptcy / enter debt resolution
      const maxRaise = calculatePlayerMaxLiquidation(debtor, snap.properties);
      if (maxRaise < amount) {
        pushToast('Банкротство', `${debtor.name} не может погасить долг ${formatMoney(amount)}`, 'error');
        executeBankruptcy(debtorId, creditorId, reason);
        return;
      }

      commitGame((prev) => ({
        ...prev,
        turnPhase: 'DEBT_RESOLUTION',
        debt: {
          debtorId,
          creditorId,
          amount,
          reason,
          returnPhase: 'ACTION',
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(
            prev.turnNumber,
            `${debtor.name} должен ${formatMoney(amount)} (${reason}). Нужна ликвидация активов.`,
            'danger'
          ),
        ],
      }));

      if (!debtor.isBot) {
        setShowAssets(true);
      } else {
        schedule(() => handleBotDebtRef.current(debtorId), 420 / snap.botSpeed);
      }
    },
    [commitGame, executeBankruptcy, pushToast, schedule]
  );

  // Start Auction
  const startAuction = useCallback(
    (tileId: number) => {
      const snap = gameRef.current;
      const aliveIds = snap.players.filter((p) => !p.bankrupt).map((p) => p.id);
      if (aliveIds.length === 0) {
        advanceTurnRef.current();
        return;
      }
      const tile = BOARD_TILES[tileId];
      const auction: AuctionState = {
        tileId,
        currentBid: 0,
        highestBidderId: null,
        activeBidderIds: aliveIds,
        currentBidderIndex: 0,
        passedIds: [],
        history: [],
        roundCount: 0,
      };
      commitGame((prev) => ({
        ...prev,
        turnPhase: 'AUCTION',
        pendingPurchase: null,
        auction,
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `Аукцион за «${tile.name}» начался!`, 'gold'),
        ],
      }));
      setSelectedTileId(null);
      schedule(() => stepAuctionRef.current(), 350 / snap.botSpeed);
    },
    [commitGame, schedule]
  );

  // Complete auction cleanly
  const finishAuction = useCallback(
    (auction: AuctionState) => {
      const tile = BOARD_TILES[auction.tileId];
      if (auction.highestBidderId && auction.currentBid > 0) {
        const winner = gameRef.current.players.find((p) => p.id === auction.highestBidderId);
        soundEngine.playBuy();
        commitGame((prev) => ({
          ...prev,
          turnPhase: prev.players[prev.activePlayerIndex].isBot ? 'BOT_THINKING' : 'ACTION',
          auction: null,
          players: prev.players.map((p) =>
            p.id === auction.highestBidderId
              ? { ...p, money: Math.max(0, p.money - auction.currentBid) }
              : p
          ),
          properties: {
            ...prev.properties,
            [auction.tileId]: { ownerId: auction.highestBidderId, houses: 0, mortgaged: false },
          },
          logs: [
            ...prev.logs.slice(-39),
            makeLog(
              prev.turnNumber,
              `${winner?.name ?? 'Игрок'} выиграл аукцион за «${tile.name}» (${formatMoney(auction.currentBid)})!`,
              'gold'
            ),
          ],
        }));
      } else {
        commitGame((prev) => ({
          ...prev,
          turnPhase: prev.players[prev.activePlayerIndex].isBot ? 'BOT_THINKING' : 'ACTION',
          auction: null,
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `Аукцион за «${tile.name}» закрыт без ставок.`, 'info'),
          ],
        }));
      }

      const active = gameRef.current.players[gameRef.current.activePlayerIndex];
      if (active.isBot) {
        schedule(() => advanceTurnRef.current(), 450 / gameRef.current.botSpeed);
      }
    },
    [commitGame, schedule]
  );

  // Apply one auction action (bid or pass)
  const applyAuctionAction = useCallback(
    (playerId: string, bidAmount: number | null) => {
      const snap = gameRef.current;
      const auction = snap.auction;
      if (!auction) return;

      const player = snap.players.find((p) => p.id === playerId);
      if (!player) return;

      let nextPassed = [...auction.passedIds];
      let nextBid = auction.currentBid;
      let nextHighest = auction.highestBidderId;
      const nextHistory = [...auction.history];

      if (bidAmount !== null && bidAmount > auction.currentBid && bidAmount <= player.money) {
        soundEngine.playBid();
        nextBid = bidAmount;
        nextHighest = player.id;
        nextHistory.push({
          playerName: player.name,
          action: formatMoney(bidAmount),
          amount: bidAmount,
        });
      } else {
        if (!nextPassed.includes(playerId)) nextPassed.push(playerId);
        nextHistory.push({
          playerName: player.name,
          action: 'Пас',
        });
      }

      const remaining = auction.activeBidderIds.filter((id) => !nextPassed.includes(id));

      // Winner determined if <=1 remaining with a valid bid, or 0 remaining
      if (remaining.length === 0 || (remaining.length === 1 && nextHighest === remaining[0])) {
        finishAuction({
          ...auction,
          currentBid: nextBid,
          highestBidderId: nextHighest,
          passedIds: nextPassed,
          history: nextHistory,
        });
        return;
      }

      // Advance index to next non-passed bidder
      let nextIdx = (auction.currentBidderIndex + 1) % auction.activeBidderIds.length;
      for (let i = 0; i < auction.activeBidderIds.length; i += 1) {
        if (!nextPassed.includes(auction.activeBidderIds[nextIdx])) break;
        nextIdx = (nextIdx + 1) % auction.activeBidderIds.length;
      }

      const updatedAuction: AuctionState = {
        ...auction,
        currentBid: nextBid,
        highestBidderId: nextHighest,
        passedIds: nextPassed,
        currentBidderIndex: nextIdx,
        history: nextHistory.slice(-14),
        roundCount: auction.roundCount + 1,
      };

      commitGame((prev) => ({
        ...prev,
        auction: updatedAuction,
      }));

      schedule(() => stepAuctionRef.current(), 750 / snap.botSpeed);
    },
    [commitGame, finishAuction, schedule]
  );

  // Bot step inside auction
  stepAuctionRef.current = () => {
    const snap = gameRef.current;
    const auction = snap.auction;
    if (!auction || snap.turnPhase !== 'AUCTION') return;

    const currentId = auction.activeBidderIds[auction.currentBidderIndex];
    const bidder = snap.players.find((p) => p.id === currentId);
    if (!bidder || bidder.bankrupt || auction.passedIds.includes(currentId)) {
      applyAuctionAction(currentId, null);
      return;
    }

    if (!bidder.isBot) return; // Wait for human button press

    const bid = getBotAuctionBid(bidder, auction, snap.players, snap.properties);
    applyAuctionAction(bidder.id, bid);
  };

  // Helper: after bot finishes resolving its tile, try building/unmortgaging/trading then end turn
  const finishBotPostMove = useCallback(
    (botId: string) => {
      const snap = gameRef.current;
      const bot = snap.players.find((p) => p.id === botId);
      if (!bot || bot.bankrupt) {
        schedule(() => advanceTurnRef.current(), 300 / snap.botSpeed);
        return;
      }

      // Unmortgage up to 1 property
      const unmortTileId = getBotUnmortgageAction(bot, snap.properties);
      if (unmortTileId !== null) {
        const tile = BOARD_TILES[unmortTileId];
        const cost = getUnmortgageCost(tile);
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) => (p.id === botId ? { ...p, money: p.money - cost } : p)),
          properties: {
            ...prev.properties,
            [unmortTileId]: { ...prev.properties[unmortTileId], mortgaged: false },
          },
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `${bot.name} выкупил «${tile.name}» за ${formatMoney(cost)}.`, 'info'),
          ],
        }));
      }

      // Build up to 2 houses/hotels per turn
      for (let i = 0; i < 2; i += 1) {
        const latest = gameRef.current;
        const freshBot = latest.players.find((p) => p.id === botId);
        if (!freshBot) break;
        const buildTileId = getBotBuildAction(freshBot, latest.properties);
        if (buildTileId === null || buildTileId < 0) break;
        const tile = BOARD_TILES[buildTileId];
        const cost = tile.houseCost ?? 0;
        if (freshBot.money < cost) break;

        soundEngine.playBuild();
        commitGame((prev) => {
          const nextHouses = (prev.properties[buildTileId]?.houses ?? 0) + 1;
          return {
            ...prev,
            players: prev.players.map((p) => (p.id === botId ? { ...p, money: p.money - cost } : p)),
            properties: {
              ...prev.properties,
              [buildTileId]: { ...prev.properties[buildTileId], houses: nextHouses },
            },
            logs: [
              ...prev.logs.slice(-39),
              makeLog(
                prev.turnNumber,
                `${freshBot.name} построил ${nextHouses === 5 ? 'отель' : 'филиал'} на «${tile.name}».`,
                'accent'
              ),
            ],
          };
        });
      }

      // Occasionally propose a trade to human
      const afterBuild = gameRef.current;
      const human = afterBuild.players.find((p) => p.id === 'human');
      const freshBot = afterBuild.players.find((p) => p.id === botId);
      if (human && freshBot && !afterBuild.extraTurnPending && !incomingTradeRef.current) {
        const offer = maybeGenerateBotTradeOffer(freshBot, human, afterBuild.properties, afterBuild.turnNumber);
        if (offer) {
          setIncomingTrade(offer);
          return; // Wait for human accept/reject before advancing turn
        }
      }

      schedule(() => advanceTurnRef.current(), 1050 / snap.botSpeed);
    },
    [commitGame, schedule]
  );

  // Move player step-by-step and invoke callback on arrival
  const animateMoveSteps = useCallback(
    (playerId: string, steps: number, collectGo: boolean, onArrive: () => void) => {
      if (steps === 0) {
        onArrive();
        return;
      }

      commitGame((prev) => ({ ...prev, turnPhase: 'MOVING' }));
      const direction = steps > 0 ? 1 : -1;
      let remaining = Math.abs(steps);

      const stepOnce = () => {
        if (pausedRef.current) return;
        const speed = gameRef.current.botSpeed;
        let passedGo = false;

        commitGame((prev) => {
          const players = prev.players.map((p) => {
            if (p.id !== playerId) return p;
            const nextPos = (p.position + direction + 40) % 40;
            if (direction === 1 && nextPos === 0 && collectGo) {
              passedGo = true;
              return { ...p, position: nextPos, money: p.money + GO_SALARY };
            }
            return { ...p, position: nextPos };
          });
          return {
            ...prev,
            players,
            logs: passedGo
              ? [
                  ...prev.logs.slice(-39),
                  makeLog(
                    prev.turnNumber,
                    `${prev.players.find((x) => x.id === playerId)?.name} прошёл «Старт» (+${formatMoney(GO_SALARY)}).`,
                    'money'
                  ),
                ]
              : prev.logs,
          };
        });

        soundEngine.playStep();
        if (passedGo) {
          soundEngine.playCoins();
        }

        remaining -= 1;
        if (remaining > 0) {
          schedule(stepOnce, speed === 2 ? 170 : 340);
        } else {
          schedule(onArrive, speed === 2 ? 260 : 520);
        }
      };

      stepOnce();
    },
    [commitGame, schedule]
  );

  // Resolve landing on a tile
  const resolveLandingRef = useRef<(playerId: string, tileId: number) => void>(() => {});

  const sendPlayerToJail = useCallback(
    (playerId: string, reason: string) => {
      soundEngine.playJail();
      commitGame((prev) => {
        const p = prev.players.find((x) => x.id === playerId);
        return {
          ...prev,
          extraTurnPending: false,
          players: prev.players.map((pl) =>
            pl.id === playerId
              ? { ...pl, position: JAIL_TILE_ID, inJail: true, jailTurns: 0, doublesStreak: 0 }
              : pl
          ),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `${p?.name ?? 'Игрок'} отправлен в тюрьму (${reason}).`, 'danger'),
          ],
        };
      });
    },
    [commitGame]
  );

  const drawAndApplyCard = useCallback(
    (playerId: string, deckType: 'chance' | 'community', done: () => void) => {
      soundEngine.playCard();
      const snap = gameRef.current;
      const deckKey = deckType === 'chance' ? 'chanceDeck' : 'communityDeck';
      const fallbackCards = deckType === 'chance' ? CHANCE_CARDS : COMMUNITY_CARDS;
      let deck = [...snap[deckKey]];
      if (deck.length === 0) {
        deck = shuffleIds(fallbackCards.map((c) => c.id));
      }
      const cardId = deck.shift()!;
      deck.push(cardId);
      const card = ALL_CARDS_MAP[cardId] ?? fallbackCards[0];
      const player = snap.players.find((p) => p.id === playerId)!;

      commitGame((prev) => ({
        ...prev,
        [deckKey]: deck,
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `${player.name} вытянул «${card.title}».`, deckType === 'chance' ? 'accent' : 'gold'),
        ],
      }));

      let summary = '';
      const continueAfterReveal = () => {
        const eff = card.effect;
        if (eff.kind === 'money') {
          if (eff.amount >= 0) {
            soundEngine.playCoins();
            commitGame((prev) => ({
              ...prev,
              players: prev.players.map((p) =>
                p.id === playerId ? { ...p, money: p.money + eff.amount } : p
              ),
            }));
            done();
          } else {
            chargePlayer(playerId, null, Math.abs(eff.amount), card.title, done);
          }
          return;
        }

        if (eff.kind === 'jail_free') {
          soundEngine.playCoins();
          commitGame((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === playerId ? { ...p, jailFreeCards: p.jailFreeCards + 1 } : p
            ),
          }));
          done();
          return;
        }

        if (eff.kind === 'go_to_jail') {
          sendPlayerToJail(playerId, card.title);
          done();
          return;
        }

        if (eff.kind === 'move_relative') {
          animateMoveSteps(playerId, eff.delta, false, () => {
            const pos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
            resolveLandingRef.current(playerId, pos);
          });
          return;
        }

        if (eff.kind === 'move_to') {
          const curPos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
          const dist = (eff.tileId - curPos + 40) % 40;
          animateMoveSteps(playerId, dist, Boolean(eff.collectGo), () => {
            resolveLandingRef.current(playerId, eff.tileId);
          });
          return;
        }

        if (eff.kind === 'move_nearest') {
          const curPos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
          const target = findNearestTile(curPos, eff.target);
          const dist = (target - curPos + 40) % 40;
          animateMoveSteps(playerId, dist, true, () => {
            resolveLandingRef.current(playerId, target);
          });
          return;
        }

        if (eff.kind === 'repairs') {
          const props = gameRef.current.properties;
          let houses = 0;
          let hotels = 0;
          for (const st of Object.values(props)) {
            if (st.ownerId === playerId) {
              if (st.houses === 5) hotels += 1;
              else houses += st.houses;
            }
          }
          const cost = houses * eff.perHouse + hotels * eff.perHotel;
          if (cost > 0) {
            chargePlayer(playerId, null, cost, card.title, done);
          } else {
            done();
          }
          return;
        }

        if (eff.kind === 'money_each_player') {
          const aliveOthers = gameRef.current.players.filter((p) => !p.bankrupt && p.id !== playerId);
          if (eff.amount > 0) {
            const total = aliveOthers.length * eff.amount;
            soundEngine.playCoins();
            commitGame((prev) => ({
              ...prev,
              players: prev.players.map((p) => {
                if (p.id === playerId) return { ...p, money: p.money + total };
                if (!p.bankrupt) return { ...p, money: Math.max(0, p.money - eff.amount) };
                return p;
              }),
            }));
            done();
          } else {
            const per = Math.abs(eff.amount);
            const total = per * aliveOthers.length;
            const freshPlayer = gameRef.current.players.find((p) => p.id === playerId)!;
            if (freshPlayer.money >= total) {
              soundEngine.playPay();
              commitGame((prev) => ({
                ...prev,
                players: prev.players.map((p) => {
                  if (p.id === playerId) return { ...p, money: p.money - total };
                  if (!p.bankrupt) return { ...p, money: p.money + per };
                  return p;
                }),
              }));
              done();
            } else {
              chargePlayer(playerId, null, total, card.title, done);
            }
          }
        }
      };

      // Precompute summary label for card reveal modal
      if (card.effect.kind === 'money') {
        summary = card.effect.amount >= 0 ? `Получите ${formatMoney(card.effect.amount)}` : `Штраф ${formatMoney(Math.abs(card.effect.amount))}`;
      } else if (card.effect.kind === 'repairs') {
        let h = 0;
        let ht = 0;
        for (const st of Object.values(snap.properties)) {
          if (st.ownerId === playerId) {
            if (st.houses === 5) ht += 1;
            else h += st.houses;
          }
        }
        const total = h * card.effect.perHouse + ht * card.effect.perHotel;
        summary = total > 0 ? `К оплате за ремонт: ${formatMoney(total)}` : 'Построек нет — оплата $0';
      }

      if (!player.isBot) {
        afterCardActionRef.current = continueAfterReveal;
        setCardReveal({ card, playerId, appliedSummary: summary });
      } else {
        pushToast(
          `${player.name}: ${deckType === 'chance' ? 'Шанс' : 'Казна'}`,
          card.title,
          deckType === 'chance' ? 'info' : 'warning'
        );
        schedule(continueAfterReveal, 360 / snap.botSpeed);
      }
    },
    [animateMoveSteps, chargePlayer, commitGame, pushToast, schedule, sendPlayerToJail]
  );

  resolveLandingRef.current = (playerId: string, tileId: number) => {
    const snap = gameRef.current;
    const player = snap.players.find((p) => p.id === playerId);
    const tile = BOARD_TILES[tileId];
    if (!player || !tile || player.bankrupt) return;

    const afterAction = () => {
      if (player.isBot) {
        finishBotPostMove(playerId);
      } else {
        commitGame((prev) => ({ ...prev, turnPhase: 'ACTION', pendingPurchase: null }));
      }
    };

    if (tile.type === 'go' || tile.type === 'parking' || tile.type === 'jail') {
      afterAction();
      return;
    }

    if (tile.type === 'go_to_jail') {
      sendPlayerToJail(playerId, 'клетка «В тюрьму»');
      afterAction();
      return;
    }

    if (tile.type === 'tax') {
      chargePlayer(playerId, null, tile.taxAmount ?? 100, tile.name, afterAction);
      return;
    }

    if (tile.type === 'chance' || tile.type === 'community') {
      drawAndApplyCard(playerId, tile.type, afterAction);
      return;
    }

    // Buyable property / railroad / utility
    const prop = snap.properties[tile.id];
    if (!prop) {
      afterAction();
      return;
    }

    if (!prop.ownerId) {
      const price = tile.price ?? 0;
      if (!player.isBot) {
        commitGame((prev) => ({
          ...prev,
          turnPhase: 'ACTION',
          pendingPurchase: { tileId: tile.id, price },
        }));
        setSelectedTileId(tile.id);
      } else {
        const wantsBuy = shouldBotBuy(player, tile, snap.players, snap.properties);
        if (wantsBuy) {
          soundEngine.playBuy();
          commitGame((prev) => ({
            ...prev,
            players: prev.players.map((p) => (p.id === playerId ? { ...p, money: p.money - price } : p)),
            properties: {
              ...prev.properties,
              [tile.id]: { ownerId: playerId, houses: 0, mortgaged: false },
            },
            logs: [
              ...prev.logs.slice(-39),
              makeLog(prev.turnNumber, `${player.name} купил «${tile.name}» за ${formatMoney(price)}.`, 'money'),
            ],
          }));
          schedule(afterAction, 720 / snap.botSpeed);
        } else {
          addLog(`${player.name} отказался покупать «${tile.name}» — аукцион!`, 'gold');
          startAuction(tile.id);
        }
      }
      return;
    }

    if (prop.ownerId === playerId) {
      if (!prop.mortgaged) {
        const bonus = calculateOwnPropertyBonus(tile, prop.houses);
        soundEngine.playCoins();
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, money: p.money + bonus } : p
          ),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(
              prev.turnNumber,
              `${player.name} проверил свой актив «${tile.name}» — бонус +${formatMoney(bonus)}.`,
              'gold'
            ),
          ],
        }));
        if (!player.isBot) {
          pushToast('Бонус обхода владений', `«${tile.name}» приносит +${formatMoney(bonus)}`, 'success');
        }
        schedule(afterAction, player.isBot ? 650 / snap.botSpeed : 200);
      } else {
        afterAction();
      }
      return;
    }

    if (prop.mortgaged) {
      afterAction();
      return;
    }

    const owner = snap.players.find((p) => p.id === prop.ownerId);
    const diceSum = snap.lastDice[0] + snap.lastDice[1];
    const rent = calculateRent(tile, snap.properties, diceSum);
    chargePlayer(
      playerId,
      prop.ownerId,
      rent,
      `рента ${owner?.name ?? ''} за «${tile.name}»`,
      afterAction
    );
  };

  // Roll dice core
  const performRoll = useCallback(
    (playerId: string) => {
      const snap = gameRef.current;
      const player = snap.players.find((p) => p.id === playerId);
      if (!player || player.bankrupt) return;

      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      const isDoubles = d1 === d2;

      soundEngine.playDice();
      setDiceRolling(true);
      commitGame((prev) => ({
        ...prev,
        turnPhase: 'MOVING',
        hasRolledThisTurn: true,
        lastDice: [d1, d2],
      }));

      const rollAnimMs = snap.botSpeed === 2 && player.isBot ? 480 : 880;
      schedule(() => {
        setDiceRolling(false);
        const fresh = gameRef.current.players.find((p) => p.id === playerId);
        if (!fresh || fresh.bankrupt) return;

        // If player is in Jail
        if (fresh.inJail) {
          if (isDoubles) {
            soundEngine.playDoubles();
            commitGame((prev) => ({
              ...prev,
              extraTurnPending: false,
              players: prev.players.map((p) =>
                p.id === playerId ? { ...p, inJail: false, jailTurns: 0, doublesStreak: 0 } : p
              ),
              logs: [
                ...prev.logs.slice(-39),
                makeLog(prev.turnNumber, `${fresh.name} выбросил дубль (${d1}+${d2}) и вышел из тюрьмы!`, 'gold'),
              ],
            }));
            animateMoveSteps(playerId, d1 + d2, true, () => {
              const pos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
              resolveLandingRef.current(playerId, pos);
            });
            return;
          }

          const nextJailTurns = fresh.jailTurns + 1;
          if (nextJailTurns >= 3) {
            // Forced to pay $50 and move
            commitGame((prev) => ({
              ...prev,
              players: prev.players.map((p) =>
                p.id === playerId ? { ...p, inJail: false, jailTurns: 0 } : p
              ),
              logs: [
                ...prev.logs.slice(-39),
                makeLog(prev.turnNumber, `${fresh.name}: 3-я попытка неудачна. Штраф $50 и выход.`, 'danger'),
              ],
            }));
            chargePlayer(playerId, null, JAIL_FEE, 'выход из тюрьмы', () => {
              animateMoveSteps(playerId, d1 + d2, true, () => {
                const pos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
                resolveLandingRef.current(playerId, pos);
              });
            });
          } else {
            commitGame((prev) => ({
              ...prev,
              extraTurnPending: false,
              players: prev.players.map((p) =>
                p.id === playerId ? { ...p, jailTurns: nextJailTurns } : p
              ),
              logs: [
                ...prev.logs.slice(-39),
                makeLog(
                  prev.turnNumber,
                  `${fresh.name} выбросил ${d1}+${d2} и остаётся в тюрьме (${nextJailTurns}/3).`,
                  'info'
                ),
              ],
            }));
            if (fresh.isBot) {
              schedule(() => advanceTurnRef.current(), 950 / gameRef.current.botSpeed);
            } else {
              commitGame((prev) => ({ ...prev, turnPhase: 'ACTION' }));
            }
          }
          return;
        }

        // Normal roll — check 3 doubles streak
        const nextStreak = isDoubles ? fresh.doublesStreak + 1 : 0;
        if (nextStreak >= 3) {
          sendPlayerToJail(playerId, 'три дубля подряд');
          if (fresh.isBot) {
            schedule(() => advanceTurnRef.current(), 950 / gameRef.current.botSpeed);
          } else {
            commitGame((prev) => ({ ...prev, turnPhase: 'ACTION' }));
          }
          return;
        }

        if (isDoubles) soundEngine.playDoubles();

        commitGame((prev) => ({
          ...prev,
          extraTurnPending: isDoubles,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, doublesStreak: nextStreak } : p
          ),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(
              prev.turnNumber,
              `${fresh.name} выбросил ${d1}+${d2}${isDoubles ? ' (Дубль!)' : ''}.`,
              isDoubles ? 'gold' : 'info'
            ),
          ],
        }));

        animateMoveSteps(playerId, d1 + d2, true, () => {
          const pos = gameRef.current.players.find((p) => p.id === playerId)?.position ?? 0;
          resolveLandingRef.current(playerId, pos);
        });
      }, rollAnimMs);
    },
    [animateMoveSteps, chargePlayer, commitGame, schedule, sendPlayerToJail]
  );

  // Bot debt liquidation step
  handleBotDebtRef.current = (botId: string) => {
    const snap = gameRef.current;
    const debt = snap.debt;
    const bot = snap.players.find((p) => p.id === botId);
    if (!debt || !bot || bot.bankrupt) return;

    if (bot.money >= debt.amount) {
      soundEngine.playPay();
      commitGame((prev) => ({
        ...prev,
        debt: null,
        players: prev.players.map((p) => {
          if (p.id === botId) return { ...p, money: p.money - debt.amount };
          if (debt.creditorId && p.id === debt.creditorId) return { ...p, money: p.money + debt.amount };
          return p;
        }),
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `${bot.name} погасил долг ${formatMoney(debt.amount)}.`, 'info'),
        ],
      }));
      schedule(() => finishBotPostMove(botId), 750 / snap.botSpeed);
      return;
    }

    const step = getBotLiquidationStep(bot, snap.properties);
    if (!step) {
      executeBankruptcy(botId, debt.creditorId, debt.reason);
      return;
    }

    const tile = BOARD_TILES[step.tileId];
    if (step.type === 'mortgage') {
      const value = getMortgageValue(tile);
      commitGame((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === botId ? { ...p, money: p.money + value } : p)),
        properties: {
          ...prev.properties,
          [step.tileId]: { ...prev.properties[step.tileId], mortgaged: true },
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `${bot.name} заложил «${tile.name}» (+${formatMoney(value)}).`, 'info'),
        ],
      }));
    } else {
      const value = getHouseSellValue(tile);
      commitGame((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === botId ? { ...p, money: p.money + value } : p)),
        properties: {
          ...prev.properties,
          [step.tileId]: {
            ...prev.properties[step.tileId],
            houses: Math.max(0, prev.properties[step.tileId].houses - 1),
          },
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `${bot.name} продал постройку на «${tile.name}» (+${formatMoney(value)}).`, 'info'),
        ],
      }));
    }

    schedule(() => handleBotDebtRef.current(botId), 550 / snap.botSpeed);
  };

  // Bot turn entry
  runBotTurnRef.current = () => {
    const snap = gameRef.current;
    if (snap.turnPhase === 'GAME_OVER') return;
    const active = snap.players[snap.activePlayerIndex];
    if (!active || active.bankrupt || !active.isBot) return;

    if (active.inJail) {
      const decision = getBotJailDecision(active, snap.properties);
      if (decision === 'card' && active.jailFreeCards > 0) {
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === active.id
              ? { ...p, inJail: false, jailTurns: 0, jailFreeCards: p.jailFreeCards - 1 }
              : p
          ),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `${active.name} использовал карту выхода из тюрьмы.`, 'accent'),
          ],
        }));
      } else if (decision === 'pay' && active.money >= JAIL_FEE) {
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === active.id ? { ...p, inJail: false, jailTurns: 0, money: p.money - JAIL_FEE } : p
          ),
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `${active.name} заплатил $50 за выход из тюрьмы.`, 'info'),
          ],
        }));
      }
    }

    schedule(() => performRoll(active.id), 900 / snap.botSpeed);
  };

  // Advance turn
  advanceTurnRef.current = () => {
    const snap = gameRef.current;
    if (snap.turnPhase === 'GAME_OVER') return;

    const alive = getAlivePlayers(snap.players);
    if (alive.length <= 1) {
      triggerGameOver(alive[0]?.id ?? 'human');
      return;
    }

    const active = snap.players[snap.activePlayerIndex];
    if (snap.extraTurnPending && active && !active.bankrupt && !active.inJail) {
      commitGame((prev) => ({
        ...prev,
        extraTurnPending: false,
        hasRolledThisTurn: false,
        pendingPurchase: null,
        turnPhase: active.isBot ? 'BOT_THINKING' : 'ROLL',
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `${active.name} получает дополнительный ход за дубль.`, 'gold'),
        ],
      }));
      if (active.isBot) {
        schedule(() => runBotTurnRef.current(), 950 / snap.botSpeed);
      }
      return;
    }

    const nextIdx = getNextAlivePlayerIndex(snap.activePlayerIndex, snap.players);
    const nextPlayer = snap.players[nextIdx];

    commitGame((prev) => ({
      ...prev,
      activePlayerIndex: nextIdx,
      turnNumber: prev.turnNumber + 1,
      hasRolledThisTurn: false,
      extraTurnPending: false,
      pendingPurchase: null,
      turnPhase: nextPlayer.isBot ? 'BOT_THINKING' : 'ROLL',
    }));

    if (nextPlayer.isBot) {
      schedule(() => runBotTurnRef.current(), 980 / snap.botSpeed);
    }
  };

  // Hub bridge lifecycle initialization
  useEffect(() => {
    const cleanup = hubBridge.init({
      onInit: (payload) => {
        setHubUser(payload.user);
        if (typeof payload.soundEnabled === 'boolean') {
          setSoundEnabled(payload.soundEnabled);
        }
        // Apply player's equipped skin from hub to active game if already created
        const skinId = resolveHubSkin(payload.user?.equippedSkins);
        commitGame((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === 'human'
              ? {
                  ...p,
                  name: payload.user?.username?.trim() || p.name,
                  avatarUrl: payload.user?.avatarUrl,
                  skinId,
                }
              : p
          ),
        }));
      },
      onPause: () => {
        setPaused(true);
        clearAllTimers();
        hubBridge.stopHeartbeat();
      },
      onResume: () => {
        setPaused(false);
        if (screenRef.current === 'playing' && gameRef.current.turnPhase !== 'GAME_OVER') {
          hubBridge.startHeartbeat();
          const snap = gameRef.current;
          if (snap.turnPhase === 'AUCTION') {
            window.setTimeout(() => stepAuctionRef.current(), 250);
          } else if (snap.turnPhase === 'BOT_THINKING') {
            window.setTimeout(() => runBotTurnRef.current(), 250);
          } else if (snap.turnPhase === 'DEBT_RESOLUTION' && snap.debt) {
            const debtor = snap.players.find((p) => p.id === snap.debt?.debtorId);
            if (debtor?.isBot) {
              window.setTimeout(() => handleBotDebtRef.current(debtor.id), 250);
            }
          }
        }
      },
      onAudioToggle: (enabled) => {
        setSoundEnabled(enabled);
      },
      onPurchaseGranted: ({ itemId }) => {
        setActiveBoosters((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
        pushToast('Покупка выполнена', `Активирован предмет: ${itemId}`, 'success');
      },
      onPurchaseFailed: ({ reason }) => {
        pushToast('Покупка не завершена', reason ?? 'Операция отменена или недостаточно монет', 'warning');
      },
      onAchievementUnlocked: ({ title, rewardCoins, rewardXp, alreadyUnlocked }) => {
        if (!alreadyUnlocked) {
          pushToast(
            `Достижение: ${title ?? 'Открыто'}`,
            rewardCoins || rewardXp ? `+${rewardCoins ?? 0} монет · +${rewardXp ?? 0} XP` : undefined,
            'success'
          );
        }
      },
    });
    return () => {
      clearAllTimers();
      cleanup();
    };
  }, [clearAllTimers, commitGame, pushToast]);

  // Start new game
  const startNewGame = useCallback(() => {
    clearAllTimers();
    clearSavedGame();
    finishReportedRef.current = false;
    setCardReveal(null);
    setIncomingTrade(null);
    setShowAssets(false);
    setShowTrade(false);
    setSelectedTileId(null);
    setShowExitConfirm(false);
    setDiceRolling(false);
    const fresh = createInitialGameSnapshot(hubUser, gameRef.current.botSpeed);
    fresh.activeBoosters = activeBoosters;
    gameRef.current = fresh;
    setGame(fresh);
    setScreen('playing');
    setPaused(false);
    hubBridge.resetSessionForReplay();
    hubBridge.startHeartbeat();
  }, [activeBoosters, clearAllTimers, hubUser]);

  // Continue saved game
  const continueSavedGame = useCallback(() => {
    const saved = loadGameSnapshot();
    if (!saved) {
      startNewGame();
      return;
    }
    clearAllTimers();
    finishReportedRef.current = false;
    // Recover safely if saved mid-moving or bot thinking
    const safeSaved: GameSnapshot = {
      ...saved,
      turnPhase:
        saved.turnPhase === 'MOVING'
          ? 'ACTION'
          : saved.turnPhase,
    };
    gameRef.current = safeSaved;
    setGame(safeSaved);
    setScreen('playing');
    setPaused(false);
    hubBridge.startHeartbeat();

    if (safeSaved.turnPhase === 'BOT_THINKING') {
      schedule(() => runBotTurnRef.current(), 500);
    } else if (safeSaved.turnPhase === 'AUCTION') {
      schedule(() => stepAuctionRef.current(), 400);
    } else if (safeSaved.turnPhase === 'DEBT_RESOLUTION' && safeSaved.debt) {
      const debtor = safeSaved.players.find((p) => p.id === safeSaved.debt?.debtorId);
      if (debtor?.isBot) {
        schedule(() => handleBotDebtRef.current(debtor.id), 400);
      } else {
        setShowAssets(true);
      }
    }
  }, [clearAllTimers, schedule, startNewGame]);

  // Exit to menu
  const confirmExitMatch = useCallback(() => {
    clearAllTimers();
    setShowExitConfirm(false);
    if (gameRef.current.turnPhase !== 'GAME_OVER' && hubBridge.getIsInsideHub()) {
      const snap = gameRef.current;
      const human = snap.players.find((p) => p.id === 'human');
      hubBridge.finishGame({
        score: 0,
        result: 'abort',
        durationSec: Math.max(1, snap.elapsedSec),
        telemetry: {
          cheatFlag: false,
          turns: snap.turnNumber,
          finalNetWorth: human ? calculatePlayerNetWorth(human, snap.properties) : 0,
          monopoliesCount: human ? getMonopoliesCount(human.id, snap.properties) : 0,
          eliminatedBots: snap.players.filter((p) => p.isBot && p.bankrupt).length,
        },
      });
    }
    hubBridge.stopHeartbeat();
    setScreen('start');
  }, [clearAllTimers]);

  // Human action handlers
  const humanPlayer = game.players.find((p) => p.id === 'human')!;
  const activePlayer = game.players[game.activePlayerIndex];
  const isHumanTurn = activePlayer?.id === 'human';
  const canHumanManageAssets =
    isHumanTurn && (game.turnPhase === 'ROLL' || game.turnPhase === 'ACTION' || game.turnPhase === 'DEBT_RESOLUTION');

  const handleHumanBuy = useCallback(() => {
    const offer = gameRef.current.pendingPurchase;
    if (!offer) return;
    const tile = BOARD_TILES[offer.tileId];
    const human = gameRef.current.players.find((p) => p.id === 'human')!;
    if (human.money < offer.price) return;

    soundEngine.playBuy();
    commitGame((prev) => ({
      ...prev,
      pendingPurchase: null,
      players: prev.players.map((p) => (p.id === 'human' ? { ...p, money: p.money - offer.price } : p)),
      properties: {
        ...prev.properties,
        [offer.tileId]: { ownerId: 'human', houses: 0, mortgaged: false },
      },
      logs: [
        ...prev.logs.slice(-39),
        makeLog(prev.turnNumber, `Вы купили «${tile.name}» за ${formatMoney(offer.price)}.`, 'money'),
      ],
    }));
    setSelectedTileId(null);
  }, [commitGame]);

  const handleHumanBuild = useCallback(
    (tileId: number) => {
      const snap = gameRef.current;
      const human = snap.players.find((p) => p.id === 'human')!;
      const check = canBuildHouse(tileId, human, snap.properties);
      if (!check.ok) {
        if (check.reason) pushToast('Строительство', check.reason, 'warning');
        return;
      }
      const tile = BOARD_TILES[tileId];
      const cost = tile.houseCost ?? 0;
      soundEngine.playBuild();
      commitGame((prev) => {
        const nextHouses = (prev.properties[tileId]?.houses ?? 0) + 1;
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === 'human' ? { ...p, money: p.money - cost } : p)),
          properties: {
            ...prev.properties,
            [tileId]: { ...prev.properties[tileId], houses: nextHouses },
          },
          logs: [
            ...prev.logs.slice(-39),
            makeLog(
              prev.turnNumber,
              `Вы построили ${nextHouses === 5 ? 'отель' : 'филиал'} на «${tile.name}».`,
              'accent'
            ),
          ],
        };
      });
    },
    [commitGame, pushToast]
  );

  const handleHumanSellHouse = useCallback(
    (tileId: number) => {
      const snap = gameRef.current;
      const check = canSellHouse(tileId, 'human', snap.properties);
      if (!check.ok) {
        if (check.reason) pushToast('Продажа постройки', check.reason, 'warning');
        return;
      }
      const tile = BOARD_TILES[tileId];
      const refund = getHouseSellValue(tile);
      soundEngine.playCoins();
      commitGame((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === 'human' ? { ...p, money: p.money + refund } : p)),
        properties: {
          ...prev.properties,
          [tileId]: {
            ...prev.properties[tileId],
            houses: Math.max(0, prev.properties[tileId].houses - 1),
          },
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `Вы продали постройку на «${tile.name}» (+${formatMoney(refund)}).`, 'money'),
        ],
      }));
    },
    [commitGame, pushToast]
  );

  const handleHumanMortgage = useCallback(
    (tileId: number) => {
      const snap = gameRef.current;
      const check = canMortgage(tileId, 'human', snap.properties);
      if (!check.ok) {
        if (check.reason) pushToast('Залог', check.reason, 'warning');
        return;
      }
      const tile = BOARD_TILES[tileId];
      const val = getMortgageValue(tile);
      soundEngine.playCoins();
      commitGame((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === 'human' ? { ...p, money: p.money + val } : p)),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], mortgaged: true },
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `Вы заложили «${tile.name}» (+${formatMoney(val)}).`, 'info'),
        ],
      }));
    },
    [commitGame, pushToast]
  );

  const handleHumanUnmortgage = useCallback(
    (tileId: number) => {
      const snap = gameRef.current;
      const human = snap.players.find((p) => p.id === 'human')!;
      const check = canUnmortgage(tileId, human, snap.properties);
      if (!check.ok) {
        if (check.reason) pushToast('Выкуп из залога', check.reason, 'warning');
        return;
      }
      const tile = BOARD_TILES[tileId];
      const cost = getUnmortgageCost(tile);
      soundEngine.playPay();
      commitGame((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === 'human' ? { ...p, money: p.money - cost } : p)),
        properties: {
          ...prev.properties,
          [tileId]: { ...prev.properties[tileId], mortgaged: false },
        },
        logs: [
          ...prev.logs.slice(-39),
          makeLog(prev.turnNumber, `Вы выкупили «${tile.name}» за ${formatMoney(cost)}.`, 'info'),
        ],
      }));
    },
    [commitGame, pushToast]
  );

  const handleHumanPayDebt = useCallback(() => {
    const snap = gameRef.current;
    const debt = snap.debt;
    const human = snap.players.find((p) => p.id === 'human')!;
    if (!debt || debt.debtorId !== 'human' || human.money < debt.amount) return;

    soundEngine.playPay();
    commitGame((prev) => ({
      ...prev,
      debt: null,
      turnPhase: 'ACTION',
      players: prev.players.map((p) => {
        if (p.id === 'human') return { ...p, money: p.money - debt.amount };
        if (debt.creditorId && p.id === debt.creditorId) return { ...p, money: p.money + debt.amount };
        return p;
      }),
      logs: [
        ...prev.logs.slice(-39),
        makeLog(prev.turnNumber, `Вы погасили долг ${formatMoney(debt.amount)}.`, 'money'),
      ],
    }));
    setShowAssets(false);
  }, [commitGame]);

  const handlePayJailFee = useCallback(() => {
    const human = gameRef.current.players.find((p) => p.id === 'human')!;
    if (!human.inJail || human.money < JAIL_FEE) return;
    soundEngine.playPay();
    commitGame((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === 'human' ? { ...p, inJail: false, jailTurns: 0, money: p.money - JAIL_FEE } : p
      ),
      logs: [
        ...prev.logs.slice(-39),
        makeLog(prev.turnNumber, 'Вы заплатили $50 и вышли из тюрьмы.', 'info'),
      ],
    }));
  }, [commitGame]);

  const handleUseJailCard = useCallback(() => {
    const human = gameRef.current.players.find((p) => p.id === 'human')!;
    if (!human.inJail || human.jailFreeCards <= 0) return;
    soundEngine.playCard();
    commitGame((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === 'human'
          ? { ...p, inJail: false, jailTurns: 0, jailFreeCards: p.jailFreeCards - 1 }
          : p
      ),
      logs: [
        ...prev.logs.slice(-39),
        makeLog(prev.turnNumber, 'Вы использовали карту выхода из тюрьмы.', 'accent'),
      ],
    }));
  }, [commitGame]);

  const executeTrade = useCallback(
    (offer: TradeOffer) => {
      commitGame((prev) => {
        const nextProps = { ...prev.properties };
        for (const id of offer.offerProperties) {
          nextProps[id] = { ...nextProps[id], ownerId: offer.toId };
        }
        for (const id of offer.requestProperties) {
          nextProps[id] = { ...nextProps[id], ownerId: offer.fromId };
        }
        const nextPlayers = prev.players.map((p) => {
          if (p.id === offer.fromId) {
            return {
              ...p,
              money: p.money - offer.offerMoney + offer.requestMoney,
              jailFreeCards: p.jailFreeCards - offer.offerJailCards + offer.requestJailCards,
            };
          }
          if (p.id === offer.toId) {
            return {
              ...p,
              money: p.money + offer.offerMoney - offer.requestMoney,
              jailFreeCards: p.jailFreeCards + offer.offerJailCards - offer.requestJailCards,
            };
          }
          return p;
        });
        const from = prev.players.find((p) => p.id === offer.fromId);
        const to = prev.players.find((p) => p.id === offer.toId);
        return {
          ...prev,
          players: nextPlayers,
          properties: nextProps,
          logs: [
            ...prev.logs.slice(-39),
            makeLog(prev.turnNumber, `Сделка между ${from?.name} и ${to?.name} завершена!`, 'gold'),
          ],
        };
      });
      soundEngine.playBuy();
    },
    [commitGame]
  );

  const handleSubmitPlayerTrade = useCallback(
    (offer: TradeOffer) => {
      const snap = gameRef.current;
      const bot = snap.players.find((p) => p.id === offer.toId);
      if (!bot) return;
      const evaluation = evaluateTradeOffer(offer, bot, snap.properties);
      if (evaluation.accepted) {
        executeTrade(offer);
        pushToast('Сделка принята!', evaluation.reason, 'success');
        setShowTrade(false);
      } else {
        pushToast('Сделка отклонена', evaluation.reason, 'warning');
      }
    },
    [executeTrade, pushToast]
  );

  const handleToggleSpeed = useCallback(() => {
    commitGame((prev) => ({ ...prev, botSpeed: prev.botSpeed === 1 ? 2 : 1 }));
  }, [commitGame]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => !prev);
  }, []);

  const handleConfirmCardReveal = useCallback(() => {
    const fn = afterCardActionRef.current;
    afterCardActionRef.current = null;
    setCardReveal(null);
    fn?.();
  }, []);

  const handleAcceptIncomingTrade = useCallback(() => {
    const offer = incomingTradeRef.current;
    setIncomingTrade(null);
    if (offer) {
      executeTrade(offer);
      pushToast('Обмен завершён', 'Активы перешли новым владельцам', 'success');
    }
    schedule(() => advanceTurnRef.current(), 350);
  }, [executeTrade, pushToast, schedule]);

  const handleRejectIncomingTrade = useCallback(() => {
    setIncomingTrade(null);
    schedule(() => advanceTurnRef.current(), 250);
  }, [schedule]);

  // Determine active modal tile (either user clicked a tile or landed on unowned property offer)
  const pendingTileId = isHumanTurn && game.turnPhase === 'ACTION' && game.pendingPurchase
    ? game.pendingPurchase.tileId
    : null;
  const shownTileId = selectedTileId;
  const isPurchaseModal = pendingTileId !== null && shownTileId === pendingTileId;

  const isDoubles = game.lastDice[0] === game.lastDice[1] && game.hasRolledThisTurn;
  const canRollNow = isHumanTurn && game.turnPhase === 'ROLL' && !diceRolling && !paused;
  const canEndTurnNow = isHumanTurn && game.turnPhase === 'ACTION' && !game.pendingPurchase && !paused;

  if (screen === 'start') {
    return (
      <>
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
        <StartScreen
          user={hubUser}
          hasSavedGame={hasSavedGame}
          soundEnabled={soundEnabled}
          isInsideHub={hubBridge.getIsInsideHub()}
          onContinue={continueSavedGame}
          onNewGame={startNewGame}
          onToggleSound={handleToggleSound}
          onRequestBooster={(itemId, context) => hubBridge.requestPurchase(itemId, context)}
          activeBoosters={activeBoosters}
        />
      </>
    );
  }

  // Action buttons renderer (shared between mobile footer and desktop sidebar)
  const renderActionButtons = (mobile: boolean) => (
    <div className={mobile ? 'flex flex-col gap-1.5 w-full' : 'flex flex-col gap-2 w-full'}>
      {/* Jail escape row */}
      {canRollNow && humanPlayer.inJail && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handlePayJailFee}
            disabled={humanPlayer.money < JAIL_FEE}
            className="min-h-[40px] rounded-lg bg-[#F5B942] hover:bg-[#F7C766] disabled:opacity-35 text-[#0B0E14] font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Выйти за $50
          </button>
          <button
            type="button"
            onClick={handleUseJailCard}
            disabled={humanPlayer.jailFreeCards <= 0}
            className="min-h-[40px] rounded-lg bg-[#1E293B] hover:bg-[#2B3A52] disabled:opacity-35 border border-white/10 text-[#00D2FF] font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Карта ({humanPlayer.jailFreeCards})
          </button>
        </div>
      )}

      {/* Main Primary Action */}
      {canRollNow ? (
        <button
          type="button"
          onClick={() => performRoll('human')}
          className="w-full min-h-[46px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] active:scale-[0.99] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_0_20px_rgba(0,210,255,0.2)]"
        >
          <Dices className="w-4 h-4" />
          {humanPlayer.inJail ? 'Попытка дубля' : 'Бросить кубики'}
        </button>
      ) : pendingTileId !== null && game.pendingPurchase ? (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleHumanBuy}
            disabled={humanPlayer.money < game.pendingPurchase.price}
            className="min-h-[46px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] disabled:opacity-35 text-[#0B0E14] font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
          >
            Купить {formatMoney(game.pendingPurchase.price)}
          </button>
          <button
            type="button"
            onClick={() => startAuction(game.pendingPurchase!.tileId)}
            className="min-h-[46px] rounded-xl bg-[#1E293B] hover:bg-[#2A374C] border border-white/10 text-slate-100 font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
          >
            На аукцион
          </button>
        </div>
      ) : canEndTurnNow ? (
        <button
          type="button"
          onClick={() => advanceTurnRef.current()}
          className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <SkipForward className="w-4 h-4" />
          {game.extraTurnPending ? 'Бросить снова (дубль)' : 'Завершить ход'}
        </button>
      ) : game.turnPhase === 'DEBT_RESOLUTION' && game.debt?.debtorId === 'human' ? (
        <button
          type="button"
          onClick={() => setShowAssets(true)}
          className="w-full min-h-[46px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm cursor-pointer"
        >
          Погасить долг {formatMoney(game.debt.amount)}
        </button>
      ) : (
        <div className="w-full min-h-[44px] rounded-xl bg-[#141923] border border-white/[0.08] flex items-center justify-center text-xs text-slate-300 font-medium">
          {game.turnPhase === 'AUCTION'
            ? 'Идёт аукцион…'
            : game.turnPhase === 'MOVING'
              ? 'Ход фишки…'
              : `Ход: ${activePlayer?.name ?? '…'}`}
        </div>
      )}

      {/* Secondary Action Row */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setShowAssets(true)}
          className="min-h-[40px] rounded-lg bg-[#141923] hover:bg-[#1C2433] border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Building2 className="w-3.5 h-3.5 text-[#00D2FF]" />
          Активы
        </button>
        <button
          type="button"
          onClick={() => setShowTrade(true)}
          disabled={!isHumanTurn || game.turnPhase === 'AUCTION' || game.turnPhase === 'MOVING'}
          className="min-h-[40px] rounded-lg bg-[#141923] hover:bg-[#1C2433] disabled:opacity-40 border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#F5B942]" />
          Обмен
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-[100dvh] w-full bg-[#0B0E14] text-slate-100 overflow-hidden flex flex-col lg:flex-row">
      <ToastHost toasts={toasts} onDismiss={dismissToast} />

      {/* Mobile Top Bar */}
      <header className="lg:hidden flex items-center justify-between gap-2 px-2.5 h-11 shrink-0 border-b border-white/[0.06] bg-[#0F141D]">
        <button
          type="button"
          onClick={() => setShowExitConfirm(true)}
          className="w-8 h-8 rounded-lg bg-[#141923] border border-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
          aria-label="В меню"
        >
          <Home className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200 truncate">
          <span>Ход {game.turnNumber}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className={isHumanTurn ? 'text-[#00D2FF]' : 'text-[#F5B942]'}>
            {isHumanTurn ? 'Ваш ход' : activePlayer?.name}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              zoomed
                ? 'bg-[#00D2FF]/15 border-[#00D2FF]/50 text-[#00D2FF]'
                : 'bg-[#141923] border-white/10 text-slate-300'
            }`}
            aria-label="Масштаб поля"
          >
            {zoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleToggleSound}
            className="w-8 h-8 rounded-lg bg-[#141923] border border-white/10 text-slate-300 flex items-center justify-center cursor-pointer"
            aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Compact Player Strip */}
      <div className="lg:hidden px-2 py-1.5 shrink-0 bg-[#0B0E14]">
        <PlayerCards
          players={game.players}
          properties={game.properties}
          activePlayerId={activePlayer?.id ?? ''}
          compact
        />
      </div>

      {/* Main Board Zone */}
      <main className="flex-1 min-h-0 flex items-center justify-center p-1 sm:p-2 lg:p-3 overflow-hidden">
        <Board
          players={game.players}
          properties={game.properties}
          activePlayerId={activePlayer?.id ?? ''}
          selectedTileId={selectedTileId}
          onSelectTile={(id) => setSelectedTileId(id)}
          dice={game.lastDice}
          diceRolling={diceRolling}
          isDoubles={isDoubles}
          logs={game.logs}
          botSpeed={game.botSpeed}
          onToggleSpeed={handleToggleSpeed}
          zoomed={zoomed}
          canRollFromCenter={canRollNow}
          onRollFromCenter={() => performRoll('human')}
        />
      </main>

      {/* Mobile Bottom Action Dock */}
      <footer className="lg:hidden px-2.5 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] border-t border-white/[0.06] bg-[#0F141D] shrink-0">
        {renderActionButtons(true)}
      </footer>

      {/* Desktop Right Sidebar */}
      <aside className="hidden lg:flex flex-col w-[320px] xl:w-[348px] shrink-0 h-[100dvh] border-l border-white/[0.08] bg-[#0F141D] p-4 gap-3 overflow-y-auto slim-scroll">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
          <div>
            <div className="font-display text-lg font-extrabold text-white leading-tight">
              Бизнес-Империя
            </div>
            <div className="text-[11px] text-slate-400 font-mono-num">
              Ход {game.turnNumber} · {isHumanTurn ? 'Ваш ход' : `Ходит ${activePlayer?.name}`}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleSound}
              className="w-8 h-8 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Звук"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="w-8 h-8 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="В меню"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>

        <PlayerCards
          players={game.players}
          properties={game.properties}
          activePlayerId={activePlayer?.id ?? ''}
        />

        <div className="mt-auto pt-2 border-t border-white/[0.07]">
          {renderActionButtons(false)}
        </div>
      </aside>

      {/* Pause Overlay (triggered by HUB_PAUSE) */}
      {paused && (
        <div className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#141923] border border-white/15 p-6 text-center max-w-xs w-full flex flex-col items-center gap-3">
            <Pause className="w-8 h-8 text-[#00D2FF]" />
            <h3 className="font-display text-lg font-bold text-white">Игра на паузе</h3>
            <p className="text-xs text-slate-400">
              Партия автоматически продолжится после закрытия окна хаба.
            </p>
            <button
              type="button"
              onClick={() => {
                setPaused(false);
                if (gameRef.current.turnPhase === 'BOT_THINKING') runBotTurnRef.current();
                if (gameRef.current.turnPhase === 'AUCTION') stepAuctionRef.current();
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#00D2FF] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Продолжить
            </button>
          </div>
        </div>
      )}

      {/* Tile Inspection / Buy Modal */}
      {shownTileId !== null && !cardReveal && game.turnPhase !== 'AUCTION' && (
        <TileModal
          tileId={shownTileId}
          players={game.players}
          properties={game.properties}
          humanPlayer={humanPlayer}
          canManageNow={canHumanManageAssets}
          purchaseOfferMode={isPurchaseModal}
          onBuy={isPurchaseModal ? handleHumanBuy : undefined}
          onDeclineToAuction={
            isPurchaseModal && game.pendingPurchase
              ? () => startAuction(game.pendingPurchase!.tileId)
              : undefined
          }
          onBuild={handleHumanBuild}
          onSellHouse={handleHumanSellHouse}
          onMortgage={handleHumanMortgage}
          onUnmortgage={handleHumanUnmortgage}
          onClose={() => setSelectedTileId(null)}
        />
      )}

      {/* Auction Modal */}
      {game.turnPhase === 'AUCTION' && game.auction && (
        <AuctionModal
          auction={game.auction}
          players={game.players}
          humanId="human"
          onBid={(amount) => applyAuctionAction('human', amount)}
          onPass={() => applyAuctionAction('human', null)}
        />
      )}

      {/* Assets / Debt Resolution Modal */}
      {showAssets && (
        <AssetsModal
          player={humanPlayer}
          properties={game.properties}
          debt={game.debt?.debtorId === 'human' ? game.debt : null}
          onBuild={handleHumanBuild}
          onSellHouse={handleHumanSellHouse}
          onMortgage={handleHumanMortgage}
          onUnmortgage={handleHumanUnmortgage}
          onPayDebt={handleHumanPayDebt}
          onDeclareBankruptcy={() =>
            game.debt && executeBankruptcy('human', game.debt.creditorId, game.debt.reason)
          }
          onClose={() => setShowAssets(false)}
        />
      )}

      {/* Player Trade Modal */}
      {showTrade && (
        <TradeModal
          human={humanPlayer}
          bots={game.players.filter((p) => p.isBot)}
          properties={game.properties}
          onSubmitTrade={handleSubmitPlayerTrade}
          onClose={() => setShowTrade(false)}
        />
      )}

      {/* Incoming Bot Trade Modal */}
      {incomingTrade && (
        <IncomingTradeModal
          offer={incomingTrade}
          fromPlayer={game.players.find((p) => p.id === incomingTrade.fromId)!}
          onAccept={handleAcceptIncomingTrade}
          onReject={handleRejectIncomingTrade}
        />
      )}

      {/* Chance / Community Card Reveal */}
      {cardReveal && (
        <CardRevealModal
          reveal={cardReveal}
          playerName={game.players.find((p) => p.id === cardReveal.playerId)?.name ?? ''}
          onConfirm={handleConfirmCardReveal}
        />
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-[#141923] border border-white/15 p-5 flex flex-col gap-3 animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-white">Выйти в меню?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Текущий прогресс сохранён локально. Внутри хаба выход завершит текущую сессию без начисления очков.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={confirmExitMatch}
                className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm cursor-pointer"
              >
                Выйти
              </button>
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[42px] rounded-xl bg-[#1E293B] hover:bg-[#293548] border border-white/10 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Остаться
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {game.turnPhase === 'GAME_OVER' && (
        <GameOverModal
          players={game.players}
          properties={game.properties}
          winnerId={game.winnerId}
          turns={game.turnNumber}
          score={finishScore}
          durationSec={Math.max(1, game.elapsedSec)}
          onRestart={startNewGame}
        />
      )}
    </div>
  );
}
