

import React from 'react';
import type { Grid, Position, Keys, EnemyState, Tile } from '../types';
import { TileType, KeyType, EnemyType, EnvironmentTheme } from '../types';
import { TILE_SIZE, SHINE_BOMB_RADIUS } from '../constants';

interface GameGridProps {
  grid: Grid;
  playerPos: Position;
  enemies: EnemyState[];
  discoveredTiles: boolean[][];
  keys: Keys;
  shineBombEffect: Position | null;
  secretDoors: Position[];
  ghostModeActive: boolean;
  isPlayerInvincible: boolean;
  destinationHighlight: Position | null;
  keyMachineCooldowns: Map<string, number>;
  environment: EnvironmentTheme;
  hasBubbleShield: boolean;
  isGridInverted: boolean;
  blackoutTimeLeft: number;
}

const areAllKeysCollected = (keys: Keys) => Object.values(keys).every(k => k);

const TileComponent: React.FC<{
  tile: Tile,
  isDiscovered: boolean,
  isAllKeysCollected: boolean,
  isOnCooldown: boolean,
  cooldownTime: number | undefined,
  environment: EnvironmentTheme,
}> = React.memo(({ tile, isDiscovered, isAllKeysCollected, isOnCooldown, cooldownTime, environment }) => {
  if (!isDiscovered) {
    return <div className="w-full h-full bg-black"></div>;
  }

  let tileClasses = "w-full h-full flex items-center justify-center ";
  let content = null;

    // Theme-based colors
  const themeColors = {
    [EnvironmentTheme.DUNGEON]: {
      wall: 'bg-slate-700',
      floor: 'bg-gray-900',
      tunnel: 'bg-purple-900',
      tunnelGradient: 'from-purple-800 to-indigo-900',
    },
    [EnvironmentTheme.JUNGLE]: {
      wall: 'bg-green-900 border-green-700 border',
      floor: 'bg-yellow-900/20',
      tunnel: 'bg-lime-900',
      tunnelGradient: 'from-lime-800 to-emerald-900',
    },
    [EnvironmentTheme.HOSPITAL]: {
      wall: 'bg-teal-800 border-teal-600 border-t',
      floor: 'bg-gray-800',
      tunnel: 'bg-red-900',
      tunnelGradient: 'from-red-800 to-rose-900',
    },
  };
  const colors = themeColors[environment];

  switch (tile.type) {
    case TileType.WALL:
      tileClasses += colors.wall;
      break;
    case TileType.TUNNEL:
      tileClasses += colors.tunnel + " animate-pulse";
      content = <div className={`w-full h-full bg-gradient-to-br ${colors.tunnelGradient} opacity-70`}></div>;
      break;
    case TileType.KEY_MACHINE:
      tileClasses += colors.floor;
      const keyColor = isOnCooldown ? "border-gray-600" :
        tile.keyType === KeyType.CIRCLE ? "border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.7)]" :
        tile.keyType === KeyType.TRIANGLE ? "border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.7)]" :
        "border-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.7)]";
      
      const keyShapeColor = isOnCooldown ? 'border-gray-500' :
        tile.keyType === KeyType.CIRCLE ? 'border-red-400' :
        tile.keyType === KeyType.TRIANGLE ? '#60a5fa' : // blue-400
        'border-yellow-400';

      let keyShape;
      switch(tile.keyType) {
        case KeyType.CIRCLE: keyShape = <div className={`w-1/2 h-1/2 rounded-full border-2 ${keyShapeColor}`}></div>; break;
        case KeyType.TRIANGLE: keyShape = <div style={{width: 0, height: 0, borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderBottom: `14px solid ${keyShapeColor}`}}></div>; break;
        case KeyType.SQUARE: keyShape = <div className={`w-1/2 h-1/2 border-2 ${keyShapeColor}`}></div>; break;
        default: keyShape = null;
      }
      
      const pulseClass = isOnCooldown ? "" : "animate-pulse";
      content = (
        <div className={`w-3/4 h-3/4 m-auto rounded-md border-2 ${keyColor} flex items-center justify-center ${pulseClass} relative`}>
            {keyShape}
            {isOnCooldown && cooldownTime != null && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                    <span className="font-vt323 text-lg text-white">{cooldownTime}s</span>
                </div>
            )}
        </div>
      );
      break;
    case TileType.EXIT:
       tileClasses += colors.floor;
       if (isAllKeysCollected) {
         content = <div className="w-full h-full bg-green-500 animate-subtle-pulse shadow-[0_0_20px_rgba(34,197,94,0.9)]"></div>;
       } else {
         content = <div className="w-full h-full bg-gray-600"></div>;
       }
       break;
    case TileType.SKULL_TRAP:
        tileClasses += colors.floor;
        content = <span className="text-lg">💀</span>;
        break;
    case TileType.CLOWN_TRAP:
        tileClasses += colors.floor;
        content = <span className="text-lg">🤡</span>;
        break;
    case TileType.REVERSE_TILE:
        tileClasses += colors.floor;
        content = <span className="text-xl">⏪</span>;
        break;
    case TileType.INVERSION_TILE:
        tileClasses += colors.floor;
        content = <span className="text-xl">🔄</span>;
        break;
    case TileType.SHINE_PICKUP:
        tileClasses += colors.floor;
        content = <span className="text-xl animate-pulse">✨</span>;
        break;
    case TileType.SUPER_GHOST_PICKUP:
        tileClasses += colors.floor;
        content = <span className="text-xl animate-pulse">👻</span>;
        break;
    case TileType.TRANSPORTER:
        tileClasses += colors.floor;
        content = <span className="text-xl animate-spin">🌀</span>;
        break;
    case TileType.FLOOR:
    default:
        tileClasses += colors.floor;
  }

  return <div className={tileClasses}>{content}</div>;
});

export const GameGrid: React.FC<GameGridProps> = ({ grid, playerPos, enemies, discoveredTiles, keys, shineBombEffect, secretDoors, ghostModeActive, isPlayerInvincible, destinationHighlight, keyMachineCooldowns, environment, hasBubbleShield, isGridInverted, blackoutTimeLeft }) => {
  const containerWidth = grid[0].length * TILE_SIZE;
  const containerHeight = grid.length * TILE_SIZE;
  const allKeysCollected = areAllKeysCollected(keys);

  const playerPixelPos = {
    x: (playerPos.x + 0.5) * TILE_SIZE,
    y: (playerPos.y + 0.5) * TILE_SIZE,
  };

  return (
    <div className={`relative bg-black ${isGridInverted ? 'map-inverted' : ''}`} style={{ width: containerWidth, height: containerHeight }}>
      {grid.map((row, y) => (
        row.map((tile, x) => {
          const posKey = `${x},${y}`;
          const isOnCooldown = keyMachineCooldowns.has(posKey);
          const cooldownTime = keyMachineCooldowns.get(posKey);
          return (
            <div
              key={`${x}-${y}`}
              className="absolute"
              style={{ left: x * TILE_SIZE, top: y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
            >
              <TileComponent 
                tile={tile} 
                isDiscovered={discoveredTiles[y][x]}
                isAllKeysCollected={allKeysCollected}
                isOnCooldown={isOnCooldown}
                cooldownTime={cooldownTime}
                environment={environment}
              />
            </div>
          );
        })
      ))}

      {/* Secret Doors Overlay - Always visible */}
      {secretDoors.map((door, index) => {
          const underlyingTile = grid[door.y][door.x];
          return (
            <div
                key={`secret-${index}`}
                className="absolute"
                style={{ left: door.x * TILE_SIZE, top: door.y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
            >
                <TileComponent tile={underlyingTile} isDiscovered={true} isAllKeysCollected={allKeysCollected} isOnCooldown={false} cooldownTime={undefined} environment={environment} />
                <div className="absolute inset-0 border-2 border-green-500 animate-pulse pointer-events-none"></div>
            </div>
          )
      })}

      {/* Destination Highlight */}
      {destinationHighlight && (
          <div
              className="absolute transition-all duration-100 ease-linear pointer-events-none"
              style={{ 
                left: destinationHighlight.x * TILE_SIZE, 
                top: destinationHighlight.y * TILE_SIZE, 
                width: TILE_SIZE, 
                height: TILE_SIZE 
              }}
          >
              <div className="w-full h-full rounded-full border-4 border-white animate-pulse bg-white/20"></div>
          </div>
      )}
      
      {/* Shine Bomb Effect */}
      {shineBombEffect && (
        <div
          className="absolute rounded-full bg-white/80 flash-effect pointer-events-none"
          style={{
            left: (shineBombEffect.x + 0.5) * TILE_SIZE - (SHINE_BOMB_RADIUS * TILE_SIZE),
            top: (shineBombEffect.y + 0.5) * TILE_SIZE - (SHINE_BOMB_RADIUS * TILE_SIZE),
            width: SHINE_BOMB_RADIUS * TILE_SIZE * 2,
            height: SHINE_BOMB_RADIUS * TILE_SIZE * 2,
          }}
        ></div>
      )}


      {/* Player */}
       {discoveredTiles[playerPos.y][playerPos.x] && (
        <div
            className="absolute transition-all duration-100 ease-linear"
            style={{ 
              left: playerPos.x * TILE_SIZE, 
              top: playerPos.y * TILE_SIZE, 
              width: TILE_SIZE, 
              height: TILE_SIZE,
            }}
        >
            <div className={`w-full h-full flex items-center justify-center transition-opacity duration-300 relative ${ghostModeActive ? 'opacity-60' : ''}`}>
                <div className={`w-3/4 h-3/4 bg-cyan-400 rounded-full transition-all ${ghostModeActive ? 'shadow-[0_0_15px_rgba(255,255,255,0.8)]' : 'shadow-[0_0_15px_rgba(0,255,255,0.8)]'} ${isPlayerInvincible ? 'animate-subtle-pulse opacity-50' : ''}`}></div>
                 {hasBubbleShield && (
                  <div className="absolute inset-[-4px] rounded-full border-2 border-blue-300 bg-blue-400/20 animate-subtle-pulse pointer-events-none"></div>
                )}
            </div>
        </div>
       )}

      {/* Enemies */}
      {enemies.map(enemy => {
        let enemyColor = 'bg-gray-500'; // Fallback
        let pulseClass = 'animate-pulse';

        switch (enemy.type) {
            case EnemyType.RED:
                enemyColor = 'bg-red-600 shadow-[0_0_15px_rgba(220,38,38,0.8)]';
                break;
            case EnemyType.YELLOW:
                enemyColor = 'bg-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.8)]';
                break;
            case EnemyType.ORANGE:
                enemyColor = 'bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.8)]';
                break;
            case EnemyType.BLUE:
                if (enemy.isChargingUp) {
                    enemyColor = 'bg-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.9)]';
                    pulseClass = 'animate-pulse'; // Pulse when charging up
                } else if (enemy.isActuallyCharging) {
                    enemyColor = 'bg-blue-300 shadow-[0_0_25px_rgba(147,197,253,0.9)]';
                    pulseClass = ''; // No pulse, just a bright color for the dash
                }
                else {
                    enemyColor = 'bg-blue-800 shadow-[0_0_15px_rgba(30,64,175,0.8)]';
                    pulseClass = ''; // No pulse when patrolling
                }
                break;
        }
        
        return discoveredTiles[enemy.y][enemy.x] && (
          <div
            key={enemy.id}
            className="absolute transition-all duration-500 ease-in-out"
            style={{ left: enemy.x * TILE_SIZE, top: enemy.y * TILE_SIZE, width: TILE_SIZE, height: TILE_SIZE }}
          >
             <div className="w-full h-full flex items-center justify-center">
                <div className={`w-3/4 h-3/4 ${pulseClass} ${enemyColor}`}></div>
            </div>
          </div>
        )
      })}

      {/* Blackout Effect Overlay */}
      {blackoutTimeLeft > 0 && (
          <div 
              className="absolute inset-0 bg-black pointer-events-none transition-all duration-500"
              style={{
                  mask: `radial-gradient(circle at ${playerPixelPos.x}px ${playerPixelPos.y}px, transparent 80px, black 90px)`,
                  WebkitMask: `radial-gradient(circle at ${playerPixelPos.x}px ${playerPixelPos.y}px, transparent 80px, black 90px)`,
              }}
          ></div>
      )}
    </div>
  );
};