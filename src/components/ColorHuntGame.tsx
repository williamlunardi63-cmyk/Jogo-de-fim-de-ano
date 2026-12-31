import { useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Shuffle,
  Ban,
  Trophy,
  Palette,
  RefreshCw,
} from 'lucide-react';
import { ColorHuntRecord } from '../types/game';
import { playPointChime, playTapSound, playVictorySound } from '../utils/sound';

interface ColorHuntGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveResult: (record: ColorHuntRecord) => void;
  soundEnabled: boolean;
}

interface ColorOption {
  id: string;
  name: string;
  hex: string;
  textDark?: boolean;
}

const COLOR_DECK: ColorOption[] = [
  { id: 'vermelho', name: 'Vermelho', hex: '#E11D48' },
  { id: 'azul', name: 'Azul', hex: '#0284C7' },
  { id: 'verde', name: 'Verde', hex: '#10B981' },
  { id: 'amarelo', name: 'Amarelo', hex: '#FACC15', textDark: true },
  { id: 'laranja', name: 'Laranja', hex: '#F97316' },
  { id: 'roxo', name: 'Roxo', hex: '#9333EA' },
  { id: 'rosa', name: 'Rosa', hex: '#EC4899' },
  { id: 'preto', name: 'Preto', hex: '#18181B' },
  { id: 'branco', name: 'Branco', hex: '#F4F4F5', textDark: true },
  { id: 'marrom', name: 'Marrom', hex: '#78350F' },
  { id: 'cinza', name: 'Cinza', hex: '#64748B' },
  { id: 'dourado', name: 'Dourado', hex: '#D97706' },
];

export function ColorHuntGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveResult,
  soundEnabled,
}: ColorHuntGameProps) {
  const [phase, setPhase] = useState<'SETUP' | 'PLAYING' | 'RESULTS'>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [currentColor, setCurrentColor] = useState<ColorOption>(COLOR_DECK[0]);
  const [usedItems, setUsedItems] = useState<Array<{ item: string; player: string; color: string }>>([]);
  const [itemNote, setItemNote] = useState('');
  const [resetNotice, setResetNotice] = useState(false);

  const canStart = playerNames.length >= 2;
  const runners = playerNames.filter((n) => n !== judgeName);

  const pickNextColor = (excludeList: string[]) => {
    let available = COLOR_DECK.filter((c) => !excludeList.includes(c.id));
    if (available.length === 0) {
      // All colors excluded -> clear exclusions automatically!
      setExcludedIds([]);
      setResetNotice(true);
      window.setTimeout(() => setResetNotice(false), 2800);
      available = [...COLOR_DECK];
    }
    const chosen = available[Math.floor(Math.random() * available.length)];
    setCurrentColor(chosen);
  };

  const handleStart = (chosenJudge?: string) => {
    if (playerNames.length < 2) return;
    const judge =
      chosenJudge || judgeName || playerNames[Math.floor(Math.random() * playerNames.length)];
    setJudgeName(judge);
    const initial: Record<string, number> = {};
    playerNames.filter((n) => n !== judge).forEach((n) => {
      initial[n] = 0;
    });
    setScores(initial);
    setExcludedIds([]);
    setUsedItems([]);
    setItemNote('');
    pickNextColor([]);
    setPhase('PLAYING');
  };

  const handleExcludeAndSkip = () => {
    playTapSound(360, soundEnabled);
    const nextExcluded = excludedIds.includes(currentColor.id)
      ? excludedIds
      : [...excludedIds, currentColor.id];
    setExcludedIds(nextExcluded);
    pickNextColor(nextExcluded);
  };

  const handleAwardPoint = (player: string) => {
    playPointChime(soundEnabled);
    setScores((prev) => ({ ...prev, [player]: (prev[player] || 0) + 1 }));
    if (itemNote.trim()) {
      setUsedItems((prev) => [
        { item: itemNote.trim(), player, color: currentColor.name },
        ...prev,
      ]);
      setItemNote('');
    }
  };

  const handleAdjustPoint = (player: string, delta: number) => {
    setScores((prev) => ({ ...prev, [player]: Math.max(0, (prev[player] || 0) + delta) }));
  };

  const handleFinish = () => {
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const top = sorted[0];
    if (top) {
      playVictorySound('citizens', soundEnabled);
      onSaveResult({
        id: `col-${Date.now()}`,
        judgeName,
        winnerName: top[0],
        winnerScore: top[1],
        totalPoints: sorted.reduce((acc, [, pts]) => acc + pts, 0),
        playedAt: new Date().toISOString(),
      });
    }
    setPhase('RESULTS');
  };

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const sortedStandings = Object.entries(scores).sort((a, b) => b[1] - a[1]);

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EC4899]/20 text-[#F472B6] shrink-0">
              <Palette className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Correr Atrás de Cores
              </h1>
              <p className="text-xs text-[#94A3B8]">
                O juiz fica com o celular, chama uma cor e dá ponto para quem trouxer um item válido (sem repetir o mesmo item).
              </p>
            </div>
          </div>

          <form onSubmit={handleAddName} className="flex gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Adicionar nome"
              maxLength={24}
              className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#EC4899]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#EC4899] px-4 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Adicionar
            </button>
          </form>

          {playerNames.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#CBD5E1]">Quem será o juiz?</span>
                <button
                  type="button"
                  onClick={() => {
                    const pick = playerNames[Math.floor(Math.random() * playerNames.length)];
                    setJudgeName(pick);
                    playTapSound(560, soundEnabled);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F472B6] cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Sortear juiz
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {playerNames.map((n, idx) => {
                  const isJudge = judgeName === n;
                  return (
                    <div
                      key={`${n}-${idx}`}
                      className={`inline-flex items-center rounded-xl border ${
                        isJudge
                          ? 'border-[#EC4899] bg-[#EC4899]/20 text-[#FBCFE8]'
                          : 'border-white/10 bg-[#070A11] text-[#CBD5E1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setJudgeName(n)}
                        className="min-h-[40px] px-3 text-xs font-bold cursor-pointer"
                      >
                        {isJudge ? `Juiz: ${n}` : n}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemovePlayer(idx)}
                        className="flex h-10 w-8 items-center justify-center text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                        aria-label={`Remover ${n}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!canStart}
            onClick={() => handleStart()}
            className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold cursor-pointer ${
              canStart
                ? 'bg-[#EC4899] text-white shadow-[0_12px_28px_-10px_rgba(236,72,153,0.5)] active:scale-[0.98]'
                : 'bg-[#172032] text-[#64748B] cursor-not-allowed'
            }`}
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Começar rodada</span>
          </button>
        </section>
      </div>
    );
  }

  if (phase === 'RESULTS') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
        <section className="game-card rounded-[26px] border-[#EC4899]/40 p-6 text-center">
          <Trophy className="mx-auto h-10 w-10 text-[#F59E0B]" />
          <p className="mt-3 text-xs font-semibold text-[#F472B6]">Fim da corrida</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">
            {sortedStandings[0]?.[0] ?? 'Empate'} venceu!
          </h1>
          <p className="mt-1 font-mono text-lg font-bold text-[#34D399] tabular-nums">
            {sortedStandings[0]?.[1] ?? 0} pontos
          </p>
        </section>

        <section className="game-card rounded-[26px] p-5">
          <ul className="divide-y divide-white/8">
            {sortedStandings.map(([name, pts], i) => (
              <li key={name} className="flex min-h-[50px] items-center justify-between">
                <span className="font-semibold text-[#F4F6FA]">
                  <span className="font-mono text-xs text-[#F59E0B] mr-2.5 tabular-nums">
                    #{i + 1}
                  </span>
                  {name}
                </span>
                <span className="font-mono text-sm font-bold text-[#F472B6] tabular-nums">
                  {pts} pts
                </span>
              </li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="flex min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#EC4899] text-base font-extrabold text-white cursor-pointer"
        >
          Nova rodada
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#101622]/90 px-4 py-2.5">
        <span className="text-xs font-semibold text-[#CBD5E1]">
          Juiz: <strong className="text-[#F472B6]">{judgeName}</strong>
        </span>
        <button
          type="button"
          onClick={handleFinish}
          className="min-h-[34px] text-xs font-bold text-[#FBBF24] cursor-pointer"
        >
          Encerrar
        </button>
      </div>

      {resetNotice && (
        <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/15 px-4 py-2 text-center text-xs font-semibold text-[#34D399]">
          Todas as cores já saíram — lista de exclusões zerada!
        </div>
      )}

      {/* Big Color Prompt Card */}
      <section
        className="rounded-[28px] p-6 text-center shadow-2xl border border-white/15 transition-colors duration-300"
        style={{ backgroundColor: currentColor.hex }}
      >
        <p
          className={`text-xs font-bold ${
            currentColor.textDark ? 'text-black/70' : 'text-white/80'
          }`}
        >
          Tragam algo da cor
        </p>
        <h1
          className={`mt-1 text-4xl sm:text-5xl font-extrabold tracking-tight ${
            currentColor.textDark ? 'text-black' : 'text-white'
          }`}
        >
          {currentColor.name}
        </h1>
        <p
          className={`mt-2 text-xs font-medium ${
            currentColor.textDark ? 'text-black/70' : 'text-white/85'
          }`}
        >
          Não vale repetir o mesmo item!
        </p>
      </section>

      {/* Judge Color Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => pickNextColor(excludedIds)}
          className="game-card flex min-h-[50px] items-center justify-center gap-2 rounded-2xl text-sm font-bold text-[#F4F6FA] cursor-pointer active:scale-[0.97]"
        >
          <RefreshCw className="h-4 w-4 text-[#34D399]" />
          <span>Próxima cor</span>
        </button>
        <button
          type="button"
          onClick={handleExcludeAndSkip}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-[#E11D48]/40 bg-[#E11D48]/15 text-sm font-bold text-[#FDA4AF] cursor-pointer active:scale-[0.97]"
        >
          <Ban className="h-4 w-4" />
          <span>Não tem (excluir)</span>
        </button>
      </div>

      {/* Optional Item Note to prevent repeats */}
      <input
        type="text"
        value={itemNote}
        onChange={(e) => setItemNote(e.target.value)}
        placeholder="Anotar item aceito (opcional, evita repetir)"
        maxLength={40}
        className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#070A11] px-4 text-xs text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#EC4899]"
      />

      {/* Judge Scoring Panel */}
      <section className="game-card rounded-[24px] p-4 space-y-2">
        <div className="flex items-center justify-between px-1 pb-1">
          <h2 className="text-sm font-bold text-[#F4F6FA]">Dar ponto (Juiz)</h2>
          <span className="text-xs text-[#94A3B8] tabular-nums">
            {excludedIds.length}/{COLOR_DECK.length} excluídas
          </span>
        </div>

        {runners.map((name) => (
          <div
            key={name}
            className="flex min-h-[54px] items-center justify-between gap-2 rounded-2xl bg-[#070A11] px-3.5 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-[#F4F6FA]">{name}</p>
              <p className="font-mono text-xs text-[#F472B6] tabular-nums">
                {scores[name] || 0} pts
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleAdjustPoint(name, -1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#131A27] text-sm font-bold text-[#CBD5E1] cursor-pointer"
                aria-label={`Remover ponto de ${name}`}
              >
                −
              </button>
              <button
                type="button"
                onClick={() => handleAwardPoint(name)}
                className="flex h-10 items-center justify-center rounded-xl bg-[#10B981] px-4 text-sm font-extrabold text-[#070A11] active:scale-95 cursor-pointer"
              >
                +1
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Excluded colors & Used items log */}
      {(excludedIds.length > 0 || usedItems.length > 0) && (
        <section className="game-card rounded-[24px] p-4 space-y-3 text-xs">
          {excludedIds.length > 0 && (
            <div>
              <p className="font-bold text-[#94A3B8]">Cores excluídas</p>
              <p className="mt-1 text-[#CBD5E1]">
                {excludedIds
                  .map((id) => COLOR_DECK.find((c) => c.id === id)?.name ?? id)
                  .join(' · ')}
              </p>
            </div>
          )}
          {usedItems.length > 0 && (
            <div className={excludedIds.length > 0 ? 'border-t border-white/8 pt-3' : ''}>
              <p className="font-bold text-[#94A3B8]">Itens já usados (não podem repetir)</p>
              <ul className="mt-1 space-y-1 text-[#CBD5E1]">
                {usedItems.map((u, idx) => (
                  <li key={idx}>
                    {u.item} <span className="text-[#64748B]">({u.color} · {u.player})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
