

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameGrid } from './components/GameGrid';
import { KeyStatus } from './components/KeyStatus';
import { StartScreen } from './components/screens/StartScreen';
import { GameOverScreen } from './components/screens/GameOverScreen';
import { LevelCompleteScreen } from './components/screens/LevelCompleteScreen';
import { ShopScreen } from './components/screens/ShopScreen';
import { WinScreen } from './components/screens/WinScreen';
import { MiniGameModal } from './components/MiniGameModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { PauseScreen } from './components/screens/PauseScreen';
import { UpgradeStatus } from './components/UpgradeStatus';
import { generateMaze } from './utils/mazeGenerator';
import { generateFloorDetails } from './services/geminiService';
import { findPath, hasLineOfSight, findNearestFloorTile, hasStrictLineOfSight } from './utils/ai';
import { getMazeDimensions } from './utils/gameConfig';
import { getEnvironmentTheme } from './utils/environment';
import { playSound, playMusic, stopMusic, initAudio } from './utils/audio';
import type { Grid, Position, EnemyState, Keys, FloorDetails, Tile, UpgradeState, NextFloorBuffs, ShopItem, EnemyType as EType } from './types';
import { TileType, KeyType, GameStatus, EnemyType } from './types';
import { 
    ENEMY_COUNT, PLAYER_VIEW_RADIUS, ENEMY_PATROL_INTERVAL, ENEMY_CHASE_INTERVAL,
    ENEMY_SPEED_INTERVAL_MULTIPLIER_PER_KEY, SKULL_TRAP_COUNT, CLOWN_TRAP_COUNT, RED_ENEMY_SIGHT_RANGE, 
    YELLOW_ENEMY_PROXIMITY_RADIUS, SHINE_BOMB_START_COUNT, SHINE_PICKUP_COUNT, SHINE_BOMB_RADIUS,
    ITEM_SPAWN_INTERVAL, MAX_TRANSPORTER_PAIRS, KEY_REVEAL_RADIUS, SUPER_GHOST_SPAWN_TIME, 
    SUPER_GHOST_DURATION, SUPER_GHOST_REVEAL_RADIUS, BLUE_ENEMY_SIGHT_RANGE,
    BLUE_ENEMY_CHASE_INTERVAL, BLUE_ENEMY_PATROL_INTERVAL, BLUE_ENEMY_CHARGE_UP_TIME, MAX_FLOORS, TILE_SIZE
} from './constants';

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const App: React.FC = () => {
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.START_SCREEN);
  const [grid, setGrid] = useState<Grid>([]);
  const [floorTiles, setFloorTiles] = useState<Position[]>([]);
  const [playerPos, setPlayerPos] = useState<Position>({ x: 1, y: 1 });
  const [levelStartPosition, setLevelStartPosition] = useState<Position>({ x: 1, y: 1 });
  const [lastMoveDir, setLastMoveDir] = useState({ dx: 0, dy: 1 });
  const [enemies, setEnemies] = useState<EnemyState[]>([]);
  const [keys, setKeys] = useState<Keys>({ [KeyType.CIRCLE]: false, [KeyType.TRIANGLE]: false, [KeyType.SQUARE]: false });
  const [discoveredTiles, setDiscoveredTiles] = useState<boolean[][]>([]);
  const [floor, setFloor] = useState<number>(1);
  const [activeKeyMachine, setActiveKeyMachine] = useState<{ pos: Position; type: KeyType } | null>(null);
  const [nextFloorDetails, setNextFloorDetails] = useState<FloorDetails | null>(null);
  const [shines, setShines] = useState<number>(SHINE_BOMB_START_COUNT);
  const [shineBombEffect, setShineBombEffect] = useState<Position | null>(null);
  const [miniGameDifficulty, setMiniGameDifficulty] = useState<number>(1);
  const [justTeleportedFrom, setJustTeleportedFrom] = useState<Position | null>(null);
  
  // Interaction States
  const [activatableTransporter, setActivatableTransporter] = useState<{ source: Position, target: Position } | null>(null);
  const [activatableExit, setActivatableExit] = useState<Position | null>(null);
  const [activatableKeyMachine, setActivatableKeyMachine] = useState<{ pos: Position; type: KeyType } | null>(null);
  const [destinationHighlight, setDestinationHighlight] = useState<Position | null>(null);
  
  const [playerName, setPlayerName] = useState<string>('');
  const [lives, setLives] = useState<number>(3);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [currentFloorTime, setCurrentFloorTime] = useState<number>(0);
  const [cumulativeTime, setCumulativeTime] = useState<number>(0);
  const [lastFloorScore, setLastFloorScore] = useState<number>(0);
  const [speedModifier, setSpeedModifier] = useState<number>(1.0);
  
  const [persistentUpgrades, setPersistentUpgrades] = useState<UpgradeState>({ permaBubble: false, doubleHaunting: false, keyWhisperer: false, shineOverload: false, phaseChip: false });
  const [nextFloorBuffs, setNextFloorBuffs] = useState<NextFloorBuffs>({ allSeeingMap: false, bubbleShield: false, trapNullifier: false, silentSneakers: false, keyCompass: false });

  const [scoreMilestone, setScoreMilestone] = useState<number>(3000);
  const [secretDoors, setSecretDoors] = useState<Position[]>([]);
  const [notification, setNotification] = useState<string | null>(null);

  const [ghostMode, setGhostMode] = useState<{ active: boolean, timeLeft: number }>({ active: false, timeLeft: 0 });
  const [levelId, setLevelId] = useState<number>(0);
  const [showQuitConfirm, setShowQuitConfirm] = useState<boolean>(false);
  const [invincibilityTimeLeft, setInvincibilityTimeLeft] = useState<number>(0);
  const [isFinalRush, setFinalRush] = useState<boolean>(false);
  const [mapRevealedForLevel, setMapRevealedForLevel] = useState<boolean>(false);
  const [showMapRevealedModal, setShowMapRevealedModal] = useState<boolean>(false);
  const [playerHitEffect, setPlayerHitEffect] = useState<boolean>(false);
  const [hasBubbleShield, setHasBubbleShield] = useState<boolean>(false);
  const [isSneaking, setIsSneaking] = useState<boolean>(false);
  const [canPhase, setCanPhase] = useState<boolean>(false);
  const [blackoutTimeLeft, setBlackoutTimeLeft] = useState<number>(0);
  const [isGridInverted, setIsGridInverted] = useState<boolean>(false);

  const isPlayerInvincible = invincibilityTimeLeft > 0;

  const [eventTimers, setEventTimers] = useState({
      nextSecretDoor: 60,
      nextItemSpawn: 60,
      ghostSpawn: SUPER_GHOST_SPAWN_TIME / 1000,
      nextEnemySpawn: -1,
  });
  
  const ghostTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastMoveSoundTimeRef = useRef(0);
  const [gridScale, setGridScale] = useState(1);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  
  const stateRef = useRef({
      grid, secretDoors, playerPos, enemies, floorTiles, ghostMode, gameStatus, playerName, nextFloorDetails, showQuitConfirm, isPlayerInvincible, activatableTransporter, activatableExit, activatableKeyMachine, persistentUpgrades, isSneaking, canPhase
  });
  useEffect(() => {
      stateRef.current = { grid, secretDoors, playerPos, enemies, floorTiles, ghostMode, gameStatus, playerName, nextFloorDetails, showQuitConfirm, isPlayerInvincible, activatableTransporter, activatableExit, activatableKeyMachine, persistentUpgrades, isSneaking, canPhase };
  });
  
  // --- Gamepad Refs ---
  const gameLoopRef = useRef<number | null>(null);
  const lastGamepadMoveTimeRef = useRef<number>(0);
  const gamepadIndexRef = useRef<number | null>(null);
  const gamepadButtonStateRef = useRef({
      a: false, // Confirm / Activate
      b: false, // Cancel
      x: false, // Shine Bomb
      y: false, // Minigame Exit / Phase
      start: false, // Pause
      dpadLeft: false,
      dpadRight: false,
  });

  // Effect to scale the grid responsively
  useEffect(() => {
    const calculateScale = () => {
        if (gridContainerRef.current && grid.length > 0) {
            const container = gridContainerRef.current;
            const containerWidth = container.clientWidth;
            const containerHeight = container.clientHeight;

            const gridPixelWidth = grid[0].length * TILE_SIZE;
            const gridPixelHeight = grid.length * TILE_SIZE;
            
            if (gridPixelWidth === 0 || gridPixelHeight === 0) {
                setGridScale(1);
                return;
            }

            // Calculate scale to fit width and height, with some padding (95%)
            const scaleX = (containerWidth * 0.95) / gridPixelWidth;
            const scaleY = (containerHeight * 0.95) / gridPixelHeight;

            const newScale = Math.min(scaleX, scaleY);
            
            // Avoid setting a scale of 0 or negative
            setGridScale(newScale > 0 ? newScale : 1);
        }
    };

    calculateScale();
    window.addEventListener('resize', calculateScale);
    return () => window.removeEventListener('resize', calculateScale);
}, [grid, gameStatus]);


  const updateDiscoveredTiles = useCallback((pos: Position, currentDiscovered: boolean[][], targetGrid: Grid, isSetup = false) => {
    if (targetGrid.length === 0) return;

    const newDiscovered = isSetup ? currentDiscovered : currentDiscovered.map(row => [...row]);
    const newlyRevealed: Position[] = [];
    const gridHeight = targetGrid.length;
    const gridWidth = targetGrid[0].length;

    for (let y = -PLAYER_VIEW_RADIUS; y <= PLAYER_VIEW_RADIUS; y++) {
        for (let x = -PLAYER_VIEW_RADIUS; x <= PLAYER_VIEW_RADIUS; x++) {
            if (Math.sqrt(x*x + y*y) <= PLAYER_VIEW_RADIUS) {
                const checkX = pos.x + x;
                const checkY = pos.y + y;
                if (checkX >= 0 && checkX < gridWidth && checkY >= 0 && checkY < gridHeight) {
                    if (!newDiscovered[checkY][checkX]) {
                        newlyRevealed.push({x: checkX, y: checkY});
                    }
                    newDiscovered[checkY][checkX] = true;
                }
            }
        }
    }

    // Now check if any newly revealed tiles are transporters or tunnels and reveal their pairs
    newlyRevealed.forEach(p => {
        if (targetGrid.length > 0 && targetGrid[p.y] && targetGrid[p.y][p.x]) {
            const tile = targetGrid[p.y][p.x];
            if (tile.type === TileType.TRANSPORTER && tile.transporterTarget) {
                const target = tile.transporterTarget;
                if(!newDiscovered[target.y][target.x]) {
                    newDiscovered[target.y][target.x] = true;
                }
            }
            if (tile.type === TileType.TUNNEL) {
                let twinPos: Position | null = null;
                if (p.y === 0) twinPos = { x: p.x, y: gridHeight - 1 };
                else if (p.y === gridHeight - 1) twinPos = { x: p.x, y: 0 };
                else if (p.x === 0) twinPos = { x: gridWidth - 1, y: p.y };
                else if (p.x === gridWidth - 1) twinPos = { x: 0, y: p.y };

                if (twinPos && targetGrid[twinPos.y][twinPos.x].type === TileType.TUNNEL) {
                     if (!newDiscovered[twinPos.y][twinPos.x]) {
                         newDiscovered[twinPos.y][twinPos.x] = true;
                     }
                }
            }
        }
    });

    setDiscoveredTiles(newDiscovered);
  }, []);

  const clearAllTimers = useCallback(() => {
    if (ghostTimerRef.current) clearInterval(ghostTimerRef.current);
    ghostTimerRef.current = null;
  }, []);

  const setupLevel = useCallback((currentFloor: number) => {
    setGameStatus(GameStatus.LOADING);
    const { width: gridWidth, height: gridHeight } = getMazeDimensions(currentFloor);
    const theme = getEnvironmentTheme(currentFloor);

    if (currentFloor === 6) {
        setNotification("The air grows thick and humid...");
        setTimeout(() => setNotification(null), 4000);
    } else if (currentFloor === 11) {
        setNotification("A sterile chill runs down your spine...");
        setTimeout(() => setNotification(null), 4000);
    }

    const { grid: newGrid, floorTiles: allFloorTiles } = generateMaze(gridWidth, gridHeight);
    
    const interiorFloorTiles = allFloorTiles.filter(p => 
        p.x > 0 && p.x < gridWidth - 1 && p.y > 0 && p.y < gridHeight - 1
    );
    let shuffledTiles = [...interiorFloorTiles].sort(() => 0.5 - Math.random());
    setFloorTiles(allFloorTiles);

    const newPlayerPos = shuffledTiles.pop()!;
    setPlayerPos(newPlayerPos);
    setLevelStartPosition(newPlayerPos);

    // Place Keys
    const keyTypes = [KeyType.CIRCLE, KeyType.TRIANGLE, KeyType.SQUARE];
    keyTypes.forEach(keyType => {
      if (shuffledTiles.length > 0) {
        const pos = shuffledTiles.pop()!;
        newGrid[pos.y][pos.x] = { type: TileType.KEY_MACHINE, keyType };
      }
    });
    
    // Boss Floor Logic
    const isBossFloor = currentFloor % 5 === 0;
    if (isBossFloor) {
        setNotification(`BOSS FLOOR: ${currentFloor}`);
        setTimeout(() => setNotification(null), 4000);
    }

    // Place Enemies
    const enemyCount = (ENEMY_COUNT + Math.floor((currentFloor - 1) / 2)) * (isBossFloor ? 2 : 1);
    const enemyTypes = isBossFloor ? [EnemyType.ORANGE, EnemyType.BLUE] : [EnemyType.RED, EnemyType.YELLOW, EnemyType.ORANGE, EnemyType.BLUE];
    const newEnemies: EnemyState[] = [];
    let placedEnemies = 0;
    const tempTileHolder: Position[] = [];

    while (placedEnemies < enemyCount && shuffledTiles.length > 0) {
        const pos = shuffledTiles.pop()!;
        if (Math.hypot(pos.x - newPlayerPos.x, pos.y - newPlayerPos.y) > 5) {
            newEnemies.push({
                id: Date.now() + placedEnemies,
                ...pos,
                type: enemyTypes[placedEnemies % enemyTypes.length],
                lastMoveTime: Date.now(),
                patrolTarget: undefined,
                isChargingUp: false,
                isActuallyCharging: false,
            });
            placedEnemies++;
        } else {
            tempTileHolder.push(pos);
        }
    }
    shuffledTiles.push(...tempTileHolder);
    setEnemies(newEnemies);
    
    if (!nextFloorBuffs.trapNullifier) {
        const skullTrapCount = SKULL_TRAP_COUNT + Math.floor((currentFloor - 1) / 3);
        for(let i=0; i<skullTrapCount; i++) {
            if(shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x] = { type: TileType.SKULL_TRAP };
        }
        const clownTrapCount = CLOWN_TRAP_COUNT + Math.floor((currentFloor - 1) / 2);
         for(let i=0; i<clownTrapCount; i++) {
            if(shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x] = { type: TileType.CLOWN_TRAP };
        }
    }
    
    // Spawn new late-game tiles
    if (currentFloor >= 8) { // Reverse tiles start at floor 8
        const count = 1 + Math.floor((currentFloor - 8) / 2);
        for(let i=0; i<count; i++) {
            if(shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x].type = TileType.REVERSE_TILE;
        }
    }
    if (currentFloor >= 10) { // Inversion tiles start at floor 10
        const count = 1;
        for(let i=0; i<count; i++) {
            if(shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x].type = TileType.INVERSION_TILE;
        }
    }

    for(let i=0; i<SHINE_PICKUP_COUNT; i++) {
        if(shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x].type = TileType.SHINE_PICKUP;
    }
    
    // Double Haunting upgrade
    const ghostPickupCount = persistentUpgrades.doubleHaunting ? 2 : 0;
    for (let i = 0; i < ghostPickupCount; i++) {
        if (shuffledTiles.length > 0) newGrid[shuffledTiles.pop()!.y][shuffledTiles.pop()!.x].type = TileType.SUPER_GHOST_PICKUP;
    }

    if (shuffledTiles.length > 0) {
      const exitPos = shuffledTiles.pop()!;
      newGrid[exitPos.y][exitPos.x] = { type: TileType.EXIT };
    }

    setGrid(newGrid);
    setKeys({ [KeyType.CIRCLE]: false, [KeyType.TRIANGLE]: false, [KeyType.SQUARE]: false });
    
    const newDiscovered = Array.from({ length: gridHeight }, () => Array(gridWidth).fill(false));
    
    // All-Seeing Map Buff
    if (nextFloorBuffs.allSeeingMap) {
        for(let y=0; y<gridHeight; y++) for(let x=0; x<gridWidth; x++) newDiscovered[y][x] = true;
        setNotification("All-Seeing Map Active!");
        setTimeout(() => setNotification(null), 4000);
    }
    
    // Key Compass Buff
    if (nextFloorBuffs.keyCompass) {
        const keyMachine = allFloorTiles.find(p => newGrid[p.y][p.x].type === TileType.KEY_MACHINE);
        if (keyMachine) {
            for (let y = -KEY_REVEAL_RADIUS; y <= KEY_REVEAL_RADIUS; y++) for (let x = -KEY_REVEAL_RADIUS; x <= KEY_REVEAL_RADIUS; x++) {
                if (Math.sqrt(x*x + y*y) <= KEY_REVEAL_RADIUS) {
                    const cX = keyMachine.x+x, cY = keyMachine.y+y;
                    if (cX >= 0 && cX < gridWidth && cY >= 0 && cY < gridHeight) newDiscovered[cY][cX] = true;
                }
            }
        }
        setNotification("Key Compass Active!");
        setTimeout(() => setNotification(null), 4000);
    }

    updateDiscoveredTiles(newPlayerPos, newDiscovered, newGrid, true);
    
    setCurrentFloorTime(0);
    setSpeedModifier(1.0);
    setSecretDoors([]);
    setJustTeleportedFrom(null);
    setGhostMode({ active: false, timeLeft: 0 });
    setInvincibilityTimeLeft(0);
    setActivatableTransporter(null);
    setActivatableExit(null);
    setActivatableKeyMachine(null);
    setDestinationHighlight(null);
    setFinalRush(false);
    setMapRevealedForLevel(false);
    setBlackoutTimeLeft(0);
    setIsGridInverted(false);
    
    // Handle buffs
    setHasBubbleShield(nextFloorBuffs.bubbleShield || persistentUpgrades.permaBubble);
    if(nextFloorBuffs.bubbleShield || persistentUpgrades.permaBubble) {
        setNotification("Bubble Shield Active!");
        setTimeout(() => setNotification(null), 4000);
    }
    
    setIsSneaking(nextFloorBuffs.silentSneakers);
    if (nextFloorBuffs.silentSneakers) {
        setNotification("Silent Sneakers Active!");
        setTimeout(() => setNotification(null), 4000);
        setTimeout(() => {
            setIsSneaking(false);
            setNotification("Silent Sneakers wore off!");
            setTimeout(() => setNotification(null), 4000);
        }, 20000);
    }

    setCanPhase(persistentUpgrades.phaseChip);

    clearAllTimers();
    setEventTimers({
        nextSecretDoor: 60,
        nextItemSpawn: 60,
        ghostSpawn: persistentUpgrades.doubleHaunting ? -1 : SUPER_GHOST_SPAWN_TIME / 1000,
        nextEnemySpawn: -1,
    });
    setLevelId(id => id + 1);

    setGameStatus(GameStatus.PLAYING);
    if (currentFloor < MAX_FLOORS) {
      const nextFloorTheme = getEnvironmentTheme(currentFloor + 1);
      generateFloorDetails(currentFloor + 1, nextFloorTheme.toString()).then(details => {
        setNextFloorDetails(details);
      });
    } else {
      setNextFloorDetails({ title: 'The End', description: 'The final exit awaits.' });
    }

  }, [updateDiscoveredTiles, clearAllTimers, nextFloorBuffs, persistentUpgrades]);

  const handlePlayerHit = useCallback((source: 'enemy' | 'trap', data: { id?: number; pos?: Position; tileType?: TileType; enemyType?: EType; isCharging?: boolean }) => {
    if (isPlayerInvincible || ghostMode.active) return;
    
    if (hasBubbleShield) {
        setHasBubbleShield(false);
        playSound('trap'); // or a new sound for shield break
        setNotification("Bubble Shield popped!");
        setTimeout(() => setNotification(null), 2000);
        // Perma-bubble doesn't grant invincibility frames after breaking
        if (!persistentUpgrades.permaBubble) {
            setInvincibilityTimeLeft(1500);
        }
        return;
    }

    setPlayerHitEffect(true);
    setTimeout(() => setPlayerHitEffect(false), 400);

    setInvincibilityTimeLeft(1500);
    playSound('fail');

    const availableSpots = floorTiles.filter(p => {
        const { playerPos: pPos, enemies: currentEnemies, grid: currentGrid } = stateRef.current;
        const distFromPlayer = Math.hypot(p.x - pPos.x, p.y - pPos.y);
        return currentGrid.length > 0 && currentGrid[p.y]?.[p.x]?.type === TileType.FLOOR && distFromPlayer > PLAYER_VIEW_RADIUS * 2 &&
            !currentEnemies.some(e => e.x === p.x && e.y === p.y);
    }).sort(() => 0.5 - Math.random());
    
    const newSpot = availableSpots.length > 0 ? availableSpots[0] : null;

    if (source === 'enemy' && data.id) {
      if (data.enemyType === EnemyType.BLUE && data.isCharging) {
          // For charging blue enemies, just stop their charge. They will stay on the tile.
          setEnemies(prev => prev.map(e => (e.id === data.id ? { ...e, isActuallyCharging: false, isChargingUp: false, chargeDirection: undefined, patrolTarget: undefined, lastMoveTime: Date.now() } : e)));
      } else if (newSpot) {
          // For other enemies, teleport them away.
          setEnemies(prev => prev.map(e => (e.id === data.id ? { ...e, ...newSpot, lastMoveTime: Date.now() } : e)));
      }
    } else if (source === 'trap' && data.pos && data.tileType) {
        setGrid(prevGrid => {
            const newGrid = prevGrid.map(r => r.map(c => ({ ...c })));
            newGrid[data.pos!.y][data.pos!.x].type = TileType.FLOOR; // Clear old trap location
            if (newSpot) {
                newGrid[newSpot.y][newSpot.x].type = data.tileType!;
            }
            return newGrid;
        });
    }

    setLives(currentLives => {
        const newLives = currentLives - 1;
        if (newLives > 0) {
            setNotification("You took damage!");
            setTimeout(() => setNotification(null), 2000);
            return newLives;
        } else {
            stopMusic();
            playSound('game_over');
            setGameStatus(GameStatus.GAME_OVER);
            clearAllTimers();
            return 0;
        }
    });
  }, [isPlayerInvincible, ghostMode.active, floorTiles, clearAllTimers, hasBubbleShield, persistentUpgrades.permaBubble]);
  
  const handleTransportActivate = useCallback(() => {
    if (!activatableTransporter) return;
    playSound('teleport');
    const teleportTo = activatableTransporter.target;
    setPlayerPos(teleportTo);
    updateDiscoveredTiles(teleportTo, discoveredTiles, grid);
    setJustTeleportedFrom(teleportTo);
    setTimeout(() => setJustTeleportedFrom(null), 1000);
  }, [activatableTransporter, discoveredTiles, grid, updateDiscoveredTiles]);

  const useShineBomb = useCallback(() => {
    if (shines <= 0 || gameStatus !== GameStatus.PLAYING) return;
    
    if (grid.length === 0) return;
    const gridHeight = grid.length;
    const gridWidth = grid[0].length;
    
    const { persistentUpgrades: currentUpgrades } = stateRef.current;
    const radius = currentUpgrades.shineOverload ? SHINE_BOMB_RADIUS * 1.5 : SHINE_BOMB_RADIUS;


    setShines(prev => prev - 1);
    playSound('shine_bomb');
    setShineBombEffect(playerPos);
    setTimeout(() => setShineBombEffect(null), 500);

    const newGrid = grid.map(row => row.map(tile => ({...tile})));
    const trapsToRelocate: TileType[] = [];

    const startX = Math.max(0, playerPos.x - radius);
    const endX = Math.min(gridWidth - 1, playerPos.x + radius);
    const startY = Math.max(0, playerPos.y - radius);
    const endY = Math.min(gridHeight - 1, playerPos.y + radius);

    for (let y = startY; y <= endY; y++) {
      for (let x = startX; x <= endX; x++) {
        const canAffect = currentUpgrades.shineOverload ? true : hasLineOfSight({x,y}, playerPos, grid);
        if (canAffect && Math.hypot(x - playerPos.x, y - playerPos.y) <= radius) {
          const tileType = newGrid[y][x].type;
          if (tileType === TileType.SKULL_TRAP || tileType === TileType.CLOWN_TRAP) {
            trapsToRelocate.push(tileType);
            newGrid[y][x].type = TileType.FLOOR; 
          }
        }
      }
    }
    
    const affectedEnemyIds = new Set(
      enemies
        .filter(e => {
            const canAffect = currentUpgrades.shineOverload ? true : hasLineOfSight(e, playerPos, grid);
            return canAffect && Math.hypot(e.x - playerPos.x, e.y - playerPos.y) <= radius;
        })
        .map(e => e.id)
    );
        
    const unaffectedEnemyPositions = new Set(
        enemies
            .filter(e => !affectedEnemyIds.has(e.id))
            .map(e => `${e.x},${e.y}`)
    );

    let availableSpots = floorTiles.filter(p => {
        const distFromPlayer = Math.hypot(p.x - playerPos.x, p.y - playerPos.y);
        return newGrid[p.y][p.x].type === TileType.FLOOR && 
               distFromPlayer > PLAYER_VIEW_RADIUS * 2 &&
               !unaffectedEnemyPositions.has(`${p.x},${p.y}`);
    }).sort(() => 0.5 - Math.random()); 

    trapsToRelocate.forEach(trapType => {
        const newPos = availableSpots.pop();
        if (newPos) {
            newGrid[newPos.y][newPos.x].type = trapType;
        }
    });
    setGrid(newGrid);

    const newEnemies = enemies.map(enemy => {
        if (affectedEnemyIds.has(enemy.id)) {
            const newPos = availableSpots.pop();
            if (newPos) {
                return { ...enemy, ...newPos, lastMoveTime: Date.now() };
            }
        }
        return enemy;
    });
    setEnemies(newEnemies);

  }, [shines, gameStatus, playerPos, enemies, grid, floorTiles]);

  const handlePlayerMove = useCallback((dx: number, dy: number) => {
    if (gameStatus !== GameStatus.PLAYING) return;
    
    if (grid.length === 0) return;
    
    if (dx !== 0 || dy !== 0) {
        setLastMoveDir({ dx, dy });
    }
    
    let newPos = { x: playerPos.x + dx, y: playerPos.y + dy };
    const gridHeight = grid.length;
    const gridWidth = grid[0].length;
    
    if (justTeleportedFrom && newPos.x === justTeleportedFrom.x && newPos.y === justTeleportedFrom.y) {
        setJustTeleportedFrom(null);
    }
    
    if (newPos.x < 0 || newPos.x >= gridWidth || newPos.y < 0 || newPos.y >= gridHeight) {
        return;
    }

    const targetTile = grid[newPos.y][newPos.x];
    if (targetTile.type === TileType.WALL && !ghostMode.active) return;
    
    const newGrid = grid.map(r => r.map(c => ({...c})));

    if (targetTile.type === TileType.SHINE_PICKUP) {
        playSound('pickup');
        setShines(prev => prev + 1);
        newGrid[newPos.y][newPos.x].type = TileType.FLOOR;
        setGrid(newGrid);
    } else if (targetTile.type === TileType.SUPER_GHOST_PICKUP) {
        playSound('ghost');
        newGrid[newPos.y][newPos.x].type = TileType.FLOOR;
        setGrid(newGrid);
        
        setGhostMode({ active: true, timeLeft: SUPER_GHOST_DURATION / 1000 });
        setNotification("Ghost mode active! You can pass through walls.");
        setTimeout(() => setNotification(null), 4000);

    } else if (targetTile.type === TileType.TUNNEL) {
        playSound('teleport');
        let wrappedPos = { ...newPos };
        if (newPos.x === 0) wrappedPos.x = gridWidth - 2;
        else if (newPos.x === gridWidth - 1) wrappedPos.x = 1;
        else if (newPos.y === 0) wrappedPos.y = gridHeight - 2;
        else if (newPos.y === gridHeight - 1) wrappedPos.y = 1;
        
        setPlayerPos(wrappedPos);
        updateDiscoveredTiles(wrappedPos, discoveredTiles, grid);
        return;

    } else if (targetTile.type === TileType.SKULL_TRAP) {
        handlePlayerHit('trap', { pos: newPos, tileType: TileType.SKULL_TRAP });
        // The player moves onto the tile, which will be cleared by handlePlayerHit.
    } else if (targetTile.type === TileType.CLOWN_TRAP) {
        playSound('trap');
        const availableTeleportSpots = floorTiles.filter(p => grid[p.y][p.x].type === TileType.FLOOR && !discoveredTiles[p.y][p.x]);
        let teleportTo = newPos;
        if(availableTeleportSpots.length > 0) {
            teleportTo = availableTeleportSpots[Math.floor(Math.random() * availableTeleportSpots.length)];
        } else {
            const fallbackSpots = floorTiles.filter(p => grid[p.y][p.x].type === TileType.FLOOR);
            if (fallbackSpots.length > 0) {
                teleportTo = fallbackSpots[Math.floor(Math.random() * fallbackSpots.length)];
            }
        }
        
        setPlayerPos(teleportTo);
        updateDiscoveredTiles(teleportTo, discoveredTiles, grid);
        newGrid[newPos.y][newPos.x].type = TileType.FLOOR;
        setGrid(newGrid);
        return;
    } else if (targetTile.type === TileType.REVERSE_TILE) {
        playSound('reverse_teleport');
        setPlayerPos(levelStartPosition);
        // Reset discovered tiles
        const newDiscovered = Array.from({ length: gridHeight }, () => Array(gridWidth).fill(false));
        updateDiscoveredTiles(levelStartPosition, newDiscovered, grid, true);
        setNotification("Reversed! Back to the start.");
        setTimeout(() => setNotification(null), 4000);
        return; // Don't proceed with normal move
    } else if (targetTile.type === TileType.INVERSION_TILE) {
        playSound('inversion');
        setIsGridInverted(prev => !prev);
        newGrid[newPos.y][newPos.x].type = TileType.FLOOR; // one-time use
        setGrid(newGrid);
        setNotification("Reality inverted!");
        setTimeout(() => setNotification(null), 4000);
    }

    const now = Date.now();
    const MOVE_SOUND_THROTTLE_MS = 150;
    if (now - lastMoveSoundTimeRef.current > MOVE_SOUND_THROTTLE_MS) {
        playSound('move');
        lastMoveSoundTimeRef.current = now;
    }
    
    setPlayerPos(newPos);
    updateDiscoveredTiles(newPos, discoveredTiles, grid);

  }, [playerPos, gameStatus, grid, discoveredTiles, floorTiles, justTeleportedFrom, ghostMode.active, updateDiscoveredTiles, handlePlayerHit, levelStartPosition]);

    const handleExitLevel = useCallback(() => {
        playSound('level_complete');
        stopMusic();
        
        const minutesPassed = Math.floor((currentFloorTime - 1) / 60);
        const points = Math.max(1000 - minutesPassed * 100, 100) + (lives * 250);
        
        setLastFloorScore(points);
        setTotalScore(prev => prev + points);
        setCumulativeTime(prev => prev + currentFloorTime);
        
        clearAllTimers();
        setGameStatus(GameStatus.LEVEL_COMPLETE);
    }, [currentFloorTime, lives, clearAllTimers]);

    const handleStartMinigame = useCallback(() => {
        if (!activatableKeyMachine) return;
        playSound('minigame_start');
        const difficulty = persistentUpgrades.keyWhisperer ? 1 : (1 + Math.floor(floor / 3));
        setMiniGameDifficulty(difficulty);
        setActiveKeyMachine({ pos: activatableKeyMachine.pos, type: activatableKeyMachine.type });
        setGameStatus(GameStatus.MINI_GAME);
    }, [activatableKeyMachine, floor, persistentUpgrades.keyWhisperer]);

    const handleActivate = useCallback(() => {
        const { activatableTransporter, activatableKeyMachine, activatableExit } = stateRef.current;
        if (gameStatus !== GameStatus.PLAYING) return;

        if (activatableTransporter) {
            handleTransportActivate();
        } else if (activatableKeyMachine) {
            handleStartMinigame();
        } else if (activatableExit) {
            handleExitLevel();
        }
    }, [gameStatus, handleTransportActivate, handleStartMinigame, handleExitLevel]);
    
    const handlePhase = useCallback(() => {
        const { grid: currentGrid, playerPos: currentPos, canPhase: phaseReady } = stateRef.current;
        if (gameStatus !== GameStatus.PLAYING || !phaseReady || !currentGrid.length) return;
        
        const targetPos = { x: currentPos.x + lastMoveDir.dx, y: currentPos.y + lastMoveDir.dy };

        const gridHeight = currentGrid.length;
        const gridWidth = currentGrid[0].length;
        if (targetPos.x < 0 || targetPos.x >= gridWidth || targetPos.y < 0 || targetPos.y >= gridHeight) return;

        const targetTile = currentGrid[targetPos.y][targetPos.x];
        if (targetTile.type === TileType.WALL) {
            playSound('phase');
            setPlayerPos(targetPos);
            updateDiscoveredTiles(targetPos, discoveredTiles, currentGrid);
            setCanPhase(false);
            setNotification("Phase Chip used!");
            setTimeout(() => setNotification(null), 2000);
        }

    }, [gameStatus, lastMoveDir, discoveredTiles, updateDiscoveredTiles]);

    // Check for activatable elements based on player position
    useEffect(() => {
        if (gameStatus !== GameStatus.PLAYING || grid.length === 0) {
            setActivatableTransporter(null);
            setActivatableExit(null);
            setActivatableKeyMachine(null);
            setDestinationHighlight(null);
            return;
        }

        const currentTile = grid[playerPos.y][playerPos.x];
        let transporterFound = false;
        let exitFound = false;
        let keyMachineFound = false;

        if (currentTile.type === TileType.TRANSPORTER && currentTile.transporterTarget && 
            (!justTeleportedFrom || playerPos.x !== justTeleportedFrom.x || playerPos.y !== justTeleportedFrom.y)) {
            if (!activatableTransporter) playSound('teleport_ready');
            setActivatableTransporter({ source: playerPos, target: currentTile.transporterTarget });
            setDestinationHighlight(currentTile.transporterTarget);
            transporterFound = true;
        }

        if (currentTile.type === TileType.EXIT && Object.values(keys).every(k => k)) {
            if (!activatableExit) playSound('exit_ready');
            setActivatableExit(playerPos);
            exitFound = true;
        }
        
        if (currentTile.type === TileType.KEY_MACHINE && currentTile.keyType && !keys[currentTile.keyType]) {
            const isOnCooldown = currentTile.cooldownUntil && currentTile.cooldownUntil > Date.now();
            if (!isOnCooldown) {
                if (!activatableKeyMachine) playSound('key_machine_ready');
                setActivatableKeyMachine({ pos: playerPos, type: currentTile.keyType });
                keyMachineFound = true;
            }
        }

        if (!transporterFound) {
            if(activatableTransporter) setActivatableTransporter(null);
            if(destinationHighlight) setDestinationHighlight(null);
        }
        if (!exitFound && activatableExit) setActivatableExit(null);
        if (!keyMachineFound && activatableKeyMachine) setActivatableKeyMachine(null);

    }, [playerPos, grid, gameStatus, justTeleportedFrom, keys, activatableTransporter, activatableExit, activatableKeyMachine, destinationHighlight]);

    const togglePause = useCallback(() => {
        if (gameStatus === GameStatus.PLAYING) {
            playSound('pause_in');
            stopMusic();
            setGameStatus(GameStatus.PAUSED);
        } else if (gameStatus === GameStatus.PAUSED) {
            playSound('pause_out');
            playMusic('/ambient-music.mp3');
            setShowQuitConfirm(false);
            setGameStatus(GameStatus.PLAYING);
        }
    }, [gameStatus]);

    const handleQuitRequest = useCallback(() => {
        setShowQuitConfirm(true);
    }, []);
    const handleQuitConfirm = useCallback(() => {
        stopMusic();
        clearAllTimers();
        setShowQuitConfirm(false);
        setGameStatus(GameStatus.START_SCREEN);
        setGrid([]);
        setEnemies([]);
    }, [clearAllTimers]);
    const handleQuitCancel = useCallback(() => {
        setShowQuitConfirm(false);
    }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        initAudio();

        if (showQuitConfirm || showMapRevealedModal) {
            if (e.key === 'Enter') { e.preventDefault(); showQuitConfirm ? handleQuitConfirm() : setShowMapRevealedModal(false); }
            else if (e.key === 'Escape') { e.preventDefault(); showQuitConfirm ? handleQuitCancel() : setShowMapRevealedModal(false); }
            return;
        }
        
        if (gameStatus === GameStatus.SHOP) return; // Shop handles its own input

        if (e.key === 'Escape') {
            e.preventDefault();
            if (gameStatus === GameStatus.PLAYING || gameStatus === GameStatus.PAUSED) {
                togglePause();
            }
            return;
        }

        if (gameStatus !== GameStatus.PLAYING) return;

        if (e.key.toLowerCase() === 'f') { e.preventDefault(); handleActivate(); return; }
        if (e.key.toLowerCase() === 'e') { e.preventDefault(); useShineBomb(); return; }
        if (e.key.toLowerCase() === 'c') { e.preventDefault(); handlePhase(); return; }
        
        const moveMap: { [key: string]: [number, number] } = {
            ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
            ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
        };

        const move = moveMap[e.key] || moveMap[e.key.toLowerCase()];
        if (move) { e.preventDefault(); handlePlayerMove(...move); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStatus, showQuitConfirm, showMapRevealedModal, handlePlayerMove, useShineBomb, togglePause, handleQuitConfirm, handleQuitCancel, handleActivate, handlePhase]);

  // Game Loop for Enemies
  useEffect(() => {
    if (gameStatus !== GameStatus.PLAYING && gameStatus !== GameStatus.MINI_GAME || showMapRevealedModal) return;

    const GAME_LOOP_TICK_MS = 50;
    const intervalId = setInterval(() => {
      const now = Date.now();
      const { playerPos: currentPlayerPos, grid: currentGrid, floorTiles: currentFloorTiles, isSneaking: sneaking } = stateRef.current;
      const rushModifier = isFinalRush ? 0.9 : 1.0;

      setEnemies(prevEnemies => {
        let newEnemies = [...prevEnemies];
        for (let i = 0; i < newEnemies.length; i++) {
            let enemy = { ...newEnemies[i] };
            
            const distanceToPlayer = Math.hypot(enemy.x - currentPlayerPos.x, enemy.y - currentPlayerPos.y);

            if (enemy.type === EnemyType.BLUE) {
                if (enemy.isActuallyCharging && enemy.chargeDirection) {
                    if (now - enemy.lastMoveTime >= (BLUE_ENEMY_CHASE_INTERVAL * rushModifier)) {
                        const nextPos = { x: enemy.x + enemy.chargeDirection.dx, y: enemy.y + enemy.chargeDirection.dy };
                        const nextTile = currentGrid[nextPos.y]?.[nextPos.x];

                        if (!nextTile || nextTile.type === TileType.WALL) {
                            enemy.isActuallyCharging = false;
                            enemy.chargeDirection = undefined;
                            enemy.patrolTarget = undefined;
                        } else {
                            enemy.x = nextPos.x;
                            enemy.y = nextPos.y;
                        }
                        enemy.lastMoveTime = now;
                    }
                } else if (enemy.isChargingUp) {
                    if (now - (enemy.chargeUpStartTime ?? 0) >= BLUE_ENEMY_CHARGE_UP_TIME) {
                        enemy.isChargingUp = false;
                        enemy.isActuallyCharging = true;
                        enemy.lastMoveTime = now;
                    }
                } else {
                    const sightCheck = hasStrictLineOfSight(enemy, currentPlayerPos, currentGrid);
                    if (!sneaking && distanceToPlayer < BLUE_ENEMY_SIGHT_RANGE && sightCheck.hasSight) {
                        enemy.isChargingUp = true;
                        enemy.chargeUpStartTime = now;
                        enemy.chargeDirection = sightCheck.direction!;
                        enemy.lastMoveTime = now;
                    } else {
                        if (now - enemy.lastMoveTime >= (BLUE_ENEMY_PATROL_INTERVAL * rushModifier)) {
                           if (!enemy.patrolTarget || (enemy.x === enemy.patrolTarget.x && enemy.y === enemy.patrolTarget.y) || currentGrid[enemy.patrolTarget.y]?.[enemy.patrolTarget.x]?.type === TileType.WALL) {
                                enemy.patrolTarget = currentFloorTiles[Math.floor(Math.random() * currentFloorTiles.length)];
                            }
                            const path = findPath(enemy, enemy.patrolTarget, currentGrid);
                            if (path && path.length > 1) {
                                enemy.x = path[1].x;
                                enemy.y = path[1].y;
                            } else {
                                enemy.patrolTarget = undefined; 
                            }
                            enemy.lastMoveTime = now;
                        }
                    }
                }
                newEnemies[i] = enemy;
                continue;
            }

            let isChasing = false;
            const proximityRadius = YELLOW_ENEMY_PROXIMITY_RADIUS;

            if (!sneaking) {
                switch (enemy.type) {
                    case EnemyType.RED:
                        if (distanceToPlayer < RED_ENEMY_SIGHT_RANGE && hasLineOfSight(enemy, currentPlayerPos, currentGrid)) isChasing = true;
                        break;
                    case EnemyType.YELLOW:
                        if (distanceToPlayer < proximityRadius) isChasing = true;
                        break;
                    case EnemyType.ORANGE:
                        if ((distanceToPlayer < RED_ENEMY_SIGHT_RANGE && hasLineOfSight(enemy, currentPlayerPos, currentGrid)) || distanceToPlayer < proximityRadius) isChasing = true;
                        break;
                }
            }
            
            const requiredInterval = (isChasing ? ENEMY_CHASE_INTERVAL : ENEMY_PATROL_INTERVAL) * speedModifier * rushModifier;
            if (now - enemy.lastMoveTime < requiredInterval) continue;

            let nextPos = { x: enemy.x, y: enemy.y };
            const targetPos = isChasing ? currentPlayerPos : enemy.patrolTarget;

            if (isChasing) enemy.patrolTarget = undefined;
            else if (!targetPos || (enemy.x === targetPos.x && enemy.y === targetPos.y) || currentGrid[targetPos.y]?.[targetPos.x]?.type === TileType.WALL) {
                enemy.patrolTarget = currentFloorTiles[Math.floor(Math.random() * currentFloorTiles.length)];
            }

            const path = findPath(enemy, targetPos || enemy.patrolTarget!, currentGrid);
            if (path && path.length > 1) nextPos = { x: path[1].x, y: path[1].y };
            else if (!isChasing) enemy.patrolTarget = undefined;

            newEnemies[i] = { ...enemy, ...nextPos, lastMoveTime: now };
        }
        return newEnemies;
      });
    }, GAME_LOOP_TICK_MS);

    return () => clearInterval(intervalId);
  }, [gameStatus, speedModifier, isFinalRush, showMapRevealedModal]);
  
  // Timers that pause
  useEffect(() => {
    if ((gameStatus === GameStatus.PLAYING || gameStatus === GameStatus.MINI_GAME) && !showMapRevealedModal) {
      const timerId = setInterval(() => setCurrentFloorTime(t => t + 1), 1000);
      return () => clearInterval(timerId);
    }
  }, [gameStatus, showMapRevealedModal]);

    useEffect(() => {
        if (ghostTimerRef.current) clearInterval(ghostTimerRef.current);
        if (ghostMode.active && gameStatus === GameStatus.PLAYING && !showMapRevealedModal) {
            ghostTimerRef.current = setInterval(() => {
                setGhostMode(prev => {
                    const newTimeLeft = prev.timeLeft - 1;
                    if (newTimeLeft <= 0) {
                        setNotification("Ghost mode expired.");
                        setTimeout(() => setNotification(null), 4000);
                        const { playerPos: currentPos, grid: currentGrid } = stateRef.current;
                        if (currentGrid.length > 0 && currentGrid[currentPos.y][currentPos.x].type === TileType.WALL) {
                            setPlayerPos(findNearestFloorTile(currentPos, currentGrid));
                        }
                        return { active: false, timeLeft: 0 };
                    }
                    return { ...prev, timeLeft: newTimeLeft };
                });
            }, 1000);
        }
        return () => { if (ghostTimerRef.current) clearInterval(ghostTimerRef.current); };
    }, [ghostMode.active, gameStatus, showMapRevealedModal]);

    useEffect(() => {
        if (invincibilityTimeLeft <= 0 || gameStatus !== GameStatus.PLAYING || showMapRevealedModal) {
            return;
        }
        const timerId = setTimeout(() => {
            setInvincibilityTimeLeft(t => Math.max(0, t - 100)); // Tick every 100ms
        }, 100);
        return () => clearTimeout(timerId);
    }, [invincibilityTimeLeft, gameStatus, showMapRevealedModal]);

    useEffect(() => {
        if (blackoutTimeLeft > 0 && gameStatus === GameStatus.PLAYING) {
            const timerId = setTimeout(() => {
                const newTime = blackoutTimeLeft - 1;
                setBlackoutTimeLeft(newTime);
                if (newTime <= 0) {
                    playSound('blackout_off');
                }
            }, 1000);
            return () => clearTimeout(timerId);
        }
    }, [blackoutTimeLeft, gameStatus]);

    const spawnItems = useCallback(() => {
        setGrid(prevGrid => {
            const { playerPos, enemies, floorTiles } = stateRef.current;
            if (prevGrid.length === 0) return prevGrid;
            const newGrid = prevGrid.map(r => r.map(c => ({...c})));
            const occupied = new Set([`${playerPos.x},${playerPos.y}`, ...enemies.map(e => `${e.x},${e.y}`)]);
            const available = floorTiles.filter(p => newGrid[p.y][p.x].type === TileType.FLOOR && !occupied.has(`${p.x},${p.y}`)).sort(() => 0.5 - Math.random());
            
            if (available.length < 2) return newGrid;

            if (Math.random() > 0.4) {
                const pos = available.pop()!;
                newGrid[pos.y][pos.x] = { type: TileType.SHINE_PICKUP };
            } else {
                const currentTransporters = newGrid.flat().filter(t => t.type === TileType.TRANSPORTER).length;
                if (currentTransporters < MAX_TRANSPORTER_PAIRS * 2 && available.length >= 2) {
                    const pos1 = available.pop()!;
                    const pos2 = available.pop()!;
                    newGrid[pos1.y][pos1.x] = { type: TileType.TRANSPORTER, transporterTarget: pos2 };
                    newGrid[pos2.y][pos2.x] = { type: TileType.TRANSPORTER, transporterTarget: pos1 };
                }
            }
            playSound('item_spawn');
            return newGrid;
        });
    }, []);

    const createSecretDoor = useCallback(() => {
        const { grid, secretDoors } = stateRef.current;
        if (grid.length === 0) return;
        const gridHeight = grid.length;
        const gridWidth = grid[0].length;
        const openableWalls: Position[] = [];
        const currentSecretDoors = new Set(secretDoors.map(p => `${p.x},${p.y}`));
        for (let y = 1; y < gridHeight - 1; y++) {
            for (let x = 1; x < gridWidth - 1; x++) {
                if (grid[y][x].type === TileType.WALL && !currentSecretDoors.has(`${x},${y}`)) {
                    const isH = grid[y][x-1].type !== TileType.WALL && grid[y][x+1].type !== TileType.WALL;
                    const isV = grid[y-1][x].type !== TileType.WALL && grid[y+1][x].type !== TileType.WALL;
                    if ((isH && grid[y-1][x].type === TileType.WALL && grid[y+1][x].type === TileType.WALL) || 
                        (isV && grid[y][x-1].type === TileType.WALL && grid[y][x+1].type === TileType.WALL)) {
                        openableWalls.push({ x, y });
                    }
                }
            }
        }
        if (openableWalls.length > 0) {
            const newDoorPos = openableWalls[Math.floor(Math.random() * openableWalls.length)];
            setGrid(prevGrid => {
                const newGrid = prevGrid.map(r => r.map(c => ({ ...c })));
                newGrid[newDoorPos.y][newDoorPos.x].type = TileType.FLOOR;
                return newGrid;
            });
            setSecretDoors(prev => [...prev, newDoorPos]);
            playSound('secret_door');
            setNotification("A hidden passage has been revealed!");
            setTimeout(() => setNotification(null), 4000);
        }
    }, []);

    const spawnGhostPowerup = useCallback(() => {
        setGrid(prevGrid => {
            if (prevGrid.length === 0) return prevGrid;
            const { playerPos, enemies, floorTiles } = stateRef.current;
            const newGrid = prevGrid.map(r => r.map(c => ({...c})));
            const occupied = new Set([`${playerPos.x},${playerPos.y}`, ...enemies.map(e => `${e.x},${e.y}`)]);
            const available = floorTiles.filter(p => newGrid[p.y][p.x].type === TileType.FLOOR && !occupied.has(`${p.x},${p.y}`)).sort(() => 0.5 - Math.random());
            
            if (available.length < 1) return newGrid;

            const pos = available.pop()!;
            newGrid[pos.y][pos.x] = { type: TileType.SUPER_GHOST_PICKUP };
            playSound('item_spawn');
            setNotification("A Super Ghost power-up has appeared!");
            setTimeout(() => setNotification(null), 4000);

            setDiscoveredTiles(currentDiscovered => {
              const newDiscovered = currentDiscovered.map(row => [...row]);
              const gridHeight = currentDiscovered.length;
              const gridWidth = currentDiscovered[0].length;
              for (let y = -SUPER_GHOST_REVEAL_RADIUS; y <= SUPER_GHOST_REVEAL_RADIUS; y++) {
                for (let x = -SUPER_GHOST_REVEAL_RADIUS; x <= SUPER_GHOST_REVEAL_RADIUS; x++) {
                    if (Math.sqrt(x * x + y * y) <= SUPER_GHOST_REVEAL_RADIUS) {
                        const checkX = pos.x + x;
                        const checkY = pos.y + y;
                        if (checkX >= 0 && checkX < gridWidth && checkY >= 0 && checkY < gridHeight) {
                            newDiscovered[checkY][checkX] = true;
                        }
                    }
                }
              }
              return newDiscovered;
            });

            return newGrid;
        });
    }, []);
    
    const spawnEnemy = useCallback(() => {
        setEnemies(prevEnemies => {
            const { playerPos, floorTiles, grid } = stateRef.current;
            if (grid.length === 0) return prevEnemies;

            const availableSpawnPoints = floorTiles.filter(p => Math.hypot(p.x - playerPos.x, p.y - playerPos.y) > PLAYER_VIEW_RADIUS * 2 && !prevEnemies.some(e => e.x === p.x && e.y === p.y) && grid[p.y][p.x].type === TileType.FLOOR).sort(() => 0.5 - Math.random());
            
            if (availableSpawnPoints.length > 0) {
                const spawnPoint = availableSpawnPoints[0];
                const enemyTypes = [EnemyType.RED, EnemyType.YELLOW, EnemyType.ORANGE, EnemyType.BLUE];
                const newEnemy: EnemyState = { 
                    id: Date.now(), 
                    ...spawnPoint, 
                    type: enemyTypes[Math.floor(Math.random() * enemyTypes.length)], 
                    lastMoveTime: Date.now(), 
                    isChargingUp: false, 
                    isActuallyCharging: false 
                };
                playSound('enemy_spawn');
                return [...prevEnemies, newEnemy];
            }
            return prevEnemies;
        });
    }, []);

   useEffect(() => {
    if (gameStatus !== GameStatus.PLAYING && gameStatus !== GameStatus.MINI_GAME) return;

    if (currentFloorTime > 10 && blackoutTimeLeft <= 0 && floor >= 6 && Math.random() < 0.01) { // 1% chance per second
        setBlackoutTimeLeft(10);
        playSound('blackout_on');
        setNotification("BLACKOUT!");
        setTimeout(() => setNotification(null), 2000);
    }
    
    const newTimers = { ...eventTimers };
    let timersChanged = false;

    if (isFinalRush && newTimers.nextEnemySpawn !== -1 && currentFloorTime >= newTimers.nextEnemySpawn) {
        spawnEnemy();
        newTimers.nextEnemySpawn += 15; // Spawn every 15 seconds
        timersChanged = true;
    }

    if (newTimers.ghostSpawn !== -1 && currentFloorTime >= (SUPER_GHOST_SPAWN_TIME / 1000)) {
        spawnGhostPowerup(); newTimers.ghostSpawn = -1; timersChanged = true;
    }
    if (currentFloorTime >= 60) {
        if (newTimers.nextSecretDoor !== -1 && currentFloorTime >= newTimers.nextSecretDoor) {
            createSecretDoor(); newTimers.nextSecretDoor += 60; timersChanged = true;
        }
        if (newTimers.nextItemSpawn !== -1 && currentFloorTime >= newTimers.nextItemSpawn) {
            spawnItems(); newTimers.nextItemSpawn += ITEM_SPAWN_INTERVAL / 1000; timersChanged = true;
        }
    }
    if (timersChanged) setEventTimers(newTimers);
  }, [currentFloorTime, gameStatus, eventTimers, spawnGhostPowerup, createSecretDoor, spawnItems, isFinalRush, spawnEnemy, blackoutTimeLeft, floor]);
    
  useEffect(() => {
    if (gameStatus !== GameStatus.PLAYING && gameStatus !== GameStatus.MINI_GAME) return;
    if (isPlayerInvincible || ghostMode.active) return;
    for (const enemy of enemies) {
        if (enemy.x === playerPos.x && enemy.y === playerPos.y) {
            handlePlayerHit('enemy', { id: enemy.id, enemyType: enemy.type, isCharging: enemy.isActuallyCharging });
            break;
        }
    }
  }, [playerPos, enemies, gameStatus, handlePlayerHit, isPlayerInvincible, ghostMode.active, hasBubbleShield]);

  useEffect(() => {
    if (totalScore >= scoreMilestone && scoreMilestone > 0) {
      setLives(prev => prev + 1);
      setScoreMilestone(prev => prev + 3000);
      playSound('extra_life');
      setNotification("Extra Life! Keep it up!");
      setTimeout(() => setNotification(null), 4000);
    }
  }, [totalScore, scoreMilestone]);

  useEffect(() => {
    if (gameStatus !== GameStatus.PLAYING || mapRevealedForLevel || grid.length === 0 || !discoveredTiles || discoveredTiles.length === 0) return;

    let floorTileCount = 0;
    let discoveredFloorTileCount = 0;

    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[0].length; x++) {
            if (grid[y][x].type !== TileType.WALL) {
                floorTileCount++;
                if (discoveredTiles[y] && discoveredTiles[y][x]) {
                    discoveredFloorTileCount++;
                }
            }
        }
    }
    
    if (floorTileCount === 0) return;

    if (floorTileCount === discoveredFloorTileCount) {
        setMapRevealedForLevel(true);
        setShowMapRevealedModal(true);
        setTotalScore(s => s + 500);
        playSound('extra_life');
    }

  }, [discoveredTiles, grid, gameStatus, mapRevealedForLevel]);

  const startGame = () => {
    if (!playerName.trim()) return;
    playMusic('/ambient-music.mp3');
    setFloor(1);
    setLives(3);
    setScoreMilestone(3000);
    setShines(SHINE_BOMB_START_COUNT);
    setTotalScore(0);
    setLastFloorScore(0);
    setCumulativeTime(0);
    setPersistentUpgrades({ permaBubble: false, doubleHaunting: false, keyWhisperer: false, shineOverload: false, phaseChip: false });
    setNextFloorBuffs({ allSeeingMap: false, bubbleShield: false, trapNullifier: false, silentSneakers: false, keyCompass: false });
    setupLevel(1);
  };

  const restartGame = () => startGame();
  
  const goToShop = () => setGameStatus(GameStatus.SHOP);

  const nextLevel = useCallback(() => {
      if (floor >= MAX_FLOORS) {
          stopMusic();
          setGameStatus(GameStatus.WIN);
          return;
      }
      playMusic('/ambient-music.mp3');
      // Clear buffs for the next level
      setNextFloorBuffs({ allSeeingMap: false, bubbleShield: false, trapNullifier: false, silentSneakers: false, keyCompass: false });

      const nextFloorNum = floor + 1;
      setFloor(nextFloorNum);
      setGameStatus(GameStatus.LOADING);
      setTimeout(() => setupLevel(nextFloorNum), 500);
  }, [floor, setupLevel]);

  const handlePurchase = useCallback((item: ShopItem) => {
      setShines(s => s - item.cost);
      if (item.type === 'one-time') {
          setNextFloorBuffs(buffs => ({ ...buffs, [item.id]: true }));
      } else if (item.type === 'persistent') {
          setPersistentUpgrades(upgrades => ({ ...upgrades, [item.id]: true }));
      } else if (item.id === 'heart') {
          setLives(l => Math.min(l + 1, 5));
      }
  }, []);

  const handleMiniGameComplete = (result: 'success' | 'failure' | 'abort') => {
      if (!activeKeyMachine) {
          setGameStatus(GameStatus.PLAYING);
          return;
      }
      const { pos, type } = activeKeyMachine;
      if (result === 'success') {
          playSound('success');
          const updatedKeys = { ...keys, [type]: true };
          setKeys(updatedKeys);
          setSpeedModifier(prev => prev * ENEMY_SPEED_INTERVAL_MULTIPLIER_PER_KEY);

          const allKeysNowCollected = Object.values(updatedKeys).every(k => k);
          if (allKeysNowCollected && !isFinalRush) {
              setFinalRush(true);
              setNotification("The exit is open! The maze grows restless...");
              setTimeout(() => setNotification(null), 4000);
              setEventTimers(prev => ({ ...prev, nextEnemySpawn: currentFloorTime + 15 }));
          }

          const newGrid = grid.map(r => r.map(c => ({...c})));
          newGrid[pos.y][pos.x].type = TileType.FLOOR;
          setGrid(newGrid);
          const uncollectedKeys = Object.keys(KeyType).filter(k => !updatedKeys[k as KeyType]);
          if (grid.length === 0) return;
          const gridHeight = grid.length, gridWidth = grid[0].length;
          let revealPos: Position | null = null;
          if (uncollectedKeys.length > 0) {
              const keyToReveal = uncollectedKeys[0] as KeyType;
              for (let y=0; y<gridHeight; y++) for (let x=0; x<gridWidth; x++) if (grid[y][x].keyType === keyToReveal) revealPos = {x, y};
          } else {
              for (let y=0; y<gridHeight; y++) for (let x=0; x<gridWidth; x++) if (grid[y][x].type === TileType.EXIT) revealPos = {x, y};
          }
          if (revealPos) {
             const finalRevealPos = revealPos;
             setDiscoveredTiles(currentDiscovered => {
                const newDiscovered = currentDiscovered.map(row => [...row]);
                for (let y = -KEY_REVEAL_RADIUS; y <= KEY_REVEAL_RADIUS; y++) for (let x = -KEY_REVEAL_RADIUS; x <= KEY_REVEAL_RADIUS; x++) {
                    if (Math.sqrt(x*x + y*y) <= KEY_REVEAL_RADIUS) {
                        const cX = finalRevealPos.x+x, cY = finalRevealPos.y+y;
                        if (cX >= 0 && cX < gridWidth && cY >= 0 && cY < gridHeight) newDiscovered[cY][cX] = true;
                    }
                }
                return newDiscovered;
             });
          }
          spawnEnemy();
      } else {
          if (result === 'abort') {
              setGrid(prevGrid => {
                  const newGrid = prevGrid.map(r => r.map(c => ({...c})));
                  if(newGrid[pos.y]?.[pos.x]) newGrid[pos.y][pos.x].cooldownUntil = Date.now() + 10000;
                  return newGrid;
              });
          }
          playSound('fail');
      }
      setActiveKeyMachine(null);
      setGameStatus(GameStatus.PLAYING);
  };
    
    // --- Gamepad Logic ---
    const handleGamepadConnected = (e: GamepadEvent) => {
        gamepadIndexRef.current = e.gamepad.index;
        setNotification("Gamepad Connected!");
        setTimeout(() => setNotification(null), 4000);
    };
    const handleGamepadDisconnected = () => {
        gamepadIndexRef.current = null;
        setNotification("Gamepad Disconnected!");
        setTimeout(() => setNotification(null), 4000);
    };
    useEffect(() => {
        window.addEventListener('gamepadconnected', handleGamepadConnected);
        window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);
        return () => {
            window.removeEventListener('gamepadconnected', handleGamepadConnected);
            window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
        };
    }, []);

    const pollGamepad = useCallback(() => {
        if (gamepadIndexRef.current === null) { gameLoopRef.current = requestAnimationFrame(pollGamepad); return; }
        const gamepad = navigator.getGamepads()[gamepadIndexRef.current];
        if (!gamepad) { gameLoopRef.current = requestAnimationFrame(pollGamepad); return; }

        const now = Date.now();
        const { a: aWasPressed, b: bWasPressed, x: xWasPressed, y: yWasPressed, start: startWasPressed, dpadLeft: dpadLeftWasPressed, dpadRight: dpadRightWasPressed } = gamepadButtonStateRef.current;
        const aIsPressed = gamepad.buttons[0].pressed, bIsPressed = gamepad.buttons[1].pressed, xIsPressed = gamepad.buttons[2].pressed, yIsPressed = gamepad.buttons[3].pressed, startIsPressed = gamepad.buttons[9].pressed;
        const dpadLeftIsPressed = gamepad.buttons[14].pressed, dpadRightIsPressed = gamepad.buttons[15].pressed;

        const aJustPressed = aIsPressed && !aWasPressed, bJustPressed = bIsPressed && !bWasPressed, xJustPressed = xIsPressed && !xWasPressed, yJustPressed = yIsPressed && !yWasPressed, startJustPressed = startIsPressed && !startWasPressed;
        const dpadLeftJustPressed = dpadLeftIsPressed && !dpadLeftWasPressed;
        const dpadRightJustPressed = dpadRightIsPressed && !dpadRightWasPressed;
        
        const { gameStatus: currentStatus, showQuitConfirm: quitConfirm } = stateRef.current;
        
        if (startJustPressed) if (currentStatus === GameStatus.PLAYING || currentStatus === GameStatus.PAUSED) togglePause();
        if (quitConfirm || showMapRevealedModal) {
            if (aJustPressed) { quitConfirm ? handleQuitConfirm() : setShowMapRevealedModal(false); }
            if (bJustPressed) { if (quitConfirm) handleQuitCancel(); }
        } else {
            switch (currentStatus) {
                case GameStatus.START_SCREEN: if (aJustPressed) document.getElementById('start-button')?.click(); break;
                case GameStatus.LEVEL_COMPLETE: if (aJustPressed) document.getElementById('next-level-button')?.click(); break;
                case GameStatus.GAME_OVER: case GameStatus.WIN: if (aJustPressed) document.getElementById('restart-button')?.click(); break;
                case GameStatus.SHOP:
                    if (aJustPressed) {
                        window.dispatchEvent(new CustomEvent('shop-confirm'));
                    } else if (dpadRightJustPressed) {
                        window.dispatchEvent(new CustomEvent('shop-navigate', { detail: { direction: 'right' }}));
                    } else if (dpadLeftJustPressed) {
                        window.dispatchEvent(new CustomEvent('shop-navigate', { detail: { direction: 'left' }}));
                    }
                    break;
                case GameStatus.PAUSED:
                    if (aJustPressed) { playSound('click'); togglePause(); }
                    if (bJustPressed) { playSound('click'); handleQuitRequest(); }
                    break;
                case GameStatus.MINI_GAME:
                    if (aJustPressed) document.getElementById('minigame-activate-button')?.click();
                    if (yJustPressed) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
                    break;
                case GameStatus.PLAYING:
                    if (aJustPressed) handleActivate();
                    if (yJustPressed) handlePhase();
                    else {
                        if (xJustPressed) useShineBomb();
                        const GAMEPAD_MOVE_DELAY = 120;
                        if (now - lastGamepadMoveTimeRef.current > GAMEPAD_MOVE_DELAY) {
                            const axes = gamepad.axes, deadZone = 0.2;
                            let dx=0, dy=0;
                            if (gamepad.buttons[12].pressed) dy = -1; else if (gamepad.buttons[13].pressed) dy = 1;
                            else if (dpadLeftIsPressed) dx = -1; else if (dpadRightIsPressed) dx = 1;
                            if (dx === 0 && dy === 0) {
                                if (Math.abs(axes[0]) > deadZone) dx = axes[0] > 0 ? 1 : -1;
                                if (Math.abs(axes[1]) > deadZone) dy = axes[1] > 0 ? 1 : -1;
                            }
                            if (dx !== 0 && dy !== 0) if (Math.abs(axes[0]) > Math.abs(axes[1])) dy = 0; else dx = 0;
                            if (dx !== 0 || dy !== 0) { handlePlayerMove(dx, dy); lastGamepadMoveTimeRef.current = now; }
                        }
                    }
                    break;
            }
        }
        gamepadButtonStateRef.current = { a: aIsPressed, b: bIsPressed, x: xIsPressed, y: yIsPressed, start: startIsPressed, dpadLeft: dpadLeftIsPressed, dpadRight: dpadRightIsPressed };
        gameLoopRef.current = requestAnimationFrame(pollGamepad);
    }, [handlePlayerMove, useShineBomb, handleActivate, handlePhase, togglePause, handleQuitRequest, handleQuitConfirm, handleQuitCancel, showMapRevealedModal]);

    useEffect(() => {
        gameLoopRef.current = requestAnimationFrame(pollGamepad);
        return () => { if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current); };
    }, [pollGamepad]);

  if (gameStatus === GameStatus.START_SCREEN) return <StartScreen onStart={startGame} playerName={playerName} setPlayerName={setPlayerName} />;
  if (gameStatus === GameStatus.GAME_OVER) return <GameOverScreen onRestart={restartGame} totalScore={totalScore} totalTime={cumulativeTime + currentFloorTime} shinesFound={shines} />;
  if (gameStatus === GameStatus.WIN) return <WinScreen onRestart={restartGame} totalScore={totalScore} playerName={playerName} />;
  if (gameStatus === GameStatus.SHOP) return <ShopScreen floor={floor} shines={shines} lives={lives} persistentUpgrades={persistentUpgrades} onPurchase={handlePurchase} onProceed={nextLevel} />;
  if (gameStatus === GameStatus.LEVEL_COMPLETE) return <LevelCompleteScreen onGoToShop={goToShop} floor={floor} nextFloorDetails={nextFloorDetails} completionTime={currentFloorTime} lastFloorScore={lastFloorScore} totalScore={totalScore} />;

  const isLoading = gameStatus === GameStatus.LOADING || grid.length === 0;

  const keyMachineCooldowns = new Map<string, number>();
  if (grid.length > 0) {
      const now = Date.now();
      for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[0].length; x++) {
          const tile = grid[y][x];
          if (tile.type === TileType.KEY_MACHINE && tile.cooldownUntil && tile.cooldownUntil > now) {
              keyMachineCooldowns.set(`${x},${y}`, Math.ceil((tile.cooldownUntil - now) / 1000));
          }
      }
  }

  return (
    <main className="w-screen h-screen bg-gray-950 flex flex-col md:flex-row font-inter text-gray-300 relative">
      <aside className="w-full md:w-80 lg:w-96 bg-gray-900 p-6 flex-shrink-0 flex md:flex-col gap-8 border-b-2 md:border-b-0 md:border-r-2 border-gray-700">
          {gameStatus === GameStatus.MINI_GAME && activeKeyMachine ? (
            <div className="w-full h-full flex flex-col justify-center">
                <MiniGameModal keyType={activeKeyMachine.type} onComplete={handleMiniGameComplete} requiredSuccesses={miniGameDifficulty}/>
            </div>
          ) : (
            <>
                <div className="flex-1">
                    <h2 className="text-3xl lg:text-4xl font-bold font-vt323 text-cyan-400 whitespace-nowrap">FLOOR {floor}</h2>
                    <div className="flex justify-between items-baseline mt-2">
                        <p className="text-lg font-bold text-gray-400 uppercase tracking-wider">Player</p>
                        <p className="text-2xl font-vt323 text-white">{playerName}</p>
                    </div>
                    <div className="flex justify-between items-baseline mt-1">
                        <p className="text-lg font-bold text-gray-400 uppercase tracking-wider">Time</p>
                        <p className="text-2xl font-vt323 text-white">{formatTime(currentFloorTime)}</p>
                    </div>
                    <div className="flex justify-between items-baseline mt-1">
                        <p className="text-lg font-bold text-gray-400 uppercase tracking-wider">Lives</p>
                        <p className="text-2xl font-vt323 text-white">❤️ {lives}</p>
                    </div>
                    <div className="flex justify-between items-baseline mt-1">
                        <p className="text-lg font-bold text-gray-400 uppercase tracking-wider">Total Score</p>
                        <p className="text-2xl font-vt323 text-cyan-300">{totalScore.toLocaleString()}</p>
                    </div>
                </div>
                <div className="flex-1 md:flex-grow">
                  <KeyStatus keys={keys} shines={shines} />
                  <UpgradeStatus upgrades={persistentUpgrades} />
                  {ghostMode.active && (
                    <div className="mt-6 text-center">
                      <h3 className="text-lg font-bold text-cyan-400 uppercase tracking-widest text-center mb-2">GHOST MODE</h3>
                      <div className="flex items-center justify-center gap-3 bg-gray-800/50 rounded-lg p-2">
                        <span className="text-3xl animate-pulse">👻</span>
                        <span className="text-2xl font-bold text-white">{ghostMode.timeLeft}s</span>
                      </div>
                    </div>
                  )}
                   {canPhase && (
                      <div className="mt-6 text-center animate-pulse">
                          <h3 className="text-lg font-bold text-purple-400 uppercase tracking-widest text-center mb-2">Phase Chip Ready</h3>
                          <button onClick={handlePhase} className="w-full py-2 bg-purple-600 text-white font-bold uppercase rounded-lg hover:bg-purple-500 transition-colors">Phase (C / Y)</button>
                      </div>
                  )}
                   {activatableTransporter && (
                      <div className="mt-6 text-center animate-pulse">
                          <h3 className="text-lg font-bold text-purple-400 uppercase tracking-widest text-center mb-2">Transporter Ready</h3>
                          <button onClick={handleActivate} className="w-full py-2 bg-purple-600 text-white font-bold uppercase rounded-lg hover:bg-purple-500 transition-colors">Activate (F / A)</button>
                      </div>
                  )}
                   {activatableKeyMachine && (
                      <div className="mt-6 text-center animate-pulse">
                          <h3 className="text-lg font-bold text-yellow-400 uppercase tracking-widest text-center mb-2">Key Machine Ready</h3>
                          <button onClick={handleActivate} className="w-full py-2 bg-yellow-600 text-white font-bold uppercase rounded-lg hover:bg-yellow-500 transition-colors">Calibrate (F / A)</button>
                      </div>
                  )}
                  {activatableExit && (
                      <div className="mt-6 text-center animate-pulse">
                          <h3 className="text-lg font-bold text-green-400 uppercase tracking-widest text-center mb-2">Exit Ready</h3>
                          <button onClick={handleActivate} className="w-full py-2 bg-green-600 text-white font-bold uppercase rounded-lg hover:bg-green-500 transition-colors">Proceed (F / A)</button>
                      </div>
                  )}
                </div>
            </>
          )}
      </aside>

      <div ref={gridContainerRef} className={`flex-grow bg-black flex items-center justify-center overflow-hidden relative ${gameStatus === GameStatus.PAUSED || showMapRevealedModal ? 'game-paused' : ''}`}>
          {grid.length > 0 && (
            <div style={{ transform: `scale(${gridScale})`, transformOrigin: 'center center', transition: 'transform 0.2s ease-out' }}>
                <GameGrid 
                    grid={grid} 
                    playerPos={playerPos} 
                    enemies={enemies} 
                    discoveredTiles={discoveredTiles} 
                    keys={keys} 
                    shineBombEffect={shineBombEffect} 
                    secretDoors={secretDoors} 
                    ghostModeActive={ghostMode.active} 
                    isPlayerInvincible={isPlayerInvincible} 
                    destinationHighlight={destinationHighlight} 
                    keyMachineCooldowns={keyMachineCooldowns} 
                    environment={getEnvironmentTheme(floor)} 
                    hasBubbleShield={hasBubbleShield}
                    isGridInverted={isGridInverted}
                    blackoutTimeLeft={blackoutTimeLeft}
                />
            </div>
          )}
          
          {notification && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-gray-800 border-2 border-green-500 text-green-300 font-bold px-6 py-3 rounded-lg z-50 shadow-lg notification-fade pointer-events-none">
                <p className="text-xl">{notification}</p>
            </div>
          )}
          
            {showQuitConfirm && (<ConfirmationModal message="Are you sure you want to quit? All progress will be lost." onConfirm={handleQuitConfirm} onCancel={handleQuitCancel} />)}
            {gameStatus === GameStatus.PAUSED && !showQuitConfirm && (<PauseScreen onResume={togglePause} onQuit={handleQuitRequest} />)}
            {showMapRevealedModal && (
                <ConfirmationModal
                    message={
                        <>
                           <h2 className="text-3xl font-vt323 text-cyan-300 mb-4">FEAR HAS NO FRONTIERS!</h2>
                           You've charted the depths of this haunted labyrinth.<br/>A token for your bravery! <span className="text-green-400 font-bold">+500 points</span>
                        </>
                    }
                    confirmText="Continue (Enter)"
                    onConfirm={() => setShowMapRevealedModal(false)}
                />
            )}
            {isLoading && (<div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50"><p className="text-3xl font-vt323 text-cyan-400 animate-pulse">LOADING FLOOR...</p></div>)}
      </div>

       {playerHitEffect && (
        <div className="absolute inset-0 z-[100] screen-flash-red-effect bg-red-600 pointer-events-none"></div>
      )}
    </main>
  );
};

export default App;