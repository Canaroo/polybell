import React from 'react';
import { playSound } from '../../utils/audio';

interface GameOverScreenProps {
  onRestart: () => void;
  totalScore: number;
  totalTime: number;
  shinesFound: number;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const GameOverScreen: React.FC<GameOverScreenProps> = ({ onRestart, totalScore, totalTime, shinesFound }) => {
  const handleRestart = () => {
    playSound('click');
    onRestart();
  };

  return (
    <div className="w-full h-screen flex flex-col items-center justify-center bg-black p-4">
      <h1 className="text-8xl md:text-9xl font-vt323 text-red-600">CONNECTION LOST</h1>
      <p className="text-xl text-gray-400 mt-4 mb-6">The echo consumed you.</p>
      
      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 mb-8 w-full max-w-md text-left">
          <h2 className="text-3xl font-vt323 text-center text-cyan-300 mb-4">Final Statistics</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xl">
              <span className="font-bold text-gray-400">Score:</span>
              <span className="font-vt323 text-white text-right">{totalScore.toLocaleString()}</span>
              
              <span className="font-bold text-gray-400">Time Played:</span>
              <span className="font-vt323 text-white text-right">{formatTime(totalTime)}</span>

              <span className="font-bold text-gray-400">Shines:</span>
              <span className="font-vt323 text-yellow-300 text-right">✨ {shinesFound}</span>
          </div>
      </div>
      
      <button
        id="restart-button"
        onClick={handleRestart}
        className="px-12 py-4 bg-red-700 text-white text-2xl font-bold uppercase rounded-lg
                   hover:bg-red-600 hover:shadow-lg hover:shadow-red-600/50
                   transition-all duration-300 transform hover:scale-105"
      >
        Try Again (A)
      </button>
    </div>
  );
};
