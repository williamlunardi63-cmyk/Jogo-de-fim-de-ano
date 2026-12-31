import { useEffect, useRef, useState } from 'react';
import { Play, Plus, Trash2, Trophy, RotateCcw, ArrowRight, Disc3, Hand } from 'lucide-react';
import { SimonScoreRecord } from '../types/game';
import { playSimonError, playSimonTone, playVictorySound } from '../utils/sound';
import { LivePointerState, PlaybackArc, SimonTrailCanvas } from './SimonTrailCanvas';

interface SimonGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  leaderboard: SimonScoreRecord[];
  onSaveScores: (entries: SimonScoreRecord[]) => void;
  soundEnabled: boolean;
}

type SimonPhase = 'SETUP' | 'PLAYING' | 'TURN_END' | 'RESULTS';
type SimonMode = 'classic' | 'mixed' | 'drag';

type SimonStep = { kind: 'tap'; pad: number } | { kind: 'drag'; pads: number[] };

const PADS = [
  { id: 0, label: 'Verde', cx: 26, cy: 26 },
  { id: 1, label: 'Vermelho', cx: 74, cy: 26 },
  { id: 2, label: 'Amarelo', cx: 26, cy: 74 },
  { id: 3, label: 'Azul', cx: 74, cy: 74 },
];

// Adjacent edges in 2x2 grid (0=TL, 1=TR, 2=BL, 3=BR)
const ADJACENT: Record<number, number[]> = {
  0: [1, 2],
  1: [0, 3],
  2: [0, 3],
  3: [1, 2],
};

function generateDragPath(length: number): number[] {
  const start = Math.floor(Math.random() * 4);
  const path = [start];
  while (path.length < length) {
    const last = path[path.length - 1];
    const neighbors = ADJACENT[last].filter((n) => !path.includes(n));
    if (neighbors.length === 0) break;
    path.push(neighbors[Math.floor(Math.random() * neighbors.length)]);
  }
  return path;
}

function generateStep(mode: SimonMode, roundNumber: number): SimonStep {
  if (mode === 'classic') {
    return { kind: 'tap', pad: Math.floor(Math.random() * 4) };
  }
  if (mode === 'drag') {
    const len = roundNumber >= 7 ? 4 : roundNumber >= 4 ? 3 : Math.random() < 0.35 ? 3 : 2;
    return { kind: 'drag', pads: generateDragPath(len) };
  }
  // mixed mode: mix crisp taps and exciting 2-3 (or full 4!) pad drags
  const dragChance = roundNumber === 1 ? 0.3 : 0.52;
  if (Math.random() < dragChance) {
    const roll = Math.random();
    const len = roll > 0.85 && roundNumber >= 3 ? 4 : roll > 0.5 ? 3 : 2;
    return { kind: 'drag', pads: generateDragPath(len) };
  }
  return { kind: 'tap', pad: Math.floor(Math.random() * 4) };
}

function describeStep(step: SimonStep): string {
  if (step.kind === 'tap') {
    return `Toque: ${PADS[step.pad].label}`;
  }
  if (step.pads.length === 4) {
    return `Arraste tudo: ${step.pads.map((p) => PADS[p].label[0]).join(' → ')}`;
  }
  return `Arraste: ${step.pads.map((p) => PADS[p].label).join(' → ')}`;
}

export function SimonGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  leaderboard,
  onSaveScores,
  soundEnabled,
}: SimonGameProps) {
  const [phase, setPhase] = useState<SimonPhase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [maxRounds, setMaxRounds] = useState<number>(0);
  const [mode, setMode] = useState<SimonMode>('mixed');

  const [turnIndex, setTurnIndex] = useState(0);
  const [matchScores, setMatchScores] = useState<
    Array<{ name: string; score: number; roundsCleared: number; finishedAll: boolean }>
  >([]);

  const [sequence, setSequence] = useState<SimonStep[]>([]);
  const [inputStep, setInputStep] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [playbackArc, setPlaybackArc] = useState<PlaybackArc | null>(null);
  const [dragPath, setDragPath] = useState<number[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPlayback, setIsPlayback] = useState(false);
  const [currentScore, setCurrentScore] = useState(0);
  const [roundsCleared, setRoundsCleared] = useState(0);
  const [turnReason, setTurnReason] = useState<'error' | 'completed'>('error');
  const [statusText, setStatusText] = useState<string>('');
  const [bonusFlash, setBonusFlash] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const dragPathRef = useRef<number[]>([]);
  const draggingRef = useRef(false);
  const discRef = useRef<HTMLDivElement | null>(null);
  const arcIdRef = useRef(0);
  const pointerRef = useRef<LivePointerState>({
    active: false,
    x: 0.5,
    y: 0.5,
    padId: 0,
    burstSeq: 0,
  });

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const playSequence = (seq: SimonStep[]) => {
    clearTimers();
    setIsPlayback(true);
    setActivePad(null);
    setPlaybackArc(null);
    setDragPath([]);
    dragPathRef.current = [];
    pointerRef.current.active = false;

    let cursor = 340;
    const tapDur = Math.max(250, 390 - seq.length * 10);
    const gap = Math.max(170, 260 - seq.length * 6);

    seq.forEach((step) => {
      if (step.kind === 'tap') {
        const startAt = cursor;
        schedule(() => {
          setStatusText(`Toque: ${PADS[step.pad].label}`);
          arcIdRef.current += 1;
          setPlaybackArc({
            id: arcIdRef.current,
            pads: [step.pad],
            leadInMs: tapDur,
            stepDurationMs: 0,
            startedAt: performance.now(),
          });
          setActivePad(step.pad);
          playSimonTone(step.pad, tapDur, soundEnabled);
        }, startAt);
        schedule(() => setActivePad(null), startAt + tapDur);
        cursor += tapDur + gap;
      } else {
        const stepLabel = describeStep(step);
        const leadInMs = 190;
        const stepDurationMs = 340;
        const noteDur = 260;
        const startAt = cursor;
        schedule(() => {
          setStatusText(stepLabel);
          arcIdRef.current += 1;
          setPlaybackArc({
            id: arcIdRef.current,
            pads: step.pads,
            leadInMs,
            stepDurationMs,
            startedAt: performance.now(),
          });
        }, startAt);
        step.pads.forEach((p, idx) => {
          const noteAt = startAt + (idx === 0 ? 0 : leadInMs + idx * stepDurationMs - 20);
          schedule(() => {
            setActivePad(p);
            playSimonTone(p, noteDur, soundEnabled);
          }, noteAt);
        });
        const totalSlide = leadInMs + Math.max(0, step.pads.length - 1) * stepDurationMs + 260;
        schedule(() => {
          setActivePad(null);
        }, startAt + totalSlide);
        cursor += totalSlide + gap + 60;
      }
    });

    schedule(() => {
      setIsPlayback(false);
      setPlaybackArc(null);
      setStatusText('');
    }, cursor + 80);
  };

  const activePlayers = playerNames.length > 0 ? playerNames : ['Jogador 1'];
  const currentPlayerName = activePlayers[turnIndex] ?? 'Jogador 1';

  const startTurn = (idx: number) => {
    clearTimers();
    setTurnIndex(idx);
    setCurrentScore(0);
    setRoundsCleared(0);
    setInputStep(0);
    setBonusFlash(null);
    setDragPath([]);
    dragPathRef.current = [];
    const firstSeq = [generateStep(mode, 1)];
    setSequence(firstSeq);
    setPhase('PLAYING');
    playSequence(firstSeq);
  };

  const handleStartMatch = () => {
    setMatchScores([]);
    startTurn(0);
  };

  const finishTurn = (finalScore: number, cleared: number, reason: 'error' | 'completed') => {
    clearTimers();
    setIsPlayback(false);
    setActivePad(null);
    setPlaybackArc(null);
    setDragPath([]);
    dragPathRef.current = [];
    draggingRef.current = false;
    pointerRef.current.active = false;
    setIsDragging(false);
    setTurnReason(reason);

    const nextScores = [
      ...matchScores,
      {
        name: currentPlayerName,
        score: finalScore,
        roundsCleared: cleared,
        finishedAll: reason === 'completed',
      },
    ];
    setMatchScores(nextScores);

    if (reason === 'completed') {
      playVictorySound('citizens', soundEnabled);
    } else {
      playSimonError(soundEnabled);
    }

    setPhase('TURN_END');
  };

  const advanceAfterCorrectStep = (bonusPoints: number) => {
    const nextStep = inputStep + 1;
    const isRoundComplete = nextStep >= sequence.length;

    if (!isRoundComplete) {
      setInputStep(nextStep);
      setCurrentScore((s) => s + bonusPoints);
      return;
    }

    const gained = 100 + bonusPoints;
    const nextScore = currentScore + gained;
    const nextCleared = roundsCleared + 1;
    setCurrentScore(nextScore);
    setRoundsCleared(nextCleared);
    setInputStep(0);
    setBonusFlash(`+100 +${bonusPoints} · Rodada ${nextCleared}!`);
    schedule(() => setBonusFlash(null), 900);

    if (maxRounds > 0 && nextCleared >= maxRounds) {
      schedule(() => finishTurn(nextScore, nextCleared, 'completed'), 550);
      return;
    }

    const nextSeq = [...sequence, generateStep(mode, nextCleared + 1)];
    setSequence(nextSeq);
    schedule(() => playSequence(nextSeq), 700);
  };

  const getPadFromPoint = (clientX: number, clientY: number): number | null => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const padEl = el.closest('[data-pad-id]') as HTMLElement | null;
    if (!padEl) return null;
    const id = Number(padEl.dataset.padId);
    return Number.isNaN(id) ? null : id;
  };

  const updateLivePointer = (clientX: number, clientY: number, padId: number, burst: boolean) => {
    const disc = discRef.current;
    if (!disc) return;
    const rect = disc.getBoundingClientRect();
    let nx = (clientX - rect.left) / Math.max(1, rect.width);
    let ny = (clientY - rect.top) / Math.max(1, rect.height);
    // Keep the glowing orb cleanly within the circular rim
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.44) {
      nx = 0.5 + (dx / dist) * 0.44;
      ny = 0.5 + (dy / dist) * 0.44;
    }
    pointerRef.current.active = true;
    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
    pointerRef.current.padId = padId;
    if (burst) {
      pointerRef.current.burstSeq += 1;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'PLAYING' || isPlayback) return;
    const padId = getPadFromPoint(e.clientX, e.clientY);
    if (padId === null) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    dragPathRef.current = [padId];
    setDragPath([padId]);
    setActivePad(padId);
    updateLivePointer(e.clientX, e.clientY, padId, true);
    playSimonTone(padId, 210, soundEnabled);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || phase !== 'PLAYING' || isPlayback) return;
    const padId = getPadFromPoint(e.clientX, e.clientY);
    const current = dragPathRef.current;
    const lastPad = current[current.length - 1] ?? 0;

    if (padId !== null && lastPad !== padId) {
      const updated = [...current, padId];
      dragPathRef.current = updated;
      setDragPath(updated);
      setActivePad(padId);
      updateLivePointer(e.clientX, e.clientY, padId, true);
      playSimonTone(padId, 190, soundEnabled);
    } else {
      updateLivePointer(e.clientX, e.clientY, padId ?? lastPad, false);
    }
  };

  const handlePointerEnd = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    pointerRef.current.active = false;
    setIsDragging(false);

    const path = [...dragPathRef.current];
    dragPathRef.current = [];
    setDragPath([]);
    schedule(() => setActivePad(null), 160);

    if (path.length === 0 || phase !== 'PLAYING' || isPlayback) return;

    const expected = sequence[inputStep];
    if (!expected) return;

    if (expected.kind === 'tap') {
      if (path.length === 1 && path[0] === expected.pad) {
        advanceAfterCorrectStep(5);
      } else {
        finishTurn(currentScore, roundsCleared, 'error');
      }
      return;
    }

    // Drag step validation: must match the exact dragged pad sequence
    const matches =
      path.length === expected.pads.length &&
      expected.pads.every((p, idx) => path[idx] === p);

    if (matches) {
      advanceAfterCorrectStep(15); // +15 bonus for nailing a drag combo!
    } else {
      finishTurn(currentScore, roundsCleared, 'error');
    }
  };

  const handleNextPlayerOrResults = () => {
    if (turnIndex + 1 < activePlayers.length) {
      startTurn(turnIndex + 1);
    } else {
      const now = new Date().toISOString();
      const newRecords: SimonScoreRecord[] = matchScores.map((m, idx) => ({
        id: `sim-${Date.now()}-${idx}`,
        name: m.name,
        score: m.score,
        roundsCleared: m.roundsCleared,
        mode,
        playedAt: now,
      }));
      onSaveScores(newRecords);
      setPhase('RESULTS');
    }
  };

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const sortedMatch = [...matchScores].sort((a, b) => b.score - a.score);
  const topRecord = leaderboard[0] ?? null;

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F59E0B]/15 text-[#FBBF24] shrink-0">
              <Disc3 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Disco de Sons
              </h1>
              <p className="text-xs text-[#94A3B8]">
                +100 pts por rodada · +5 toque · +15 combo arrastando.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Players */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F4F6FA]">Ordem de jogadores</h2>
                <span className="text-xs text-[#94A3B8] tabular-nums">
                  {playerNames.length} {playerNames.length === 1 ? 'pessoa' : 'pessoas'}
                </span>
              </div>

              <form onSubmit={handleAddName} className="flex gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Adicionar nome"
                  maxLength={24}
                  className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#F59E0B]/70"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 text-sm font-semibold text-[#070A11] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </form>

              {playerNames.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 py-5 text-center text-xs text-[#94A3B8]">
                  Jogue sozinho ou adicione nomes para competir por turnos.
                </p>
              ) : (
                <ul className="divide-y divide-white/8">
                  {playerNames.map((n, idx) => (
                    <li key={`${n}-${idx}`} className="flex min-h-[44px] items-center justify-between">
                      <span className="text-sm font-medium text-[#F4F6FA]">
                        <span className="font-mono text-xs text-[#64748B] mr-2.5 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {n}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemovePlayer(idx)}
                        aria-label={`Remover ${n}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Settings */}
            <div className="space-y-3.5 lg:col-span-5">
              <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FA]">
                  <Hand className="h-4 w-4 text-[#FBBF24]" />
                  Dinâmica de toque
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'mixed', label: 'Misto' },
                      { id: 'drag', label: 'Arrastar' },
                      { id: 'classic', label: 'Clássico' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        mode === opt.id
                          ? 'bg-[#F59E0B] text-[#070A11]'
                          : 'bg-[#101622] text-[#94A3B8] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#94A3B8]">
                  {mode === 'mixed'
                    ? 'Alterna toques rápidos e combos de segurar e arrastar entre as cores.'
                    : mode === 'drag'
                      ? 'Todas as jogadas pedem para segurar e arrastar pelas teclas acesas.'
                      : 'Modo tradicional: apenas toque na cor que acender.'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
                <span className="text-sm font-semibold text-[#F4F6FA]">Limite de rodadas</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { value: 0, label: 'Livre' },
                    { value: 5, label: '5' },
                    { value: 8, label: '8' },
                    { value: 10, label: '10' },
                    { value: 15, label: '15' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMaxRounds(opt.value)}
                      className={`min-h-[38px] rounded-xl font-mono text-xs font-semibold cursor-pointer ${
                        maxRounds === opt.value
                          ? 'bg-[#F59E0B] text-[#070A11]'
                          : 'bg-[#101622] text-[#94A3B8] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {topRecord && (
                <div className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#FBBF24]">
                    <Trophy className="h-4 w-4" />
                    <span>Recorde atual</span>
                  </div>
                  <p className="mt-0.5 text-base font-extrabold text-[#F4F6FA] tabular-nums">
                    {topRecord.name} · {topRecord.score} pts
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleStartMatch}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-extrabold text-[#070A11] shadow-[0_12px_28px_-10px_rgba(245,158,11,0.5)] active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Começar</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'PLAYING') {
    const currentExpected = sequence[inputStep];
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-5.5rem)] w-full max-w-xl flex-col items-center justify-between py-1">
        <div className="w-full flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#101622]/90 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#94A3B8]">Vez de</p>
            <h2 className="truncate text-lg font-extrabold text-[#F4F6FA]">{currentPlayerName}</h2>
          </div>
          <div className="text-right tabular-nums shrink-0">
            <p className="font-mono text-2xl font-extrabold text-[#FBBF24] leading-none">{currentScore}</p>
            <p className="mt-1 text-[11px] text-[#94A3B8]">
              Passo {inputStep + 1}/{sequence.length}
            </p>
          </div>
        </div>

        {/* Live Action Cue */}
        <div className="py-2 text-center min-h-[44px] flex flex-col items-center justify-center">
          <p
            className={`text-sm font-extrabold transition-colors ${
              bonusFlash
                ? 'text-[#34D399]'
                : isPlayback
                  ? 'text-[#FBBF24]'
                  : 'text-[#F4F6FA]'
            }`}
          >
            {bonusFlash
              ? bonusFlash
              : isPlayback
                ? statusText || 'Observe a sequência...'
                : isDragging
                  ? dragPath.map((p) => PADS[p].label).join(' → ')
                  : currentExpected?.kind === 'drag'
                    ? 'Segure e arraste pelas cores!'
                    : 'Sua vez — toque ou arraste!'}
          </p>
        </div>

        {/* Physical 3D Disc with Pointer Drag Tracking & 60fps Glowing Comet Orb */}
        <div
          ref={discRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="relative my-auto aspect-square w-[min(94vw,calc(100dvh-16rem),480px)] touch-none select-none rounded-full bg-gradient-to-b from-[#2A354A] via-[#131A27] to-[#090D16] p-3 sm:p-4 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.9),inset_0_2px_4px_rgba(255,255,255,0.12)]"
        >
          <div className="grid h-full w-full grid-cols-2 gap-3 sm:gap-3.5 rounded-full bg-[#070A11] p-2.5 sm:p-3 shadow-inner">
            {PADS.map((pad, idx) => {
              const isLit = activePad === pad.id || dragPath.includes(pad.id);
              const corners = [
                'rounded-tl-full rounded-tr-xl rounded-bl-xl rounded-br-lg',
                'rounded-tr-full rounded-tl-xl rounded-br-xl rounded-bl-lg',
                'rounded-bl-full rounded-br-xl rounded-tl-xl rounded-tr-lg',
                'rounded-br-full rounded-bl-xl rounded-tr-xl rounded-tl-lg',
              ][idx];
              const litStyles = [
                'from-[#6EE7B7] via-[#10B981] to-[#059669] shadow-[0_0_46px_rgba(52,211,153,0.95),inset_0_4px_14px_rgba(255,255,255,0.55)] scale-[1.03] z-10',
                'from-[#FDA4AF] via-[#F43F5E] to-[#E11D48] shadow-[0_0_46px_rgba(251,113,133,0.95),inset_0_4px_14px_rgba(255,255,255,0.55)] scale-[1.03] z-10',
                'from-[#FDE68A] via-[#FBBF24] to-[#D97706] shadow-[0_0_46px_rgba(251,191,36,0.95),inset_0_4px_14px_rgba(255,255,255,0.55)] scale-[1.03] z-10',
                'from-[#7DD3FC] via-[#38BDF8] to-[#0284C7] shadow-[0_0_46px_rgba(56,189,248,0.95),inset_0_4px_14px_rgba(255,255,255,0.55)] scale-[1.03] z-10',
              ][idx];
              const idleStyles = [
                'from-[#059669]/80 to-[#064E3B] shadow-[inset_0_2px_10px_rgba(255,255,255,0.14),inset_0_-8px_16px_rgba(0,0,0,0.45)]',
                'from-[#E11D48]/80 to-[#881337] shadow-[inset_0_2px_10px_rgba(255,255,255,0.14),inset_0_-8px_16px_rgba(0,0,0,0.45)]',
                'from-[#D97706]/80 to-[#78350F] shadow-[inset_0_2px_10px_rgba(255,255,255,0.14),inset_0_-8px_16px_rgba(0,0,0,0.45)]',
                'from-[#0284C7]/80 to-[#0C4A6E] shadow-[inset_0_2px_10px_rgba(255,255,255,0.14),inset_0_-8px_16px_rgba(0,0,0,0.45)]',
              ][idx];

              return (
                <div
                  key={pad.id}
                  data-pad-id={pad.id}
                  className={`relative overflow-hidden bg-gradient-to-b transition-all duration-150 ${corners} ${
                    isLit ? litStyles : idleStyles
                  } ${isPlayback ? 'cursor-default' : 'cursor-pointer'}`}
                />
              );
            })}
          </div>

          {/* 60fps Luminous Comet Orb, Tapered Trail & Sparks */}
          <SimonTrailCanvas playbackArc={playbackArc} pointerRef={pointerRef} />

          {/* Brushed Center Console Hub */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 flex h-[88px] w-[88px] sm:h-[112px] sm:w-[112px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-4 border-[#1F2937] bg-gradient-to-b from-[#172032] to-[#070A11] shadow-[0_8px_24px_rgba(0,0,0,0.85)]">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#F4F6FA] tabular-nums leading-none">
              {sequence.length}
            </span>
            <span className="mt-1 text-[9px] sm:text-[10px] font-bold tracking-wider text-[#94A3B8]">
              RODADA
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            clearTimers();
            setPhase('SETUP');
          }}
          className="mt-2 min-h-[44px] text-xs font-medium text-[#64748B] hover:text-[#F4F6FA] cursor-pointer"
        >
          Encerrar partida
        </button>
      </div>
    );
  }

  if (phase === 'TURN_END') {
    const isLast = turnIndex + 1 >= activePlayers.length;
    const lastEntry = matchScores[matchScores.length - 1];
    const nextName = activePlayers[turnIndex + 1];

    return (
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-md flex-col items-center justify-center py-8 text-center">
        <p className="text-xs font-semibold text-[#FBBF24]">
          {turnReason === 'completed' ? 'Sequência máxima concluída!' : 'Fim da vez'}
        </p>
        <h2 className="mt-2 text-3xl font-extrabold text-[#F4F6FA]">{currentPlayerName}</h2>
        <p className="mt-4 font-mono text-5xl font-bold text-[#34D399] tabular-nums">
          {lastEntry?.score ?? 0}
        </p>
        <p className="mt-1 text-sm text-[#94A3B8] tabular-nums">
          pontos · {lastEntry?.roundsCleared ?? 0}{' '}
          {(lastEntry?.roundsCleared ?? 0) === 1 ? 'rodada completa' : 'rodadas completas'}
        </p>

        <button
          type="button"
          onClick={handleNextPlayerOrResults}
          className="mt-8 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 text-base font-extrabold text-[#070A11] cursor-pointer"
        >
          <span>{isLast ? 'Ver ranking final' : `Passar para ${nextName}`}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
      <section className="game-card rounded-[26px] border-[#F59E0B]/40 p-6 text-center">
        <Trophy className="mx-auto h-10 w-10 text-[#F59E0B]" />
        <p className="mt-3 text-xs font-semibold text-[#FBBF24]">Ranking da rodada</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">
          {sortedMatch[0]?.name} venceu!
        </h1>
        <p className="mt-1 font-mono text-lg font-bold text-[#34D399] tabular-nums">
          {sortedMatch[0]?.score ?? 0} pontos
        </p>
      </section>

      <section className="game-card rounded-[26px] p-5">
        <ul className="divide-y divide-white/8">
          {sortedMatch.map((entry, i) => (
            <li key={`${entry.name}-${i}`} className="flex min-h-[50px] items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-bold text-[#F59E0B] w-6 tabular-nums">
                  #{i + 1}
                </span>
                <span className="truncate font-semibold text-[#F4F6FA]">{entry.name}</span>
              </div>
              <span className="font-mono text-sm font-bold text-[#34D399] tabular-nums">
                {entry.score} pts
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleStartMatch}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-bold text-[#070A11] cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          Jogar novamente
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="game-card flex min-h-[54px] items-center justify-center rounded-2xl text-base font-semibold text-[#F4F6FA] cursor-pointer"
        >
          Alterar modo
        </button>
      </div>
    </div>
  );
}
