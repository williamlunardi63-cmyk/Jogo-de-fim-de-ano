import { useState } from 'react';
import { Trophy, Skull, Trash2, Dices, Palette, Hammer, HelpCircle } from 'lucide-react';
import { ROLE_META } from '../data/defaultMissions';
import {
  ColorHuntRecord,
  MatchRecord,
  ParkourRecord,
  RpgCampaignState,
  ShapesRoundRecord,
  SimonScoreRecord,
  VelhaRecord,
  WhatIsItRecord,
} from '../types/game';

interface HistoryTabProps {
  murderHistory: MatchRecord[];
  simonLeaderboard: SimonScoreRecord[];
  velhaHistory: VelhaRecord[];
  shapesHistory: ShapesRoundRecord[];
  rpgCampaign: RpgCampaignState;
  colorsHistory: ColorHuntRecord[];
  whatIsItHistory: WhatIsItRecord[];
  parkourHistory: ParkourRecord[];
  onClearAll: () => void;
}

const SIMON_MODE_LABEL: Record<SimonScoreRecord['mode'], string> = {
  classic: 'Clássico',
  mixed: 'Misto',
  drag: 'Arrastar',
};

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HistoryTab({
  murderHistory,
  simonLeaderboard,
  velhaHistory,
  shapesHistory,
  rpgCampaign,
  colorsHistory,
  whatIsItHistory,
  parkourHistory,
  onClearAll,
}: HistoryTabProps) {
  const [section, setSection] = useState<
    'simon' | 'parkour' | 'whatisit' | 'rpg' | 'colors' | 'velha' | 'shapes' | 'murder'
  >('simon');

  const totalItems =
    murderHistory.length +
    simonLeaderboard.length +
    velhaHistory.length +
    shapesHistory.length +
    rpgCampaign.logs.length +
    colorsHistory.length +
    whatIsItHistory.length +
    parkourHistory.length;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
            Rankings e histórico
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Recordes salvos neste celular até alguém ultrapassar.
          </p>
        </div>

        {totalItems > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-[#131A27] px-3.5 text-xs font-semibold text-[#FB7185] hover:bg-[#E11D48]/15 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar tudo
          </button>
        )}
      </section>

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-white/8 bg-[#101622] p-1.5">
        {[
          { id: 'simon' as const, label: `Sons (${simonLeaderboard.length})` },
          { id: 'parkour' as const, label: `Parkour (${parkourHistory.length})` },
          { id: 'whatisit' as const, label: `O que é? (${whatIsItHistory.length})` },
          { id: 'rpg' as const, label: `RPG (${rpgCampaign.logs.length})` },
          { id: 'colors' as const, label: `Cores (${colorsHistory.length})` },
          { id: 'velha' as const, label: `Velha (${velhaHistory.length})` },
          { id: 'shapes' as const, label: `Formas (${shapesHistory.length})` },
          { id: 'murder' as const, label: `Murder (${murderHistory.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[42px] shrink-0 flex-1 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              section === tab.id
                ? 'bg-[#F59E0B] text-[#070A11]'
                : 'text-[#94A3B8] hover:text-[#F4F6FA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Simon All-Time Leaderboard */}
      {section === 'simon' && (
        simonLeaderboard.length === 0 ? (
          <EmptyState text="Nenhum recorde no Disco de Sons ainda." />
        ) : (
          <div className="rounded-3xl border border-white/10 bg-[#131A27] p-5">
            <ul className="divide-y divide-white/8">
              {simonLeaderboard.map((rec, i) => (
                <li key={rec.id} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-bold text-[#F59E0B] w-7 tabular-nums shrink-0">
                      #{i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-[#F4F6FA]">{rec.name}</p>
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {rec.roundsCleared} {rec.roundsCleared === 1 ? 'rodada' : 'rodadas'}
                        {rec.mode ? ` · ${SIMON_MODE_LABEL[rec.mode] ?? rec.mode}` : ''} · {formatDate(rec.playedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-base font-extrabold text-[#34D399] tabular-nums shrink-0">
                    {rec.score} pts
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {/* Parkour Results */}
      {section === 'parkour' && (
        parkourHistory.length === 0 ? (
          <EmptyState text="Nenhuma corrida do Construtor de Parkour registrada ainda." />
        ) : (
          <div className="space-y-3">
            {parkourHistory.map((rec) => (
              <article
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F97316]/15 text-[#FB923C]">
                    <Hammer className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[#F4F6FA]">
                      {rec.playerName}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums truncate">
                      Mapa de {rec.creatorName} · {formatDate(rec.playedAt)}
                    </p>
                  </div>
                </div>
                <span className={`font-mono text-sm font-bold tabular-nums shrink-0 ${rec.cleared ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
                  {rec.cleared ? `${rec.timeSec.toFixed(1)}s · ${rec.deaths}q` : 'Desistiu'}
                </span>
              </article>
            ))}
          </div>
        )
      )}

      {/* O que é isso? Results */}
      {section === 'whatisit' && (
        whatIsItHistory.length === 0 ? (
          <EmptyState text="Nenhum acerto de O que é isso? registrado ainda." />
        ) : (
          <div className="space-y-3">
            {whatIsItHistory.map((rec) => (
              <article
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#06B6D4]/15 text-[#22D3EE]">
                    <HelpCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[#F4F6FA]">
                      {rec.guesserName} acertou: {rec.itemTitle}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums truncate">
                      Dicas de {rec.describerName} · {rec.category} · {formatDate(rec.playedAt)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#22D3EE] tabular-nums shrink-0">
                  {formatDuration(rec.durationSec)}
                </span>
              </article>
            ))}
          </div>
        )
      )}

      {/* RPG Diary */}
      {section === 'rpg' && (
        rpgCampaign.logs.length === 0 ? (
          <EmptyState text="Nenhuma ação registrada no Diário de RPG ainda." />
        ) : (
          <div className="space-y-3">
            {rpgCampaign.storyTitle && (
              <div className="rounded-2xl border border-[#A855F7]/25 bg-[#131A27] px-4 py-3 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A855F7]/15 text-[#C084FC]">
                  <Dices className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#F4F6FA]">
                    {rpgCampaign.storyTitle}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    Mestre: {rpgCampaign.masterName || 'Não definido'} · {rpgCampaign.logs.length}{' '}
                    {rpgCampaign.logs.length === 1 ? 'registro' : 'registros'}
                  </p>
                </div>
              </div>
            )}
            {rpgCampaign.logs.map((entry) => (
              <article
                key={entry.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#F4F6FA] truncate">
                    {entry.characterName}{' '}
                    <span className="text-xs font-medium text-[#94A3B8]">
                      ({entry.playerName})
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#CBD5E1] leading-relaxed">
                    {entry.action}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#94A3B8] tabular-nums">
                    {entry.outcome} · {formatDate(entry.timestamp)}
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/15 font-mono text-base font-extrabold text-[#E9D5FF] tabular-nums">
                  {entry.roll}
                </span>
              </article>
            ))}
          </div>
        )
      )}

      {/* Color Hunt Winners */}
      {section === 'colors' && (
        colorsHistory.length === 0 ? (
          <EmptyState text="Nenhuma partida de Correr Atrás de Cores registrada ainda." />
        ) : (
          <div className="space-y-3">
            {colorsHistory.map((rec) => (
              <article
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EC4899]/15 text-[#F472B6]">
                    <Palette className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[#F4F6FA]">
                      {rec.winnerName}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums truncate">
                      Juiz: {rec.judgeName} · {rec.totalPoints} pts na rodada · {formatDate(rec.playedAt)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#F472B6] tabular-nums shrink-0">
                  {rec.winnerScore} pts
                </span>
              </article>
            ))}
          </div>
        )
      )}

      {/* Tic-Tac-Toe Champions */}
      {section === 'velha' && (
        velhaHistory.length === 0 ? (
          <EmptyState text="Nenhum campeão do Jogo da Velha ainda." />
        ) : (
          <div className="space-y-3">
            {velhaHistory.map((rec) => (
              <article key={rec.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#131A27] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0EA5E9]/15 text-[#38BDF8]">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-[#F4F6FA]">{rec.champion}</p>
                    <p className="text-xs text-[#94A3B8]">{formatDate(rec.playedAt)}</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#38BDF8] tabular-nums">
                  {rec.score}/{rec.targetScore} pts
                </span>
              </article>
            ))}
          </div>
        )
      )}

      {/* Shape Hunt Times */}
      {section === 'shapes' && (
        shapesHistory.length === 0 ? (
          <EmptyState text="Nenhuma rodada da Caça às Formas registrada ainda." />
        ) : (
          <div className="space-y-3">
            {shapesHistory.map((rec) => (
              <article key={rec.id} className="rounded-2xl border border-white/10 bg-[#131A27] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-bold text-[#F4F6FA]">
                      Escondeu: {rec.hiderName}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {formatDate(rec.playedAt)} · {rec.difficulty} · {rec.hintsGiven}{' '}
                      {rec.hintsGiven === 1 ? 'dica' : 'dicas'}
                    </p>
                  </div>
                  <span className="font-mono text-lg font-extrabold text-[#34D399] tabular-nums shrink-0">
                    {formatDuration(rec.durationSec)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-white/8 pt-2.5 text-xs text-[#CBD5E1]">
                  {rec.foundSummary.map((item, idx) => (
                    <span key={idx}>
                      {item.shapeName}: <strong className="text-[#F4F6FA]">{item.foundBy}</strong>
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {/* Murder Mystery History */}
      {section === 'murder' && (
        murderHistory.length === 0 ? (
          <EmptyState text="Nenhuma partida de Murder Mystery finalizada ainda." />
        ) : (
          <div className="space-y-4">
            {murderHistory.map((match) => {
              const citizensWon = match.winner === 'citizens';
              return (
                <article
                  key={match.id}
                  className="rounded-3xl border border-white/10 bg-[#131A27] p-5"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${
                        citizensWon
                          ? 'bg-[#10B981]/15 text-[#34D399]'
                          : 'bg-[#E11D48]/15 text-[#FB7185]'
                      }`}
                    >
                      {citizensWon ? <Trophy className="h-5 w-5" /> : <Skull className="h-5 w-5" />}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#F4F6FA]">
                        {citizensWon ? 'Inocentes e Xerife venceram' : 'Impostores venceram'}
                      </h2>
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {formatDate(match.playedAt)} · {match.playerCount} jogadores
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/8 pt-3.5 text-xs">
                    {match.players.map((p, idx) => (
                      <span key={idx} className="text-[#CBD5E1]">
                        <strong className="font-semibold text-[#F4F6FA]">{p.name}</strong>{' '}
                        <span className={ROLE_META[p.role].accentText}>
                          ({ROLE_META[p.role].label})
                        </span>
                      </span>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-white/15 bg-[#131A27]/60 py-12 px-6 text-center">
      <p className="text-sm font-medium text-[#CBD5E1]">{text}</p>
    </div>
  );
}
