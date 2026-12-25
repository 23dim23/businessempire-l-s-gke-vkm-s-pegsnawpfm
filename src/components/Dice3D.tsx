import React, { useEffect, useState } from 'react';

interface Dice3DProps {
  values: [number, number];
  rolling: boolean;
  isDoubles?: boolean;
  size?: 'sm' | 'md';
}

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [26, 26],
    [74, 74],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [26, 26],
    [74, 26],
    [26, 74],
    [74, 74],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [26, 22],
    [74, 22],
    [26, 50],
    [74, 50],
    [26, 78],
    [74, 78],
  ],
};

function DieFace({
  value,
  animClass,
  rolling,
  isDoubles,
  sizeClass,
  pipSizeClass,
}: {
  value: number;
  animClass: string;
  rolling: boolean;
  isDoubles?: boolean;
  sizeClass: string;
  pipSizeClass: string;
}) {
  const safeVal = Math.max(1, Math.min(6, value));
  const pips = PIP_LAYOUTS[safeVal];

  return (
    <div className="relative flex flex-col items-center">
      <div
        className={`relative rounded-xl border ${sizeClass} ${animClass} select-none transition-colors will-change-transform ${
          isDoubles && !rolling
            ? 'bg-gradient-to-br from-[#FEF3C7] via-[#F5B942] to-[#B87A14] border-[#FDE68A]/90 shadow-[0_8px_20px_rgba(245,185,66,0.4),inset_0_2px_3px_rgba(255,255,255,0.7)]'
            : 'bg-gradient-to-br from-white via-slate-100 to-slate-300 border-white/90 shadow-[0_8px_18px_rgba(0,0,0,0.52),inset_0_2px_3px_rgba(255,255,255,0.95)]'
        }`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Subtle bottom rim bevel */}
        <span
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[18%] rounded-b-xl ${
            isDoubles && !rolling ? 'bg-amber-900/20' : 'bg-slate-500/20'
          }`}
        />
        {pips.map(([x, y], i) => (
          <span
            key={i}
            className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${pipSizeClass} ${
              isDoubles && !rolling ? 'bg-[#0B0E14]' : 'bg-[#0F172A]'
            } shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.65)]`}
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        ))}
      </div>
      {/* Contact floor shadow reacting to throw height */}
      <span
        className={`mt-1 h-1.5 w-[76%] rounded-full bg-black/70 blur-[2.5px] ${
          rolling ? 'animate-dice-shadow' : 'opacity-50'
        }`}
      />
    </div>
  );
}

export const Dice3D: React.FC<Dice3DProps> = ({ values, rolling, isDoubles, size = 'md' }) => {
  const [displayValues, setDisplayValues] = useState<[number, number]>(values);

  useEffect(() => {
    if (!rolling) {
      setDisplayValues(values);
      return;
    }
    const interval = window.setInterval(() => {
      setDisplayValues([
        1 + Math.floor(Math.random() * 6),
        1 + Math.floor(Math.random() * 6),
      ]);
    }, 90);
    return () => window.clearInterval(interval);
  }, [rolling, values]);

  const sizeClass = size === 'sm' ? 'w-9 h-9 sm:w-11 sm:h-11' : 'w-11 h-11 sm:w-13 sm:h-13';
  const pipSizeClass = size === 'sm' ? 'w-1.5 h-1.5 sm:w-2 sm:h-2' : 'w-2 h-2 sm:w-2.5 sm:h-2.5';

  return (
    <div className="flex items-center gap-3 sm:gap-4" style={{ perspective: '560px' }}>
      <DieFace
        value={displayValues[0]}
        animClass={rolling ? 'animate-dice-a' : ''}
        rolling={rolling}
        isDoubles={isDoubles}
        sizeClass={sizeClass}
        pipSizeClass={pipSizeClass}
      />
      <DieFace
        value={displayValues[1]}
        animClass={rolling ? 'animate-dice-b' : ''}
        rolling={rolling}
        isDoubles={isDoubles}
        sizeClass={sizeClass}
        pipSizeClass={pipSizeClass}
      />
    </div>
  );
};
