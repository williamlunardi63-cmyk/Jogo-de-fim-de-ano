import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Dices,
  ScrollText,
  Edit3,
  Heart,
  Sparkles,
  ChevronRight,
  Shuffle,
  X,
  RotateCcw,
} from 'lucide-react';
import { RpgCampaignState, RpgCharacter, RpgLogEntry } from '../types/game';
import { playDiceLand, playDiceTick, playTapSound } from '../utils/sound';

interface RpgGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  campaign: RpgCampaignState;
  onUpdateCampaign: (next: RpgCampaignState) => void;
  soundEnabled: boolean;
}

const STORY_PRESETS = [
  'A Mansão da Meia-Noite',
  'Taverna do Dragão Dourado',
  'Estação Orbital Perdida',
];

const QUICK_ACTIONS = ['Atacar', 'Magia', 'Investigar', 'Furtividade', 'Conversar', 'Curar'];

function getLuckOutcome(roll: number): { label: string; color: string; bg: string } {
  if (roll <= 2) return { label: 'Falha Crítica', color: 'text-[#FB7185]', bg: 'bg-[#E11D48]/15 border-[#E11D48]/40' };
  if (roll <= 4) return { label: 'Azar', color: 'text-[#FDA4AF]', bg: 'bg-[#E11D48]/10 border-[#E11D48]/25' };
  if (roll <= 6) return { label: 'Complicado', color: 'text-[#FBBF24]', bg: 'bg-[#F59E0B]/10 border-[#F59E0B]/30' };
  if (roll <= 8) return { label: 'Sucesso Parcial', color: 'text-[#38BDF8]', bg: 'bg-[#0EA5E9]/12 border-[#0EA5E9]/35' };
  if (roll <= 10) return { label: 'Bom Sucesso', color: 'text-[#34D399]', bg: 'bg-[#10B981]/12 border-[#10B981]/35' };
  return { label: 'Crítico! Sorte Máxima', color: 'text-[#FDE68A]', bg: 'bg-[#F59E0B]/20 border-[#F59E0B]/60' };
}

function makeCharacter(playerName: string, idx: number): RpgCharacter {
  return {
    id: `rpg-c-${idx}-${Date.now()}`,
    playerName,
    characterName: playerName,
    roleClass: 'Aventureiro',
    hp: 20,
    maxHp: 20,
    mana: 10,
    maxMana: 10,
    injuries: '',
    notes: '',
    resources: [
      { id: `r-pot-${idx}`, name: 'Poção', amount: 2 },
      { id: `r-gold-${idx}`, name: 'Moedas', amount: 10 },
    ],
  };
}

export function RpgGame({
  playerNames,
  onAddPlayer,
  campaign,
  onUpdateCampaign,
  soundEnabled,
}: RpgGameProps) {
  const [nameInput, setNameInput] = useState('');
  const [actionInput, setActionInput] = useState('');
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [newResourceName, setNewResourceName] = useState('');
  const [showDiary, setShowDiary] = useState(false);

  // D12 animated rolling state
  const [rolling, setRolling] = useState(false);
  const [displayedFace, setDisplayedFace] = useState<number>(12);
  const [lastRoll, setLastRoll] = useState<{ roll: number; action: string; characterName: string } | null>(null);
  const rollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current) window.clearInterval(rollTimerRef.current);
    };
  }, []);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const handlePickRandomMaster = () => {
    if (playerNames.length === 0) return;
    const chosen = playerNames[Math.floor(Math.random() * playerNames.length)];
    onUpdateCampaign({ ...campaign, masterName: chosen });
    playTapSound(580, soundEnabled);
  };

  const handleStartCampaign = () => {
    const master = campaign.masterName || playerNames[0] || 'Mestre';
    const others = playerNames.filter((n) => n !== master);
    const party =
      others.length > 0
        ? others.map((name, i) => makeCharacter(name, i))
        : [makeCharacter('Viajante 1', 0)];

    onUpdateCampaign({
      ...campaign,
      masterName: master,
      characters: party,
      turnIndex: 0,
      logs: [],
      started: true,
    });
    setLastRoll(null);
  };

  const currentChar = campaign.characters[campaign.turnIndex % Math.max(1, campaign.characters.length)];
  const editingChar = campaign.characters.find((c) => c.id === editingCharId) ?? null;

  const updateCharacter = (id: string, patch: Partial<RpgCharacter>) => {
    onUpdateCampaign({
      ...campaign,
      characters: campaign.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const handleRollD12 = () => {
    if (rolling || !currentChar) return;
    const actionLabel = actionInput.trim() || 'Ação livre';
    setRolling(true);

    let ticks = 0;
    const maxTicks = 14;
    if (rollTimerRef.current) window.clearInterval(rollTimerRef.current);

    rollTimerRef.current = window.setInterval(() => {
      ticks += 1;
      const face = Math.floor(Math.random() * 12) + 1;
      setDisplayedFace(face);
      playDiceTick(soundEnabled);

      if (ticks >= maxTicks) {
        if (rollTimerRef.current) {
          window.clearInterval(rollTimerRef.current);
          rollTimerRef.current = null;
        }
        const finalRoll = Math.floor(Math.random() * 12) + 1;
        setDisplayedFace(finalRoll);
        setRolling(false);
        playDiceLand(finalRoll, soundEnabled);

        const outcome = getLuckOutcome(finalRoll).label;
        const entry: RpgLogEntry = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          characterName: currentChar.characterName,
          playerName: currentChar.playerName,
          action: actionLabel,
          roll: finalRoll,
          outcome,
        };

        setLastRoll({ roll: finalRoll, action: actionLabel, characterName: currentChar.characterName });
        onUpdateCampaign({
          ...campaign,
          logs: [entry, ...campaign.logs].slice(0, 60),
        });
        setActionInput('');
      }
    }, 70);
  };

  const handleNextTurn = () => {
    if (campaign.characters.length === 0) return;
    playTapSound(480, soundEnabled);
    onUpdateCampaign({
      ...campaign,
      turnIndex: (campaign.turnIndex + 1) % campaign.characters.length,
    });
  };

  if (!campaign.started) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A855F7]/20 text-[#D8B4FE] shrink-0">
              <Dices className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Modo RPG
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Um Mestre guia a história enquanto o app gira os turnos, rola o dado de 12 lados e anota tudo.
              </p>
            </div>
          </div>

          {/* Story Title */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#CBD5E1]">Título ou tema da história</label>
            <input
              type="text"
              value={campaign.storyTitle}
              onChange={(e) => onUpdateCampaign({ ...campaign, storyTitle: e.target.value })}
              placeholder="Ex: A Mansão da Meia-Noite"
              maxLength={48}
              className="min-h-[48px] w-full rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#A855F7]"
            />
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {STORY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateCampaign({ ...campaign, storyTitle: preset })}
                  className="shrink-0 rounded-xl border border-white/10 bg-[#070A11] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#A855F7]/60 cursor-pointer whitespace-nowrap"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Add players */}
          <div className="space-y-3">
            <form onSubmit={handleAddName} className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Adicionar jogador"
                maxLength={24}
                className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#A855F7]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#A855F7] px-4 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Adicionar
              </button>
            </form>

            {playerNames.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#CBD5E1]">Escolha quem será o Mestre</span>
                  <button
                    type="button"
                    onClick={handlePickRandomMaster}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D8B4FE] cursor-pointer"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Sortear Mestre
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {playerNames.map((name) => {
                    const isMaster = campaign.masterName === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => onUpdateCampaign({ ...campaign, masterName: name })}
                        className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                          isMaster
                            ? 'border-[#A855F7] bg-[#A855F7]/20 text-[#E9D5FF]'
                            : 'border-white/10 bg-[#070A11] text-[#CBD5E1]'
                        }`}
                      >
                        {isMaster ? `Mestre: ${name}` : name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartCampaign}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#A855F7] text-base font-extrabold text-white shadow-[0_12px_28px_-10px_rgba(168,85,247,0.5)] active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Começar aventura</span>
          </button>
        </section>
      </div>
    );
  }

  const outcome = lastRoll ? getLuckOutcome(lastRoll.roll) : null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 pb-8">
      {/* Header Bar */}
      <div className="game-card rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-[#D8B4FE] truncate">
            {campaign.storyTitle || 'Aventura RPG'} · Mestre: {campaign.masterName}
          </p>
          <p className="text-base font-extrabold text-[#F4F6FA] truncate">
            Turno: {currentChar?.characterName}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowDiary((s) => !s)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer ${
              showDiary
                ? 'border-[#A855F7] bg-[#A855F7]/20 text-[#E9D5FF]'
                : 'border-white/10 bg-[#070A11] text-[#CBD5E1]'
            }`}
          >
            <ScrollText className="h-4 w-4" />
            <span className="tabular-nums">{campaign.logs.length}</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateCampaign({ ...campaign, started: false })}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#070A11] text-[#94A3B8] hover:text-[#F4F6FA] cursor-pointer"
            aria-label="Voltar à configuração do RPG"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Animated D12 Dice Console */}
      <section className="game-card rounded-[26px] p-5 text-center space-y-4">
        {/* Custom SVG D12 Gem Die */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={handleRollD12}
            disabled={rolling}
            className={`relative flex h-32 w-32 items-center justify-center transition-transform cursor-pointer ${
              rolling ? 'animate-spin scale-110' : 'hover:scale-105 active:scale-95'
            }`}
            aria-label="Rolar dado de 12 lados"
          >
            <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-[0_14px_30px_rgba(168,85,247,0.4)]">
              <polygon
                points="60,6 98,22 114,60 98,98 60,114 22,98 6,60 22,22"
                fill="url(#d12grad)"
                stroke="#E9D5FF"
                strokeWidth="3"
              />
              <polygon
                points="60,22 86,36 92,66 72,92 48,92 28,66 34,36"
                fill="rgba(7,10,17,0.45)"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.5"
              />
              <defs>
                <linearGradient id="d12grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#C084FC" />
                  <stop offset="50%" stopColor="#7E22CE" />
                  <stop offset="100%" stopColor="#3B0764" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute font-mono text-4xl font-extrabold text-white tabular-nums drop-shadow">
              {displayedFace}
            </span>
          </button>
          <p className="mt-1 text-[11px] font-medium text-[#94A3B8]">
            Dado de 12 lados · Toque para rolar
          </p>
        </div>

        {/* Last Roll Outcome */}
        {lastRoll && outcome && !rolling && (
          <div className={`mx-auto max-w-sm rounded-2xl border px-4 py-2.5 ${outcome.bg}`}>
            <p className={`text-sm font-extrabold ${outcome.color}`}>
              {lastRoll.roll} — {outcome.label}
            </p>
            <p className="text-xs text-[#CBD5E1] truncate">
              {lastRoll.characterName}: {lastRoll.action}
            </p>
          </div>
        )}

        {/* Quick Action Input */}
        <div className="space-y-2.5 text-left">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_ACTIONS.map((qa) => (
              <button
                key={qa}
                type="button"
                onClick={() => setActionInput(qa)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  actionInput === qa
                    ? 'border-[#A855F7] bg-[#A855F7]/20 text-[#E9D5FF]'
                    : 'border-white/10 bg-[#070A11] text-[#CBD5E1]'
                }`}
              >
                {qa}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            placeholder={`O que ${currentChar?.characterName} vai tentar fazer?`}
            maxLength={80}
            className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#A855F7]"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={rolling}
              onClick={handleRollD12}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#A855F7] text-sm font-extrabold text-white cursor-pointer active:scale-[0.97]"
            >
              <Dices className="h-4 w-4" />
              <span>{rolling ? 'Rolando...' : 'Rolar D12'}</span>
            </button>
            <button
              type="button"
              onClick={handleNextTurn}
              className="inline-flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#070A11] text-sm font-bold text-[#F4F6FA] cursor-pointer active:scale-[0.97]"
            >
              <span>Próximo turno</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Story Diary Panel */}
      {showDiary && (
        <section className="game-card rounded-[24px] p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#F4F6FA]">Diário da história</h2>
          {campaign.logs.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">
              As ações e resultados do dado ficam anotados aqui automaticamente.
            </p>
          ) : (
            <ul className="max-h-60 divide-y divide-white/8 overflow-y-auto">
              {campaign.logs.map((entry) => (
                <li key={entry.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#F4F6FA]">
                      {entry.characterName} · <span className="text-[#D8B4FE]">{entry.action}</span>
                    </span>
                    <span className="font-mono font-bold text-[#FBBF24] tabular-nums">
                      D12: {entry.roll}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#94A3B8]">
                    {entry.outcome} · {entry.timestamp}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Characters Grid (Tap any card to edit everything as Master!) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-[#F4F6FA]">Personagens (toque para editar)</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {campaign.characters.map((char, idx) => {
            const isTurn = idx === campaign.turnIndex % Math.max(1, campaign.characters.length);
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => setEditingCharId(char.id)}
                className={`game-card rounded-[22px] p-4 text-left transition-all cursor-pointer ${
                  isTurn ? 'border-[#A855F7]/70' : 'hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-base font-extrabold text-[#F4F6FA] truncate">
                      {char.characterName}
                    </p>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {char.roleClass} · {char.playerName}
                    </p>
                  </div>
                  <Edit3 className="h-4 w-4 text-[#94A3B8] shrink-0 mt-1" />
                </div>

                {/* HP & Mana bars */}
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
                  <div>
                    <div className="flex items-center justify-between text-[#FDA4AF]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Heart className="h-3.5 w-3.5" /> Vida
                      </span>
                      <span className="font-mono font-bold">
                        {char.hp}/{char.maxHp}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#E11D48]"
                        style={{ width: `${Math.max(0, Math.min(100, (char.hp / Math.max(1, char.maxHp)) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[#7DD3FC]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Sparkles className="h-3.5 w-3.5" /> Magia
                      </span>
                      <span className="font-mono font-bold">
                        {char.mana}/{char.maxMana}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#0EA5E9]"
                        style={{ width: `${Math.max(0, Math.min(100, (char.mana / Math.max(1, char.maxMana)) * 100))}%` }}
                      />
                    </div>
                  </div>
                </div>

                {char.injuries && (
                  <p className="mt-2.5 text-xs font-medium text-[#FBBF24]">
                    Ferimento/Status: {char.injuries}
                  </p>
                )}

                {char.resources.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#CBD5E1] tabular-nums">
                    {char.resources.map((res) => (
                      <span key={res.id}>
                        {res.name}: <strong>{res.amount}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Master Full Editor Modal */}
      {editingChar && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="game-card max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#F4F6FA]">
                Editar {editingChar.characterName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCharId(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] cursor-pointer"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[#94A3B8]">Nome do personagem</label>
                <input
                  type="text"
                  value={editingChar.characterName}
                  onChange={(e) => updateCharacter(editingChar.id, { characterName: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm text-[#F4F6FA]"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#94A3B8]">Classe / Papel</label>
                <input
                  type="text"
                  value={editingChar.roleClass}
                  onChange={(e) => updateCharacter(editingChar.id, { roleClass: e.target.value })}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm text-[#F4F6FA]"
                />
              </div>
            </div>

            {/* HP / Mana Steppers */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#070A11] p-3 text-center">
                <p className="text-xs font-semibold text-[#FDA4AF]">Vida ({editingChar.hp}/{editingChar.maxHp})</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCharacter(editingChar.id, { hp: Math.max(0, editingChar.hp - 1) })}
                    className="h-10 w-10 rounded-xl bg-[#131A27] text-lg font-bold text-white cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCharacter(editingChar.id, { hp: editingChar.hp + 1 })}
                    className="h-10 w-10 rounded-xl bg-[#131A27] text-lg font-bold text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="rounded-2xl bg-[#070A11] p-3 text-center">
                <p className="text-xs font-semibold text-[#7DD3FC]">Magia ({editingChar.mana}/{editingChar.maxMana})</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateCharacter(editingChar.id, { mana: Math.max(0, editingChar.mana - 1) })}
                    className="h-10 w-10 rounded-xl bg-[#131A27] text-lg font-bold text-white cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCharacter(editingChar.id, { mana: editingChar.mana + 1 })}
                    className="h-10 w-10 rounded-xl bg-[#131A27] text-lg font-bold text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[#94A3B8]">Ferimentos ou condições</label>
              <input
                type="text"
                value={editingChar.injuries}
                onChange={(e) => updateCharacter(editingChar.id, { injuries: e.target.value })}
                placeholder="Ex: Braço ferido, cansado, protegido..."
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/10 bg-[#070A11] px-3 text-sm text-[#F4F6FA] placeholder-[#64748B]"
              />
            </div>

            {/* Resources Editor */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#CBD5E1]">Recursos e itens</p>
              {editingChar.resources.map((res) => (
                <div key={res.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#070A11] px-3 py-2">
                  <span className="text-sm font-medium text-[#F4F6FA] truncate">{res.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateCharacter(editingChar.id, {
                          resources: editingChar.resources.map((r) =>
                            r.id === res.id ? { ...r, amount: Math.max(0, r.amount - 1) } : r
                          ),
                        })
                      }
                      className="h-8 w-8 rounded-lg bg-[#131A27] text-sm font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
                      {res.amount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCharacter(editingChar.id, {
                          resources: editingChar.resources.map((r) =>
                            r.id === res.id ? { ...r, amount: r.amount + 1 } : r
                          ),
                        })
                      }
                      className="h-8 w-8 rounded-lg bg-[#131A27] text-sm font-bold cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateCharacter(editingChar.id, {
                          resources: editingChar.resources.filter((r) => r.id !== res.id),
                        })
                      }
                      className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                      aria-label={`Remover ${res.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newResourceName}
                  onChange={(e) => setNewResourceName(e.target.value)}
                  placeholder="Novo recurso (ex: Tocha)"
                  className="min-h-[40px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-3 text-xs text-[#F4F6FA]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const name = newResourceName.trim();
                    if (!name) return;
                    updateCharacter(editingChar.id, {
                      resources: [...editingChar.resources, { id: `res-${Date.now()}`, name, amount: 1 }],
                    });
                    setNewResourceName('');
                  }}
                  className="min-h-[40px] rounded-xl bg-[#A855F7] px-3 text-xs font-bold text-white cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEditingCharId(null)}
              className="min-h-[48px] w-full rounded-2xl bg-[#F4F6FA] text-sm font-extrabold text-[#070A11] cursor-pointer"
            >
              Salvar e fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
