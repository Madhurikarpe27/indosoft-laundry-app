import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';

export const PWAInstallButton: React.FC<{ lang: Language; compact?: boolean }> = ({
  lang,
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#EAF4F5] text-[#0B5D6B] hover:bg-[#d8ecef] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs min-h-[36px]' : 'w-full px-3 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{lang === 'mr' ? 'अ‍ॅप इन्स्टॉल करा' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'px-2.5 py-1.5 text-xs min-h-[36px]' : 'w-full px-3 py-2.5 text-sm min-h-[44px]'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{lang === 'mr' ? 'फोनवर सेव्ह करा' : 'Add to Home'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold text-[#0F1B2D]">
                  {lang === 'mr' ? 'iPhone / iPad वर इन्स्टॉल करा' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#526071]">
                {lang === 'mr'
                  ? '१. Safari मधील Share बटनावर टॅप करा.\n२. खाली स्क्रोल करून "Add to Home Screen" निवडा.'
                  : '1. Tap the Share button in the Safari toolbar.\n2. Scroll down and tap "Add to Home Screen".'}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0B5D6B] py-2.5 text-sm font-medium text-white hover:bg-[#084752] min-h-[44px] cursor-pointer"
              >
                {lang === 'mr' ? 'बंद करा' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 right-4 lg:right-auto z-50 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg no-print">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'mr'
          ? 'ऑफलाइन मोड — डेटा फोनमध्ये सुरक्षित सेव्ह होत आहे.'
          : 'Offline mode — Changes are saved locally on this device.'}
      </span>
    </div>
  );
};
