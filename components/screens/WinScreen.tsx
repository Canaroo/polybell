import React, { useEffect } from 'react';
import { playSound, stopMusic } from '../../utils/audio';

interface WinScreenProps {
  onRestart: () => void;
  totalScore: number;
  playerName: string;
}

export const WinScreen: React.FC<WinScreenProps> = ({ onRestart, totalScore, playerName }) => {
  useEffect(() => {
    stopMusic();
    playSound('win');
  }, []);

  const handleRestart = () => {
    playSound('click');
    onRestart();
  };

  return (
    <div className="w-full h-screen flex flex-col items-center justify-center bg-black p-4 bg-gradient-to-br from-cyan-900 to-blue-900">
      <h1 className="text-7xl md:text-8xl font-vt323 text-green-400">ESCAPE ACHIEVED</h1>
      <p className="text-2xl text-gray-200 mt-4 mb-6">Congratulations, {playerName}. You have mastered the Maze of Echoes.</p>
      <h2 className="text-5xl font-bold font-vt323 text-cyan-300 mb-10">Final Score: {totalScore.toLocaleString()}</h2>
      <button
        id="restart-button"
        onClick={handleRestart}
        className="px-12 py-4 bg-cyan-600 text-white text-2xl font-bold uppercase rounded-lg
                   hover:bg-cyan-500 hover:shadow-lg hover:shadow-cyan-500/50
                   transition-all duration-300 transform hover:scale-105"
      >
        Play Again (A)
      </button>
    </div>
  );
};
