import type { Position, Grid } from '../types';
import { TileType } from '../types';

/**
 * Finds the shortest path between two points on the grid using Breadth-First Search.
 * @returns An array of positions representing the path, or null if no path is found.
 */
export const findPath = (start: Position, end: Position, grid: Grid): Position[] | null => {
  const gridHeight = grid.length;
  if (gridHeight === 0) return null;
  const gridWidth = grid[0].length;
  
  const queue: Position[][] = [[start]];
  const visited = new Set<string>([`${start.x},${start.y}`]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const pos = path[path.length - 1];

    if (pos.x === end.x && pos.y === end.y) {
      return path;
    }

    const neighbors = [
      { x: pos.x + 1, y: pos.y },
      { x: pos.x - 1, y: pos.y },
      { x: pos.x, y: pos.y + 1 },
      { x: pos.x, y: pos.y - 1 },
    ];

    for (const neighbor of neighbors) {
      const key = `${neighbor.x},${neighbor.y}`;
      if (
        neighbor.x >= 0 && neighbor.x < gridWidth &&
        neighbor.y >= 0 && neighbor.y < gridHeight &&
        !visited.has(key) &&
        grid[neighbor.y][neighbor.x].type !== TileType.WALL
      ) {
        visited.add(key);
        const newPath = [...path, neighbor];
        queue.push(newPath);
      }
    }
  }

  return null; // No path found
};

/**
 * Checks for a clear line of sight between two points using Bresenham's line algorithm.
 * @returns True if there is a clear line of sight, false otherwise.
 */
export const hasLineOfSight = (start: Position, end: Position, grid: Grid): boolean => {
  if (grid.length === 0) return false;

  let x0 = start.x;
  let y0 = start.y;
  const x1 = end.x;
  const y1 = end.y;

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = (x0 < x1) ? 1 : -1;
  const sy = (y0 < y1) ? 1 : -1;
  let err = dx - dy;

  while (true) {
    if (x0 === x1 && y0 === y1) {
      return true;
    }
    // Check if the current cell is a wall (but not at the start or end)
    if (!(x0 === start.x && y0 === start.y) && !(x0 === end.x && y0 === end.y)) {
        if (grid[y0][x0].type === TileType.WALL) {
            return false;
        }
    }

    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
};

/**
 * Checks for a clear, strictly horizontal or vertical line of sight.
 * @returns An object with hasSight boolean and the direction if sight is clear.
 */
export const hasStrictLineOfSight = (start: Position, end: Position, grid: Grid): { hasSight: boolean; direction: { dx: number; dy: number } | null } => {
    if (grid.length === 0) return { hasSight: false, direction: null };

    // Not on the same row or column
    if (start.x !== end.x && start.y !== end.y) {
        return { hasSight: false, direction: null };
    }

    if (start.x === end.x) { // Vertical line
        const dy = start.y < end.y ? 1 : -1;
        for (let y = start.y + dy; y !== end.y; y += dy) {
            if (grid[y][start.x].type === TileType.WALL) {
                return { hasSight: false, direction: null };
            }
        }
        return { hasSight: true, direction: { dx: 0, dy } };
    }

    if (start.y === end.y) { // Horizontal line
        const dx = start.x < end.x ? 1 : -1;
        for (let x = start.x + dx; x !== end.x; x += dx) {
            if (grid[start.y][x].type === TileType.WALL) {
                return { hasSight: false, direction: null };
            }
        }
        return { hasSight: true, direction: { dx, dy: 0 } };
    }
    
    return { hasSight: false, direction: null };
};


/**
 * Finds the nearest non-wall tile from a given starting position.
 * Used as a safety feature for the Ghost power-up.
 * @returns The position of the nearest floor tile.
 */
export const findNearestFloorTile = (start: Position, grid: Grid): Position => {
  if (grid.length === 0) return start;
  
  if (grid[start.y][start.x].type !== TileType.WALL) {
    return start;
  }
  const queue: Position[] = [start];
  const visited = new Set<string>([`${start.x},${start.y}`]);
  const gridHeight = grid.length;
  const gridWidth = grid[0].length;

  while (queue.length > 0) {
    const pos = queue.shift()!;
    if (grid[pos.y][pos.x].type !== TileType.WALL) {
      return pos;
    }

    const neighbors = [
      { x: pos.x + 1, y: pos.y },
      { x: pos.x - 1, y: pos.y },
      { x: pos.x, y: pos.y + 1 },
      { x: pos.x, y: pos.y - 1 },
    ];

    for (const neighbor of neighbors) {
      const key = `${neighbor.x},${neighbor.y}`;
      if (
        neighbor.x >= 0 && neighbor.x < gridWidth &&
        neighbor.y >= 0 && neighbor.y < gridHeight &&
        !visited.has(key)
      ) {
        visited.add(key);
        queue.push(neighbor);
      }
    }
  }
  // Should not happen in a valid maze with floor tiles
  return start;
};