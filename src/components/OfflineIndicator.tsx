import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-40 mx-auto flex max-w-md items-center gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#1B2436] px-4 py-2.5 text-xs font-medium text-[#FEF3C7] shadow-lg">
      <WifiOff className="h-4 w-4 shrink-0 text-[#F59E0B]" />
      <span>Modo offline — o jogo continua funcionando normalmente.</span>
    </div>
  );
}
