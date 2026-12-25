import React from 'react';

interface Dice3DProps {
  values: [number, number];
  rolling: boolean;
  isDoubles?: boolean;
  size?: 'sm' | 'md';
}

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [25, 25],
    [75, 75],
  ],
  3: [
    [25, 25],
    [50, 50],
    [75, 75],
  ],
  4: [
    [25, 25],
    [75, 25],
    [25, 75],
    [75, 75],
  ],
  5: [
    [25, 25],
    [75, 25],
    [50, 50],
    [25, 75],
    [75, 75],
  ],
  6: [
    [25, 22],
    [75, 22],
    [25, 50],
    [75, 50],
    [25, 78],
    [75, 78],
  ],
};

function DieFace({
  value,
  animClass,
  isDoubles,
  sizeClass,
  pipSizeClass,
}: {
  value: number;
  animClass: string;
  isDoubles?: boolean;
  sizeClass: string;
  pipSizeClass: string;
}) {
  const safeVal = Math.max(1, Math.min(6, value));
  const pips = PIP_LAYOUTS[safeVal];

  return (
    <div
      className={`relative rounded-xl border ${sizeClass} ${animClass} select-none transition-colors ${
        isDoubles
          ? 'bg-gradient-to-br from-[#FEF3C7] via-[#F5B942] to-[#C28416] border-[#FDE68A]/90 shadow-[0_6px_18px_rgba(245,185,66,0.38),inset_0_2px_2px_rgba(255,255,255,0.65)]'
          : 'bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 border-white/80 shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_2px_2px_rgba(255,255,255,0.9)]'
      }`}
    >
      {pips.map(([x, y], i) => (
        <span
          key={i}
          className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${pipSizeClass} ${
            isDoubles ? 'bg-[#0B0E14]' : 'bg-[#0F172A]'
          } shadow-[inset_0_1px_1px_rgba(0,0,0,0.5)]`}
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      ))}
    </div>
  );
}

export const Dice3D: React.FC<Dice3DProps> = ({ values, rolling, isDoubles, size = 'md' }) => {
  const sizeClass = size === 'sm' ? 'w-8 h-8 sm:w-10 sm:h-10' : 'w-10 h-10 sm:w-12 sm:h-12';
  const pipSizeClass = size === 'sm' ? 'w-1.5 h-1.5 sm:w-2 sm:h-2' : 'w-2 h-2 sm:w-2.5 sm:h-2.5';

  return (
    <div className="flex items-center gap-2 sm:gap-3" style={{ perspective: '420px' }}>
      <DieFace
        value={values[0]}
        animClass={rolling ? 'animate-dice-a' : ''}
        isDoubles={isDoubles && !rolling}
        sizeClass={sizeClass}
        pipSizeClass={pipSizeClass}
      />
      <DieFace
        value={values[1]}
        animClass={rolling ? 'animate-dice-b' : ''}
        isDoubles={isDoubles && !rolling}
        sizeClass={sizeClass}
        pipSizeClass={pipSizeClass}
      />
    </div>
  );
};
