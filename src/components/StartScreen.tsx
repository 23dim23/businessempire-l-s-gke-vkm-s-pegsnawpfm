import React from 'react';
import { Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { HubUser } from '../types/game';
import { SHOP_BOOSTERS, TOKEN_SKINS, resolveHubSkin } from '../data/board';

interface StartScreenProps {
  user: HubUser | null;
  hasSavedGame: boolean;
  soundEnabled: boolean;
  isInsideHub: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onToggleSound: () => void;
  onRequestBooster: (itemId: string, context: string) => void;
  activeBoosters: string[];
}

export const StartScreen: React.FC<StartScreenProps> = ({
  user,
  hasSavedGame,
  soundEnabled,
  isInsideHub,
  onContinue,
  onNewGame,
  onToggleSound,
  onRequestBooster,
  activeBoosters,
}) => {
  const skinId = resolveHubSkin(user?.equippedSkins);
  const skin = TOKEN_SKINS[skinId];

  return (
    <div className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[#0B0E14] px-4 py-6 overflow-y-auto slim-scroll relative">
      {/* Subtle architectural grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #00D2FF 1px, transparent 1px), linear-gradient(to bottom, #00D2FF 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="relative z-10 w-full max-w-md flex flex-col gap-5">
        {/* Top bar inside start view */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span
              className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold text-[#0B0E14]"
              style={{ backgroundColor: skin.color }}
            >
              {skin.glyph}
            </span>
            <span className="font-medium text-slate-200">{user?.username ?? 'Вы'}</span>
            <span aria-hidden="true">·</span>
            <span>{skin.label}</span>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            className="w-9 h-9 rounded-lg bg-[#141923] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        {/* Hero title block */}
        <div className="rounded-2xl bg-[#141923] border border-white/10 p-6 flex flex-col gap-4 shadow-2xl">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight [text-wrap:balance]">
              Бизнес-Империя
            </h1>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Классическая стратегия на 40 клеток против трёх умных ботов: аукционы, торговля, залоги и строительство отелей.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-300 pt-2 border-t border-white/[0.06]">
            <div>
              <div className="font-mono-num font-bold text-[#F5B942] text-sm">$1 500</div>
              <div className="text-slate-500">Старт</div>
            </div>
            <div>
              <div className="font-mono-num font-bold text-[#00D2FF] text-sm">40</div>
              <div className="text-slate-500">Клеток</div>
            </div>
            <div>
              <div className="font-mono-num font-bold text-slate-100 text-sm">3 бота</div>
              <div className="text-slate-500">Разный стиль</div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            {hasSavedGame && (
              <button
                type="button"
                onClick={onContinue}
                className="w-full min-h-[48px] rounded-xl bg-[#00D2FF] hover:bg-[#33DCFF] text-[#0B0E14] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Продолжить партию
              </button>
            )}
            <button
              type="button"
              onClick={onNewGame}
              className={`w-full min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                hasSavedGame
                  ? 'bg-[#1E293B] hover:bg-[#293548] border border-white/10 text-slate-100'
                  : 'bg-[#00D2FF] hover:bg-[#33DCFF] text-[#0B0E14]'
              }`}
            >
              {hasSavedGame ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              Новая игра
            </button>
          </div>
        </div>

        {/* Optional boosters for NEXUS PLAY hub */}
        {isInsideHub && (
          <div className="rounded-xl bg-[#141923] border border-white/[0.08] p-3.5 flex flex-col gap-2">
            <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F5B942]" />
              Бустеры из магазина хаба
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SHOP_BOOSTERS.map((b) => {
                const owned = activeBoosters.includes(b.itemId);
                return (
                  <button
                    key={b.itemId}
                    type="button"
                    disabled={owned}
                    onClick={() => onRequestBooster(b.itemId, b.context)}
                    className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      owned
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 cursor-default'
                        : 'bg-[#0B0E14] hover:bg-[#1B2434] border-white/10 text-[#F5B942]'
                    }`}
                  >
                    {owned ? `${b.title} (активен)` : b.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
