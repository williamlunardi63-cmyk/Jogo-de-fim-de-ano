import { useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  BellRing,
  Users,
  MapPin,
  Clock,
} from 'lucide-react';
import { HERO_IMAGE } from '../data/defaultMissions';
import { GameConfig, MissionLocation } from '../types/game';
import { getMaxImpostors, getRoleDistribution } from '../utils/gameLogic';
import { playEmergencyAlarm } from '../utils/sound';

interface SetupViewProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onClearPlayers: () => void;
  config: GameConfig;
  onUpdateConfig: (partial: Partial<GameConfig>) => void;
  locations: MissionLocation[];
  onStartGame: () => void;
  onOpenLocations: () => void;
}

export function SetupView({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onClearPlayers,
  config,
  onUpdateConfig,
  locations,
  onStartGame,
  onOpenLocations,
}: SetupViewProps) {
  const [nameInput, setNameInput] = useState('');
  const [inputError, setInputError] = useState('');

  const enabledLocationsCount = locations.filter((l) => l.enabled).length;
  const count = playerNames.length;
  const canStart = count >= 3 && enabledLocationsCount >= 1;
  const maxImpostors = getMaxImpostors(Math.max(3, count));
  const distribution = getRoleDistribution(Math.max(3, count), config.impostorCount);

  const handleSubmitName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setInputError('Digite o nome do jogador.');
      return;
    }
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      setInputError('Esse nome já está na lista.');
      return;
    }
    setInputError('');
    onAddPlayer(cleaned);
    setNameInput('');
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6 pb-6">
      {/* Compact Hero Banner for Mobile */}
      <section className="relative overflow-hidden rounded-[24px] border border-white/10 bg-[#0D121D]">
        <div className="relative h-32 sm:h-44 w-full">
          <img
            src={HERO_IMAGE}
            alt="Quintal iluminado na noite de Ano Novo"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070A11] via-[#070A11]/65 to-[#070A11]/20" />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <p className="text-[11px] font-bold text-[#FBBF24]">
              Vida real · Celular compartilhado
            </p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
              Murder Mystery
            </h1>
          </div>
        </div>
      </section>

      {/* Main 2-column responsive setup */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 items-start">
        {/* Left: Players */}
        <section className="game-card rounded-[24px] p-4 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#F59E0B] shrink-0" />
              <h2 className="text-lg font-bold text-[#F4F6FA]">Jogadores</h2>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#94A3B8] tabular-nums">
              <span>{count} {count === 1 ? 'pessoa' : 'pessoas'}</span>
              {count > 0 && (
                <button
                  type="button"
                  onClick={onClearPlayers}
                  className="min-h-[36px] text-xs font-medium text-[#FB7185] hover:text-[#FDA4AF] cursor-pointer whitespace-nowrap"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmitName} className="mt-4 flex gap-2.5">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (inputError) setInputError('');
              }}
              placeholder="Nome do jogador (ex: Lucas)"
              maxLength={24}
              className="min-h-[48px] flex-1 rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-base text-[#F4F6FA] placeholder-[#64748B] outline-none transition-colors focus:border-[#F59E0B]/70"
            />
            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 text-sm font-semibold text-[#0B0F17] transition-colors hover:bg-[#FBBF24] active:scale-[0.98] shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar</span>
            </button>
          </form>

          {inputError && (
            <p className="mt-2 text-xs font-medium text-[#FB7185]">{inputError}</p>
          )}

          {/* Player List */}
          {count === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/15 py-10 px-4 text-center">
              <p className="text-sm font-medium text-[#CBD5E1]">
                Nenhum jogador adicionado ainda.
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Adicione pelo menos 3 nomes para começar (1 Xerife, 1 Impostor e 1 Inocente).
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-white/8">
              {playerNames.map((name, idx) => (
                <li
                  key={`${name}-${idx}`}
                  className="flex min-h-[52px] items-center justify-between gap-3 py-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs text-[#64748B] w-6 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-base font-medium text-[#F4F6FA]">
                      {name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePlayer(idx)}
                    aria-label={`Remover ${name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-[#94A3B8] transition-colors hover:bg-[#E11D48]/15 hover:text-[#FB7185] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {count > 0 && count < 3 && (
            <p className="mt-4 text-xs font-medium text-[#FBBF24]">
              Faltam {3 - count} {3 - count === 1 ? 'jogador' : 'jogadores'} para iniciar a partida.
            </p>
          )}
        </section>

        {/* Right: Adaptive Roles + Settings + CTA */}
        <section className="space-y-4 lg:col-span-5">
          <div className="game-card rounded-[24px] p-4 sm:p-6">
            <h2 className="text-lg font-bold text-[#F4F6FA]">Divisão adaptativa</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {count < 3
                ? 'Prévia para 3 jogadores mínimos.'
                : `Ajustada automaticamente para ${count} jogadores.`}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-[#E11D48]/12 py-3 px-2">
                <p className="font-mono text-2xl font-bold text-[#FB7185] tabular-nums">
                  {distribution.impostors}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#FECDD3]">
                  {distribution.impostors === 1 ? 'Impostor' : 'Impostores'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F59E0B]/12 py-3 px-2">
                <p className="font-mono text-2xl font-bold text-[#FBBF24] tabular-nums">
                  {distribution.sheriffs}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#FEF3C7]">Xerife</p>
              </div>
              <div className="rounded-2xl bg-[#10B981]/12 py-3 px-2">
                <p className="font-mono text-2xl font-bold text-[#34D399] tabular-nums">
                  {distribution.innocents}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#D1FAE5]">
                  {distribution.innocents === 1 ? 'Inocente' : 'Inocentes'}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4 border-t border-white/8 pt-5">
              {/* Impostor Count Selector */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#E2E8F0]">Impostores</span>
                <div className="flex items-center gap-1 rounded-xl bg-[#0B0F17] p-1">
                  {[1, 2, 3].map((n) => {
                    const disabled = n > maxImpostors;
                    const active = Math.min(config.impostorCount, maxImpostors) === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={disabled}
                        onClick={() => onUpdateConfig({ impostorCount: n })}
                        className={`min-h-[36px] min-w-[40px] rounded-lg font-mono text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                          active
                            ? 'bg-[#E11D48] text-white'
                            : disabled
                              ? 'text-[#475569] cursor-not-allowed'
                              : 'text-[#94A3B8] hover:text-[#F4F6FA]'
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Missions per Player */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#E2E8F0]">Missões por pessoa</span>
                <div className="flex items-center gap-1 rounded-xl bg-[#0B0F17] p-1">
                  {[1, 2, 3, 4].map((n) => {
                    const active = config.missionsPerPlayer === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => onUpdateConfig({ missionsPerPlayer: n })}
                        className={`min-h-[36px] min-w-[36px] rounded-lg font-mono text-sm font-semibold transition-colors tabular-nums cursor-pointer ${
                          active
                            ? 'bg-[#F59E0B] text-[#0B0F17]'
                            : 'text-[#94A3B8] hover:text-[#F4F6FA]'
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Discussion Timer */}
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-medium text-[#E2E8F0]">
                  <Clock className="h-4 w-4 text-[#94A3B8]" />
                  Tempo de reunião
                </span>
                <div className="flex items-center gap-1 rounded-xl bg-[#0B0F17] p-1">
                  {[60, 90, 120].map((sec) => {
                    const active = config.discussionSeconds === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateConfig({ discussionSeconds: sec })}
                        className={`min-h-[36px] px-2.5 rounded-lg font-mono text-xs font-semibold transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#1B2436] text-[#F4F6FA]'
                            : 'text-[#94A3B8] hover:text-[#F4F6FA]'
                        }`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active locations shortcut */}
              <button
                type="button"
                onClick={onOpenLocations}
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-left transition-colors hover:border-[#F59E0B]/40 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#E2E8F0]">
                  <MapPin className="h-4 w-4 text-[#F59E0B]" />
                  Locais das missões
                </span>
                <span className="text-xs font-medium text-[#94A3B8] tabular-nums">
                  {enabledLocationsCount} ativos · Editar
                </span>
              </button>

              {/* Sound toggle + alarm test */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ soundEnabled: !config.soundEnabled })}
                  className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    config.soundEnabled
                      ? 'border-white/15 bg-[#1B2436] text-[#F4F6FA]'
                      : 'border-white/10 bg-[#0B0F17] text-[#94A3B8]'
                  }`}
                >
                  {config.soundEnabled ? (
                    <>
                      <Volume2 className="h-4 w-4 text-[#10B981]" />
                      Som ativado
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-4 w-4 text-[#94A3B8]" />
                      Som mudo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => playEmergencyAlarm(config.soundEnabled)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E11D48]/35 bg-[#E11D48]/12 px-4 text-xs font-semibold text-[#FDA4AF] transition-colors hover:bg-[#E11D48]/22 cursor-pointer whitespace-nowrap"
                >
                  <BellRing className="h-4 w-4" />
                  Testar sirene
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canStart}
            onClick={onStartGame}
            className={`flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-bold transition-all cursor-pointer ${
              canStart
                ? 'bg-[#E11D48] text-white shadow-lg shadow-[#E11D48]/25 hover:bg-[#F43F5E] active:scale-[0.98]'
                : 'bg-[#1B2436] text-[#64748B] cursor-not-allowed'
            }`}
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Iniciar Partida</span>
          </button>
        </section>
      </div>
    </div>
  );
}
