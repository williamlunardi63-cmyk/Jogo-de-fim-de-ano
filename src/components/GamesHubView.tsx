import {
  ArrowRight,
  Users,
  Shield,
  Disc3,
  Hash,
  Shapes,
  Sparkles,
  Dices,
  Palette,
  HelpCircle,
  Hammer,
  Crown,
  Scissors,
  Flame,
  Brush,
  EyeOff,
  ShieldAlert,
} from 'lucide-react';
import { HERO_IMAGE } from '../data/defaultMissions';
import { GameId } from '../types/game';

interface GamesHubViewProps {
  playerCount: number;
  simonTopScore: number | null;
  velhaTopChampion: string | null;
  shapesBestTime: number | null;
  rpgStatus: string | null;
  colorsTopWinner: string | null;
  whatIsItTopGuesser: string | null;
  parkourBestTime: number | null;
  chessLastWinner: string | null;
  rpsLastWinner: string | null;
  bridgeMuralCount: number;
  hideSeekCount: number;
  impostorWordCount: number;
  onSelectGame: (game: GameId) => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GamesHubView({
  playerCount,
  simonTopScore,
  velhaTopChampion,
  shapesBestTime,
  rpgStatus,
  colorsTopWinner,
  whatIsItTopGuesser,
  parkourBestTime,
  chessLastWinner,
  rpsLastWinner,
  bridgeMuralCount,
  hideSeekCount,
  impostorWordCount,
  onSelectGame,
}: GamesHubViewProps) {
  const secondaryGames = [
    {
      id: 'hideandseek' as const,
      title: 'Esconde-Esconde',
      subtitle: 'Procurador ganha +10 pts por achado; escondidos ganham +2 pts por minuto!',
      meta: hideSeekCount > 0 ? `${hideSeekCount} ${hideSeekCount === 1 ? 'rodada' : 'rodadas'}` : '2+ jogadores',
      accent: 'from-[#10B981]/24 to-[#064E3B]/14 text-[#34D399] border-[#10B981]/30',
      wide: false,
      Icon: EyeOff,
    },
    {
      id: 'impostorword' as const,
      title: 'Descubra o Impostor',
      subtitle: 'Mesma palavra para o grupo e outra parecida para o impostor — sem aviso!',
      meta: impostorWordCount > 0 ? `${impostorWordCount} ${impostorWordCount === 1 ? 'partida' : 'partidas'}` : '3+ jogadores',
      accent: 'from-[#A855F7]/24 to-[#581C87]/14 text-[#C084FC] border-[#A855F7]/30',
      wide: false,
      Icon: ShieldAlert,
    },
    {
      id: 'bridge' as const,
      title: 'Ponte Colorida',
      subtitle: 'O 1º desenha o tema; os próximos completam sem saber e avaliam com 5 estrelas!',
      meta: bridgeMuralCount > 0 ? `Mural: ${bridgeMuralCount} ${bridgeMuralCount === 1 ? 'obra' : 'obras'}` : '2+ jogadores',
      accent: 'from-[#EC4899]/24 via-[#F59E0B]/18 to-[#38BDF8]/24 text-[#FDE047] border-[#FBBF24]/30',
      wide: true,
      Icon: Brush,
    },
    {
      id: 'parkour' as const,
      title: 'Construtor de Parkour',
      subtitle: 'Torre alta com plataformas móveis, gelo, torretas, vento e Game Boy gigante!',
      meta:
        parkourBestTime !== null
          ? `Recorde: ${parkourBestTime.toFixed(1)}s`
          : '1+ jogadores',
      accent: 'from-[#F97316]/25 to-[#9A3412]/12 text-[#FB923C] border-[#F97316]/30',
      wide: true,
      Icon: Hammer,
    },
    {
      id: 'chess' as const,
      title: 'Xadrez',
      subtitle: '1x1 ou 2x2 alternado com selos Brilhante !!, Boa ✓ e Erro ?.',
      meta: chessLastWinner ? `Último: ${chessLastWinner}` : '2 ou 4 jogadores',
      accent: 'from-[#81B64C]/25 to-[#3F6212]/12 text-[#A3E635] border-[#81B64C]/30',
      wide: false,
      Icon: Crown,
    },
    {
      id: 'rps' as const,
      title: 'Pedra, Papel e Tesoura',
      subtitle: 'Tela escura de 2s, aviso de jogada pronta e animações.',
      meta: rpsLastWinner ? `Último: ${rpsLastWinner}` : '2 jogadores',
      accent: 'from-[#EC4899]/24 to-[#9D174D]/12 text-[#F472B6] border-[#EC4899]/30',
      wide: false,
      Icon: Scissors,
    },
    {
      id: 'lava' as const,
      title: 'Chão de Lava',
      subtitle: 'Dentro ou fora de casa, tempo livre e Chuva de Lava (20%/min).',
      meta: 'Sem lista de nomes',
      accent: 'from-[#EF4444]/26 to-[#7C2D12]/14 text-[#FB923C] border-[#EF4444]/32',
      wide: false,
      Icon: Flame,
    },
    {
      id: 'whatisit' as const,
      title: 'O que é isso?',
      subtitle: 'Descreva jogos e coisas comuns sem facilitar cedo.',
      meta: whatIsItTopGuesser ? `Último acerto: ${whatIsItTopGuesser}` : '2+ jogadores',
      accent: 'from-[#06B6D4]/22 to-[#155E75]/10 text-[#22D3EE] border-[#06B6D4]/25',
      wide: false,
      Icon: HelpCircle,
    },
    {
      id: 'simon' as const,
      title: 'Disco de Sons',
      subtitle: 'Memória musical com toques, arraste e ranking.',
      meta:
        simonTopScore !== null
          ? `Recorde: ${simonTopScore} pts`
          : '1+ jogadores',
      accent: 'from-[#F59E0B]/22 to-[#B45309]/10 text-[#FBBF24] border-[#F59E0B]/25',
      wide: false,
      Icon: Disc3,
    },
    {
      id: 'rpg' as const,
      title: 'Modo RPG',
      subtitle: 'Mestre, dado D12 animado, diário e fichas livres.',
      meta: rpgStatus ?? '2+ jogadores',
      accent: 'from-[#A855F7]/22 to-[#6B21A8]/10 text-[#C084FC] border-[#A855F7]/25',
      wide: false,
      Icon: Dices,
    },
    {
      id: 'colors' as const,
      title: 'Correr Atrás de Cores',
      subtitle: 'Juiz pede a cor, dá ponto e exclui as que faltam.',
      meta: colorsTopWinner ? `Vencedor: ${colorsTopWinner}` : '2+ jogadores',
      accent: 'from-[#F43F5E]/20 to-[#9F1239]/10 text-[#FDA4AF] border-[#F43F5E]/25',
      wide: false,
      Icon: Palette,
    },
    {
      id: 'velha' as const,
      title: 'Jogo da Velha',
      subtitle: 'Rei da Mesa até 10 pontos.',
      meta: velhaTopChampion ? `Campeão: ${velhaTopChampion}` : '2+ jogadores',
      accent: 'from-[#0EA5E9]/22 to-[#0369A1]/10 text-[#38BDF8] border-[#0EA5E9]/25',
      wide: false,
      Icon: Hash,
    },
    {
      id: 'shapes' as const,
      title: 'Caça às Formas',
      subtitle: 'Esconda 5 formas com alerta de dica.',
      meta:
        shapesBestTime !== null
          ? `Melhor tempo: ${formatDuration(shapesBestTime)}`
          : '2+ jogadores',
      accent: 'from-[#10B981]/22 to-[#047857]/10 text-[#34D399] border-[#10B981]/25',
      wide: false,
      Icon: Shapes,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6 pb-4">
      {/* Compact Welcome Line */}
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Especial de Ano Novo</span>
          </div>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
            Mini-jogos da festa
          </h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-[#101622] px-3 py-2 text-xs font-semibold text-[#CBD5E1] tabular-nums shrink-0">
          <Users className="h-3.5 w-3.5 text-[#F59E0B]" />
          <span>{playerCount}</span>
        </div>
      </div>

      {/* Featured Card: Game #1 Murder Mystery */}
      <button
        type="button"
        onClick={() => onSelectGame('murder')}
        className="group relative w-full overflow-hidden rounded-[26px] border border-[#E11D48]/30 bg-[#0D121D] text-left shadow-[0_18px_40px_-18px_rgba(225,29,72,0.45)] transition-transform active:scale-[0.985] cursor-pointer"
      >
        <div className="relative h-48 sm:h-60 w-full">
          <img
            src={HERO_IMAGE}
            alt="Quintal iluminado na noite de Ano Novo"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070A11] via-[#070A11]/70 to-[#070A11]/15" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48] px-3 py-1 text-[11px] font-bold text-white shadow-lg shadow-[#E11D48]/30">
              <Shield className="h-3 w-3" />
              Destaque
            </span>
            <span className="font-mono text-xs font-bold text-white/75 tabular-nums">
              3+ jogadores
            </span>
          </div>

          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Murder Mystery
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#CBD5E1] line-clamp-2 max-w-md">
                Xerife, Impostor e Inocentes na vida real com botão gigante e votação secreta.
              </p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#070A11] shadow-lg transition-transform group-hover:translate-x-0.5">
              <ArrowRight className="h-5 w-5 stroke-[2.5]" />
            </span>
          </div>
        </div>
      </button>

      {/* Other 11 Mini-Games: balanced 1 / 2 / 4-col grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {secondaryGames.map(({ id, title, subtitle, meta, accent, wide, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectGame(id)}
            className={`game-card group flex items-center sm:flex-col sm:items-stretch justify-between gap-3.5 rounded-[22px] p-4 sm:p-5 text-left transition-all hover:border-white/20 active:scale-[0.985] cursor-pointer ${
              wide ? 'sm:col-span-2 lg:col-span-2' : ''
            }`}
          >
            <div className="flex items-center sm:flex-col sm:items-start gap-3.5 min-w-0 flex-1">
              <div
                className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border bg-gradient-to-br ${accent}`}
              >
                <Icon className="h-6 w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#F4F6FA] truncate">
                  {title}
                </h3>
                <p className="mt-0.5 text-xs text-[#94A3B8] line-clamp-2 leading-snug">
                  {subtitle}
                </p>
                <p className="mt-1.5 text-[11px] font-semibold text-[#CBD5E1] tabular-nums sm:mt-3 sm:border-t sm:border-white/8 sm:pt-3 truncate">
                  {meta}
                </p>
              </div>
            </div>

            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[#CBD5E1] transition-colors group-hover:bg-[#F59E0B] group-hover:text-[#070A11] sm:hidden">
              <ArrowRight className="h-4 w-4" />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
