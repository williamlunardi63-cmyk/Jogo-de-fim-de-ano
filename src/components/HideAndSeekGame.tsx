import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Eye,
  EyeOff,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Square,
  Trash2,
  Trophy,
  Undo2,
  Users,
} from 'lucide-react';
import { HideSeekHiderResult, HideSeekRecord } from '../types/game';
import {
  playHintBell,
  playLavaEnd,
  playPointChime,
  playTapSound,
} from '../utils/sound';

interface HideAndSeekGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveRecord: (record: HideSeekRecord) => void;
  soundEnabled: boolean;
}

type Phase = 'SETUP' | 'HIDING' | 'SEEKING' | 'RESULTS';

interface HiderState {
  name: string;
  found: boolean;
  foundAtSec: number | null;
}

const HIDE_PRESETS = [15, 30, 45, 60];
const LIMIT_PRESETS: Array<{ label: string; value: number }> = [
  { label: 'Livre', value: 0 },
  { label: '3m', value: 3 },
  { label: '5m', value: 5 },
  { label: '10m', value: 10 },
];

function formatTimer(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HideAndSeekGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveRecord,
  soundEnabled,
}: HideAndSeekGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [inputError, setInputError] = useState('');

  const [seekerName, setSeekerName] = useState<string>(playerNames[0] ?? '');
  const [hideSeconds, setHideSeconds] = useState<number>(30);
  const [roundLimitMin, setRoundLimitMin] = useState<number>(5);

  const [hideTimeLeft, setHideTimeLeft] = useState<number>(30);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [hiders, setHiders] = useState<HiderState[]>([]);
  const [lastRecord, setLastRecord] = useState<HideSeekRecord | null>(null);
  const finishedRef = useRef(false);

  // Keep selected seeker valid if player list changes
  useEffect(() => {
    if (playerNames.length === 0) {
      setSeekerName('');
    } else if (!playerNames.includes(seekerName)) {
      setSeekerName(playerNames[0]);
    }
  }, [playerNames, seekerName]);

  const finishRound = (finalHiders: HiderState[], finalElapsed: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const activeSeeker = seekerName || playerNames[0] || 'Procurador';
    const foundCount = finalHiders.filter((h) => h.found).length;
    const seekerPoints = foundCount * 10;

    const hiderResults: HideSeekHiderResult[] = finalHiders.map((h) => {
      const timeSec = h.found && h.foundAtSec !== null ? h.foundAtSec : finalElapsed;
      const minutesHidden = Math.floor(timeSec / 60);
      return {
        name: h.name,
        found: h.found,
        foundAtSec: h.foundAtSec,
        minutesHidden,
        points: minutesHidden * 2,
      };
    });

    const record: HideSeekRecord = {
      id: `hs-${Date.now()}`,
      seekerName: activeSeeker,
      foundCount,
      totalHiders: finalHiders.length,
      seekerPoints,
      durationSec: finalElapsed,
      hiders: hiderResults,
      playedAt: new Date().toISOString(),
    };

    setLastRecord(record);
    setPhase('RESULTS');
    playLavaEnd(soundEnabled);
    onSaveRecord(record);
  };

  // Hiding countdown
  useEffect(() => {
    if (phase !== 'HIDING') return;
    const id = window.setInterval(() => {
      setHideTimeLeft((prev) => {
        if (prev <= 1) {
          playHintBell(soundEnabled);
          setElapsedSec(0);
          setPhase('SEEKING');
          return 0;
        }
        if (prev <= 4) {
          playTapSound(640 + (4 - prev) * 90, soundEnabled);
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, soundEnabled]);

  // Seeking live timer
  useEffect(() => {
    if (phase !== 'SEEKING') return;

    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        // Chime every full minute so everyone knows hiders earned +2 pts!
        if (next > 0 && next % 60 === 0) {
          playPointChime(soundEnabled);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase, soundEnabled]);

  // Finish automatically when reaching round limit
  useEffect(() => {
    if (phase !== 'SEEKING' || roundLimitMin <= 0) return;
    if (elapsedSec >= roundLimitMin * 60) {
      finishRound(hiders, elapsedSec);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, roundLimitMin, elapsedSec]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setInputError('Digite o nome do jogador.');
      return;
    }
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      setInputError('Esse nome já está na lista.');
      return;
    }
    setInputError('');
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const handlePickRandomSeeker = () => {
    if (playerNames.length < 2) return;
    const pool = playerNames.filter((n) => n !== seekerName);
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? playerNames[0];
    setSeekerName(chosen);
    playTapSound(620, soundEnabled);
  };

  const handleStart = () => {
    if (playerNames.length < 2) return;
    const activeSeeker = playerNames.includes(seekerName) ? seekerName : playerNames[0];
    setSeekerName(activeSeeker);
    setHiders(
      playerNames
        .filter((n) => n !== activeSeeker)
        .map((name) => ({ name, found: false, foundAtSec: null }))
    );
    setElapsedSec(0);
    setHideTimeLeft(hideSeconds);
    finishedRef.current = false;
    playTapSound(660, soundEnabled);
    if (hideSeconds > 0) {
      setPhase('HIDING');
    } else {
      playHintBell(soundEnabled);
      setPhase('SEEKING');
    }
  };

  const handleToggleFound = (name: string) => {
    setHiders((prev) => {
      const updated = prev.map((h) => {
        if (h.name !== name) return h;
        if (h.found) {
          playTapSound(360, soundEnabled);
          return { ...h, found: false, foundAtSec: null };
        }
        playPointChime(soundEnabled);
        return { ...h, found: true, foundAtSec: elapsedSec };
      });
      if (updated.length > 0 && updated.every((h) => h.found)) {
        window.setTimeout(() => finishRound(updated, elapsedSec), 320);
      }
      return updated;
    });
  };

  const handleNextRoundRotate = () => {
    if (playerNames.length >= 2) {
      const idx = playerNames.indexOf(seekerName);
      const next = playerNames[(idx + 1) % playerNames.length];
      setSeekerName(next);
    }
    setPhase('SETUP');
  };

  if (phase === 'HIDING') {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section className="rounded-[28px] border border-[#22D3EE]/45 bg-gradient-to-b from-[#083344] via-[#0B192C] to-[#070A11] p-6 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#22D3EE]/20 text-[#67E8F9]">
            <EyeOff className="h-8 w-8" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#67E8F9]">
              Hora de se esconder!
            </p>
            <h1 className="mt-1 text-2xl font-black text-white">
              {seekerName}, feche os olhos!
            </h1>
            <p className="mt-1 text-xs text-[#CBD5E1]">
              Os escondidos têm este tempo para sumir.
            </p>
          </div>

          <div className="font-mono text-7xl sm:text-8xl font-black text-white tabular-nums">
            {hideTimeLeft}s
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                playHintBell(soundEnabled);
                setElapsedSec(0);
                setPhase('SEEKING');
              }}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#22D3EE] text-sm font-extrabold text-[#070A11] cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              Buscar agora
            </button>
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="game-card flex min-h-[52px] items-center justify-center rounded-2xl text-sm font-semibold text-[#F4F6FA] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'SEEKING') {
    const foundCount = hiders.filter((h) => h.found).length;
    const seekerPointsLive = foundCount * 10;
    const completedMinutes = Math.floor(elapsedSec / 60);
    const nextPointIn = 60 - (elapsedSec % 60);
    const limitSec = roundLimitMin > 0 ? roundLimitMin * 60 : 0;
    const remainingSec = limitSec > 0 ? Math.max(0, limitSec - elapsedSec) : null;

    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        {/* Live Timer & Seeker Score */}
        <section className="game-card rounded-[26px] border-[#10B981]/35 p-5 text-center space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#94A3B8]">
            <span>Procurador: <strong className="text-[#FBBF24]">{seekerName}</strong></span>
            <span className="tabular-nums">
              {foundCount}/{hiders.length} achados
            </span>
          </div>

          <div className="font-mono text-6xl font-black tracking-tight text-white tabular-nums">
            {formatTimer(remainingSec !== null ? remainingSec : elapsedSec)}
          </div>

          <p className="text-[11px] font-semibold text-[#94A3B8] tabular-nums">
            {remainingSec !== null ? `Decorrido: ${formatTimer(elapsedSec)} · ` : ''}
            Escondidos já ganharam{' '}
            <strong className="text-[#34D399]">+{completedMinutes * 2} pts</strong> · próximo +2 em{' '}
            <strong className="text-[#F4F6FA]">{nextPointIn}s</strong>
          </p>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="rounded-xl bg-[#F59E0B]/12 px-3 py-2">
              <p className="text-[10px] font-bold uppercase text-[#FDE68A]">Pontos do Procurador</p>
              <p className="font-mono text-xl font-black text-[#FBBF24] tabular-nums">
                {seekerPointsLive} pts
              </p>
            </div>
            <div className="rounded-xl bg-[#10B981]/12 px-3 py-2">
              <p className="text-[10px] font-bold uppercase text-[#A7F3D0]">Por minuto escondido</p>
              <p className="font-mono text-xl font-black text-[#34D399] tabular-nums">
                +2 pts
              </p>
            </div>
          </div>
        </section>

        {/* Hiders List */}
        <section className="game-card rounded-[26px] p-4 sm:p-5 space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Toque em &ldquo;Achei!&rdquo; quando encontrar alguém (+10 pts)
          </p>

          <ul className="space-y-2">
            {hiders.map((h) => {
              const effectiveSec = h.found && h.foundAtSec !== null ? h.foundAtSec : elapsedSec;
              const mins = Math.floor(effectiveSec / 60);
              const pts = mins * 2;
              return (
                <li
                  key={h.name}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                    h.found
                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10'
                      : 'border-white/10 bg-[#070A11]'
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`truncate text-base font-bold ${
                        h.found ? 'text-[#FDE68A]' : 'text-[#F4F6FA]'
                      }`}
                    >
                      {h.name}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {h.found && h.foundAtSec !== null
                        ? `Achado em ${formatTimer(h.foundAtSec)} · ${pts} pts`
                        : `Escondido há ${mins} min · ${pts} pts`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleFound(h.name)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold cursor-pointer transition-transform active:scale-[0.96] ${
                      h.found
                        ? 'border border-white/15 bg-[#101622] text-[#CBD5E1]'
                        : 'bg-[#10B981] text-[#070A11] hover:bg-[#34D399]'
                    }`}
                  >
                    {h.found ? (
                      <>
                        <Undo2 className="h-3.5 w-3.5" />
                        Desfazer
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 stroke-[2.6]" />
                        Achei!
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <button
          type="button"
          onClick={() => finishRound(hiders, elapsedSec)}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E11D48] text-sm font-extrabold text-white cursor-pointer"
        >
          <Square className="h-4 w-4 fill-current" />
          Encerrar rodada e somar pontos
        </button>
      </div>
    );
  }

  if (phase === 'RESULTS' && lastRecord) {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section className="game-card rounded-[28px] border-[#F59E0B]/40 p-6 text-center space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F59E0B]/20 text-[#FBBF24]">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
            Rodada encerrada · {formatTimer(lastRecord.durationSec)}
          </p>
          <h1 className="text-2xl font-black text-white">
            Pontuação do Esconde-Esconde
          </h1>

          <div className="mt-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/12 p-4 text-left flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase text-[#FDE68A]">
                Procurador
              </p>
              <p className="text-lg font-extrabold text-white">{lastRecord.seekerName}</p>
              <p className="text-xs text-[#CBD5E1] tabular-nums">
                Achou {lastRecord.foundCount} de {lastRecord.totalHiders} (× 10 pts)
              </p>
            </div>
            <span className="font-mono text-3xl font-black text-[#FBBF24] tabular-nums">
              +{lastRecord.seekerPoints}
            </span>
          </div>
        </section>

        <section className="game-card rounded-[26px] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#F4F6FA]">
            Escondidos (+2 pts por minuto completo)
          </h2>
          <ul className="divide-y divide-white/8">
            {lastRecord.hiders
              .slice()
              .sort((a, b) => b.points - a.points)
              .map((h) => (
                <li
                  key={h.name}
                  className="flex min-h-[54px] items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#F4F6FA]">{h.name}</p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {h.minutesHidden} min escondido ·{' '}
                      {h.found && h.foundAtSec !== null
                        ? `achado em ${formatTimer(h.foundAtSec)}`
                        : 'não foi achado!'}
                    </p>
                  </div>
                  <span className="font-mono text-lg font-extrabold text-[#34D399] tabular-nums">
                    +{h.points} pts
                  </span>
                </li>
              ))}
          </ul>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleNextRoundRotate}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#10B981] text-sm font-extrabold text-[#070A11] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Próximo procurador
          </button>
          <button
            type="button"
            onClick={() => setPhase('SETUP')}
            className="game-card flex min-h-[54px] items-center justify-center rounded-2xl text-sm font-bold text-[#F4F6FA] cursor-pointer"
          >
            Configurar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
      <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#10B981]/20 text-[#34D399] shrink-0">
            <EyeOff className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#F4F6FA]">Esconde-Esconde</h1>
            <p className="text-xs text-[#94A3B8]">
              Procurador ganha <strong className="text-[#FBBF24]">+10 pts</strong> por achado ·
              Escondidos ganham <strong className="text-[#34D399]">+2 pts</strong> por minuto.
            </p>
          </div>
        </div>

        {/* Add players */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1]">
              <Users className="h-4 w-4 text-[#10B981]" />
              Jogadores ({playerNames.length})
            </span>
          </div>
          <form onSubmit={handleAddName} className="flex gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="Nome do jogador"
              maxLength={24}
              className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-3.5 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#10B981]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-xs font-extrabold text-[#070A11] cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>
          {inputError && <p className="text-xs text-[#FB7185]">{inputError}</p>}
        </div>

        {/* Seeker Picker */}
        <div className="rounded-2xl bg-[#070A11] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#F4F6FA]">Quem vai procurar?</p>
            <button
              type="button"
              disabled={playerNames.length < 2}
              onClick={handlePickRandomSeeker}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#F59E0B]/15 px-2.5 text-[11px] font-bold text-[#FBBF24] disabled:opacity-40 cursor-pointer"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Sortear
            </button>
          </div>

          {playerNames.length === 0 ? (
            <p className="text-xs text-[#64748B]">Adicione pelo menos 2 jogadores para começar.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {playerNames.map((name, idx) => {
                const isSeeker = name === seekerName;
                return (
                  <div
                    key={`${name}-${idx}`}
                    className={`inline-flex items-center rounded-xl border text-xs font-bold overflow-hidden ${
                      isSeeker
                        ? 'border-[#F59E0B] bg-[#F59E0B]/18 text-[#FDE68A]'
                        : 'border-white/10 bg-[#101622] text-[#CBD5E1]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSeekerName(name);
                        playTapSound(520, soundEnabled);
                      }}
                      className="min-h-[38px] px-3 cursor-pointer"
                    >
                      {isSeeker ? `Procurador: ${name}` : name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(idx)}
                      aria-label={`Remover ${name}`}
                      className="min-h-[38px] px-2 text-[#64748B] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Timers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#070A11] p-3.5 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F6FA]">
              <EyeOff className="h-3.5 w-3.5 text-[#22D3EE]" />
              Tempo para esconder
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {HIDE_PRESETS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setHideSeconds(s)}
                  className={`min-h-[38px] rounded-lg font-mono text-xs font-bold cursor-pointer ${
                    hideSeconds === s
                      ? 'bg-[#22D3EE] text-[#070A11]'
                      : 'bg-[#101622] text-[#94A3B8]'
                  }`}
                >
                  {s}s
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#070A11] p-3.5 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F4F6FA]">
              <Clock className="h-3.5 w-3.5 text-[#FBBF24]" />
              Limite da rodada
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {LIMIT_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setRoundLimitMin(p.value)}
                  className={`min-h-[38px] rounded-lg font-mono text-xs font-bold cursor-pointer ${
                    roundLimitMin === p.value
                      ? 'bg-[#F59E0B] text-[#070A11]'
                      : 'bg-[#101622] text-[#94A3B8]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={playerNames.length < 2}
          onClick={handleStart}
          className={`flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl text-base font-black transition-all cursor-pointer ${
            playerNames.length >= 2
              ? 'bg-[#10B981] text-[#070A11] hover:bg-[#34D399] active:scale-[0.98]'
              : 'bg-[#1B2436] text-[#64748B] cursor-not-allowed'
          }`}
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Iniciar Esconde-Esconde</span>
        </button>
      </section>
    </div>
  );
}
