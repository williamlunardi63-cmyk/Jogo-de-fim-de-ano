import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square, type PieceSymbol, type Color, type Move } from 'chess.js';
import {
  Crown,
  FlipVertical2,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Undo2,
  Users,
} from 'lucide-react';
import { ChessRecord } from '../types/game';
import { playChessMoveSound, playTapSound, playVictorySound } from '../utils/sound';
import { DragScrollBar } from './DragScrollBar';

interface ChessGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveResult: (record: ChessRecord) => void;
  soundEnabled: boolean;
}

type MoveRating = 'brilliant' | 'great' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

interface RatedMove {
  san: string;
  to: Square;
  from: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  rating: MoveRating;
  playerName: string;
  evalDelta: number;
}

interface FlyingPieceState {
  id: number;
  glyph: string;
  color: Color;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  started: boolean;
}

const RATING_META: Record<
  MoveRating,
  { symbol: string; label: string; bg: string; text: string; ring: string; glow: string }
> = {
  brilliant: {
    symbol: '!!',
    label: 'Brilhante',
    bg: 'bg-[#1BADA6]',
    text: 'text-white',
    ring: 'ring-[#5EEAD4]',
    glow: 'shadow-[0_0_16px_rgba(45,212,191,0.9)]',
  },
  great: {
    symbol: '!',
    label: 'Excelente',
    bg: 'bg-[#3B82F6]',
    text: 'text-white',
    ring: 'ring-[#93C5FD]',
    glow: 'shadow-[0_0_12px_rgba(59,130,246,0.85)]',
  },
  good: {
    symbol: '✓',
    label: 'Boa',
    bg: 'bg-[#81B64C]',
    text: 'text-[#070A11]',
    ring: 'ring-[#BEF264]',
    glow: 'shadow-[0_0_10px_rgba(129,182,76,0.7)]',
  },
  inaccuracy: {
    symbol: '?!',
    label: 'Imprecisão',
    bg: 'bg-[#F7C631]',
    text: 'text-[#070A11]',
    ring: 'ring-[#FDE047]',
    glow: 'shadow-[0_0_10px_rgba(247,198,49,0.7)]',
  },
  mistake: {
    symbol: '?',
    label: 'Erro',
    bg: 'bg-[#E58F2A]',
    text: 'text-[#070A11]',
    ring: 'ring-[#FDBA74]',
    glow: 'shadow-[0_0_10px_rgba(229,143,42,0.75)]',
  },
  blunder: {
    symbol: '??',
    label: 'Erro grave',
    bg: 'bg-[#CA3431]',
    text: 'text-white',
    ring: 'ring-[#FCA5A5]',
    glow: 'shadow-[0_0_16px_rgba(202,52,49,0.9)]',
  },
};

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3.2,
  r: 5,
  q: 9,
  k: 0,
};

const PIECE_GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function sqToCoords(sq: Square, flipped: boolean): { row: number; col: number } {
  const fIdx = FILES.indexOf(sq[0]);
  const rIdx = RANKS.indexOf(sq[1]);
  return flipped ? { row: 7 - rIdx, col: 7 - fIdx } : { row: rIdx, col: fIdx };
}

function evalPosition(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -999 : 999;
  }
  if (chess.isDraw() || chess.isStalemate()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      let val = PIECE_VALUES[piece.type];

      const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
      if (piece.type === 'p') {
        const adv = piece.color === 'w' ? 6 - r : r - 1;
        val += adv * 0.045 + (centerDist <= 2 ? 0.14 : 0);
      } else if (piece.type === 'n' || piece.type === 'b') {
        val += (7 - centerDist) * 0.05;
      } else if (piece.type === 'q') {
        val += (7 - centerDist) * 0.015;
      }

      score += piece.color === 'w' ? val : -val;
    }
  }

  if (chess.inCheck()) {
    score += chess.turn() === 'w' ? -0.35 : 0.35;
  }
  return score;
}

function evalAfterReply(fenAfterMove: string, moverColor: Color): number {
  const sim = new Chess(fenAfterMove);
  if (sim.isCheckmate()) return 999;
  if (sim.isDraw() || sim.isStalemate()) return 0;

  const replies = sim.moves({ verbose: true });
  if (replies.length === 0) return moverColor === 'w' ? evalPosition(sim) : -evalPosition(sim);

  const prioritized = replies.sort((a, b) => {
    const scoreA = (a.captured ? PIECE_VALUES[a.captured] * 2 : 0) + (a.san.includes('+') ? 2 : 0);
    const scoreB = (b.captured ? PIECE_VALUES[b.captured] * 2 : 0) + (b.san.includes('+') ? 2 : 0);
    return scoreB - scoreA;
  });

  const limit = Math.min(prioritized.length, 18);
  let worstForMover = Infinity;

  for (let i = 0; i < limit; i++) {
    sim.move(prioritized[i]);
    const raw = evalPosition(sim);
    const moverScore = moverColor === 'w' ? raw : -raw;
    if (moverScore < worstForMover) worstForMover = moverScore;
    sim.undo();
  }

  return worstForMover === Infinity ? 0 : worstForMover;
}

function rateMove(
  fenBefore: string,
  moveObj: Move,
  moverColor: Color,
  fenAfter: string
): { rating: MoveRating; delta: number } {
  const afterGame = new Chess(fenAfter);
  if (afterGame.isCheckmate()) {
    return { rating: 'brilliant', delta: 99 };
  }

  const beforeGame = new Chess(fenBefore);
  const rawBefore = evalPosition(beforeGame);
  const evalBeforeMover = moverColor === 'w' ? rawBefore : -rawBefore;

  const legalBefore = beforeGame.moves({ verbose: true });
  const prioritized = legalBefore.sort((a, b) => {
    const scoreA = (a.captured ? PIECE_VALUES[a.captured] * 2 : 0) + (a.san.includes('+') ? 2 : 0);
    const scoreB = (b.captured ? PIECE_VALUES[b.captured] * 2 : 0) + (b.san.includes('+') ? 2 : 0);
    return scoreB - scoreA;
  });

  const chosenScore = evalAfterReply(fenAfter, moverColor);

  let bestScore = chosenScore;
  const sampleLimit = Math.min(prioritized.length, 10);
  for (let i = 0; i < sampleLimit; i++) {
    const cand = prioritized[i];
    if (cand.from === moveObj.from && cand.to === moveObj.to) continue;
    beforeGame.move(cand);
    const sc = evalAfterReply(beforeGame.fen(), moverColor);
    if (sc > bestScore) bestScore = sc;
    beforeGame.undo();
  }

  const delta = chosenScore - bestScore;
  const movedVal = PIECE_VALUES[moveObj.piece];
  const capVal = moveObj.captured ? PIECE_VALUES[moveObj.captured] : 0;
  const isSacrifice =
    movedVal >= 3 &&
    movedVal > capVal + 1.2 &&
    afterGame.isAttacked(moveObj.to, moverColor === 'w' ? 'b' : 'w') &&
    chosenScore >= evalBeforeMover + 0.5 &&
    delta >= -0.25;

  if (isSacrifice) return { rating: 'brilliant', delta };
  if (
    delta >= -0.15 &&
    (moveObj.san.includes('+') || capVal >= 3 || chosenScore - evalBeforeMover >= 1.3)
  ) {
    return { rating: 'great', delta };
  }
  if (delta >= -0.5) return { rating: 'good', delta };
  if (delta >= -1.25) return { rating: 'inaccuracy', delta };
  if (delta >= -2.6) return { rating: 'mistake', delta };
  return { rating: 'blunder', delta };
}

export function ChessGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveResult,
  soundEnabled,
}: ChessGameProps) {
  const [phase, setPhase] = useState<'SETUP' | 'PLAYING' | 'GAME_OVER'>('SETUP');
  const [mode, setMode] = useState<'1x1' | '2x2'>('1x1');
  const [nameInput, setNameInput] = useState('');
  const [flipped, setFlipped] = useState(false);

  const [w1, setW1] = useState('');
  const [w2, setW2] = useState('');
  const [b1, setB1] = useState('');
  const [b2, setB2] = useState('');

  const [fen, setFen] = useState(() => new Chess().fen());
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [ratedHistory, setRatedHistory] = useState<RatedMove[]>([]);
  const [savedOnce, setSavedOnce] = useState(false);
  const [flying, setFlying] = useState<FlyingPieceState | null>(null);
  const [captureFlashSq, setCaptureFlashSq] = useState<Square | null>(null);

  const chess = useMemo(() => new Chess(fen), [fen]);

  // Trigger smooth flying slide on mount of a new move
  useEffect(() => {
    if (!flying || flying.started) return;
    const raf = window.requestAnimationFrame(() => {
      setFlying((prev) => (prev ? { ...prev, started: true } : null));
    });
    const done = window.setTimeout(() => setFlying(null), 290);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, [flying]);

  useEffect(() => {
    if (!captureFlashSq) return;
    const id = window.setTimeout(() => setCaptureFlashSq(null), 460);
    return () => window.clearTimeout(id);
  }, [captureFlashSq]);

  const effectivePlayers = useMemo(() => {
    const fallback = (v: string, d: string) => (v.trim() ? v.trim() : d);
    const p1 = fallback(w1, playerNames[0] || 'Brancas 1');
    const p2 = fallback(b1, playerNames[1] || 'Pretas 1');
    const p3 = fallback(w2, playerNames[2] || 'Brancas 2');
    const p4 = fallback(b2, playerNames[3] || 'Pretas 2');
    return mode === '1x1'
      ? { white: [p1], black: [p2], turnOrder: [p1, p2] }
      : { white: [p1, p3], black: [p2, p4], turnOrder: [p1, p2, p3, p4] };
  }, [mode, w1, w2, b1, b2, playerNames]);

  const activeTurnIndex = ratedHistory.length % effectivePlayers.turnOrder.length;
  const activePlayerName = effectivePlayers.turnOrder[activeTurnIndex];
  const lastMove = ratedHistory[ratedHistory.length - 1] ?? null;

  const legalTargets = useMemo(() => {
    if (!selectedSq) return new Set<Square>();
    const moves = chess.moves({ square: selectedSq, verbose: true });
    return new Set<Square>(moves.map((m) => m.to));
  }, [chess, selectedSq]);

  // Captured pieces & material balance
  const capturedSummary = useMemo(() => {
    const whiteCaptured: PieceSymbol[] = [];
    const blackCaptured: PieceSymbol[] = [];
    let whiteMat = 0;
    let blackMat = 0;

    ratedHistory.forEach((m) => {
      if (m.captured) {
        if (m.color === 'w') {
          whiteCaptured.push(m.captured);
          whiteMat += PIECE_VALUES[m.captured];
        } else {
          blackCaptured.push(m.captured);
          blackMat += PIECE_VALUES[m.captured];
        }
      }
    });

    const sortByVal = (a: PieceSymbol, b: PieceSymbol) => PIECE_VALUES[b] - PIECE_VALUES[a];
    whiteCaptured.sort(sortByVal);
    blackCaptured.sort(sortByVal);

    return {
      whiteCaptured,
      blackCaptured,
      diff: Math.round(whiteMat - blackMat),
    };
  }, [ratedHistory]);

  const currentEval = useMemo(() => evalPosition(chess), [chess]);
  const whitePct = Math.max(8, Math.min(92, 50 + currentEval * 7));

  const kingInCheckSq = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [chess]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const handleStart = () => {
    playTapSound(520, soundEnabled);
    setFen(new Chess().fen());
    setSelectedSq(null);
    setRatedHistory([]);
    setSavedOnce(false);
    setFlying(null);
    setCaptureFlashSq(null);
    setPhase('PLAYING');
  };

  const handleSquareTap = (sq: Square) => {
    if (phase !== 'PLAYING' || chess.isGameOver()) return;

    const piece = chess.get(sq);
    if (selectedSq && legalTargets.has(sq)) {
      const fenBefore = chess.fen();
      const moverColor = chess.turn();
      const moverName = activePlayerName;

      const gameCopy = new Chess(fenBefore);
      const result = gameCopy.move({ from: selectedSq, to: sq, promotion: 'q' });
      if (!result) {
        setSelectedSq(null);
        return;
      }

      const fenAfter = gameCopy.fen();
      const evaluated = rateMove(fenBefore, result, moverColor, fenAfter);

      const fromCoords = sqToCoords(result.from, flipped);
      const toCoords = sqToCoords(result.to, flipped);
      setFlying({
        id: Date.now(),
        glyph: PIECE_GLYPHS[moverColor][result.piece],
        color: moverColor,
        fromRow: fromCoords.row,
        fromCol: fromCoords.col,
        toRow: toCoords.row,
        toCol: toCoords.col,
        started: false,
      });

      if (result.captured) {
        setCaptureFlashSq(result.to);
      }

      const newRated: RatedMove = {
        san: result.san,
        from: result.from,
        to: result.to,
        color: moverColor,
        piece: result.piece,
        captured: result.captured,
        rating: evaluated.rating,
        playerName: moverName,
        evalDelta: evaluated.delta,
      };

      const nextHistory = [...ratedHistory, newRated];
      setFen(fenAfter);
      setSelectedSq(null);
      setRatedHistory(nextHistory);
      playChessMoveSound(evaluated.rating, soundEnabled);

      if (gameCopy.isGameOver() && !savedOnce) {
        setSavedOnce(true);
        const winnerTeam: 'white' | 'black' | 'draw' = gameCopy.isCheckmate()
          ? moverColor === 'w'
            ? 'white'
            : 'black'
          : 'draw';

        const reason = gameCopy.isCheckmate()
          ? 'Xeque-mate'
          : gameCopy.isStalemate()
            ? 'Rei afogado (empate)'
            : gameCopy.isThreefoldRepetition()
              ? 'Repetição tripla'
              : gameCopy.isInsufficientMaterial()
                ? 'Material insuficiente'
                : 'Empate';

        const winners =
          winnerTeam === 'white'
            ? effectivePlayers.white
            : winnerTeam === 'black'
              ? effectivePlayers.black
              : [];
        const losers =
          winnerTeam === 'white'
            ? effectivePlayers.black
            : winnerTeam === 'black'
              ? effectivePlayers.white
              : [];

        onSaveResult({
          id: `chess-${Date.now()}`,
          mode,
          winners,
          losers,
          winnerTeam,
          reason,
          movesCount: nextHistory.length,
          brilliantCount: nextHistory.filter((m) => m.rating === 'brilliant').length,
          playedAt: new Date().toISOString(),
        });
        playVictorySound('citizens', soundEnabled);
        setPhase('GAME_OVER');
      }
      return;
    }

    if (piece && piece.color === chess.turn()) {
      playTapSound(420, soundEnabled);
      setSelectedSq(selectedSq === sq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const handleUndo = () => {
    if (ratedHistory.length === 0) return;
    playTapSound(360, soundEnabled);
    const rebuilt = new Chess();
    const trimmed = ratedHistory.slice(0, -1);
    trimmed.forEach((m) => {
      rebuilt.move({ from: m.from, to: m.to, promotion: 'q' });
    });
    setFen(rebuilt.fen());
    setRatedHistory(trimmed);
    setSelectedSq(null);
    setFlying(null);
    setSavedOnce(false);
    setPhase('PLAYING');
  };

  if (phase === 'SETUP') {
    const pickOptions = playerNames.length > 0 ? playerNames : [];

    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#81B64C]/18 text-[#A3E635] shrink-0">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Xadrez
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Tabuleiro clássico com peças animadas e avaliação Brilhante !!, Boa ✓ e Erro ?.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#070A11] p-1.5">
            {(['1x1', '2x2'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  playTapSound(520, soundEnabled);
                  setMode(m);
                }}
                className={`min-h-[46px] rounded-xl text-sm font-extrabold transition-colors cursor-pointer ${
                  mode === m ? 'bg-[#81B64C] text-[#070A11]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {m === '1x1' ? '1 × 1 Clássico' : '2 × 2 Em Dupla'}
              </button>
            ))}
          </div>

          {mode === '2x2' && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#81B64C]/10 px-3.5 py-2.5 text-xs text-[#D9F99D]">
              <Users className="h-4 w-4 shrink-0" />
              <span>Ordem alternada: Brancas 1 → Pretas 1 → Brancas 2 → Pretas 2.</span>
            </div>
          )}

          <form onSubmit={handleAddName} className="mt-4 flex gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Adicionar nome"
              maxLength={24}
              className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#81B64C]"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#81B64C] px-4 text-sm font-bold text-[#070A11] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Adicionar
            </button>
          </form>

          {playerNames.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {playerNames.map((n, idx) => (
                <li
                  key={`${n}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B101B] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1]"
                >
                  <span>{n}</span>
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(idx)}
                    aria-label={`Remover ${n}`}
                    className="text-[#64748B] hover:text-[#FB7185] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#070A11] p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-[#F4F6FA]">♔ Time Brancas</p>
              <label className="block space-y-1 text-[11px] text-[#94A3B8]">
                <span>Brancas 1</span>
                {pickOptions.length > 0 ? (
                  <select
                    value={w1 || pickOptions[0] || ''}
                    onChange={(e) => setW1(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                  >
                    {pickOptions.map((n) => (
                      <option key={`w1-${n}`} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={w1}
                    onChange={(e) => setW1(e.target.value)}
                    placeholder="Brancas 1"
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                  />
                )}
              </label>

              {mode === '2x2' && (
                <label className="block space-y-1 text-[11px] text-[#94A3B8]">
                  <span>Brancas 2</span>
                  {pickOptions.length > 0 ? (
                    <select
                      value={w2 || pickOptions[2] || pickOptions[0] || ''}
                      onChange={(e) => setW2(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                    >
                      {pickOptions.map((n) => (
                        <option key={`w2-${n}`} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={w2}
                      onChange={(e) => setW2(e.target.value)}
                      placeholder="Brancas 2"
                      className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                    />
                  )}
                </label>
              )}
            </div>

            <div className="rounded-2xl bg-[#070A11] p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-[#CBD5E1]">♚ Time Pretas</p>
              <label className="block space-y-1 text-[11px] text-[#94A3B8]">
                <span>Pretas 1</span>
                {pickOptions.length > 0 ? (
                  <select
                    value={b1 || pickOptions[1] || pickOptions[0] || ''}
                    onChange={(e) => setB1(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                  >
                    {pickOptions.map((n) => (
                      <option key={`b1-${n}`} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={b1}
                    onChange={(e) => setB1(e.target.value)}
                    placeholder="Pretas 1"
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                  />
                )}
              </label>

              {mode === '2x2' && (
                <label className="block space-y-1 text-[11px] text-[#94A3B8]">
                  <span>Pretas 2</span>
                  {pickOptions.length > 0 ? (
                    <select
                      value={b2 || pickOptions[3] || pickOptions[1] || pickOptions[0] || ''}
                      onChange={(e) => setB2(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                    >
                      {pickOptions.map((n) => (
                        <option key={`b2-${n}`} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={b2}
                      onChange={(e) => setB2(e.target.value)}
                      placeholder="Pretas 2"
                      className="min-h-[42px] w-full rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA]"
                    />
                  )}
                </label>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#81B64C] text-base font-extrabold text-[#070A11] shadow-[0_12px_28px_-10px_rgba(129,182,76,0.5)] active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Iniciar partida</span>
          </button>
        </section>
      </div>
    );
  }

  const lastMeta = lastMove ? RATING_META[lastMove.rating] : null;
  const gameOverTitle = chess.isCheckmate()
    ? `${lastMove?.color === 'w' ? 'Brancas' : 'Pretas'} venceram por xeque-mate!`
    : 'Empate!';

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div className="mx-auto w-full max-w-lg space-y-2.5 pb-6">
      {/* Turn Bar + Flip Button */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#131B2B] to-[#0D131F] px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#94A3B8]">
              {phase === 'GAME_OVER'
                ? 'Partida encerrada'
                : `Vez de (${chess.turn() === 'w' ? 'Brancas ♔' : 'Pretas ♚'})`}
            </p>
            <p className="truncate text-lg font-extrabold text-[#F4F6FA]">
              {phase === 'GAME_OVER' ? gameOverTitle : activePlayerName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {chess.inCheck() && phase === 'PLAYING' && (
              <span className="animate-pulse rounded-xl bg-[#CA3431] px-2.5 py-1 text-xs font-extrabold text-white shadow-lg shadow-[#CA3431]/40">
                XEQUE!
              </span>
            )}
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label="Girar tabuleiro"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#CBD5E1] hover:bg-white/12 cursor-pointer"
            >
              <FlipVertical2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {mode === '2x2' && phase === 'PLAYING' && (
          <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[10px] font-bold">
            {effectivePlayers.turnOrder.map((p, idx) => {
              const isWhite = idx === 0 || idx === 2;
              const isNow = idx === activeTurnIndex;
              return (
                <div
                  key={`${p}-${idx}`}
                  className={`truncate rounded-lg px-1.5 py-1 transition-all ${
                    isNow
                      ? 'bg-[#81B64C] text-[#070A11] shadow-md'
                      : isWhite
                        ? 'bg-white/12 text-white/80'
                        : 'bg-[#070A11] text-[#94A3B8]'
                  }`}
                >
                  {isWhite ? '♔ ' : '♚ '}
                  {p}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Black Captured Tray + Eval Bar */}
      <div className="flex items-center justify-between gap-2 px-1 text-xs">
        <div className="flex min-h-[22px] items-center gap-0.5 text-base leading-none text-white/85">
          {capturedSummary.blackCaptured.map((p, i) => (
            <span key={`bc-${i}`}>{PIECE_GLYPHS.w[p]}</span>
          ))}
          {capturedSummary.diff < 0 && (
            <span className="ml-1 font-mono text-[11px] font-bold text-[#94A3B8]">
              +{Math.abs(capturedSummary.diff)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-bold text-[#CBD5E1] tabular-nums">
            {currentEval > 0 ? `+${currentEval.toFixed(1)}` : currentEval.toFixed(1)}
          </span>
          <div className="h-2 w-24 overflow-hidden rounded-full bg-[#1E293B] border border-white/12">
            <div
              className="h-full bg-gradient-to-r from-[#F8FAFC] to-[#CBD5E1] transition-all duration-300"
              style={{ width: `${whitePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Luxury Framed Animated Chessboard */}
      <div className="rounded-[20px] border-[5px] border-[#3E2723] bg-[#241612] p-1 shadow-[0_22px_50px_-14px_rgba(0,0,0,0.92)]">
        <div className="relative grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-[12px] select-none">
          {displayRanks.map((rank, rIdx) =>
            displayFiles.map((file, cIdx) => {
              const sq = `${file}${rank}` as Square;
              const isLight = (rIdx + cIdx) % 2 === 0;
              const piece = chess.get(sq);
              const isSelected = selectedSq === sq;
              const isTarget = legalTargets.has(sq);
              const isLast = lastMove?.from === sq || lastMove?.to === sq;
              const isCheckKing = kingInCheckSq === sq;
              const isBadgeSq = lastMove?.to === sq && lastMeta && !flying;
              const isCaptureFlash = captureFlashSq === sq;
              const hideForFlight = flying !== null && lastMove?.to === sq;

              let bgClass = isLight ? 'bg-[#EEEED2]' : 'bg-[#6A9B59]';
              if (isLast) bgClass = isLight ? 'bg-[#F6F688]' : 'bg-[#BACA44]';
              if (isSelected) bgClass = 'bg-[#F7DC6F] ring-2 ring-inset ring-[#F59E0B]';
              if (isCheckKing) bgClass = 'bg-[#DC2626] animate-pulse';

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareTap(sq)}
                  aria-label={`Casa ${sq}`}
                  className={`relative flex items-center justify-center transition-colors ${bgClass} cursor-pointer active:brightness-95`}
                >
                  {cIdx === 0 && (
                    <span
                      className={`pointer-events-none absolute left-0.5 top-0.5 text-[9px] font-bold leading-none ${
                        isLight ? 'text-[#6A9B59]' : 'text-[#EEEED2]'
                      }`}
                    >
                      {rank}
                    </span>
                  )}
                  {rIdx === 7 && (
                    <span
                      className={`pointer-events-none absolute bottom-0.5 right-0.5 text-[9px] font-bold leading-none ${
                        isLight ? 'text-[#6A9B59]' : 'text-[#EEEED2]'
                      }`}
                    >
                      {file}
                    </span>
                  )}

                  {isCaptureFlash && (
                    <span className="pointer-events-none absolute inset-1 rounded-full border-4 border-[#FDE047] animate-ping" />
                  )}

                  {isTarget && !piece && (
                    <span className="h-[28%] w-[28%] rounded-full bg-black/22 shadow-inner" />
                  )}
                  {isTarget && piece && (
                    <span className="pointer-events-none absolute inset-[5%] rounded-full border-4 border-black/28" />
                  )}

                  {piece && !hideForFlight && (
                    <span
                      className={`text-[clamp(1.75rem,8.8vw,3rem)] leading-none transition-transform duration-150 ${
                        isSelected ? 'scale-112 -translate-y-0.5' : ''
                      } ${
                        piece.color === 'w'
                          ? 'text-[#FFFDF5] drop-shadow-[0_2px_2px_rgba(15,23,42,0.9)]'
                          : 'text-[#0F172A] drop-shadow-[0_1px_0.8px_rgba(255,255,255,0.38)]'
                      }`}
                    >
                      {PIECE_GLYPHS[piece.color][piece.type]}
                    </span>
                  )}

                  {isBadgeSq && lastMeta && (
                    <span
                      className={`pointer-events-none absolute -right-0.5 -top-0.5 z-20 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black ring-1 ${lastMeta.bg} ${lastMeta.text} ${lastMeta.ring} ${lastMeta.glow} ${
                        lastMove?.rating === 'brilliant' ? 'animate-bounce' : ''
                      }`}
                    >
                      {lastMeta.symbol}
                    </span>
                  )}
                </button>
              );
            })
          )}

          {/* Smooth Flying Piece Slide Overlay */}
          {flying && (
            <div
              key={flying.id}
              className="pointer-events-none absolute left-0 top-0 z-30 flex h-[12.5%] w-[12.5%] items-center justify-center transition-transform duration-280 ease-out"
              style={{
                transform: `translate(${(flying.started ? flying.toCol : flying.fromCol) * 100}%, ${(flying.started ? flying.toRow : flying.fromRow) * 100}%) scale(${flying.started ? 1.04 : 1.18})`,
              }}
            >
              <span
                className={`text-[clamp(1.75rem,8.8vw,3rem)] leading-none ${
                  flying.color === 'w'
                    ? 'text-[#FFFDF5] drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]'
                    : 'text-[#0F172A] drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]'
                }`}
              >
                {flying.glyph}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* White Captured Tray */}
      <div className="flex min-h-[22px] items-center gap-0.5 px-1 text-base leading-none text-[#0F172A] bg-white/10 rounded-lg py-0.5 w-fit">
        {capturedSummary.whiteCaptured.map((p, i) => (
          <span key={`wc-${i}`}>{PIECE_GLYPHS.b[p]}</span>
        ))}
        {capturedSummary.diff > 0 && (
          <span className="ml-1 px-1 font-mono text-[11px] font-bold text-[#34D399]">
            +{capturedSummary.diff}
          </span>
        )}
      </div>

      {/* Latest Move Quality Strip */}
      {lastMove && lastMeta && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101622] px-4 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-9 min-w-9 items-center justify-center rounded-full px-1.5 text-xs font-black ${lastMeta.bg} ${lastMeta.text} ${lastMeta.glow}`}
            >
              {lastMeta.symbol}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-[#F4F6FA]">
                {lastMeta.label}{' '}
                <span className="font-mono text-xs text-[#94A3B8]">({lastMove.san})</span>
              </p>
              <p className="truncate text-[11px] text-[#94A3B8]">Jogado por {lastMove.playerName}</p>
            </div>
          </div>
          {phase === 'GAME_OVER' && <Trophy className="h-5 w-5 text-[#FBBF24] shrink-0" />}
        </div>
      )}

      {/* Draggable Move History Strip */}
      {ratedHistory.length > 0 && (
        <DragScrollBar
          ariaLabel="Histórico de lances"
          className="rounded-xl border border-white/8 bg-[#0B101B] p-1.5"
          innerClassName="flex gap-1.5"
        >
          {ratedHistory.map((m, idx) => {
            const meta = RATING_META[m.rating];
            return (
              <div
                key={`${m.san}-${idx}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#131A27] px-2 py-1 font-mono text-[11px] font-semibold text-[#E2E8F0]"
              >
                <span className="text-[#64748B]">{idx + 1}.</span>
                <span>{m.san}</span>
                <span className={`inline-block h-2 w-2 rounded-full ${meta.bg}`} />
              </div>
            );
          })}
        </DragScrollBar>
      )}

      {/* Actions */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={handleUndo}
          disabled={ratedHistory.length === 0}
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#101622] text-xs font-bold text-[#CBD5E1] disabled:opacity-40 cursor-pointer"
        >
          <Undo2 className="h-4 w-4" />
          Voltar
        </button>
        <button
          type="button"
          onClick={handleStart}
          className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#81B64C] text-xs font-extrabold text-[#070A11] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Reiniciar
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="flex min-h-[46px] items-center justify-center rounded-xl border border-white/10 bg-[#101622] text-xs font-bold text-[#94A3B8] cursor-pointer"
        >
          Configurar
        </button>
      </div>
    </div>
  );
}
