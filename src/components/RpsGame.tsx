import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Play, Plus, RotateCcw, Scissors, Trash2, Trophy } from 'lucide-react';
import { RpsRecord } from '../types/game';
import { playRpsClash, playTapSound } from '../utils/sound';
import { RpsBattleCanvas } from './RpsBattleCanvas';

interface RpsGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveResult: (record: RpsRecord) => void;
  soundEnabled: boolean;
}

type Choice = 'rock' | 'paper' | 'scissors';
type Phase = 'SETUP' | 'P1_PICK' | 'TRANSITION' | 'P2_PICK' | 'CLASH';

const CHOICE_META: Record<Choice, { label: string; emoji: string; accent: string }> = {
  rock: { label: 'Pedra', emoji: '🪨', accent: 'from-[#64748B] to-[#334155]' },
  paper: { label: 'Papel', emoji: '📄', accent: 'from-[#E2E8F0] to-[#94A3B8]' },
  scissors: { label: 'Tesoura', emoji: '✂️', accent: 'from-[#FB7185] to-[#E11D48]' },
};

function judgeRps(p1: Choice, p2: Choice): 'p1' | 'p2' | 'draw' {
  if (p1 === p2) return 'draw';
  if (
    (p1 === 'rock' && p2 === 'scissors') ||
    (p1 === 'scissors' && p2 === 'paper') ||
    (p1 === 'paper' && p2 === 'rock')
  ) {
    return 'p1';
  }
  return 'p2';
}

function getActionPhrase(win: Choice): string {
  if (win === 'rock') return 'Pedra quebrou a tesoura em vários pedaços!';
  if (win === 'scissors') return 'Tesoura picotou o papel em pedacinhos!';
  return 'Papel engoliu e embrulhou a pedra!';
}

export function RpsGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveResult,
  soundEnabled,
}: RpsGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [p1Name, setP1Name] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [p1Choice, setP1Choice] = useState<Choice | null>(null);
  const [p2Choice, setP2Choice] = useState<Choice | null>(null);
  const [transitionLeft, setTransitionLeft] = useState(2);
  const [score, setScore] = useState({ p1: 0, p2: 0, draw: 0 });
  const [clashStep, setClashStep] = useState(0);
  const [replayKey, setReplayKey] = useState(0);

  const player1 = p1Name.trim() || playerNames[0] || 'Jogador 1';
  const player2 = p2Name.trim() || playerNames[1] || 'Jogador 2';

  // 2-second darkened handoff transition so Player 2 can't peek & knows P1 locked in
  useEffect(() => {
    if (phase !== 'TRANSITION') return;
    if (transitionLeft <= 0) {
      setPhase('P2_PICK');
      return;
    }
    const id = window.setTimeout(() => setTransitionLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [phase, transitionLeft]);

  const handleBattleImpact = useCallback(() => {
    setClashStep(1);
    playRpsClash(soundEnabled);
  }, [soundEnabled]);

  const handleBattleFinish = useCallback(() => {
    setClashStep(2);
  }, []);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const startRound = () => {
    playTapSound(520, soundEnabled);
    setP1Choice(null);
    setP2Choice(null);
    setPhase('P1_PICK');
  };

  const pickP1 = (choice: Choice) => {
    playTapSound(440, soundEnabled);
    setP1Choice(choice);
    setTransitionLeft(2);
    setPhase('TRANSITION');
  };

  const pickP2 = (choice: Choice) => {
    if (!p1Choice) return;
    playTapSound(560, soundEnabled);
    setP2Choice(choice);

    const outcome = judgeRps(p1Choice, choice);
    setScore((prev) => ({
      p1: prev.p1 + (outcome === 'p1' ? 1 : 0),
      p2: prev.p2 + (outcome === 'p2' ? 1 : 0),
      draw: prev.draw + (outcome === 'draw' ? 1 : 0),
    }));

    onSaveResult({
      id: `rps-${Date.now()}`,
      player1,
      player2,
      winner: outcome === 'p1' ? player1 : outcome === 'p2' ? player2 : 'draw',
      p1Choice,
      p2Choice: choice,
      playedAt: new Date().toISOString(),
    });

    setPhase('CLASH');
  };

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EC4899]/18 text-[#F472B6] shrink-0">
              <Scissors className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#F4F6FA]">Pedra, Papel e Tesoura</h1>
              <p className="text-xs text-[#94A3B8]">
                Duelo para 2 pessoas com tela escura de 2s e aviso de jogada confirmada.
              </p>
            </div>
          </div>

          <form onSubmit={handleAddName} className="mt-5 flex gap-2">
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
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#EC4899] px-4 text-sm font-bold text-[#070A11] cursor-pointer whitespace-nowrap"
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
            <label className="space-y-1 text-xs text-[#94A3B8]">
              <span>Jogador 1</span>
              {playerNames.length > 0 ? (
                <select
                  value={p1Name || playerNames[0] || ''}
                  onChange={(e) => setP1Name(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm font-semibold text-[#F4F6FA]"
                >
                  {playerNames.map((n) => (
                    <option key={`p1-${n}`} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  placeholder="Jogador 1"
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm text-[#F4F6FA]"
                />
              )}
            </label>

            <label className="space-y-1 text-xs text-[#94A3B8]">
              <span>Jogador 2</span>
              {playerNames.length > 0 ? (
                <select
                  value={p2Name || playerNames[1] || playerNames[0] || ''}
                  onChange={(e) => setP2Name(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm font-semibold text-[#F4F6FA]"
                >
                  {playerNames.map((n) => (
                    <option key={`p2-${n}`} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  placeholder="Jogador 2"
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm text-[#F4F6FA]"
                />
              )}
            </label>
          </div>

          <button
            type="button"
            onClick={() => {
              setScore({ p1: 0, p2: 0, draw: 0 });
              startRound();
            }}
            className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#EC4899] text-base font-extrabold text-[#070A11] active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Começar duelo</span>
          </button>
        </section>
      </div>
    );
  }

  // Darkened privacy transition for 2 seconds
  if (phase === 'TRANSITION') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020307] px-6 text-center">
        <CheckCircle2 className="h-14 w-14 text-[#34D399]" />
        <p className="mt-4 text-sm font-bold text-[#34D399]">
          {player1} já escolheu!
        </p>
        <h2 className="mt-2 text-3xl font-extrabold text-white">
          Passe para {player2}
        </h2>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Tela escurecida para ninguém espiar.
        </p>
        <div className="mt-8 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#EC4899]/50 bg-[#EC4899]/10 font-mono text-5xl font-black text-white tabular-nums">
          {transitionLeft}
        </div>
      </div>
    );
  }

  if (phase === 'P1_PICK' || phase === 'P2_PICK') {
    const isP2 = phase === 'P2_PICK';
    const current = isP2 ? player2 : player1;

    return (
      <div className="mx-auto w-full max-w-md space-y-5 pb-6">
        {/* Live Scoreboard */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#101622] p-3 text-center">
          <div>
            <p className="truncate text-[11px] font-semibold text-[#94A3B8]">{player1}</p>
            <p className="font-mono text-2xl font-black text-[#38BDF8] tabular-nums">{score.p1}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#64748B]">Empates</p>
            <p className="font-mono text-xl font-bold text-[#94A3B8] tabular-nums">{score.draw}</p>
          </div>
          <div>
            <p className="truncate text-[11px] font-semibold text-[#94A3B8]">{player2}</p>
            <p className="font-mono text-2xl font-black text-[#F472B6] tabular-nums">{score.p2}</p>
          </div>
        </div>

        {/* Explicit lock-in status indicator so opponent NEVER waits guessing */}
        {isP2 ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#10B981]/40 bg-[#10B981]/15 px-4 py-3 text-sm font-bold text-[#34D399]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{player1} já escolheu! Sua vez, {player2}.</span>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#101622]/70 px-4 py-3 text-center text-xs font-semibold text-[#94A3B8]">
            {player2} — olhe para o outro lado enquanto {player1} escolhe.
          </div>
        )}

        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F472B6]">
            {isP2 ? 'Vez do Jogador 2' : 'Vez do Jogador 1'}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">{current}</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">Escolha em segredo:</p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {(['rock', 'paper', 'scissors'] as Choice[]).map((c) => {
            const meta = CHOICE_META[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => (isP2 ? pickP2(c) : pickP1(c))}
                className={`flex min-h-[82px] items-center justify-between rounded-2xl bg-gradient-to-r ${meta.accent} px-6 text-left shadow-lg active:scale-[0.97] transition-transform cursor-pointer`}
              >
                <span className="text-2xl font-black text-[#070A11]">{meta.label}</span>
                <span className="text-5xl leading-none">{meta.emoji}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // CLASH animation screen
  const outcome = p1Choice && p2Choice ? judgeRps(p1Choice, p2Choice) : 'draw';
  const winnerChoice = outcome === 'p1' ? p1Choice : outcome === 'p2' ? p2Choice : null;
  const winnerName = outcome === 'p1' ? player1 : outcome === 'p2' ? player2 : null;

  return (
    <div className="mx-auto w-full max-w-md space-y-4 pb-6 text-center">
      {/* Live Scoreboard */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#101622] p-3">
        <div>
          <p className="truncate text-[11px] text-[#94A3B8]">{player1}</p>
          <p className="font-mono text-2xl font-black text-[#38BDF8] tabular-nums">{score.p1}</p>
        </div>
        <div>
          <p className="text-[11px] text-[#64748B]">Empates</p>
          <p className="font-mono text-xl font-bold text-[#94A3B8] tabular-nums">{score.draw}</p>
        </div>
        <div>
          <p className="truncate text-[11px] text-[#94A3B8]">{player2}</p>
          <p className="font-mono text-2xl font-black text-[#F472B6] tabular-nums">{score.p2}</p>
        </div>
      </div>

      {/* Animated Battle Arena */}
      <section className="game-card overflow-hidden rounded-[26px] p-3 sm:p-4 space-y-4">
        {p1Choice && p2Choice && (
          <RpsBattleCanvas
            key={`${replayKey}-${p1Choice}-${p2Choice}`}
            p1Choice={p1Choice}
            p2Choice={p2Choice}
            outcome={outcome}
            p1Name={player1}
            p2Name={player2}
            onImpact={handleBattleImpact}
            onFinish={handleBattleFinish}
          />
        )}

        <div className="min-h-[64px] flex flex-col items-center justify-center px-2">
          {clashStep >= 2 ? (
            outcome === 'draw' ? (
              <h2 className="text-2xl font-black text-[#FBBF24]">Empate!</h2>
            ) : (
              <>
                <div className="flex items-center justify-center gap-2 text-[#34D399]">
                  <Trophy className="h-6 w-6" />
                  <h2 className="text-2xl font-black">{winnerName} venceu!</h2>
                </div>
                {winnerChoice && (
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-[#CBD5E1]">
                    {getActionPhrase(winnerChoice)}
                  </p>
                )}
              </>
            )
          ) : (
            <p className="text-sm font-bold text-[#94A3B8]">
              {clashStep === 0 ? 'Batalha começando...' : 'Impacto!'}
            </p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            setClashStep(0);
            setReplayKey((k) => k + 1);
          }}
          className="game-card flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl text-xs font-bold text-[#38BDF8] cursor-pointer"
        >
          <Play className="h-4 w-4 fill-current" />
          Replay
        </button>
        <button
          type="button"
          onClick={startRound}
          className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl bg-[#EC4899] text-xs font-extrabold text-[#070A11] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Próxima
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="game-card flex min-h-[54px] items-center justify-center rounded-2xl text-sm font-bold text-[#F4F6FA] cursor-pointer"
        >
          Trocar dupla
        </button>
      </div>
    </div>
  );
}
