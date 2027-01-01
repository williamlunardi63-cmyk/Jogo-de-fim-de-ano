import { CustomRole, MissionLocation, Player, Role, WinnerInfo } from '../types/game';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getMaxImpostors(playerCount: number): number {
  if (playerCount <= 5) return 1;
  if (playerCount <= 8) return 2;
  return 3;
}

export function getRecommendedImpostors(playerCount: number): number {
  if (playerCount <= 6) return 1;
  if (playerCount <= 10) return 2;
  return 3;
}

export function getRoleDistribution(
  playerCount: number,
  impostorCount: number,
  customRoles: CustomRole[] = []
): {
  impostors: number;
  sheriffs: number;
  customSlots: Array<{ role: CustomRole; assigned: number }>;
  totalCustom: number;
  innocents: number;
} {
  const maxImp = getMaxImpostors(playerCount);
  const impostors = Math.max(1, Math.min(impostorCount, maxImp));
  const sheriffs = 1;
  let remaining = Math.max(0, playerCount - impostors - sheriffs);

  const customSlots: Array<{ role: CustomRole; assigned: number }> = [];
  let totalCustom = 0;

  for (const cr of customRoles) {
    if (!cr.enabled || !cr.name.trim()) continue;
    const assigned = Math.min(Math.max(1, cr.count), remaining);
    if (assigned > 0) {
      customSlots.push({ role: cr, assigned });
      remaining -= assigned;
      totalCustom += assigned;
    }
  }

  return { impostors, sheriffs, customSlots, totalCustom, innocents: remaining };
}

interface RoleSlot {
  role: Role;
  customRole?: CustomRole;
}

export function createMatchPlayers(
  names: string[],
  impostorCount: number,
  missionsPerPlayer: number,
  locations: MissionLocation[],
  customRoles: CustomRole[] = []
): Player[] {
  const { impostors, sheriffs, customSlots } = getRoleDistribution(
    names.length,
    impostorCount,
    customRoles
  );
  const activePool = locations.filter((l) => l.enabled);
  const fallbackPool =
    activePool.length > 0
      ? activePool
      : [
          {
            id: 'fallback-1',
            title: 'Perto da pia',
            description: 'Você tem uma missão perto da pia.',
            category: 'casa' as const,
            enabled: true,
          },
          {
            id: 'fallback-2',
            title: 'Área externa',
            description: 'Você tem uma missão do lado de fora.',
            category: 'externo' as const,
            enabled: true,
          },
        ];

  const slots: RoleSlot[] = [];
  for (let i = 0; i < impostors; i++) slots.push({ role: 'impostor' });
  for (let i = 0; i < sheriffs; i++) slots.push({ role: 'sheriff' });
  for (const item of customSlots) {
    for (let i = 0; i < item.assigned; i++) {
      slots.push({ role: 'innocent', customRole: item.role });
    }
  }
  while (slots.length < names.length) slots.push({ role: 'innocent' });

  const shuffledSlots = shuffle(slots);
  const targetMissions = Math.max(1, Math.min(missionsPerPlayer, fallbackPool.length));

  // Distribute locations fairly across players so everyone gets varied real-life spots
  let deck = shuffle(fallbackPool);

  return names.map((name, index) => {
    const picked: string[] = [];
    let guard = 0;
    while (picked.length < targetMissions && guard < 40) {
      guard += 1;
      if (deck.length === 0) {
        deck = shuffle(fallbackPool);
      }
      const next = deck.pop();
      if (next && !picked.includes(next.description)) {
        picked.push(next.description);
      }
    }

    const slot = shuffledSlots[index];
    const cr = slot.customRole;
    const receivesMissions = slot.role !== 'impostor' && (cr ? cr.hasMissions : true);

    return {
      id: `p-${index}-${Date.now()}`,
      name: name.trim(),
      role: slot.role,
      status: 'alive',
      missions: receivesMissions ? picked : [],
      ...(cr
        ? {
            customRoleId: cr.id,
            customRoleName: cr.name.trim(),
            customRoleColor: cr.color,
            customRoleNote: cr.note?.trim() || undefined,
            customRoleHasMissions: cr.hasMissions,
          }
        : {}),
    };
  });
}

export function checkWinner(players: Player[]): WinnerInfo | null {
  const alive = players.filter((p) => p.status === 'alive');
  const aliveImpostors = alive.filter((p) => p.role === 'impostor');
  const aliveCitizens = alive.filter((p) => p.role !== 'impostor');
  const hasAliveSheriff = alive.some((p) => p.role === 'sheriff');

  if (aliveImpostors.length === 0) {
    return {
      team: 'citizens',
      reason: 'Todos os Impostores foram eliminados!',
    };
  }

  if (aliveCitizens.length === 0) {
    return {
      team: 'impostors',
      reason: 'Todos os Inocentes e o Xerife foram eliminados!',
    };
  }

  // Se houver só 1 Impostor e o Xerife ainda estiver vivo, o jogo segue
  // para que o Xerife tenha a chance de eliminar o Impostor primeiro.
  if (aliveImpostors.length === 1 && hasAliveSheriff && aliveCitizens.length <= 2) {
    return null;
  }

  // Com mais de 6 jogadores na partida, o Impostor vence quando restam 2 ou menos não-impostores.
  if (players.length > 6 && aliveCitizens.length <= 2) {
    return {
      team: 'impostors',
      reason: 'Restaram apenas 2 ou menos pessoas contra os Impostores!',
    };
  }

  // Com até 6 jogadores, o Impostor vence quando resta apenas mais 1 pessoa (sem Xerife vivo).
  if (players.length <= 6 && aliveCitizens.length <= 1) {
    return {
      team: 'impostors',
      reason: 'O Impostor eliminou quase todos da festa!',
    };
  }

  return null;
}

export function tallyVotes(
  votes: Record<string, string | 'skip'>
): { targetId: string | null; reason: 'ejected' | 'skipped' | 'tie'; counts: Record<string, number>; skipCount: number } {
  const counts: Record<string, number> = {};
  let skipCount = 0;

  Object.values(votes).forEach((vote) => {
    if (vote === 'skip') {
      skipCount += 1;
    } else {
      counts[vote] = (counts[vote] || 0) + 1;
    }
  });

  let topPlayerId: string | null = null;
  let topVotes = 0;
  let isTie = false;

  Object.entries(counts).forEach(([playerId, count]) => {
    if (count > topVotes) {
      topVotes = count;
      topPlayerId = playerId;
      isTie = false;
    } else if (count === topVotes && count > 0) {
      isTie = true;
    }
  });

  if (topVotes === 0 || skipCount >= topVotes) {
    if (topVotes === 0 || skipCount > topVotes) {
      return { targetId: null, reason: 'skipped', counts, skipCount };
    }
    return { targetId: null, reason: 'tie', counts, skipCount };
  }

  if (isTie) {
    return { targetId: null, reason: 'tie', counts, skipCount };
  }

  return { targetId: topPlayerId, reason: 'ejected', counts, skipCount };
}
