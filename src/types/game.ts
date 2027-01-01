export type Role = 'impostor' | 'sheriff' | 'innocent';

export type CustomRoleColor = 'sky' | 'violet' | 'pink' | 'cyan' | 'lime' | 'orange';

export interface CustomRole {
  id: string;
  name: string;
  count: number;
  enabled: boolean;
  color: CustomRoleColor;
  note?: string;
  hasMissions: boolean;
}

export type PlayerStatus = 'alive' | 'dead' | 'ejected';

export type GameId =
  | 'murder'
  | 'simon'
  | 'velha'
  | 'shapes'
  | 'rpg'
  | 'colors'
  | 'whatisit'
  | 'parkour'
  | 'chess'
  | 'rps'
  | 'lava'
  | 'bridge'
  | 'hideandseek'
  | 'impostorword';

export type GamePhase =
  | 'SETUP'
  | 'ROLE_REVEAL'
  | 'PLAYING'
  | 'DEAD_CONFIRM'
  | 'MEETING'
  | 'EJECTION'
  | 'GAME_OVER';

export type AppTab = 'games' | 'locations' | 'rules' | 'history';

export type VoteMode = 'secret' | 'open';

export interface MissionLocation {
  id: string;
  title: string;
  description: string;
  category: 'casa' | 'externo' | 'isolado';
  enabled: boolean;
  isDefault?: boolean;
}

export interface Player {
  id: string;
  name: string;
  role: Role;
  status: PlayerStatus;
  missions: string[];
  customRoleId?: string;
  customRoleName?: string;
  customRoleColor?: CustomRoleColor;
  customRoleNote?: string;
  customRoleHasMissions?: boolean;
}

export interface GameConfig {
  impostorCount: number;
  missionsPerPlayer: number;
  discussionSeconds: number;
  voteMode: VoteMode;
  soundEnabled: boolean;
  revealRoleOnEject: boolean;
}

export interface EjectionResult {
  player: Player | null;
  reason: 'ejected' | 'skipped' | 'tie';
  remainingImpostors: number;
}

export interface WinnerInfo {
  team: 'citizens' | 'impostors';
  reason: string;
}

export interface MatchRecord {
  id: string;
  playedAt: string;
  winner: 'citizens' | 'impostors';
  reason: string;
  playerCount: number;
  players: Array<{
    name: string;
    role: Role;
    status: PlayerStatus;
    customRoleName?: string;
    customRoleColor?: CustomRoleColor;
  }>;
}

// Mini-Game 2: Disco de Sons (Simon)
export interface SimonScoreRecord {
  id: string;
  name: string;
  score: number;
  roundsCleared: number;
  mode: 'classic' | 'mixed' | 'drag';
  playedAt: string;
}

// Mini-Game 3: Jogo da Velha (Rei da Mesa)
export interface VelhaRecord {
  id: string;
  champion: string;
  score: number;
  targetScore: number;
  playedAt: string;
}

// Mini-Game 4: Caça às Formas
export type ShapeDifficulty = 'facil' | 'medio' | 'dificil';

export interface ShapeItem {
  id: string;
  name: string;
  color: string;
  kind: 'square' | 'triangle' | 'circle' | 'diamond' | 'star';
  foundBy: string | null;
  foundAtSec: number | null;
}

export interface ShapesRoundRecord {
  id: string;
  hiderName: string;
  difficulty: ShapeDifficulty;
  durationSec: number;
  hintsGiven: number;
  foundSummary: Array<{ shapeName: string; foundBy: string }>;
  playedAt: string;
}

// Mini-Game 5: Modo RPG
export interface RpgResource {
  id: string;
  name: string;
  amount: number;
}

export interface RpgCharacter {
  id: string;
  playerName: string;
  characterName: string;
  roleClass: string;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  injuries: string;
  notes: string;
  resources: RpgResource[];
}

export interface RpgLogEntry {
  id: string;
  timestamp: string;
  characterName: string;
  playerName: string;
  action: string;
  roll: number;
  outcome: string;
}

export interface RpgCampaignState {
  storyTitle: string;
  storyNotes: string;
  masterName: string;
  characters: RpgCharacter[];
  turnIndex: number;
  logs: RpgLogEntry[];
  started: boolean;
}

// Mini-Game 6: Correr Atrás de Cores
export interface ColorHuntRecord {
  id: string;
  judgeName: string;
  winnerName: string;
  winnerScore: number;
  totalPoints: number;
  playedAt: string;
}

// Mini-Game 7: O que é isso?
export interface WhatIsItRecord {
  id: string;
  describerName: string;
  guesserName: string;
  itemTitle: string;
  category: string;
  durationSec: number;
  playedAt: string;
}

// Mini-Game 8: Construtor de Parkour
export type ParkourDir = 0 | 1 | 2 | 3; // 0=Right, 1=Down, 2=Left, 3=Up

export type ParkourTool =
  | 'solid'
  | 'moveH'
  | 'moveV'
  | 'spike'
  | 'turret'
  | 'ice'
  | 'fan'
  | 'checkpoint'
  | 'erase';

export type ParkourCellType = Exclude<ParkourTool, 'erase'> | 'spawn';

export interface ParkourCell {
  type: ParkourCellType;
  dir: ParkourDir;
}

export interface ParkourMapData {
  id: string;
  creatorName: string;
  cols: number;
  rows: number;
  cells: Array<ParkourCell | null>;
  spawnCol: number;
  spawnRow: number;
  checkpointCol: number | null;
  checkpointRow: number | null;
  solvable: boolean;
  valid: boolean; // false if timer expired without a solvable checkpoint
  createdAt: string;
}

export interface ParkourRecord {
  id: string;
  playerName: string;
  creatorName: string;
  timeSec: number;
  deaths: number;
  cleared: boolean;
  playedAt: string;
}

// Mini-Game 9: Xadrez (1x1 & 2x2)
export interface ChessRecord {
  id: string;
  mode: '1x1' | '2x2';
  winners: string[];
  losers: string[];
  winnerTeam: 'white' | 'black' | 'draw';
  reason: string;
  movesCount: number;
  brilliantCount: number;
  playedAt: string;
}

// Mini-Game 10: Pedra, Papel e Tesoura
export interface RpsRecord {
  id: string;
  player1: string;
  player2: string;
  winner: string | 'draw';
  p1Choice: 'rock' | 'paper' | 'scissors';
  p2Choice: 'rock' | 'paper' | 'scissors';
  playedAt: string;
}

// Mini-Game 12: Ponte Colorida (Desenho Colaborativo)
export interface BridgeMuralItem {
  id: string;
  theme: string;
  imageDataUrl: string;
  artists: string[];
  ratings: Record<string, number>;
  averageRating: number;
  createdAt: string;
}

// Mini-Game 11: Chão de Lava (Global Background Mode)
export interface LavaGlobalConfig {
  enabled: boolean;
  place: 'inside' | 'outside';
  durationSec: number;
  showerEnabled: boolean;
  lastCheckedAt: number;
}

// Mini-Game 13: Esconde-Esconde
export interface HideSeekHiderResult {
  name: string;
  found: boolean;
  foundAtSec: number | null;
  minutesHidden: number;
  points: number;
}

export interface HideSeekRecord {
  id: string;
  seekerName: string;
  foundCount: number;
  totalHiders: number;
  seekerPoints: number;
  durationSec: number;
  hiders: HideSeekHiderResult[];
  playedAt: string;
}

// Mini-Game 14: Descubra o Impostor (Palavra Secreta)
export interface ImpostorWordRecord {
  id: string;
  category: string;
  groupWord: string;
  impostorWord: string;
  winner: 'group' | 'impostor';
  impostors: string[];
  players: Array<{
    name: string;
    isImpostor: boolean;
    eliminated: boolean;
  }>;
  roundsPlayed: number;
  playedAt: string;
}
