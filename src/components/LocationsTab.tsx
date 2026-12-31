import { useState } from 'react';
import { Plus, Trash2, RotateCcw, Check } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/defaultMissions';
import { MissionLocation } from '../types/game';

interface LocationsTabProps {
  locations: MissionLocation[];
  onToggleLocation: (id: string) => void;
  onAddLocation: (title: string, description: string, category: MissionLocation['category']) => void;
  onDeleteLocation: (id: string) => void;
  onResetDefaults: () => void;
}

export function LocationsTab({
  locations,
  onToggleLocation,
  onAddLocation,
  onDeleteLocation,
  onResetDefaults,
}: LocationsTabProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MissionLocation['category']>('casa');
  const [error, setError] = useState('');

  const enabledCount = locations.filter((l) => l.enabled).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    const d = description.trim();
    if (!t) {
      setError('Digite o nome curto do local.');
      return;
    }
    const finalDesc = d || `Você tem uma missão perto de: ${t}.`;
    onAddLocation(t, finalDesc, category);
    setTitle('');
    setDescription('');
    setError('');
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
            Locais da casa
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8] tabular-nums">
            {enabledCount} de {locations.length} locais ativos para sortear missões reais.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-[#131A27] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:bg-[#1B2436] cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar padrão
        </button>
      </section>

      {/* Add new custom location */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-[#131A27] p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-[#F4F6FA]">Adicionar novo local</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ex: Churrasqueira, Escada, Piscina"
            maxLength={36}
            className="min-h-[48px] rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#F59E0B]/70"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Instrução (opcional)"
            maxLength={110}
            className="min-h-[48px] rounded-xl border border-white/10 bg-[#0B0F17] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#F59E0B]/70"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-[#0B0F17] p-1">
            {(['casa', 'externo', 'isolado'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-[#F59E0B] text-[#0B0F17]'
                    : 'text-[#94A3B8] hover:text-[#F4F6FA]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 text-sm font-semibold text-[#0B0F17] hover:bg-[#FBBF24] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Adicionar local
          </button>
        </div>

        {error && <p className="text-xs font-medium text-[#FB7185]">{error}</p>}
      </form>

      {/* Locations list */}
      <section className="rounded-3xl border border-white/10 bg-[#131A27] p-2 sm:p-4">
        <ul className="divide-y divide-white/8">
          {locations.map((loc) => (
            <li
              key={loc.id}
              className="flex min-h-[68px] items-center justify-between gap-3 px-3 py-3"
            >
              <button
                type="button"
                onClick={() => onToggleLocation(loc.id)}
                className="flex flex-1 items-start gap-3.5 text-left min-w-0 cursor-pointer"
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    loc.enabled
                      ? 'border-[#10B981] bg-[#10B981] text-[#0B0F17]'
                      : 'border-white/20 bg-[#0B0F17] text-transparent'
                  }`}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span
                      className={`text-sm font-semibold ${
                        loc.enabled ? 'text-[#F4F6FA]' : 'text-[#64748B] line-through'
                      }`}
                    >
                      {loc.title}
                    </span>
                    <span aria-hidden="true" className="text-xs text-[#475569]">·</span>
                    <span className="text-xs text-[#94A3B8]">
                      {CATEGORY_LABELS[loc.category]}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-xs leading-relaxed ${
                      loc.enabled ? 'text-[#94A3B8]' : 'text-[#475569]'
                    }`}
                  >
                    {loc.description}
                  </p>
                </div>
              </button>

              {!loc.isDefault && (
                <button
                  type="button"
                  onClick={() => onDeleteLocation(loc.id)}
                  aria-label={`Remover ${loc.title}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#E11D48]/15 hover:text-[#FB7185] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
