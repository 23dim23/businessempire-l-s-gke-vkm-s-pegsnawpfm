import React from 'react';
import { Gavel } from 'lucide-react';
import { BOARD_TILES, GROUP_META, TOKEN_SKINS } from '../data/board';
import { AuctionState, PlayerState } from '../types/game';
import { formatMoney } from '../game/engine';

interface AuctionModalProps {
  auction: AuctionState;
  players: PlayerState[];
  humanId: string;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export const AuctionModal: React.FC<AuctionModalProps> = ({
  auction,
  players,
  humanId,
  onBid,
  onPass,
}) => {
  const tile = BOARD_TILES[auction.tileId];
  const groupMeta = tile.group ? GROUP_META[tile.group] : null;
  const activeBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const isHumanTurn = activeBidderId === humanId;
  const human = players.find((p) => p.id === humanId);
  const highestBidder = auction.highestBidderId
    ? players.find((p) => p.id === auction.highestBidderId)
    : null;
  const activeBidder = players.find((p) => p.id === activeBidderId);

  const minNext = auction.currentBid === 0 ? 10 : auction.currentBid + 10;
  const bid50 = auction.currentBid === 0 ? 50 : auction.currentBid + 50;
  const bid100 = auction.currentBid === 0 ? 100 : auction.currentBid + 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-[2px] p-3">
      <div className="w-full max-w-md rounded-2xl bg-[#141923] border border-[#F5B942]/35 shadow-2xl overflow-hidden animate-modal-in">
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ backgroundColor: groupMeta ? groupMeta.color : '#1E293B' }}
        >
          <div className="flex items-center gap-2 text-white">
            <Gavel className="w-5 h-5" />
            <div>
              <div className="text-[11px] opacity-90">Быстрый аукцион</div>
              <h3 className="font-display text-lg font-bold leading-tight">{tile.name}</h3>
            </div>
          </div>
          <span className="font-mono-num text-xs bg-black/30 px-2 py-1 rounded text-white">
            Номинал {formatMoney(tile.price ?? 0)}
          </span>
        </div>

        <div className="p-4 flex flex-col gap-3">
          {/* Current highest bid */}
          <div className="rounded-xl bg-[#0B0E14] border border-white/[0.08] p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Текущая ставка</div>
              <div className="font-mono-num text-2xl font-bold text-[#F5B942]">
                {auction.currentBid > 0 ? formatMoney(auction.currentBid) : 'Нет ставок'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Лидер</div>
              <div className="text-sm font-semibold text-slate-100">
                {highestBidder ? highestBidder.name : '—'}
              </div>
            </div>
          </div>

          {/* Participants */}
          <div className="grid grid-cols-4 gap-1.5">
            {players
              .filter((p) => !p.bankrupt)
              .map((p) => {
                const skin = TOKEN_SKINS[p.skinId];
                const passed = auction.passedIds.includes(p.id);
                const turnNow = activeBidderId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`rounded-lg p-1.5 text-center border text-[11px] ${
                      passed
                        ? 'opacity-40 bg-[#0B0E14] border-white/[0.05]'
                        : turnNow
                          ? 'bg-[#00D2FF]/15 border-[#00D2FF]/70'
                          : 'bg-[#0B0E14] border-white/[0.08]'
                    }`}
                  >
                    <div
                      className="w-5 h-5 mx-auto rounded-full flex items-center justify-center text-[9px] font-bold text-[#0B0E14] mb-1"
                      style={{ backgroundColor: skin.color }}
                    >
                      {skin.glyph}
                    </div>
                    <div className="truncate font-medium text-slate-200">{p.name}</div>
                    <div className="text-[10px] font-mono-num text-slate-400">
                      {passed ? 'Пас' : formatMoney(p.money)}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Bid history */}
          <div className="rounded-lg bg-[#0B0E14] border border-white/[0.06] px-3 py-2 h-20 overflow-y-auto slim-scroll flex flex-col gap-1">
            {auction.history.length === 0 ? (
              <div className="text-xs text-slate-500 my-auto text-center">
                Сделайте первую ставку, чтобы забрать актив
              </div>
            ) : (
              [...auction.history].reverse().map((h, i) => (
                <div key={i} className="text-xs flex justify-between text-slate-300">
                  <span className="font-medium">{h.playerName}</span>
                  <span className={h.amount ? 'font-mono-num text-[#F5B942]' : 'text-slate-500'}>
                    {h.action}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Controls */}
          {isHumanTurn && human ? (
            <div className="flex flex-col gap-2">
              <div className="text-xs text-[#00D2FF] text-center font-medium">
                Ваш ход на аукционе · Баланс {formatMoney(human.money)}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onBid(minNext)}
                  disabled={human.money < minNext}
                  className="min-h-[44px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] disabled:opacity-35 disabled:cursor-not-allowed text-[#0B0E14] font-mono-num font-bold text-sm cursor-pointer"
                >
                  +$10
                </button>
                <button
                  type="button"
                  onClick={() => onBid(bid50)}
                  disabled={human.money < bid50}
                  className="min-h-[44px] rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed text-white font-mono-num font-bold text-sm cursor-pointer"
                >
                  +$50
                </button>
                <button
                  type="button"
                  onClick={() => onBid(bid100)}
                  disabled={human.money < bid100}
                  className="min-h-[44px] rounded-xl bg-[#F5B942] hover:bg-[#F7C766] disabled:opacity-35 disabled:cursor-not-allowed text-[#0B0E14] font-mono-num font-bold text-sm cursor-pointer"
                >
                  +$100
                </button>
              </div>
              <button
                type="button"
                onClick={onPass}
                className="min-h-[42px] rounded-xl bg-[#1E293B] hover:bg-[#293548] border border-white/10 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Пас (выйти из торга)
              </button>
            </div>
          ) : (
            <div className="text-center text-xs text-slate-400 py-2">
              Думает: <span className="text-slate-100 font-semibold">{activeBidder?.name ?? '…'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
