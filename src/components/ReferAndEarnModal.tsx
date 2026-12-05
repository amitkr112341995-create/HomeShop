import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Copy,
  Gift,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { UserProfile } from '../types';
import { ThanksCardStackIcon } from './ThanksCardVisual';

interface ReferAndEarnModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  availableThanksCards: number;
  onOpenThanksCardModal: () => void;
}

export const ReferAndEarnModal: React.FC<ReferAndEarnModalProps> = ({
  isOpen,
  onClose,
  profile,
  availableThanksCards,
  onOpenThanksCardModal,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const cleanName = (profile.fullName || 'USER')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 4);
  const mobileTail = (profile.mobile || '9900').slice(-4);
  const referralCode = `HS-${cleanName || 'SHOP'}-${mobileTail}`;
  const shareUrl = `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`;
  const shareMessage = `HomeShop par 25%–40% Deals + ₹100 shopping par 10 Thanks Cards + Cash on Delivery! Mere link se join karein (${referralCode}): ${shareUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
    } catch {
      // ignore clipboard fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'HomeShop Refer & Earn ₹500 + Thanks Card',
          text: shareMessage,
          url: shareUrl,
        });
        return;
      } catch {
        // user cancelled share
      }
    }
    await handleCopy();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Refer and Earn 500 Rupees"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-navy-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-orange-200 overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-800 px-5 py-4 text-white relative shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Refer & Earn"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Gift className="w-7 h-7 text-amber-200 animate-bounce" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                HomeShop Referral &amp; Cash Rewards
              </span>
              <h2 className="text-xl font-black leading-tight">
                Refer &amp; Earn ₹500!
              </h2>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          {/* Shop And Earn Money As Thanks Card Featured Block alongside Share & Earn */}
          <motion.button
            type="button"
            onClick={() => {
              onClose();
              onOpenThanksCardModal();
            }}
            animate={{ opacity: [1, 0.85, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-full text-left rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 p-3.5 text-white shadow-md hover:brightness-105 transition-all cursor-pointer border border-amber-300"
          >
            <div className="flex items-center gap-3">
              <div className="w-14 h-12 rounded-xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
                <ThanksCardStackIcon className="w-12 h-10" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black tracking-tight flex items-center gap-1">
                  <span>Shop And Earn Money As Thanks Card</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                </p>
                <p className="text-[11px] font-bold text-amber-100 mt-0.5 leading-snug">
                  ₹100 Shopping = 10 Cards (Note Gaddi) · 10 Cards = ₹1 · Min 2,000 Cards Cash Convert
                </p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-extrabold text-white">
                  <span className="bg-navy-950/35 px-2 py-0.5 rounded-md">
                    Balance: {availableThanksCards} Cards (₹
                    {(availableThanksCards / 10).toFixed(0)})
                  </span>
                  <span className="inline-flex items-center gap-0.5 underline">
                    Open Wallet <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          </motion.button>

          {/* Refer & Earn Policy Card */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-amber-50 border border-emerald-300 p-3.5 space-y-1.5">
            <p className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Refer &amp; Earn Policy (₹500 Reward)</span>
            </p>
            <p className="text-xs sm:text-sm font-bold text-navy-900 leading-relaxed">
              Jinko aap refer karenge, wo aapke share kiye hue app link se{' '}
              <span className="text-orange-600 underline">
                90 days ke andar kam se kam ₹2,000 ki shopping
              </span>{' '}
              complete kar lete hain, toh aapko milenge{' '}
              <span className="text-emerald-700 font-black">₹500</span>!
            </p>
          </div>

          {/* Referral Code & Link Box */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500">
                Your Referral Code
              </span>
              <span className="font-mono text-sm font-black text-orange-600">
                {referralCode}
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-600 bg-white border border-slate-200 rounded-xl p-2 truncate">
              {shareUrl}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="h-11 rounded-xl border-2 border-navy-900 text-navy-900 hover:bg-navy-900 hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="h-11 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share App Link</span>
            </button>
          </div>

          <p className="text-center text-[10px] text-slate-500 flex items-center justify-center gap-1">
            <Sparkles className="w-3 h-3 text-orange-500" />
            <span>Reward credited directly to your linked UPI / Bank Account</span>
          </p>
        </div>
      </div>
    </div>
  );
};
