import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { BOARD_TILES, GROUP_META, TOKEN_SKINS } from '../data/board';
import { PlayerState, PropertyState, TradeOffer } from '../types/game';
import { formatMoney, getGroupTotalHouses } from '../game/engine';
import { evaluateTradeOffer } from '../game/botAI';

interface TradeModalProps {
  human: PlayerState;
  bots: PlayerState[];
  properties: Record<number, PropertyState>;
  onSubmitTrade: (offer: TradeOffer) => void;
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  human,
  bots,
  properties,
  onSubmitTrade,
  onClose,
}) => {
  const aliveBots = bots.filter((b) => !b.bankrupt);
  const [partnerId, setPartnerId] = useState<string>(aliveBots[0]?.id ?? '');
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerMoney, setOfferMoney] = useState<number>(0);
  const [requestMoney, setRequestMoney] = useState<number>(0);
  const [offerJailCards, setOfferJailCards] = useState<number>(0);
  const [requestJailCards, setRequestJailCards] = useState<number>(0);

  const partner = aliveBots.find((b) => b.id === partnerId) ?? aliveBots[0];

  const isTradable = (tileId: number): boolean => {
    const tile = BOARD_TILES[tileId];
    if (!tile || !tile.group) return false;
    if (tile.type === 'property' && getGroupTotalHouses(tile.group, properties) > 0) {
      return false;
    }
    return true;
  };

  const humanTradable = useMemo(
    () => BOARD_TILES.filter((t) => properties[t.id]?.ownerId === human.id && isTradable(t.id)),
    [properties, human.id]
  );

  const partnerTradable = useMemo(
    () =>
      partner
        ? BOARD_TILES.filter((t) => properties[t.id]?.ownerId === partner.id && isTradable(t.id))
        : [],
    [properties, partner]
  );

  const previewOffer: TradeOffer | null = partner
    ? {
        id: `trade_${Date.now()}`,
        fromId: human.id,
        toId: partner.id,
        offerMoney,
        requestMoney,
        offerProperties: offerProps,
        requestProperties: requestProps,
        offerJailCards,
        requestJailCards,
      }
    : null;

  const isEmptyOffer =
    offerProps.length === 0 &&
    requestProps.length === 0 &&
    offerMoney === 0 &&
    requestMoney === 0 &&
    offerJailCards === 0 &&
    requestJailCards === 0;

  const previewEval =
    partner && previewOffer && !isEmptyOffer
      ? evaluateTradeOffer(previewOffer, partner, properties)
      : null;

  const toggleProp = (id: number, list: number[], setter: (v: number[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handlePartnerChange = (id: string) => {
    setPartnerId(id);
    setRequestProps([]);
    setRequestMoney(0);
    setRequestJailCards(0);
  };

  if (!partner) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/72 backdrop-blur-[2px] p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-2xl bg-[#141923] border border-white/12 shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#00D2FF]" />
            <h3 className="font-display text-base font-bold text-slate-100">Торговля и обмен</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#1E293B] hover:bg-[#283548] text-slate-200 flex items-center justify-center cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Partner Picker */}
        <div className="px-4 py-2.5 border-b border-white/[0.06] flex items-center gap-2 overflow-x-auto slim-scroll">
          {aliveBots.map((bot) => {
            const skin = TOKEN_SKINS[bot.skinId];
            const selected = bot.id === partner.id;
            return (
              <button
                key={bot.id}
                type="button"
                onClick={() => handlePartnerChange(bot.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#00D2FF]/15 border-[#00D2FF]/60 text-white'
                    : 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/20'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[8px] font-bold text-[#0B0E14]"
                  style={{ backgroundColor: skin.color }}
                >
                  {skin.glyph}
                </span>
                <span>{bot.name}</span>
                <span className="font-mono-num text-[#F5B942]">{formatMoney(bot.money)}</span>
              </button>
            );
          })}
        </div>

        {/* Columns */}
        <div className="p-3 sm:p-4 overflow-y-auto slim-scroll flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Your Offer */}
          <div className="rounded-xl bg-[#0B0E14] border border-white/[0.08] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#00D2FF]">Вы отдаёте</span>
              <span className="text-[11px] font-mono-num text-slate-400">
                Макс {formatMoney(human.money)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={human.money}
                step={10}
                value={offerMoney}
                onChange={(e) => setOfferMoney(Number(e.target.value))}
                className="flex-1 accent-[#00D2FF]"
              />
              <span className="font-mono-num text-xs font-bold text-[#F5B942] w-16 text-right">
                {formatMoney(offerMoney)}
              </span>
            </div>

            {human.jailFreeCards > 0 && (
              <button
                type="button"
                onClick={() => setOfferJailCards(offerJailCards > 0 ? 0 : 1)}
                className={`text-left px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  offerJailCards > 0
                    ? 'bg-[#00D2FF]/15 border-[#00D2FF]/60 text-white'
                    : 'bg-[#141923] border-white/[0.07] text-slate-300'
                }`}
              >
                Карта выхода из тюрьмы
              </button>
            )}

            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto slim-scroll">
              {humanTradable.length === 0 ? (
                <span className="text-[11px] text-slate-500 py-2">Нет свободных клеток</span>
              ) : (
                humanTradable.map((tile) => {
                  const active = offerProps.includes(tile.id);
                  const meta = tile.group ? GROUP_META[tile.group] : null;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => toggleProp(tile.id, offerProps, setOfferProps)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#00D2FF]/18 border-[#00D2FF]/70 text-white'
                          : 'bg-[#141923] border-white/[0.06] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: meta?.color ?? '#64748B' }}
                        />
                        <span className="truncate">{tile.name}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#F5B942] shrink-0">
                        {formatMoney(tile.price ?? 0)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Partner Offer */}
          <div className="rounded-xl bg-[#0B0E14] border border-white/[0.08] p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#F5B942]">Вы просите ({partner.name})</span>
              <span className="text-[11px] font-mono-num text-slate-400">
                Макс {formatMoney(partner.money)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={partner.money}
                step={10}
                value={requestMoney}
                onChange={(e) => setRequestMoney(Number(e.target.value))}
                className="flex-1 accent-[#F5B942]"
              />
              <span className="font-mono-num text-xs font-bold text-[#F5B942] w-16 text-right">
                {formatMoney(requestMoney)}
              </span>
            </div>

            {partner.jailFreeCards > 0 && (
              <button
                type="button"
                onClick={() => setRequestJailCards(requestJailCards > 0 ? 0 : 1)}
                className={`text-left px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  requestJailCards > 0
                    ? 'bg-[#F5B942]/18 border-[#F5B942]/60 text-white'
                    : 'bg-[#141923] border-white/[0.07] text-slate-300'
                }`}
              >
                Карта выхода из тюрьмы
              </button>
            )}

            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto slim-scroll">
              {partnerTradable.length === 0 ? (
                <span className="text-[11px] text-slate-500 py-2">У {partner.name} нет свободных клеток</span>
              ) : (
                partnerTradable.map((tile) => {
                  const active = requestProps.includes(tile.id);
                  const meta = tile.group ? GROUP_META[tile.group] : null;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => toggleProp(tile.id, requestProps, setRequestProps)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#F5B942]/20 border-[#F5B942]/75 text-white'
                          : 'bg-[#141923] border-white/[0.06] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: meta?.color ?? '#64748B' }}
                        />
                        <span className="truncate">{tile.name}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#F5B942] shrink-0">
                        {formatMoney(tile.price ?? 0)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Evaluation Hint & Action */}
        <div className="px-4 py-3 border-t border-white/[0.08] flex flex-col gap-2">
          {previewEval && (
            <div
              className={`text-xs text-center ${
                previewEval.accepted
                  ? 'text-emerald-400'
                  : previewEval.scoreRatio >= 0.85
                    ? 'text-[#F5B942]'
                    : 'text-rose-400'
              }`}
            >
              Оценка {partner.name}: {previewEval.accepted ? 'готов принять' : previewEval.scoreRatio >= 0.85 ? 'почти согласен' : 'отклонит'}
            </div>
          )}
          <button
            type="button"
            disabled={!previewOffer || isEmptyOffer}
            onClick={() => previewOffer && onSubmitTrade(previewOffer)}
            className="w-full min-h-[44px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] disabled:opacity-35 disabled:cursor-not-allowed text-[#0B0E14] font-bold text-sm cursor-pointer"
          >
            Предложить обмен
          </button>
        </div>
      </div>
    </div>
  );
};

interface IncomingTradeModalProps {
  offer: TradeOffer;
  fromPlayer: PlayerState;
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingTradeModal: React.FC<IncomingTradeModalProps> = ({
  offer,
  fromPlayer,
  onAccept,
  onReject,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-sm rounded-2xl bg-[#141923] border border-[#F5B942]/40 shadow-2xl p-4 flex flex-col gap-3 animate-modal-in">
        <div className="flex items-center gap-2 text-[#F5B942]">
          <ArrowLeftRight className="w-5 h-5" />
          <h3 className="font-display text-base font-bold">Предложение обмена от {fromPlayer.name}</h3>
        </div>
        <div className="rounded-xl bg-[#0B0E14] border border-white/[0.08] p-3 text-xs flex flex-col gap-2">
          <div>
            <div className="text-slate-400 mb-0.5">{fromPlayer.name} предлагает вам:</div>
            <div className="font-semibold text-emerald-400">
              {offer.offerMoney > 0 ? formatMoney(offer.offerMoney) : ''}
              {offer.offerProperties.map((id) => ` ${BOARD_TILES[id].name}`).join(',')}
              {offer.offerMoney === 0 && offer.offerProperties.length === 0 && '—'}
            </div>
          </div>
          <div className="pt-2 border-t border-white/[0.06]">
            <div className="text-slate-400 mb-0.5">Взамен просит:</div>
            <div className="font-semibold text-rose-300">
              {offer.requestProperties.map((id) => BOARD_TILES[id].name).join(', ')}
              {offer.requestMoney > 0 ? ` ${formatMoney(offer.requestMoney)}` : ''}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#0B0E14] font-bold text-sm cursor-pointer"
          >
            Принять
          </button>
          <button
            type="button"
            onClick={onReject}
            className="min-h-[44px] rounded-xl bg-[#1E293B] hover:bg-[#293548] border border-white/10 text-slate-200 font-semibold text-sm cursor-pointer"
          >
            Отказаться
          </button>
        </div>
      </div>
    </div>
  );
};
