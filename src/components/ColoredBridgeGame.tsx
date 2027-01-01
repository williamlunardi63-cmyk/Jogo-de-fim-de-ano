import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Brush,
  Check,
  Circle,
  Clock,
  Download,
  Eraser,
  EyeOff,
  Highlighter,
  Image as ImageIcon,
  Minus,
  PaintBucket,
  Pencil,
  Pipette,
  Play,
  Plus,
  Rainbow,
  RefreshCw,
  RotateCcw,
  Sparkles,
  SprayCan,
  Square,
  Star,
  Trash2,
  Undo2,
} from 'lucide-react';
import { BRIDGE_THEMES } from '../data/bridgeThemes';
import { BridgeMuralItem } from '../types/game';
import { playHintBell, playPointChime, playTapSound, playVictorySound } from '../utils/sound';
import { DragScrollBar } from './DragScrollBar';

interface ColoredBridgeGameProps {
  playerNames: string[];
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (index: number) => void;
  muralItems: BridgeMuralItem[];
  onSaveToMural: (item: BridgeMuralItem) => void;
  onDeleteFromMural: (id: string) => void;
  exclusions: Record<string, string[]>;
  onExcludeTheme: (playerName: string, theme: string) => void;
  onClearExclusions: () => void;
  soundEnabled: boolean;
}

type Phase = 'SETUP' | 'TURN_INTRO' | 'DRAWING' | 'REVEAL' | 'MURAL';
type Unit = 'sec' | 'min';
type DrawTool =
  | 'brush'
  | 'bucket'
  | 'spray'
  | 'marker'
  | 'crayon'
  | 'neon'
  | 'rainbow'
  | 'line'
  | 'rect'
  | 'circle'
  | 'eraser';

const CANVAS_SIZE = 640;

const PALETTE = [
  '#0F172A', // preto tinta
  '#475569', // grafite
  '#94A3B8', // cinza
  '#FFFFFF', // branco
  '#EF4444', // vermelho
  '#F97316', // laranja
  '#FACC15', // amarelo
  '#84CC16', // lima
  '#22C55E', // verde
  '#06B6D4', // ciano
  '#3B82F6', // azul
  '#6366F1', // índigo
  '#A855F7', // roxo
  '#EC4899', // rosa
  '#FBCFE8', // pele/rosa claro
  '#92400E', // marrom
];

const BRUSH_SIZES = [4, 9, 16, 26];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Fast scanline flood-fill for the Paint Bucket tool with anti-alias tolerance. */
function floodFillCanvas(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  hexColor: string,
  tolerance = 30
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const sx = Math.max(0, Math.min(w - 1, Math.floor(startX)));
  const sy = Math.max(0, Math.min(h - 1, Math.floor(startY)));

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const startIdx = (sy * w + sx) * 4;
  const tr = data[startIdx];
  const tg = data[startIdx + 1];
  const tb = data[startIdx + 2];

  const [fr, fg, fb] = hexToRgb(hexColor);
  if (Math.abs(tr - fr) <= 4 && Math.abs(tg - fg) <= 4 && Math.abs(tb - fb) <= 4) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const match = (idx: number) => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return dr * dr + dg * dg + db * db <= tolerance * tolerance * 3;
  };

  const stack: number[] = [sx, sy];
  while (stack.length > 0) {
    const y = stack.pop()!;
    let x = stack.pop()!;

    while (x >= 0 && !visited[y * w + x] && match((y * w + x) * 4)) {
      x -= 1;
    }
    x += 1;

    let spanUp = false;
    let spanDown = false;
    while (x < w && !visited[y * w + x] && match((y * w + x) * 4)) {
      const p = y * w + x;
      visited[p] = 1;
      const idx = p * 4;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = 255;

      if (y > 0) {
        const up = (y - 1) * w + x;
        if (!spanUp && !visited[up] && match(up * 4)) {
          stack.push(x, y - 1);
          spanUp = true;
        } else if (spanUp && (visited[up] || !match(up * 4))) {
          spanUp = false;
        }
      }
      if (y < h - 1) {
        const down = (y + 1) * w + x;
        if (!spanDown && !visited[down] && match(down * 4)) {
          stack.push(x, y + 1);
          spanDown = true;
        } else if (spanDown && (visited[down] || !match(down * 4))) {
          spanDown = false;
        }
      }
      x += 1;
    }
  }

  ctx.putImageData(img, 0, 0);
}

function formatClock(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickRandomTheme(excluded: string[]): string {
  const exSet = new Set(excluded.map((t) => t.toLowerCase()));
  const pool = BRIDGE_THEMES.filter((t) => !exSet.has(t.toLowerCase()));
  const list = pool.length > 0 ? pool : BRIDGE_THEMES;
  return list[Math.floor(Math.random() * list.length)];
}

/** Downloads a crisp PNG poster with the Theme printed at the top + drawing + artists + stars. */
async function downloadPosterImage(
  imageDataUrl: string,
  theme: string,
  artists: string[],
  avgRating: number
): Promise<void> {
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('load-error'));
    img.src = imageDataUrl;
  });

  const out = document.createElement('canvas');
  const pad = 32;
  const headerH = 92;
  const footerH = 72;
  out.width = CANVAS_SIZE + pad * 2;
  out.height = headerH + CANVAS_SIZE + footerH + pad;

  const ctx = out.getContext('2d');
  if (!ctx) return;

  // Background frame
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, out.width, out.height);

  // Rainbow accent bar at very top
  const grad = ctx.createLinearGradient(0, 0, out.width, 0);
  grad.addColorStop(0, '#EF4444');
  grad.addColorStop(0.2, '#F97316');
  grad.addColorStop(0.4, '#FACC15');
  grad.addColorStop(0.6, '#22C55E');
  grad.addColorStop(0.8, '#3B82F6');
  grad.addColorStop(1, '#EC4899');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, out.width, 8);

  // Theme at top
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PONTE COLORIDA · TEMA', out.width / 2, 38);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(theme, out.width / 2, 74);

  // Drawing
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pad, headerH, CANVAS_SIZE, CANVAS_SIZE);
  ctx.drawImage(img, pad, headerH, CANVAS_SIZE, CANVAS_SIZE);

  // Footer
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(artists.join(' → '), out.width / 2, headerH + CANVAS_SIZE + 34);

  const starsText = avgRating > 0 ? `Nota média: ${avgRating.toFixed(1)} / 5 ★` : 'Sem nota ainda';
  ctx.fillStyle = '#FBBF24';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(starsText, out.width / 2, headerH + CANVAS_SIZE + 62);

  const slug = theme
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const link = document.createElement('a');
  link.href = out.toDataURL('image/png');
  link.download = `ponte-colorida-${slug || 'desenho'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function ColoredBridgeGame({
  playerNames,
  onAddPlayer,
  onRemovePlayer,
  muralItems,
  onSaveToMural,
  onDeleteFromMural,
  exclusions,
  onExcludeTheme,
  onClearExclusions,
  soundEnabled,
}: ColoredBridgeGameProps) {
  const [phase, setPhase] = useState<Phase>('SETUP');
  const [nameInput, setNameInput] = useState('');
  const [durationInput, setDurationInput] = useState('60');
  const [unit, setUnit] = useState<Unit>('sec');

  // Round state
  const [turnOrder, setTurnOrder] = useState<string[]>([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [theme, setTheme] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [roundDurationSec, setRoundDurationSec] = useState(60);
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [skipNotice, setSkipNotice] = useState<string | null>(null);

  // Brush & materials state
  const [tool, setTool] = useState<DrawTool>('brush');
  const [brushColor, setBrushColor] = useState('#0F172A');
  const [brushSize, setBrushSize] = useState(9);
  const [undoCount, setUndoCount] = useState(0);

  // Reveal rating & save state
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [savedCurrent, setSavedCurrent] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const shapeSnapRef = useRef<ImageData | null>(null);
  const hueRef = useRef(0);
  const undoStackRef = useRef<ImageData[]>([]);

  const currentArtist = turnOrder[turnIndex] ?? 'Jogador 1';
  const isFirstPlayer = turnIndex === 0;

  const totalExcludedCount = useMemo(
    () => Object.values(exclusions).reduce((sum, list) => sum + list.length, 0),
    [exclusions]
  );

  const avgRating = useMemo(() => {
    const vals = Object.values(ratings).filter((n) => n > 0);
    if (vals.length === 0) return 0;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [ratings]);

  const computeDurationSeconds = (): number => {
    const parsed = Number(durationInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return 60;
    const raw = unit === 'min' ? Math.round(parsed * 60) : Math.round(parsed);
    return Math.max(10, Math.min(900, raw));
  };

  // Load previous artwork onto canvas when each player starts their turn
  useEffect(() => {
    if (phase !== 'DRAWING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    undoStackRef.current = [];
    setUndoCount(0);

    // Always fill solid white paper base first
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    if (artworkUrl && turnIndex > 0) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      };
      img.src = artworkUrl;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, turnIndex]);

  // Countdown timer during active drawing turn
  useEffect(() => {
    if (phase !== 'DRAWING') return;
    if (timeLeft <= 0) {
      playHintBell(soundEnabled);
      finishCurrentTurn();
      return;
    }
    const id = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft]);

  const handleAddName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    onAddPlayer(cleaned);
    setNameInput('');
  };

  const handleStartGame = () => {
    playTapSound(520, soundEnabled);
    const secs = computeDurationSeconds();
    const order = playerNames.length > 0 ? [...playerNames] : ['Jogador 1'];
    const first = order[0];
    const firstExclusions = exclusions[first] ?? [];
    const chosenTheme = pickRandomTheme(firstExclusions);

    setRoundDurationSec(secs);
    setTimeLeft(secs);
    setTurnOrder(order);
    setTurnIndex(0);
    setTheme(chosenTheme);
    setArtworkUrl(null);
    setRatings({});
    setSavedCurrent(false);
    setSkipNotice(null);
    setPhase('TURN_INTRO');
  };

  const handleExcludeAndSwapTheme = () => {
    playTapSound(420, soundEnabled);
    const oldTheme = theme;
    onExcludeTheme(currentArtist, oldTheme);
    const updatedEx = [...(exclusions[currentArtist] ?? []), oldTheme];
    const nextTheme = pickRandomTheme(updatedEx);
    setTheme(nextTheme);
    setSkipNotice(`Registrado: ${currentArtist} excluiu "${oldTheme}".`);
  };

  const beginTurnDrawing = () => {
    playTapSound(560, soundEnabled);
    setTool('brush');
    setBrushColor('#0F172A');
    setBrushSize(9);
    setTimeLeft(roundDurationSec);
    setSkipNotice(null);
    setPhase('DRAWING');
  };

  const getCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const drawSprayAt = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    const radius = brushSize * 1.45 + 6;
    const density = Math.floor(brushSize * 1.8) + 12;
    ctx.fillStyle = brushColor;
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < density; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      const r = 1 + Math.random() * 1.7;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const drawCrayonSegment = (
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.floor(dist / 2));
    ctx.fillStyle = brushColor;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      for (let g = 0; g < 6; g++) {
        ctx.globalAlpha = 0.25 + Math.random() * 0.4;
        const ox = (Math.random() - 0.5) * brushSize;
        const oy = (Math.random() - 0.5) * brushSize;
        ctx.fillRect(px + ox, py + oy, 2.5, 2.5);
      }
    }
    ctx.globalAlpha = 1;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (!canvas || !ctx || !pt) return;

    // Save snapshot for Undo (only undoes current player's strokes)
    const snap = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > 16) undoStackRef.current.shift();
    setUndoCount(undoStackRef.current.length);

    if (tool === 'bucket') {
      playTapSound(640, soundEnabled);
      floodFillCanvas(ctx, pt.x, pt.y, brushColor, 32);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = pt;
    startPointRef.current = pt;

    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      shapeSnapRef.current = snap;
      return;
    }

    if (tool === 'spray') {
      drawSprayAt(ctx, pt.x, pt.y);
      return;
    }

    if (tool === 'crayon') {
      drawCrayonSegment(ctx, pt.x, pt.y, pt.x, pt.y);
      return;
    }

    ctx.save();
    if (tool === 'marker') {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = brushColor;
    } else if (tool === 'neon') {
      ctx.shadowColor = brushColor;
      ctx.shadowBlur = brushSize * 1.4;
      ctx.fillStyle = '#FFFFFF';
    } else if (tool === 'rainbow') {
      ctx.fillStyle = `hsl(${hueRef.current}, 95%, 55%)`;
      hueRef.current = (hueRef.current + 6) % 360;
    } else if (tool === 'eraser') {
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = brushColor;
    }
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(1.5, brushSize / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasCoords(e.clientX, e.clientY);
    if (!canvas || !ctx || !pt || !lastPointRef.current) return;

    if ((tool === 'line' || tool === 'rect' || tool === 'circle') && startPointRef.current && shapeSnapRef.current) {
      ctx.putImageData(shapeSnapRef.current, 0, 0);
      ctx.save();
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const s = startPointRef.current;
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(pt.x, pt.y);
      } else if (tool === 'rect') {
        ctx.rect(s.x, s.y, pt.x - s.x, pt.y - s.y);
      } else {
        const cx = (s.x + pt.x) / 2;
        const cy = (s.y + pt.y) / 2;
        const rx = Math.abs(pt.x - s.x) / 2;
        const ry = Math.abs(pt.y - s.y) / 2;
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (tool === 'spray') {
      drawSprayAt(ctx, pt.x, pt.y);
      lastPointRef.current = pt;
      return;
    }

    if (tool === 'crayon') {
      drawCrayonSegment(ctx, lastPointRef.current.x, lastPointRef.current.y, pt.x, pt.y);
      lastPointRef.current = pt;
      return;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brushSize;

    if (tool === 'marker') {
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = brushColor;
    } else if (tool === 'neon') {
      ctx.shadowColor = brushColor;
      ctx.shadowBlur = brushSize * 1.4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, brushSize * 0.55);
    } else if (tool === 'rainbow') {
      ctx.strokeStyle = `hsl(${hueRef.current}, 95%, 54%)`;
      hueRef.current = (hueRef.current + 5) % 360;
    } else if (tool === 'eraser') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = brushSize * 1.5;
    } else {
      ctx.strokeStyle = brushColor;
    }

    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
    startPointRef.current = null;
    shapeSnapRef.current = null;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || undoStackRef.current.length === 0) return;
    playTapSound(360, soundEnabled);
    const prev = undoStackRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setUndoCount(undoStackRef.current.length);
  };

  const finishCurrentTurn = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      // Save compact JPEG/WebP quality to protect localStorage space while keeping crisp art
      const url = canvas.toDataURL('image/jpeg', 0.86);
      setArtworkUrl(url);
    }

    if (turnIndex + 1 < turnOrder.length) {
      setTurnIndex((i) => i + 1);
      setPhase('TURN_INTRO');
    } else {
      playVictorySound('citizens', soundEnabled);
      setPhase('REVEAL');
    }
  };

  const handleSetRating = (player: string, stars: number) => {
    playPointChime(soundEnabled);
    setRatings((prev) => ({ ...prev, [player]: stars }));
  };

  const handleSaveCurrent = () => {
    if (!artworkUrl || savedCurrent) return;
    playPointChime(soundEnabled);
    onSaveToMural({
      id: `bridge-${Date.now()}`,
      theme,
      imageDataUrl: artworkUrl,
      artists: turnOrder,
      ratings,
      averageRating: avgRating,
      createdAt: new Date().toISOString(),
    });
    setSavedCurrent(true);
  };

  // --- MURAL GALLERY ---
  if (phase === 'MURAL') {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4 pb-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#F4F6FA]">Mural da Ponte Colorida</h1>
            <p className="text-xs text-[#94A3B8]">
              {muralItems.length} {muralItems.length === 1 ? 'desenho salvo' : 'desenhos salvos'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPhase('SETUP')}
            className="min-h-[42px] rounded-xl bg-[#131A27] border border-white/15 px-4 text-xs font-bold text-[#F4F6FA] cursor-pointer"
          >
            Voltar
          </button>
        </div>

        {muralItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-[#131A27]/60 py-14 text-center">
            <ImageIcon className="mx-auto h-10 w-10 text-[#64748B]" />
            <p className="mt-3 text-sm text-[#CBD5E1]">Nenhum desenho salvo no mural ainda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {muralItems.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-[24px] border border-white/10 bg-[#131A27]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/8 bg-[#0B101B] px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                      Tema
                    </p>
                    <p className="truncate text-sm font-extrabold text-[#F4F6FA]">{item.theme}</p>
                  </div>
                  <div className="flex items-center gap-1 font-mono text-xs font-extrabold text-[#FBBF24] shrink-0">
                    <Star className="h-3.5 w-3.5 fill-[#FBBF24]" />
                    <span>{item.averageRating > 0 ? item.averageRating.toFixed(1) : '—'}</span>
                  </div>
                </div>

                <img
                  src={item.imageDataUrl}
                  alt={item.theme}
                  className="aspect-square w-full bg-white object-contain"
                />

                <div className="flex items-center justify-between gap-2 p-3.5">
                  <p className="truncate text-xs text-[#94A3B8]">{item.artists.join(' → ')}</p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        downloadPosterImage(item.imageDataUrl, item.theme, item.artists, item.averageRating)
                      }
                      aria-label={`Baixar ${item.theme}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-[#38BDF8] hover:bg-white/15 cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFromMural(item.id)}
                      aria-label={`Apagar ${item.theme}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // --- SETUP ---
  if (phase === 'SETUP') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4 pb-6">
        <section className="game-card rounded-[26px] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F43F5E]/25 via-[#FACC15]/20 to-[#3B82F6]/25 text-[#FDE047] shrink-0">
                <Brush className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6FA]">
                  Ponte Colorida
                </h1>
                <p className="text-xs text-[#94A3B8]">
                  O 1º desenha o tema; os próximos completam e melhoram sem saber o que é!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPhase('MURAL')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#070A11] px-3.5 text-xs font-bold text-[#F4F6FA] shrink-0 cursor-pointer"
            >
              <ImageIcon className="h-4 w-4 text-[#38BDF8]" />
              <span>Mural ({muralItems.length})</span>
            </button>
          </div>

          {/* Players */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#F4F6FA]">Ordem dos desenhistas</h2>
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
                className="min-h-[46px] flex-1 rounded-xl border border-white/10 bg-[#070A11] px-4 text-sm text-[#F4F6FA] placeholder-[#64748B] outline-none focus:border-[#38BDF8]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 text-sm font-bold text-[#070A11] cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Adicionar
              </button>
            </form>

            {playerNames.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/15 py-5 text-center text-xs text-[#94A3B8]">
                Adicione os nomes para cada pessoa passar o desenho para a próxima!
              </p>
            ) : (
              <ul className="divide-y divide-white/8">
                {playerNames.map((n, idx) => (
                  <li key={`${n}-${idx}`} className="flex min-h-[44px] items-center justify-between">
                    <span className="text-sm font-medium text-[#F4F6FA]">
                      <span className="mr-2.5 font-mono text-xs text-[#38BDF8] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {n}
                      {idx === 0 && (
                        <span className="ml-2 text-[11px] text-[#FBBF24]">(recebe o tema)</span>
                      )}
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

          {/* ONLY Typed Duration (NO preset buttons!) */}
          <div className="rounded-2xl bg-[#070A11] p-4 space-y-2.5">
            <label className="flex items-center gap-2 text-sm font-bold text-[#F4F6FA]">
              <Clock className="h-4 w-4 text-[#FBBF24]" />
              <span>Tempo por pessoa (digite o tempo que quiser)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                min={1}
                max={600}
                value={durationInput}
                onChange={(e) => setDurationInput(e.target.value)}
                aria-label="Tempo por pessoa"
                className="min-h-[48px] flex-1 rounded-xl border border-white/12 bg-[#101622] px-4 font-mono text-lg font-extrabold text-[#F4F6FA] outline-none focus:border-[#FBBF24] tabular-nums"
              />
              <div className="grid grid-cols-2 rounded-xl bg-[#101622] p-1 shrink-0">
                {(['sec', 'min'] as Unit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`min-h-[40px] rounded-lg px-3.5 text-xs font-bold cursor-pointer ${
                      unit === u ? 'bg-[#FBBF24] text-[#070A11]' : 'text-[#94A3B8]'
                    }`}
                  >
                    {u === 'sec' ? 'seg' : 'min'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {totalExcludedCount > 0 && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B101B] px-3.5 py-2.5 text-xs">
              <span className="text-[#94A3B8] tabular-nums">
                {totalExcludedCount} {totalExcludedCount === 1 ? 'tema excluído' : 'temas excluídos'} (não sabem desenhar).
              </span>
              <button
                type="button"
                onClick={onClearExclusions}
                className="font-bold text-[#FB7185] hover:underline cursor-pointer shrink-0"
              >
                Limpar exclusões
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleStartGame}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EC4899] via-[#F59E0B] to-[#38BDF8] text-base font-black text-[#070A11] shadow-[0_14px_28px_-10px_rgba(245,158,11,0.5)] active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Começar Ponte Colorida</span>
          </button>
        </section>
      </div>
    );
  }

  // --- TURN INTRO (HANDOFF) ---
  if (phase === 'TURN_INTRO') {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-md flex-col items-center justify-center py-6 text-center space-y-5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#38BDF8]">
          Artista {turnIndex + 1} de {turnOrder.length}
        </p>
        <h1 className="text-4xl font-black text-[#F4F6FA]">{currentArtist}</h1>

        {isFirstPlayer ? (
          <div className="w-full space-y-3">
            <div className="rounded-[24px] border border-[#FBBF24]/40 bg-[#FBBF24]/10 p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FBBF24]">
                Seu tema secreto (não mostre para ninguém!)
              </p>
              <p className="mt-2 text-2xl font-black text-white">{theme}</p>
            </div>

            <button
              type="button"
              onClick={handleExcludeAndSwapTheme}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[#131A27] px-4 text-xs font-bold text-[#FDA4AF] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Não sei desenhar isso (trocar e excluir)</span>
            </button>

            {skipNotice && (
              <p className="text-xs font-semibold text-[#FBBF24]">{skipNotice}</p>
            )}
          </div>
        ) : (
          <div className="w-full rounded-[24px] border border-white/12 bg-[#131A27] p-5 space-y-2">
            <EyeOff className="mx-auto h-8 w-8 text-[#A855F7]" />
            <p className="text-base font-extrabold text-[#F4F6FA]">Sem tema para você!</p>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Complemente e melhore o desenho que a pessoa anterior fez. Você tem{' '}
              <strong className="text-[#F4F6FA]">{formatClock(roundDurationSec)}</strong>!
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={beginTurnDrawing}
          className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#38BDF8] text-base font-black text-[#070A11] cursor-pointer"
        >
          <Brush className="h-5 w-5" />
          <span>Começar a desenhar ({formatClock(roundDurationSec)})</span>
        </button>
      </div>
    );
  }

  // --- DRAWING CANVAS ---
  if (phase === 'DRAWING') {
    const TOOL_ITEMS: Array<{ id: DrawTool; label: string; Icon: typeof Brush }> = [
      { id: 'brush', label: 'Pincel', Icon: Brush },
      { id: 'bucket', label: 'Balde', Icon: PaintBucket },
      { id: 'spray', label: 'Spray', Icon: SprayCan },
      { id: 'marker', label: 'Marca', Icon: Highlighter },
      { id: 'crayon', label: 'Giz', Icon: Pencil },
      { id: 'neon', label: 'Neon', Icon: Sparkles },
      { id: 'rainbow', label: 'Arco', Icon: Rainbow },
      { id: 'line', label: 'Linha', Icon: Minus },
      { id: 'rect', label: 'Quad.', Icon: Square },
      { id: 'circle', label: 'Círc.', Icon: Circle },
      { id: 'eraser', label: 'Borr.', Icon: Eraser },
    ];

    return (
      <div className="mx-auto w-full max-w-lg space-y-2 pb-6">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#101622] px-3.5 py-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#94A3B8] truncate">
              {currentArtist} ({turnIndex + 1}/{turnOrder.length})
            </p>
            <p className="truncate text-sm font-extrabold text-[#F4F6FA]">
              {isFirstPlayer ? `Tema: ${theme}` : 'Complete e melhore o desenho!'}
            </p>
          </div>
          <div
            className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-mono text-base font-black tabular-nums shrink-0 ${
              timeLeft <= 10 ? 'bg-[#E11D48]/25 text-[#FB7185]' : 'bg-[#070A11] text-[#FBBF24]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatClock(timeLeft)}</span>
          </div>
        </div>

        {/* Square Drawing Board */}
        <div className="mx-auto w-full max-w-[min(92vw,48dvh)] overflow-hidden rounded-2xl border-2 border-white/20 bg-white shadow-2xl">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`block aspect-square w-full touch-none ${
              tool === 'bucket' ? 'cursor-pointer' : 'cursor-crosshair'
            }`}
          />
        </div>

        {/* Materials & Tools Toolbar (draggable scroll + arrows) */}
        <DragScrollBar
          ariaLabel="Materiais de desenho"
          className="rounded-2xl border border-white/10 bg-[#101622] p-1.5"
          innerClassName="flex gap-1.5"
        >
          {TOOL_ITEMS.map(({ id, label, Icon }) => {
            const active = tool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  playTapSound(520, soundEnabled);
                  setTool(id);
                }}
                className={`flex min-h-[48px] min-w-[58px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[10px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#38BDF8] text-[#070A11]'
                    : 'bg-[#070A11] text-[#94A3B8] hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </DragScrollBar>

        {/* Expanded Color Palette + Custom Color Picker */}
        <div className="grid grid-cols-9 gap-1.5 rounded-2xl border border-white/10 bg-[#101622] p-2">
          {PALETTE.map((hex) => {
            const active = brushColor.toLowerCase() === hex.toLowerCase() && tool !== 'eraser' && tool !== 'rainbow';
            return (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setBrushColor(hex);
                  if (tool === 'eraser' || tool === 'rainbow') setTool('brush');
                }}
                aria-label={`Cor ${hex}`}
                className={`h-8 w-full rounded-lg border-2 transition-transform cursor-pointer ${
                  active ? 'scale-110 border-[#FBBF24]' : 'border-white/15'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          {/* Custom color picker */}
          <label
            className="relative flex h-8 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-white/30 bg-gradient-to-br from-[#F43F5E] via-[#FACC15] to-[#38BDF8] cursor-pointer"
            title="Escolher qualquer cor"
          >
            <Pipette className="h-3.5 w-3.5 text-white drop-shadow" />
            <input
              type="color"
              value={brushColor}
              onChange={(e) => {
                setBrushColor(e.target.value);
                if (tool === 'eraser' || tool === 'rainbow') setTool('brush');
              }}
              aria-label="Cor personalizada"
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>

        {/* Brush Sizes + Undo + Finish */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#101622] border border-white/10 p-1">
            {BRUSH_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBrushSize(sz)}
                aria-label={`Pincel tamanho ${sz}`}
                className={`flex h-10 w-10 items-center justify-center rounded-lg cursor-pointer ${
                  brushSize === sz ? 'bg-white/18' : 'hover:bg-white/8'
                }`}
              >
                <span
                  className="rounded-full bg-[#F4F6FA]"
                  style={{ width: Math.min(20, sz * 0.72 + 4), height: Math.min(20, sz * 0.72 + 4) }}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoCount === 0}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#101622] text-[#CBD5E1] disabled:opacity-35 cursor-pointer"
            aria-label="Desfazer"
          >
            <Undo2 className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={finishCurrentTurn}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 text-sm font-black text-[#070A11] cursor-pointer"
          >
            <Check className="h-4 w-4 stroke-[3]" />
            <span>{turnIndex + 1 < turnOrder.length ? 'Passar' : 'Finalizar'}</span>
          </button>
        </div>
      </div>
    );
  }

  // --- REVEAL + 5-STAR VOTING + SAVE TO MURAL + DOWNLOAD ---
  return (
    <div className="mx-auto w-full max-w-lg space-y-4 pb-8">
      <section className="overflow-hidden rounded-[26px] border border-white/15 bg-[#101622] shadow-2xl">
        {/* Theme prominently at the TOP */}
        <div className="border-b border-white/10 bg-gradient-to-r from-[#EC4899]/20 via-[#F59E0B]/15 to-[#38BDF8]/20 px-4 py-3.5 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#FBBF24]">
            O tema era
          </p>
          <h1 className="mt-0.5 text-2xl font-black text-white">{theme}</h1>
          <p className="mt-0.5 text-xs text-[#CBD5E1]">{turnOrder.join(' → ')}</p>
        </div>

        {artworkUrl && (
          <img
            src={artworkUrl}
            alt={theme}
            className="aspect-square w-full bg-white object-contain"
          />
        )}

        <div className="flex items-center justify-between border-t border-white/10 bg-[#0B101B] px-4 py-3">
          <span className="text-xs font-bold text-[#94A3B8]">Nota média da obra</span>
          <div className="flex items-center gap-1 font-mono text-base font-black text-[#FBBF24] tabular-nums">
            <Star className="h-4 w-4 fill-[#FBBF24]" />
            <span>{avgRating > 0 ? `${avgRating.toFixed(1)} / 5` : '—'}</span>
          </div>
        </div>
      </section>

      {/* Save to Mural & Download buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleSaveCurrent}
          disabled={savedCurrent}
          className={`flex min-h-[52px] items-center justify-center gap-2 rounded-2xl text-sm font-extrabold cursor-pointer ${
            savedCurrent
              ? 'border border-[#10B981]/40 bg-[#10B981]/15 text-[#34D399]'
              : 'bg-[#F59E0B] text-[#070A11]'
          }`}
        >
          {savedCurrent ? <BookmarkCheck className="h-5 w-5" /> : <BookmarkPlus className="h-5 w-5" />}
          <span>{savedCurrent ? 'Salvo no mural!' : 'Salvar no mural'}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            artworkUrl && downloadPosterImage(artworkUrl, theme, turnOrder, avgRating)
          }
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#38BDF8] text-sm font-extrabold text-[#070A11] cursor-pointer"
        >
          <Download className="h-5 w-5" />
          <span>Baixar desenho</span>
        </button>
      </div>

      {/* 5 Empty Stars Rating for EACH player */}
      <section className="game-card rounded-[24px] p-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
          Dê sua nota (1 a 5 estrelas)
        </p>
        <ul className="divide-y divide-white/8">
          {turnOrder.map((player) => {
            const value = ratings[player] ?? 0;
            return (
              <li key={player} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate text-sm font-bold text-[#F4F6FA]">{player}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= value;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleSetRating(player, star)}
                        aria-label={`${player} dar ${star} estrelas`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/5 cursor-pointer"
                      >
                        <Star
                          className={`h-6 w-6 transition-colors ${
                            filled ? 'fill-[#FBBF24] text-[#FBBF24]' : 'text-[#64748B]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={handleStartGame}
          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl bg-[#EC4899] text-xs font-extrabold text-[#070A11] cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          Nova rodada
        </button>
        <button
          type="button"
          onClick={() => setPhase('MURAL')}
          className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#131A27] text-xs font-bold text-[#F4F6FA] cursor-pointer"
        >
          <ImageIcon className="h-4 w-4 text-[#38BDF8]" />
          Mural ({muralItems.length})
        </button>
        <button
          type="button"
          onClick={() => setPhase('SETUP')}
          className="flex min-h-[48px] items-center justify-center rounded-2xl border border-white/12 bg-[#131A27] text-xs font-bold text-[#94A3B8] cursor-pointer"
        >
          Configurar
        </button>
      </div>
    </div>
  );
}
