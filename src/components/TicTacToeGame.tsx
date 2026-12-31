import { useState } from 'react';
import { Play, Plus, Trash2, Trophy, RotateCcw, ArrowRight, Hash } from 'lucide-react';
import { VelhaRecord } from '../types/game';
import { playTapSound, playVictorySound } from '../utils/sound';

interface TicTacToeGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveChampion: (record: VelhaRecord) => void;
  soundEnabled: boolean;
}

type VelhaPhase = 'SETUP' | 'PLAYING' | 'ROUND_END' | 'CHAMPION';
type Mark = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const TARGET_SCORE = 10;

function detectWinner(board: Mark[]): { mark: 'X' | 'O'; line: number[] } | null {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { mark: board[a] as 'X' | 'O', line };
    }
  }
  return null;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TicTacToeGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveChampion,
  soundEnabled,
}: TicTacToeGameProps) {
  const [phase, setPhase] = useState<VelhaPhase>('SETUP');
  const [nameInput, setNameInput] = useState('');

  const [scores, setScores] = useState<Record<string, number>>({});
  const [queue, setQueue] = useState<string[]>([]);
  const [playerX, setPlayerX] = useState('');
  const [playerO, setPlayerO] = useState('');
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [winLine, setWinLine] = useState<number[]>([]);
  const [roundOutcome, setRoundOutcome] = useState<{
    type: 'win' | 'draw';
    winnerName?: string;
    loserName?: string;
    mark?: 'X' | 'O';
  } | null>(null);
  const [champion, setChampion] = useState<string>('');

  const canStart = playerNames.length >= 2;

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const handleStartTournament = () => {
    if (playerNames.length < 2) return;
    const shuffled = shuffle(playerNames);
    const initialScores: Record<string, number> = {};
    playerNames.forEach((n) => {
      initialScores[n] = 0;
    });
    setScores(initialScores);
    setPlayerX(shuffled[0]);
    setPlayerO(shuffled[1]);
    setQueue(shuffled.slice(2));
    setBoard(Array(9).fill(null));
    setTurn('X');
    setWinLine([]);
    setRoundOutcome(null);
    setChampion('');
    setPhase('PLAYING');
  };

  const handleCellTap = (idx: number) => {
    if (phase !== 'PLAYING' || board[idx]) return;

    playTapSound(turn === 'X' ? 540 : 410, soundEnabled);
    const nextBoard = [...board];
    nextBoard[idx] = turn;
    setBoard(nextBoard);

    const win = detectWinner(nextBoard);
    if (win) {
      setWinLine(win.line);
      const winnerName = win.mark === 'X' ? playerX : playerO;
      const loserName = win.mark === 'X' ? playerO : playerX;
      const nextScore = (scores[winnerName] || 0) + 1;
      setScores((prev) => ({ ...prev, [winnerName]: nextScore }));
      setRoundOutcome({ type: 'win', winnerName, loserName, mark: win.mark });
      playVictorySound('citizens', soundEnabled);

      if (nextScore >= TARGET_SCORE) {
        setChampion(winnerName);
        onSaveChampion({
          id: `velha-${Date.now()}`,
          champion: winnerName,
          score: nextScore,
          targetScore: TARGET_SCORE,
          playedAt: new Date().toISOString(),
        });
        setPhase('CHAMPION');
      } else {
        setPhase('ROUND_END');
      }
      return;
    }

    if (nextBoard.every((cell) => cell !== null)) {
      setRoundOutcome({ type: 'draw' });
      setPhase('ROUND_END');
      return;
    }

    setTurn((t) => (t === 'X' ? 'O' : 'X'));
  };

  const handleNextMatch = () => {
    if (!roundOutcome) return;

    if (roundOutcome.type === 'draw') {
      // Swap X and O on rematch for fairness
      const prevX = playerX;
      const prevO = playerO;
      setPlayerX(prevO);
      setPlayerO(prevX);
    } else if (roundOutcome.winnerName && roundOutcome.loserName) {
      const winner = roundOutcome.winnerName;
      const loser = roundOutcome.loserName;

      if (queue.length > 0) {
        const nextChallenger = queue[0];
        const nextQueue = [...queue.slice(1), loser];
        setQueue(nextQueue);
        // Winner stays as X, challenger enters as O
        setPlayerX(winner);
        setPlayerO(nextChallenger);
      } else {
        // Only 2 players: swap sides
        setPlayerX(loser);
        setPlayerO(winner);
      }
    }

    setBoard(Array(9).fill(null));
    setWinLine([]);
    setTurn('X');
    setRoundOutcome(null);
    setPhase('PLAYING');
  };

  const sortedScores = Object.entries(scores).sort((a, b) => b[1] - a[1]);

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0EA5E9]/15 text-[#38BDF8]">
              <Hash className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Jogo da Velha
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Rei da Mesa: quem vence ganha +1 ponto e continua. Quem perde sai para o próximo. Meta: {TARGET_SCORE} pontos.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <form onSubmit={handleAddName} className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Nome do jogador"
                maxLength={24}
                className="min-h-[48px] flex-1 rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-base text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#0EA5E9]/70"
              />
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#0EA5E9] px-5 text-sm font-semibold text-[#0B0F17] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Adicionar
              </button>
            </form>

            {playerNames.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-white/15 py-10 text-center text-sm text-[#94A3B8]">
                Adicione pelo menos 2 jogadores para sortear o duelo.
              </p>
            ) : (
              <ul className="divide-y divide-white/8">
                {playerNames.map((n, idx) => (
                  <li key={`${n}-${idx}`} className="flex min-h-[48px] items-center justify-between">
                    <span className="text-base font-medium text-[#F4F6FA]">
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

            <button
              type="button"
              disabled={!canStart}
              onClick={handleStartTournament}
              className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl text-base font-bold transition-all cursor-pointer ${
                canStart
                  ? 'bg-[#0EA5E9] text-[#0B0F17] hover:bg-[#38BDF8] active:scale-[0.98]'
                  : 'bg-[#1B2436] text-[#64748B] cursor-not-allowed'
              }`}
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Sortear duelo</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'CHAMPION') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
        <section className="rounded-3xl border border-[#F59E0B]/50 bg-[#131A27] p-8 text-center">
          <Trophy className="mx-auto h-12 w-12 text-[#F59E0B]" />
          <p className="mt-3 text-xs font-semibold text-[#FBBF24]">Rei da Mesa</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#F4F6FA]">
            {champion} atingiu {TARGET_SCORE} pontos!
          </h1>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
          <h2 className="text-base font-bold text-[#F4F6FA]">Placar final</h2>
          <ul className="mt-3 divide-y divide-white/8">
            {sortedScores.map(([name, pts], i) => (
              <li key={name} className="flex min-h-[48px] items-center justify-between text-sm">
                <span className="font-semibold text-[#F4F6FA]">
                  <span className="font-mono text-xs text-[#F59E0B] mr-2.5 tabular-nums">
                    #{i + 1}
                  </span>
                  {name}
                </span>
                <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                  {pts} / {TARGET_SCORE}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleStartTournament}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#0EA5E9] text-base font-bold text-[#0B0F17] cursor-pointer"
          >
            <RotateCcw className="h-5 w-5" />
            Novo torneio
          </button>
          <button
            type="button"
            onClick={() => setPhase('SETUP')}
            className="flex min-h-[54px] items-center justify-center rounded-2xl border border-white/15 bg-[#131A27] text-base font-semibold text-[#F4F6FA] cursor-pointer"
          >
            Editar nomes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5 pb-8">
      {/* Matchup Header announcing X and O clearly */}
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`rounded-2xl border p-4 text-center transition-colors ${
            turn === 'X' && phase === 'PLAYING'
              ? 'border-[#F59E0B] bg-[#F59E0B]/12'
              : 'border-white/10 bg-[#131A27]'
          }`}
        >
          <p className="font-mono text-2xl font-extrabold text-[#FBBF24]">X</p>
          <p className="mt-1 truncate text-base font-bold text-[#F4F6FA]">{playerX}</p>
          <p className="text-xs text-[#94A3B8] tabular-nums">{scores[playerX] || 0} pts</p>
        </div>

        <div
          className={`rounded-2xl border p-4 text-center transition-colors ${
            turn === 'O' && phase === 'PLAYING'
              ? 'border-[#0EA5E9] bg-[#0EA5E9]/12'
              : 'border-white/10 bg-[#131A27]'
          }`}
        >
          <p className="font-mono text-2xl font-extrabold text-[#38BDF8]">O</p>
          <p className="mt-1 truncate text-base font-bold text-[#F4F6FA]">{playerO}</p>
          <p className="text-xs text-[#94A3B8] tabular-nums">{scores[playerO] || 0} pts</p>
        </div>
      </div>

      {/* Turn banner or round result */}
      {phase === 'PLAYING' ? (
        <p className="text-center text-sm font-semibold text-[#CBD5E1]">
          Vez de{' '}
          <strong className={turn === 'X' ? 'text-[#FBBF24]' : 'text-[#38BDF8]'}>
            {turn === 'X' ? playerX : playerO} ({turn})
          </strong>
        </p>
      ) : (
        <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#131A27] p-4 text-center">
          {roundOutcome?.type === 'win' ? (
            <>
              <p className="text-lg font-extrabold text-[#F4F6FA]">
                {roundOutcome.winnerName} venceu! +1 ponto
              </p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                {queue.length > 0
                  ? `${roundOutcome.loserName} sai e entra ${queue[0]}.`
                  : 'Revanche com lados trocados.'}
              </p>
            </>
          ) : (
            <p className="text-lg font-extrabold text-[#F4F6FA]">Empate! Joguem de novo.</p>
          )}
        </div>
      )}

      {/* 3x3 Tactile Board with custom animated SVG X/O marks */}
      <div className="game-card mx-auto grid aspect-square w-full max-w-[336px] grid-cols-3 gap-2.5 rounded-[28px] p-3">
        {board.map((cell, idx) => {
          const isWinCell = winLine.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'PLAYING' || !!cell}
              onClick={() => handleCellTap(idx)}
              className={`flex items-center justify-center rounded-2xl border transition-all ${
                isWinCell
                  ? 'border-[#10B981] bg-[#10B981]/20 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                  : 'border-white/[0.06] bg-[#070A11]/85 hover:bg-[#101622]'
              } ${phase === 'PLAYING' && !cell ? 'cursor-pointer active:scale-[0.94]' : 'cursor-default'}`}
              aria-label={`Casa ${idx + 1}${cell ? ` marcada com ${cell}` : ''}`}
            >
              {cell === 'X' && (
                <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
                  <line
                    x1="15"
                    y1="15"
                    x2="49"
                    y2="49"
                    stroke="#FBBF24"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    className="animate-stroke-draw"
                  />
                  <line
                    x1="49"
                    y1="15"
                    x2="15"
                    y2="49"
                    stroke="#FBBF24"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    className="animate-stroke-draw"
                  />
                </svg>
              )}
              {cell === 'O' && (
                <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r="18"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    className="animate-stroke-draw"
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>

      {phase === 'ROUND_END' && (
        <button
          type="button"
          onClick={handleNextMatch}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-bold text-[#0B0F17] hover:bg-[#FBBF24] cursor-pointer"
        >
          <span>{roundOutcome?.type === 'draw' ? 'Jogar revanche' : 'Próximo duelo'}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      )}

      {/* Live Scoreboard & Queue */}
      <div className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#F4F6FA]">Placar geral (até {TARGET_SCORE})</h3>
          {queue.length > 0 && (
            <span className="text-xs text-[#94A3B8]">
              Próximo: {queue[0]}
            </span>
          )}
        </div>
        <div className="mt-3 space-y-2.5">
          {sortedScores.map(([name, pts]) => (
            <div key={name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F4F6FA]">{name}</span>
                <span className="font-mono text-[#CBD5E1] tabular-nums">
                  {pts}/{TARGET_SCORE}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                <div
                  className="h-full rounded-full bg-[#0EA5E9] transition-all duration-300"
                  style={{ width: `${Math.min(100, (pts / TARGET_SCORE) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="mt-4 min-h-[40px] w-full text-xs font-medium text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
        >
          Reiniciar torneio
        </button>
      </div>
    </div>
  );
}
