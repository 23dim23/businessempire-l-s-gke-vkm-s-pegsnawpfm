import React from 'react';
import { Lock } from 'lucide-react';
import { TOKEN_SKINS } from '../data/board';
import { PlayerState, PropertyState } from '../types/game';
import { calculatePlayerNetWorth, formatMoney, getPlayerProperties } from '../game/engine';

interface PlayerCardsProps {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  activePlayerId: string;
  compact?: boolean;
}

export const PlayerCards: React.FC<PlayerCardsProps> = ({
  players,
  properties,
  activePlayerId,
  compact = false,
}) => {
  return (
    <div
      className={
        compact
          ? 'grid grid-cols-4 gap-1.5 w-full'
          : 'flex flex-col gap-2 w-full'
      }
    >
      {players.map((player) => {
        const skin = TOKEN_SKINS[player.skinId];
        const isActive = player.id === activePlayerId && !player.bankrupt;
        const propCount = getPlayerProperties(player.id, properties).length;
        const netWorth = calculatePlayerNetWorth(player, properties);

        return (
          <div
            key={player.id}
            className={`relative rounded-lg border transition-colors overflow-hidden ${
              compact ? 'px-1.5 py-1.5' : 'px-3 py-2.5'
            } ${
              player.bankrupt
                ? 'bg-[#0F131B] border-white/[0.05] opacity-45'
                : isActive
                  ? 'bg-[#182130] border-[#00D2FF]/65 shadow-[0_0_16px_rgba(0,210,255,0.14)]'
                  : 'bg-[#141923] border-white/[0.08]'
            }`}
          >
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <div
                className={`shrink-0 rounded-full flex items-center justify-center font-bold border ${
                  compact ? 'w-5 h-5 text-[9px]' : 'w-8 h-8 text-xs'
                }`}
                style={{
                  backgroundColor: skin.color,
                  borderColor: skin.borderColor,
                  color: '#0B0E14',
                }}
              >
                {skin.glyph}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`font-semibold truncate ${
                      compact ? 'text-[10px]' : 'text-sm'
                    } ${player.bankrupt ? 'line-through text-slate-500' : 'text-slate-100'}`}
                  >
                    {player.name}
                  </span>
                  {player.inJail && !player.bankrupt && (
                    <Lock className={`${compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} text-[#F5B942] shrink-0`} />
                  )}
                </div>
                {!compact && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span>{player.roleLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{propCount} акт.</span>
                    {player.jailFreeCards > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#00D2FF]">Ключ ×{player.jailFreeCards}</span>
                      </>
                    )}
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#00D2FF] font-medium">Ход</span>
                      </>
                    )}
                    {player.bankrupt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-rose-400">Банкрот</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`flex items-baseline justify-between gap-1 ${
                compact ? 'mt-1' : 'mt-2 pt-2 border-t border-white/[0.06]'
              }`}
            >
              <span
                className={`font-mono-num font-bold ${
                  compact ? 'text-[11px]' : 'text-base'
                } ${player.bankrupt ? 'text-slate-500' : 'text-[#F5B942]'}`}
              >
                {player.bankrupt ? 'Выбыл' : formatMoney(player.money)}
              </span>
              {compact ? (
                <span className="text-[9px] font-mono-num text-slate-400 shrink-0">
                  {propCount}шт
                </span>
              ) : (
                <span className="text-[11px] font-mono-num text-slate-400">
                  Капитал {formatMoney(netWorth)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
