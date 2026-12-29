import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <p className="text-[13px] font-medium text-[var(--accent-income)]">
        Installed as an app on this device.
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-ink)] px-4 py-2.5 text-[13px] font-semibold transition-colors min-h-[44px] whitespace-nowrap"
      >
        <Download className="w-4 h-4" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="flex items-center gap-2 rounded-xl bg-[var(--bg-surface-muted)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] px-4 py-2.5 text-[13px] font-semibold transition-colors min-h-[44px] whitespace-nowrap"
      >
        <Smartphone className="w-4 h-4" />
        <span>{isIOS ? 'Install on iOS' : 'Add to Home Screen'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add to Home Screen guide"
        >
          <div className="w-full max-w-sm rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[17px] font-semibold text-[var(--text-primary)]">
                {isIOS ? 'Install on iPhone / iPad' : 'Install on Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                1. Tap the <strong className="text-[var(--text-primary)]">Share</strong> button in Safari.
                <br />
                2. Scroll down and select{' '}
                <strong className="text-[var(--text-primary)]">Add to Home Screen</strong>.
              </p>
            ) : (
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">
                1. Open the browser menu (<strong className="text-[var(--text-primary)]">⋮</strong>) in Chrome.
                <br />
                2. Tap <strong className="text-[var(--text-primary)]">Install app</strong> or{' '}
                <strong className="text-[var(--text-primary)]">Add to Home screen</strong> for offline access.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] py-2.5 text-[13px] font-semibold min-h-[44px]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
