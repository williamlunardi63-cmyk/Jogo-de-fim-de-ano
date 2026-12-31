import { useEffect, useState } from 'react';
import {
  BellRing,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Skull,
  UserCheck,
  Lock,
  Users,
} from 'lucide-react';
import { Player, VoteMode } from '../types/game';
import { playEmergencyAlarm, playRevealSound } from '../utils/sound';

interface MeetingViewProps {
  players: Player[];
  discussionSeconds: number;
  voteMode: VoteMode;
  soundEnabled: boolean;
  onChangeVoteMode: (mode: VoteMode) => void;
  onSubmitOpenVote: (targetId: string | 'skip') => void;
  onSubmitSecretVotes: (votes: Record<string, string | 'skip'>) => void;
}

export function MeetingView({
  players,
  discussionSeconds,
  voteMode,
  soundEnabled,
  onChangeVoteMode,
  onSubmitOpenVote,
  onSubmitSecretVotes,
}: MeetingViewProps) {
  const [secondsLeft, setSecondsLeft] = useState(discussionSeconds);
  const [timerRunning, setTimerRunning] = useState(true);
  const [stage, setStage] = useState<'discuss' | 'vote'>('discuss');

  // Secret voting state
  const alivePlayers = players.filter((p) => p.status === 'alive');
  const deadPlayers = players.filter((p) => p.status !== 'alive');
  const [voterIndex, setVoterIndex] = useState(0);
  const [voterRevealed, setVoterRevealed] = useState(false);
  const [votes, setVotes] = useState<Record<string, string | 'skip'>>({});

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning, secondsLeft]);

  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const currentVoter = alivePlayers[voterIndex];

  const handleCastSecretVote = (choice: string | 'skip') => {
    if (!currentVoter) return;
    const nextVotes = { ...votes, [currentVoter.id]: choice };
    setVotes(nextVotes);
    setVoterRevealed(false);

    if (voterIndex + 1 >= alivePlayers.length) {
      onSubmitSecretVotes(nextVotes);
    } else {
      setVoterIndex((i) => i + 1);
    }
  };

  return (
    <div className="animate-flash-red mx-auto w-full max-w-2xl space-y-5 pb-8">
      {/* Meeting Banner */}
      <div className="rounded-3xl border border-[#E11D48]/50 bg-[#131A27] p-5 text-center">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#FB7185]">
          <BellRing className="h-4 w-4" />
          <span>Reunião de Emergência</span>
        </div>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
          Quem é o Impostor?
        </h1>

        {/* Timer */}
        <div className="mt-4 flex items-center justify-center gap-3">
          <span
            className={`font-mono text-3xl font-bold tabular-nums ${
              secondsLeft <= 15 ? 'text-[#FB7185]' : 'text-[#FBBF24]'
            }`}
          >
            {formattedTime}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            aria-label={timerRunning ? 'Pausar tempo' : 'Retomar tempo'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0B0F17] text-[#F4F6FA] cursor-pointer"
          >
            {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(discussionSeconds);
              setTimerRunning(true);
            }}
            aria-label="Reiniciar tempo"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0B0F17] text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => playEmergencyAlarm(soundEnabled)}
            aria-label="Tocar sirene novamente"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E11D48]/35 bg-[#E11D48]/15 text-[#FB7185] cursor-pointer"
          >
            <BellRing className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode Switch */}
      {stage === 'discuss' && (
        <>
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#131A27] p-1.5 border border-white/8">
            <button
              type="button"
              onClick={() => onChangeVoteMode('open')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                voteMode === 'open'
                  ? 'bg-[#F59E0B] text-[#0B0F17]'
                  : 'text-[#94A3B8] hover:text-[#F4F6FA]'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              Voto aberto
            </button>
            <button
              type="button"
              onClick={() => onChangeVoteMode('secret')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                voteMode === 'secret'
                  ? 'bg-[#F59E0B] text-[#0B0F17]'
                  : 'text-[#94A3B8] hover:text-[#F4F6FA]'
              }`}
            >
              <Lock className="h-4 w-4 shrink-0" />
              Voto secreto
            </button>
          </div>

          {/* Status Board (Alive vs Dead, zero role spoilers) */}
          <div className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
            <h2 className="text-sm font-bold text-[#F4F6FA]">Situação do grupo</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {alivePlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex min-h-[48px] items-center justify-between rounded-xl bg-[#0B0F17] px-3.5 text-sm font-medium text-[#F4F6FA]"
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-xs font-medium text-[#34D399] shrink-0">Vivo</span>
                </div>
              ))}
              {deadPlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex min-h-[48px] items-center justify-between rounded-xl bg-[#0B0F17]/50 px-3.5 text-sm font-medium text-[#64748B] line-through"
                >
                  <span className="truncate">{p.name}</span>
                  <span className="inline-flex items-center gap-1 text-xs no-underline text-[#FB7185] shrink-0">
                    <Skull className="h-3.5 w-3.5" />
                    Morto
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              setVotes({});
              setVoterIndex(0);
              setVoterRevealed(false);
              setStage('vote');
            }}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E11D48] text-base font-bold text-white shadow-lg shadow-[#E11D48]/20 hover:bg-[#F43F5E] active:scale-[0.98] cursor-pointer"
          >
            <UserCheck className="h-5 w-5" />
            <span>Ir para a votação</span>
          </button>
        </>
      )}

      {/* Voting Stage: Open Vote */}
      {stage === 'vote' && voteMode === 'open' && (
        <div className="space-y-4 rounded-3xl border border-white/10 bg-[#131A27] p-5">
          <div>
            <h2 className="text-lg font-bold text-[#F4F6FA]">Voto aberto (mão levantada)</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Contem os votos em voz alta e toquem em quem recebeu mais votos para ejetar.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {alivePlayers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSubmitOpenVote(p.id)}
                className="flex min-h-[54px] items-center justify-between rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-left text-base font-semibold text-[#F4F6FA] transition-colors hover:border-[#E11D48] hover:bg-[#E11D48]/10 cursor-pointer"
              >
                <span className="truncate">{p.name}</span>
                <span className="text-xs font-medium text-[#FB7185] shrink-0">Ejetar</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onSubmitOpenVote('skip')}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1B2436] text-sm font-semibold text-[#E2E8F0] hover:bg-[#232F46] cursor-pointer"
          >
            <SkipForward className="h-4 w-4" />
            <span>Pular votação (ninguém sai)</span>
          </button>

          <button
            type="button"
            onClick={() => setStage('discuss')}
            className="w-full py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
          >
            Voltar para a discussão
          </button>
        </div>
      )}

      {/* Voting Stage: Secret Pass-the-Phone Vote */}
      {stage === 'vote' && voteMode === 'secret' && currentVoter && (
        <div className="rounded-3xl border border-white/10 bg-[#131A27] p-6 text-center">
          <p className="text-xs font-medium text-[#94A3B8] tabular-nums">
            Voto {voterIndex + 1} de {alivePlayers.length}
          </p>

          {!voterRevealed ? (
            <div className="py-6">
              <p className="text-sm text-[#94A3B8]">Passe o celular para</p>
              <h2 className="mt-1.5 text-3xl font-extrabold text-[#F4F6FA]">
                {currentVoter.name}
              </h2>
              <p className="mt-3 text-xs text-[#94A3B8]">
                Seu voto é secreto. Toque abaixo quando estiver pronto.
              </p>
              <button
                type="button"
                onClick={() => {
                  playRevealSound(soundEnabled);
                  setVoterRevealed(true);
                }}
                className="mt-6 min-h-[54px] w-full rounded-2xl bg-[#F59E0B] text-base font-bold text-[#0B0F17] hover:bg-[#FBBF24] cursor-pointer"
              >
                Abrir minha cédula
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-left">
              <p className="text-center text-sm font-medium text-[#CBD5E1]">
                Quem você quer ejetar, <strong className="text-[#F4F6FA]">{currentVoter.name}</strong>?
              </p>
              <div className="space-y-2 pt-2">
                {alivePlayers.map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => handleCastSecretVote(target.id)}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-base font-medium text-[#F4F6FA] transition-colors hover:border-[#E11D48] hover:bg-[#E11D48]/10 cursor-pointer"
                  >
                    <span className="truncate">{target.name}</span>
                    <span className="text-xs text-[#FB7185]">Votar</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => handleCastSecretVote('skip')}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1B2436] text-sm font-semibold text-[#E2E8F0] hover:bg-[#232F46] cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
                <span>Pular voto</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
