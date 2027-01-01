import { useState } from 'react';
import { Eye, ArrowRight, ShieldAlert, MapPin, Check, Skull } from 'lucide-react';
import { getRoleDisplay } from '../data/defaultMissions';
import { Player } from '../types/game';
import { playRevealSound } from '../utils/sound';
import { CustomRoleEmblem } from './RoleBadge';

interface RoleRevealViewProps {
  players: Player[];
  soundEnabled: boolean;
  onFinishReveal: () => void;
  onCancelGame: () => void;
}

export function RoleRevealView({
  players,
  soundEnabled,
  onFinishReveal,
  onCancelGame,
}: RoleRevealViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);

  const player = players[currentIndex];
  const isLast = currentIndex === players.length - 1;
  const roleMeta = getRoleDisplay(player);
  const isImpostor = player.role === 'impostor';
  const hasMissions = !isImpostor && player.missions.length > 0;

  const handleReveal = () => {
    playRevealSound(soundEnabled);
    setIsRevealed(true);
  };

  const handleNext = () => {
    setIsRevealed(false);
    if (isLast) {
      onFinishReveal();
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-5.5rem)] w-full max-w-md flex-col justify-between py-2">
      <div>
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <span className="font-medium tabular-nums">
            Jogador {currentIndex + 1} de {players.length}
          </span>
          <button
            type="button"
            onClick={onCancelGame}
            className="min-h-[36px] text-xs font-medium text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
          >
            Cancelar
          </button>
        </div>

        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
            style={{ width: `${((currentIndex + (isRevealed ? 1 : 0.35)) / players.length) * 100}%` }}
          />
        </div>
      </div>

      {!isRevealed ? (
        <div className="my-auto py-8 text-center">
          <div className="game-card mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border-[#F59E0B]/35">
            <ShieldAlert className="h-9 w-9 text-[#F59E0B]" />
          </div>
          <p className="text-sm font-medium text-[#94A3B8]">Passe o celular para</p>
          <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight text-[#F4F6FA]">
            {player.name}
          </h1>
          <p className="mx-auto mt-3 max-w-[260px] text-sm text-[#94A3B8] leading-relaxed">
            Confira se ninguém está olhando antes de ver sua função secreta.
          </p>
          <button
            type="button"
            onClick={handleReveal}
            className="mt-8 inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#FBBF24] to-[#D97706] px-6 text-base font-extrabold text-[#070A11] shadow-[0_12px_30px_-8px_rgba(245,158,11,0.5)] transition-transform active:scale-[0.97] cursor-pointer"
          >
            <Eye className="h-5 w-5" />
            <span>Ver minha função</span>
          </button>
        </div>
      ) : (
        <div className="my-auto space-y-3.5 py-3">
          {/* Role Card with dramatic radial tint */}
          <div
            className={`relative overflow-hidden rounded-[26px] border ${roleMeta.accentBorder} bg-[#0D121D] p-5 text-center shadow-2xl`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-36 opacity-30"
              style={{
                background: `radial-gradient(circle at 50% 0%, ${roleMeta.radialHex}, transparent 70%)`,
              }}
            />

            <div className="relative mx-auto flex justify-center">
              {roleMeta.isCustom || !roleMeta.image ? (
                <CustomRoleEmblem
                  name={roleMeta.label}
                  color={player.customRoleColor}
                  size="lg"
                />
              ) : (
                <div className="h-28 w-28 overflow-hidden rounded-2xl border border-white/15 bg-[#070A11] shadow-xl">
                  <img
                    src={roleMeta.image}
                    alt={`Emblema de ${roleMeta.label}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>

            <p className="relative mt-3.5 text-xs font-medium text-[#94A3B8]">
              {player.name}, você é
            </p>
            <h2 className={`relative mt-0.5 text-3xl sm:text-4xl font-extrabold tracking-tight ${roleMeta.accentText}`}>
              {roleMeta.label}
            </h2>
            <p className="relative mt-2.5 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
              {roleMeta.detailedObjective}
            </p>
          </div>

          {/* Missions Box (Exact Impostor message!) */}
          {isImpostor ? (
            <div className="rounded-[22px] border border-[#E11D48]/45 bg-[#E11D48]/12 p-4 flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E11D48]/20 text-[#FB7185]">
                <Skull className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold text-[#FFE4E6] leading-snug">
                Você não tem missões, você é o impostor.
              </p>
            </div>
          ) : hasMissions ? (
            <div className="game-card rounded-[22px] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#FBBF24]">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{roleMeta.missionHeading}</span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {player.missions.map((mission, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-[#070A11]/85 px-3 py-2.5 text-xs sm:text-sm text-[#F4F6FA] leading-snug border border-white/[0.05]"
                  >
                    <span className="font-mono text-xs font-bold text-[#F59E0B] mt-0.5 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>{mission}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className={`rounded-[22px] border ${roleMeta.accentBorder} ${roleMeta.accentBg} p-4 text-center`}>
              <p className={`text-sm font-bold ${roleMeta.accentText}`}>
                Função sem missões nesta partida.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F6FA] px-6 text-base font-extrabold text-[#070A11] shadow-lg transition-transform active:scale-[0.97] cursor-pointer"
          >
            {isLast ? (
              <>
                <Check className="h-5 w-5" />
                <span>Começar a partida</span>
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
        {isImpostor ? 'Aja naturalmente entre os convidados.' : 'Memorize seus locais antes de ocultar.'}
      </p>
    </div>
  );
}
