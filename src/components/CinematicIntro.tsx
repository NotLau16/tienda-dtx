import React, { useEffect, useState } from 'react';

interface CinematicIntroProps {
  onRevealStart: () => void;
  onFinish: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({
  onRevealStart,
  onFinish,
}) => {
  const [phase, setPhase] = useState<'enter' | 'hold' | 'wipe' | 'done'>('enter');

  useEffect(() => {
    document.body.style.overflow = 'hidden';

    const tHold = setTimeout(() => setPhase('hold'), 80);
    const tWipe = setTimeout(() => {
      setPhase('wipe');
      onRevealStart();
    }, 1350);
    const tDone = setTimeout(() => {
      setPhase('done');
      document.body.style.overflow = '';
      onFinish();
    }, 2250);

    return () => {
      clearTimeout(tHold);
      clearTimeout(tWipe);
      clearTimeout(tDone);
      document.body.style.overflow = '';
    };
  }, []);

  if (phase === 'done') return null;

  const isEntering = phase === 'enter';
  const isWiping = phase === 'wipe';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden pointer-events-auto"
      aria-label="Intro DTX"
    >
      {/* Pure Black Screen that sweeps cleanly upward into the page */}
      <div
        className={`absolute inset-0 bg-[#040508] transition-transform duration-[850ms] ease-[cubic-bezier(0.76,0,0.24,1)] will-change-transform ${
          isWiping ? '-translate-y-full' : 'translate-y-0'
        }`}
      />

      {/* Centered DTX Logo with subtle masked shine */}
      <div
        className={`relative z-10 p-2 transition-all duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isEntering
            ? 'scale-90 opacity-0 blur-[6px]'
            : isWiping
            ? 'scale-105 opacity-0 -translate-y-8'
            : 'scale-100 opacity-100 blur-0'
        }`}
      >
        <img
          src="/images/dtx-logo.png"
          alt="DTX"
          className="h-28 w-auto object-contain drop-shadow-[0_0_32px_rgba(27,179,245,0.2)] sm:h-36"
        />
        <div
          className="pointer-events-none absolute inset-2 overflow-hidden"
          style={{
            WebkitMaskImage: 'url(/images/dtx-logo.png)',
            maskImage: 'url(/images/dtx-logo.png)',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
          }}
        >
          <div className="animate-intro-sweep h-full w-16 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
        </div>
      </div>
    </div>
  );
};
