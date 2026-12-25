import React from 'react';
import { X, Building2, TrainFront, Zap, Droplet } from 'lucide-react';
import { BOARD_TILES, GROUP_META, TOKEN_SKINS } from '../data/board';
import { PlayerState, PropertyState } from '../types/game';
import {
  calculateOwnPropertyBonus,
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

interface TileModalProps {
  tileId: number;
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  humanPlayer: PlayerState;
  canManageNow: boolean;
  purchaseOfferMode?: boolean;
  onBuy?: () => void;
  onDeclineToAuction?: () => void;
  onBuild?: (tileId: number) => void;
  onSellHouse?: (tileId: number) => void;
  onMortgage?: (tileId: number) => void;
  onUnmortgage?: (tileId: number) => void;
  onClose: () => void;
}

export const TileModal: React.FC<TileModalProps> = ({
  tileId,
  players,
  properties,
  humanPlayer,
  canManageNow,
  purchaseOfferMode,
  onBuy,
  onDeclineToAuction,
  onBuild,
  onSellHouse,
  onMortgage,
  onUnmortgage,
  onClose,
}) => {
  const tile = BOARD_TILES[tileId];
  if (!tile) return null;

  const prop = properties[tileId];
  const owner = prop?.ownerId ? players.find((p) => p.id === prop.ownerId) : null;
  const ownerSkin = owner ? TOKEN_SKINS[owner.skinId] : null;
  const groupMeta = tile.group ? GROUP_META[tile.group] : null;
  const isOwnedByHuman = prop?.ownerId === humanPlayer.id;
  const canAffordBuy = (tile.price ?? 0) <= humanPlayer.money;

  const buildCheck = isOwnedByHuman ? canBuildHouse(tileId, humanPlayer, properties) : { ok: false };
  const sellCheck = isOwnedByHuman ? canSellHouse(tileId, humanPlayer.id, properties) : { ok: false };
  const mortgageCheck = isOwnedByHuman ? canMortgage(tileId, humanPlayer.id, properties) : { ok: false };
  const unmortgageCheck = isOwnedByHuman ? canUnmortgage(tileId, humanPlayer, properties) : { ok: false };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-[2px] p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[88dvh] flex flex-col rounded-2xl bg-[#141923] border border-white/12 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header color bar */}
        <div
          className="px-4 py-3 flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: groupMeta ? groupMeta.color : '#1E293B',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-black/25 text-white flex items-center justify-center shrink-0">
              <TileIcon icon={tile.icon} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              {groupMeta && (
                <div className="text-[11px] font-medium text-white/85 leading-tight">
                  {groupMeta.name}
                </div>
              )}
              <h3 className="font-display text-lg font-bold text-white truncate leading-tight">
                {tile.name}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/40 text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-3 overflow-y-auto slim-scroll">
          {tile.price !== undefined && !prop?.mortgaged && (
            <div className="rounded-lg bg-[#F5B942]/10 border border-[#F5B942]/25 px-3 py-1.5 text-[11px] text-[#FDE68A] flex items-center justify-between">
              <span>Бонус за обход своего актива</span>
              <span className="font-mono-num font-bold">
                +{formatMoney(calculateOwnPropertyBonus(tile, prop?.houses ?? 0))}
              </span>
            </div>
          )}

          {purchaseOfferMode && (
            <div className="rounded-lg bg-[#00D2FF]/10 border border-[#00D2FF]/35 px-3 py-2 text-xs text-[#7DD3FC]">
              Свободное предприятие. Купите по номиналу или отправьте на общий аукцион.
            </div>
          )}

          {/* Price / Owner line */}
          {tile.price !== undefined && (
            <div className="flex items-center justify-between text-sm pb-2 border-b border-white/[0.08]">
              <span className="text-slate-400">Стоимость</span>
              <span className="font-mono-num font-bold text-[#F5B942] text-base">
                {formatMoney(tile.price)}
              </span>
            </div>
          )}

          {tile.taxAmount !== undefined && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Обязательный налог</span>
              <span className="font-mono-num font-bold text-rose-400 text-base">
                {formatMoney(tile.taxAmount)}
              </span>
            </div>
          )}

          {owner && ownerSkin && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Владелец</span>
              <div className="flex items-center gap-1.5 font-semibold text-slate-100">
                <span
                  className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] text-[#0B0E14] font-bold"
                  style={{ backgroundColor: ownerSkin.color }}
                >
                  {ownerSkin.glyph}
                </span>
                <span>{owner.name}</span>
                {prop?.mortgaged && <span className="text-xs text-rose-400">(залог)</span>}
              </div>
            </div>
          )}

          {/* Property Rent Table */}
          {tile.type === 'property' && tile.rent && tile.group && (
            <div className="rounded-xl bg-[#0B0E14] border border-white/[0.07] p-3 text-xs flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  Базовая рента
                </span>
                <span className="font-mono-num font-semibold">{formatMoney(tile.rent[0])}</span>
              </div>
              <div className="flex items-center justify-between text-[#00D2FF]">
                <span>Монополия (без домов ×2)</span>
                <span className="font-mono-num font-semibold">{formatMoney(tile.rent[0] * 2)}</span>
              </div>
              {[1, 2, 3, 4].map((h) => (
                <div
                  key={h}
                  className={`flex items-center justify-between ${
                    prop?.houses === h ? 'text-emerald-400 font-semibold' : 'text-slate-300'
                  }`}
                >
                  <span>{h} {h === 1 ? 'филиал' : 'филиала'}</span>
                  <span className="font-mono-num">{formatMoney(tile.rent![h])}</span>
                </div>
              ))}
              <div
                className={`flex items-center justify-between pt-1 border-t border-white/[0.06] ${
                  prop?.houses === 5 ? 'text-[#F5B942] font-bold' : 'text-slate-200'
                }`}
              >
                <span>Отель</span>
                <span className="font-mono-num font-bold">{formatMoney(tile.rent[5])}</span>
              </div>
              {tile.houseCost && (
                <div className="flex items-center justify-between pt-1.5 mt-0.5 border-t border-white/[0.06] text-slate-400">
                  <span>Цена строительства</span>
                  <span className="font-mono-num text-slate-200">{formatMoney(tile.houseCost)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-slate-400">
                <span>Залог / Выкуп</span>
                <span className="font-mono-num">
                  {formatMoney(getMortgageValue(tile))} / {formatMoney(getUnmortgageCost(tile))}
                </span>
              </div>
              {owner && hasFullGroup(tile.group, owner.id, properties) && (
                <div className="text-[11px] text-emerald-400 pt-1">
                  Группа собрана полностью — действует двойная рента.
                </div>
              )}
            </div>
          )}

          {/* Railroad Rent Table */}
          {tile.type === 'railroad' && tile.rent && (
            <div className="rounded-xl bg-[#0B0E14] border border-white/[0.07] p-3 text-xs flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-slate-300 pb-1 border-b border-white/[0.06]">
                <TrainFront className="w-3.5 h-3.5 text-[#00D2FF]" />
                <span>Рента зависит от числа вокзалов</span>
              </div>
              {[1, 2, 3, 4].map((cnt) => (
                <div key={cnt} className="flex justify-between text-slate-300">
                  <span>{cnt} {cnt === 1 ? 'вокзал' : cnt < 5 ? 'вокзала' : 'вокзалов'}</span>
                  <span className="font-mono-num font-semibold">{formatMoney(tile.rent![cnt - 1])}</span>
                </div>
              ))}
              <div className="flex justify-between text-slate-400 pt-1 border-t border-white/[0.06]">
                <span>Залог / Выкуп</span>
                <span className="font-mono-num">
                  {formatMoney(getMortgageValue(tile))} / {formatMoney(getUnmortgageCost(tile))}
                </span>
              </div>
            </div>
          )}

          {/* Utility Rent Info */}
          {tile.type === 'utility' && (
            <div className="rounded-xl bg-[#0B0E14] border border-white/[0.07] p-3 text-xs flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-cyan-300">
                {tile.icon === 'zap' ? <Zap className="w-3.5 h-3.5" /> : <Droplet className="w-3.5 h-3.5" />}
                <span>Рента рассчитывается от суммы кубиков</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>1 предприятие</span>
                <span className="font-mono-num font-semibold">кубики × 4</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Оба предприятия</span>
                <span className="font-mono-num font-semibold">кубики × 10</span>
              </div>
              <div className="flex justify-between text-slate-400 pt-1 border-t border-white/[0.06]">
                <span>Залог / Выкуп</span>
                <span className="font-mono-num">
                  {formatMoney(getMortgageValue(tile))} / {formatMoney(getUnmortgageCost(tile))}
                </span>
              </div>
            </div>
          )}

          {/* Special Tiles description */}
          {tile.type === 'go' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              При каждом прохождении или остановке на клетке «Старт» банк выплачивает $200.
            </p>
          )}
          {tile.type === 'chance' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              Вытяните случайную карточку «Шанс»: бонус, перемещение, ремонт или освобождение из тюрьмы.
            </p>
          )}
          {tile.type === 'community' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              Вытяните карточку из «Общественной казны» — прибыль, взносы или непредвиденные события.
            </p>
          )}
          {tile.type === 'jail' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              Обычная остановка считается посещением. Для выхода из заключения: $50, карта выхода или дубль.
            </p>
          )}
          {tile.type === 'parking' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              Спокойная передышка: на этой клетке не взимаются штрафы и рента.
            </p>
          )}
          {tile.type === 'go_to_jail' && (
            <p className="text-sm text-slate-300 leading-relaxed">
              Нарушение! Игрок немедленно перемещается в тюрьму без получения $200 за прохождение Старта.
            </p>
          )}

          {/* Purchase Offer Actions */}
          {purchaseOfferMode && onBuy && onDeclineToAuction && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onBuy}
                disabled={!canAffordBuy}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Купить {formatMoney(tile.price ?? 0)}
              </button>
              <button
                type="button"
                onClick={onDeclineToAuction}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#1E293B] hover:bg-[#283548] text-slate-100 font-semibold text-sm border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                На аукцион
              </button>
            </div>
          )}

          {/* Owner Quick Management Actions */}
          {!purchaseOfferMode && isOwnedByHuman && canManageNow && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {tile.type === 'property' && onBuild && (
                <button
                  type="button"
                  onClick={() => onBuild(tileId)}
                  disabled={!buildCheck.ok}
                  className="min-h-[40px] px-2.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
                  title={buildCheck.reason}
                >
                  {prop?.houses === 4 ? 'Отель' : 'Филиал'} ({formatMoney(tile.houseCost ?? 0)})
                </button>
              )}
              {tile.type === 'property' && onSellHouse && (prop?.houses ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => onSellHouse(tileId)}
                  disabled={!sellCheck.ok}
                  className="min-h-[40px] px-2.5 py-2 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
                >
                  Продать (+{formatMoney(getHouseSellValue(tile))})
                </button>
              )}
              {!prop?.mortgaged && onMortgage && (
                <button
                  type="button"
                  onClick={() => onMortgage(tileId)}
                  disabled={!mortgageCheck.ok}
                  className="min-h-[40px] px-2.5 py-2 rounded-lg bg-[#1E293B] hover:bg-[#2B3A52] disabled:opacity-35 disabled:cursor-not-allowed text-slate-200 border border-white/10 text-xs font-semibold cursor-pointer"
                  title={mortgageCheck.reason}
                >
                  Залог (+{formatMoney(getMortgageValue(tile))})
                </button>
              )}
              {prop?.mortgaged && onUnmortgage && (
                <button
                  type="button"
                  onClick={() => onUnmortgage(tileId)}
                  disabled={!unmortgageCheck.ok}
                  className="min-h-[40px] px-2.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#3B82F6] disabled:opacity-35 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer col-span-2"
                >
                  Выкупить ({formatMoney(getUnmortgageCost(tile))})
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
