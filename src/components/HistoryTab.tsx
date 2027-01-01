import { useMemo, useState } from 'react';
import {
  Crown,
  Dices,
  Hammer,
  HelpCircle,
  Palette,
  RotateCcw,
  Scissors,
  Settings2,
  Skull,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { getRoleDisplay } from '../data/defaultMissions';
import {
  BridgeMuralItem,
  ChessRecord,
  ColorHuntRecord,
  HideSeekRecord,
  ImpostorWordRecord,
  MatchRecord,
  ParkourRecord,
  RpgCampaignState,
  RpsRecord,
  ShapesRoundRecord,
  SimonScoreRecord,
  VelhaRecord,
  WhatIsItRecord,
} from '../types/game';
import { DragScrollBar } from './DragScrollBar';

interface HistoryTabProps {
  playerNames: string[];
  murderHistory: MatchRecord[];
  simonLeaderboard: SimonScoreRecord[];
  velhaHistory: VelhaRecord[];
  shapesHistory: ShapesRoundRecord[];
  rpgCampaign: RpgCampaignState;
  colorsHistory: ColorHuntRecord[];
  whatIsItHistory: WhatIsItRecord[];
  parkourHistory: ParkourRecord[];
  chessHistory: ChessRecord[];
  rpsHistory: RpsRecord[];
  bridgeMural: BridgeMuralItem[];
  hideSeekHistory: HideSeekRecord[];
  impostorWordHistory: ImpostorWordRecord[];
  onResetRankingsOnly: () => void;
  onResetRankingsAndNames: () => void;
}

type Section =
  | 'geral'
  | 'hideandseek'
  | 'impostorword'
  | 'bridge'
  | 'chess'
  | 'rps'
  | 'parkour'
  | 'simon'
  | 'whatisit'
  | 'rpg'
  | 'colors'
  | 'velha'
  | 'shapes'
  | 'murder';

const SIMON_MODE_LABEL: Record<SimonScoreRecord['mode'], string> = {
  classic: 'Clássico',
  mixed: 'Misto',
  drag: 'Arrastar',
};

const RPS_LABEL: Record<RpsRecord['p1Choice'], string> = {
  rock: 'Pedra',
  paper: 'Papel',
  scissors: 'Tesoura',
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
  playerNames,
  murderHistory,
  simonLeaderboard,
  velhaHistory,
  shapesHistory,
  rpgCampaign,
  colorsHistory,
  whatIsItHistory,
  parkourHistory,
  chessHistory,
  rpsHistory,
  bridgeMural,
  hideSeekHistory,
  impostorWordHistory,
  onResetRankingsOnly,
  onResetRankingsAndNames,
}: HistoryTabProps) {
  const [section, setSection] = useState<Section>('geral');
  const [showResetModal, setShowResetModal] = useState(false);

  const totalItems =
    murderHistory.length +
    simonLeaderboard.length +
    velhaHistory.length +
    shapesHistory.length +
    rpgCampaign.logs.length +
    colorsHistory.length +
    whatIsItHistory.length +
    parkourHistory.length +
    chessHistory.length +
    rpsHistory.length +
    bridgeMural.length +
    hideSeekHistory.length +
    impostorWordHistory.length;

  // Aggregated podium ranking across all party games
  const podiumRanking = useMemo(() => {
    const map = new Map<string, { name: string; points: number; wins: number; details: string[] }>();
    const addPts = (rawName: string, pts: number, win = false, label?: string) => {
      const clean = rawName?.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      const cur = map.get(key) ?? { name: clean, points: 0, wins: 0, details: [] };
      cur.points += pts;
      if (win) cur.wins += 1;
      if (label && !cur.details.includes(label)) cur.details.push(label);
      map.set(key, cur);
    };

    // Murder Mystery: +3 pts for being on winning team
    murderHistory.forEach((m) => {
      m.players.forEach((p) => {
        const won =
          (m.winner === 'impostors' && p.role === 'impostor') ||
          (m.winner === 'citizens' && p.role !== 'impostor');
        if (won) addPts(p.name, 3, true, 'Murder');
      });
    });

    // Disco de Sons: top 3 best runs give bonus points
    simonLeaderboard.slice(0, 10).forEach((s, idx) => {
      const bonus = idx === 0 ? 5 : idx === 1 ? 3 : idx === 2 ? 2 : 1;
      addPts(s.name, bonus, idx === 0, 'Sons');
    });

    // Jogo da Velha champion: +4 pts
    velhaHistory.forEach((v) => addPts(v.champion, 4, true, 'Velha'));

    // Caça às Formas: +1 pt per shape found
    shapesHistory.forEach((s) => {
      s.foundSummary.forEach((item) => addPts(item.foundBy, 1, false, 'Formas'));
    });

    // Correr Atrás de Cores winner: +3 pts
    colorsHistory.forEach((c) => addPts(c.winnerName, 3, true, 'Cores'));

    // O que é isso?: +2 pts guesser, +1 pt describer
    whatIsItHistory.forEach((w) => {
      addPts(w.guesserName, 2, true, 'O que é?');
      addPts(w.describerName, 1, false, 'O que é?');
    });

    // Parkour: +2 pts per cleared map
    parkourHistory.forEach((p) => {
      if (p.cleared) addPts(p.playerName, 2, true, 'Parkour');
    });

    // Chess: +3 pts per winner
    chessHistory.forEach((c) => {
      c.winners.forEach((w) => addPts(w, 3, true, 'Xadrez'));
    });

    // Rock Paper Scissors: +1 pt per win
    rpsHistory.forEach((r) => {
      if (r.winner !== 'draw') addPts(r.winner, 1, true, 'PPT');
    });

    // Ponte Colorida: artists earn points for saved artworks (rounded average rating, min 1)
    bridgeMural.forEach((b) => {
      const pts = Math.max(1, Math.round(b.averageRating || 1));
      b.artists.forEach((artist) => addPts(artist, pts, b.averageRating >= 4, 'Ponte'));
    });

    // Esconde-Esconde: Seeker +10 pts per found, hiders +2 pts per minute hidden
    hideSeekHistory.forEach((hs) => {
      if (hs.seekerPoints > 0) {
        addPts(hs.seekerName, hs.seekerPoints, hs.foundCount === hs.totalHiders, 'Esconde');
      }
      hs.hiders.forEach((h) => {
        if (h.points > 0) addPts(h.name, h.points, !h.found, 'Esconde');
      });
    });

    // Descubra o Impostor (Palavra Secreta): +3 pts for winning side
    impostorWordHistory.forEach((iw) => {
      iw.players.forEach((p) => {
        const won =
          (iw.winner === 'group' && !p.isImpostor) ||
          (iw.winner === 'impostor' && p.isImpostor);
        if (won) addPts(p.name, 3, true, 'Palavra');
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.name.localeCompare(b.name);
    });
  }, [
    murderHistory,
    simonLeaderboard,
    velhaHistory,
    shapesHistory,
    colorsHistory,
    whatIsItHistory,
    parkourHistory,
    chessHistory,
    rpsHistory,
    bridgeMural,
    hideSeekHistory,
    impostorWordHistory,
  ]);

  const topThree = podiumRanking.slice(0, 3);
  const restRanking = podiumRanking.slice(3);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
            Rankings e pódio
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Pontuação geral da festa e histórico salvo neste celular.
          </p>
        </div>

        {(totalItems > 0 || playerNames.length > 0) && (
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/15 bg-[#131A27] px-3.5 text-xs font-semibold text-[#F4F6FA] hover:border-[#FB7185]/45 hover:text-[#FB7185] cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="h-4 w-4" />
            Resetar
          </button>
        )}
      </section>

      <DragScrollBar
        ariaLabel="Seções do ranking"
        className="rounded-2xl border border-white/8 bg-[#101622] p-1.5"
        innerClassName="flex gap-1.5"
      >
        {[
          { id: 'geral' as const, label: 'Pódio Geral' },
          { id: 'hideandseek' as const, label: `Esconde (${hideSeekHistory.length})` },
          { id: 'impostorword' as const, label: `Palavra (${impostorWordHistory.length})` },
          { id: 'bridge' as const, label: `Ponte (${bridgeMural.length})` },
          { id: 'chess' as const, label: `Xadrez (${chessHistory.length})` },
          { id: 'rps' as const, label: `PPT (${rpsHistory.length})` },
          { id: 'parkour' as const, label: `Parkour (${parkourHistory.length})` },
          { id: 'simon' as const, label: `Sons (${simonLeaderboard.length})` },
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
            className={`min-h-[42px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              section === tab.id
                ? 'bg-[#F59E0B] text-[#070A11]'
                : 'text-[#94A3B8] hover:text-[#F4F6FA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </DragScrollBar>

      {/* Unified Podium Geral */}
      {section === 'geral' && (
        podiumRanking.length === 0 ? (
          <EmptyState text="Joguem qualquer mini-jogo para montar o Pódio Geral da festa!" />
        ) : (
          <div className="space-y-4">
            {/* Visual Top 3 Podium */}
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-3 pt-4">
              {/* 2nd Place */}
              <div className="flex flex-col items-center text-center">
                {topThree[1] ? (
                  <>
                    <p className="w-full truncate text-xs sm:text-sm font-bold text-[#E2E8F0]">
                      {topThree[1].name}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[#CBD5E1] tabular-nums mb-1.5">
                      {topThree[1].points} pts
                    </p>
                    <div className="flex h-24 w-full flex-col items-center justify-center rounded-t-2xl border border-b-0 border-white/15 bg-gradient-to-b from-[#64748B]/45 to-[#1E293B]">
                      <span className="font-mono text-2xl font-black text-white">2º</span>
                    </div>
                  </>
                ) : (
                  <div className="h-24 w-full rounded-t-2xl border border-dashed border-white/10 bg-[#101622]/40" />
                )}
              </div>

              {/* 1st Place */}
              <div className="flex flex-col items-center text-center">
                {topThree[0] && (
                  <>
                    <Crown className="h-7 w-7 text-[#FBBF24] mb-1" />
                    <p className="w-full truncate text-sm sm:text-base font-black text-[#F4F6FA]">
                      {topThree[0].name}
                    </p>
                    <p className="font-mono text-xs font-extrabold text-[#FBBF24] tabular-nums mb-1.5">
                      {topThree[0].points} pts
                    </p>
                    <div className="flex h-34 w-full flex-col items-center justify-center rounded-t-2xl border border-b-0 border-[#FBBF24]/50 bg-gradient-to-b from-[#F59E0B]/45 to-[#78350F]/40 shadow-[0_-10px_28px_-10px_rgba(245,158,11,0.45)]">
                      <span className="font-mono text-3xl font-black text-[#FEF08A]">1º</span>
                    </div>
                  </>
                )}
              </div>

              {/* 3rd Place */}
              <div className="flex flex-col items-center text-center">
                {topThree[2] ? (
                  <>
                    <p className="w-full truncate text-xs sm:text-sm font-bold text-[#FDBA74]">
                      {topThree[2].name}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-[#CBD5E1] tabular-nums mb-1.5">
                      {topThree[2].points} pts
                    </p>
                    <div className="flex h-18 w-full flex-col items-center justify-center rounded-t-2xl border border-b-0 border-[#EA580C]/35 bg-gradient-to-b from-[#C2410C]/40 to-[#1E1410]">
                      <span className="font-mono text-xl font-black text-[#FDBA74]">3º</span>
                    </div>
                  </>
                ) : (
                  <div className="h-18 w-full rounded-t-2xl border border-dashed border-white/10 bg-[#101622]/40" />
                )}
              </div>
            </div>

            {/* Full list */}
            <div className="rounded-3xl border border-white/10 bg-[#131A27] p-4 sm:p-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Classificação completa ({podiumRanking.length})
              </p>
              <ul className="divide-y divide-white/8">
                {podiumRanking.map((row, idx) => (
                  <li key={`${row.name}-${idx}`} className="flex min-h-[54px] items-center justify-between gap-3 py-1.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono text-sm font-black w-7 tabular-nums shrink-0 ${
                          idx === 0
                            ? 'text-[#FBBF24]'
                            : idx === 1
                              ? 'text-[#E2E8F0]'
                              : idx === 2
                                ? 'text-[#FB923C]'
                                : 'text-[#64748B]'
                        }`}
                      >
                        {idx + 1}º
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm sm:text-base font-bold text-[#F4F6FA]">
                          {row.name}
                        </p>
                        <p className="truncate text-[11px] text-[#94A3B8]">
                          {row.details.join(' · ')}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-base font-extrabold text-[#34D399] tabular-nums shrink-0">
                      {row.points} pts
                    </span>
                  </li>
                ))}
              </ul>
              {restRanking.length === 0 && podiumRanking.length <= 3 && (
                <p className="mt-3 text-center text-[11px] text-[#64748B]">
                  Quanto mais jogos diferentes vencer, mais sobe no pódio!
                </p>
              )}
            </div>
          </div>
        )
      )}

      {/* Ponte Colorida Mural */}
      {section === 'bridge' && (
        bridgeMural.length === 0 ? (
          <EmptyState text="Nenhum desenho salvo no Mural da Ponte Colorida ainda." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {bridgeMural.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-[22px] border border-white/10 bg-[#131A27]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#0B101B] px-4 py-2.5">
                  <p className="truncate text-sm font-extrabold text-[#F4F6FA]">{item.theme}</p>
                  <span className="flex items-center gap-1 font-mono text-xs font-bold text-[#FBBF24] shrink-0">
                    <Star className="h-3.5 w-3.5 fill-[#FBBF24]" />
                    {item.averageRating > 0 ? item.averageRating.toFixed(1) : '—'}
                  </span>
                </div>
                <img
                  src={item.imageDataUrl}
                  alt={item.theme}
                  className="aspect-square w-full bg-white object-contain"
                />
                <p className="truncate px-4 py-2.5 text-xs text-[#94A3B8]">
                  {item.artists.join(' → ')} · {formatDate(item.createdAt)}
                </p>
              </article>
            ))}
          </div>
        )
      )}

      {/* Chess History */}
      {section === 'chess' && (
        chessHistory.length === 0 ? (
          <EmptyState text="Nenhuma partida de Xadrez finalizada ainda." />
        ) : (
          <div className="space-y-3">
            {chessHistory.map((rec) => (
              <article
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#81B64C]/18 text-[#A3E635]">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-[#F4F6FA]">
                      {rec.winnerTeam === 'draw'
                        ? 'Empate'
                        : `Venceu: ${rec.winners.join(' & ')}`}
                    </p>
                    <p className="text-xs text-[#94A3B8] tabular-nums truncate">
                      {rec.mode} · {rec.reason} · {rec.movesCount} lances · {formatDate(rec.playedAt)}
                    </p>
                  </div>
                </div>
                {rec.brilliantCount > 0 && (
                  <span className="font-mono text-xs font-black text-[#26C2A3] shrink-0">
                    {rec.brilliantCount}× !!
                  </span>
                )}
              </article>
            ))}
          </div>
        )
      )}

      {/* RPS History */}
      {section === 'rps' && (
        rpsHistory.length === 0 ? (
          <EmptyState text="Nenhuma rodada de Pedra, Papel e Tesoura registrada ainda." />
        ) : (
          <div className="space-y-3">
            {rpsHistory.map((rec) => (
              <article
                key={rec.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131A27] p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EC4899]/18 text-[#F472B6]">
                    <Scissors className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm sm:text-base font-bold text-[#F4F6FA]">
                      {rec.winner === 'draw' ? 'Empate' : `Venceu: ${rec.winner}`}
                    </p>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {rec.player1} ({RPS_LABEL[rec.p1Choice]}) vs {rec.player2} ({RPS_LABEL[rec.p2Choice]}) · {formatDate(rec.playedAt)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      )}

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
                    <p className="truncate text-base font-bold text-[#F4F6FA]">{rec.playerName}</p>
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

      {/* Esconde-Esconde History */}
      {section === 'hideandseek' && (
        hideSeekHistory.length === 0 ? (
          <EmptyState text="Nenhuma rodada de Esconde-Esconde registrada ainda." />
        ) : (
          <div className="space-y-4">
            {hideSeekHistory.map((hs) => (
              <article key={hs.id} className="rounded-3xl border border-white/10 bg-[#131A27] p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#F4F6FA]">
                      Procurador: {hs.seekerName}{' '}
                      <span className="text-[#FBBF24]">(+{hs.seekerPoints} pts)</span>
                    </h2>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {formatDate(hs.playedAt)} · {hs.foundCount}/{hs.totalHiders} achados · {formatDuration(hs.durationSec)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-white/8 pt-3 text-xs">
                  {hs.hiders.map((h, i) => (
                    <span
                      key={i}
                      className="rounded-xl bg-[#070A11] px-2.5 py-1 text-[#CBD5E1] tabular-nums"
                    >
                      <strong className="text-[#F4F6FA]">{h.name}</strong>: {h.minutesHidden}m ({h.points} pts)
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {/* Descubra o Impostor (Palavra) History */}
      {section === 'impostorword' && (
        impostorWordHistory.length === 0 ? (
          <EmptyState text="Nenhuma partida de Descubra o Impostor registrada ainda." />
        ) : (
          <div className="space-y-4">
            {impostorWordHistory.map((iw) => (
              <article key={iw.id} className="rounded-3xl border border-white/10 bg-[#131A27] p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#F4F6FA]">
                      {iw.winner === 'group' ? 'Grupo venceu!' : 'Impostor venceu!'}
                    </h2>
                    <p className="text-xs text-[#94A3B8] tabular-nums">
                      {formatDate(iw.playedAt)} · {iw.category} · {iw.roundsPlayed} {iw.roundsPlayed === 1 ? 'rodada' : 'rodadas'}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#CBD5E1]">
                  Grupo: <strong className="text-[#34D399]">{iw.groupWord}</strong> · Impostor:{' '}
                  <strong className="text-[#FB7185]">{iw.impostorWord}</strong> ({iw.impostors.join(', ')})
                </p>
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
                    {match.players.map((p, idx) => {
                      const display = getRoleDisplay(p);
                      return (
                        <span key={idx} className="text-[#CBD5E1]">
                          <strong className="font-semibold text-[#F4F6FA]">{p.name}</strong>{' '}
                          <span className={display.accentText}>
                            ({display.label})
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}

      {/* In-App Confirmation Modal for Reset */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Opções para resetar dados"
        >
          <div className="w-full max-w-sm rounded-[26px] border border-white/15 bg-[#101622] p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#F4F6FA]">Resetar dados?</h2>
                <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
                  Escolha o que deseja apagar neste celular. Esta ação não pode ser desfeita.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onResetRankingsOnly();
                  setShowResetModal(false);
                }}
                className="flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-4 text-left text-sm font-bold text-[#FDE68A] hover:bg-[#F59E0B]/20 cursor-pointer"
              >
                <RotateCcw className="h-5 w-5 shrink-0" />
                <div>
                  <p>Resetar apenas os rankings</p>
                  <p className="text-[11px] font-medium text-[#CBD5E1]/80">
                    Mantém os nomes dos jogadores salvos
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetRankingsAndNames();
                  setShowResetModal(false);
                }}
                className="flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-[#E11D48]/40 bg-[#E11D48]/14 px-4 text-left text-sm font-bold text-[#FDA4AF] hover:bg-[#E11D48]/22 cursor-pointer"
              >
                <Trash2 className="h-5 w-5 shrink-0" />
                <div>
                  <p>Resetar rankings e nomes</p>
                  <p className="text-[11px] font-medium text-[#CBD5E1]/80">
                    Apaga tudo para começar do zero
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-white/[0.06] text-xs font-bold text-[#CBD5E1] hover:bg-white/10 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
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
