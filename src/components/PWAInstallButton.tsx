import { useState } from 'react';
import { DEVELOPER_CONFIG } from '../config/developer';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.origin + window.location.pathname;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${DEVELOPER_CONFIG.appName} — ${DEVELOPER_CONFIG.subtitle}`,
          text: `Play ${DEVELOPER_CONFIG.appName}, an open-world 3D driving & mission game by ${DEVELOPER_CONFIG.developerName}.`,
          url: shareUrl,
        });
        return;
      } catch {
        // User dismissed native share sheet; fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted iframe
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className={`min-h-[40px] rounded-lg bg-[#151c2c]/90 hover:bg-[#222d44] border border-amber-300/40 text-amber-200 font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              compact ? 'px-3 text-xs' : 'px-4 text-xs sm:text-sm'
            }`}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            Install App
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className={`min-h-[40px] rounded-lg bg-[#151c2c]/90 hover:bg-[#222d44] border border-amber-300/40 text-amber-200 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              compact ? 'px-3 text-xs' : 'px-4 text-xs sm:text-sm'
            }`}
          >
            Install on iOS
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleShare()}
          className={`min-h-[40px] rounded-lg bg-[#151c2c]/90 hover:bg-[#222d44] border border-white/15 text-slate-100 font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
            compact ? 'px-3 text-xs' : 'px-3.5 text-xs sm:text-sm'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
          </svg>
          {copied ? 'Link Copied' : 'Share Game'}
        </button>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c14]/82 p-4 pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#131926] border border-amber-200/25 p-6 shadow-2xl">
            <h3 id="ios-install-title" className="font-display text-2xl font-bold uppercase text-amber-300">
              Install {DEVELOPER_CONFIG.appName} on iOS
            </h3>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed">
              1. Tap the <strong>Share</strong> icon in the Safari toolbar.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
              <br />
              3. Launch {DEVELOPER_CONFIG.appName} full-screen anytime, even offline.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#ff4d6d] hover:bg-[#ff6280] text-white font-semibold text-sm cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
