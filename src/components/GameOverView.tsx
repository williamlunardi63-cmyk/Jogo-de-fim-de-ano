import { RotateCcw, Trophy, Skull, UserX, Shield } from 'lucide-react';
import { getRoleDisplay } from '../data/defaultMissions';
import { Player, WinnerInfo } from '../types/game';
import { CustomRoleEmblem } from './RoleBadge';

interface GameOverViewProps {
  winner: WinnerInfo;
  players: Player[];
  onPlayAgain: () => void;
  onEditSetup: () => void;
}

export function GameOverView({
  winner,
  players,
  onPlayAgain,
  onEditSetup,
}: GameOverViewProps) {
  const isCitizensWin = winner.team === 'citizens';

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-8">
      <section
        className={`rounded-3xl border p-6 sm:p-8 text-center ${
          isCitizensWin
            ? 'border-[#10B981]/50 bg-[#131A27]'
            : 'border-[#E11D48]/50 bg-[#131A27]'
        }`}
      >
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            isCitizensWin ? 'bg-[#10B981]/15 text-[#34D399]' : 'bg-[#E11D48]/15 text-[#FB7185]'
          }`}
        >
          {isCitizensWin ? <Trophy className="h-8 w-8" /> : <Skull className="h-8 w-8" />}
        </div>

        <p
          className={`mt-4 text-xs font-semibold ${
            isCitizensWin ? 'text-[#34D399]' : 'text-[#FB7185]'
          }`}
        >
          Fim de partida
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F6FA]">
          {isCitizensWin ? 'Inocentes e Xerife venceram!' : 'Os Impostores venceram!'}
        </h1>
        <p className="mt-2 text-sm text-[#CBD5E1]">{winner.reason}</p>
      </section>

      <section className="rounded-3xl border border-white/10 bg-[#131A27] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-[#F4F6FA]">Revelação das funções</h2>
        <ul className="mt-4 divide-y divide-white/8">
          {players.map((p) => {
            const meta = getRoleDisplay(p);
            return (
              <li
                key={p.id}
                className="flex min-h-[60px] items-center justify-between gap-3 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {meta.isCustom || !meta.image ? (
                    <CustomRoleEmblem
                      name={meta.label}
                      color={p.customRoleColor}
                      size="sm"
                    />
                  ) : (
                    <img
                      src={meta.image}
                      alt={meta.label}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded-xl border border-white/10 object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-[#F4F6FA]">
                      {p.name}
                    </p>
                    <p className={`text-xs font-semibold ${meta.accentText}`}>
                      {meta.label}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] shrink-0">
                  {p.status === 'alive' && (
                    <>
                      <Shield className="h-3.5 w-3.5 text-[#34D399]" />
                      Vivo
                    </>
                  )}
                  {p.status === 'dead' && (
                    <>
                      <Skull className="h-3.5 w-3.5 text-[#FB7185]" />
                      Morto
                    </>
                  )}
                  {p.status === 'ejected' && (
                    <>
                      <UserX className="h-3.5 w-3.5 text-[#FBBF24]" />
                      Ejetado
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] text-base font-bold text-[#0B0F17] transition-colors hover:bg-[#FBBF24] cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          <span>Jogar novamente</span>
        </button>
        <button
          type="button"
          onClick={onEditSetup}
          className="flex min-h-[56px] items-center justify-center rounded-2xl border border-white/15 bg-[#131A27] text-base font-semibold text-[#F4F6FA] transition-colors hover:bg-[#1B2436] cursor-pointer"
        >
          Editar jogadores
        </button>
      </div>
    </div>
  );
}
