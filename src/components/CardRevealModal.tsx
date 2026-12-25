import React from 'react';
import { Briefcase, HelpCircle } from 'lucide-react';
import { ActiveCardReveal } from '../types/game';

interface CardRevealModalProps {
  reveal: ActiveCardReveal;
  playerName: string;
  onConfirm: () => void;
}

export const CardRevealModal: React.FC<CardRevealModalProps> = ({
  reveal,
  playerName,
  onConfirm,
}) => {
  const isChance = reveal.card.deck === 'chance';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4">
      <div
        className={`w-full max-w-sm rounded-2xl bg-[#141923] border shadow-2xl overflow-hidden animate-modal-in ${
          isChance ? 'border-[#00D2FF]/45' : 'border-[#F5B942]/45'
        }`}
      >
        <div
          className={`px-4 py-3 flex items-center gap-2 ${
            isChance
              ? 'bg-[#00D2FF]/15 text-[#00D2FF]'
              : 'bg-[#F5B942]/15 text-[#F5B942]'
          }`}
        >
          {isChance ? <HelpCircle className="w-5 h-5" /> : <Briefcase className="w-5 h-5" />}
          <span className="font-display font-bold text-sm">
            {isChance ? 'Шанс' : 'Общественная казна'} · {playerName}
          </span>
        </div>
        <div className="p-4 flex flex-col gap-3">
          <h3 className="font-display text-lg font-bold text-slate-100 leading-snug">
            {reveal.card.title}
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed">{reveal.card.description}</p>
          {reveal.appliedSummary && (
            <div className="rounded-lg bg-[#0B0E14] border border-white/[0.08] px-3 py-2 text-xs text-slate-200 font-medium">
              {reveal.appliedSummary}
            </div>
          )}
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full min-h-[44px] rounded-xl font-bold text-sm cursor-pointer ${
              isChance
                ? 'bg-[#00D2FF] hover:bg-[#33DCFF] text-[#0B0E14]'
                : 'bg-[#F5B942] hover:bg-[#F7C766] text-[#0B0E14]'
            }`}
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
};
