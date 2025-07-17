

import type { Grid, Position } from '../types';
import { TileType } from '../types';

function shuffle<T,>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}


export const generateMaze = (gridWidth: number, gridHeight: number): { grid: Grid; floorTiles: Position[] } => {
  const grid: Grid = Array.from({ length: gridHeight }, () =>
    Array.from({ length: gridWidth }, () => ({ type: TileType.WALL }))
  );

  const isInside = (p: Position) =>
    p.x >= 1 && p.x < gridWidth - 1 && p.y >= 1 && p.y < gridHeight - 1;

  const carve = (x: number, y: number) => {
    grid[y][x].type = TileType.FLOOR;
    const directions = shuffle([
      { x: 0, y: -2 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
      { x: -2, y: 0 },
    ]);

    for (const dir of directions) {
      const newX = x + dir.x;
      const newY = y + dir.y;
      const wallX = x + dir.x / 2;
      const wallY = y + dir.y / 2;

      if (isInside({ x: newX, y: newY }) && grid[newY][newX].type === TileType.WALL) {
        grid[wallY][wallX].type = TileType.FLOOR;
        carve(newX, newY);
      }
    }
  };

  // Start carving from a random odd-numbered coordinate to add variety
  const startX = Math.floor(Math.random() * ((gridWidth - 1) / 2)) * 2 + 1;
  const startY = Math.floor(Math.random() * ((gridHeight - 1) / 2)) * 2 + 1;
  carve(startX, startY);

  // Create parallel tunnels and ensure they connect to the maze
  const tunnelX = Math.floor(Math.random() * ((gridWidth - 1) / 2)) * 2 + 1;
  const tunnelY = Math.floor(Math.random() * ((gridHeight - 1) / 2)) * 2 + 1;

  // Top/Bottom Tunnels
  grid[0][tunnelX].type = TileType.TUNNEL;
  grid[1][tunnelX].type = TileType.FLOOR;
  grid[gridHeight - 1][tunnelX].type = TileType.TUNNEL;
  grid[gridHeight - 2][tunnelX].type = TileType.FLOOR;
  
  // Left/Right Tunnels
  grid[tunnelY][0].type = TileType.TUNNEL;
  grid[tunnelY][1].type = TileType.FLOOR;
  grid[tunnelY][gridWidth - 1].type = TileType.TUNNEL;
  grid[tunnelY][gridWidth - 2].type = TileType.FLOOR;


  const floorTiles: Position[] = [];
  for (let y = 0; y < gridHeight; y++) {
    for (let x = 0; x < gridWidth; x++) {
      // Any tile that is not a wall is a "floor tile" for spawning/pathing purposes
      if (grid[y][x].type !== TileType.WALL) {
        floorTiles.push({ x, y });
      }
    }
  }

  return { grid, floorTiles: shuffle(floorTiles) };
};