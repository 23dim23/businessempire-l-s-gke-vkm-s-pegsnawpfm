import React from 'react';
import {
  Briefcase,
  Coffee,
  Droplet,
  FastForward,
  Flag,
  Gem,
  HelpCircle,
  Lock,
  Percent,
  ShieldAlert,
  TrainFront,
  Zap,
} from 'lucide-react';
import { BOARD_TILES, GROUP_META, TOKEN_SKINS, getTileGridPosition } from '../data/board';
import { LogEntry, PlayerState, PropertyState, TileDef } from '../types/game';
import { Dice3D } from './Dice3D';

interface BoardProps {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  activePlayerId: string;
  selectedTileId: number | null;
  onSelectTile: (tileId: number) => void;
  dice: [number, number];
  diceRolling: boolean;
  isDoubles: boolean;
  logs: LogEntry[];
  botSpeed: 1 | 2;
  onToggleSpeed: () => void;
  zoomed: boolean;
  onRollFromCenter?: () => void;
  canRollFromCenter?: boolean;
}

function renderTileIcon(tile: TileDef, className: string) {
  switch (tile.icon) {
    case 'flag':
      return <Flag className={className} />;
    case 'train':
      return <TrainFront className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'droplet':
      return <Droplet className={className} />;
    case 'help':
      return <HelpCircle className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'percent':
      return <Percent className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    default:
      return null;
  }
}

export const Board: React.FC<BoardProps> = ({
  players,
  properties,
  activePlayerId,
  selectedTileId,
  onSelectTile,
  dice,
  diceRolling,
  isDoubles,
  logs,
  botSpeed,
  onToggleSpeed,
  zoomed,
  onRollFromCenter,
  canRollFromCenter,
}) => {
  const playersByTile = React.useMemo(() => {
    const map: Record<number, PlayerState[]> = {};
    for (const p of players) {
      if (p.bankrupt) continue;
      if (!map[p.position]) map[p.position] = [];
      map[p.position].push(p);
    }
    return map;
  }, [players]);

  const playerMap = React.useMemo(() => {
    const map: Record<string, PlayerState> = {};
    for (const p of players) map[p.id] = p;
    return map;
  }, [players]);

  const recentLogs = logs.slice(-4).reverse();

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${
        zoomed ? 'overflow-auto slim-scroll touch-pan-x touch-pan-y' : 'overflow-hidden'
      }`}
    >
      <div
        className={`grid aspect-square shrink-0 rounded-xl bg-[#0F141E] border border-white/10 shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-[2px] sm:p-1 gap-[1px] sm:gap-[2px] transition-transform duration-200 ${
          zoomed ? 'w-[580px] h-[580px] sm:w-[700px] sm:h-[700px]' : 'w-full h-full max-w-[min(100vw-8px,calc(100dvh-168px))] max-h-[min(100vw-8px,calc(100dvh-168px))] lg:max-w-[calc(100dvh-28px)] lg:max-h-[calc(100dvh-28px)]'
        }`}
        style={{
          gridTemplateColumns: '1.38fr repeat(9, 1fr) 1.38fr',
          gridTemplateRows: '1.38fr repeat(9, 1fr) 1.38fr',
        }}
      >
        {/* Center Arena */}
        <div
          className="relative flex flex-col items-center justify-between rounded-lg bg-[#0B0E14] border border-white/[0.06] overflow-hidden p-2 sm:p-4"
          style={{ gridColumn: '2 / 11', gridRow: '2 / 11' }}
        >
          {/* Subtle architectural blueprint lines */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #00D2FF 1px, transparent 1px), linear-gradient(to bottom, #00D2FF 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Top Bar inside center */}
          <div className="relative z-10 w-full flex items-center justify-between gap-2">
            <div className="flex flex-col leading-none">
              <span className="font-display text-[11px] sm:text-base font-extrabold tracking-tight text-slate-100">
                Бизнес-Империя
              </span>
              <span className="hidden sm:block text-[10px] text-slate-400 mt-0.5">
                Классика · 40 клеток
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleSpeed}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] sm:text-xs font-mono-num font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                botSpeed === 2
                  ? 'bg-[#00D2FF]/15 border-[#00D2FF]/50 text-[#00D2FF]'
                  : 'bg-[#141923] border-white/10 text-slate-300 hover:border-white/25'
              }`}
              title="Скорость ходов ботов"
            >
              <FastForward className="w-3 h-3" />
              <span>{botSpeed}×</span>
            </button>
          </div>

          {/* Center Dice Zone */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-2 sm:gap-3 my-auto">
            <button
              type="button"
              onClick={canRollFromCenter ? onRollFromCenter : undefined}
              disabled={!canRollFromCenter}
              className={`group flex flex-col items-center gap-1.5 sm:gap-2 p-2 sm:p-3 rounded-2xl transition-transform ${
                canRollFromCenter
                  ? 'cursor-pointer hover:scale-105 active:scale-95 bg-[#141923]/75 border border-[#00D2FF]/35 shadow-[0_0_24px_rgba(0,210,255,0.14)]'
                  : 'bg-[#141923]/40 border border-white/[0.06]'
              }`}
              title={canRollFromCenter ? 'Нажмите, чтобы бросить кубики' : undefined}
            >
              <Dice3D
                values={dice}
                rolling={diceRolling}
                isDoubles={isDoubles}
                size="sm"
              />
              <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono-num text-slate-300">
                <span>{dice[0] + dice[1]}</span>
                {isDoubles && !diceRolling && (
                  <span className="text-[#F5B942] font-semibold">· Дубль</span>
                )}
                {canRollFromCenter && (
                  <span className="hidden sm:inline text-[#00D2FF]">· Бросить</span>
                )}
              </div>
            </button>
          </div>

          {/* Bottom Event Log inside center */}
          <div className="relative z-10 w-full rounded-lg bg-[#141923]/85 border border-white/[0.07] px-2 py-1.5 sm:px-3 sm:py-2 max-h-[34%] overflow-hidden">
            <div className="flex flex-col gap-0.5 sm:gap-1">
              {recentLogs.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`truncate text-[9px] sm:text-[11px] leading-snug ${
                    idx === 0 ? 'opacity-100 font-medium' : 'opacity-60'
                  } ${
                    entry.tone === 'gold'
                      ? 'text-[#F5B942]'
                      : entry.tone === 'danger'
                        ? 'text-rose-400'
                        : entry.tone === 'accent'
                          ? 'text-[#00D2FF]'
                          : entry.tone === 'money'
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                  }`}
                >
                  <span className="font-mono-num text-slate-500 mr-1">#{entry.turn}</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 40 Perimeter Tiles */}
        {BOARD_TILES.map((tile) => {
          const { row, col, side } = getTileGridPosition(tile.id);
          const prop = properties[tile.id];
          const owner = prop?.ownerId ? playerMap[prop.ownerId] : null;
          const ownerSkin = owner ? TOKEN_SKINS[owner.skinId] : null;
          const occupants = playersByTile[tile.id] ?? [];
          const isSelected = selectedTileId === tile.id;
          const isCorner = side === 'corner';
          const groupMeta = tile.group ? GROUP_META[tile.group] : null;
          const isColorProperty = tile.type === 'property' && groupMeta;

          // Band placement faces inward toward the center
          const bandPositionClass =
            side === 'bottom'
              ? 'top-0 left-0 right-0 h-[22%]'
              : side === 'top'
                ? 'bottom-0 left-0 right-0 h-[22%]'
                : side === 'left'
                  ? 'top-0 bottom-0 right-0 w-[22%]'
                  : 'top-0 bottom-0 left-0 w-[22%]';

          const contentPaddingClass =
            side === 'bottom'
              ? 'pt-[24%] pb-0.5 px-[1px]'
              : side === 'top'
                ? 'pb-[24%] pt-0.5 px-[1px]'
                : side === 'left'
                  ? 'pr-[24%] pl-0.5 py-[1px]'
                  : side === 'right'
                    ? 'pl-[24%] pr-0.5 py-[1px]'
                    : 'p-0.5';

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile.id)}
              style={{
                gridRow: row,
                gridColumn: col,
              }}
              className={`relative flex flex-col items-center justify-center rounded-[4px] sm:rounded-[6px] overflow-hidden text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00D2FF] ${
                isCorner ? 'bg-[#171E2B]' : 'bg-[#141923]'
              } ${
                isSelected
                  ? 'ring-2 ring-[#00D2FF] z-20 bg-[#1B2434]'
                  : ownerSkin
                    ? 'border border-white/15 hover:bg-[#1B2332]'
                    : 'border border-white/[0.06] hover:bg-[#1A2130]'
              } ${prop?.mortgaged ? 'opacity-55' : ''}`}
              title={`${tile.name}${tile.price ? ` — $${tile.price}` : ''}`}
            >
              {/* Color band for property groups */}
              {isColorProperty && (
                <div
                  className={`absolute ${bandPositionClass} flex items-center justify-center gap-[1px]`}
                  style={{ backgroundColor: groupMeta.color }}
                >
                  {prop && prop.houses > 0 && prop.houses < 5 && (
                    <div
                      className={`flex items-center justify-center gap-[1px] ${
                        side === 'left' || side === 'right' ? 'flex-col' : 'flex-row'
                      }`}
                    >
                      {Array.from({ length: prop.houses }).map((_, idx) => (
                        <span
                          key={idx}
                          className="w-[4px] h-[4px] sm:w-[6px] sm:h-[6px] rounded-[1px] bg-emerald-300 border border-[#0B0E14]/80"
                        />
                      ))}
                    </div>
                  )}
                  {prop && prop.houses === 5 && (
                    <span className="px-[2px] h-[5px] sm:h-[7px] min-w-[8px] sm:min-w-[12px] rounded-[2px] bg-[#F5B942] border border-[#0B0E14] shadow-sm" />
                  )}
                </div>
              )}

              {/* Owner edge indicator */}
              {ownerSkin && (
                <span
                  className="absolute bottom-[2px] right-[2px] w-[5px] h-[5px] sm:w-[7px] sm:h-[7px] rounded-full border border-[#0B0E14] z-10"
                  style={{ backgroundColor: ownerSkin.color }}
                />
              )}

              {/* Tile inner content */}
              <div
                className={`relative z-0 w-full h-full flex flex-col items-center justify-center leading-none ${contentPaddingClass}`}
              >
                {isCorner ? (
                  <>
                    <div
                      className={`${
                        tile.type === 'go'
                          ? 'text-[#00D2FF]'
                          : tile.type === 'go_to_jail'
                            ? 'text-rose-400'
                            : tile.type === 'jail'
                              ? 'text-[#F5B942]'
                              : 'text-emerald-400'
                      }`}
                    >
                      {renderTileIcon(tile, 'w-3 h-3 sm:w-4 sm:h-4')}
                    </div>
                    <span className="text-[6px] sm:text-[8px] font-bold tracking-tight text-slate-200 mt-[2px] leading-none">
                      {tile.shortName}
                    </span>
                    {tile.type === 'go' && (
                      <span className="text-[5.5px] sm:text-[7.5px] font-mono-num text-[#F5B942] mt-[1px]">
                        +$200
                      </span>
                    )}
                  </>
                ) : tile.type === 'property' ? (
                  <>
                    <span className="text-[5px] sm:text-[7.5px] font-medium text-slate-200 leading-tight truncate max-w-full px-[1px]">
                      {tile.shortName}
                    </span>
                    <span className="text-[5.5px] sm:text-[8px] font-mono-num font-semibold text-[#F5B942] mt-[1px]">
                      {prop?.mortgaged ? 'ЗАЛОГ' : `$${tile.price}`}
                    </span>
                  </>
                ) : (
                  <>
                    <div
                      className={`${
                        tile.type === 'chance'
                          ? 'text-[#00D2FF]'
                          : tile.type === 'community'
                            ? 'text-[#F5B942]'
                            : tile.type === 'tax'
                              ? 'text-rose-400'
                              : tile.type === 'utility'
                                ? 'text-cyan-300'
                                : 'text-slate-300'
                      }`}
                    >
                      {renderTileIcon(tile, 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5')}
                    </div>
                    {(tile.price || tile.taxAmount) && (
                      <span
                        className={`text-[5px] sm:text-[7.5px] font-mono-num font-semibold mt-[1px] ${
                          tile.type === 'tax' ? 'text-rose-300' : 'text-[#F5B942]'
                        }`}
                      >
                        {prop?.mortgaged
                          ? 'ЗАЛОГ'
                          : tile.taxAmount
                            ? `-$${tile.taxAmount}`
                            : `$${tile.price}`}
                      </span>
                    )}
                  </>
                )}
              </div>

              {/* Player tokens on tile */}
              {occupants.length > 0 && (
                <div className="absolute inset-0 z-20 flex flex-wrap items-center justify-center gap-[1px] sm:gap-[2px] p-[1px] pointer-events-none">
                  {occupants.map((p) => {
                    const skin = TOKEN_SKINS[p.skinId];
                    const isActive = p.id === activePlayerId;
                    return (
                      <span
                        key={p.id}
                        className={`flex items-center justify-center rounded-full border font-bold leading-none animate-token-pop ${
                          isActive
                            ? 'w-[12px] h-[12px] sm:w-[17px] sm:h-[17px] text-[7px] sm:text-[9px] ring-1 ring-white/90'
                            : 'w-[10px] h-[10px] sm:w-[14px] sm:h-[14px] text-[6px] sm:text-[8px]'
                        }`}
                        style={{
                          backgroundColor: skin.color,
                          borderColor: skin.borderColor,
                          color: '#0B0E14',
                          boxShadow: isActive ? `0 0 10px ${skin.glowColor}` : '0 1px 3px rgba(0,0,0,0.75)',
                        }}
                      >
                        {skin.glyph}
                      </span>
                    );
                  })}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
