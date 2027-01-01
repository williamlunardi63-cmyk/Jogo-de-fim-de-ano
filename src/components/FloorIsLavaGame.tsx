import { useEffect, useState } from 'react';
import { Bell, BellOff, CloudRain, Flame, Home, Play, Radio, Trees } from 'lucide-react';
import { LavaGlobalConfig } from '../types/game';
import { playTapSound } from '../utils/sound';

interface FloorIsLavaGameProps {
  soundEnabled: boolean;
  globalConfig: LavaGlobalConfig;
  onUpdateGlobalConfig: (partial: Partial<LavaGlobalConfig>) => void;
  onTriggerNow: () => void;
}

type Unit = 'sec' | 'min';

const PRESETS: Array<{ label: string; value: number; unit: Unit }> = [
  { label: '10s', value: 10, unit: 'sec' },
  { label: '20s', value: 20, unit: 'sec' },
  { label: '30s', value: 30, unit: 'sec' },
  { label: '1m', value: 1, unit: 'min' },
  { label: '2m', value: 2, unit: 'min' },
  { label: '5m', value: 5, unit: 'min' },
];

type NotifPermission = 'default' | 'granted' | 'denied' | 'unsupported';

function getNotifPermission(): NotifPermission {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export function FloorIsLavaGame({
  soundEnabled,
  globalConfig,
  onUpdateGlobalConfig,
  onTriggerNow,
}: FloorIsLavaGameProps) {
  const [unit, setUnit] = useState<Unit>(() =>
    globalConfig.durationSec >= 60 && globalConfig.durationSec % 60 === 0 ? 'min' : 'sec'
  );
  const [durationValue, setDurationValue] = useState<string>(() =>
    globalConfig.durationSec >= 60 && globalConfig.durationSec % 60 === 0
      ? String(globalConfig.durationSec / 60)
      : String(globalConfig.durationSec)
  );
  const [notifPerm, setNotifPerm] = useState<NotifPermission>(() => getNotifPermission());
  const [secondsToNextRoll, setSecondsToNextRoll] = useState<number>(60);

  useEffect(() => {
    if (!globalConfig.enabled) return;
    const tick = () => {
      const elapsedMs = Math.max(0, Date.now() - globalConfig.lastCheckedAt);
      const rem = Math.max(0, 60 - Math.floor((elapsedMs % 60000) / 1000));
      setSecondsToNextRoll(rem === 0 ? 60 : rem);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [globalConfig.enabled, globalConfig.lastCheckedAt]);

  const applyDuration = (rawValue: string, nextUnit: Unit) => {
    setDurationValue(rawValue);
    setUnit(nextUnit);
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const rawSec = nextUnit === 'min' ? Math.round(parsed * 60) : Math.round(parsed);
    const clamped = Math.max(5, Math.min(3600, rawSec));
    onUpdateGlobalConfig({ durationSec: clamped });
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setNotifPerm(result);
      playTapSound(result === 'granted' ? 680 : 320, soundEnabled);
    } catch {
      setNotifPerm(getNotifPermission());
    }
  };

  const handleToggleBackground = () => {
    const nextEnabled = !globalConfig.enabled;
    playTapSound(nextEnabled ? 660 : 360, soundEnabled);
    onUpdateGlobalConfig({
      enabled: nextEnabled,
      lastCheckedAt: Date.now(),
    });
  };

  const handleStartManual = () => {
    const parsed = Number(durationValue);
    if (Number.isFinite(parsed) && parsed > 0) {
      const rawSec = unit === 'min' ? Math.round(parsed * 60) : Math.round(parsed);
      const clamped = Math.max(5, Math.min(3600, rawSec));
      if (clamped !== globalConfig.durationSec) {
        onUpdateGlobalConfig({ durationSec: clamped });
      }
    }
    onTriggerNow();
  };

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
      {/* Global Background Auto-Mode Card */}
      <section
        className={`rounded-[26px] border p-5 space-y-3 transition-colors ${
          globalConfig.enabled
            ? 'border-[#F97316]/60 bg-gradient-to-br from-[#7C2D12]/45 via-[#101622] to-[#101622]'
            : 'border-white/10 bg-[#101622]'
        }`}
      >
        <button
          type="button"
          onClick={handleToggleBackground}
          className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl shrink-0 ${
                globalConfig.enabled
                  ? 'bg-[#F97316] text-[#070A11] animate-pulse'
                  : 'bg-white/6 text-[#94A3B8]'
              }`}
            >
              <Radio className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#F4F6FA]">
                Chão de Lava em qualquer tela
              </p>
              <p className="text-[11px] text-[#94A3B8] leading-snug">
                A cada 1 minuto, 20% de chance de acontecer mesmo fora desta tela ou em outro jogo.
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-black ${
              globalConfig.enabled
                ? 'bg-[#F97316] text-[#070A11]'
                : 'bg-white/8 text-[#94A3B8]'
            }`}
          >
            {globalConfig.enabled ? 'ATIVO' : 'OFF'}
          </span>
        </button>

        {globalConfig.enabled && (
          <div className="rounded-xl bg-black/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[#CBD5E1] font-medium">
              Próximo sorteio (20%) em:
            </span>
            <span className="font-mono font-extrabold text-[#FDE047] tabular-nums">
              {String(secondsToNextRoll).padStart(2, '0')}s
            </span>
          </div>
        )}

        {notifPerm === 'default' && (
          <button
            type="button"
            onClick={handleRequestNotifications}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-3 text-xs font-bold text-[#FCD34D] cursor-pointer hover:bg-[#F59E0B]/20"
          >
            <Bell className="h-4 w-4" />
            <span>Permitir notificações em segundo plano</span>
          </button>
        )}

        {notifPerm === 'granted' && (
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#34D399]">
            <Bell className="h-3.5 w-3.5 shrink-0" />
            <span>Notificações ativadas para alertar em segundo plano.</span>
          </div>
        )}

        {notifPerm === 'denied' && (
          <div className="flex items-center gap-2 text-[11px] text-[#94A3B8]">
            <BellOff className="h-3.5 w-3.5 shrink-0" />
            <span>Notificações bloqueadas no navegador — o alerta toca quando o app estiver aberto.</span>
          </div>
        )}

        <p className="text-[10px] leading-relaxed text-[#64748B]">
          Funciona enquanto o app estiver aberto ou em segundo plano. Se o app for totalmente fechado,
          ele confere os minutos que passaram assim que você abrir de novo.
        </p>
      </section>

      {/* Main Config Card */}
      <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EF4444]/18 text-[#FB923C] shrink-0">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#F4F6FA]">Chão de Lava</h1>
            <p className="text-xs text-[#94A3B8]">
              Sem lista de nomes! Escolha o local, o tempo exato e o alarme toca bem alto.
            </p>
          </div>
        </div>

        {/* Place Choice */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              playTapSound(520, soundEnabled);
              onUpdateGlobalConfig({ place: 'inside' });
            }}
            className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border font-bold cursor-pointer ${
              globalConfig.place === 'inside'
                ? 'border-[#F97316] bg-[#F97316]/18 text-[#FDBA74]'
                : 'border-white/10 bg-[#070A11] text-[#94A3B8]'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-sm">Dentro de casa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSound(520, soundEnabled);
              onUpdateGlobalConfig({ place: 'outside' });
            }}
            className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-2xl border font-bold cursor-pointer ${
              globalConfig.place === 'outside'
                ? 'border-[#F97316] bg-[#F97316]/18 text-[#FDBA74]'
                : 'border-white/10 bg-[#070A11] text-[#94A3B8]'
            }`}
          >
            <Trees className="h-5 w-5" />
            <span className="text-sm">Fora de casa</span>
          </button>
        </div>

        {/* Custom Typed Duration + Presets */}
        <div className="rounded-2xl bg-[#070A11] p-4 space-y-3">
          <p className="text-xs font-bold text-[#F4F6FA]">Duração da rodada</p>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              min={1}
              max={600}
              value={durationValue}
              onChange={(e) => applyDuration(e.target.value, unit)}
              aria-label="Tempo personalizado"
              className="min-h-[48px] w-full rounded-xl border border-white/12 bg-[#101622] px-4 font-mono text-lg font-extrabold text-[#F4F6FA] outline-none focus:border-[#F97316] tabular-nums"
            />
            <div className="grid grid-cols-2 rounded-xl bg-[#101622] p-1 shrink-0">
              {(['sec', 'min'] as Unit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => applyDuration(durationValue, u)}
                  className={`min-h-[40px] rounded-lg px-3 text-xs font-bold cursor-pointer ${
                    unit === u ? 'bg-[#F97316] text-[#070A11]' : 'text-[#94A3B8]'
                  }`}
                >
                  {u === 'sec' ? 'seg' : 'min'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyDuration(String(p.value), p.unit)}
                className="min-h-[38px] rounded-lg bg-[#101622] font-mono text-xs font-bold text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Shower Lava Toggle */}
        <button
          type="button"
          onClick={() => {
            playTapSound(520, soundEnabled);
            onUpdateGlobalConfig({ showerEnabled: !globalConfig.showerEnabled });
          }}
          className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left cursor-pointer ${
            globalConfig.showerEnabled
              ? 'border-[#EF4444]/45 bg-[#EF4444]/12'
              : 'border-white/10 bg-[#070A11]'
          }`}
        >
          <div className="flex items-center gap-3">
            <CloudRain
              className={`h-5 w-5 shrink-0 ${
                globalConfig.showerEnabled ? 'text-[#FB7185]' : 'text-[#64748B]'
              }`}
            />
            <div>
              <p className="text-sm font-bold text-[#F4F6FA]">Chuva de Lava</p>
              <p className="text-[11px] text-[#94A3B8]">
                Durante a rodada, a cada 1 min: 20% de chance de alarme rápido!
              </p>
            </div>
          </div>
          <span
            className={`text-xs font-extrabold ${
              globalConfig.showerEnabled ? 'text-[#FB7185]' : 'text-[#64748B]'
            }`}
          >
            {globalConfig.showerEnabled ? 'ATIVADA' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleStartManual}
          className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#EF4444] to-[#F97316] text-lg font-black text-white shadow-[0_14px_30px_-10px_rgba(239,68,68,0.55)] active:scale-[0.98] cursor-pointer"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>ATIVAR LAVA AGORA!</span>
        </button>
      </section>
    </div>
  );
}
