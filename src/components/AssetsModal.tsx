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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={isDebtMode ? undefined : onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl bg-[#141923] border border-white/12 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isDebtMode ? (
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            ) : (
              <Building2 className="w-5 h-5 text-[#00D2FF]" />
            )}
            <div>
              <h3 className="font-display text-base font-bold text-slate-100 leading-tight">
                {isDebtMode ? 'Погашение долга' : 'Активы и строительство'}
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
              className="w-8 h-8 rounded-lg bg-[#1E293B] hover:bg-[#283548] text-slate-200 flex items-center justify-center cursor-pointer"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Debt Banner */}
        {isDebtMode && debt && (
          <div className="px-4 py-3 bg-rose-500/12 border-b border-rose-500/30 flex flex-col gap-2">
            <div className="text-xs text-rose-200">
              {debt.reason}. Необходимо оплатить{' '}
              <span className="font-mono-num font-bold text-white">{formatMoney(debt.amount)}</span>.
              Продайте постройки или заложите клетки, чтобы собрать нужную сумму.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPayDebt}
                disabled={!canCoverDebt}
                className="flex-1 min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-sm cursor-pointer"
              >
                Оплатить {formatMoney(debt.amount)}
              </button>
              <button
                type="button"
                onClick={onDeclareBankruptcy}
                className="min-h-[42px] px-3 rounded-xl bg-rose-600/80 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Банкротство
              </button>
            </div>
          </div>
        )}

        {/* Properties List */}
        <div className="p-3 sm:p-4 overflow-y-auto slim-scroll flex-1 flex flex-col gap-3">
          {ownedGroups.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              У вас пока нет приобретённых активов. Покупайте клетки на поле или участвуйте в аукционах.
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
                  className="rounded-xl bg-[#0B0E14] border border-white/[0.08] overflow-hidden"
                >
                  <div className="px-3 py-2 flex items-center justify-between border-b border-white/[0.06]">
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
                      <span className="text-[11px] font-semibold text-emerald-400">Монополия</span>
                    )}
                  </div>

                  <div className="divide-y divide-white/[0.05]">
                    {tiles.map((tile) => {
                      const prop = properties[tile.id];
                      const bCheck = canBuildHouse(tile.id, player, properties);
                      const sCheck = canSellHouse(tile.id, player.id, properties);
                      const mCheck = canMortgage(tile.id, player.id, properties);
                      const uCheck = canUnmortgage(tile.id, player, properties);

                      return (
                        <div
                          key={tile.id}
                          className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-sm font-medium truncate ${
                                  prop.mortgaged ? 'line-through text-slate-500' : 'text-slate-100'
                                }`}
                              >
                                {tile.name}
                              </span>
                              {prop.mortgaged && (
                                <span className="text-[10px] text-rose-400 font-semibold">залог</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                              <span className="font-mono-num">Цена {formatMoney(tile.price ?? 0)}</span>
                              {tile.type === 'property' && prop.houses > 0 && (
                                <span className="text-emerald-400 font-medium">
                                  {prop.houses === 5
                                    ? 'Отель'
                                    : `${prop.houses} ${prop.houses === 1 ? 'филиал' : 'филиала'}`}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {tile.type === 'property' && !isDebtMode && (
                              <button
                                type="button"
                                onClick={() => onBuild(tile.id)}
                                disabled={!bCheck.ok}
                                title={bCheck.reason ?? 'Построить филиал'}
                                className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                +{prop.houses === 4 ? 'Отель' : 'Дом'} {formatMoney(tile.houseCost ?? 0)}
                              </button>
                            )}
                            {tile.type === 'property' && prop.houses > 0 && (
                              <button
                                type="button"
                                onClick={() => onSellHouse(tile.id)}
                                disabled={!sCheck.ok}
                                title={sCheck.reason ?? 'Продать постройку'}
                                className="min-h-[34px] px-2 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-30 disabled:cursor-not-allowed text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                −Дом +{formatMoney(getHouseSellValue(tile))}
                              </button>
                            )}
                            {!prop.mortgaged ? (
                              <button
                                type="button"
                                onClick={() => onMortgage(tile.id)}
                                disabled={!mCheck.ok}
                                title={mCheck.reason ?? 'Заложить клетку'}
                                className="min-h-[34px] px-2 rounded-lg bg-[#1E293B] hover:bg-[#2B3A52] disabled:opacity-30 disabled:cursor-not-allowed text-slate-200 border border-white/10 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Залог +{formatMoney(getMortgageValue(tile))}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUnmortgage(tile.id)}
                                disabled={!uCheck.ok}
                                title={uCheck.reason ?? 'Выкупить из залога'}
                                className="min-h-[34px] px-2 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-30 disabled:cursor-not-allowed text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Выкуп {formatMoney(getUnmortgageCost(tile))}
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
