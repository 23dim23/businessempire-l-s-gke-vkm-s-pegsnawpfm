import React from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { TOKEN_SKINS } from '../data/board';
import { PlayerState, PropertyState } from '../types/game';
import { calculatePlayerNetWorth, formatMoney, getMonopoliesCount } from '../game/engine';

interface GameOverModalProps {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  winnerId: string | null;
  turns: number;
  score: number;
  durationSec: number;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  players,
  properties,
  winnerId,
  turns,
  score,
  durationSec,
  onRestart,
}) => {
  const humanWon = winnerId === 'human';
  const sorted = [...players].sort((a, b) => {
    if (a.id === winnerId) return -1;
    if (b.id === winnerId) return 1;
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return calculatePlayerNetWorth(b, properties) - calculatePlayerNetWorth(a, properties);
  });

  const mins = Math.floor(durationSec / 60);
  const secs = durationSec % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#141923] border border-white/15 shadow-2xl p-5 flex flex-col gap-4 animate-modal-in">
        <div className="text-center flex flex-col items-center gap-1.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              humanWon ? 'bg-[#F5B942]/20 text-[#F5B942]' : 'bg-rose-500/20 text-rose-400'
            }`}
          >
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">
            {humanWon ? 'Победа!' : 'Партия окончена'}
          </h2>
          <p className="text-xs text-slate-400">
            {turns} ходов · {mins} мин {secs} сек · Счёт {score}
          </p>
        </div>

        <div className="rounded-xl bg-[#0B0E14] border border-white/[0.08] divide-y divide-white/[0.06]">
          {sorted.map((p, idx) => {
            const skin = TOKEN_SKINS[p.skinId];
            const nw = calculatePlayerNetWorth(p, properties);
            const monos = getMonopoliesCount(p.id, properties);
            return (
              <div key={p.id} className="px-3 py-2.5 flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num text-xs text-slate-500 w-4">{idx + 1}.</span>
                  <span
                    className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-[#0B0E14] shrink-0"
                    style={{ backgroundColor: skin.color }}
                  >
                    {skin.glyph}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">{p.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.bankrupt ? 'Банкрот' : `${monos} монопол.`}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num font-bold text-[#F5B942] shrink-0">
                  {p.bankrupt ? '$0' : formatMoney(nw)}
                </span>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="w-full min-h-[46px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Играть снова
        </button>
      </div>
    </div>
  );
};
