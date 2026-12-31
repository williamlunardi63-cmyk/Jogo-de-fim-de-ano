import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Shuffle,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle2,
  Clock,
  Lightbulb,
  Trophy,
  RotateCcw,
  HelpCircle,
} from 'lucide-react';
import { WHAT_IS_IT_ITEMS, WhatIsItItem } from '../data/whatIsItItems';
import { WhatIsItRecord } from '../types/game';
import { playHintBell, playPointChime, playTapSound } from '../utils/sound';

interface WhatIsItGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveResult: (record: WhatIsItRecord) => void;
  soundEnabled: boolean;
}

type Phase = 'SETUP' | 'REVEAL' | 'PLAYING' | 'PICK_GUESSER' | 'ROUND_END';

const MINUTE_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9];

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ItemArt({ item }: { item: WhatIsItItem }) {
  const c = item.accent;
  switch (item.motif) {
    case 'roblox':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <g transform="rotate(14 60 60)">
            <rect x="22" y="22" width="76" height="76" rx="14" fill="#FFFFFF" />
            <rect x="46" y="46" width="28" height="28" rx="4" fill={item.bgFrom} />
          </g>
        </svg>
      );
    case 'minecraft':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <rect x="20" y="20" width="80" height="80" rx="8" fill="#78350F" />
          <path d="M20 28a8 8 0 0 1 8-8h64a8 8 0 0 1 8 8v22H84v10H68V50H50v12H36V50H20z" fill="#4ADE80" />
          <rect x="34" y="68" width="12" height="12" fill="#92400E" />
          <rect x="70" y="76" width="14" height="10" fill="#57260B" />
          <rect x="44" y="30" width="12" height="10" fill="#22C55E" />
        </svg>
      );
    case 'amongus':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <rect x="24" y="46" width="16" height="36" rx="8" fill="#DC2626" />
          <path d="M36 96V48a26 26 0 0 1 52 0v48a6 6 0 0 1-6 6H70v-14H54v14H42a6 6 0 0 1-6-6Z" fill="#EF4444" stroke="#1F2937" strokeWidth="5" />
          <rect x="50" y="34" width="38" height="24" rx="12" fill="#7DD3FC" stroke="#1F2937" strokeWidth="5" />
          <ellipse cx="64" cy="42" rx="8" ry="4" fill="#FFFFFF" opacity="0.7" />
        </svg>
      );
    case 'pokeball':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <circle cx="60" cy="60" r="44" fill="#FFFFFF" stroke="#111827" strokeWidth="6" />
          <path d="M16 60a44 44 0 0 1 88 0Z" fill="#EF4444" stroke="#111827" strokeWidth="6" />
          <rect x="14" y="55" width="92" height="10" fill="#111827" />
          <circle cx="60" cy="60" r="14" fill="#FFFFFF" stroke="#111827" strokeWidth="6" />
          <circle cx="60" cy="60" r="5" fill="#E5E7EB" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <path d="M18 62a42 38 0 0 1 84 0v6H18Z" fill="#EF4444" stroke="#1F2937" strokeWidth="5" />
          <circle cx="40" cy="44" r="9" fill="#FFFFFF" />
          <circle cx="78" cy="44" r="9" fill="#FFFFFF" />
          <circle cx="60" cy="30" r="8" fill="#FFFFFF" />
          <rect x="38" y="66" width="44" height="32" rx="14" fill="#FDE68A" stroke="#1F2937" strokeWidth="5" />
          <rect x="50" y="76" width="5" height="11" rx="2" fill="#1F2937" />
          <rect x="65" y="76" width="5" height="11" rx="2" fill="#1F2937" />
        </svg>
      );
    case 'pizza':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <path d="M60 18 102 92a8 8 0 0 1-7 12H25a8 8 0 0 1-7-12Z" fill="#FBBF24" stroke="#92400E" strokeWidth="4" />
          <path d="M18 90q42 18 84 0" fill="none" stroke="#B45309" strokeWidth="14" strokeLinecap="round" />
          <circle cx="52" cy="54" r="7" fill="#DC2626" />
          <circle cx="70" cy="70" r="7.5" fill="#DC2626" />
          <circle cx="42" cy="76" r="6" fill="#DC2626" />
        </svg>
      );
    case 'play':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <rect x="14" y="28" width="92" height="64" rx="18" fill="#EF4444" />
          <polygon points="50,44 82,60 50,76" fill="#FFFFFF" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <path d="M60 14c18 14 26 36 26 56l-26 12-26-12c0-20 8-42 26-56Z" fill="#F8FAFC" />
          <circle cx="60" cy="48" r="10" fill={c} stroke="#0F172A" strokeWidth="4" />
          <path d="M34 62 20 82l18-4Z" fill="#EF4444" />
          <path d="M86 62 100 82l-18-4Z" fill="#EF4444" />
          <path d="M50 82 60 108 70 82Z" fill="#FBBF24" />
        </svg>
      );
    case 'spark':
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="60"
              y1="60"
              x2={60 + Math.cos((deg * Math.PI) / 180) * 42}
              y2={60 + Math.sin((deg * Math.PI) / 180) * 42}
              stroke={deg % 90 === 0 ? '#FDE047' : '#FB7185'}
              strokeWidth="6"
              strokeLinecap="round"
            />
          ))}
          <circle cx="60" cy="60" r="12" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" className="h-28 w-28 drop-shadow-xl" aria-hidden="true">
          <circle cx="60" cy="60" r="44" fill={c} fillOpacity="0.22" stroke={c} strokeWidth="5" />
          <text
            x="60"
            y="72"
            textAnchor="middle"
            fontSize="44"
            fontWeight="900"
            fill="#FFFFFF"
            fontFamily="system-ui, sans-serif"
          >
            {item.title.slice(0, 1).toUpperCase()}
          </text>
        </svg>
      );
  }
}

export function WhatIsItGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveResult,
  soundEnabled,
}: WhatIsItGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [minutes, setMinutes] = useState<number>(3);
  const [describerName, setDescriberName] = useState<string>('');
  const [usedItemIds, setUsedItemIds] = useState<string[]>([]);
  const [currentItem, setCurrentItem] = useState<WhatIsItItem>(WHAT_IS_IT_ITEMS[0]);
  const [cardVisible, setCardVisible] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [lastWinner, setLastWinner] = useState<string | null>(null);
  const [nextDescriberCandidate, setNextDescriberCandidate] = useState<string>('');
  const [usedDescribers, setUsedDescribers] = useState<string[]>([]);
  const [roundStartSec, setRoundStartSec] = useState(180);
  const [timeoutEnded, setTimeoutEnded] = useState(false);

  const warnedHalfRef = useRef(false);

  const participants = playerNames.length >= 2 ? playerNames : [];

  const pickNextItem = (excludeIds: string[]): WhatIsItItem => {
    let pool = WHAT_IS_IT_ITEMS.filter((it) => !excludeIds.includes(it.id));
    if (pool.length === 0) {
      pool = WHAT_IS_IT_ITEMS;
      setUsedItemIds([]);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setUsedItemIds((prev) => (prev.includes(chosen.id) ? prev : [...prev, chosen.id]));
    return chosen;
  };

  const pickRandomDescriber = (exclude?: string): string => {
    if (participants.length === 0) return 'Jogador 1';
    let pool = participants.filter((p) => !usedDescribers.includes(p) && p !== exclude);
    if (pool.length === 0) {
      pool = participants.filter((p) => p !== exclude);
      setUsedDescribers([]);
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? participants[0];
    setUsedDescribers((prev) => (prev.includes(chosen) ? prev : [...prev, chosen]));
    return chosen;
  };

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    if (secondsLeft <= 0) {
      playHintBell(soundEnabled);
      setTimeoutEnded(true);
      setPhase('ROUND_END');
      return;
    }

    const total = roundStartSec;
    if (!warnedHalfRef.current && secondsLeft <= Math.floor(total / 2)) {
      warnedHalfRef.current = true;
      playHintBell(soundEnabled);
    }

    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [phase, secondsLeft, roundStartSec, soundEnabled]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const startRoundWithDescriber = (name: string) => {
    playTapSound(520, soundEnabled);
    setDescriberName(name);
    setUsedDescribers((prev) => (prev.includes(name) ? prev : [...prev, name]));
    const nextItem = pickNextItem(usedItemIds);
    setCurrentItem(nextItem);
    setCardVisible(false);
    setTimeoutEnded(false);
    setLastWinner(null);
    const totalSec = minutes * 60;
    setRoundStartSec(totalSec);
    setSecondsLeft(totalSec);
    warnedHalfRef.current = false;
    setPhase('REVEAL');
  };

  const handleStartGame = () => {
    if (participants.length < 2) return;
    setScores({});
    const picked = describerName && participants.includes(describerName)
      ? describerName
      : pickRandomDescriber();
    startRoundWithDescriber(picked);
  };

  const handleSwapItem = () => {
    playTapSound(520, soundEnabled);
    const next = pickNextItem([...usedItemIds, currentItem.id]);
    setCurrentItem(next);
  };

  const handleGuesserPicked = (guesserName: string) => {
    playPointChime(soundEnabled);
    const elapsed = Math.max(1, roundStartSec - secondsLeft);
    setScores((prev) => ({
      ...prev,
      [guesserName]: (prev[guesserName] ?? 0) + 1,
    }));
    setLastWinner(guesserName);
    setNextDescriberCandidate(guesserName);
    setTimeoutEnded(false);
    onSaveResult({
      id: `wi-${Date.now()}`,
      describerName,
      guesserName,
      itemTitle: currentItem.title,
      category: currentItem.category,
      durationSec: elapsed,
      playedAt: new Date().toISOString(),
    });
    setPhase('ROUND_END');
  };

  const sortedScores = useMemo(
    () =>
      Object.entries(scores)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8),
    [scores]
  );

  // Determine how easy the suggested tip level can be based on elapsed time
  const progress = roundStartSec > 0 ? 1 - secondsLeft / roundStartSec : 0;
  const tipLevelIndex = progress < 0.35 ? 0 : progress < 0.7 ? 1 : 2;
  const tipLabels = ['Dica difícil (começo)', 'Dica média (metade do tempo)', 'Dica fácil (reta final)'];

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#06B6D4]/15 text-[#22D3EE] shrink-0">
              <HelpCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                O que é isso?
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Descreva coisas e jogos famosos sem facilitar demais no início.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Players */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F4F6FA]">Jogadores</h2>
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
                  className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#06B6D4]/70"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#06B6D4] px-4 text-sm font-semibold text-[#070A11] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </form>

              {playerNames.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 py-5 text-center text-xs text-[#94A3B8]">
                  Adicione pelo menos 2 jogadores para começar.
                </p>
              ) : (
                <ul className="divide-y divide-white/8">
                  {playerNames.map((n, idx) => {
                    const isPicked = describerName === n;
                    return (
                      <li key={`${n}-${idx}`} className="flex min-h-[46px] items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setDescriberName(n)}
                          className={`flex flex-1 items-center gap-2 text-left text-sm font-medium cursor-pointer ${
                            isPicked ? 'text-[#22D3EE]' : 'text-[#F4F6FA]'
                          }`}
                        >
                          <span className="font-mono text-xs text-[#64748B] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate">{n}</span>
                          {isPicked && (
                            <span className="text-[11px] font-bold text-[#22D3EE]">· Começa</span>
                          )}
                        </button>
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

            {/* Settings */}
            <div className="space-y-3.5 lg:col-span-5">
              <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FA]">
                    <Clock className="h-4 w-4 text-[#22D3EE]" />
                    Tempo da rodada
                  </span>
                  <span className="font-mono text-sm font-extrabold text-[#22D3EE] tabular-nums">
                    {minutes} min
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {MINUTE_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutes(m)}
                      className={`min-h-[40px] rounded-xl font-mono text-xs font-bold transition-colors cursor-pointer ${
                        minutes === m
                          ? 'bg-[#06B6D4] text-[#070A11]'
                          : 'bg-[#101622] text-[#94A3B8] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={participants.length < 2}
                onClick={() => {
                  const chosen = pickRandomDescriber();
                  setDescriberName(chosen);
                  playTapSound(520, soundEnabled);
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#101622] text-sm font-semibold text-[#F4F6FA] hover:border-[#06B6D4]/50 disabled:opacity-40 cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-[#22D3EE]" />
                Sortear quem vai descrever
              </button>

              <button
                type="button"
                disabled={participants.length < 2}
                onClick={handleStartGame}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#06B6D4] text-base font-extrabold text-[#070A11] shadow-[0_12px_28px_-10px_rgba(6,182,212,0.5)] disabled:opacity-40 active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Começar rodada</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'REVEAL') {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-md flex-col items-center justify-center py-6 text-center">
        <p className="text-xs font-semibold text-[#22D3EE]">Passe o celular para</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">{describerName}</h1>
        <p className="mt-2 max-w-xs text-sm text-[#94A3B8]">
          Os outros jogadores não podem olhar a tela. Quando estiver pronto, comece a dar as dicas!
        </p>

        <button
          type="button"
          onClick={() => {
            playTapSound(520, soundEnabled);
            setCardVisible(true);
            setPhase('PLAYING');
          }}
          className="mt-8 flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#06B6D4] text-base font-extrabold text-[#070A11] shadow-[0_14px_30px_-10px_rgba(6,182,212,0.55)] cursor-pointer"
        >
          <Eye className="h-5 w-5" />
          <span>Ver imagem secreta e iniciar</span>
        </button>
      </div>
    );
  }

  if (phase === 'PLAYING') {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-8">
        {/* Top bar */}
        <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#101622]/90 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] text-[#94A3B8]">Descrevendo</p>
            <p className="truncate text-base font-extrabold text-[#F4F6FA]">{describerName}</p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-[#070A11] px-3 py-2 font-mono text-xl font-extrabold tabular-nums text-[#22D3EE]">
            <Clock className="h-4 w-4" />
            <span>{formatClock(secondsLeft)}</span>
          </div>
        </div>

        {/* Secret Card */}
        <div
          className="relative overflow-hidden rounded-[28px] border border-white/15 p-6 text-center shadow-2xl"
          style={{
            background: cardVisible
              ? `linear-gradient(155deg, ${currentItem.bgFrom}, ${currentItem.bgTo})`
              : '#101622',
          }}
        >
          {cardVisible ? (
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                {currentItem.category}
              </p>
              <div className="flex justify-center py-2">
                <ItemArt item={currentItem} />
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight text-white">
                {currentItem.title}
              </h2>

              <div className="mt-4 rounded-2xl bg-black/35 p-3.5 text-left">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#FBBF24]">
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>{tipLabels[tipLevelIndex]}</span>
                </p>
                <p className="mt-1 text-xs text-white/85 leading-relaxed">
                  {currentItem.tips[tipLevelIndex]}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-14">
              <EyeOff className="h-10 w-10 text-[#64748B]" />
              <p className="mt-3 text-base font-bold text-[#CBD5E1]">Imagem oculta</p>
              <p className="mt-1 text-xs text-[#64748B]">Toque em Mostrar para espiar novamente.</p>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setCardVisible((v) => !v)}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#101622] text-sm font-semibold text-[#F4F6FA] cursor-pointer"
          >
            {cardVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{cardVisible ? 'Ocultar' : 'Mostrar'}</span>
          </button>
          <button
            type="button"
            onClick={handleSwapItem}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#101622] text-sm font-semibold text-[#FBBF24] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Trocar imagem</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPhase('PICK_GUESSER')}
          className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#10B981] text-base font-extrabold text-[#070A11] shadow-[0_12px_28px_-10px_rgba(16,185,129,0.55)] active:scale-[0.98] cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Alguém acertou!</span>
        </button>

        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="min-h-[40px] text-xs font-medium text-[#64748B] hover:text-[#F4F6FA] cursor-pointer"
        >
          Encerrar jogo
        </button>
      </div>
    );
  }

  if (phase === 'PICK_GUESSER') {
    const others = participants.filter((p) => p !== describerName);
    const list = others.length > 0 ? others : participants;

    return (
      <div className="mx-auto w-full max-w-md space-y-4 pb-8">
        <div className="game-card rounded-[26px] p-5 text-center">
          <p className="text-xs font-semibold text-[#34D399]">Acertaram: {currentItem.title}</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#F4F6FA]">Quem acertou?</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Essa pessoa ganha +1 ponto e vai na próxima rodada (se quiser).
          </p>

          <div className="mt-5 space-y-2.5">
            {list.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => handleGuesserPicked(name)}
                className="flex min-h-[54px] w-full items-center justify-between rounded-2xl border border-white/10 bg-[#070A11] px-4 text-base font-bold text-[#F4F6FA] hover:border-[#10B981]/60 hover:bg-[#10B981]/10 cursor-pointer"
              >
                <span className="truncate">{name}</span>
                <span className="font-mono text-xs font-bold text-[#34D399]">+1 ponto</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPhase('PLAYING')}
            className="mt-4 min-h-[44px] w-full text-xs font-semibold text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
          >
            Voltar para a rodada
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-4 pb-8">
      <section className="game-card rounded-[26px] p-6 text-center">
        <Trophy className="mx-auto h-10 w-10 text-[#22D3EE]" />
        <p className="mt-2 text-xs font-semibold text-[#22D3EE]">
          {timeoutEnded ? 'Tempo esgotado!' : 'Ponto confirmado!'}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold text-[#F4F6FA]">
          Era: {currentItem.title}
        </h2>
        {lastWinner && (
          <p className="mt-1 text-sm text-[#34D399] font-semibold">
            {lastWinner} acertou e ganhou +1 ponto!
          </p>
        )}

        {sortedScores.length > 0 && (
          <ul className="mt-5 divide-y divide-white/8 rounded-2xl bg-[#070A11] px-4 py-1 text-left">
            {sortedScores.map(([name, pts], idx) => (
              <li key={name} className="flex min-h-[44px] items-center justify-between text-sm">
                <span className="font-semibold text-[#F4F6FA]">
                  <span className="mr-2 font-mono text-xs text-[#22D3EE]">#{idx + 1}</span>
                  {name}
                </span>
                <span className="font-mono font-bold text-[#34D399] tabular-nums">{pts} pts</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 space-y-2.5">
          {lastWinner && (
            <button
              type="button"
              onClick={() => startRoundWithDescriber(nextDescriberCandidate || lastWinner)}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#06B6D4] text-base font-extrabold text-[#070A11] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Próxima rodada: {lastWinner}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => startRoundWithDescriber(pickRandomDescriber(lastWinner ?? describerName))}
            className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold cursor-pointer ${
              lastWinner
                ? 'border border-white/15 bg-[#101622] text-[#F4F6FA]'
                : 'bg-[#06B6D4] text-[#070A11]'
            }`}
          >
            <Shuffle className="h-4 w-4" />
            <span>{lastWinner ? 'Passar para o próximo (sortear)' : 'Sortear próxima rodada'}</span>
          </button>
          <button
            type="button"
            onClick={() => setPhase('SETUP')}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 text-xs font-semibold text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Configurações</span>
          </button>
        </div>
      </section>
    </div>
  );
}
