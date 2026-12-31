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
} from 'lucide-react';
import { DEFAULT_MISSIONS } from './data/defaultMissions';
import {
  AppTab,
  ColorHuntRecord,
  EjectionResult,
  GameConfig,
  GameId,
  GamePhase,
  MatchRecord,
  MissionLocation,
  ParkourRecord,
  Player,
  RpgCampaignState,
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
};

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
      locations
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

  const handleClearAllHistory = () => {
    setMurderHistory([]);
    setSimonLeaderboard([]);
    setVelhaHistory([]);
    setShapesHistory([]);
    setColorsHistory([]);
    setWhatIsItHistory([]);
    setParkourHistory([]);
    setRpgCampaign((prev) => ({ ...prev, logs: [] }));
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
            murderHistory={murderHistory}
            simonLeaderboard={simonLeaderboard}
            velhaHistory={velhaHistory}
            shapesHistory={shapesHistory}
            rpgCampaign={rpgCampaign}
            colorsHistory={colorsHistory}
            whatIsItHistory={whatIsItHistory}
            parkourHistory={parkourHistory}
            onClearAll={handleClearAllHistory}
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

      <OfflineIndicator />
    </div>
  );
}
