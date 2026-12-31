import { useEffect, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Shuffle,
  BellRing,
  Check,
  RotateCcw,
  Shapes,
  X,
  Pause,
} from 'lucide-react';
import { ShapeDifficulty, ShapeItem, ShapesRoundRecord } from '../types/game';
import { playHintBell, playTapSound, playVictorySound } from '../utils/sound';

interface ShapeHuntGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveRound: (record: ShapesRoundRecord) => void;
  soundEnabled: boolean;
}

type HuntPhase = 'SETUP' | 'PICK_DIFFICULTY' | 'HUNTING' | 'SUMMARY';

const DIFFICULTY_INFO: Record<
  ShapeDifficulty,
  { label: string; tip: string; accent: string; badge: string }
> = {
  facil: {
    label: 'Fácil',
    tip: 'Esconda em locais acessíveis e parcialmente visíveis, na altura dos olhos.',
    accent: 'border-[#10B981]/50 bg-[#10B981]/12 text-[#34D399]',
    badge: 'text-[#34D399]',
  },
  medio: {
    label: 'Médio',
    tip: 'Esconda atrás de objetos ou em cantos menos óbvios, sem precisar desmontar nada.',
    accent: 'border-[#F59E0B]/50 bg-[#F59E0B]/12 text-[#FBBF24]',
    badge: 'text-[#FBBF24]',
  },
  dificil: {
    label: 'Difícil',
    tip: 'Esconda bem camuflado em lugares altos, baixos ou distantes (em área segura).',
    accent: 'border-[#E11D48]/50 bg-[#E11D48]/12 text-[#FB7185]',
    badge: 'text-[#FB7185]',
  },
};

function createDefaultShapes(): ShapeItem[] {
  return [
    { id: 'sq', name: 'Quadrado', color: '#F59E0B', kind: 'square', foundBy: null, foundAtSec: null },
    { id: 'tr', name: 'Triângulo', color: '#E11D48', kind: 'triangle', foundBy: null, foundAtSec: null },
    { id: 'ci', name: 'Círculo', color: '#10B981', kind: 'circle', foundBy: null, foundAtSec: null },
    { id: 'di', name: 'Losango', color: '#0EA5E9', kind: 'diamond', foundBy: null, foundAtSec: null },
    { id: 'st', name: 'Estrela', color: '#A855F7', kind: 'star', foundBy: null, foundAtSec: null },
  ];
}

function ShapeSvg({ kind, color, found }: { kind: ShapeItem['kind']; color: string; found: boolean }) {
  const fill = found ? '#334155' : color;
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden="true">
      {kind === 'square' && <rect x="7" y="7" width="26" height="26" rx="4" fill={fill} />}
      {kind === 'triangle' && <polygon points="20,6 34,32 6,32" fill={fill} />}
      {kind === 'circle' && <circle cx="20" cy="20" r="14" fill={fill} />}
      {kind === 'diamond' && <polygon points="20,4 35,20 20,36 5,20" fill={fill} />}
      {kind === 'star' && (
        <polygon
          points="20,4 24.8,14 35.8,15.5 27.9,23.2 29.8,34 20,28.8 10.2,34 12.1,23.2 4.2,15.5 15.2,14"
          fill={fill}
        />
      )}
    </svg>
  );
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ShapeHuntGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveRound,
  soundEnabled,
}: ShapeHuntGameProps) {
  const [phase, setPhase] = useState<HuntPhase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [hintIntervalSec, setHintIntervalSec] = useState(60);

  // Non-repeating hider rotation
  const [usedHiders, setUsedHiders] = useState<string[]>([]);
  const [hiderName, setHiderName] = useState<string>('');
  const [difficulty, setDifficulty] = useState<ShapeDifficulty>('medio');

  // Active hunt state
  const [shapes, setShapes] = useState<ShapeItem[]>(createDefaultShapes);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);
  const [hintAlertVisible, setHintAlertVisible] = useState(false);
  const [hintsGiven, setHintsGiven] = useState(0);
  const [pickerShapeId, setPickerShapeId] = useState<string | null>(null);

  const canStart = playerNames.length >= 2;
  const searchers = playerNames.filter((n) => n !== hiderName);
  const remainingHiders = playerNames.filter((n) => !usedHiders.includes(n));
  const foundCount = shapes.filter((s) => s.foundBy !== null).length;

  // Elapsed timer + forced hint interval alarm
  useEffect(() => {
    if (phase !== 'HUNTING' || timerPaused) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next > 0 && next % hintIntervalSec === 0) {
          playHintBell(soundEnabled);
          setHintAlertVisible(true);
          setHintsGiven((h) => h + 1);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, timerPaused, hintIntervalSec, soundEnabled]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const drawNextHider = () => {
    if (playerNames.length < 2) return;
    let pool = playerNames.filter((n) => !usedHiders.includes(n));
    let nextUsed = usedHiders;
    if (pool.length === 0) {
      // Everyone has hidden once — start a fresh cycle
      pool = [...playerNames];
      nextUsed = [];
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setHiderName(chosen);
    setUsedHiders([...nextUsed, chosen]);
    setPhase('PICK_DIFFICULTY');
  };

  const handlePickRandomDifficulty = () => {
    const all: ShapeDifficulty[] = ['facil', 'medio', 'dificil'];
    const picked = all[Math.floor(Math.random() * all.length)];
    setDifficulty(picked);
    playTapSound(620, soundEnabled);
  };

  const handleStartHunt = () => {
    setShapes(createDefaultShapes());
    setElapsedSec(0);
    setTimerPaused(false);
    setHintAlertVisible(false);
    setHintsGiven(0);
    setPickerShapeId(null);
    playTapSound(520, soundEnabled);
    setPhase('HUNTING');
  };

  const handleMarkShapeFound = (shapeId: string, finderName: string) => {
    playTapSound(680, soundEnabled);
    const updated = shapes.map((s) =>
      s.id === shapeId ? { ...s, foundBy: finderName, foundAtSec: elapsedSec } : s
    );
    setShapes(updated);
    setPickerShapeId(null);

    const allFound = updated.every((s) => s.foundBy !== null);
    if (allFound) {
      playVictorySound('citizens', soundEnabled);
      onSaveRound({
        id: `sh-${Date.now()}`,
        hiderName,
        difficulty,
        durationSec: elapsedSec,
        hintsGiven,
        foundSummary: updated.map((s) => ({
          shapeName: s.name,
          foundBy: s.foundBy || 'Grupo',
        })),
        playedAt: new Date().toISOString(),
      });
      setPhase('SUMMARY');
    }
  };

  const nextHintIn = hintIntervalSec - (elapsedSec % hintIntervalSec);
  const pickerShape = shapes.find((s) => s.id === pickerShapeId) ?? null;

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#34D399]">
              <Shapes className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Caça às Formas
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Uma pessoa esconde 5 formas geométricas pela casa. O celular avisa a hora obrigatória da dica.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F4F6FA]">Jogadores</h2>
                <span className="text-xs text-[#94A3B8] tabular-nums">
                  {remainingHiders.length}/{playerNames.length} ainda não esconderam
                </span>
              </div>

              <form onSubmit={handleAddName} className="flex gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Nome do jogador"
                  maxLength={24}
                  className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#10B981]/70"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-sm font-semibold text-[#0B0F17] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </form>

              {playerNames.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 py-8 text-center text-sm text-[#94A3B8]">
                  Adicione pelo menos 2 pessoas para sortear quem vai esconder.
                </p>
              ) : (
                <ul className="divide-y divide-white/8">
                  {playerNames.map((n, idx) => {
                    const alreadyHid = usedHiders.includes(n);
                    return (
                      <li key={`${n}-${idx}`} className="flex min-h-[48px] items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="truncate text-sm font-medium text-[#F4F6FA]">{n}</span>
                          {alreadyHid && (
                            <span className="text-xs text-[#64748B]">· Já escondeu</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemovePlayer(idx)}
                          aria-label={`Remover ${n}`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl bg-[#0B0F17] p-4 space-y-3">
                <span className="text-sm font-semibold text-[#F4F6FA]">
                  Tempo entre dicas obrigatórias
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[30, 60, 90, 120].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setHintIntervalSec(sec)}
                      className={`min-h-[40px] rounded-xl font-mono text-xs font-semibold cursor-pointer ${
                        hintIntervalSec === sec
                          ? 'bg-[#10B981] text-[#0B0F17]'
                          : 'bg-[#131A27] text-[#94A3B8] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {sec === 60 ? '1m' : sec === 120 ? '2m' : `${sec}s`}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#94A3B8]">
                  A cada intervalo o celular toca um sino e quem escondeu deve dar uma pista.
                </p>
              </div>

              {usedHiders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setUsedHiders([])}
                  className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#0B0F17] text-xs font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  Zerar lista de quem já escondeu
                </button>
              )}

              <button
                type="button"
                disabled={!canStart}
                onClick={drawNextHider}
                className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl text-base font-bold cursor-pointer ${
                  canStart
                    ? 'bg-[#10B981] text-[#0B0F17] hover:bg-[#34D399] active:scale-[0.98]'
                    : 'bg-[#1B2436] text-[#64748B] cursor-not-allowed'
                }`}
              >
                <Shuffle className="h-5 w-5" />
                <span>Sortear escondedor</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'PICK_DIFFICULTY') {
    const info = DIFFICULTY_INFO[difficulty];
    return (
      <div className="mx-auto w-full max-w-xl space-y-5 pb-8">
        <section className="rounded-3xl border border-[#10B981]/40 bg-[#131A27] p-6 text-center">
          <p className="text-xs font-semibold text-[#34D399]">Sorteado para esconder</p>
          <h1 className="mt-1.5 text-4xl font-extrabold text-[#F4F6FA]">{hiderName}</h1>
          <p className="mt-2 text-sm text-[#CBD5E1]">
            Escolha a dificuldade para esconder as 5 formas geométricas ou clique em aleatório.
          </p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(['facil', 'medio', 'dificil'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`min-h-[48px] rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                  difficulty === level
                    ? DIFFICULTY_INFO[level].accent
                    : 'border-white/10 bg-[#0B0F17] text-[#94A3B8] hover:text-[#F4F6FA]'
                }`}
              >
                {DIFFICULTY_INFO[level].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handlePickRandomDifficulty}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B0F17] text-xs font-semibold text-[#E2E8F0] hover:bg-[#1B2436] cursor-pointer"
          >
            <Shuffle className="h-4 w-4 text-[#F59E0B]" />
            <span>Sortear dificuldade aleatória</span>
          </button>

          <p className="rounded-2xl bg-[#0B0F17] p-4 text-sm text-[#CBD5E1] leading-relaxed">
            <strong className={info.badge}>{info.label}:</strong> {info.tip}
          </p>

          <button
            type="button"
            onClick={handleStartHunt}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] text-base font-bold text-[#0B0F17] hover:bg-[#34D399] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Já escondi — iniciar caça!</span>
          </button>
        </section>
      </div>
    );
  }

  if (phase === 'HUNTING') {
    const info = DIFFICULTY_INFO[difficulty];
    return (
      <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
        {/* Forced Hint Alert */}
        {hintAlertVisible && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F59E0B] bg-[#F59E0B]/18 p-4 text-[#FEF3C7]">
            <div className="flex items-start gap-3">
              <BellRing className="h-5 w-5 shrink-0 text-[#FBBF24] mt-0.5" />
              <div>
                <p className="text-sm font-bold">Hora da dica obrigatória!</p>
                <p className="text-xs text-[#FDE68A]">
                  <strong>{hiderName}</strong> deve dar uma pista sobre uma das formas que ainda falta.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHintAlertVisible(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B0F17]/40 text-[#FEF3C7] cursor-pointer"
              aria-label="Dispensar aviso"
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tactile Stopwatch Card with Circular Hint Countdown Ring */}
        <section className="game-card rounded-[28px] p-5 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
            <span>Escondedor: <strong className="text-[#F4F6FA]">{hiderName}</strong></span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${info.badge}`}>{info.label}</span>
          </div>

          <div className="relative mx-auto mt-4 flex h-44 w-44 items-center justify-center">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="7"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={nextHintIn <= 10 ? '#F59E0B' : '#10B981'}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={326.7}
                strokeDashoffset={326.7 * (1 - (elapsedSec % hintIntervalSec) / hintIntervalSec)}
                className="transition-all duration-700 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-mono text-4xl font-extrabold text-[#F4F6FA] tabular-nums leading-none">
                {formatTime(elapsedSec)}
              </p>
              <p className="mt-1.5 text-[11px] font-semibold text-[#FBBF24] tabular-nums">
                Dica em {nextHintIn}s
              </p>
              <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                {foundCount}/5 achadas
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setTimerPaused((p) => !p)}
              className="inline-flex min-h-[44px] flex-1 max-w-[140px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#070A11] px-4 text-xs font-semibold text-[#F4F6FA] cursor-pointer"
            >
              {timerPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {timerPaused ? 'Retomar' : 'Pausar'}
            </button>
            <button
              type="button"
              onClick={() => {
                playHintBell(soundEnabled);
                setHintAlertVisible(true);
                setHintsGiven((h) => h + 1);
              }}
              className="inline-flex min-h-[44px] flex-1 max-w-[180px] items-center justify-center gap-2 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4 text-xs font-bold text-[#FBBF24] cursor-pointer whitespace-nowrap"
            >
              <BellRing className="h-4 w-4" />
              Tocar dica
            </button>
          </div>
        </section>

        {/* 5 Shapes Checklist */}
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
          <h2 className="text-sm font-bold text-[#F4F6FA]">
            Toque na forma quando alguém encontrar
          </h2>
          <div className="mt-3 space-y-2.5">
            {shapes.map((shape) => {
              const found = shape.foundBy !== null;
              return (
                <button
                  key={shape.id}
                  type="button"
                  disabled={found}
                  onClick={() => setPickerShapeId(shape.id)}
                  className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors ${
                    found
                      ? 'border-[#10B981]/30 bg-[#0B0F17]/50 cursor-default'
                      : 'border-white/10 bg-[#0B0F17] hover:border-[#10B981]/60 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ShapeSvg kind={shape.kind} color={shape.color} found={found} />
                    <div className="min-w-0">
                      <p
                        className={`text-base font-bold ${
                          found ? 'text-[#64748B] line-through' : 'text-[#F4F6FA]'
                        }`}
                      >
                        {shape.name}
                      </p>
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {found
                          ? `Achada por ${shape.foundBy} · ${formatTime(shape.foundAtSec ?? 0)}`
                          : 'Ainda escondida'}
                      </p>
                    </div>
                  </div>

                  {found ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10B981]/20 text-[#34D399]">
                      <Check className="h-4 w-4" />
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#34D399] shrink-0">
                      Marcar
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Modal: Who found the shape? */}
        {pickerShape && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#131A27] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ShapeSvg kind={pickerShape.kind} color={pickerShape.color} found={false} />
                  <div>
                    <h3 className="text-lg font-bold text-[#F4F6FA]">
                      Quem achou o {pickerShape.name}?
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      Tempo atual: {formatTime(elapsedSec)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerShapeId(null)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 max-h-64 space-y-2 overflow-y-auto">
                {searchers.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleMarkShapeFound(pickerShape.id, name)}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-base font-medium text-[#F4F6FA] hover:border-[#10B981] cursor-pointer"
                  >
                    <span>{name}</span>
                    <Check className="h-4 w-4 text-[#34D399]" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleMarkShapeFound(pickerShape.id, 'Grupo')}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#1B2436] text-sm font-medium text-[#CBD5E1] cursor-pointer"
                >
                  Marcar sem nome
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Summary screen after all 5 shapes are found
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      <section className="rounded-3xl border border-[#10B981]/50 bg-[#131A27] p-6 text-center">
        <p className="text-xs font-semibold text-[#34D399]">Todas as 5 formas encontradas!</p>
        <p className="mt-2 font-mono text-5xl font-bold text-[#F4F6FA] tabular-nums">
          {formatTime(elapsedSec)}
        </p>
        <p className="mt-2 text-sm text-[#CBD5E1]">
          Escondedor: <strong className="text-[#F4F6FA]">{hiderName}</strong> · Dificuldade:{' '}
          <strong className={DIFFICULTY_INFO[difficulty].badge}>
            {DIFFICULTY_INFO[difficulty].label}
          </strong>{' '}
          · {hintsGiven} {hintsGiven === 1 ? 'dica' : 'dicas'}
        </p>
      </section>

      <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
        <h2 className="text-base font-bold text-[#F4F6FA]">Quem encontrou cada forma</h2>
        <ul className="mt-3 divide-y divide-white/8">
          {shapes.map((s) => (
            <li key={s.id} className="flex min-h-[52px] items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ShapeSvg kind={s.kind} color={s.color} found={false} />
                <span className="text-sm font-semibold text-[#F4F6FA]">{s.name}</span>
              </div>
              <span className="text-xs text-[#CBD5E1] tabular-nums">
                {s.foundBy} · {formatTime(s.foundAtSec ?? 0)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={drawNextHider}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#10B981] text-base font-bold text-[#0B0F17] cursor-pointer"
        >
          <Shuffle className="h-5 w-5" />
          <span>Próximo escondedor</span>
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#131A27] text-base font-semibold text-[#F4F6FA] cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          <span>Ajustar rodada</span>
        </button>
      </div>
    </div>
  );
}
