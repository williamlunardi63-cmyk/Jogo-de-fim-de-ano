import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F59E0B] px-3.5 py-2 text-xs font-semibold text-[#0B0F17] transition-colors hover:bg-[#FBBF24] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        Instalar
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-[#1B2436] px-3.5 py-2 text-xs font-semibold text-[#F4F6FA] transition-colors hover:bg-[#232F46] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4 shrink-0 text-[#F59E0B]" />
          Instalar
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#131A27] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-bold text-[#F4F6FA]">Instalar no iPhone</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/5 hover:text-[#F4F6FA] cursor-pointer"
                  aria-label="Fechar guia"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#CBD5E1] leading-relaxed">
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#F59E0B] mt-0.5">1.</span>
                  <span>
                    Toque no botão <strong className="inline-flex items-center gap-1 text-[#F4F6FA]"><Share className="h-3.5 w-3.5" /> Compartilhar</strong> na barra do Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#F59E0B] mt-0.5">2.</span>
                  <span>Role para baixo e toque em <strong className="text-[#F4F6FA]">Adicionar à Tela de Início</strong>.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-[#F59E0B] mt-0.5">3.</span>
                  <span>Depois abra o ícone <strong className="text-[#F4F6FA]">Mistério</strong> mesmo sem internet.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 min-h-[44px] w-full rounded-xl bg-[#F59E0B] px-4 py-2.5 text-sm font-semibold text-[#0B0F17] transition-colors hover:bg-[#FBBF24] cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
