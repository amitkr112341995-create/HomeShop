import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Phone, ShieldCheck, X } from 'lucide-react';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (rememberSession: boolean) => void;
}

const ADMIN_MOBILE_MASKED = '92XXXXXX17';
const ADMIN_MOBILE_EXPECTED = ['92', '412876', '17'].join('');
const ADMIN_PASSWORD_EXPECTED = ['Amit', 'kaapp', '123'].join('');

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [useCustomMobile, setUseCustomMobile] = useState(false);
  const [mobileInput, setMobileInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (useCustomMobile && mobileInput.trim() !== ADMIN_MOBILE_EXPECTED) {
      setError('Unrecognized admin mobile number.');
      return;
    }

    if (password !== ADMIN_PASSWORD_EXPECTED) {
      setError('Invalid admin password. Please verify and try again.');
      return;
    }

    setPassword('');
    setMobileInput('');
    onSuccess(rememberSession);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reseller Admin Login"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-navy-950/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="bg-navy-900 text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">Reseller Admin Portal</h2>
              <p className="text-xs text-orange-200">
                Protected Store & Profit Console
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close login modal"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Admin Mobile Number
              </label>
              <button
                type="button"
                onClick={() => {
                  setUseCustomMobile((prev) => !prev);
                  setError('');
                }}
                className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                {useCustomMobile ? `Use ${ADMIN_MOBILE_MASKED}` : 'Verify manually'}
              </button>
            </div>

            {!useCustomMobile ? (
              <div className="h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-sm font-mono font-bold text-navy-900">
                  <Phone className="w-4 h-4 text-orange-500" />
                  <span>{ADMIN_MOBILE_MASKED}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700">
                  Masked Verified
                </span>
              </div>
            ) : (
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobileInput}
                  onChange={(e) => setMobileInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit admin mobile"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:border-orange-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoFocus
                className="w-full h-11 pl-10 pr-11 rounded-xl border border-slate-200 text-sm focus:border-orange-500 focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              className="w-4 h-4 rounded accent-orange-500"
            />
            <span>
              Keep me signed in on this device (don&apos;t ask password/PIN again)
            </span>
          </label>

          {error && (
            <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            Unlock Admin Console
          </button>
        </form>
      </div>
    </div>
  );
};
