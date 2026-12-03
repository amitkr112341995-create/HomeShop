import React from 'react';
import { motion } from 'motion/react';
import { Headphones, RotateCcw, Truck, Zap } from 'lucide-react';

interface TrustHighlightsBarProps {
  compact?: boolean;
}

const HIGHLIGHTS = [
  {
    label: 'Cash on Delivery',
    sub: 'Pay at Doorstep',
    icon: Truck,
    bg: 'from-emerald-500 via-teal-500 to-cyan-500',
    cardBg: 'from-emerald-50 via-white to-teal-50 border-emerald-300',
    anim: { x: [0, 3, 0], rotate: [0, -3, 2, 0] },
  },
  {
    label: '7 Days Easy Return Policy',
    sub: 'Hassle-Free Exchange',
    icon: RotateCcw,
    bg: 'from-orange-500 via-amber-500 to-rose-500',
    cardBg: 'from-orange-50 via-white to-amber-50 border-orange-300',
    anim: { rotate: [0, -18, 0] },
  },
  {
    label: 'Superfast Refund',
    sub: 'Instant UPI / Bank',
    icon: Zap,
    bg: 'from-sky-500 via-blue-600 to-indigo-600',
    cardBg: 'from-sky-50 via-white to-indigo-50 border-sky-300',
    anim: { scale: [1, 1.16, 1], y: [0, -1.5, 0] },
  },
  {
    label: '24x7 Full Customer Support',
    sub: 'Always Ready to Help',
    icon: Headphones,
    bg: 'from-rose-500 via-pink-500 to-fuchsia-600',
    cardBg: 'from-rose-50 via-white to-pink-50 border-rose-300',
    anim: { rotate: [0, 8, -8, 0], scale: [1, 1.07, 1] },
  },
];

export const TrustHighlightsBar: React.FC<TrustHighlightsBarProps> = ({
  compact = false,
}) => {
  return (
    <section
      aria-label="HomeShop Customer Guarantees"
      className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5 ${
        compact ? '' : 'my-1'
      }`}
    >
      {HIGHLIGHTS.map((item, idx) => {
        const Icon = item.icon;
        return (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.06, duration: 0.3 }}
            whileHover={{ y: -2 }}
            className={`flex items-center gap-2 rounded-xl bg-gradient-to-br ${item.cardBg} border px-2.5 py-2 shadow-xs min-w-0 transition-shadow hover:shadow-md`}
          >
            <motion.div
              animate={{ scale: [1, 1.06, 1] }}
              transition={{
                duration: 2.6,
                repeat: Infinity,
                delay: idx * 0.45,
                ease: 'easeInOut',
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br ${item.bg} text-white flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white`}
            >
              <motion.div
                animate={item.anim}
                transition={{
                  duration: 2.4,
                  repeat: Infinity,
                  delay: idx * 0.35,
                  ease: 'easeInOut',
                }}
              >
                <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </motion.div>
            </motion.div>
            <div className="min-w-0">
              <p className="text-[10.5px] sm:text-xs font-black text-navy-950 leading-tight truncate tracking-tight">
                {item.label}
              </p>
              {!compact && (
                <p className="text-[9px] sm:text-[10.5px] font-black bg-gradient-to-r from-orange-600 via-rose-600 to-indigo-700 bg-clip-text text-transparent truncate">
                  {item.sub}
                </p>
              )}
            </div>
          </motion.div>
        );
      })}
    </section>
  );
};
