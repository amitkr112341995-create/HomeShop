import React from 'react';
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
  },
  {
    label: '7 Days Easy Return Policy',
    sub: 'Hassle-Free Exchange',
    icon: RotateCcw,
    bg: 'from-orange-500 via-amber-500 to-rose-500',
    cardBg: 'from-orange-50 via-white to-amber-50 border-orange-300',
  },
  {
    label: 'Superfast Refund',
    sub: 'Instant UPI / Bank',
    icon: Zap,
    bg: 'from-sky-500 via-blue-600 to-indigo-600',
    cardBg: 'from-sky-50 via-white to-indigo-50 border-sky-300',
  },
  {
    label: '24x7 Full Customer Support',
    sub: 'Always Ready to Help',
    icon: Headphones,
    bg: 'from-rose-500 via-pink-500 to-fuchsia-600',
    cardBg: 'from-rose-50 via-white to-pink-50 border-rose-300',
  },
];

export const TrustHighlightsBar: React.FC<TrustHighlightsBarProps> = ({
  compact = false,
}) => {
  return (
    <section
      aria-label="HomeShop Customer Guarantees"
      className={`grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 ${
        compact ? '' : 'my-1'
      }`}
    >
      {HIGHLIGHTS.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`flex items-center gap-2 rounded-xl bg-gradient-to-br ${item.cardBg} border px-2.5 py-2 shadow-xs min-w-0 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]`}
          >
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br ${item.bg} text-white flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white`}
            >
              <Icon className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </div>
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
          </div>
        );
      })}
    </section>
  );
};
