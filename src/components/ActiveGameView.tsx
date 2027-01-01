import { useState } from 'react';
import { BellRing, Skull, Eye, RotateCcw, Crosshair, X, Check } from 'lucide-react';
import { getRoleDisplay } from '../data/defaultMissions';
import { Player } from '../types/game';
import { playRevealSound } from '../utils/sound';

interface ActiveGameViewProps {
  players: Player[];
  soundEnabled: boolean;
  onTriggerEmergency: () => void;
  onMarkDead: (playerId: string) => void;
  onEndGameEarly: () => void;
}

export function ActiveGameView({
  players,
  soundEnabled,
  onTriggerEmergency,
  onMarkDead,
  onEndGameEarly,
}: ActiveGameViewProps) {
  const [showDeadPicker, setShowDeadPicker] = useState(false);
  const [selectedDeadId, setSelectedDeadId] = useState<string | null>(null);
  const [showMissionPeek, setShowMissionPeek] = useState(false);
  const [peekPlayerId, setPeekPlayerId] = useState<string | null>(null);
  const [peekConfirmed, setPeekConfirmed] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  const alivePlayers = players.filter((p) => p.status === 'alive');
  const deadPlayers = players.filter((p) => p.status !== 'alive');
  const sheriffDown = players.some((p) => p.role === 'sheriff' && p.status !== 'alive');

  const selectedDeadPlayer = alivePlayers.find((p) => p.id === selectedDeadId) ?? null;
  const peekPlayer = alivePlayers.find((p) => p.id === peekPlayerId) ?? null;

  const handleConfirmDead = () => {
    if (!selectedDeadId) return;
    const id = selectedDeadId;
    setSelectedDeadId(null);
    setShowDeadPicker(false);
    onMarkDead(id);
  };

  const closeMissionPeek = () => {
    setShowMissionPeek(false);
    setPeekPlayerId(null);
    setPeekConfirmed(false);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-5.5rem)] w-full max-w-md flex-col justify-between py-1">
      {/* Compact Top Counter Strip */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101622]/90 px-4 py-2.5">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm tabular-nums">
          <span className="font-bold text-[#34D399]">
            {alivePlayers.length} {alivePlayers.length === 1 ? 'vivo' : 'vivos'}
          </span>
          <span aria-hidden="true" className="text-[#475569]">·</span>
          <span className="font-medium text-[#94A3B8]">
            {deadPlayers.length} {deadPlayers.length === 1 ? 'morto' : 'mortos'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowEndConfirm(true)}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Encerrar
        </button>
      </div>

      {/* Discreet Sheriff weapon dropped alert */}
      {sheriffDown && (
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-3.5 py-2.5 text-xs text-[#FEF3C7]">
          <Crosshair className="h-4 w-4 shrink-0 text-[#FBBF24]" />
          <span>
            <strong>Arma do Xerife caída!</strong> Um inocente pode assumir em segredo.
          </span>
        </div>
      )}

      {/* GIANT Physical Arcade Emergency Button */}
      <div className="my-auto flex flex-col items-center justify-center py-4">
        <p className="mb-7 text-center text-sm font-semibold text-[#CBD5E1]">
          Toque no botão para chamar todos
        </p>

        <div className="relative flex items-center justify-center">
          {/* Acoustic ripple rings */}
          <span
            aria-hidden="true"
            className="animate-emergency-ring pointer-events-none absolute h-[242px] w-[242px] sm:h-[276px] sm:w-[276px] rounded-full border-2 border-[#E11D48]/60"
          />
          <span
            aria-hidden="true"
            className="animate-emergency-ring pointer-events-none absolute h-[242px] w-[242px] sm:h-[276px] sm:w-[276px] rounded-full border border-[#E11D48]/35 [animation-delay:0.8s]"
          />

          {/* Metallic Bezel Collar */}
          <div className="rounded-full bg-gradient-to-b from-[#334155] via-[#1E293B] to-[#0F172A] p-3.5 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.9),0_0_50px_rgba(225,29,72,0.28)]">
            <button
              type="button"
              onClick={onTriggerEmergency}
              aria-label="Botão de emergência — tocar sirene e chamar reunião"
              className="group relative flex h-[216px] w-[216px] sm:h-[250px] sm:w-[250px] flex-col items-center justify-center overflow-hidden rounded-full border-4 border-[#881337] bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#881337] text-white shadow-[inset_0_-14px_24px_rgba(0,0,0,0.42),inset_0_8px_18px_rgba(255,255,255,0.28)] transition-transform duration-100 active:translate-y-1 active:scale-[0.96] cursor-pointer"
            >
              {/* Glossy dome top specular highlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-7 top-4 h-16 rounded-full bg-gradient-to-b from-white/35 to-transparent blur-[2px]"
              />
              <BellRing className="relative h-14 w-14 sm:h-16 sm:w-16 drop-shadow-md transition-transform group-active:rotate-12" />
              <span className="relative mt-2.5 font-display text-3xl font-extrabold tracking-tight drop-shadow">
                Reunião
              </span>
              <span className="relative mt-0.5 text-[11px] font-semibold text-white/90">
                Tocar sirene
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Thumb-Zone Bottom Controls */}
      <div className="space-y-2.5 pb-1">
        <button
          type="button"
          onClick={() => {
            setSelectedDeadId(null);
            setShowDeadPicker(true);
          }}
          className="game-card flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl border-[#E11D48]/30 text-base font-bold text-[#FFE4E6] transition-transform active:scale-[0.97] cursor-pointer"
        >
          <Skull className="h-5 w-5 text-[#FB7185]" />
          <span>Estou Morto</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPeekPlayerId(null);
            setPeekConfirmed(false);
            setShowMissionPeek(true);
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
        >
          <Eye className="h-4 w-4" />
          <span>Ver minha função / missão</span>
        </button>
      </div>

      {/* Modal: Mark Yourself Dead */}
      {showDeadPicker && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="game-card w-full max-w-md rounded-[28px] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#F4F6FA]">Registrar morte</h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Toque no seu nome para marcar eliminação.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeadPicker(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/5 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!selectedDeadPlayer ? (
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-0.5">
                {alivePlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedDeadId(p.id)}
                    className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-[#070A11] px-4 text-left text-base font-semibold text-[#F4F6FA] transition-colors hover:border-[#E11D48]/60 cursor-pointer"
                  >
                    <span className="truncate">{p.name}</span>
                    <Skull className="h-4 w-4 shrink-0 text-[#64748B]" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-[#E11D48]/40 bg-[#E11D48]/12 p-4 text-center">
                  <p className="text-xs text-[#FECDD3]">Confirmar eliminação de</p>
                  <p className="mt-1 text-2xl font-extrabold text-white">
                    {selectedDeadPlayer.name}
                  </p>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedDeadId(null)}
                    className="min-h-[50px] flex-1 rounded-2xl border border-white/10 bg-[#070A11] text-sm font-semibold text-[#CBD5E1] cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDead}
                    className="min-h-[50px] flex-1 rounded-2xl bg-[#E11D48] text-sm font-bold text-white cursor-pointer"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Peek own missions (WITH EXACT IMPOSTOR MESSAGE!) */}
      {showMissionPeek && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="game-card w-full max-w-md rounded-[28px] p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-[#F4F6FA]">Rever missão</h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Apenas você deve olhar a tela agora.
                </p>
              </div>
              <button
                type="button"
                onClick={closeMissionPeek}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white/5 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!peekPlayer ? (
              <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-0.5">
                {alivePlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeekPlayerId(p.id)}
                    className="flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-[#070A11] px-4 text-left text-base font-semibold text-[#F4F6FA] transition-colors hover:border-[#F59E0B]/60 cursor-pointer"
                  >
                    <span className="truncate">{p.name}</span>
                    <Eye className="h-4 w-4 shrink-0 text-[#64748B]" />
                  </button>
                ))}
              </div>
            ) : !peekConfirmed ? (
              <div className="mt-5 space-y-4 text-center">
                <p className="text-sm text-[#CBD5E1]">
                  Ninguém está olhando além de <strong className="text-[#F4F6FA]">{peekPlayer.name}</strong>?
                </p>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPeekPlayerId(null)}
                    className="min-h-[50px] flex-1 rounded-2xl border border-white/10 bg-[#070A11] text-sm font-semibold text-[#CBD5E1] cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playRevealSound(soundEnabled);
                      setPeekConfirmed(true);
                    }}
                    className="min-h-[50px] flex-1 rounded-2xl bg-[#F59E0B] text-sm font-bold text-[#070A11] cursor-pointer"
                  >
                    Mostrar
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {(() => {
                  const display = getRoleDisplay(peekPlayer);
                  return (
                    <div className={`rounded-2xl border ${display.accentBorder} bg-[#070A11] p-4`}>
                      <p className="text-xs text-[#94A3B8]">{peekPlayer.name}</p>
                      <p className={`text-2xl font-extrabold ${display.accentText}`}>
                        {display.label}
                      </p>
                      {peekPlayer.customRoleNote && (
                        <p className="mt-1 text-xs text-[#CBD5E1]">{peekPlayer.customRoleNote}</p>
                      )}

                      {peekPlayer.role === 'impostor' ? (
                        <div className="mt-3 rounded-xl border border-[#E11D48]/35 bg-[#E11D48]/12 p-3 text-sm font-bold text-[#FFE4E6]">
                          Você não tem missões, você é o impostor.
                        </div>
                      ) : peekPlayer.missions.length > 0 ? (
                        <ul className="mt-3 space-y-2">
                          {peekPlayer.missions.map((m, idx) => (
                            <li key={idx} className="text-sm text-[#E2E8F0] leading-snug">
                              <span className="font-mono text-xs text-[#F59E0B] mr-2">{idx + 1}.</span>
                              {m}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-3 text-xs text-[#94A3B8]">
                          Sua função não tem missões nesta partida.
                        </p>
                      )}
                    </div>
                  );
                })()}
                <button
                  type="button"
                  onClick={closeMissionPeek}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F6FA] text-sm font-bold text-[#070A11] cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  Ocultar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Confirm End Game Early */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="game-card w-full max-w-sm rounded-[28px] p-6">
            <h3 className="text-lg font-bold text-[#F4F6FA]">Encerrar partida?</h3>
            <p className="mt-1.5 text-sm text-[#94A3B8]">
              Todas as funções serão reveladas na tela.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowEndConfirm(false)}
                className="min-h-[46px] flex-1 rounded-2xl border border-white/10 bg-[#070A11] text-sm font-semibold text-[#CBD5E1] cursor-pointer"
              >
                Continuar
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEndConfirm(false);
                  onEndGameEarly();
                }}
                className="min-h-[46px] flex-1 rounded-2xl bg-[#E11D48] text-sm font-bold text-white cursor-pointer"
              >
                Encerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
