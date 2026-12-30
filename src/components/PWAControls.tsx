import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC<{ variant?: 'inline' | 'banner' }> = ({
  variant = 'inline',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'banner'
            ? 'inline-flex items-center gap-2 rounded-lg bg-[#291B12] px-4 py-2 text-xs font-semibold text-[#FFFBF5] hover:bg-[#3B281B] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-1.5 rounded-lg border border-[#291B12]/20 bg-[#FFFBF5] px-3 py-2 text-xs font-semibold text-[#291B12] hover:bg-[#F7EFE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#291B12]/20 bg-[#FFFBF5] px-3 py-2 text-xs font-semibold text-[#291B12] hover:bg-[#F7EFE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Install App
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-[#FFFBF5] p-6 shadow-xl border border-[#291B12]/10">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold text-[#291B12]">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1 text-[#6B5344] hover:text-[#291B12]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#6B5344]">
                1. Tap the <strong className="text-[#291B12]">Share</strong> icon in Safari.
                <br />
                2. Scroll down and select{' '}
                <strong className="text-[#291B12]">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#D97706] py-2.5 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-1/2 z-[60] -translate-x-1/2 inline-flex items-center gap-2 rounded-lg bg-[#291B12] px-4 py-2 text-xs font-medium text-[#FFFBF5] shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-[#FBBF24]" />
      <span>Offline mode — showing cached menu</span>
    </div>
  );
};
