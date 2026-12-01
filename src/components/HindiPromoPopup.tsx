import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';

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

export const HindiPromoPopup: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<CornerPosition>('bottom-right');
  const hideTimerRef = useRef<number | null>(null);
  const lastCornerRef = useRef<CornerPosition>('bottom-right');

  useEffect(() => {
    const showPopup = () => {
      const candidates = CORNERS.filter((c) => c !== lastCornerRef.current);
      const nextCorner = candidates[Math.floor(Math.random() * candidates.length)];
      lastCornerRef.current = nextCorner;
      setPosition(nextCorner);
      setVisible(true);

      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 4500);
    };

    const intervalId = window.setInterval(showPopup, 90000);

    return () => {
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
          <div className="relative rounded-2xl bg-navy-900 text-white border border-orange-400/50 shadow-xl px-4 py-3.5 pr-10">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close announcement"
              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold leading-snug text-white">
                  एक बार सेवा का मौका अवश्य दें 🙏🙏🙏
                </p>
                <p className="text-xs text-orange-200 leading-relaxed">
                  HomeShop पर ऑर्डर करें और 4% से 8% तक अतिरिक्त छूट पाएं!
                </p>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
