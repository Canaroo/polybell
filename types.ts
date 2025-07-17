

export enum TileType {
  WALL = 'WALL',
  FLOOR = 'FLOOR',
  PLAYER = 'PLAYER',
  ENEMY = 'ENEMY',
  KEY_MACHINE = 'KEY_MACHINE',
  EXIT = 'EXIT',
  SKULL_TRAP = 'SKULL_TRAP',
  CLOWN_TRAP = 'CLOWN_TRAP',
  SHINE_PICKUP = 'SHINE_PICKUP',
  TRANSPORTER = 'TRANSPORTER',
  TUNNEL = 'TUNNEL',
  SUPER_GHOST_PICKUP = 'SUPER_GHOST_PICKUP',
  REVERSE_TILE = 'REVERSE_TILE',
  INVERSION_TILE = 'INVERSION_TILE',
}

export enum KeyType {
  CIRCLE = 'CIRCLE',
  TRIANGLE = 'TRIANGLE',
  SQUARE = 'SQUARE',
}

export enum EnemyType {
  RED = 'RED', // Line of sight
  YELLOW = 'YELLOW', // Proximity
  ORANGE = 'ORANGE', // Sight and Proximity
  BLUE = 'BLUE', // Thwomp Bot
}

export interface Tile {
  type: TileType;
  keyType?: KeyType;
  transporterTarget?: Position;
  cooldownUntil?: number; // For key machine cooldown
}

export interface Position {
  x: number;
  y: number;
}

export interface EnemyState extends Position {
  id: number;
  type: EnemyType;
  lastMoveTime: number;
  patrolTarget?: Position;
  isChargingUp?: boolean; // For Blue enemy, this indicates the "charge-up" phase.
  isActuallyCharging?: boolean; // For Blue enemy, this indicates it's mid-charge.
  chargeDirection?: { dx: number; dy: number };
  chargeUpStartTime?: number;
}

export type Grid = Tile[][];

export type Keys = {
  [KeyType.CIRCLE]: boolean;
  [KeyType.TRIANGLE]: boolean;
  [KeyType.SQUARE]: boolean;
};

export enum GameStatus {
  START_SCREEN,
  PLAYING,
  PAUSED,
  MINI_GAME,
  LEVEL_COMPLETE,
  GAME_OVER,
  LOADING,
  SHOP,
  WIN,
}

export interface FloorDetails {
  title: string;
  description: string;
}

export type SoundType = 'move' | 'success' | 'fail' | 'level_complete' | 'game_over' | 'click' | 'ready' | 'trap' | 'enemy_spawn' | 'shine_bomb' | 'pickup' | 'score' | 'secret_door' | 'teleport' | 'item_spawn' | 'ghost' | 'extra_life' | 'pause_in' | 'pause_out' | 'exit_ready' | 'teleport_ready' | 'key_machine_ready' | 'minigame_start' | 'shop_buy' | 'win' | 'phase' | 'blackout_on' | 'blackout_off' | 'reverse_teleport' | 'inversion';

export enum EnvironmentTheme {
  DUNGEON = 'DUNGEON',
  JUNGLE = 'JUNGLE',
  HOSPITAL = 'Hospital',
}

export type ShopItemId = 
  // 1-shine
  | 'allSeeingMap' | 'bubbleShield' | 'trapNullifier' | 'silentSneakers' | 'keyCompass'
  // 3-shine
  | 'permaBubble' | 'doubleHaunting' | 'keyWhisperer' | 'shineOverload' | 'phaseChip'
  // 6-shine
  | 'heart';

export interface ShopItem {
    id: ShopItemId;
    name: string;
    emoji: string;
    cost: number;
    description: string;
    type: 'one-time' | 'persistent' | 'resource';
}

// Buffs active only for the next floor
export interface NextFloorBuffs {
  allSeeingMap: boolean;
  bubbleShield: boolean;
  trapNullifier: boolean;
  silentSneakers: boolean;
  keyCompass: boolean;
}

// Persistent upgrades
export interface UpgradeState {
  permaBubble: boolean;
  doubleHaunting: boolean;
  keyWhisperer: boolean;
  shineOverload: boolean;
  phaseChip: boolean;
}