import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallClick: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallClick,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-navy-900 via-indigo-900 to-orange-600 p-5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/icon.svg"
              alt="HomeShop App Icon"
              className="w-12 h-12 rounded-2xl shadow-lg border border-white/30 bg-navy-900 shrink-0"
            />
            <div>
              <h3 className="text-base font-extrabold tracking-tight">
                HomeShop Mobile App
              </h3>
              <p className="text-xs text-white/85">
                Add colorful app icon to your phone screen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install guide"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {isInstalled ? (
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                HomeShop is running in App mode! Your colorful icon is ready on
                your home screen.
              </span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={onInstallClick}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Download className="w-4 h-4" />
              <span>Add HomeShop Icon to Home Screen</span>
            </button>
          ) : null}

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-navy-900 uppercase tracking-wider">
              <Smartphone className="w-4 h-4 text-orange-600" />
              <span>
                {isIOS
                  ? 'iPhone / iPad Safari Steps'
                  : 'Android Chrome / Mobile Screen Icon'}
              </span>
            </div>
            {isIOS ? (
              <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
                <li>
                  Tap the <strong className="text-navy-900 inline-flex items-center gap-1">Share <Share className="w-3 h-3" /></strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-navy-900">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-navy-900">Add</strong> — the
                  colorful HomeShop icon stays on your screen permanently.
                </li>
              </ol>
            ) : (
              <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4">
                <li>
                  Open the browser menu (<strong className="text-navy-900">⋮</strong>{' '}
                  top-right in Chrome).
                </li>
                <li>
                  Tap{' '}
                  <strong className="text-navy-900">
                    Install app / Add to Home screen
                  </strong>
                  .
                </li>
                <li>
                  The colorful HomeShop icon will appear directly on your phone
                  screen.
                </li>
              </ol>
            )}
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
              <ExternalLink className="w-3.5 h-3.5 text-indigo-600" />
              <span>GitHub Android APK Auto-Build</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pushing to GitHub automatically triggers the{' '}
              <strong className="text-navy-900">Build HomeShop Android APK</strong>{' '}
              workflow in the repository&apos;s{' '}
              <strong className="text-navy-900">Actions</strong> tab and builds{' '}
              <span className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-indigo-200">
                HomeShop-App.apk
              </span>{' '}
              with this colorful launcher icon.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-navy-950 transition cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 via-rose-500 to-indigo-700 hover:brightness-110 px-2.5 sm:px-3 py-2 text-xs font-bold text-white shadow-xs transition whitespace-nowrap shrink-0 cursor-pointer"
        title="Add HomeShop app icon to mobile screen"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">
          {isIOS ? 'Add App Icon' : 'Install App'}
        </span>
        <span className="sm:hidden">App</span>
      </button>

      <InstallGuideModal
        isOpen={showGuide}
        onClose={() => setShowGuide(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallClick={install}
      />
    </>
  );
};

interface FloatingMobileAppIconProps {
  onGoHome: () => void;
}

export const FloatingMobileAppIcon: React.FC<FloatingMobileAppIconProps> = ({
  onGoHome,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  const handleTap = async () => {
    onGoHome();
    if (isInstallable) {
      await install();
      return;
    }
    setShowModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTap}
        aria-label="HomeShop App Icon — Add to Home Screen"
        title="HomeShop App Icon — Install on Mobile Screen"
        className="fixed bottom-20 right-3.5 z-30 lg:bottom-6 lg:right-6 group flex flex-col items-center cursor-pointer focus:outline-none"
      >
        <div className="relative p-0.5 rounded-2xl bg-gradient-to-tr from-orange-500 via-pink-500 to-cyan-400 shadow-lg group-hover:scale-105 transition-transform">
          <img
            src="/icon.svg"
            alt="HomeShop App"
            className="w-12 h-12 rounded-[14px] block bg-navy-900"
          />
          {!isInstalled && (
            <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-md bg-navy-900 text-white text-[9px] font-extrabold tracking-wide border border-white shadow-xs">
              APP
            </span>
          )}
        </div>
      </button>

      <InstallGuideModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallClick={install}
      />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-3.5 lg:bottom-6 lg:left-6 z-40 flex items-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Cached catalog active</span>
    </div>
  );
};
