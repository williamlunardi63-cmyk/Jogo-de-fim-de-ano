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
  Sparkles,
  Minus,
  Feather,
} from 'lucide-react';
import { CUSTOM_ROLE_COLORS, HERO_IMAGE } from '../data/defaultMissions';
import { CustomRole, CustomRoleColor, GameConfig, MissionLocation } from '../types/game';
import { getMaxImpostors, getRoleDistribution } from '../utils/gameLogic';
import { playEmergencyAlarm } from '../utils/sound';

const COLOR_KEYS: CustomRoleColor[] = ['sky', 'violet', 'pink', 'cyan', 'lime', 'orange'];

interface SetupViewProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onClearPlayers: () => void;
  config: GameConfig;
  onUpdateConfig: (partial: Partial<GameConfig>) => void;
  locations: MissionLocation[];
  customRoles: CustomRole[];
  onAddCustomRole: (role: Omit<CustomRole, 'id'>) => void;
  onToggleCustomRole: (id: string) => void;
  onUpdateCustomRoleCount: (id: string, count: number) => void;
  onDeleteCustomRole: (id: string) => void;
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
  customRoles,
  onAddCustomRole,
  onToggleCustomRole,
  onUpdateCustomRoleCount,
  onDeleteCustomRole,
  onStartGame,
  onOpenLocations,
}: SetupViewProps) {
  const [nameInput, setNameInput] = useState('');
  const [inputError, setInputError] = useState('');
  const [roleNameInput, setRoleNameInput] = useState('');
  const [roleNoteInput, setRoleNoteInput] = useState('');
  const [roleColor, setRoleColor] = useState<CustomRoleColor>('sky');
  const [roleHasMissions, setRoleHasMissions] = useState(true);
  const [roleError, setRoleError] = useState('');

  const enabledLocationsCount = locations.filter((l) => l.enabled).length;
  const count = playerNames.length;
  const canStart = count >= 3 && enabledLocationsCount >= 1;
  const maxImpostors = getMaxImpostors(Math.max(3, count));
  const distribution = getRoleDistribution(Math.max(3, count), config.impostorCount, customRoles);
  const hasAngel = customRoles.some((r) => r.name.toLowerCase() === 'anjo');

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

  const handleAddRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roleNameInput.trim();
    if (!cleaned) {
      setRoleError('Digite o nome da função (ex: Anjo).');
      return;
    }
    if (customRoles.some((r) => r.name.toLowerCase() === cleaned.toLowerCase())) {
      setRoleError('Essa função já foi criada.');
      return;
    }
    setRoleError('');
    onAddCustomRole({
      name: cleaned,
      count: 1,
      enabled: true,
      color: roleColor,
      note: roleNoteInput.trim() || undefined,
      hasMissions: roleHasMissions,
    });
    setRoleNameInput('');
    setRoleNoteInput('');
  };

  const handleQuickAddAngel = () => {
    if (hasAngel) return;
    setRoleError('');
    onAddCustomRole({
      name: 'Anjo',
      count: 1,
      enabled: true,
      color: 'sky',
      hasMissions: true,
    });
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

            {distribution.customSlots.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {distribution.customSlots.map(({ role, assigned }) => {
                  const palette = CUSTOM_ROLE_COLORS[role.color];
                  return (
                    <span
                      key={role.id}
                      className={`inline-flex items-center gap-1.5 rounded-xl border ${palette.accentBorder} ${palette.accentBg} px-3 py-1.5 text-xs font-bold ${palette.accentText}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${palette.swatch}`} />
                      {assigned}× {role.name}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Custom Roles Creator */}
            <div className="mt-5 space-y-3 border-t border-white/8 pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#F4F6FA]">
                  <Sparkles className="h-4 w-4 text-[#7DD3FC]" />
                  Funções personalizadas
                </span>
                {!hasAngel && (
                  <button
                    type="button"
                    onClick={handleQuickAddAngel}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-2.5 text-[11px] font-bold text-[#7DD3FC] hover:bg-[#38BDF8]/20 cursor-pointer"
                  >
                    <Feather className="h-3.5 w-3.5" />
                    + Anjo
                  </button>
                )}
              </div>

              {customRoles.length > 0 && (
                <ul className="space-y-2">
                  {customRoles.map((cr) => {
                    const palette = CUSTOM_ROLE_COLORS[cr.color];
                    const isAngel = cr.name.toLowerCase().includes('anjo');
                    return (
                      <li
                        key={cr.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition-colors ${
                          cr.enabled
                            ? `${palette.accentBorder} ${palette.accentBg}`
                            : 'border-white/8 bg-[#0B0F17] opacity-60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleCustomRole(cr.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${palette.iconBg}`}
                          >
                            {isAngel ? (
                              <Feather className="h-4 w-4" />
                            ) : (
                              <Sparkles className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className={`truncate text-sm font-bold ${cr.enabled ? palette.accentText : 'text-[#94A3B8]'}`}>
                              {cr.name}
                            </p>
                            <p className="truncate text-[10px] text-[#94A3B8]">
                              {cr.enabled ? 'Ativa' : 'Desativada'} ·{' '}
                              {cr.hasMissions ? 'Com missões' : 'Sem missões'}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateCustomRoleCount(cr.id, Math.max(1, cr.count - 1))}
                            aria-label={`Diminuir quantidade de ${cr.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B0F17] text-[#CBD5E1] hover:text-white cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold text-[#F4F6FA] tabular-nums">
                            {cr.count}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCustomRoleCount(cr.id, Math.min(3, cr.count + 1))}
                            aria-label={`Aumentar quantidade de ${cr.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B0F17] text-[#CBD5E1] hover:text-white cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomRole(cr.id)}
                            aria-label={`Excluir função ${cr.name}`}
                            className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-[#E11D48]/15 hover:text-[#FB7185] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form onSubmit={handleAddRoleSubmit} className="space-y-2.5 rounded-2xl bg-[#0B0F17] p-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roleNameInput}
                    onChange={(e) => {
                      setRoleNameInput(e.target.value);
                      if (roleError) setRoleError('');
                    }}
                    placeholder="Nova função (ex: Anjo)"
                    maxLength={20}
                    className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#101622] px-3 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#38BDF8]/70"
                  />
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] px-3.5 text-xs font-extrabold text-[#070A11] hover:bg-[#7DD3FC] cursor-pointer shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    Criar
                  </button>
                </div>

                <input
                  type="text"
                  value={roleNoteInput}
                  onChange={(e) => setRoleNoteInput(e.target.value)}
                  placeholder="Descrição opcional (deixe vazio se o grupo já souber)"
                  maxLength={90}
                  className="min-h-[40px] w-full rounded-xl border border-white/8 bg-[#101622] px-3 text-xs text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#38BDF8]/60"
                />

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    {COLOR_KEYS.map((ck) => {
                      const active = roleColor === ck;
                      return (
                        <button
                          key={ck}
                          type="button"
                          onClick={() => setRoleColor(ck)}
                          aria-label={`Cor ${CUSTOM_ROLE_COLORS[ck].label}`}
                          className={`h-6 w-6 rounded-full ${CUSTOM_ROLE_COLORS[ck].swatch} transition-transform cursor-pointer ${
                            active ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0B0F17]' : 'opacity-60 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRoleHasMissions((v) => !v)}
                    className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-semibold cursor-pointer ${
                      roleHasMissions
                        ? 'bg-[#10B981]/15 text-[#34D399]'
                        : 'bg-white/6 text-[#94A3B8]'
                    }`}
                  >
                    {roleHasMissions ? 'Com missões' : 'Sem missões'}
                  </button>
                </div>

                {roleError && (
                  <p className="text-[11px] font-medium text-[#FB7185]">{roleError}</p>
                )}
              </form>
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
