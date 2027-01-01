import { useEffect, useState } from 'react';
import {
  Gamepad2,
  MapPin,
  BookOpen,
  Trophy,
  Skull,
  ArrowLeft,
  ChevronLeft,
  Volume2,
  VolumeX,
  Flame,
  CloudRain,
  Zap,
  Square,
  RotateCcw,
  X,
} from 'lucide-react';
import { DEFAULT_MISSIONS } from './data/defaultMissions';
import {
  AppTab,
  BridgeMuralItem,
  ChessRecord,
  ColorHuntRecord,
  CustomRole,
  EjectionResult,
  GameConfig,
  GameId,
  GamePhase,
  HideSeekRecord,
  ImpostorWordRecord,
  LavaGlobalConfig,
  MatchRecord,
  MissionLocation,
  ParkourRecord,
  Player,
  RpgCampaignState,
  RpsRecord,
  ShapesRoundRecord,
  SimonScoreRecord,
  VelhaRecord,
  WhatIsItRecord,
  WinnerInfo,
} from './types/game';
import {
  checkWinner,
  createMatchPlayers,
  getRecommendedImpostors,
  tallyVotes,
} from './utils/gameLogic';
import {
  playDeathSound,
  playEjectionSound,
  playEmergencyAlarm,
  playLavaAlarm,
  playLavaEnd,
  playLavaShowerAlert,
  playTapSound,
  playVictorySound,
  unlockAudio,
} from './utils/sound';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GamesHubView } from './components/GamesHubView';
import { SetupView } from './components/SetupView';
import { RoleRevealView } from './components/RoleRevealView';
import { ActiveGameView } from './components/ActiveGameView';
import { MeetingView } from './components/MeetingView';
import { EjectionRevealView } from './components/EjectionRevealView';
import { GameOverView } from './components/GameOverView';
import { SimonGame } from './components/SimonGame';
import { TicTacToeGame } from './components/TicTacToeGame';
import { ShapeHuntGame } from './components/ShapeHuntGame';
import { RpgGame } from './components/RpgGame';
import { ColorHuntGame } from './components/ColorHuntGame';
import { WhatIsItGame } from './components/WhatIsItGame';
import { ParkourBuilderGame } from './components/ParkourBuilderGame';
import { ChessGame } from './components/ChessGame';
import { RpsGame } from './components/RpsGame';
import { FloorIsLavaGame } from './components/FloorIsLavaGame';
import { ColoredBridgeGame } from './components/ColoredBridgeGame';
import { HideAndSeekGame } from './components/HideAndSeekGame';
import { ImpostorWordGame } from './components/ImpostorWordGame';
import { LocationsTab } from './components/LocationsTab';
import { RulesTab } from './components/RulesTab';
import { HistoryTab } from './components/HistoryTab';

const STORAGE_KEYS = {
  players: 'mv_player_names_v1',
  locations: 'mv_locations_v1',
  config: 'mv_config_v1',
  murderHistory: 'mv_history_v1',
  simonBoard: 'mv_simon_leaderboard_v1',
  velhaHistory: 'mv_velha_history_v1',
  shapesHistory: 'mv_shapes_history_v1',
  rpgCampaign: 'mv_rpg_campaign_v1',
  colorsHistory: 'mv_colors_history_v1',
  whatIsItHistory: 'mv_whatisit_history_v1',
  parkourHistory: 'mv_parkour_history_v1',
  chessHistory: 'mv_chess_history_v1',
  rpsHistory: 'mv_rps_history_v1',
  bridgeMural: 'mv_bridge_mural_v1',
  bridgeExclusions: 'mv_bridge_exclusions_v1',
  lavaGlobal: 'mv_lava_global_v1',
  customRoles: 'mv_murder_custom_roles_v1',
  hideSeekHistory: 'mv_hide_seek_history_v1',
  impostorWordHistory: 'mv_impostor_word_history_v1',
};

const DEFAULT_LAVA_GLOBAL: LavaGlobalConfig = {
  enabled: false,
  place: 'inside',
  durationSec: 60,
  showerEnabled: true,
  lastCheckedAt: Date.now(),
};

const LAVA_INSIDE_SPOTS = ['Sofá', 'Cama', 'Cadeira', 'Poltrona', 'Almofada', 'Escada', 'Tapete alto'];
const LAVA_OUTSIDE_SPOTS = ['Mureta', 'Banco', 'Pedra', 'Degrau', 'Tronco', 'Calçada alta', 'Grama alta'];

interface ActiveLavaAlert {
  timeLeft: number;
  totalSec: number;
  elapsedSec: number;
  place: 'inside' | 'outside';
  showerEnabled: boolean;
  showerAlertLeft: number;
  showerCount: number;
  finished: boolean;
  isSurprise: boolean;
  lastRollMsg: string | null;
}

function formatLavaTimer(sec: number): string {
  const safe = Math.max(0, sec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function sendLavaNotification(title: string, body: string) {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: 'chao-de-lava',
    });
  } catch {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) =>
          reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            tag: 'chao-de-lava',
          })
        )
        .catch(() => {});
    }
  }
}

const DEFAULT_RPG_CAMPAIGN: RpgCampaignState = {
  storyTitle: '',
  storyNotes: '',
  masterName: '',
  characters: [],
  turnIndex: 0,
  logs: [],
  started: false,
};

const DEFAULT_CONFIG: GameConfig = {
  impostorCount: 1,
  missionsPerPlayer: 3,
  discussionSeconds: 90,
  voteMode: 'open',
  soundEnabled: true,
  revealRoleOnEject: true,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('games');
  const [selectedGame, setSelectedGame] = useState<GameId | null>(null);
  const [phase, setPhase] = useState<GamePhase>('SETUP');

  // Shared persisted data
  const [playerNames, setPlayerNames] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.players, [])
  );
  const [locations, setLocations] = useState<MissionLocation[]>(() =>
    readStorage<MissionLocation[]>(STORAGE_KEYS.locations, DEFAULT_MISSIONS)
  );
  const [config, setConfig] = useState<GameConfig>(() => ({
    ...DEFAULT_CONFIG,
    ...readStorage<Partial<GameConfig>>(STORAGE_KEYS.config, {}),
  }));
  const [murderHistory, setMurderHistory] = useState<MatchRecord[]>(() =>
    readStorage<MatchRecord[]>(STORAGE_KEYS.murderHistory, [])
  );
  const [simonLeaderboard, setSimonLeaderboard] = useState<SimonScoreRecord[]>(() =>
    readStorage<SimonScoreRecord[]>(STORAGE_KEYS.simonBoard, [])
  );
  const [velhaHistory, setVelhaHistory] = useState<VelhaRecord[]>(() =>
    readStorage<VelhaRecord[]>(STORAGE_KEYS.velhaHistory, [])
  );
  const [shapesHistory, setShapesHistory] = useState<ShapesRoundRecord[]>(() =>
    readStorage<ShapesRoundRecord[]>(STORAGE_KEYS.shapesHistory, [])
  );
  const [rpgCampaign, setRpgCampaign] = useState<RpgCampaignState>(() => ({
    ...DEFAULT_RPG_CAMPAIGN,
    ...readStorage<Partial<RpgCampaignState>>(STORAGE_KEYS.rpgCampaign, {}),
  }));
  const [colorsHistory, setColorsHistory] = useState<ColorHuntRecord[]>(() =>
    readStorage<ColorHuntRecord[]>(STORAGE_KEYS.colorsHistory, [])
  );
  const [whatIsItHistory, setWhatIsItHistory] = useState<WhatIsItRecord[]>(() =>
    readStorage<WhatIsItRecord[]>(STORAGE_KEYS.whatIsItHistory, [])
  );
  const [parkourHistory, setParkourHistory] = useState<ParkourRecord[]>(() =>
    readStorage<ParkourRecord[]>(STORAGE_KEYS.parkourHistory, [])
  );
  const [chessHistory, setChessHistory] = useState<ChessRecord[]>(() =>
    readStorage<ChessRecord[]>(STORAGE_KEYS.chessHistory, [])
  );
  const [rpsHistory, setRpsHistory] = useState<RpsRecord[]>(() =>
    readStorage<RpsRecord[]>(STORAGE_KEYS.rpsHistory, [])
  );
  const [bridgeMural, setBridgeMural] = useState<BridgeMuralItem[]>(() =>
    readStorage<BridgeMuralItem[]>(STORAGE_KEYS.bridgeMural, [])
  );
  const [bridgeExclusions, setBridgeExclusions] = useState<Record<string, string[]>>(() =>
    readStorage<Record<string, string[]>>(STORAGE_KEYS.bridgeExclusions, {})
  );
  const [lavaGlobal, setLavaGlobal] = useState<LavaGlobalConfig>(() => ({
    ...DEFAULT_LAVA_GLOBAL,
    ...readStorage<Partial<LavaGlobalConfig>>(STORAGE_KEYS.lavaGlobal, {}),
  }));
  const [activeLava, setActiveLava] = useState<ActiveLavaAlert | null>(null);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>(() =>
    readStorage<CustomRole[]>(STORAGE_KEYS.customRoles, [])
  );
  const [hideSeekHistory, setHideSeekHistory] = useState<HideSeekRecord[]>(() =>
    readStorage<HideSeekRecord[]>(STORAGE_KEYS.hideSeekHistory, [])
  );
  const [impostorWordHistory, setImpostorWordHistory] = useState<ImpostorWordRecord[]>(() =>
    readStorage<ImpostorWordRecord[]>(STORAGE_KEYS.impostorWordHistory, [])
  );

  // Active Murder Mystery state
  const [players, setPlayers] = useState<Player[]>([]);
  const [recentDeadName, setRecentDeadName] = useState<string>('');
  const [ejectionResult, setEjectionResult] = useState<EjectionResult | null>(null);
  const [winner, setWinner] = useState<WinnerInfo | null>(null);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.players, JSON.stringify(playerNames)); } catch {}
  }, [playerNames]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.locations, JSON.stringify(locations)); } catch {}
  }, [locations]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config)); } catch {}
  }, [config]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.murderHistory, JSON.stringify(murderHistory)); } catch {}
  }, [murderHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.simonBoard, JSON.stringify(simonLeaderboard)); } catch {}
  }, [simonLeaderboard]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.velhaHistory, JSON.stringify(velhaHistory)); } catch {}
  }, [velhaHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.shapesHistory, JSON.stringify(shapesHistory)); } catch {}
  }, [shapesHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.rpgCampaign, JSON.stringify(rpgCampaign)); } catch {}
  }, [rpgCampaign]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.colorsHistory, JSON.stringify(colorsHistory)); } catch {}
  }, [colorsHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.whatIsItHistory, JSON.stringify(whatIsItHistory)); } catch {}
  }, [whatIsItHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.parkourHistory, JSON.stringify(parkourHistory)); } catch {}
  }, [parkourHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.chessHistory, JSON.stringify(chessHistory)); } catch {}
  }, [chessHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.rpsHistory, JSON.stringify(rpsHistory)); } catch {}
  }, [rpsHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.bridgeMural, JSON.stringify(bridgeMural)); } catch {}
  }, [bridgeMural]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.bridgeExclusions, JSON.stringify(bridgeExclusions)); } catch {}
  }, [bridgeExclusions]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.lavaGlobal, JSON.stringify(lavaGlobal)); } catch {}
  }, [lavaGlobal]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.customRoles, JSON.stringify(customRoles)); } catch {}
  }, [customRoles]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.hideSeekHistory, JSON.stringify(hideSeekHistory)); } catch {}
  }, [hideSeekHistory]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.impostorWordHistory, JSON.stringify(impostorWordHistory)); } catch {}
  }, [impostorWordHistory]);

  const triggerLavaAlert = (isSurprise: boolean) => {
    playLavaAlarm(config.soundEnabled);
    try {
      navigator.vibrate?.([260, 120, 260, 120, 400]);
    } catch {}
    if (isSurprise) {
      sendLavaNotification(
        'O CHÃO É LAVA!',
        `Suba em algo alto agora! (${lavaGlobal.place === 'inside' ? 'Dentro de casa' : 'Fora de casa'})`
      );
    }
    const duration = Math.max(5, Math.min(3600, lavaGlobal.durationSec || 60));
    setActiveLava({
      timeLeft: duration,
      totalSec: duration,
      elapsedSec: 0,
      place: lavaGlobal.place,
      showerEnabled: lavaGlobal.showerEnabled,
      showerAlertLeft: 0,
      showerCount: 0,
      finished: false,
      isSurprise,
      lastRollMsg: null,
    });
  };

  const handleUpdateLavaGlobal = (partial: Partial<LavaGlobalConfig>) => {
    setLavaGlobal((prev) => ({ ...prev, ...partial }));
  };

  // Global background Chão de Lava monitor (20% chance every elapsed minute, works on any screen)
  useEffect(() => {
    if (!lavaGlobal.enabled || activeLava) return;

    const checkElapsedMinutes = () => {
      const now = Date.now();
      const elapsedMin = Math.floor((now - lavaGlobal.lastCheckedAt) / 60000);
      if (elapsedMin < 1) return;

      // Update persisted timestamp immediately so we don't double-roll
      setLavaGlobal((prev) => ({ ...prev, lastCheckedAt: now }));

      const rolls = Math.min(elapsedMin, 5);
      let triggered = false;
      for (let i = 0; i < rolls; i++) {
        if (Math.random() < 0.2) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        triggerLavaAlert(true);
      }
    };

    checkElapsedMinutes();
    const intervalId = window.setInterval(checkElapsedMinutes, 10000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkElapsedMinutes();
      }
    };
    const onFocus = () => checkElapsedMinutes();

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lavaGlobal.enabled, lavaGlobal.lastCheckedAt, lavaGlobal.place, lavaGlobal.durationSec, lavaGlobal.showerEnabled, activeLava, config.soundEnabled]);

  // Active global Chão de Lava countdown + Shower Lava rolls
  useEffect(() => {
    if (!activeLava || activeLava.finished) return;

    const id = window.setInterval(() => {
      setActiveLava((prev) => {
        if (!prev || prev.finished) return prev;
        if (prev.timeLeft <= 1) {
          playLavaEnd(config.soundEnabled);
          return {
            ...prev,
            timeLeft: 0,
            finished: true,
            showerAlertLeft: 0,
          };
        }

        const nextElapsed = prev.elapsedSec + 1;
        let nextShowerLeft = prev.showerAlertLeft > 0 ? prev.showerAlertLeft - 1 : 0;
        let nextShowerCount = prev.showerCount;
        let nextMsg = prev.lastRollMsg;

        if (prev.showerEnabled && nextElapsed > 0 && nextElapsed % 60 === 0) {
          if (Math.random() < 0.2) {
            playLavaShowerAlert(config.soundEnabled);
            try {
              navigator.vibrate?.([200, 80, 200, 80, 200]);
            } catch {}
            if (document.visibilityState !== 'visible') {
              sendLavaNotification('CHUVA DE LAVA!', 'Suba em algo mais alto AGORA!');
            }
            nextShowerLeft = 8;
            nextShowerCount += 1;
            nextMsg = 'Chuva de Lava ativada! Suba em algo AGORA!';
          } else {
            nextMsg = 'Minuto seguro — a Chuva de Lava não caiu desta vez (20%).';
          }
        }

        return {
          ...prev,
          timeLeft: prev.timeLeft - 1,
          elapsedSec: nextElapsed,
          showerAlertLeft: nextShowerLeft,
          showerCount: nextShowerCount,
          lastRollMsg: nextMsg,
        };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [activeLava?.finished, !!activeLava, config.soundEnabled]);

  const handleManualShowerLava = () => {
    playLavaShowerAlert(config.soundEnabled);
    try {
      navigator.vibrate?.([200, 80, 200, 80, 200]);
    } catch {}
    setActiveLava((prev) =>
      prev
        ? {
            ...prev,
            showerAlertLeft: 8,
            showerCount: prev.showerCount + 1,
            lastRollMsg: 'Chuva de Lava ativada! Suba em algo AGORA!',
          }
        : prev
    );
  };

  const handleDismissLava = () => {
    playTapSound(360, config.soundEnabled);
    setActiveLava(null);
    setLavaGlobal((prev) => ({ ...prev, lastCheckedAt: Date.now() }));
  };

  // Unlock Web Audio cleanly on first touch/click (essential for iOS Safari)
  useEffect(() => {
    const handleUnlock = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', handleUnlock);
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    return () => window.removeEventListener('pointerdown', handleUnlock);
  }, []);

  // Shared Player Handlers
  const handleAddPlayer = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    if (playerNames.some((n) => n.toLowerCase() === cleaned.toLowerCase())) return;
    const updated = [...playerNames, cleaned];
    setPlayerNames(updated);
    const recommended = getRecommendedImpostors(updated.length);
    if (updated.length <= 5 && config.impostorCount > 1) {
      setConfig((c) => ({ ...c, impostorCount: 1 }));
    } else if (updated.length === 7 && config.impostorCount === 1 && recommended === 2) {
      setConfig((c) => ({ ...c, impostorCount: 2 }));
    }
  };

  const handleRemovePlayer = (index: number) => {
    setPlayerNames((prev) => prev.filter((_, i) => i !== index));
  };

  // Location Handlers
  const handleToggleLocation = (id: string) => {
    setLocations((prev) =>
      prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l))
    );
  };

  const handleAddLocation = (
    title: string,
    description: string,
    category: MissionLocation['category']
  ) => {
    setLocations((prev) => [
      { id: `loc-${Date.now()}`, title, description, category, enabled: true, isDefault: false },
      ...prev,
    ]);
  };

  const handleDeleteLocation = (id: string) => {
    setLocations((prev) => prev.filter((l) => l.id !== id));
  };

  // Murder Mystery Handlers
  const handleAddCustomRole = (role: Omit<CustomRole, 'id'>) => {
    setCustomRoles((prev) => [
      ...prev,
      { ...role, id: `cr-${Date.now()}-${Math.floor(Math.random() * 1000)}` },
    ]);
  };

  const handleToggleCustomRole = (id: string) => {
    setCustomRoles((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleUpdateCustomRoleCount = (id: string, count: number) => {
    setCustomRoles((prev) =>
      prev.map((r) => (r.id === id ? { ...r, count: Math.max(1, Math.min(3, count)) } : r))
    );
  };

  const handleDeleteCustomRole = (id: string) => {
    setCustomRoles((prev) => prev.filter((r) => r.id !== id));
  };

  const recordMurderMatch = (finalPlayers: Player[], finalWinner: WinnerInfo) => {
    const record: MatchRecord = {
      id: `m-${Date.now()}`,
      playedAt: new Date().toISOString(),
      winner: finalWinner.team,
      reason: finalWinner.reason,
      playerCount: finalPlayers.length,
      players: finalPlayers.map((p) => ({
        name: p.name,
        role: p.role,
        status: p.status,
        ...(p.customRoleName
          ? { customRoleName: p.customRoleName, customRoleColor: p.customRoleColor }
          : {}),
      })),
    };
    setMurderHistory((prev) => [record, ...prev].slice(0, 30));
  };

  const handleStartMurder = () => {
    if (playerNames.length < 3) return;
    const matchPlayers = createMatchPlayers(
      playerNames,
      config.impostorCount,
      config.missionsPerPlayer,
      locations,
      customRoles
    );
    setPlayers(matchPlayers);
    setWinner(null);
    setEjectionResult(null);
    setActiveTab('games');
    setSelectedGame('murder');
    setPhase('ROLE_REVEAL');
  };

  const handleTriggerEmergency = () => {
    playEmergencyAlarm(config.soundEnabled);
    setPhase('MEETING');
  };

  const handleMarkDead = (playerId: string) => {
    const target = players.find((p) => p.id === playerId);
    if (!target) return;

    playDeathSound(config.soundEnabled);
    const updated = players.map((p) =>
      p.id === playerId ? { ...p, status: 'dead' as const } : p
    );
    setPlayers(updated);
    setRecentDeadName(target.name);

    const matchWinner = checkWinner(updated);
    if (matchWinner) {
      setWinner(matchWinner);
      recordMurderMatch(updated, matchWinner);
    }
    setPhase('DEAD_CONFIRM');
  };

  const handleContinueAfterDead = () => {
    if (winner) {
      playVictorySound(winner.team, config.soundEnabled);
      setPhase('GAME_OVER');
    } else {
      setPhase('PLAYING');
    }
  };

  const finalizeVoteOutcome = (
    targetId: string | null,
    reason: 'ejected' | 'skipped' | 'tie'
  ) => {
    let updatedPlayers = players;
    let ejectedPlayer: Player | null = null;

    if (reason === 'ejected' && targetId) {
      updatedPlayers = players.map((p) =>
        p.id === targetId ? { ...p, status: 'ejected' as const } : p
      );
      ejectedPlayer = updatedPlayers.find((p) => p.id === targetId) ?? null;
      setPlayers(updatedPlayers);
    }

    const remainingImpostors = updatedPlayers.filter(
      (p) => p.role === 'impostor' && p.status === 'alive'
    ).length;

    setEjectionResult({ player: ejectedPlayer, reason, remainingImpostors });

    if (reason === 'ejected' && ejectedPlayer) {
      playEjectionSound(ejectedPlayer.role === 'impostor', config.soundEnabled);
    }

    const matchWinner = checkWinner(updatedPlayers);
    if (matchWinner) {
      setWinner(matchWinner);
      recordMurderMatch(updatedPlayers, matchWinner);
    }
    setPhase('EJECTION');
  };

  const handleOpenVote = (target: string | 'skip') => {
    if (target === 'skip') finalizeVoteOutcome(null, 'skipped');
    else finalizeVoteOutcome(target, 'ejected');
  };

  const handleSecretVotes = (votes: Record<string, string | 'skip'>) => {
    const tally = tallyVotes(votes);
    finalizeVoteOutcome(tally.targetId, tally.reason);
  };

  const handleContinueAfterEjection = () => {
    if (winner) {
      playVictorySound(winner.team, config.soundEnabled);
      setPhase('GAME_OVER');
    } else {
      setPhase('PLAYING');
    }
  };

  const handleEndMurderEarly = () => {
    const aliveImpostors = players.filter(
      (p) => p.role === 'impostor' && p.status === 'alive'
    ).length;
    setWinner(
      aliveImpostors === 0
        ? { team: 'citizens', reason: 'Partida encerrada manualmente.' }
        : { team: 'impostors', reason: 'Partida encerrada manualmente.' }
    );
    setPhase('GAME_OVER');
  };

  // Simon Leaderboard Handler (keeps highest scores forever until beaten)
  const handleSaveSimonScores = (entries: SimonScoreRecord[]) => {
    setSimonLeaderboard((prev) =>
      [...prev, ...entries].sort((a, b) => b.score - a.score).slice(0, 25)
    );
  };

  // Velha Champion Handler
  const handleSaveVelhaChampion = (record: VelhaRecord) => {
    setVelhaHistory((prev) => [record, ...prev].slice(0, 30));
  };

  // Shape Hunt Round Handler
  const handleSaveShapesRound = (record: ShapesRoundRecord) => {
    setShapesHistory((prev) => [record, ...prev].sort((a, b) => a.durationSec - b.durationSec).slice(0, 30));
  };

  // Color Hunt Result Handler
  const handleSaveColorResult = (record: ColorHuntRecord) => {
    setColorsHistory((prev) => [record, ...prev].slice(0, 30));
  };

  // O que é isso? Result Handler
  const handleSaveWhatIsItResult = (record: WhatIsItRecord) => {
    setWhatIsItHistory((prev) => [record, ...prev].slice(0, 40));
  };

  // Parkour Result Handler (sorted by cleared then fastest time)
  const handleSaveParkourRecord = (record: ParkourRecord) => {
    setParkourHistory((prev) =>
      [record, ...prev]
        .sort((a, b) => {
          if (a.cleared !== b.cleared) return a.cleared ? -1 : 1;
          return a.timeSec - b.timeSec;
        })
        .slice(0, 40)
    );
  };

  const handleSaveChessResult = (record: ChessRecord) => {
    setChessHistory((prev) => [record, ...prev].slice(0, 40));
  };

  const handleSaveRpsResult = (record: RpsRecord) => {
    setRpsHistory((prev) => [record, ...prev].slice(0, 60));
  };

  const handleSaveBridgeMural = (item: BridgeMuralItem) => {
    setBridgeMural((prev) => [item, ...prev].slice(0, 20));
  };

  const handleDeleteBridgeMural = (id: string) => {
    setBridgeMural((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExcludeBridgeTheme = (playerName: string, theme: string) => {
    setBridgeExclusions((prev) => {
      const current = prev[playerName] ?? [];
      if (current.some((t) => t.toLowerCase() === theme.toLowerCase())) return prev;
      return { ...prev, [playerName]: [...current, theme] };
    });
  };

  const handleResetRankingsOnly = () => {
    setMurderHistory([]);
    setSimonLeaderboard([]);
    setVelhaHistory([]);
    setShapesHistory([]);
    setColorsHistory([]);
    setWhatIsItHistory([]);
    setParkourHistory([]);
    setChessHistory([]);
    setRpsHistory([]);
    setBridgeMural([]);
    setHideSeekHistory([]);
    setImpostorWordHistory([]);
    setRpgCampaign((prev) => ({ ...prev, logs: [] }));
  };

  const handleResetRankingsAndNames = () => {
    handleResetRankingsOnly();
    setBridgeExclusions({});
    setPlayerNames([]);
  };

  const isMurderLive =
    activeTab === 'games' &&
    selectedGame === 'murder' &&
    phase !== 'SETUP' &&
    phase !== 'GAME_OVER';

  const canGoBackToHub = activeTab === 'games' && selectedGame !== null && !isMurderLive;

  const shapesBestTime = shapesHistory.length > 0 ? shapesHistory[0].durationSec : null;
  const simonTopScore = simonLeaderboard.length > 0 ? simonLeaderboard[0].score : null;
  const velhaTopChampion = velhaHistory.length > 0 ? velhaHistory[0].champion : null;
  const rpgStatus = rpgCampaign.started
    ? rpgCampaign.storyTitle
      ? `Em andamento: ${rpgCampaign.storyTitle}`
      : 'Campanha ativa'
    : null;
  const colorsTopWinner = colorsHistory.length > 0 ? colorsHistory[0].winnerName : null;
  const whatIsItTopGuesser = whatIsItHistory.length > 0 ? whatIsItHistory[0].guesserName : null;
  const parkourBestEntry = parkourHistory.find((p) => p.cleared);
  const parkourBestTime = parkourBestEntry ? parkourBestEntry.timeSec : null;
  const chessLastWinner =
    chessHistory.length > 0
      ? chessHistory[0].winnerTeam === 'draw'
        ? 'Empate'
        : chessHistory[0].winners.join(' & ')
      : null;
  const rpsLastWinner =
    rpsHistory.length > 0
      ? rpsHistory[0].winner === 'draw'
        ? 'Empate'
        : rpsHistory[0].winner
      : null;

  return (
    <div className="app-ambient-bg flex min-h-dvh flex-col text-[#F4F6FA]">
      {/* Compact Top App Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#070A11]/80 backdrop-blur-xl pt-safe">
        <div className="mx-auto flex h-13 max-w-5xl items-center justify-between gap-3 px-3.5 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            {canGoBackToHub && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGame(null);
                  setPhase('SETUP');
                }}
                aria-label="Voltar para lista de jogos"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#CBD5E1] hover:bg-white/5 hover:text-[#F4F6FA] cursor-pointer shrink-0 -ml-2"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveTab('games');
                if (!isMurderLive) {
                  setSelectedGame(null);
                  setPhase('SETUP');
                }
              }}
              className="font-display text-lg font-extrabold tracking-tight text-[#F4F6FA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mistério da Virada
            </button>
          </div>

          {!isMurderLive && (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]">
              <button
                type="button"
                onClick={() => setActiveTab('games')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'games' ? 'text-[#F59E0B]' : 'hover:text-[#F4F6FA]'
                }`}
              >
                Jogos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('locations')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'locations' ? 'text-[#F59E0B]' : 'hover:text-[#F4F6FA]'
                }`}
              >
                Locais
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('rules')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'rules' ? 'text-[#F59E0B]' : 'hover:text-[#F4F6FA]'
                }`}
              >
                Regras
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'history' ? 'text-[#F59E0B]' : 'hover:text-[#F4F6FA]'
                }`}
              >
                Rank
              </button>
            </nav>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {lavaGlobal.enabled && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('games');
                  if (!isMurderLive) {
                    setSelectedGame('lava');
                    setPhase('SETUP');
                  }
                }}
                aria-label="Chão de Lava em segundo plano ativo"
                title="Chão de Lava ativo (20%/min)"
                className="flex h-9 items-center gap-1 rounded-xl border border-[#F97316]/50 bg-[#F97316]/18 px-2 text-[#FDBA74] cursor-pointer"
              >
                <Flame className="h-4 w-4 animate-pulse" />
                <span className="hidden sm:inline text-[11px] font-extrabold">20%/min</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, soundEnabled: !c.soundEnabled }))}
              aria-label={config.soundEnabled ? 'Silenciar sons' : 'Ativar sons'}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                config.soundEnabled
                  ? 'border-white/10 bg-[#101622] text-[#34D399]'
                  : 'border-white/10 bg-[#101622] text-[#64748B]'
              }`}
            >
              {config.soundEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 px-3.5 pt-4 sm:px-6 sm:pt-5 ${!isMurderLive ? 'pb-24 md:pb-8' : 'pb-5'}`}>
        {activeTab === 'locations' && (
          <LocationsTab
            locations={locations}
            onToggleLocation={handleToggleLocation}
            onAddLocation={handleAddLocation}
            onDeleteLocation={handleDeleteLocation}
            onResetDefaults={() => setLocations(DEFAULT_MISSIONS)}
          />
        )}

        {activeTab === 'rules' && <RulesTab />}

        {activeTab === 'history' && (
          <HistoryTab
            playerNames={playerNames}
            murderHistory={murderHistory}
            simonLeaderboard={simonLeaderboard}
            velhaHistory={velhaHistory}
            shapesHistory={shapesHistory}
            rpgCampaign={rpgCampaign}
            colorsHistory={colorsHistory}
            whatIsItHistory={whatIsItHistory}
            parkourHistory={parkourHistory}
            chessHistory={chessHistory}
            rpsHistory={rpsHistory}
            bridgeMural={bridgeMural}
            hideSeekHistory={hideSeekHistory}
            impostorWordHistory={impostorWordHistory}
            onResetRankingsOnly={handleResetRankingsOnly}
            onResetRankingsAndNames={handleResetRankingsAndNames}
          />
        )}

        {/* Games Hub */}
        {activeTab === 'games' && selectedGame === null && (
          <GamesHubView
            playerCount={playerNames.length}
            simonTopScore={simonTopScore}
            velhaTopChampion={velhaTopChampion}
            shapesBestTime={shapesBestTime}
            rpgStatus={rpgStatus}
            colorsTopWinner={colorsTopWinner}
            whatIsItTopGuesser={whatIsItTopGuesser}
            parkourBestTime={parkourBestTime}
            chessLastWinner={chessLastWinner}
            rpsLastWinner={rpsLastWinner}
            bridgeMuralCount={bridgeMural.length}
            hideSeekCount={hideSeekHistory.length}
            impostorWordCount={impostorWordHistory.length}
            onSelectGame={(gameId) => {
              setSelectedGame(gameId);
              setPhase('SETUP');
            }}
          />
        )}

        {/* Game 1: Murder Mystery */}
        {activeTab === 'games' && selectedGame === 'murder' && phase === 'SETUP' && (
          <SetupView
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onClearPlayers={() => setPlayerNames([])}
            config={config}
            onUpdateConfig={(partial) => setConfig((prev) => ({ ...prev, ...partial }))}
            locations={locations}
            customRoles={customRoles}
            onAddCustomRole={handleAddCustomRole}
            onToggleCustomRole={handleToggleCustomRole}
            onUpdateCustomRoleCount={handleUpdateCustomRoleCount}
            onDeleteCustomRole={handleDeleteCustomRole}
            onStartGame={handleStartMurder}
            onOpenLocations={() => setActiveTab('locations')}
          />
        )}

        {activeTab === 'games' && selectedGame === 'murder' && phase === 'ROLE_REVEAL' && (
          <RoleRevealView
            players={players}
            soundEnabled={config.soundEnabled}
            onFinishReveal={() => setPhase('PLAYING')}
            onCancelGame={() => setPhase('SETUP')}
          />
        )}

        {activeTab === 'games' && selectedGame === 'murder' && phase === 'PLAYING' && (
          <ActiveGameView
            players={players}
            soundEnabled={config.soundEnabled}
            onTriggerEmergency={handleTriggerEmergency}
            onMarkDead={handleMarkDead}
            onEndGameEarly={handleEndMurderEarly}
          />
        )}

        {activeTab === 'games' && selectedGame === 'murder' && phase === 'DEAD_CONFIRM' && (
          <div className="mx-auto flex min-h-[calc(100dvh-10rem)] w-full max-w-md flex-col items-center justify-center py-8 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-[#E11D48]/40 bg-[#E11D48]/12 text-[#FB7185]">
              <Skull className="h-10 w-10" />
            </div>
            <h1 className="mt-6 text-3xl font-extrabold text-[#F4F6FA]">
              {recentDeadName}, você foi eliminado.
            </h1>
            <p className="mt-3 max-w-xs text-sm text-[#CBD5E1] leading-relaxed">
              Volte para onde você estava e fique parado e quieto, sem falar quem te eliminou.
            </p>
            <button
              type="button"
              onClick={handleContinueAfterDead}
              className="mt-8 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F4F6FA] px-6 text-base font-bold text-[#0B0F17] transition-all hover:bg-white cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>{winner ? 'Ver resultado final' : 'Voltar para o botão'}</span>
            </button>
          </div>
        )}

        {activeTab === 'games' && selectedGame === 'murder' && phase === 'MEETING' && (
          <MeetingView
            players={players}
            discussionSeconds={config.discussionSeconds}
            voteMode={config.voteMode}
            soundEnabled={config.soundEnabled}
            onChangeVoteMode={(mode) => setConfig((c) => ({ ...c, voteMode: mode }))}
            onSubmitOpenVote={handleOpenVote}
            onSubmitSecretVotes={handleSecretVotes}
          />
        )}

        {activeTab === 'games' &&
          selectedGame === 'murder' &&
          phase === 'EJECTION' &&
          ejectionResult && (
            <EjectionRevealView
              result={ejectionResult}
              onContinue={handleContinueAfterEjection}
              hasWinner={!!winner}
            />
          )}

        {activeTab === 'games' &&
          selectedGame === 'murder' &&
          phase === 'GAME_OVER' &&
          winner && (
            <GameOverView
              winner={winner}
              players={players}
              onPlayAgain={handleStartMurder}
              onEditSetup={() => setPhase('SETUP')}
            />
          )}

        {/* Game 2: Disco de Sons (Simon) */}
        {activeTab === 'games' && selectedGame === 'simon' && (
          <SimonGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            leaderboard={simonLeaderboard}
            onSaveScores={handleSaveSimonScores}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 3: Jogo da Velha (Rei da Mesa) */}
        {activeTab === 'games' && selectedGame === 'velha' && (
          <TicTacToeGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveChampion={handleSaveVelhaChampion}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 4: Caça às Formas */}
        {activeTab === 'games' && selectedGame === 'shapes' && (
          <ShapeHuntGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveRound={handleSaveShapesRound}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 5: Modo RPG */}
        {activeTab === 'games' && selectedGame === 'rpg' && (
          <RpgGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            campaign={rpgCampaign}
            onUpdateCampaign={setRpgCampaign}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 6: Correr Atrás de Cores */}
        {activeTab === 'games' && selectedGame === 'colors' && (
          <ColorHuntGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveResult={handleSaveColorResult}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 7: O que é isso? */}
        {activeTab === 'games' && selectedGame === 'whatisit' && (
          <WhatIsItGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveResult={handleSaveWhatIsItResult}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 8: Construtor de Parkour */}
        {activeTab === 'games' && selectedGame === 'parkour' && (
          <ParkourBuilderGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveRecord={handleSaveParkourRecord}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 9: Xadrez (1x1 e 2x2) */}
        {activeTab === 'games' && selectedGame === 'chess' && (
          <ChessGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveResult={handleSaveChessResult}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 10: Pedra, Papel e Tesoura */}
        {activeTab === 'games' && selectedGame === 'rps' && (
          <RpsGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveResult={handleSaveRpsResult}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 11: Chão de Lava */}
        {activeTab === 'games' && selectedGame === 'lava' && (
          <FloorIsLavaGame
            soundEnabled={config.soundEnabled}
            globalConfig={lavaGlobal}
            onUpdateGlobalConfig={handleUpdateLavaGlobal}
            onTriggerNow={() => triggerLavaAlert(false)}
          />
        )}

        {/* Game 12: Ponte Colorida */}
        {activeTab === 'games' && selectedGame === 'bridge' && (
          <ColoredBridgeGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            muralItems={bridgeMural}
            onSaveToMural={handleSaveBridgeMural}
            onDeleteFromMural={handleDeleteBridgeMural}
            exclusions={bridgeExclusions}
            onExcludeTheme={handleExcludeBridgeTheme}
            onClearExclusions={() => setBridgeExclusions({})}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 13: Esconde-Esconde */}
        {activeTab === 'games' && selectedGame === 'hideandseek' && (
          <HideAndSeekGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveRecord={(record) => setHideSeekHistory((prev) => [record, ...prev].slice(0, 40))}
            soundEnabled={config.soundEnabled}
          />
        )}

        {/* Game 14: Descubra o Impostor (Palavra Secreta) */}
        {activeTab === 'games' && selectedGame === 'impostorword' && (
          <ImpostorWordGame
            playerNames={playerNames}
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onSaveRecord={(record) =>
              setImpostorWordHistory((prev) => [record, ...prev].slice(0, 40))
            }
            soundEnabled={config.soundEnabled}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      {!isMurderLive && (
        <nav
          aria-label="Navegação principal"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#070A11]/90 backdrop-blur-xl pb-safe md:hidden"
        >
          <div className="grid h-15 grid-cols-4 items-center px-2">
            {(
              [
                { id: 'games', label: 'Jogos', Icon: Gamepad2 },
                { id: 'locations', label: 'Locais', Icon: MapPin },
                { id: 'rules', label: 'Regras', Icon: BookOpen },
                { id: 'history', label: 'Rank', Icon: Trophy },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer ${
                    active ? 'text-[#F59E0B]' : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  <span className={`text-[10px] whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Global Full-Screen Chão de Lava Overlay (appears over ANY screen/game) */}
      {activeLava && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Alerta de Chão de Lava"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-lg space-y-4">
            <section
              className={`relative overflow-hidden rounded-[28px] border p-6 text-center transition-colors duration-300 ${
                activeLava.showerAlertLeft > 0
                  ? 'border-[#FCA5A5] bg-gradient-to-b from-[#991B1B] via-[#DC2626] to-[#450A0A] animate-pulse'
                  : activeLava.finished
                    ? 'border-[#10B981]/50 bg-gradient-to-b from-[#064E3B] to-[#0B101B]'
                    : 'border-[#F97316]/70 bg-gradient-to-b from-[#7C2D12] via-[#9A3412] to-[#1C0A05] shadow-[0_0_60px_-10px_rgba(249,115,22,0.75)]'
              }`}
            >
              <button
                type="button"
                onClick={handleDismissLava}
                aria-label="Fechar alerta de lava"
                className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-xl bg-black/30 text-white/80 hover:bg-black/50 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex flex-col items-center">
                {activeLava.showerAlertLeft > 0 ? (
                  <CloudRain className="h-14 w-14 text-[#FEF08A]" />
                ) : (
                  <Flame
                    className={`h-14 w-14 ${
                      activeLava.finished ? 'text-[#34D399]' : 'text-[#FDE047]'
                    }`}
                  />
                )}

                <p className="mt-2 text-xs font-extrabold uppercase tracking-wider text-white/85">
                  {activeLava.isSurprise ? 'SURPRESA (20%/min) · ' : ''}
                  {activeLava.place === 'inside' ? 'Dentro de casa' : 'Fora de casa'}
                </p>

                <h2 className="mt-1 text-3xl font-black text-white">
                  {activeLava.showerAlertLeft > 0
                    ? 'CHUVA DE LAVA!'
                    : activeLava.finished
                      ? 'A lava esfriou!'
                      : 'O CHÃO É LAVA!'}
                </h2>

                {activeLava.showerAlertLeft > 0 && (
                  <p className="mt-1 text-sm font-bold text-[#FEF08A]">
                    Suba em algo mais alto AGORA! ({activeLava.showerAlertLeft}s)
                  </p>
                )}

                <div className="mt-5 font-mono text-7xl sm:text-8xl font-black tracking-tight text-white tabular-nums">
                  {formatLavaTimer(activeLava.timeLeft)}
                </div>

                <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-black/35">
                  <div
                    className={`h-full transition-all duration-700 ${
                      activeLava.finished
                        ? 'bg-[#34D399]'
                        : 'bg-gradient-to-r from-[#EF4444] via-[#F97316] to-[#FDE047]'
                    }`}
                    style={{
                      width: `${
                        activeLava.totalSec > 0
                          ? Math.max(0, Math.min(100, (activeLava.timeLeft / activeLava.totalSec) * 100))
                          : 0
                      }%`,
                    }}
                  />
                </div>

                {!activeLava.finished && activeLava.showerEnabled && (
                  <p className="mt-4 text-xs font-semibold text-white/80 tabular-nums">
                    Próximo sorteio da Chuva de Lava (20%) em{' '}
                    <strong className="text-[#FDE047]">
                      {60 - (activeLava.elapsedSec % 60)}s
                    </strong>
                    {activeLava.showerCount > 0 && ` · Já caiu ${activeLava.showerCount}×`}
                  </p>
                )}

                {activeLava.lastRollMsg &&
                  activeLava.showerAlertLeft === 0 &&
                  !activeLava.finished && (
                    <p className="mt-2 text-xs font-semibold text-[#FDE047]">
                      {activeLava.lastRollMsg}
                    </p>
                  )}
              </div>
            </section>

            {!activeLava.finished && (
              <section className="rounded-2xl border border-white/15 bg-[#101622] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  Sugestões para subir ({activeLava.place === 'inside' ? 'Casa' : 'Rua / Quintal'})
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#F4F6FA] leading-relaxed">
                  {(activeLava.place === 'inside' ? LAVA_INSIDE_SPOTS : LAVA_OUTSIDE_SPOTS).join(
                    ' · '
                  )}
                </p>
              </section>
            )}

            <div className="grid grid-cols-2 gap-3">
              {!activeLava.finished ? (
                <>
                  <button
                    type="button"
                    onClick={handleManualShowerLava}
                    className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#EF4444] text-sm font-extrabold text-white cursor-pointer"
                  >
                    <Zap className="h-4 w-4" />
                    Chuva agora
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissLava}
                    className="game-card flex min-h-[54px] items-center justify-center gap-2 rounded-2xl text-sm font-bold text-[#F4F6FA] cursor-pointer"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    Parar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => triggerLavaAlert(false)}
                    className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-sm font-extrabold text-[#070A11] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Nova rodada
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissLava}
                    className="game-card flex min-h-[54px] items-center justify-center rounded-2xl text-sm font-bold text-[#F4F6FA] cursor-pointer"
                  >
                    Voltar ao jogo
                  </button>
                </>
              )}
            </div>

            {lavaGlobal.enabled && (
              <button
                type="button"
                onClick={() => {
                  handleUpdateLavaGlobal({ enabled: false, lastCheckedAt: Date.now() });
                  handleDismissLava();
                }}
                className="flex min-h-[42px] w-full items-center justify-center rounded-xl border border-white/10 bg-black/40 text-xs font-semibold text-[#CBD5E1] hover:bg-black/60 cursor-pointer"
              >
                Desativar modo automático (20%/min)
              </button>
            )}
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}
