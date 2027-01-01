import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Skull,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  IMPOSTOR_WORD_PAIRS,
  ImpostorWordPair,
  WORD_CATEGORY_LABELS,
  WordCategory,
} from '../data/impostorWordPairs';
import { ImpostorWordRecord } from '../types/game';
import {
  playEjectionSound,
  playRevealSound,
  playTapSound,
  playVictorySound,
} from '../utils/sound';

interface ImpostorWordGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveRecord: (record: ImpostorWordRecord) => void;
  soundEnabled: boolean;
}

type Phase = 'SETUP' | 'REVEAL' | 'SPEAK' | 'REPORT' | 'EJECT_RESULT' | 'GAME_OVER';

interface WordPlayer {
  id: string;
  name: string;
  word: string;
  isImpostor: boolean;
  eliminated: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const CATEGORIES: WordCategory[] = ['todas', 'comida', 'lugares', 'animais', 'jogos', 'cotidiano'];

export function ImpostorWordGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveRecord,
  soundEnabled,
}: ImpostorWordGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [inputError, setInputError] = useState('');

  const [category, setCategory] = useState<WordCategory>('todas');
  const [impostorCount, setImpostorCount] = useState<number>(1);
  const [usedPairKeys, setUsedPairKeys] = useState<string[]>([]);

  const [pair, setPair] = useState<ImpostorWordPair | null>(null);
  const [players, setPlayers] = useState<WordPlayer[]>([]);
  const [speakingOrder, setSpeakingOrder] = useState<string[]>([]);
  const [round, setRound] = useState(1);

  // Reveal state
  const [revealIndex, setRevealIndex] = useState(0);
  const [wordShown, setWordShown] = useState(false);

  // Discreet peek modal
  const [peekOpen, setPeekOpen] = useState(false);
  const [peekPlayerId, setPeekPlayerId] = useState<string | null>(null);
  const [peekShown, setPeekShown] = useState(false);

  // Ejection & winner state
  const [ejectedPlayer, setEjectedPlayer] = useState<WordPlayer | null>(null);
  const [winner, setWinner] = useState<'group' | 'impostor' | null>(null);

  const maxImpostors = playerNames.length >= 6 ? 2 : 1;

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

  const pickPair = (): ImpostorWordPair => {
    const filtered =
      category === 'todas'
        ? IMPOSTOR_WORD_PAIRS
        : IMPOSTOR_WORD_PAIRS.filter((p) => p.category === category);
    const unused = filtered.filter((p) => !usedPairKeys.includes(`${p.groupWord}-${p.impostorWord}`));
    const pool = unused.length > 0 ? unused : filtered;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    // Randomly swap direction so the impostor word feels unpredictable
    const swapped = Math.random() < 0.5;
    const finalPair: ImpostorWordPair = swapped
      ? { ...chosen, groupWord: chosen.impostorWord, impostorWord: chosen.groupWord }
      : chosen;

    const key = `${chosen.groupWord}-${chosen.impostorWord}`;
    setUsedPairKeys((prev) => (unused.length > 0 ? [...prev, key] : [key]));
    return finalPair;
  };

  const handleStart = () => {
    if (playerNames.length < 3) return;
    const chosenPair = pickPair();
    const numImp = Math.max(1, Math.min(impostorCount, maxImpostors));
    const indices = shuffle(playerNames.map((_, i) => i));
    const impSet = new Set(indices.slice(0, numImp));

    const matchPlayers: WordPlayer[] = playerNames.map((name, idx) => {
      const isImp = impSet.has(idx);
      return {
        id: `iw-${idx}-${Date.now()}`,
        name,
        word: isImp ? chosenPair.impostorWord : chosenPair.groupWord,
        isImpostor: isImp,
        eliminated: false,
      };
    });

    setPair(chosenPair);
    setPlayers(matchPlayers);
    setSpeakingOrder(shuffle(matchPlayers.map((p) => p.name)));
    setRound(1);
    setRevealIndex(0);
    setWordShown(false);
    setEjectedPlayer(null);
    setWinner(null);
    playTapSound(620, soundEnabled);
    setPhase('REVEAL');
  };

  const saveOutcome = (finalPlayers: WordPlayer[], finalWinner: 'group' | 'impostor', finalRound: number) => {
    if (!pair) return;
    const record: ImpostorWordRecord = {
      id: `iwr-${Date.now()}`,
      category: WORD_CATEGORY_LABELS[pair.category],
      groupWord: pair.groupWord,
      impostorWord: pair.impostorWord,
      winner: finalWinner,
      impostors: finalPlayers.filter((p) => p.isImpostor).map((p) => p.name),
      players: finalPlayers.map((p) => ({
        name: p.name,
        isImpostor: p.isImpostor,
        eliminated: p.eliminated,
      })),
      roundsPlayed: finalRound,
      playedAt: new Date().toISOString(),
    };
    onSaveRecord(record);
  };

  const handleReportPlayer = (targetId: string) => {
    const updated = players.map((p) =>
      p.id === targetId ? { ...p, eliminated: true } : p
    );
    const target = updated.find((p) => p.id === targetId) ?? null;
    setPlayers(updated);
    setEjectedPlayer(target);

    if (target) {
      playEjectionSound(target.isImpostor, soundEnabled);
    }

    const alive = updated.filter((p) => !p.eliminated);
    const aliveImpostors = alive.filter((p) => p.isImpostor);
    const aliveGroup = alive.filter((p) => !p.isImpostor);

    let outcome: 'group' | 'impostor' | null = null;
    if (aliveImpostors.length === 0) {
      outcome = 'group';
    } else if (aliveGroup.length <= aliveImpostors.length) {
      outcome = 'impostor';
    }

    setWinner(outcome);
    if (outcome) {
      saveOutcome(updated, outcome, round);
    }
    setPhase('EJECT_RESULT');
  };

  const handleContinueGame = () => {
    playTapSound(540, soundEnabled);
    setRound((r) => r + 1);
    setPhase('SPEAK');
  };

  const closePeek = () => {
    setPeekOpen(false);
    setPeekPlayerId(null);
    setPeekShown(false);
  };

  // REVEAL: Each player ONLY sees their word (no hint telling them they're the impostor!)
  if (phase === 'REVEAL' && players[revealIndex]) {
    const current = players[revealIndex];
    const isLast = revealIndex === players.length - 1;

    return (
      <div className="mx-auto flex min-h-[calc(100dvh-7rem)] w-full max-w-md flex-col justify-between py-2">
        <div>
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span className="tabular-nums">
              Jogador {revealIndex + 1} de {players.length}
            </span>
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="min-h-[36px] text-xs font-medium text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#A855F7] transition-all duration-300"
              style={{
                width: `${((revealIndex + (wordShown ? 1 : 0.35)) / players.length) * 100}%`,
              }}
            />
          </div>
        </div>

        {!wordShown ? (
          <div className="my-auto py-8 text-center">
            <div className="game-card mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border-[#A855F7]/35">
              <ShieldAlert className="h-9 w-9 text-[#C084FC]" />
            </div>
            <p className="text-sm text-[#94A3B8]">Passe o celular para</p>
            <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-[#F4F6FA]">
              {current.name}
            </h1>
            <p className="mx-auto mt-3 max-w-[260px] text-sm text-[#94A3B8] leading-relaxed">
              Veja sua palavra secreta sem mostrar para ninguém.
            </p>
            <button
              type="button"
              onClick={() => {
                playRevealSound(soundEnabled);
                setWordShown(true);
              }}
              className="mt-8 inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#A855F7] px-6 text-base font-extrabold text-white shadow-lg cursor-pointer active:scale-[0.97]"
            >
              <Eye className="h-5 w-5" />
              <span>Ver minha palavra</span>
            </button>
          </div>
        ) : (
          <div className="my-auto space-y-5 py-6 text-center">
            <div className="rounded-[28px] border border-[#A855F7]/50 bg-gradient-to-b from-[#3B0764]/60 via-[#0D121D] to-[#0D121D] p-8 shadow-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C084FC]">
                Sua palavra secreta
              </p>
              <p className="mt-4 text-4xl sm:text-5xl font-black tracking-tight text-white">
                {current.word}
              </p>
              <p className="mt-4 text-xs text-[#CBD5E1] leading-relaxed">
                Memorize essa palavra! Dê uma dica boa na sua vez sem entregar demais.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setWordShown(false);
                if (isLast) {
                  playTapSound(640, soundEnabled);
                  setPhase('SPEAK');
                } else {
                  setRevealIndex((i) => i + 1);
                }
              }}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F6FA] px-6 text-base font-extrabold text-[#070A11] cursor-pointer active:scale-[0.97]"
            >
              {isLast ? (
                <>
                  <Check className="h-5 w-5" />
                  <span>Começar rodada de dicas</span>
                </>
              ) : (
                <>
                  <span>Ocultar e passar</span>
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </div>
        )}

        <p className="text-center text-[11px] text-[#64748B]">
          Todos recebem uma palavra — mas a do impostor é diferente!
        </p>
      </div>
    );
  }

  // SPEAK: Main circle round with the 2 requested buttons: Reportar alguém | Seguir jogo
  if (phase === 'SPEAK') {
    const alivePlayers = players.filter((p) => !p.eliminated);
    const orderedAlive = speakingOrder.filter((n) =>
      alivePlayers.some((p) => p.name === n)
    );
    const peekPlayer = alivePlayers.find((p) => p.id === peekPlayerId) ?? null;

    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section className="game-card rounded-[28px] border-[#A855F7]/35 p-6 text-center space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#C084FC]">
            Rodada {round} · {alivePlayers.length} vivos
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Todo mundo fala uma dica!
          </h1>
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            Cada jogador diz uma palavra ou frase curta sobre a sua palavra secreta. Depois decidam:
            reportar um suspeito ou seguir o jogo.
          </p>

          <div className="rounded-2xl bg-[#070A11] p-4 text-left space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Ordem para falar
            </p>
            <div className="flex flex-wrap gap-2">
              {orderedAlive.map((name, idx) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#101622] px-3 py-1.5 text-xs font-bold text-[#F4F6FA]"
                >
                  <span className="font-mono text-[#C084FC]">{idx + 1}.</span>
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* The TWO requested buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              playTapSound(420, soundEnabled);
              setPhase('REPORT');
            }}
            className="flex min-h-[62px] items-center justify-center gap-2.5 rounded-2xl bg-[#E11D48] px-5 text-base font-extrabold text-white shadow-lg shadow-[#E11D48]/25 active:scale-[0.98] cursor-pointer"
          >
            <AlertTriangle className="h-5 w-5" />
            <span>Reportar alguém</span>
          </button>

          <button
            type="button"
            onClick={handleContinueGame}
            className="flex min-h-[62px] items-center justify-center gap-2.5 rounded-2xl bg-[#10B981] px-5 text-base font-extrabold text-[#070A11] shadow-lg shadow-[#10B981]/20 active:scale-[0.98] cursor-pointer"
          >
            <ArrowRight className="h-5 w-5 stroke-[2.6]" />
            <span>Seguir jogo</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setPeekPlayerId(null);
            setPeekShown(false);
            setPeekOpen(true);
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
        >
          <Eye className="h-4 w-4" />
          Rever minha palavra secreta
        </button>

        {/* Discreet Peek Modal */}
        {peekOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="game-card w-full max-w-sm rounded-[26px] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#F4F6FA]">Rever palavra</h2>
                  <p className="text-xs text-[#94A3B8]">Só você deve olhar agora.</p>
                </div>
                <button
                  type="button"
                  onClick={closePeek}
                  aria-label="Fechar"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/5 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {!peekPlayer ? (
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {alivePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPeekPlayerId(p.id)}
                      className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm font-semibold text-[#F4F6FA] cursor-pointer"
                    >
                      <span>{p.name}</span>
                      <Eye className="h-4 w-4 text-[#64748B]" />
                    </button>
                  ))}
                </div>
              ) : !peekShown ? (
                <div className="space-y-3 text-center">
                  <p className="text-sm text-[#CBD5E1]">
                    Ninguém mais está olhando além de <strong>{peekPlayer.name}</strong>?
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playRevealSound(soundEnabled);
                      setPeekShown(true);
                    }}
                    className="min-h-[48px] w-full rounded-xl bg-[#A855F7] text-sm font-bold text-white cursor-pointer"
                  >
                    Mostrar palavra
                  </button>
                </div>
              ) : (
                <div className="space-y-3 text-center">
                  <div className="rounded-2xl border border-[#A855F7]/40 bg-[#070A11] p-5">
                    <p className="text-xs text-[#94A3B8]">{peekPlayer.name}</p>
                    <p className="mt-2 text-3xl font-black text-white">{peekPlayer.word}</p>
                  </div>
                  <button
                    type="button"
                    onClick={closePeek}
                    className="min-h-[48px] w-full rounded-xl bg-[#F4F6FA] text-sm font-bold text-[#070A11] cursor-pointer"
                  >
                    Ocultar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // REPORT: Pick who to report/accuse
  if (phase === 'REPORT') {
    const alivePlayers = players.filter((p) => !p.eliminated);
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#FB7185]">
              Acusação
            </p>
            <h1 className="mt-1 text-2xl font-black text-white">
              Quem vocês querem reportar?
            </h1>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Toque no jogador que recebeu mais votos do grupo.
            </p>
          </div>

          <div className="space-y-2">
            {alivePlayers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleReportPlayer(p.id)}
                className="flex min-h-[56px] w-full items-center justify-between rounded-2xl border border-white/10 bg-[#070A11] px-4 text-left text-base font-bold text-[#F4F6FA] hover:border-[#E11D48] hover:bg-[#E11D48]/12 cursor-pointer"
              >
                <span className="truncate">{p.name}</span>
                <span className="text-xs font-extrabold text-[#FB7185]">Reportar</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPhase('SPEAK')}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-white/12 bg-[#101622] text-sm font-semibold text-[#CBD5E1] cursor-pointer"
          >
            Voltar (seguir jogo)
          </button>
        </section>
      </div>
    );
  }

  // EJECT_RESULT
  if (phase === 'EJECT_RESULT' && ejectedPlayer) {
    const aliveImpostors = players.filter((p) => !p.eliminated && p.isImpostor).length;
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section
          className={`rounded-[28px] border p-7 text-center space-y-4 ${
            ejectedPlayer.isImpostor
              ? 'border-[#10B981]/50 bg-gradient-to-b from-[#064E3B]/60 to-[#0D121D]'
              : 'border-[#E11D48]/50 bg-gradient-to-b from-[#4C0519]/60 to-[#0D121D]'
          }`}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-black/30">
            {ejectedPlayer.isImpostor ? (
              <Trophy className="h-8 w-8 text-[#34D399]" />
            ) : (
              <Skull className="h-8 w-8 text-[#FB7185]" />
            )}
          </div>

          <h1 className="text-3xl font-black text-white">
            {ejectedPlayer.isImpostor ? (
              <>
                {ejectedPlayer.name} ERA o{' '}
                <span className="text-[#34D399]">Impostor</span>!
              </>
            ) : (
              <>
                {ejectedPlayer.name} <span className="text-[#FB7185]">NÃO</span> era o Impostor!
              </>
            )}
          </h1>

          {!winner && (
            <p className="text-xs text-[#CBD5E1]">
              Restam <strong>{aliveImpostors}</strong>{' '}
              {aliveImpostors === 1 ? 'impostor' : 'impostores'} na roda.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              if (winner) {
                playVictorySound(winner === 'group' ? 'citizens' : 'impostors', soundEnabled);
                setPhase('GAME_OVER');
              } else {
                handleContinueGame();
              }
            }}
            className="mt-2 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-6 text-base font-extrabold text-[#070A11] cursor-pointer"
          >
            <span>{winner ? 'Ver palavras e resultado' : 'Seguir jogo'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </section>
      </div>
    );
  }

  // GAME_OVER
  if (phase === 'GAME_OVER' && winner && pair) {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section
          className={`rounded-[28px] border p-6 text-center space-y-3 ${
            winner === 'group'
              ? 'border-[#10B981]/50 bg-[#131A27]'
              : 'border-[#E11D48]/50 bg-[#131A27]'
          }`}
        >
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
              winner === 'group'
                ? 'bg-[#10B981]/20 text-[#34D399]'
                : 'bg-[#E11D48]/20 text-[#FB7185]'
            }`}
          >
            {winner === 'group' ? <Trophy className="h-7 w-7" /> : <Skull className="h-7 w-7" />}
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
            Fim de partida · {round} {round === 1 ? 'rodada' : 'rodadas'}
          </p>
          <h1 className="text-3xl font-black text-white">
            {winner === 'group' ? 'O grupo venceu!' : 'O Impostor venceu!'}
          </h1>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-2xl border border-[#10B981]/35 bg-[#10B981]/10 p-3.5">
              <p className="text-[10px] font-bold uppercase text-[#A7F3D0]">Palavra do grupo</p>
              <p className="mt-1 text-lg font-black text-white">{pair.groupWord}</p>
            </div>
            <div className="rounded-2xl border border-[#E11D48]/35 bg-[#E11D48]/10 p-3.5">
              <p className="text-[10px] font-bold uppercase text-[#FECDD3]">Palavra do impostor</p>
              <p className="mt-1 text-lg font-black text-white">{pair.impostorWord}</p>
            </div>
          </div>
        </section>

        <section className="game-card rounded-[26px] p-5 space-y-2">
          <h2 className="text-sm font-bold text-[#F4F6FA]">Revelação</h2>
          <ul className="divide-y divide-white/8">
            {players.map((p) => (
              <li key={p.id} className="flex min-h-[48px] items-center justify-between gap-3 py-2">
                <span className="font-semibold text-[#F4F6FA]">{p.name}</span>
                <span
                  className={`text-xs font-extrabold ${
                    p.isImpostor ? 'text-[#FB7185]' : 'text-[#34D399]'
                  }`}
                >
                  {p.isImpostor ? `Impostor (${p.word})` : `Grupo (${p.word})`}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleStart}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#A855F7] text-sm font-extrabold text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Nova palavra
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A855F7]/20 text-[#C084FC] shrink-0">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#F4F6FA]">Descubra o Impostor</h1>
            <p className="text-xs text-[#94A3B8]">
              Todos recebem a mesma palavra e um jogador recebe outra parecida — sem aviso!
            </p>
          </div>
        </div>

        {/* Add players */}
        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CBD5E1]">
            <Users className="h-4 w-4 text-[#C084FC]" />
            Jogadores ({playerNames.length} — mínimo 3)
          </span>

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
              className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-3.5 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#A855F7]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#A855F7] px-4 text-xs font-extrabold text-white cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>
          {inputError && <p className="text-xs text-[#FB7185]">{inputError}</p>}

          {playerNames.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {playerNames.map((name, idx) => (
                <div
                  key={`${name}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#070A11] pl-3 pr-1.5 py-1.5 text-xs font-semibold text-[#F4F6FA]"
                >
                  <span>{name}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(idx)}
                    aria-label={`Remover ${name}`}
                    className="p-1 text-[#64748B] hover:text-[#FB7185] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category */}
        <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#F4F6FA]">Categoria das palavras</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`min-h-[36px] rounded-xl px-3 text-xs font-bold cursor-pointer ${
                  category === c
                    ? 'bg-[#A855F7] text-white'
                    : 'bg-[#101622] text-[#94A3B8]'
                }`}
              >
                {WORD_CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </div>

        {/* Impostor Count */}
        <div className="flex items-center justify-between rounded-2xl bg-[#070A11] px-4 py-3">
          <span className="text-xs font-bold text-[#F4F6FA]">Quantidade de impostores</span>
          <div className="flex gap-1.5">
            {[1, 2].map((n) => {
              const disabled = n > maxImpostors;
              const active = Math.min(impostorCount, maxImpostors) === n;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={disabled}
                  onClick={() => setImpostorCount(n)}
                  className={`min-h-[36px] min-w-[40px] rounded-lg font-mono text-xs font-bold cursor-pointer ${
                    active
                      ? 'bg-[#E11D48] text-white'
                      : disabled
                        ? 'bg-[#101622] text-[#475569] cursor-not-allowed'
                        : 'bg-[#101622] text-[#94A3B8]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={playerNames.length < 3}
          onClick={handleStart}
          className={`flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl text-base font-black transition-all cursor-pointer ${
            playerNames.length >= 3
              ? 'bg-[#A855F7] text-white hover:bg-[#C084FC] active:scale-[0.98]'
              : 'bg-[#1B2436] text-[#64748B] cursor-not-allowed'
          }`}
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Distribuir palavras</span>
        </button>
      </section>
    </div>
  );
}
