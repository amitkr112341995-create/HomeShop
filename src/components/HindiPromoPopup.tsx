import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, Volume2, VolumeX, X } from 'lucide-react';

type CornerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

const CORNERS: CornerPosition[] = [
  'bottom-right',
  'bottom-left',
  'top-right',
  'top-left',
];

const POSITION_CLASSES: Record<CornerPosition, string> = {
  'bottom-right': 'bottom-20 lg:bottom-6 right-4 sm:right-6',
  'bottom-left': 'bottom-20 lg:bottom-6 left-4 sm:left-6',
  'top-right': 'top-20 right-4 sm:right-6',
  'top-left': 'top-20 left-4 sm:left-6',
};

const FIVE_MINUTES_MS = 300000;

export const HindiPromoPopup: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const [position, setPosition] = useState<CornerPosition>('bottom-right');
  const hideTimerRef = useRef<number | null>(null);
  const lastCornerRef = useRef<CornerPosition>('bottom-right');

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const playRequestChime = () => {
    if (mutedRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [587.33, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.001, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.11 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.36);
      });
    } catch {
      // Ignore if browser blocks audio before gesture
    }
  };

  useEffect(() => {
    const showPopup = () => {
      const candidates = CORNERS.filter((c) => c !== lastCornerRef.current);
      const nextCorner = candidates[Math.floor(Math.random() * candidates.length)];
      lastCornerRef.current = nextCorner;
      setPosition(nextCorner);
      setVisible(true);
      playRequestChime();

      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 6500);
    };

    // Show immediately after user completes login and enters product storefront
    const initialTimerId = window.setTimeout(showPopup, 650);
    // Repeat once every 5 minutes (300,000 ms)
    const intervalId = window.setInterval(showPopup, FIVE_MINUTES_MS);

    return () => {
      window.clearTimeout(initialTimerId);
      window.clearInterval(intervalId);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  const handleClose = () => {
    setVisible(false);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          key={`${position}-${visible}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, scale: 0.85, y: position.startsWith('top') ? -14 : 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: position.startsWith('top') ? -10 : 10 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className={`fixed z-50 max-w-[calc(100vw-2rem)] sm:max-w-xs ${POSITION_CLASSES[position]}`}
        >
          <div className="relative rounded-2xl bg-gradient-to-br from-navy-900 via-indigo-950 to-orange-950 text-white border-2 border-orange-400/70 shadow-2xl px-4 py-3.5 pr-14">
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute chime' : 'Mute chime'}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close announcement"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <Sparkles className="w-4.5 h-4.5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-extrabold leading-snug text-white">
                  एक बार सेवा का मौका अवश्य दें 🙏🙏🙏
                </p>
                <p className="text-[11px] text-orange-200 leading-relaxed font-medium">
                  Cash on Delivery · 7 Days Easy Return · Superfast Refund · 24x7 Customer Support!
                </p>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
