import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Hammer,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Eraser,
  Clock,
  Shuffle,
  Trophy,
  RotateCcw,
  Eye,
  XCircle,
} from 'lucide-react';
import {
  ParkourCell,
  ParkourDir,
  ParkourMapData,
  ParkourRecord,
  ParkourTool,
} from '../types/game';
import {
  analyzeParkourMap,
  assignParkourRound,
  cellIdx,
  createDefaultParkourCells,
  dirArrow,
  getMovingPlatformPos,
  getMovingPlatforms,
  getWindFields,
  isInside,
  PK_COLS,
  PK_HEIGHT,
  PK_ROWS,
  PK_TILE,
  PK_WIDTH,
} from '../utils/parkourPhysics';
import { drawTileCell, drawWindStream, ParkourPlayer } from './ParkourPlayer';
import { playHintBell, playTapSound, playVictorySound } from '../utils/sound';
import { DragScrollBar } from './DragScrollBar';

interface ParkourBuilderGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  onSaveRecord: (record: ParkourRecord) => void;
  soundEnabled: boolean;
}

type Phase = 'SETUP' | 'BUILD_INTRO' | 'BUILDING' | 'TEST_PLAY' | 'DRAW' | 'PLAY_INTRO' | 'PLAYING' | 'RESULTS';

const BUILD_TIMES = [
  { label: '30s', sec: 30 },
  { label: '1 min', sec: 60 },
  { label: '1m30', sec: 90 },
  { label: '2 min', sec: 120 },
  { label: '3 min', sec: 180 },
];

const TOOLS: Array<{ id: ParkourTool; label: string; color: string; rotatable?: boolean }> = [
  { id: 'solid', label: 'Bloco', color: '#475569' },
  { id: 'moveH', label: 'Móvel ↔', color: '#9333EA' },
  { id: 'moveV', label: 'Móvel ↕', color: '#D946EF' },
  { id: 'spike', label: 'Espinho', color: '#F43F5E' },
  { id: 'turret', label: 'Torreta', color: '#F97316', rotatable: true },
  { id: 'ice', label: 'Gelo', color: '#38BDF8' },
  { id: 'fan', label: 'Vento', color: '#2DD4BF', rotatable: true },
  { id: 'checkpoint', label: 'Flag', color: '#10B981' },
  { id: 'erase', label: 'Apagar', color: '#64748B' },
];

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ParkourBuilderGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  onSaveRecord,
  soundEnabled,
}: ParkourBuilderGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [buildSeconds, setBuildSeconds] = useState(60);

  // Building queue state
  const [buildIndex, setBuildIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [cells, setCells] = useState<Array<ParkourCell | null>>(() => createDefaultParkourCells().cells);
  const [spawnCol, setSpawnCol] = useState(() => createDefaultParkourCells().spawnCol);
  const [spawnRow, setSpawnRow] = useState(() => createDefaultParkourCells().spawnRow);
  const [checkpointCol, setCheckpointCol] = useState<number | null>(null);
  const [checkpointRow, setCheckpointRow] = useState<number | null>(null);
  const [selectedTool, setSelectedTool] = useState<ParkourTool>('solid');
  const [selectedDir, setSelectedDir] = useState<ParkourDir>(0);
  const [builtMaps, setBuiltMaps] = useState<ParkourMapData[]>([]);
  const [discardReason, setDiscardReason] = useState<string | null>(null);

  // Play queue state
  const [assignments, setAssignments] = useState<
    Array<{ playerName: string; map: ParkourMapData; isOwnFallback: boolean }>
  >([]);
  const [playIndex, setPlayIndex] = useState(0);
  const [results, setResults] = useState<
    Array<{ playerName: string; creatorName: string; timeSec: number; deaths: number; cleared: boolean }>
  >([]);

  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintingRef = useRef(false);

  const participants = playerNames.length > 0 ? playerNames : ['Jogador 1'];
  const currentBuilder = participants[buildIndex] ?? 'Jogador 1';

  // Live accurate solvability validation
  const solvability = useMemo(
    () => analyzeParkourMap(cells, spawnCol, spawnRow, checkpointCol, checkpointRow),
    [cells, spawnCol, spawnRow, checkpointCol, checkpointRow]
  );

  // Render live animated editor canvas
  useEffect(() => {
    if (phase !== 'BUILDING') return;
    const canvas = editorCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const moving = getMovingPlatforms(cells);
    const windFields = getWindFields(cells);
    let rafId = 0;

    const render = (now: number) => {
      const t = now / 1000;
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, PK_WIDTH, PK_HEIGHT);

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let c = 0; c <= PK_COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * PK_TILE, 0);
        ctx.lineTo(c * PK_TILE, PK_HEIGHT);
        ctx.stroke();
      }
      for (let r = 0; r <= PK_ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * PK_TILE);
        ctx.lineTo(PK_WIDTH, r * PK_TILE);
        ctx.stroke();
      }

      // Wind fields preview
      for (const wf of windFields) {
        drawWindStream(ctx, wf, t);
      }

      // Moving platform rail preview
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.48)';
      ctx.lineWidth = 2;
      for (const m of moving) {
        ctx.beginPath();
        ctx.moveTo((m.minCol + 0.5) * PK_TILE, (m.minRow + 0.5) * PK_TILE);
        ctx.lineTo((m.maxCol + 0.5) * PK_TILE, (m.maxRow + 0.5) * PK_TILE);
        ctx.stroke();
      }
      ctx.restore();

      // Static tiles
      for (let r = 0; r < PK_ROWS; r++) {
        for (let c = 0; c < PK_COLS; c++) {
          const cell = cells[cellIdx(c, r)];
          if (cell && cell.type !== 'moveH' && cell.type !== 'moveV') {
            drawTileCell(ctx, cell, c, r, t);
          }
        }
      }

      // Animated moving platforms
      for (const m of moving) {
        const mp = getMovingPlatformPos(m, t);
        ctx.fillStyle = m.type === 'moveH' ? '#9333EA' : '#D946EF';
        ctx.fillRect(mp.x + 1, mp.y + 4, PK_TILE - 2, PK_TILE - 12);
        ctx.fillStyle = '#E9D5FF';
        ctx.fillRect(mp.x + 3, mp.y + 5, PK_TILE - 6, 4);
      }

      // Spawn marker
      const sx = spawnCol * PK_TILE;
      const sy = spawnRow * PK_TILE;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
      ctx.fillRect(sx + 3, sy + 3, PK_TILE - 6, PK_TILE - 6);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 3.5, sy + 3.5, PK_TILE - 7, PK_TILE - 7);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(sx + 10, sy + 8, 12, 16);

      // Validated path overlay when solvable
      if (solvability.solvable && solvability.path.length >= 2) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        solvability.path.forEach((pt, idx) => {
          const px = (pt.col + 0.5) * PK_TILE;
          const py = (pt.row + 0.5) * PK_TILE;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, cells, spawnCol, spawnRow, solvability]);

  // Countdown timer during build & quick test
  useEffect(() => {
    if (phase !== 'BUILDING' && phase !== 'TEST_PLAY') return;
    if (timeLeft <= 0) {
      playHintBell(soundEnabled);
      finishCurrentBuild(true);
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft]);

  const resetCanvasForNewBuilder = () => {
    const starter = createDefaultParkourCells();
    setCells(starter.cells);
    setSpawnCol(starter.spawnCol);
    setSpawnRow(starter.spawnRow);
    setCheckpointCol(null);
    setCheckpointRow(null);
    setSelectedTool('solid');
    setSelectedDir(0);
    setTimeLeft(buildSeconds);
    setDiscardReason(null);
  };

  const handleStartTournament = () => {
    playTapSound(520, soundEnabled);
    setBuiltMaps([]);
    setResults([]);
    setAssignments([]);
    setBuildIndex(0);
    resetCanvasForNewBuilder();
    setPhase('BUILD_INTRO');
  };

  const finishCurrentBuild = (fromTimeout: boolean) => {
    const check = analyzeParkourMap(cells, spawnCol, spawnRow, checkpointCol, checkpointRow);
    const valid = check.solvable && checkpointCol !== null && checkpointRow !== null;

    const mapData: ParkourMapData = {
      id: `pk-${Date.now()}-${buildIndex}`,
      creatorName: currentBuilder,
      cols: PK_COLS,
      rows: PK_ROWS,
      cells: cells.map((c) => (c ? { ...c } : null)),
      spawnCol,
      spawnRow,
      checkpointCol,
      checkpointRow,
      solvable: check.solvable,
      valid,
      createdAt: new Date().toISOString(),
    };

    const nextMaps = [...builtMaps, mapData];
    setBuiltMaps(nextMaps);

    if (!valid && fromTimeout) {
      setDiscardReason(`O tempo de ${currentBuilder} acabou sem Checkpoint válido. Mapa desconsiderado.`);
    } else if (!valid) {
      setDiscardReason(`Mapa de ${currentBuilder} desconsiderado (${check.reason}).`);
    } else {
      setDiscardReason(null);
    }

    if (buildIndex + 1 < participants.length) {
      setBuildIndex(buildIndex + 1);
      resetCanvasForNewBuilder();
      setPhase('BUILD_INTRO');
    } else {
      const validOnly = nextMaps.filter((m) => m.valid);
      const assigned = assignParkourRound(validOnly, participants);
      setAssignments(assigned);
      setPlayIndex(0);
      setPhase('DRAW');
    }
  };

  const applyToolAt = (clientX: number, clientY: number) => {
    const canvas = editorCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const col = Math.floor(((clientX - rect.left) / rect.width) * PK_COLS);
    const row = Math.floor(((clientY - rect.top) / rect.height) * PK_ROWS);
    if (!isInside(col, row)) return;

    // Never allow blocking or erasing the Spawn cell
    if (col === spawnCol && row === spawnRow) return;

    const idx = cellIdx(col, row);
    setCells((prev) => {
      const next = [...prev];
      if (selectedTool === 'erase') {
        if (checkpointCol === col && checkpointRow === row) {
          setCheckpointCol(null);
          setCheckpointRow(null);
        }
        next[idx] = null;
        return next;
      }

      if (selectedTool === 'checkpoint') {
        // Clear any existing flag first
        for (let i = 0; i < next.length; i++) {
          if (next[i]?.type === 'checkpoint') next[i] = null;
        }
        setCheckpointCol(col);
        setCheckpointRow(row);
        next[idx] = { type: 'checkpoint', dir: 0 };
        return next;
      }

      // Replacing previous checkpoint?
      if (checkpointCol === col && checkpointRow === row) {
        setCheckpointCol(null);
        setCheckpointRow(null);
      }

      next[idx] = { type: selectedTool, dir: selectedDir };
      return next;
    });
  };

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const finishPlayTurn = (timeSec: number, deaths: number, cleared: boolean) => {
    const currentAssign = assignments[playIndex];
    if (!currentAssign) return;

    const entry = {
      playerName: currentAssign.playerName,
      creatorName: currentAssign.map.creatorName,
      timeSec,
      deaths,
      cleared,
    };
    const nextResults = [...results, entry];
    setResults(nextResults);

    onSaveRecord({
      id: `pkr-${Date.now()}-${playIndex}`,
      playerName: entry.playerName,
      creatorName: entry.creatorName,
      timeSec: entry.timeSec,
      deaths: entry.deaths,
      cleared: entry.cleared,
      playedAt: new Date().toISOString(),
    });

    if (playIndex + 1 < assignments.length) {
      setPlayIndex(playIndex + 1);
      setPhase('PLAY_INTRO');
    } else {
      playVictorySound('citizens', soundEnabled);
      setPhase('RESULTS');
    }
  };

  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 sm:space-y-6 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F97316]/15 text-[#FB923C] shrink-0">
              <Hammer className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                Construtor de Parkour
              </h1>
              <p className="text-xs text-[#94A3B8]">
                Cada um monta seu mapa com detector real de possibilidade e depois joga no estilo Game Boy.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Players */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#F4F6FA]">Construtores</h2>
                <span className="text-xs text-[#94A3B8] tabular-nums">
                  {playerNames.length} {playerNames.length === 1 ? 'pessoa' : 'pessoas'}
                </span>
              </div>

              <form onSubmit={handleAddName} className="flex gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Adicionar nome"
                  maxLength={24}
                  className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#F97316]/70"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#F97316] px-4 text-sm font-semibold text-[#070A11] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </form>

              {playerNames.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 py-5 text-center text-xs text-[#94A3B8]">
                  Adicione 2+ jogadores para que cada um jogue o parkour de outra pessoa.
                </p>
              ) : (
                <ul className="divide-y divide-white/8">
                  {playerNames.map((n, idx) => (
                    <li key={`${n}-${idx}`} className="flex min-h-[44px] items-center justify-between">
                      <span className="text-sm font-medium text-[#F4F6FA]">
                        <span className="font-mono text-xs text-[#64748B] mr-2.5 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {n}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemovePlayer(idx)}
                        aria-label={`Remover ${n}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Settings */}
            <div className="space-y-3.5 lg:col-span-5">
              <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#F4F6FA]">
                    <Clock className="h-4 w-4 text-[#FB923C]" />
                    Tempo para construir
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {BUILD_TIMES.map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => setBuildSeconds(opt.sec)}
                      className={`min-h-[38px] rounded-xl font-mono text-[11px] font-bold cursor-pointer ${
                        buildSeconds === opt.sec
                          ? 'bg-[#F97316] text-[#070A11]'
                          : 'bg-[#101622] text-[#94A3B8] hover:text-[#F4F6FA]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#94A3B8] leading-snug">
                  É obrigatório colocar o Checkpoint possível antes do tempo acabar — senão o mapa é desconsiderado.
                </p>
              </div>

              <button
                type="button"
                onClick={handleStartTournament}
                className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-base font-extrabold text-[#070A11] shadow-[0_12px_28px_-10px_rgba(249,115,22,0.5)] active:scale-[0.98] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Iniciar construção</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (phase === 'BUILD_INTRO') {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-md flex-col items-center justify-center py-6 text-center">
        {discardReason && (
          <div className="mb-5 w-full rounded-2xl border border-[#E11D48]/35 bg-[#E11D48]/12 p-3.5 text-xs font-semibold text-[#FDA4AF]">
            {discardReason}
          </div>
        )}
        <p className="text-xs font-semibold text-[#FB923C]">
          Construtor {buildIndex + 1} de {participants.length}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">{currentBuilder}</h1>
        <p className="mt-2 max-w-xs text-sm text-[#94A3B8]">
          Os outros jogadores não devem espiar! Você tem <strong>{formatClock(buildSeconds)}</strong> para montar o parkour mais difícil possível com um <strong>Checkpoint</strong> alcançável.
        </p>

        <button
          type="button"
          onClick={() => {
            playTapSound(520, soundEnabled);
            setTimeLeft(buildSeconds);
            setPhase('BUILDING');
          }}
          className="mt-8 flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#F97316] text-base font-extrabold text-[#070A11] cursor-pointer"
        >
          <Hammer className="h-5 w-5" />
          <span>Começar a construir</span>
        </button>
      </div>
    );
  }

  if (phase === 'TEST_PLAY') {
    return (
      <div className="space-y-2">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between rounded-xl border border-white/10 bg-[#101622] px-4 py-2 text-xs">
          <span className="font-bold text-[#FBBF24]">Modo teste — {currentBuilder}</span>
          <span className="font-mono font-extrabold text-[#FB923C] tabular-nums">
            Restam {formatClock(timeLeft)}
          </span>
        </div>
        <ParkourPlayer
          cells={cells}
          spawnCol={spawnCol}
          spawnRow={spawnRow}
          checkpointCol={checkpointCol}
          checkpointRow={checkpointRow}
          title="Testando seu mapa"
          subtitle={solvability.solvable ? 'Rota validada' : 'Ainda sem rota válida'}
          soundEnabled={soundEnabled}
          onWin={() => setPhase('BUILDING')}
          onGiveUp={() => setPhase('BUILDING')}
          giveUpLabel="Voltar ao editor"
        />
      </div>
    );
  }

  if (phase === 'BUILDING') {
    const activeToolMeta = TOOLS.find((t) => t.id === selectedTool);

    return (
      <div className="mx-auto w-full max-w-3xl space-y-3 pb-6">
        {/* Top Builder Bar */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101622]/90 px-4 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-[#94A3B8]">
              Construindo ({buildIndex + 1}/{participants.length})
            </p>
            <p className="truncate text-base font-extrabold text-[#F4F6FA]">{currentBuilder}</p>
          </div>
          <div
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-lg font-extrabold tabular-nums ${
              timeLeft <= 15
                ? 'bg-[#E11D48]/20 text-[#FB7185]'
                : 'bg-[#070A11] text-[#FB923C]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatClock(timeLeft)}</span>
          </div>
        </div>

        {/* Live Solvability Detector Banner */}
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-bold ${
            solvability.solvable
              ? 'border-[#10B981]/40 bg-[#10B981]/12 text-[#34D399]'
              : 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24]'
          }`}
        >
          {solvability.solvable ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span className="min-w-0 truncate">{solvability.reason}</span>
        </div>

        {/* Interactive Tall Tower Canvas Editor */}
        <div className="mx-auto w-full max-w-[calc(58dvh*7/9)] overflow-hidden rounded-2xl border-2 border-white/15 bg-[#090D16] shadow-2xl">
          <canvas
            ref={editorCanvasRef}
            width={PK_WIDTH}
            height={PK_HEIGHT}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              paintingRef.current = true;
              applyToolAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!paintingRef.current) return;
              applyToolAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              paintingRef.current = false;
            }}
            onPointerCancel={() => {
              paintingRef.current = false;
            }}
            className="block aspect-[7/9] w-full touch-none cursor-crosshair"
          />
        </div>

        {/* Tool Palette (draggable scroll on small screens) */}
        <DragScrollBar
          ariaLabel="Blocos do Parkour"
          className="rounded-2xl border border-white/10 bg-[#0B101B] p-1.5"
          innerClassName="flex gap-1.5"
        >
          {TOOLS.map((tool) => {
            const active = selectedTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  playTapSound(520, soundEnabled);
                  setSelectedTool(tool.id);
                }}
                className={`flex min-h-[48px] min-w-[64px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 text-[10px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-white bg-white/15 text-white'
                    : 'border-white/8 bg-[#101622] text-[#94A3B8] hover:text-white'
                }`}
              >
                {tool.id === 'erase' ? (
                  <Eraser className="h-3.5 w-3.5" />
                ) : tool.id === 'checkpoint' ? (
                  <Flag className="h-3.5 w-3.5 text-[#34D399]" />
                ) : (
                  <span
                    className="h-3.5 w-3.5 rounded-[4px]"
                    style={{ backgroundColor: tool.color }}
                  />
                )}
                <span className="truncate leading-none">{tool.label}</span>
              </button>
            );
          })}
        </DragScrollBar>

        {/* Secondary Editor Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {activeToolMeta?.rotatable && (
            <button
              type="button"
              onClick={() => {
                playTapSound(520, soundEnabled);
                setSelectedDir((d) => (((d + 1) % 4) as ParkourDir));
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F97316]/40 bg-[#F97316]/12 px-3.5 text-xs font-bold text-[#FDBA74] cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
              <span>Girar ({dirArrow(selectedDir)})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('TEST_PLAY')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#101622] px-3.5 text-xs font-semibold text-[#38BDF8] cursor-pointer"
          >
            <Eye className="h-4 w-4" />
            <span>Testar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const starter = createDefaultParkourCells();
              setCells(starter.cells);
              setCheckpointCol(null);
              setCheckpointRow(null);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#101622] px-3.5 text-xs font-semibold text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>Limpar</span>
          </button>

          <button
            type="button"
            onClick={() => finishCurrentBuild(false)}
            className={`ml-auto inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-extrabold cursor-pointer ${
              solvability.solvable
                ? 'bg-[#10B981] text-[#070A11]'
                : 'border border-white/15 bg-[#1E293B] text-[#F4F6FA]'
            }`}
          >
            <Flag className="h-4 w-4" />
            <span>{solvability.solvable ? 'Concluir mapa' : 'Encerrar vez'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'DRAW') {
    const validMaps = builtMaps.filter((m) => m.valid);
    const invalidMaps = builtMaps.filter((m) => !m.valid);

    return (
      <div className="mx-auto w-full max-w-md space-y-4 pb-8">
        <section className="game-card rounded-[26px] p-5 text-center">
          <Shuffle className="mx-auto h-9 w-9 text-[#FB923C]" />
          <h1 className="mt-2 text-2xl font-extrabold text-[#F4F6FA]">Sorteio dos mapas!</h1>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Ninguém joga o próprio parkour quando houver 2 ou mais mapas válidos.
          </p>

          {invalidMaps.length > 0 && (
            <div className="mt-4 rounded-2xl border border-[#E11D48]/30 bg-[#E11D48]/10 p-3 text-left space-y-1">
              <p className="text-[11px] font-bold text-[#FDA4AF]">Desconsiderados (sem checkpoint válido):</p>
              {invalidMaps.map((m) => (
                <p key={m.id} className="flex items-center gap-1.5 text-xs text-white/80">
                  <XCircle className="h-3.5 w-3.5 text-[#FB7185] shrink-0" />
                  <span>{m.creatorName}</span>
                </p>
              ))}
            </div>
          )}

          {validMaps.length === 0 ? (
            <div className="mt-5 space-y-3">
              <p className="rounded-2xl border border-dashed border-white/15 py-6 px-4 text-sm text-[#CBD5E1]">
                Nenhum mapa teve um Checkpoint possível a tempo. Que tal tentar de novo?
              </p>
              <button
                type="button"
                onClick={() => setPhase('SETUP')}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-base font-extrabold text-[#070A11] cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Recomeçar</span>
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-white/8 rounded-2xl bg-[#070A11] px-4 py-1 text-left">
                {assignments.map((a, idx) => (
                  <li key={`${a.playerName}-${idx}`} className="flex min-h-[46px] items-center justify-between text-xs gap-2">
                    <span className="font-bold text-[#F4F6FA] truncate">{a.playerName}</span>
                    <span className="text-[#94A3B8] shrink-0">
                      joga mapa de <strong className="text-[#FB923C]">{a.map.creatorName}</strong>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => setPhase('PLAY_INTRO')}
                className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] text-base font-extrabold text-[#070A11] cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Começar desafios!</span>
              </button>
            </>
          )}
        </section>
      </div>
    );
  }

  if (phase === 'PLAY_INTRO') {
    const currentAssign = assignments[playIndex];
    if (!currentAssign) return null;
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-md flex-col items-center justify-center py-6 text-center">
        <p className="text-xs font-semibold text-[#34D399]">
          Desafio {playIndex + 1} de {assignments.length}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">{currentAssign.playerName}</h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Você vai jogar o parkour criado por{' '}
          <strong className="text-[#FB923C]">{currentAssign.map.creatorName}</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            playTapSound(520, soundEnabled);
            setPhase('PLAYING');
          }}
          className="mt-8 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] text-base font-extrabold text-[#070A11] cursor-pointer"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Jogar no modo Game Boy</span>
        </button>
      </div>
    );
  }

  if (phase === 'PLAYING') {
    const currentAssign = assignments[playIndex];
    if (!currentAssign) return null;
    return (
      <ParkourPlayer
        cells={currentAssign.map.cells}
        spawnCol={currentAssign.map.spawnCol}
        spawnRow={currentAssign.map.spawnRow}
        checkpointCol={currentAssign.map.checkpointCol}
        checkpointRow={currentAssign.map.checkpointRow}
        title={`${currentAssign.playerName}`}
        subtitle={`Mapa de ${currentAssign.map.creatorName}`}
        soundEnabled={soundEnabled}
        onWin={(timeSec, deaths) => finishPlayTurn(timeSec, deaths, true)}
        onGiveUp={() => finishPlayTurn(0, 0, false)}
        giveUpLabel="Desistir"
      />
    );
  }

  const sorted = [...results].sort((a, b) => {
    if (a.cleared !== b.cleared) return a.cleared ? -1 : 1;
    if (a.timeSec !== b.timeSec) return a.timeSec - b.timeSec;
    return a.deaths - b.deaths;
  });

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 pb-8">
      <section className="game-card rounded-[26px] p-6 text-center">
        <Trophy className="mx-auto h-10 w-10 text-[#FBBF24]" />
        <p className="mt-2 text-xs font-semibold text-[#FBBF24]">Resultado final</p>
        <h1 className="mt-1 text-3xl font-extrabold text-[#F4F6FA]">
          {sorted[0]?.cleared ? `${sorted[0].playerName} venceu!` : 'Rodada encerrada'}
        </h1>
      </section>

      <section className="game-card rounded-[26px] p-5">
        <ul className="divide-y divide-white/8">
          {sorted.map((r, i) => (
            <li key={`${r.playerName}-${i}`} className="flex min-h-[52px] items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-[#F4F6FA]">
                  <span className="mr-2 font-mono text-xs text-[#FB923C]">#{i + 1}</span>
                  {r.playerName}
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  Mapa de {r.creatorName}
                </p>
              </div>
              <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${r.cleared ? 'text-[#34D399]' : 'text-[#FB7185]'}`}>
                {r.cleared ? `${r.timeSec.toFixed(1)}s · ${r.deaths}q` : 'Desistiu'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleStartTournament}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-base font-bold text-[#070A11] cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          Nova construção
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="game-card flex min-h-[54px] items-center justify-center rounded-2xl text-base font-semibold text-[#F4F6FA] cursor-pointer"
        >
          Configurações
        </button>
      </div>
    </div>
  );
}
