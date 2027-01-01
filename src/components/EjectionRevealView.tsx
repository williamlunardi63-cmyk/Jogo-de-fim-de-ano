import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getRoleDisplay } from '../data/defaultMissions';
import { EjectionResult } from '../types/game';
import { CustomRoleEmblem } from './RoleBadge';

interface EjectionRevealViewProps {
  result: EjectionResult;
  onContinue: () => void;
  hasWinner: boolean;
}

const STARS = Array.from({ length: 28 }, (_, i) => ({
  top: `${(i * 37) % 94}%`,
  left: `${(i * 53 + 11) % 96}%`,
  size: i % 4 === 0 ? 3 : 2,
  opacity: 0.25 + ((i * 19) % 55) / 100,
}));

export function EjectionRevealView({
  result,
  onContinue,
  hasWinner,
}: EjectionRevealViewProps) {
  const [revealed, setRevealed] = useState(result.reason !== 'ejected');

  useEffect(() => {
    if (result.reason !== 'ejected') return;
    const t = window.setTimeout(() => setRevealed(true), 1200);
    return () => window.clearTimeout(t);
  }, [result]);

  const ejectedPlayer = result.player;
  const isImpostor = ejectedPlayer?.role === 'impostor';
  const ejectedDisplay = ejectedPlayer ? getRoleDisplay(ejectedPlayer) : null;

  return (
    <div className="relative mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-xl flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#060910] px-6 py-12 text-center">
      {/* Starfield backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {STARS.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white"
            style={{
              top: s.top,
              left: s.left,
              width: s.size,
              height: s.size,
              opacity: s.opacity,
            }}
          />
        ))}
      </div>

      {/* Drifting emblem animation on ejection */}
      {result.reason === 'ejected' && ejectedPlayer && ejectedDisplay && (
        <div className="animate-eject-drift relative z-10 mb-8">
          {ejectedDisplay.isCustom || !ejectedDisplay.image ? (
            <CustomRoleEmblem
              name={ejectedDisplay.label}
              color={ejectedPlayer.customRoleColor}
              size="md"
            />
          ) : (
            <div className="h-24 w-24 overflow-hidden rounded-3xl border border-white/15 bg-[#131A27]">
              <img
                src={ejectedDisplay.image}
                alt="Emblema do jogador ejetado"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>
      )}

      <div className="relative z-10 space-y-3">
        {result.reason === 'skipped' && (
          <>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F4F6FA]">
              Ninguém foi ejetado.
            </h1>
            <p className="text-sm text-[#94A3B8]">A votação foi pulada pelo grupo.</p>
          </>
        )}

        {result.reason === 'tie' && (
          <>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F4F6FA]">
              Empate na votação.
            </h1>
            <p className="text-sm text-[#94A3B8]">Ninguém saiu desta rodada.</p>
          </>
        )}

        {result.reason === 'ejected' && ejectedPlayer && (
          <>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F4F6FA]">
              {!revealed ? (
                <span>{ejectedPlayer.name}...</span>
              ) : isImpostor ? (
                <span>
                  {ejectedPlayer.name} era o{' '}
                  <span className="text-[#FB7185]">Impostor</span>.
                </span>
              ) : (
                <span>
                  {ejectedPlayer.name} <span className="text-[#34D399]">não</span> era o Impostor.
                </span>
              )}
            </h1>

            {revealed && ejectedDisplay && (
              <p className="text-sm text-[#CBD5E1]">
                Função real:{' '}
                <strong className={ejectedDisplay.accentText}>
                  {ejectedDisplay.label}
                </strong>
                {' · '}
                {result.remainingImpostors === 0
                  ? 'Nenhum impostor restante.'
                  : `${result.remainingImpostors} ${
                      result.remainingImpostors === 1 ? 'impostor restante' : 'impostores restantes'
                    }.`}
              </p>
            )}
          </>
        )}
      </div>

      {revealed && (
        <button
          type="button"
          onClick={onContinue}
          className="relative z-10 mt-10 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#F59E0B] px-8 text-base font-bold text-[#0B0F17] transition-all hover:bg-[#FBBF24] active:scale-[0.98] cursor-pointer"
        >
          <span>{hasWinner ? 'Ver resultado final' : 'Voltar ao jogo'}</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
