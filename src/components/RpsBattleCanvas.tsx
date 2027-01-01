import { useEffect, useRef } from 'react';

export type RpsChoice = 'rock' | 'paper' | 'scissors';

interface RpsBattleCanvasProps {
  p1Choice: RpsChoice;
  p2Choice: RpsChoice;
  outcome: 'p1' | 'p2' | 'draw';
  p1Name: string;
  p2Name: string;
  onImpact?: () => void;
  onFinish?: () => void;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  kind: 'metal' | 'handle' | 'paper' | 'spark' | 'dust';
  life: number;
  maxLife: number;
  w?: number;
  h?: number;
  sway?: number;
}

const W = 440;
const H = 260;

function drawRock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Outer shadow
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 12;

  // Rugged boulder body
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.lineTo(-26, -30);
  ctx.lineTo(4, -36);
  ctx.lineTo(30, -20);
  ctx.lineTo(38, 8);
  ctx.lineTo(22, 32);
  ctx.lineTo(-14, 34);
  ctx.lineTo(-34, 18);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-28, -32, 32, 30);
  grad.addColorStop(0, '#94A3B8');
  grad.addColorStop(0.5, '#64748B');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;

  // Highlight facet
  ctx.beginPath();
  ctx.moveTo(-22, -24);
  ctx.lineTo(2, -30);
  ctx.lineTo(14, -10);
  ctx.lineTo(-16, -6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.fill();

  // Cracks / texture
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -14);
  ctx.lineTo(2, 2);
  ctx.lineTo(16, 12);
  ctx.stroke();

  // Border
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.lineTo(-26, -30);
  ctx.lineTo(4, -36);
  ctx.lineTo(30, -20);
  ctx.lineTo(38, 8);
  ctx.lineTo(22, 32);
  ctx.lineTo(-14, 34);
  ctx.lineTo(-34, 18);
  ctx.closePath();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fierce eyes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(-3, 3);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(18, -2);
  ctx.lineTo(7, 3);
  ctx.lineTo(16, 8);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPaper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  rot: number,
  alpha = 1,
  rockBulge = 0
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scaleX, scaleY);

  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;

  const pw = 62;
  const ph = 78;
  ctx.beginPath();
  ctx.moveTo(-pw / 2, -ph / 2);
  ctx.lineTo(pw / 2 - 14, -ph / 2);
  ctx.lineTo(pw / 2, -ph / 2 + 14);
  ctx.lineTo(pw / 2, ph / 2);
  ctx.lineTo(-pw / 2, ph / 2);
  ctx.closePath();
  const grad = ctx.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Folded corner
  ctx.beginPath();
  ctx.moveTo(pw / 2 - 14, -ph / 2);
  ctx.lineTo(pw / 2 - 14, -ph / 2 + 14);
  ctx.lineTo(pw / 2, -ph / 2 + 14);
  ctx.closePath();
  ctx.fillStyle = '#94A3B8';
  ctx.fill();

  // Faint ruled lines
  if (rockBulge < 0.35) {
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 2;
    for (let ly = -16; ly <= 22; ly += 12) {
      ctx.beginPath();
      ctx.moveTo(-pw / 2 + 10, ly);
      ctx.lineTo(pw / 2 - 10, ly);
      ctx.stroke();
    }
  }

  // Subtle silhouette of the swallowed rock bulging inside the paper!
  if (rockBulge > 0) {
    ctx.save();
    ctx.globalAlpha = rockBulge * 0.55;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(-14, -20);
    ctx.lineTo(4, -22);
    ctx.lineTo(20, -10);
    ctx.lineTo(22, 8);
    ctx.lineTo(10, 22);
    ctx.lineTo(-12, 20);
    ctx.closePath();
    ctx.fill();

    // Inner crease lines wrapping over the rock
    ctx.globalAlpha = rockBulge * 0.7;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-pw / 2, -ph / 2 + 6);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-pw / 2, ph / 2 - 6);
    ctx.moveTo(pw / 2, -ph / 2 + 16);
    ctx.lineTo(10, 4);
    ctx.lineTo(pw / 2, ph / 2 - 6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawScissors(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rot: number,
  openAngle: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Upper blade
  ctx.save();
  ctx.rotate(-openAngle);
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(42, -3);
  ctx.lineTo(48, 0);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper handle ring
  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-22, -13, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Lower blade
  ctx.save();
  ctx.rotate(openAngle);
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  ctx.lineTo(42, 3);
  ctx.lineTo(48, 0);
  ctx.lineTo(-8, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower handle ring
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(-22, 13, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Pivot screw
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(-1, -1, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  choice: RpsChoice,
  x: number,
  y: number,
  scale: number,
  rot: number,
  flipX: boolean,
  openAngle = 0.25,
  alpha = 1,
  rockBulge = 0
) {
  ctx.save();
  ctx.translate(x, y);
  if (flipX) ctx.scale(-1, 1);
  if (choice === 'rock') drawRock(ctx, 0, 0, scale, rot, alpha);
  else if (choice === 'paper') drawPaper(ctx, 0, 0, scale, scale, rot, alpha, rockBulge);
  else drawScissors(ctx, 0, 0, scale, rot, openAngle, alpha);
  ctx.restore();
}

export function RpsBattleCanvas({
  p1Choice,
  p2Choice,
  outcome,
  p1Name,
  p2Name,
  onImpact,
  onFinish,
}: RpsBattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const firedImpactRef = useRef(false);
  const firedFinishRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    firedImpactRef.current = false;
    firedFinishRef.current = false;

    const shards: Shard[] = [];
    const shockwaves: Array<{ x: number; y: number; r: number; maxR: number; color: string; life: number }> = [];
    const slashLines: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; life: number }> = [];

    const winnerChoice = outcome === 'p1' ? p1Choice : outcome === 'p2' ? p2Choice : null;
    const p1Won = outcome === 'p1';
    const p2Won = outcome === 'p2';
    const dir = p1Won ? 1 : -1;

    let shakeMag = 0;
    let flashAlpha = 0;
    let lastCutTick = 0;
    let startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const spawnSparks = (x: number, y: number, color: string, count: number, power = 210) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 60 + Math.random() * power;
        shards.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 40,
          rot: a,
          vrot: (Math.random() - 0.5) * 14,
          size: 3 + Math.random() * 5,
          color,
          kind: 'spark',
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
        });
      }
    };

    const spawnScissorsShatter = (x: number, y: number) => {
      // Metallic blade shards flying in all directions
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 110 + Math.random() * 240;
        shards.push({
          x: x + (Math.random() - 0.5) * 20,
          y: y + (Math.random() - 0.5) * 20,
          vx: Math.cos(a) * s + dir * 40,
          vy: Math.sin(a) * s - 120,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 18,
          size: 10 + Math.random() * 14,
          color: i % 3 === 0 ? '#F8FAFC' : i % 2 === 0 ? '#CBD5E1' : '#94A3B8',
          kind: 'metal',
          life: 0,
          maxLife: 1.5 + Math.random() * 0.7,
        });
      }
      // Broken pink handle rings
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 80 + Math.random() * 160;
        shards.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 130,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 15,
          size: 9 + Math.random() * 6,
          color: i % 2 === 0 ? '#FB7185' : '#E11D48',
          kind: 'handle',
          life: 0,
          maxLife: 1.6 + Math.random() * 0.5,
        });
      }
      spawnSparks(x, y, '#FEF08A', 22, 260);
      shockwaves.push({ x, y, r: 10, maxR: 135, color: '#FDE047', life: 0 });
    };

    const spawnPaperShreds = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 45 + Math.random() * 165;
        shards.push({
          x: x + (Math.random() - 0.5) * 34,
          y: y + (Math.random() - 0.5) * 44,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 90,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          size: 8,
          w: 10 + Math.random() * 18,
          h: 6 + Math.random() * 14,
          sway: Math.random() * Math.PI * 2,
          color: i % 3 === 0 ? '#F8FAFC' : '#E2E8F0',
          kind: 'paper',
          life: 0,
          maxLife: 2.0 + Math.random() * 0.8,
        });
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = (now - startTime) / 1000;

      // Timeline phases:
      // 0.0 - 0.42s: wind-up & charge
      // 0.42s: impact!
      // 0.42 - 1.35s: battle action (shatter / rapid snip / swallow rock / bounce)
      // 1.35s+: victory pose & finish callback
      if (t >= 0.42 && !firedImpactRef.current) {
        firedImpactRef.current = true;
        onImpact?.();
        shakeMag = outcome === 'draw' ? 9 : 16;
        flashAlpha = 0.55;

        if (winnerChoice === 'rock') {
          spawnScissorsShatter(W / 2, H / 2 - 4);
        } else if (winnerChoice === 'scissors') {
          spawnPaperShreds(W / 2, H / 2 - 4, 14);
          spawnSparks(W / 2, H / 2 - 4, '#FDA4AF', 14, 180);
          shockwaves.push({ x: W / 2, y: H / 2 - 4, r: 10, maxR: 110, color: '#FB7185', life: 0 });
        } else if (winnerChoice === 'paper') {
          shockwaves.push({ x: W / 2, y: H / 2 - 4, r: 12, maxR: 125, color: '#38BDF8', life: 0 });
          spawnSparks(W / 2, H / 2 - 4, '#BAE6FD', 16, 170);
        } else {
          shockwaves.push({ x: W / 2, y: H / 2 - 4, r: 8, maxR: 115, color: '#FBBF24', life: 0 });
          spawnSparks(W / 2, H / 2 - 4, '#FDE047', 18, 220);
        }
      }

      // Repeated scissor snips slicing the paper into dozens of confetti shreds!
      if (winnerChoice === 'scissors' && t >= 0.46 && t <= 1.25 && t - lastCutTick >= 0.16) {
        lastCutTick = t;
        shakeMag = Math.max(shakeMag, 8);
        const cx = W / 2 + (Math.random() - 0.5) * 44;
        const cy = H / 2 + (Math.random() - 0.5) * 34;
        spawnPaperShreds(cx, cy, 8);
        spawnSparks(cx, cy, '#FFFFFF', 5, 130);
        slashLines.push({
          x1: cx - 38,
          y1: cy + (Math.random() - 0.5) * 30,
          x2: cx + 38,
          y2: cy - (Math.random() - 0.5) * 30,
          color: '#FDA4AF',
          life: 0,
        });
      }

      if (t >= 1.25 && !firedFinishRef.current) {
        firedFinishRef.current = true;
        onFinish?.();
      }

      // Decay shake & flash
      shakeMag = Math.max(0, shakeMag - dt * 36);
      flashAlpha = Math.max(0, flashAlpha - dt * 2.8);

      ctx.save();
      if (shakeMag > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * shakeMag,
          (Math.random() - 0.5) * shakeMag
        );
      }

      // Arena background gradient
      const bg = ctx.createRadialGradient(W / 2, H / 2, 16, W / 2, H / 2, W * 0.65);
      if (winnerChoice === 'rock' && t >= 0.42) {
        bg.addColorStop(0, '#334155');
        bg.addColorStop(1, '#090D16');
      } else if (winnerChoice === 'scissors' && t >= 0.42) {
        bg.addColorStop(0, '#4C0519');
        bg.addColorStop(1, '#090D16');
      } else if (winnerChoice === 'paper' && t >= 0.42) {
        bg.addColorStop(0, '#0C4A6E');
        bg.addColorStop(1, '#090D16');
      } else {
        bg.addColorStop(0, '#1E293B');
        bg.addColorStop(1, '#070A11');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Dynamic anime speed lines during charge
      if (t < 0.48) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const ly = 24 + i * 30;
          const lx = ((now * 1.4 + i * 77) % (W + 120)) - 60;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + 46, ly);
          ctx.stroke();
        }
      }

      // Arena floor line
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, H - 46);
      ctx.lineTo(W - 24, H - 46);
      ctx.stroke();

      // Compute fighter positions
      const centerX = W / 2;
      const centerY = H / 2 - 6;

      if (outcome === 'draw') {
        const charge = Math.min(1, t / 0.42);
        const bounce = t > 0.42 ? Math.sin(Math.min(1, (t - 0.42) / 0.55) * Math.PI) * 55 : 0;
        const offset = t < 0.42 ? 128 - charge * 82 : 46 + bounce;
        drawFighter(ctx, p1Choice, centerX - offset, centerY, 0.96, -0.08 * (1 - charge), false, 0.3);
        drawFighter(ctx, p2Choice, centerX + offset, centerY, 0.96, 0.08 * (1 - charge), true, 0.3);
      } else if (winnerChoice === 'rock') {
        // ROCK smashes & SHATTERS SCISSORS into flying metal pieces!
        const charge = Math.min(1, t / 0.42);
        const ease = charge * charge;
        const rockStart = p1Won ? 78 : W - 78;
        const scisStart = p1Won ? W - 78 : 78;

        const rockX =
          t < 0.42
            ? rockStart + (centerX - rockStart) * ease
            : centerX + Math.sin(Math.min(1, (t - 0.42) / 0.3) * Math.PI) * dir * 18;
        const rockRot = t < 0.42 ? dir * ease * 0.45 : dir * 0.12;
        const rockScale = t < 0.42 ? 0.95 + ease * 0.28 : 1.24 + Math.sin(t * 4) * 0.04;

        // Scissors exists until impact, then explodes into 18+ flying shards
        if (t < 0.42) {
          const sx = scisStart + (centerX - scisStart) * (ease * 0.65);
          drawFighter(ctx, 'scissors', sx, centerY, 0.95, 0, p1Won, 0.36);
        } else if (t < 0.52) {
          // Brief crushed flash silhouette before vanishing into shards
          drawFighter(ctx, 'scissors', centerX + dir * 8, centerY, 0.72, dir * 0.5, p1Won, 0.05, 0.45);
        }

        drawFighter(ctx, 'rock', rockX, centerY, rockScale, rockRot, !p1Won);
      } else if (winnerChoice === 'scissors') {
        // SCISSORS dashes in & RAPIDLY SHREDS PAPER into fluttering confetti!
        const charge = Math.min(1, t / 0.42);
        const ease = charge * charge;
        const scisStart = p1Won ? 76 : W - 76;
        const paperStart = p1Won ? W - 76 : 76;

        // Paper shrinks & gets chopped away between 0.42s -> 1.15s
        if (t < 1.12) {
          const px = t < 0.42 ? paperStart + (centerX - paperStart) * (ease * 0.75) : centerX;
          const damage = t < 0.42 ? 0 : (t - 0.42) / 0.7;
          const pScale = Math.max(0.08, 1.02 * (1 - damage * 0.9));
          const wobble = t > 0.42 ? Math.sin(t * 44) * 0.16 : 0;
          drawFighter(ctx, 'paper', px, centerY, pScale, wobble, false, 0, 1 - damage * 0.75);
        }

        // Articulated scissor blades opening & chopping back and forth
        let scisX = scisStart + (centerX - scisStart) * ease;
        let scisY = centerY;
        let openAngle = 0.42;
        if (t >= 0.42 && t < 1.25) {
          const ct = t - 0.42;
          scisX = centerX + Math.sin(ct * 14) * 26 * dir;
          scisY = centerY + Math.cos(ct * 9) * 14;
          openAngle = 0.06 + Math.abs(Math.sin(ct * 18)) * 0.42;
        } else if (t >= 1.25) {
          scisX = centerX;
          openAngle = 0.28 + Math.sin(t * 3) * 0.05;
        }
        drawFighter(ctx, 'scissors', scisX, scisY, t >= 1.25 ? 1.18 : 1.08, 0, !p1Won, openAngle);
      } else if (winnerChoice === 'paper') {
        // PAPER unfolds huge & ENGULFS/SWALLOWS THE ROCK (with rock bump showing inside!)
        const charge = Math.min(1, t / 0.42);
        const ease = charge * charge;
        const paperStart = p1Won ? 78 : W - 78;
        const rockStart = p1Won ? W - 78 : 78;

        if (t < 0.72) {
          // Rock slides to center then disappears inside the wrapping paper
          const rx = t < 0.42 ? rockStart + (centerX - rockStart) * (ease * 0.85) : centerX;
          const rScale = t < 0.42 ? 0.98 : Math.max(0.25, 0.98 * (1 - (t - 0.42) * 2.2));
          drawFighter(ctx, 'rock', rx, centerY, rScale, 0, false);
        }

        const paperX = t < 0.42 ? paperStart + (centerX - paperStart) * ease : centerX;
        const wrapProgress = t < 0.42 ? 0 : Math.min(1, (t - 0.42) / 0.45);
        const pScaleX =
          t < 0.42 ? 0.92 + ease * 0.12 : 1.04 + Math.sin(wrapProgress * Math.PI * 0.5) * 0.42;
        const pScaleY =
          t < 0.42 ? 0.92 + ease * 0.12 : 1.04 + Math.sin(wrapProgress * Math.PI * 0.5) * 0.34;
        const pulse = t >= 0.87 ? 1 + Math.sin(t * 4.5) * 0.035 : 1;

        ctx.save();
        ctx.translate(paperX, centerY);
        drawPaper(ctx, 0, 0, pScaleX * pulse, pScaleY * pulse, 0, 1, wrapProgress);
        ctx.restore();
      }

      // Draw shockwave rings
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        const p = sw.life / 0.45;
        if (p >= 1) {
          shockwaves.splice(i, 1);
          continue;
        }
        sw.r = 12 + p * sw.maxR;
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = Math.max(1, 6 * (1 - p));
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw glowing scissors slash lines
      for (let i = slashLines.length - 1; i >= 0; i--) {
        const sl = slashLines[i];
        sl.life += dt;
        const p = sl.life / 0.25;
        if (p >= 1) {
          slashLines.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = sl.color;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 4 * (1 - p) + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sl.x1, sl.y1);
        ctx.lineTo(sl.x2, sl.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw shards/confetti/sparks
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          shards.splice(i, 1);
          continue;
        }

        const fade = Math.max(0, 1 - s.life / s.maxLife);
        if (s.kind === 'paper') {
          // Fluttering paper drag physics
          s.vx *= 0.96;
          s.vy += 170 * dt;
          s.x += (s.vx + Math.sin(t * 7 + (s.sway ?? 0)) * 36) * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;

          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = fade;
          ctx.fillStyle = s.color;
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1;
          const ww = s.w ?? 12;
          const hh = s.h ?? 8;
          ctx.fillRect(-ww / 2, -hh / 2, ww, hh);
          ctx.strokeRect(-ww / 2, -hh / 2, ww, hh);
          ctx.restore();
        } else if (s.kind === 'metal') {
          // Jagged flying scissor blade shard
          s.vy += 520 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
          if (s.y > H - 48) {
            s.y = H - 48;
            s.vy *= -0.45;
            s.vx *= 0.72;
          }

          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = fade;
          ctx.fillStyle = s.color;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-s.size * 0.6, -s.size * 0.25);
          ctx.lineTo(s.size * 0.7, 0);
          ctx.lineTo(-s.size * 0.3, s.size * 0.45);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (s.kind === 'handle') {
          // Broken red scissor handle arc
          s.vy += 490 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
          if (s.y > H - 48) {
            s.y = H - 48;
            s.vy *= -0.4;
          }
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = fade;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, s.size * 0.65, 0, Math.PI * 1.15);
          ctx.stroke();
          ctx.restore();
        } else {
          // Spark
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 0.94;
          s.vy += 120 * dt;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * fade, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Impact white flash
      if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }

      // Bottom fighter nameplates
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(p1Name, 18, H - 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#F472B6';
      ctx.fillText(p2Name, W - 18, H - 18);

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [p1Choice, p2Choice, outcome, p1Name, p2Name, onImpact, onFinish]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      className="block w-full rounded-2xl border border-white/12 bg-[#070A11] shadow-inner"
    />
  );
}
