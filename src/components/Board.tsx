import React, { useEffect, useRef } from 'react';
import { FastForward } from 'lucide-react';
import { BOARD_TILES, GROUP_META, TOKEN_SKINS, getTileGridPosition } from '../data/board';
import { LogEntry, PlayerState, PropertyState } from '../types/game';
import { Dice3D } from './Dice3D';
import { TileIcon } from './TileIcon';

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

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(0,210,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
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
  const logEndRef = useRef<HTMLDivElement | null>(null);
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

  const visibleLogs = logs.slice(-16);

  // Smoothly reveal the latest event without jumping the whole page
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs.length]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${
        zoomed ? 'overflow-auto slim-scroll touch-pan-x touch-pan-y' : 'overflow-hidden'
      }`}
    >
      <div
        className={`grid aspect-square shrink-0 rounded-xl bg-[#0F141E] border border-white/10 shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-[2px] sm:p-1 gap-[1px] sm:gap-[2px] transition-transform duration-200 ${
          zoomed
            ? 'w-[640px] h-[640px] sm:w-[760px] sm:h-[760px]'
            : 'w-full h-full max-w-[min(100vw-8px,calc(100dvh-168px))] max-h-[min(100vw-8px,calc(100dvh-168px))] lg:max-w-[calc(100dvh-28px)] lg:max-h-[calc(100dvh-28px)]'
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
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #00D2FF 1px, transparent 1px), linear-gradient(to bottom, #00D2FF 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Tilted engraved NEXUS PLAY watermark */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
            aria-hidden="true"
          >
            <span className="font-display font-black tracking-[0.22em] text-[26px] sm:text-[52px] lg:text-[62px] -rotate-12 engraved-logo whitespace-nowrap leading-none">
              NEXUS PLAY
            </span>
          </div>

          {/* Top Bar inside center */}
          <div className="relative z-10 w-full flex items-center justify-between gap-2">
            <div className="flex flex-col leading-none">
              <span className="font-display text-[11px] sm:text-base font-extrabold tracking-tight text-slate-100">
                Бизнес-Империя
              </span>
              <span className="hidden sm:block text-[10px] text-slate-400 mt-0.5">
                40 предприятий · NEXUS PLAY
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
              title="Скорость ходов"
            >
              <FastForward className="w-3 h-3" />
              <span>{botSpeed}×</span>
            </button>
          </div>

          {/* Center Dice Zone */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-1 sm:gap-2 my-1 sm:my-auto py-1">
            <button
              type="button"
              onClick={canRollFromCenter ? onRollFromCenter : undefined}
              disabled={!canRollFromCenter}
              className={`group flex flex-col items-center gap-1 sm:gap-1.5 px-3 py-2 sm:px-5 sm:py-3 rounded-2xl transition-transform ${
                canRollFromCenter
                  ? 'cursor-pointer hover:scale-105 active:scale-95 bg-[#141923]/65 border border-[#00D2FF]/40 shadow-[0_0_26px_rgba(0,210,255,0.16)]'
                  : 'bg-[#141923]/30 border border-white/[0.06]'
              }`}
              title={canRollFromCenter ? 'Нажмите, чтобы бросить кубики' : undefined}
            >
              <Dice3D
                values={dice}
                rolling={diceRolling}
                isDoubles={isDoubles}
                size="sm"
              />
              <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-mono-num text-slate-200">
                <span className="font-bold">{diceRolling ? '…' : dice[0] + dice[1]}</span>
                {isDoubles && !diceRolling && (
                  <span className="text-[#F5B942] font-semibold">· Дубль</span>
                )}
                {canRollFromCenter && (
                  <span className="hidden sm:inline text-[#00D2FF] font-semibold">· Бросить</span>
                )}
              </div>
            </button>
          </div>

          {/* Larger, calmer scrollable Event Log inside center */}
          <div className="relative z-10 w-full rounded-xl bg-[#111620]/90 border border-white/[0.1] px-2.5 py-2 sm:px-3.5 sm:py-2.5 h-[42%] sm:h-[38%] flex flex-col shadow-inner">
            <div className="text-[9px] sm:text-[10px] font-semibold text-slate-400 pb-1 mb-1 border-b border-white/[0.06] flex items-center justify-between shrink-0">
              <span>Журнал событий</span>
              <span className="font-mono-num text-slate-500">{logs.length}</span>
            </div>
            <div className="flex-1 overflow-y-auto slim-scroll flex flex-col gap-1 sm:gap-1.5 pr-1">
              {visibleLogs.map((entry, idx) => {
                const isLatest = idx === visibleLogs.length - 1;
                return (
                  <div
                    key={entry.id}
                    className={`rounded-md px-1.5 py-0.5 text-[9.5px] sm:text-[11.5px] leading-snug break-words transition-colors ${
                      isLatest ? 'bg-white/[0.05] font-semibold opacity-100' : 'opacity-75'
                    } ${
                      entry.tone === 'gold'
                        ? 'text-[#F5B942]'
                        : entry.tone === 'danger'
                          ? 'text-rose-400'
                          : entry.tone === 'accent'
                            ? 'text-[#00D2FF]'
                            : entry.tone === 'money'
                              ? 'text-emerald-400'
                              : 'text-slate-200'
                    }`}
                  >
                    <span className="font-mono-num text-slate-500 mr-1.5">#{entry.turn}</span>
                    {entry.text}
                  </div>
                );
              })}
              <div ref={logEndRef} />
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

          // Strong owner color fill & crisp outline so ownership is obvious at a glance
          const tileStyle: React.CSSProperties = {
            gridRow: row,
            gridColumn: col,
          };
          if (ownerSkin && !prop?.mortgaged) {
            tileStyle.backgroundColor = hexToRgba(ownerSkin.color, 0.24);
            tileStyle.boxShadow = isSelected
              ? undefined
              : `inset 0 0 0 1.5px ${hexToRgba(ownerSkin.color, 0.78)}`;
          } else if (ownerSkin && prop?.mortgaged) {
            tileStyle.backgroundColor = hexToRgba(ownerSkin.color, 0.1);
            tileStyle.boxShadow = `inset 0 0 0 1px ${hexToRgba(ownerSkin.color, 0.45)}`;
          }

          // Band placement faces inward toward the center
          const bandPositionClass =
            side === 'bottom'
              ? 'top-0 left-0 right-0 h-[19%]'
              : side === 'top'
                ? 'bottom-0 left-0 right-0 h-[19%]'
                : side === 'left'
                  ? 'top-0 bottom-0 right-0 w-[19%]'
                  : 'top-0 bottom-0 left-0 w-[19%]';

          const contentPaddingClass =
            side === 'bottom'
              ? 'pt-[21%] pb-[2px] px-[1px]'
              : side === 'top'
                ? 'pb-[21%] pt-[2px] px-[1px]'
                : side === 'left'
                  ? 'pr-[21%] pl-[2px] py-[1px]'
                  : side === 'right'
                    ? 'pl-[21%] pr-[2px] py-[1px]'
                    : 'p-0.5';

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile.id)}
              style={tileStyle}
              className={`relative flex flex-col items-center justify-center rounded-[4px] sm:rounded-[6px] overflow-hidden text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#00D2FF] ${
                isCorner ? 'bg-[#171E2B]' : 'bg-[#141923]'
              } ${
                isSelected
                  ? 'ring-2 ring-[#00D2FF] z-20 brightness-125'
                  : 'border border-white/[0.06] hover:brightness-115'
              } ${prop?.mortgaged ? 'opacity-65' : ''}`}
              title={`${tile.name}${tile.price ? ` — $${tile.price}` : ''}${owner ? ` (${owner.name})` : ''}`}
            >
              {/* Color band for property groups */}
              {isColorProperty && (
                <div
                  className={`absolute ${bandPositionClass} flex items-center justify-center gap-[1px] z-[1]`}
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

              {/* Tile inner content with bold characteristic icon */}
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
                      <TileIcon icon={tile.icon} className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                    </div>
                    <span className="text-[6px] sm:text-[8.5px] font-bold tracking-tight text-slate-100 mt-[2px] leading-none">
                      {tile.shortName}
                    </span>
                    {tile.type === 'go' && (
                      <span className="text-[5.5px] sm:text-[8px] font-mono-num text-[#F5B942] mt-[1px]">
                        +$200
                      </span>
                    )}
                  </>
                ) : tile.type === 'property' ? (
                  <>
                    <div
                      className="shrink-0"
                      style={{
                        color: ownerSkin
                          ? '#FFFFFF'
                          : groupMeta?.textColor ?? '#E2E8F0',
                      }}
                    >
                      <TileIcon icon={tile.icon} className="w-3 h-3 sm:w-4 sm:h-4 drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                    </div>
                    <span className="hidden sm:block text-[6.5px] font-medium text-slate-100 leading-tight truncate max-w-full px-[1px] mt-[1px]">
                      {tile.shortName}
                    </span>
                    <span
                      className={`text-[5.5px] sm:text-[8px] font-mono-num font-bold mt-[1px] ${
                        prop?.mortgaged ? 'text-rose-300' : 'text-[#F5B942]'
                      }`}
                    >
                      {prop?.mortgaged ? 'ЗАЛОГ' : `$${tile.price}`}
                    </span>
                  </>
                ) : (
                  <>
                    <div
                      className={`${
                        ownerSkin
                          ? 'text-white'
                          : tile.type === 'chance'
                            ? 'text-[#00D2FF]'
                            : tile.type === 'community'
                              ? 'text-[#F5B942]'
                              : tile.type === 'tax'
                                ? 'text-rose-400'
                                : tile.type === 'utility'
                                  ? 'text-cyan-300'
                                  : 'text-slate-200'
                      }`}
                    >
                      <TileIcon icon={tile.icon} className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <span className="hidden sm:block text-[6.5px] font-medium text-slate-200 truncate max-w-full mt-[1px]">
                      {tile.shortName}
                    </span>
                    {(tile.price || tile.taxAmount) && (
                      <span
                        className={`text-[5.5px] sm:text-[8px] font-mono-num font-bold mt-[1px] ${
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
                            ? 'w-[13px] h-[13px] sm:w-[19px] sm:h-[19px] text-[7px] sm:text-[10px] ring-1 ring-white/95'
                            : 'w-[10px] h-[10px] sm:w-[15px] sm:h-[15px] text-[6px] sm:text-[8px]'
                        }`}
                        style={{
                          backgroundColor: skin.color,
                          borderColor: skin.borderColor,
                          color: '#0B0E14',
                          boxShadow: isActive ? `0 0 10px ${skin.glowColor}` : '0 1px 3px rgba(0,0,0,0.8)',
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
