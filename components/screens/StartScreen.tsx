
import React from 'react';
import { playSound, initAudio } from '../../utils/audio';

interface StartScreenProps {
  onStart: () => void;
  playerName: string;
  setPlayerName: (name: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart, playerName, setPlayerName }) => {
  
  const handleStart = async () => {
    if (!playerName.trim()) return;
    await initAudio(); // Initialize audio on the first user interaction
    onStart();
    playSound('click');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleStart();
    }
  }
  
  return (
    <div className="w-full h-screen flex flex-col items-center justify-center bg-gray-900 p-4">
      <h1 className="text-7xl md:text-9xl font-vt323 text-cyan-400 animate-pulse">MAZE of ECHOES</h1>
      <p className="text-xl text-gray-300 mt-4 mb-8 max-w-2xl text-center">
        The labyrinth calls to the lost. Your descent begins in the Darkest Dungeons, a place of crumbling stone and forgotten horrors. Find the exit on each floor to survive. Enter your name, if you dare.
      </p>

      <div className="flex flex-col items-center gap-6">
         <input
          type="text"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="ENTER NAME"
          maxLength={12}
          className="w-80 bg-gray-800 border-2 border-gray-600 focus:border-cyan-400 focus:outline-none rounded-lg text-center text-2xl font-vt323 text-white p-3 tracking-widest"
          autoFocus
        />
        <button
          id="start-button"
          onClick={handleStart}
          disabled={!playerName.trim()}
          className="px-12 py-4 bg-cyan-600 text-white text-2xl font-bold uppercase rounded-lg
                     hover:bg-cyan-500 hover:shadow-lg hover:shadow-cyan-500/50
                     transition-all duration-300 transform hover:scale-105
                     disabled:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Begin Descent (A)
        </button>
      </div>

    </div>
  );
};