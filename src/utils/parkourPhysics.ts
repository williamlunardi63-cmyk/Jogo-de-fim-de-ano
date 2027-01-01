import { ParkourCell, ParkourDir, ParkourMapData } from '../types/game';

export const PK_COLS = 14;
export const PK_ROWS = 18;
export const PK_TILE = 32; // logical canvas px -> 448 x 576 (tall 7:9 tower)
export const PK_WIDTH = PK_COLS * PK_TILE;
export const PK_HEIGHT = PK_ROWS * PK_TILE;

// Exact shared physics constants (used by BOTH the play engine AND the solvability solver)
export const PK_PLAYER_W = 18;
export const PK_PLAYER_H = 24;
export const PK_GRAVITY = 1240; // px/s^2
export const PK_JUMP_VEL = -465; // px/s -> max jump ~87px (2.7 tiles)
export const PK_MOVE_SPEED = 178; // px/s -> flat jump ~4.05 tiles
export const PK_ICE_SPEED = 242; // px/s on ice
export const PK_FAN_RANGE = 4; // tiles of wind stream
export const PK_FAN_ACCEL = 115; // px/s wind adjustment
export const PK_FAN_UP_VEL = -380; // gentle upward lift from upward fan
export const PK_MOVE_OFFSET = 1; // sweeps [anchor - 1, anchor + 1] (3-tile span!)
export const PK_MOVE_PERIOD = 2.6; // seconds per full back-and-forth cycle
export const PK_TURRET_INTERVAL = 1.85; // seconds between shots
export const PK_BULLET_SPEED = 185; // px/s

export interface MovingPlatformSpan {
  index: number;
  type: 'moveH' | 'moveV';
  anchorCol: number;
  anchorRow: number;
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  phase: number;
}

export interface WindField {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: ParkourDir;
  col: number;
  row: number;
}

export interface SolvabilityResult {
  solvable: boolean;
  reason: string;
  path: Array<{ col: number; row: number }>;
  reachableCount: number;
}

export function cellIdx(col: number, row: number): number {
  return row * PK_COLS + col;
}

export function isInside(col: number, row: number): boolean {
  return col >= 0 && col < PK_COLS && row >= 0 && row < PK_ROWS;
}

export function isStaticSolid(cell: ParkourCell | null): boolean {
  if (!cell) return false;
  return (
    cell.type === 'solid' ||
    cell.type === 'ice' ||
    cell.type === 'turret' ||
    cell.type === 'fan'
  );
}

export function dirVector(dir: ParkourDir): { dx: number; dy: number } {
  if (dir === 0) return { dx: 1, dy: 0 };
  if (dir === 1) return { dx: 0, dy: 1 };
  if (dir === 2) return { dx: -1, dy: 0 };
  return { dx: 0, dy: -1 };
}

export function dirArrow(dir: ParkourDir): string {
  if (dir === 0) return '→';
  if (dir === 1) return '↓';
  if (dir === 2) return '←';
  return '↑';
}

export function getMovingPlatforms(cells: Array<ParkourCell | null>): MovingPlatformSpan[] {
  const list: MovingPlatformSpan[] = [];
  for (let r = 0; r < PK_ROWS; r++) {
    for (let c = 0; c < PK_COLS; c++) {
      const idx = cellIdx(c, r);
      const cell = cells[idx];
      if (!cell || (cell.type !== 'moveH' && cell.type !== 'moveV')) continue;

      if (cell.type === 'moveH') {
        const minCol = Math.max(0, c - PK_MOVE_OFFSET);
        const maxCol = Math.min(PK_COLS - 1, c + PK_MOVE_OFFSET);
        list.push({
          index: idx,
          type: 'moveH',
          anchorCol: c,
          anchorRow: r,
          minCol,
          maxCol,
          minRow: r,
          maxRow: r,
          phase: ((c * 0.7 + r * 1.1) % (Math.PI * 2)),
        });
      } else {
        const minRow = Math.max(1, r - PK_MOVE_OFFSET);
        const maxRow = Math.min(PK_ROWS - 1, r + PK_MOVE_OFFSET);
        list.push({
          index: idx,
          type: 'moveV',
          anchorCol: c,
          anchorRow: r,
          minCol: c,
          maxCol: c,
          minRow,
          maxRow,
          phase: ((c * 0.9 + r * 0.6) % (Math.PI * 2)),
        });
      }
    }
  }
  return list;
}

export function getMovingPlatformPos(
  plat: MovingPlatformSpan,
  timeSec: number
): { x: number; y: number; vx: number; vy: number } {
  const omega = (Math.PI * 2) / PK_MOVE_PERIOD;
  const s = Math.sin(timeSec * omega + plat.phase);
  const ds = Math.cos(timeSec * omega + plat.phase) * omega;

  if (plat.type === 'moveH') {
    const mid = ((plat.minCol + plat.maxCol) / 2) * PK_TILE;
    const amp = ((plat.maxCol - plat.minCol) / 2) * PK_TILE;
    return {
      x: mid + s * amp,
      y: plat.anchorRow * PK_TILE,
      vx: ds * amp,
      vy: 0,
    };
  }
  const mid = ((plat.minRow + plat.maxRow) / 2) * PK_TILE;
  const amp = ((plat.maxRow - plat.minRow) / 2) * PK_TILE;
  return {
    x: plat.anchorCol * PK_TILE,
    y: mid + s * amp,
    vx: 0,
    vy: ds * amp,
  };
}

export function getWindFields(cells: Array<ParkourCell | null>): WindField[] {
  const fields: WindField[] = [];
  for (let r = 0; r < PK_ROWS; r++) {
    for (let c = 0; c < PK_COLS; c++) {
      const cell = cells[cellIdx(c, r)];
      if (!cell || cell.type !== 'fan') continue;
      const { dx, dy } = dirVector(cell.dir);
      let reach = 0;
      for (let step = 1; step <= PK_FAN_RANGE; step++) {
        const nc = c + dx * step;
        const nr = r + dy * step;
        if (!isInside(nc, nr)) break;
        if (isStaticSolid(cells[cellIdx(nc, nr)])) break;
        reach = step;
      }
      if (reach === 0) continue;

      if (dx === 1) {
        fields.push({ x: (c + 1) * PK_TILE, y: r * PK_TILE, w: reach * PK_TILE, h: PK_TILE, dir: cell.dir, col: c, row: r });
      } else if (dx === -1) {
        fields.push({ x: (c - reach) * PK_TILE, y: r * PK_TILE, w: reach * PK_TILE, h: PK_TILE, dir: cell.dir, col: c, row: r });
      } else if (dy === 1) {
        fields.push({ x: c * PK_TILE, y: (r + 1) * PK_TILE, w: PK_TILE, h: reach * PK_TILE, dir: cell.dir, col: c, row: r });
      } else {
        fields.push({ x: c * PK_TILE, y: (r - reach) * PK_TILE, w: PK_TILE, h: reach * PK_TILE, dir: cell.dir, col: c, row: r });
      }
    }
  }
  return fields;
}

export function createDefaultParkourCells(): {
  cells: Array<ParkourCell | null>;
  spawnCol: number;
  spawnRow: number;
} {
  const cells: Array<ParkourCell | null> = Array(PK_COLS * PK_ROWS).fill(null);
  const spawnCol = 1;
  const spawnRow = PK_ROWS - 3; // near bottom of the tall tower (row 15)
  // Starter safe platform under spawn so the creator immediately sees where the climb begins
  cells[cellIdx(0, PK_ROWS - 2)] = { type: 'solid', dir: 0 };
  cells[cellIdx(1, PK_ROWS - 2)] = { type: 'solid', dir: 0 };
  cells[cellIdx(2, PK_ROWS - 2)] = { type: 'solid', dir: 0 };
  return { cells, spawnCol, spawnRow };
}

/**
 * Accurate physics-based solvability detector.
 * Simulates real player movement, gravity, jumps, ice speed boosts, fan wind streams,
 * moving platform sweeps (horizontal & vertical), solid wall blocking, and spike hazards
 * to prove whether a real player can reach the Checkpoint from Spawn.
 */
export function analyzeParkourMap(
  cells: Array<ParkourCell | null>,
  spawnCol: number,
  spawnRow: number,
  checkpointCol: number | null,
  checkpointRow: number | null
): SolvabilityResult {
  if (checkpointCol === null || checkpointRow === null || !isInside(checkpointCol, checkpointRow)) {
    return {
      solvable: false,
      reason: 'Falta colocar o Checkpoint (bandeira).',
      path: [],
      reachableCount: 0,
    };
  }

  const spawnCell = isInside(spawnCol, spawnRow) ? cells[cellIdx(spawnCol, spawnRow)] : null;
  if (spawnCell && (isStaticSolid(spawnCell) || spawnCell.type === 'spike')) {
    return {
      solvable: false,
      reason: 'O ponto inicial está bloqueado ou sobre espinhos.',
      path: [],
      reachableCount: 0,
    };
  }

  const cpCell = cells[cellIdx(checkpointCol, checkpointRow)];
  if (cpCell && cpCell.type === 'spike') {
    return {
      solvable: false,
      reason: 'O Checkpoint está bloqueado por espinhos.',
      path: [],
      reachableCount: 0,
    };
  }

  const moving = getMovingPlatforms(cells);
  const windFields = getWindFields(cells);

  // Mark tiles occupied by moving platform sweep spans (player can ride on top of them!)
  const movingSupportAt = (c: number, r: number): boolean => {
    for (const m of moving) {
      if (c >= m.minCol && c <= m.maxCol && r >= m.minRow && r <= m.maxRow) {
        return true;
      }
    }
    return false;
  };

  // Mark whether a standing cell (c, r) has solid/ice/turret/fan/moving-platform support at (c, r+1)
  const hasSupport = (c: number, r: number): 'static' | 'ice' | 'moving' | null => {
    if (!isInside(c, r)) return null;
    const here = cells[cellIdx(c, r)];
    if (here && (isStaticSolid(here) || here.type === 'spike')) return null;

    if (r + 1 >= PK_ROWS) return null;
    const below = cells[cellIdx(c, r + 1)];
    if (below && below.type === 'ice') return 'ice';
    if (below && isStaticSolid(below)) return 'static';
    if (movingSupportAt(c, r + 1)) return 'moving';
    return null;
  };

  // Check if a point/player center overlaps any wind field
  const getWindAtPx = (px: number, py: number): { wx: number; wy: number } => {
    let wx = 0;
    let wy = 0;
    for (const wf of windFields) {
      if (px >= wf.x && px <= wf.x + wf.w && py >= wf.y && py <= wf.y + wf.h) {
        const v = dirVector(wf.dir);
        wx += v.dx * PK_FAN_ACCEL;
        wy += v.dy * PK_FAN_ACCEL;
      }
    }
    return { wx, wy };
  };

  // Check collision against static solid / spike blocks for a player box centered at (cx, cy)
  const checkBox = (cx: number, cy: number): 'ok' | 'solid' | 'spike' => {
    const hw = PK_PLAYER_W / 2 - 1;
    const hh = PK_PLAYER_H / 2 - 1;
    const left = cx - hw;
    const right = cx + hw;
    const top = cy - hh;
    const bottom = cy + hh;

    if (left < 0 || right > PK_WIDTH || bottom > PK_HEIGHT + 6) return 'solid';
    if (top < -PK_TILE) return 'solid';

    const cMin = Math.max(0, Math.floor(left / PK_TILE));
    const cMax = Math.min(PK_COLS - 1, Math.floor(right / PK_TILE));
    const rMin = Math.max(0, Math.floor(top / PK_TILE));
    const rMax = Math.min(PK_ROWS - 1, Math.floor(bottom / PK_TILE));

    let hitSolid = false;
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const cell = cells[cellIdx(c, r)];
        if (!cell) continue;
        if (cell.type === 'spike') {
          // Spike hitbox sits in lower half of the tile, matching rendered triangles
          const sTop = r * PK_TILE + PK_TILE * 0.42;
          const sLeft = c * PK_TILE + 4;
          const sRight = (c + 1) * PK_TILE - 4;
          if (bottom > sTop && right > sLeft && left < sRight && top < (r + 1) * PK_TILE) {
            return 'spike';
          }
        } else if (isStaticSolid(cell)) {
          hitSolid = true;
        }
      }
    }
    return hitSolid ? 'solid' : 'ok';
  };

  // Find starting standing node (drop straight down from spawn until supported)
  let startRow = spawnRow;
  while (startRow < PK_ROWS - 1 && !hasSupport(spawnCol, startRow)) {
    const cNext = cells[cellIdx(spawnCol, startRow + 1)];
    if (cNext && cNext.type === 'spike') break;
    startRow += 1;
  }

  const key = (c: number, r: number) => `${c},${r}`;
  const visited = new Set<string>();
  const parent = new Map<string, string | null>();
  const queue: Array<{ col: number; row: number }> = [];

  const enqueue = (c: number, r: number, fromKey: string | null) => {
    if (!isInside(c, r)) return;
    const k = key(c, r);
    if (visited.has(k)) return;
    const cCell = cells[cellIdx(c, r)];
    if (cCell && (isStaticSolid(cCell) || cCell.type === 'spike')) return;
    visited.add(k);
    parent.set(k, fromKey);
    queue.push({ col: c, row: r });
  };

  const checkpointReached = (c: number, r: number) =>
    Math.abs(c - checkpointCol) === 0 && Math.abs(r - checkpointRow) === 0;

  // Immediate check if spawn drops straight onto checkpoint
  const isAtGoalPx = (cx: number, cy: number): boolean => {
    const gx = (checkpointCol + 0.5) * PK_TILE;
    const gy = (checkpointRow + 0.5) * PK_TILE;
    return Math.abs(cx - gx) < PK_TILE * 0.72 && Math.abs(cy - gy) < PK_TILE * 0.78;
  };

  enqueue(spawnCol, spawnRow, null);
  if (hasSupport(spawnCol, startRow)) {
    enqueue(spawnCol, startRow, startRow === spawnRow ? null : key(spawnCol, spawnRow));
  }

  const buildPath = (endKey: string): Array<{ col: number; row: number }> => {
    const path: Array<{ col: number; row: number }> = [];
    let cur: string | null | undefined = endKey;
    while (cur) {
      const [cs, rs] = cur.split(',').map(Number);
      path.push({ col: cs, row: rs });
      cur = parent.get(cur);
    }
    return path.reverse();
  };

  // Sample realistic trajectories (walk/run, jump arcs, fall-offs, upward fans, moving rides)
  const dt = 0.032; // fine fixed timestep for arc precision
  const maxSteps = 44; // ~1.4s max flight arc

  let goalFoundPath: Array<{ col: number; row: number }> | null = null;

  while (queue.length > 0 && !goalFoundPath) {
    const node = queue.shift()!;
    const fromKey = key(node.col, node.row);

    if (checkpointReached(node.col, node.row)) {
      goalFoundPath = buildPath(fromKey);
      break;
    }

    const support = hasSupport(node.col, node.row);
    const startX = (node.col + 0.5) * PK_TILE;
    const startY = (node.row + 1) * PK_TILE - PK_PLAYER_H / 2 - 0.5;
    const maxSpeed = support === 'ice' ? PK_ICE_SPEED : PK_MOVE_SPEED;

    // 1) Adjacent vertical/horizontal rides if standing on a moving platform
    if (support === 'moving') {
      for (const m of moving) {
        if (
          node.col >= m.minCol &&
          node.col <= m.maxCol &&
          node.row + 1 >= m.minRow &&
          node.row + 1 <= m.maxRow
        ) {
          for (let mc = m.minCol; mc <= m.maxCol; mc++) {
            for (let mr = m.minRow; mr <= m.maxRow; mr++) {
              enqueue(mc, mr - 1, fromKey);
            }
          }
        }
      }
    }

    // 2) Walk directly left/right onto neighboring standable tiles
    if (support) {
      for (const dc of [-1, 1]) {
        const nc = node.col + dc;
        if (isInside(nc, node.row) && !isStaticSolid(cells[cellIdx(nc, node.row)])) {
          const hit = cells[cellIdx(nc, node.row)];
          if (!hit || hit.type !== 'spike') {
            if (checkpointReached(nc, node.row)) {
              enqueue(nc, node.row, fromKey);
              goalFoundPath = buildPath(key(nc, node.row));
              break;
            }
            if (hasSupport(nc, node.row)) {
              enqueue(nc, node.row, fromKey);
            }
          }
        }
      }
    }
    if (goalFoundPath) break;

    // 3) Simulate jump & drop arcs with real velocities and wind/gravity
    const launchSpeeds = [
      { vx: -maxSpeed, vy: PK_JUMP_VEL },
      { vx: -maxSpeed * 0.62, vy: PK_JUMP_VEL },
      { vx: 0, vy: PK_JUMP_VEL },
      { vx: maxSpeed * 0.62, vy: PK_JUMP_VEL },
      { vx: maxSpeed, vy: PK_JUMP_VEL },
      // walk-off ledge drop arcs
      { vx: -maxSpeed * 0.85, vy: 0 },
      { vx: maxSpeed * 0.85, vy: 0 },
      { vx: 0, vy: 0 },
    ];

    for (const launch of launchSpeeds) {
      // Only allow upward jumps if supported or inside an upward fan stream
      const startWind = getWindAtPx(startX, startY);
      const canJump = Boolean(support) || startWind.wy < -20;
      if (launch.vy < 0 && !canJump) continue;

      let x = startX;
      let y = startY;
      let vx = launch.vx;
      let vy = launch.vy;

      for (let step = 0; step < maxSteps; step++) {
        const wind = getWindAtPx(x, y);
        const effVx = vx + wind.wx;
        if (wind.wy < -20) {
          vy = Math.min(vy, PK_FAN_UP_VEL * 0.55) - 650 * dt;
        } else {
          vy += (PK_GRAVITY + wind.wy * 1.4) * dt;
        }
        vy = Math.min(vy, 540);

        const nextX = x + effVx * dt;
        if (checkBox(nextX, y) === 'ok') {
          x = nextX;
        } else if (checkBox(nextX, y) === 'spike') {
          break;
        } else {
          // Hit a wall horizontally; keep dropping straight down from wall face
          vx = 0;
        }

        const nextY = y + vy * dt;
        const yCheck = checkBox(x, nextY);
        if (yCheck === 'spike') {
          break;
        }

        if (isAtGoalPx(x, nextY)) {
          const gc = Math.max(0, Math.min(PK_COLS - 1, Math.floor(x / PK_TILE)));
          const gr = Math.max(0, Math.min(PK_ROWS - 1, Math.floor(nextY / PK_TILE)));
          enqueue(gc, gr, fromKey);
          enqueue(checkpointCol, checkpointRow, key(gc, gr));
          goalFoundPath = buildPath(key(checkpointCol, checkpointRow));
          break;
        }

        if (yCheck === 'solid') {
          if (vy > 0) {
            // Landed safely on top of a solid surface
            const lc = Math.max(0, Math.min(PK_COLS - 1, Math.floor(x / PK_TILE)));
            const lr = Math.max(0, Math.min(PK_ROWS - 1, Math.floor((y + 4) / PK_TILE)));
            if (hasSupport(lc, lr)) {
              enqueue(lc, lr, fromKey);
            }
            break;
          }
          // Bonked head on ceiling
          vy = 20;
        } else {
          y = nextY;
          // Check landing on a moving platform span mid-descent
          if (vy > 0) {
            const footCol = Math.max(0, Math.min(PK_COLS - 1, Math.floor(x / PK_TILE)));
            const footRow = Math.floor((y + PK_PLAYER_H / 2) / PK_TILE);
            const standRow = footRow - 1;
            if (isInside(footCol, standRow) && movingSupportAt(footCol, footRow)) {
              enqueue(footCol, standRow, fromKey);
              // Don't break immediately—might keep jumping/falling past moving platform
            }
          }
        }
      }
      if (goalFoundPath) break;
    }
  }

  if (goalFoundPath) {
    return {
      solvable: true,
      reason: 'Possível! Rota validada até o Checkpoint.',
      path: goalFoundPath,
      reachableCount: visited.size,
    };
  }

  return {
    solvable: false,
    reason: 'Impossível alcançar o Checkpoint com um pulo normal.',
    path: [],
    reachableCount: visited.size,
  };
}

/**
 * Assigns each player a random map created by SOMEONE ELSE (never their own map).
 */
export function assignParkourRound(
  validMaps: ParkourMapData[],
  playerNames: string[]
): Array<{ playerName: string; map: ParkourMapData; isOwnFallback: boolean }> {
  if (validMaps.length === 0 || playerNames.length === 0) return [];

  // Attempt random derangement when >= 2 creators
  const available = [...validMaps];
  const assignments: Array<{ playerName: string; map: ParkourMapData; isOwnFallback: boolean }> = [];

  for (let attempt = 0; attempt < 40; attempt++) {
    const shuffled = [...available].sort(() => Math.random() - 0.5);
    const temp: Array<{ playerName: string; map: ParkourMapData; isOwnFallback: boolean }> = [];
    let ok = true;

    for (let i = 0; i < playerNames.length; i++) {
      const pName = playerNames[i];
      const candidates = shuffled.filter((m) => m.creatorName !== pName);
      if (candidates.length === 0) {
        ok = false;
        break;
      }
      const chosen = candidates[i % candidates.length];
      temp.push({ playerName: pName, map: chosen, isOwnFallback: false });
    }
    if (ok) return temp;
  }

  // Fallback when only 1 creator produced a valid map
  playerNames.forEach((pName, i) => {
    const m = validMaps[i % validMaps.length];
    assignments.push({
      playerName: pName,
      map: m,
      isOwnFallback: m.creatorName === pName,
    });
  });
  return assignments;
}
