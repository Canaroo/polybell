

import type { ShopItem } from './types';

export const MAZE_SIZES = {
  SMALL: { width: 39, height: 25 },
  MEDIUM: { width: 59, height: 41 },
  LARGE: { width: 79, height: 55 },
};
export const TILE_SIZE = 26; // in pixels
export const PLAYER_VIEW_RADIUS = 4;
export const KEY_REVEAL_RADIUS = 5; // For revealing a key location as a reward
export const MAX_FLOORS = 15;

// --- Enemies ---
export const ENEMY_COUNT = 2; // Base count, increases with floor
export const ENEMY_PATROL_INTERVAL = 600; // ms for random patrol
export const ENEMY_CHASE_INTERVAL = 300; // ms for chasing player
export const ENEMY_SPEED_INTERVAL_MULTIPLIER_PER_KEY = 0.9; // 10% speed boost
export const RED_ENEMY_SIGHT_RANGE = 8; // in tiles
export const YELLOW_ENEMY_PROXIMITY_RADIUS = 5; // in tiles
export const BLUE_ENEMY_SIGHT_RANGE = 10; // in tiles
export const BLUE_ENEMY_PATROL_INTERVAL = 1500; // ms for slow patrol
export const BLUE_ENEMY_CHASE_INTERVAL = 80; // ms for fast charge
export const BLUE_ENEMY_CHARGE_UP_TIME = 500; // ms

// --- Traps ---
export const SKULL_TRAP_COUNT = 1; // Base count, increases with floor
export const CLOWN_TRAP_COUNT = 2; // Base count, increases with floor

// --- Shines & Shine Bombs ---
export const SHINE_BOMB_START_COUNT = 2;
export const SHINE_PICKUP_COUNT = 2;
export const SHINE_BOMB_RADIUS = 6; // in tiles

// --- Minigame ---
export const MINIGAME_REFLEX_TIME = 600; // ms

// --- Dynamic Spawning (after 1 min) ---
export const ITEM_SPAWN_INTERVAL = 20000; // ms (20 seconds)
export const MAX_TRANSPORTER_PAIRS = 3;

// --- Super Ghost Power-up ---
export const SUPER_GHOST_SPAWN_TIME = 120000; // 2 minutes
export const SUPER_GHOST_DURATION = 10000; // 10 seconds
export const SUPER_GHOST_REVEAL_RADIUS = 3;

// --- Shop Items ---
export const ONE_SHINE_ITEMS: ShopItem[] = [
    { id: 'allSeeingMap', name: 'All-Seeing Map', emoji: '🧭', cost: 1, description: 'A sacred scroll dipped in pixel dust. Know every twist, trap, and dead end before you take a single step.', type: 'one-time' },
    { id: 'bubbleShield', name: 'Bubble Shield', emoji: '🛡️', cost: 1, description: 'Shiny. Floaty. Fragile. But it will save your sorry sprite when things get pokey.', type: 'one-time' },
    { id: 'trapNullifier', name: 'Trap Nullifier', emoji: '❌', cost: 1, description: 'Deploys a microscopic janitor squad. Poof! No spikes. No surprises. No clown portals.', type: 'one-time' },
    { id: 'silentSneakers', name: 'Silent Sneakers', emoji: '👣', cost: 1, description: 'Made from 100% stealth-grade shoelaces. Glide through the maze like a ghost ninja.', type: 'one-time' },
    { id: 'keyCompass', name: 'Key Compass', emoji: '🎯', cost: 1, description: 'A whispering needle points you to one of the sacred three. Use it wisely.', type: 'one-time' },
];

export const THREE_SHINE_ITEMS: ShopItem[] = [
    { id: 'permaBubble', name: 'Perma-Bubble', emoji: '🛡️', cost: 3, description: 'A renewable shield woven from enchanted soap and stubbornness. Stay slippery, my friend.', type: 'persistent' },
    { id: 'doubleHaunting', name: 'Double Haunting', emoji: '👻', cost: 3, description: 'The spirits are feeling generous. Or maybe they\'re just bored.', type: 'persistent' },
    { id: 'keyWhisperer', name: 'Key Whisperer', emoji: '🎛️', cost: 3, description: 'Your fingers? Blessed. Your timing? Irrelevant.', type: 'persistent' },
    { id: 'shineOverload', name: 'Shine Overload', emoji: '💣', cost: 3, description: 'Supercharged sparkle tech. Guaranteed to disorient and dazzle.', type: 'persistent' },
    { id: 'phaseChip', name: 'Phase Chip', emoji: '🧿', cost: 3, description: 'Once per floor, press a button to phase through a single wall tile in front of you.', type: 'persistent' },
];

export const SIX_SHINE_ITEM: ShopItem = {
    id: 'heart', name: 'Extra Heart', emoji: '❤️', cost: 6, description: 'Gain one extra life. Maximum of 5 lives.', type: 'resource'
};
