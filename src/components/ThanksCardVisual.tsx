import React from 'react';
import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

interface ThanksCardStackIconProps {
  className?: string;
}

/**
 * Custom illustrated stack/bundle of currency-note style Thanks Cards ("note ke gaddi jaisa").
 */
export const ThanksCardStackIcon: React.FC<ThanksCardStackIconProps> = ({
  className = 'w-11 h-11',
}) => {
  return (
    <motion.svg
      viewBox="0 0 80 64"
      className={className}
      aria-hidden="true"
      animate={{ y: [0, -1.5, 0], rotate: [0, -1.5, 1.5, 0] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id="noteTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="noteSide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id="strapGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>

      <rect x="10" y="20" width="60" height="34" rx="5" fill="#064e3b" />
      <rect x="8" y="17" width="60" height="34" rx="5" fill="url(#noteSide)" />
      <rect x="6" y="14" width="60" height="34" rx="5" fill="#34d399" />

      <rect
        x="4"
        y="10"
        width="60"
        height="34"
        rx="5"
        fill="url(#noteTop)"
        stroke="#fffbeb"
        strokeWidth="1.5"
      />
      <rect
        x="8"
        y="14"
        width="52"
        height="26"
        rx="3"
        fill="none"
        stroke="#065f46"
        strokeWidth="1"
        strokeDasharray="2 2"
      />

      <rect x="27" y="9" width="14" height="44" rx="2" fill="url(#strapGold)" />
      <circle cx="34" cy="27" r="7.5" fill="#fffbeb" stroke="#ea580c" strokeWidth="1.2" />
      <text
        x="34"
        y="30"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="900"
        fill="#0f214d"
      >
        ₹1
      </text>

      <text x="11" y="22" fontSize="6.5" fontWeight="900" fill="#0f214d">
        10
      </text>
      <text x="50" y="37" fontSize="6.5" fontWeight="900" fill="#0f214d">
        CARD
      </text>

      <path
        d="M70 6 L71.8 10.2 L76 12 L71.8 13.8 L70 18 L68.2 13.8 L64 12 L68.2 10.2 Z"
        fill="#facc15"
      />
    </motion.svg>
  );
};

interface ThanksCardLogoOfferProps {
  availableCards: number;
  onClick: () => void;
  compact?: boolean;
}

/**
 * Extra-bright, colorful, gently blinking Shop & Earn Thanks Card offer banner near logo.
 */
export const ThanksCardLogoOffer: React.FC<ThanksCardLogoOfferProps> = ({
  availableCards,
  onClick,
  compact = false,
}) => {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label="Shop And Earn Money As Thanks Card Offer"
      animate={{ opacity: [1, 0.86, 1], scale: [1, 1.015, 1] }}
      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
      className={`group flex items-center gap-2 rounded-xl bg-white/95 shadow-md shadow-rose-500/20 hover:brightness-105 transition-all cursor-pointer border-2 border-yellow-300 ring-1 ring-pink-400/50 min-w-0 ${
        compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
      }`}
    >
      <div className="bg-gradient-to-br from-emerald-500 via-amber-400 to-orange-500 rounded-lg p-0.5 shrink-0 shadow-2xs">
        <ThanksCardStackIcon className="w-6 h-5 shrink-0" />
      </div>
      <div className="text-left min-w-0 leading-tight">
        <p className="text-[10px] sm:text-[11px] font-black tracking-tight flex items-center gap-1 truncate">
          <span className="truncate bg-gradient-to-r from-orange-600 via-rose-600 to-emerald-600 bg-clip-text text-transparent">
            Shop And Earn Money As Thanks Card
          </span>
          <Sparkles className="w-3 h-3 text-amber-500 shrink-0 animate-pulse" />
        </p>
        <p className="text-[8px] sm:text-[9px] font-black truncate">
          <span className="text-indigo-700">₹100 = 10 Cards</span>{' '}
          <span className="text-rose-600">(10 Cards = ₹1)</span> ·{' '}
          <span className="text-emerald-700">Wallet: {availableCards}</span>
        </p>
      </div>
    </motion.button>
  );
};
