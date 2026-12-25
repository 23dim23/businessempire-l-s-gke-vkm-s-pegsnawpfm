import React from 'react';
import { AlertTriangle, Building2, X } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUPS, GROUP_META } from '../data/board';
import { DebtState, PlayerState, PropertyGroup, PropertyState } from '../types/game';
import {
  canBuildHouse,
  canMortgage,
  canSellHouse,
  canUnmortgage,
  formatMoney,
  getHouseSellValue,
  getMortgageValue,
  getUnmortgageCost,
  hasFullGroup,
} from '../game/engine';
import { TileIcon } from './TileIcon';

interface AssetsModalProps {
  player: PlayerState;
  properties: Record<number, PropertyState>;
  debt: DebtState | null;
  onBuild: (tileId: number) => void;
  onSellHouse: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
  onPayDebt?: () => void;
  onDeclareBankruptcy?: () => void;
  onClose: () => void;
}

const DISPLAY_GROUPS: PropertyGroup[] = [...COLOR_GROUPS, 'railroad', 'utility'];

export const AssetsModal: React.FC<AssetsModalProps> = ({
  player,
  properties,
  debt,
  onBuild,
  onSellHouse,
  onMortgage,
  onUnmortgage,
  onPayDebt,
  onDeclareBankruptcy,
  onClose,
}) => {
  const ownedGroups = DISPLAY_GROUPS.filter((group) =>
    BOARD_TILES.some((t) => t.group === group && properties[t.id]?.ownerId === player.id)
  );

  const isDebtMode = Boolean(debt && debt.debtorId === player.id);
  const canCoverDebt = debt ? player.money >= debt.amount : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={isDebtMode ? undefined : onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl bg-[#141923] border border-white/12 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isDebtMode ? (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            ) : (
              <Building2 className="w-5 h-5 text-[#00D2FF] shrink-0" />
            )}
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-slate-100 leading-tight truncate">
                {isDebtMode ? 'Погашение долга' : 'Мои активы'}
              </h3>
              <div className="text-xs text-slate-400 font-mono-num">
                Баланс: <span className="text-[#F5B942] font-semibold">{formatMoney(player.money)}</span>
              </div>
            </div>
          </div>
          {!isDebtMode && (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-[#1E293B] hover:bg-[#283548] text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Debt Banner */}
        {isDebtMode && debt && (
          <div className="px-4 py-3 bg-rose-500/12 border-b border-rose-500/30 space-y-2 shrink-0">
            <div className="text-xs text-rose-200 leading-relaxed">
              {debt.reason}. Необходимо оплатить{' '}
              <span className="font-mono-num font-bold text-white">{formatMoney(debt.amount)}</span>.
              Продайте постройки или заложите активы ниже.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPayDebt}
                disabled={!canCoverDebt}
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-sm cursor-pointer"
              >
                Оплатить {formatMoney(debt.amount)}
              </button>
              <button
                type="button"
                onClick={onDeclareBankruptcy}
                className="min-h-[44px] px-3 rounded-xl bg-rose-600/80 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Банкротство
              </button>
            </div>
          </div>
        )}

        {/* Properties List — block flow (space-y-3) prevents iOS Safari flexbox shrink overlap bug */}
        <div
          className="p-3 sm:p-4 overflow-y-auto slim-scroll flex-1 min-h-0 space-y-3 pb-[max(16px,env(safe-area-inset-bottom))]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {ownedGroups.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              У вас пока нет приобретённых активов. Покупайте предприятия на поле или участвуйте в аукционах.
            </div>
          ) : (
            ownedGroups.map((group) => {
              const meta = GROUP_META[group];
              const isMono = hasFullGroup(group, player.id, properties);
              const tiles = BOARD_TILES.filter(
                (t) => t.group === group && properties[t.id]?.ownerId === player.id
              );

              return (
                <div
                  key={group}
                  className="shrink-0 rounded-xl bg-[#0B0E14] border border-white/[0.1] overflow-hidden"
                >
                  <div className="px-3 py-2 flex items-center justify-between border-b border-white/[0.07] bg-[#101621]">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span className="text-xs font-semibold text-slate-100">{meta.name}</span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        {tiles.length}/{meta.size}
                      </span>
                    </div>
                    {isMono && (
                      <span className="text-[11px] font-semibold text-emerald-400">Монополия ×2</span>
                    )}
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {tiles.map((tile) => {
                      const prop = properties[tile.id];
                      const bCheck = canBuildHouse(tile.id, player, properties);
                      const sCheck = canSellHouse(tile.id, player.id, properties);
                      const mCheck = canMortgage(tile.id, player.id, properties);
                      const uCheck = canUnmortgage(tile.id, player, properties);

                      return (
                        <div key={tile.id} className="p-3 space-y-2.5">
                          {/* Row 1: Icon + Enterprise name + status */}
                          <div className="flex items-start gap-2.5">
                            <div
                              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white"
                              style={{ backgroundColor: meta.bgSoft, color: meta.textColor }}
                            >
                              <TileIcon icon={tile.icon} className="w-4.5 h-4.5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-sm font-semibold leading-snug ${
                                    prop.mortgaged ? 'line-through text-slate-500' : 'text-slate-100'
                                  }`}
                                >
                                  {tile.name}
                                </span>
                                <span className="font-mono-num text-xs font-bold text-[#F5B942] shrink-0">
                                  {formatMoney(tile.price ?? 0)}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                {prop.mortgaged ? (
                                  <span className="text-rose-400 font-semibold">В залоге (рента не взимается)</span>
                                ) : tile.type === 'property' ? (
                                  <span>
                                    {prop.houses === 0
                                      ? 'Без построек'
                                      : prop.houses === 5
                                        ? 'Построен отель'
                                        : `Филиалов: ${prop.houses}/4`}
                                  </span>
                                ) : (
                                  <span>{tile.type === 'railroad' ? 'Транспортный узел' : 'Коммунальная сеть'}</span>
                                )}
                                {tile.type === 'property' && !isMono && !prop.mortgaged && (
                                  <span className="text-slate-500">· Для стройки соберите группу</span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Row 2: Full-width clear action buttons grid */}
                          <div className="grid grid-cols-2 gap-2">
                            {tile.type === 'property' && !isDebtMode && !prop.mortgaged && (
                              <button
                                type="button"
                                onClick={() => onBuild(tile.id)}
                                disabled={!bCheck.ok}
                                className="min-h-[42px] px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer leading-tight"
                              >
                                {prop.houses === 4 ? 'Отель' : '+ Филиал'}{' '}
                                <span className="font-mono-num block text-[10px] opacity-90">
                                  {bCheck.ok ? formatMoney(tile.houseCost ?? 0) : bCheck.reason ?? 'Недоступно'}
                                </span>
                              </button>
                            )}

                            {tile.type === 'property' && prop.houses > 0 && (
                              <button
                                type="button"
                                onClick={() => onSellHouse(tile.id)}
                                disabled={!sCheck.ok}
                                className="min-h-[42px] px-2.5 py-2 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer leading-tight"
                              >
                                Продать дом
                                <span className="font-mono-num block text-[10px] opacity-90">
                                  +{formatMoney(getHouseSellValue(tile))}
                                </span>
                              </button>
                            )}

                            {!prop.mortgaged ? (
                              <button
                                type="button"
                                onClick={() => onMortgage(tile.id)}
                                disabled={!mCheck.ok}
                                className={`min-h-[42px] px-2.5 py-2 rounded-lg bg-[#1E293B] hover:bg-[#2B3A52] disabled:opacity-35 disabled:cursor-not-allowed text-slate-100 border border-white/10 text-xs font-semibold cursor-pointer leading-tight ${
                                  tile.type !== 'property' || isDebtMode ? 'col-span-2' : ''
                                }`}
                              >
                                В залог
                                <span className="font-mono-num block text-[10px] text-[#F5B942]">
                                  {mCheck.ok ? `+${formatMoney(getMortgageValue(tile))}` : mCheck.reason ?? 'Недоступно'}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUnmortgage(tile.id)}
                                disabled={!uCheck.ok}
                                className="col-span-2 min-h-[42px] px-2.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer leading-tight"
                              >
                                Выкупить из залога
                                <span className="font-mono-num block text-[10px] opacity-90">
                                  {formatMoney(getUnmortgageCost(tile))}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
