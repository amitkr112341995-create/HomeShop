import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Coins,
  Gift,
  Lock,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import { Order, ThanksCardCashout, UserProfile } from '../types';
import {
  calculateThanksCardWallet,
  calculateThanksCardsEarned,
  formatINR,
  maskAccountNumber,
  maskUpiId,
  MIN_THANKS_CARDS_CASHOUT,
  THANKS_CARDS_PER_RUPEE,
} from '../utils/pricing';
import { ThanksCardStackIcon } from './ThanksCardVisual';

interface ThanksCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  onGoToProfile: () => void;
  onExploreStore: () => void;
}

export const ThanksCardModal: React.FC<ThanksCardModalProps> = ({
  isOpen,
  onClose,
  orders,
  profile,
  onUpdateProfile,
  onGoToProfile,
  onExploreStore,
}) => {
  const [cashoutMsg, setCashoutMsg] = useState('');
  const [cashoutError, setCashoutError] = useState('');

  const wallet = useMemo(
    () => calculateThanksCardWallet(orders, profile),
    [orders, profile]
  );

  if (!isOpen) return null;

  const payoutTarget = profile.upi?.upiId
    ? `UPI (${maskUpiId(profile.upi.upiId)})`
    : profile.bankAccount?.accountNumber
    ? `${profile.bankAccount.bankName} (${maskAccountNumber(
        profile.bankAccount.accountNumber
      )})`
    : null;

  const handleConvertToCash = () => {
    setCashoutError('');
    setCashoutMsg('');

    if (!wallet.canConvertCash) {
      setCashoutError(
        `Minimum ${MIN_THANKS_CARDS_CASHOUT.toLocaleString(
          'en-IN'
        )} Thanks Cards hone par hi cash convert hoga. Abhi ${wallet.remainingToUnlock.toLocaleString(
          'en-IN'
        )} aur cards chahiye!`
      );
      return;
    }

    if (!payoutTarget) {
      setCashoutError(
        'Cash lene ke liye pehle Profile mein apna UPI ID ya Bank Account link karein.'
      );
      return;
    }

    const cardsToRedeem = wallet.convertibleCards;
    const cashAmount = Math.floor(cardsToRedeem / THANKS_CARDS_PER_RUPEE);
    if (cardsToRedeem < MIN_THANKS_CARDS_CASHOUT || cashAmount <= 0) {
      return;
    }

    const record: ThanksCardCashout = {
      id: `TC-${Date.now().toString().slice(-6)}`,
      cards: cardsToRedeem,
      amountInr: cashAmount,
      payoutTarget,
      createdAt: new Date().toISOString(),
      status: 'Credited',
    };

    onUpdateProfile({
      ...profile,
      redeemedThanksCards: (profile.redeemedThanksCards || 0) + cardsToRedeem,
      thanksCardCashouts: [record, ...(profile.thanksCardCashouts || [])],
    });

    setCashoutMsg(
      `Badhai ho! ${cardsToRedeem.toLocaleString(
        'en-IN'
      )} Thanks Cards (${formatINR(cashAmount)}) aapke ${payoutTarget} par cash transfer request mein credit ho gaye!`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shop And Earn Money As Thanks Card"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border-2 border-emerald-300 overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Top Banner */}
        <div className="bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-500 px-5 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Thanks Card Wallet"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-16 h-14 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shrink-0 p-1 shadow-inner">
              <ThanksCardStackIcon className="w-14 h-11" />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-200">
                <Sparkles className="w-3 h-3" />
                Note Ke Gaddi Jaisa Cash Reward
              </span>
              <h2 className="text-lg sm:text-xl font-black leading-tight mt-0.5">
                Shop And Earn Money As Thanks Card
              </h2>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Wallet Summary Card */}
          <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-emerald-50/70 to-white border-2 border-emerald-200 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Available Thanks Cards
                </p>
                <p className="text-3xl font-black text-navy-900 tabular-nums leading-none mt-1">
                  {wallet.available.toLocaleString('en-IN')}{' '}
                  <span className="text-sm font-bold text-emerald-700">
                    Cards
                  </span>
                </p>
              </div>
              <div className="text-right bg-white rounded-xl border border-emerald-200 px-3.5 py-2 shadow-2xs">
                <p className="text-[10px] font-bold text-slate-500 uppercase">
                  Cash Value (10 Cards = ₹1)
                </p>
                <p className="text-xl font-black text-emerald-700 tabular-nums">
                  ₹{wallet.cashValueInr}
                </p>
              </div>
            </div>

            {/* 2,000 Minimum Conversion Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-navy-900 flex items-center gap-1">
                  {wallet.canConvertCash ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-orange-500" />
                  )}
                  Minimum 2,000 Cards for Cash Convert
                </span>
                <span className="text-emerald-700 tabular-nums">
                  {wallet.progressPercent}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500 transition-all duration-500"
                  style={{ width: `${wallet.progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-slate-600">
                {wallet.canConvertCash
                  ? `Cash Convert Unlocked! Abhi aap ${formatINR(
                      wallet.convertibleCashInr
                    )} cash convert kar sakte hain.`
                  : `${wallet.remainingToUnlock.toLocaleString(
                      'en-IN'
                    )} aur Thanks Cards collect karein (2,000 Cards = ₹200 Cash).`}
              </p>
            </div>
          </div>

          {/* Clear Plan Rules */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-orange-50 border border-orange-200 p-2.5">
              <Coins className="w-4 h-4 text-orange-600 mx-auto mb-1" />
              <p className="text-[11px] font-black text-navy-900">
                ₹100 = 10 Cards
              </p>
              <p className="text-[9px] text-slate-600 font-semibold">
                Har kharidari par
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
              <Banknote className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <p className="text-[11px] font-black text-navy-900">
                10 Cards = ₹1
              </p>
              <p className="text-[9px] text-slate-600 font-semibold">
                Note gaddi value
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-2.5">
              <Wallet className="w-4 h-4 text-indigo-600 mx-auto mb-1" />
              <p className="text-[11px] font-black text-navy-900">
                Min 2,000 Cards
              </p>
              <p className="text-[9px] text-slate-600 font-semibold">
                ₹200 Cash Convert
              </p>
            </div>
          </div>

          {/* Convert to Cash / Shop Action */}
          {cashoutError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700 flex items-center justify-between gap-2">
              <span>{cashoutError}</span>
              {!payoutTarget && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToProfile();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  Link UPI
                </button>
              )}
            </div>
          )}

          {cashoutMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 text-xs font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{cashoutMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleConvertToCash}
              className={`h-11 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                wallet.canConvertCash
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white shadow-md'
                  : 'bg-slate-100 border border-slate-300 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>
                {wallet.canConvertCash
                  ? `Convert ₹${wallet.convertibleCashInr}`
                  : 'Need 2,000 Cards'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onExploreStore();
              }}
              className="h-11 rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 hover:brightness-110 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              <span>Shop &amp; Earn More</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Recent Orders Thanks Card Earnings */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-navy-900">
              <span>Orders Thanks Card Ledger</span>
              <span className="text-emerald-700">
                Total Earned: {wallet.totalEarned} Cards
              </span>
            </div>
            {orders.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Abhi koi order nahi hai — ₹100+ ki pehli shopping par 10+ Thanks Cards turant milenge!
              </p>
            ) : (
              <ul className="space-y-1.5 max-h-28 overflow-y-auto">
                {orders.slice(0, 5).map((ord) => {
                  const earned = calculateThanksCardsEarned(ord.final_paid_amount);
                  return (
                    <li
                      key={ord.id}
                      className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80"
                    >
                      <span className="font-mono font-bold text-navy-900">
                        #{ord.id} · {formatINR(ord.final_paid_amount)}
                      </span>
                      <span className="font-extrabold text-emerald-700">
                        +{earned} Cards (₹{(earned / 10).toFixed(0)})
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
