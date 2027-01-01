import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Flag, RotateCcw, Skull, Timer } from 'lucide-react';
import { ParkourCell, ParkourDir } from '../types/game';
import {
  cellIdx,
  dirVector,
  getMovingPlatformPos,
  getMovingPlatforms,
  getWindFields,
  isInside,
  isStaticSolid,
  PK_BULLET_SPEED,
  PK_COLS,
  PK_FAN_ACCEL,
  PK_FAN_UP_VEL,
  PK_GRAVITY,
  PK_HEIGHT,
  PK_ICE_SPEED,
  PK_JUMP_VEL,
  PK_MOVE_SPEED,
  PK_PLAYER_H,
  PK_PLAYER_W,
  PK_ROWS,
  PK_TILE,
  PK_TURRET_INTERVAL,
  PK_WIDTH,
} from '../utils/parkourPhysics';
import { playDeathSound, playPointChime, playTapSound } from '../utils/sound';

interface ParkourPlayerProps {
  cells: Array<ParkourCell | null>;
  spawnCol: number;
  spawnRow: number;
  checkpointCol: number | null;
  checkpointRow: number | null;
  title: string;
  subtitle?: string;
  soundEnabled: boolean;
  onWin: (timeSec: number, deaths: number) => void;
  onGiveUp: () => void;
  giveUpLabel?: string;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export function drawTileCell(
  ctx: CanvasRenderingContext2D,
  cell: ParkourCell,
  col: number,
  row: number,
  timeSec: number
) {
  const x = col * PK_TILE;
  const y = row * PK_TILE;

  if (cell.type === 'solid') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y, PK_TILE, PK_TILE);
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 2, y + 2, PK_TILE - 4, 6);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x + 2, y + PK_TILE - 6, PK_TILE - 4, 4);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, PK_TILE - 1, PK_TILE - 1);
    return;
  }

  if (cell.type === 'ice') {
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(x, y, PK_TILE, PK_TILE);
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(x + 2, y + 2, PK_TILE - 4, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + PK_TILE - 4);
    ctx.lineTo(x + 14, y + 4);
    ctx.lineTo(x + 19, y + 4);
    ctx.lineTo(x + 11, y + PK_TILE - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, PK_TILE - 1, PK_TILE - 1);
    return;
  }

  if (cell.type === 'spike') {
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(x + 1, y + PK_TILE - 4, PK_TILE - 2, 4);
    for (let i = 0; i < 3; i++) {
      const bx = x + 2 + i * 9.5;
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(bx, y + PK_TILE - 3);
      ctx.lineTo(bx + 4.8, y + 10);
      ctx.lineTo(bx + 9.6, y + PK_TILE - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FDA4AF';
      ctx.beginPath();
      ctx.moveTo(bx + 2, y + PK_TILE - 4);
      ctx.lineTo(bx + 4.8, y + 11);
      ctx.lineTo(bx + 5.2, y + PK_TILE - 4);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  if (cell.type === 'turret') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x + 1, y + 1, PK_TILE - 2, PK_TILE - 2);
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1.5, y + 1.5, PK_TILE - 3, PK_TILE - 3);

    const cx = x + PK_TILE / 2;
    const cy = y + PK_TILE / 2;
    const { dx, dy } = dirVector(cell.dir);
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    // Barrel
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(4, -3.5, 11, 7);
    ctx.restore();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (cell.type === 'fan') {
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(x + 1, y + 1, PK_TILE - 2, PK_TILE - 2);
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 1.5, y + 1.5, PK_TILE - 3, PK_TILE - 3);

    const cx = x + PK_TILE / 2;
    const cy = y + PK_TILE / 2;
    const spin = timeSec * 12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.strokeStyle = '#99F6E4';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Direction chevron hint
    const { dx, dy } = dirVector(cell.dir);
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(cx + dx * 11, cy + dy * 11, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (cell.type === 'checkpoint') {
    drawFlag(ctx, col, row, timeSec);
  }
}

export function drawFlag(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  timeSec: number
) {
  const x = col * PK_TILE;
  const y = row * PK_TILE;
  const wave = Math.sin(timeSec * 6) * 2.5;
  // Pole
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(x + 8, y + 4, 3, PK_TILE - 4);
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(x + 9.5, y + 4, 3, 0, Math.PI * 2);
  ctx.fill();
  // Banner
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(x + 11, y + 5);
  ctx.quadraticCurveTo(x + 20, y + 5 + wave, x + 28, y + 11 - wave * 0.5);
  ctx.lineTo(x + 11, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#A7F3D0';
  ctx.beginPath();
  ctx.arc(x + 17, y + 11.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWindStream(
  ctx: CanvasRenderingContext2D,
  wf: { x: number; y: number; w: number; h: number; dir: ParkourDir },
  timeSec: number
) {
  ctx.save();
  ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
  ctx.fillRect(wf.x, wf.y, wf.w, wf.h);

  const { dx, dy } = dirVector(wf.dir);
  ctx.strokeStyle = 'rgba(153, 246, 228, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  for (let i = 0; i < 4; i++) {
    const phase = (timeSec * 2.4 + i * 0.25) % 1;
    if (dx !== 0) {
      const lx = dx > 0 ? wf.x + phase * wf.w : wf.x + wf.w - phase * wf.w;
      const ly = wf.y + 6 + (i % 3) * 10;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx - dx * 12, ly);
      ctx.stroke();
    } else {
      const ly = dy > 0 ? wf.y + phase * wf.h : wf.y + wf.h - phase * wf.h;
      const lx = wf.x + 6 + (i % 3) * 10;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly - dy * 12);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function ParkourPlayer({
  cells,
  spawnCol,
  spawnRow,
  checkpointCol,
  checkpointRow,
  title,
  subtitle,
  soundEnabled,
  onWin,
  onGiveUp,
  giveUpLabel = 'Desistir',
}: ParkourPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef({ left: false, right: false, jumpPressedAt: -999 });
  const [deaths, setDeaths] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [won, setWon] = useState(false);

  const dpadRef = useRef<HTMLDivElement | null>(null);
  const [uiLeft, setUiLeft] = useState(false);
  const [uiRight, setUiRight] = useState(false);
  const [uiJump, setUiJump] = useState(false);

  const triggerJump = () => {
    inputRef.current.jumpPressedAt = performance.now();
    setUiJump(true);
    window.setTimeout(() => setUiJump(false), 120);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        setUiLeft(true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        setUiRight(true);
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ') {
        e.preventDefault();
        triggerJump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
        setUiLeft(false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
        setUiRight(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const moving = getMovingPlatforms(cells);
    const windFields = getWindFields(cells);
    const turrets: Array<{ col: number; row: number; dir: ParkourDir }> = [];
    for (let r = 0; r < PK_ROWS; r++) {
      for (let c = 0; c < PK_COLS; c++) {
        const cell = cells[cellIdx(c, r)];
        if (cell?.type === 'turret') turrets.push({ col: c, row: r, dir: cell.dir });
      }
    }

    let px = (spawnCol + 0.5) * PK_TILE;
    let py = (spawnRow + 1) * PK_TILE - PK_PLAYER_H / 2 - 1;
    let vx = 0;
    let vy = 0;
    let grounded = false;
    let onIce = false;
    let facing: 1 | -1 = 1;
    let lastGroundAt = -999;
    let flashRed = 0;
    let localDeaths = 0;
    let finished = false;
    let turretTimer = 0.6;
    let simTime = 0;
    let lastNow = performance.now();
    let lastHudUpdate = 0;
    const bullets: Bullet[] = [];
    const particles: BurstParticle[] = [];

    const spawnBurst = (bx: number, by: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          color,
        });
      }
    };

    const respawn = () => {
      spawnBurst(px, py, '#FB7185', 14);
      localDeaths += 1;
      setDeaths(localDeaths);
      flashRed = 0.25;
      px = (spawnCol + 0.5) * PK_TILE;
      py = (spawnRow + 1) * PK_TILE - PK_PLAYER_H / 2 - 1;
      vx = 0;
      vy = 0;
      grounded = false;
      bullets.length = 0;
      playDeathSound(soundEnabled);
    };

    const isStaticHit = (cx: number, cy: number): 'ok' | 'solid' | 'spike' => {
      const hw = PK_PLAYER_W / 2;
      const hh = PK_PLAYER_H / 2;
      const left = cx - hw;
      const right = cx + hw;
      const top = cy - hh;
      const bottom = cy + hh;

      if (left < 0 || right > PK_WIDTH) return 'solid';
      const cMin = Math.max(0, Math.floor(left / PK_TILE));
      const cMax = Math.min(PK_COLS - 1, Math.floor(right / PK_TILE));
      const rMin = Math.max(0, Math.floor(top / PK_TILE));
      const rMax = Math.min(PK_ROWS - 1, Math.floor(bottom / PK_TILE));

      let solid = false;
      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          const cell = cells[cellIdx(c, r)];
          if (!cell) continue;
          if (cell.type === 'spike') {
            const sTop = r * PK_TILE + PK_TILE * 0.42;
            const sLeft = c * PK_TILE + 4;
            const sRight = (c + 1) * PK_TILE - 4;
            if (bottom > sTop && right > sLeft && left < sRight && top < (r + 1) * PK_TILE) {
              return 'spike';
            }
          } else if (isStaticSolid(cell)) {
            solid = true;
          }
        }
      }
      return solid ? 'solid' : 'ok';
    };

    let rafId = 0;
    const step = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (!finished) {
        simTime += dt;
        if (now - lastHudUpdate > 120) {
          lastHudUpdate = now;
          setElapsedSec(simTime);
        }
      }
      if (flashRed > 0) flashRed = Math.max(0, flashRed - dt);

      const movePositions = moving.map((m) => getMovingPlatformPos(m, simTime));

      if (!finished) {
        // Horizontal movement with ice momentum
        const dirInput = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        if (dirInput !== 0) facing = dirInput > 0 ? 1 : -1;

        const targetMax = onIce ? PK_ICE_SPEED : PK_MOVE_SPEED;
        if (onIce) {
          const accel = dirInput !== 0 ? 480 : 120;
          const desired = dirInput * targetMax;
          if (vx < desired) vx = Math.min(desired, vx + accel * dt);
          else if (vx > desired) vx = Math.max(desired, vx - accel * dt);
        } else {
          vx = dirInput * targetMax;
        }

        // Apply fan wind forces
        let windX = 0;
        let windY = 0;
        for (const wf of windFields) {
          if (px >= wf.x && px <= wf.x + wf.w && py >= wf.y && py <= wf.y + wf.h) {
            const v = dirVector(wf.dir);
            windX += v.dx * PK_FAN_ACCEL;
            windY += v.dy * PK_FAN_ACCEL;
          }
        }

        // Jump with coyote time & jump buffer
        const canCoyote = grounded || now - lastGroundAt < 95 || windY < -20;
        const bufferedJump = now - inputRef.current.jumpPressedAt < 115;
        if (bufferedJump && canCoyote) {
          vy = PK_JUMP_VEL;
          grounded = false;
          lastGroundAt = -999;
          inputRef.current.jumpPressedAt = -999;
          playTapSound(660, soundEnabled);
          spawnBurst(px, py + PK_PLAYER_H / 2, '#E2E8F0', 5);
        }

        // Gravity / upward fan lift
        if (windY < -20) {
          vy = Math.min(vy, PK_FAN_UP_VEL * 0.45) - 420 * dt;
        } else {
          vy += (PK_GRAVITY + windY * 1.4) * dt;
        }
        vy = Math.min(vy, 540);

        // Move X
        const nextX = px + (vx + windX) * dt;
        const hx = isStaticHit(nextX, py);
        if (hx === 'spike') {
          respawn();
        } else if (hx === 'ok') {
          px = nextX;
        } else {
          vx = 0;
        }

        // Move Y
        grounded = false;
        onIce = false;
        const prevBottom = py + PK_PLAYER_H / 2;
        const nextY = py + vy * dt;
        const hy = isStaticHit(px, nextY);
        if (hy === 'spike') {
          respawn();
        } else if (hy === 'solid') {
          if (vy > 0) {
            const footRow = Math.floor((nextY + PK_PLAYER_H / 2) / PK_TILE);
            py = footRow * PK_TILE - PK_PLAYER_H / 2 - 0.05;
            grounded = true;
            lastGroundAt = now;
            const cBelow = Math.max(0, Math.min(PK_COLS - 1, Math.floor(px / PK_TILE)));
            if (isInside(cBelow, footRow) && cells[cellIdx(cBelow, footRow)]?.type === 'ice') {
              onIce = true;
            }
          } else {
            const headRow = Math.floor((nextY - PK_PLAYER_H / 2) / PK_TILE);
            py = (headRow + 1) * PK_TILE + PK_PLAYER_H / 2 + 0.05;
          }
          vy = 0;
        } else {
          py = nextY;
        }

        // Moving platforms (support + carry player cleanly, even passing across visual tiles!)
        for (let i = 0; i < moving.length; i++) {
          const mp = movePositions[i];
          const platTop = mp.y;
          const platLeft = mp.x;
          const platRight = mp.x + PK_TILE;
          const overlapX = px + PK_PLAYER_W / 2 > platLeft + 2 && px - PK_PLAYER_W / 2 < platRight - 2;
          const newBottom = py + PK_PLAYER_H / 2;
          if (overlapX && vy >= -10 && prevBottom <= platTop + 8 && newBottom >= platTop - 2) {
            py = platTop - PK_PLAYER_H / 2;
            vy = 0;
            grounded = true;
            lastGroundAt = now;
            // Carry horizontally with moving platform
            const carryX = px + mp.vx * dt;
            if (isStaticHit(carryX, py) === 'ok') px = carryX;
          }
        }

        // Fall out of bottom
        if (py > PK_HEIGHT + 28) {
          respawn();
        }

        // Turret shooting & bullet updates
        turretTimer -= dt;
        if (turretTimer <= 0) {
          turretTimer = PK_TURRET_INTERVAL;
          for (const t of turrets) {
            const { dx, dy } = dirVector(t.dir);
            bullets.push({
              x: (t.col + 0.5) * PK_TILE + dx * 14,
              y: (t.row + 0.5) * PK_TILE + dy * 14,
              vx: dx * PK_BULLET_SPEED,
              vy: dy * PK_BULLET_SPEED,
            });
          }
        }

        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < -8 || b.x > PK_WIDTH + 8 || b.y < -8 || b.y > PK_HEIGHT + 8) {
            bullets.splice(i, 1);
            continue;
          }
          const bc = Math.floor(b.x / PK_TILE);
          const br = Math.floor(b.y / PK_TILE);
          if (isInside(bc, br) && isStaticSolid(cells[cellIdx(bc, br)])) {
            spawnBurst(b.x, b.y, '#FDBA74', 5);
            bullets.splice(i, 1);
            continue;
          }
          // Hit player?
          if (Math.abs(b.x - px) < PK_PLAYER_W / 2 + 3 && Math.abs(b.y - py) < PK_PLAYER_H / 2 + 3) {
            bullets.splice(i, 1);
            respawn();
          }
        }

        // Checkpoint goal check
        if (checkpointCol !== null && checkpointRow !== null) {
          const gx = (checkpointCol + 0.5) * PK_TILE;
          const gy = (checkpointRow + 0.5) * PK_TILE;
          if (Math.abs(px - gx) < PK_TILE * 0.72 && Math.abs(py - gy) < PK_TILE * 0.78) {
            finished = true;
            setWon(true);
            setElapsedSec(simTime);
            spawnBurst(gx, gy, '#34D399', 26);
            spawnBurst(gx, gy, '#FBBF24', 18);
            playPointChime(soundEnabled);
            window.setTimeout(() => onWin(Number(simTime.toFixed(2)), localDeaths), 650);
          }
        }
      }

      // Render world
      ctx.fillStyle = '#090D16';
      ctx.fillRect(0, 0, PK_WIDTH, PK_HEIGHT);

      // Subtle grid backdrop
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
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

      // Wind streams behind blocks
      for (const wf of windFields) {
        drawWindStream(ctx, wf, simTime);
      }

      // Spawn marker
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(spawnCol * PK_TILE + 4, spawnRow * PK_TILE + 4, PK_TILE - 8, PK_TILE - 4);

      // Moving platform rail tracks
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.35)';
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
            drawTileCell(ctx, cell, c, r, simTime);
          }
        }
      }

      // Moving platforms
      for (let i = 0; i < moving.length; i++) {
        const mp = movePositions[i];
        const m = moving[i];
        ctx.fillStyle = m.type === 'moveH' ? '#9333EA' : '#D946EF';
        ctx.fillRect(mp.x + 1, mp.y + 4, PK_TILE - 2, PK_TILE - 12);
        ctx.fillStyle = '#E9D5FF';
        ctx.fillRect(mp.x + 3, mp.y + 5, PK_TILE - 6, 4);
      }

      // Bullets
      for (const b of bullets) {
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player hero
      const hw = PK_PLAYER_W / 2;
      const hh = PK_PLAYER_H / 2;
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(px - hw, py - hh, PK_PLAYER_W, PK_PLAYER_H);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(px - hw + 2, py - hh + 2, PK_PLAYER_W - 4, 5);
      // Eyes showing direction
      ctx.fillStyle = '#070A11';
      const ex = facing > 0 ? px + 2 : px - 6;
      ctx.fillRect(ex, py - hh + 7, 3, 4);
      ctx.fillRect(ex + 3.5, py - hh + 7, 2.5, 4);

      // Burst particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        ctx.globalAlpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      if (flashRed > 0) {
        ctx.fillStyle = `rgba(225, 29, 72, ${flashRed * 1.4})`;
        ctx.fillRect(0, 0, PK_WIDTH, PK_HEIGHT);
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [cells, spawnCol, spawnRow, checkpointCol, checkpointRow, soundEnabled, onWin]);

  const handleDpadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const left = relX < rect.width * 0.48;
    const right = relX > rect.width * 0.52;
    inputRef.current.left = left;
    inputRef.current.right = right;
    setUiLeft(left);
    setUiRight(right);
  };

  const stopDpad = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
    setUiLeft(false);
    setUiRight(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col pb-2">
      {/* Tall Handheld Game Boy Console Shell */}
      <div className="rounded-[30px] border border-white/15 bg-gradient-to-b from-[#252E42] via-[#171E2E] to-[#0D121D] p-3 sm:p-4 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.92)]">
        {/* Console Screen Header */}
        <div className="mb-2 flex items-center justify-between px-1 text-xs">
          <div className="min-w-0">
            <p className="truncate font-extrabold text-[#F4F6FA]">{title}</p>
            {subtitle && <p className="truncate text-[11px] text-[#94A3B8]">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3 font-mono font-bold tabular-nums shrink-0">
            <span className="flex items-center gap-1 text-[#FB7185]">
              <Skull className="h-3.5 w-3.5" />
              {deaths}
            </span>
            <span className="flex items-center gap-1 text-[#34D399]">
              <Timer className="h-3.5 w-3.5" />
              {elapsedSec.toFixed(1)}s
            </span>
          </div>
        </div>

        {/* Recessed Tall Tower Game Screen */}
        <div className="relative mx-auto w-full max-w-[calc(62dvh*7/9)] overflow-hidden rounded-2xl border-4 border-[#070A11] bg-[#070A11] shadow-inner">
          <canvas
            ref={canvasRef}
            width={PK_WIDTH}
            height={PK_HEIGHT}
            className="block aspect-[7/9] w-full"
          />
          {won && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center backdrop-blur-[2px]">
              <Flag className="h-10 w-10 text-[#34D399]" />
              <p className="mt-2 text-2xl font-extrabold text-white">Concluído!</p>
              <p className="font-mono text-sm font-bold text-[#FBBF24] tabular-nums">
                {elapsedSec.toFixed(2)}s · {deaths} {deaths === 1 ? 'queda' : 'quedas'}
              </p>
            </div>
          )}
        </div>

        {/* Big Tactile Game Boy Controls */}
        <div className="mt-3.5 flex items-center justify-between gap-4 px-1 sm:px-2">
          {/* Wide Left / Right Pad */}
          <div
            ref={dpadRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleDpadPointer(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                handleDpadPointer(e);
              }
            }}
            onPointerUp={stopDpad}
            onPointerCancel={stopDpad}
            onLostPointerCapture={stopDpad}
            className="grid h-[86px] flex-1 max-w-[216px] grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-[#0A0F1A] p-1.5 touch-none select-none shadow-inner"
          >
            <div
              className={`flex items-center justify-center rounded-xl transition-colors ${
                uiLeft ? 'bg-[#38BDF8] text-[#070A11]' : 'bg-[#172032] text-[#CBD5E1]'
              }`}
            >
              <ChevronLeft className="h-9 w-9 stroke-[2.8]" />
            </div>
            <div
              className={`flex items-center justify-center rounded-xl transition-colors ${
                uiRight ? 'bg-[#38BDF8] text-[#070A11]' : 'bg-[#172032] text-[#CBD5E1]'
              }`}
            >
              <ChevronRight className="h-9 w-9 stroke-[2.8]" />
            </div>
          </div>

          {/* Big "A" Jump Button */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerJump();
            }}
            className={`flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-full border-4 text-4xl font-black tracking-tight touch-none select-none transition-transform cursor-pointer ${
              uiJump
                ? 'scale-92 border-[#FDA4AF] bg-[#E11D48] text-white shadow-[0_0_24px_rgba(225,29,72,0.85)]'
                : 'border-[#9F1239] bg-gradient-to-b from-[#FB7185] to-[#E11D48] text-white shadow-[0_8px_22px_rgba(225,29,72,0.5),inset_0_3px_6px_rgba(255,255,255,0.35)]'
            }`}
            aria-label="Pular (A)"
          >
            A
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between px-1">
          <span className="text-[11px] font-medium text-[#64748B]">
            Arraste nos lados · A para pular
          </span>
          <button
            type="button"
            onClick={onGiveUp}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#94A3B8] hover:text-[#FB7185] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{giveUpLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
