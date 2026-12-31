import { useEffect, useRef } from 'react';

export interface PlaybackArc {
  id: number;
  pads: number[];
  stepDurationMs: number;
  leadInMs: number;
  startedAt: number;
}

export interface LivePointerState {
  active: boolean;
  x: number; // 0..1 inside the disc container
  y: number; // 0..1 inside the disc container
  padId: number;
  burstSeq: number;
}

interface SimonTrailCanvasProps {
  playbackArc: PlaybackArc | null;
  pointerRef: React.MutableRefObject<LivePointerState>;
}

interface TrailPoint {
  x: number; // 0..1
  y: number; // 0..1
  r: number;
  g: number;
  b: number;
  time: number;
}

interface Spark {
  x: number; // px
  y: number; // px
  vx: number;
  vy: number;
  size: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
}

interface Ripple {
  x: number; // px
  y: number; // px
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  maxRadius: number;
}

const PAD_ANGLES: Record<number, number> = {
  0: (-3 * Math.PI) / 4, // Verde (TL)
  1: -Math.PI / 4, // Vermelho (TR)
  2: (3 * Math.PI) / 4, // Amarelo (BL)
  3: Math.PI / 4, // Azul (BR)
};

const PAD_RGB: Record<number, [number, number, number]> = {
  0: [52, 211, 153], // #34D399
  1: [251, 113, 133], // #FB7185
  2: [251, 191, 36], // #FBBF24
  3: [56, 189, 248], // #38BDF8
};

const ORBIT_RADIUS = 0.305; // clear of center hub (~0.13) and nicely inside outer rim (~0.45)
const TRAIL_MAX_AGE_MS = 380;

function padNormPos(padId: number): { x: number; y: number } {
  const angle = PAD_ANGLES[padId] ?? 0;
  return {
    x: 0.5 + Math.cos(angle) * ORBIT_RADIUS,
    y: 0.5 + Math.sin(angle) * ORBIT_RADIUS,
  };
}

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function shortestAngleDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function SimonTrailCanvas({ playbackArc, pointerRef }: SimonTrailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arcRef = useRef<PlaybackArc | null>(playbackArc);

  useEffect(() => {
    arcRef.current = playbackArc;
  }, [playbackArc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trail: TrailPoint[] = [];
    const sparks: Spark[] = [];
    const ripples: Ripple[] = [];

    let lastArcId = -1;
    let lastArcPadIdx = -1;
    let lastPointerBurst = 0;
    let lastFrameTime = performance.now();
    let sparkAccum = 0;
    let rafId = 0;

    const emitSparks = (
      px: number,
      py: number,
      rgb: [number, number, number],
      count: number,
      speedMin: number,
      speedMax: number,
      sizeMax: number
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = lerp(speedMin, speedMax, Math.random());
        sparks.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          size: lerp(1.6, sizeMax, Math.random()),
          r: rgb[0],
          g: rgb[1],
          b: rgb[2],
          life: 0,
          maxLife: lerp(260, 520, Math.random()),
        });
      }
    };

    const emitRipple = (
      px: number,
      py: number,
      rgb: [number, number, number],
      maxRadius: number
    ) => {
      ripples.push({
        x: px,
        y: py,
        r: rgb[0],
        g: rgb[1],
        b: rgb[2],
        life: 0,
        maxLife: 460,
        maxRadius,
      });
    };

    const drawGlowingOrb = (
      px: number,
      py: number,
      r: number,
      g: number,
      b: number,
      alpha: number,
      radius: number
    ) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Wide outer bloom
      const outer = ctx.createRadialGradient(px, py, 0, px, py, radius * 2.9);
      outer.addColorStop(0, `rgba(255, 255, 255, ${0.95 * alpha})`);
      outer.addColorStop(0.24, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${0.85 * alpha})`);
      outer.addColorStop(0.55, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${0.28 * alpha})`);
      outer.addColorStop(1, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0)`);
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(px, py, radius * 2.9, 0, Math.PI * 2);
      ctx.fill();

      // Solid glossy sphere core
      const core = ctx.createRadialGradient(px - radius * 0.2, py - radius * 0.2, 0, px, py, radius);
      core.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      core.addColorStop(0.55, `rgba(255, 255, 255, ${0.92 * alpha})`);
      core.addColorStop(0.85, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${0.85 * alpha})`);
      core.addColorStop(1, `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0)`);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const frame = (now: number) => {
      const dt = Math.min(48, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = rect.width;
      const h = rect.height;
      const sizeScale = Math.max(0.95, Math.min(1.5, w / 320));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      let orbX = 0;
      let orbY = 0;
      let orbR = 255;
      let orbG = 255;
      let orbB = 255;
      let orbAlpha = 0;
      let orbRadius = 11.5 * sizeScale;

      // 1) Playback glowing orb gliding smoothly on circular arcs between pads
      const arc = arcRef.current;
      if (arc && arc.pads.length > 0) {
        if (arc.id !== lastArcId) {
          lastArcId = arc.id;
          lastArcPadIdx = -1;
          trail.length = 0;
        }

        const elapsed = now - arc.startedAt;
        const hopCount = Math.max(0, arc.pads.length - 1);
        const moveTotal = hopCount * arc.stepDurationMs;
        const endAt = arc.leadInMs + moveTotal + 220;

        if (elapsed >= 0 && elapsed <= endAt) {
          let nx = 0.5;
          let ny = 0.5;
          let rgb: [number, number, number] = PAD_RGB[arc.pads[0]] ?? [255, 255, 255];
          let reachedIdx = 0;

          if (elapsed < arc.leadInMs || hopCount === 0) {
            const p0 = padNormPos(arc.pads[0]);
            nx = p0.x;
            ny = p0.y;
            const pulse = Math.sin((Math.min(elapsed, arc.leadInMs) / Math.max(1, arc.leadInMs)) * Math.PI);
            orbRadius = (11 + pulse * 3) * sizeScale;
            orbAlpha = Math.min(1, elapsed / 70);
          } else if (elapsed < arc.leadInMs + moveTotal) {
            const moveElapsed = elapsed - arc.leadInMs;
            const rawHop = moveElapsed / arc.stepDurationMs;
            const hopIdx = Math.min(hopCount - 1, Math.floor(rawHop));
            const localT = easeInOutSine(rawHop - hopIdx);

            const fromPad = arc.pads[hopIdx];
            const toPad = arc.pads[hopIdx + 1];
            const a1 = PAD_ANGLES[fromPad] ?? 0;
            const a2 = PAD_ANGLES[toPad] ?? 0;
            const angle = a1 + shortestAngleDelta(a1, a2) * localT;

            nx = 0.5 + Math.cos(angle) * ORBIT_RADIUS;
            ny = 0.5 + Math.sin(angle) * ORBIT_RADIUS;

            const c1 = PAD_RGB[fromPad] ?? [255, 255, 255];
            const c2 = PAD_RGB[toPad] ?? [255, 255, 255];
            rgb = [
              lerp(c1[0], c2[0], localT),
              lerp(c1[1], c2[1], localT),
              lerp(c1[2], c2[2], localT),
            ];
            reachedIdx = rawHop - hopIdx > 0.85 ? hopIdx + 1 : hopIdx;
            orbAlpha = 1;
            orbRadius = 12 * sizeScale;
          } else {
            const lastPad = arc.pads[arc.pads.length - 1];
            const pEnd = padNormPos(lastPad);
            nx = pEnd.x;
            ny = pEnd.y;
            rgb = PAD_RGB[lastPad] ?? [255, 255, 255];
            reachedIdx = arc.pads.length - 1;
            const fadeT = (elapsed - (arc.leadInMs + moveTotal)) / 220;
            orbAlpha = Math.max(0, 1 - fadeT);
            orbRadius = (12 + fadeT * 5) * sizeScale;
          }

          orbX = nx * w;
          orbY = ny * h;
          orbR = rgb[0];
          orbG = rgb[1];
          orbB = rgb[2];

          // Emit arrival ripple & sparks when hitting each pad
          if (reachedIdx > lastArcPadIdx) {
            lastArcPadIdx = reachedIdx;
            const pHit = padNormPos(arc.pads[reachedIdx]);
            const hitRgb = PAD_RGB[arc.pads[reachedIdx]] ?? [255, 255, 255];
            emitRipple(pHit.x * w, pHit.y * h, hitRgb, 48 * sizeScale);
            emitSparks(pHit.x * w, pHit.y * h, hitRgb, 12, 35 * sizeScale, 115 * sizeScale, 4.2 * sizeScale);
          }

          if (orbAlpha > 0.25) {
            trail.push({ x: nx, y: ny, r: orbR, g: orbG, b: orbB, time: now });
          }

          // Continuous silky stardust behind the gliding orb
          sparkAccum += dt;
          if (orbAlpha > 0.4 && sparkAccum >= 22) {
            sparkAccum = 0;
            emitSparks(
              orbX + (Math.random() - 0.5) * 6,
              orbY + (Math.random() - 0.5) * 6,
              [orbR, orbG, orbB],
              1,
              8,
              32,
              3.4
            );
          }
        }
      }

      // 2) Live player finger-drag orb & trail
      const ptr = pointerRef.current;
      if (ptr.active) {
        const rgb = PAD_RGB[ptr.padId] ?? [255, 255, 255];
        orbX = ptr.x * w;
        orbY = ptr.y * h;
        orbR = rgb[0];
        orbG = rgb[1];
        orbB = rgb[2];
        orbAlpha = 1;
        orbRadius = 13 * sizeScale;

        const lastPt = trail[trail.length - 1];
        const dist = lastPt
          ? Math.hypot((ptr.x - lastPt.x) * w, (ptr.y - lastPt.y) * h)
          : 99;
        if (dist > 1.5 || !lastPt || now - lastPt.time > 20) {
          trail.push({ x: ptr.x, y: ptr.y, r: rgb[0], g: rgb[1], b: rgb[2], time: now });
        }

        if (ptr.burstSeq !== lastPointerBurst) {
          lastPointerBurst = ptr.burstSeq;
          emitRipple(orbX, orbY, rgb, 46 * sizeScale);
          emitSparks(orbX, orbY, rgb, 12, 35 * sizeScale, 115 * sizeScale, 4.2 * sizeScale);
        }

        sparkAccum += dt;
        if (sparkAccum >= 20 && dist > 2) {
          sparkAccum = 0;
          emitSparks(
            orbX + (Math.random() - 0.5) * 8,
            orbY + (Math.random() - 0.5) * 8,
            rgb,
            1,
            10,
            40,
            3.5
          );
        }
      } else if (!arc) {
        lastPointerBurst = ptr.burstSeq;
      }

      // Prune expired trail points
      while (trail.length > 0 && now - trail[0].time > TRAIL_MAX_AGE_MS) {
        trail.shift();
      }

      // Draw tapered glowing comet ribbon trail
      if (trail.length >= 2) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (let i = 1; i < trail.length; i++) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const age = now - curr.time;
          const life = Math.max(0, 1 - age / TRAIL_MAX_AGE_MS);
          const posFactor = i / (trail.length - 1);
          const strength = life * life * (0.35 + 0.65 * posFactor);
          if (strength <= 0.01) continue;

          const x1 = prev.x * w;
          const y1 = prev.y * h;
          const x2 = curr.x * w;
          const y2 = curr.y * h;

          // Colored outer glow ribbon
          ctx.strokeStyle = `rgba(${Math.round(curr.r)}, ${Math.round(curr.g)}, ${Math.round(curr.b)}, ${0.55 * strength})`;
          ctx.lineWidth = Math.max(1.2, 24 * sizeScale * strength);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          // White-hot inner core ribbon
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * strength})`;
          ctx.lineWidth = Math.max(0.8, 8.5 * sizeScale * strength);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw expanding arrival ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.life += dt;
        if (rp.life >= rp.maxLife) {
          ripples.splice(i, 1);
          continue;
        }
        const t = rp.life / rp.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        const radius = 10 + eased * rp.maxRadius;
        const alpha = (1 - t) * 0.72;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(${Math.round(rp.r)}, ${Math.round(rp.g)}, ${Math.round(rp.b)}, ${alpha})`;
        ctx.lineWidth = Math.max(1, 4.5 * (1 - t));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw floating glowing stardust sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const t = sp.life / sp.maxLife;
        sp.x += (sp.vx * dt) / 1000;
        sp.y += (sp.vy * dt) / 1000;
        sp.vx *= 0.96;
        sp.vy *= 0.96;
        const alpha = 1 - t;
        const r = Math.max(0.6, sp.size * (1 - t * 0.55));

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(${Math.round(sp.r)}, ${Math.round(sp.g)}, ${Math.round(sp.b)}, ${0.85 * alpha})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * alpha})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw luminous moving orb head on top
      if (orbAlpha > 0.01) {
        drawGlowingOrb(orbX, orbY, orbR, orbG, orbB, orbAlpha, orbRadius);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [pointerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full rounded-full"
    />
  );
}
