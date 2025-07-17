
import React, { useEffect } from 'react';
import type { FloorDetails } from '../../types';
import { playSound } from '../../utils/audio';
import { MAX_FLOORS } from '../../constants';

interface LevelCompleteScreenProps {
  onGoToShop: () => void;
  floor: number;
  nextFloorDetails: FloorDetails | null;
  completionTime: number;
  lastFloorScore: number;
  totalScore: number;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const LevelCompleteScreen: React.FC<LevelCompleteScreenProps> = ({ onGoToShop, floor, nextFloorDetails, completionTime, lastFloorScore, totalScore }) => {
  
  useEffect(() => {
    playSound('score');
  }, []);

  const handleGoToShop = () => {
    if (nextFloorDetails || floor === MAX_FLOORS) {
        playSound('click');
        onGoToShop();
    }
  };
  
  return (
    <div className="w-full h-screen flex flex-col items-center justify-center bg-gray-900 p-4 text-center">
      <h1 className="text-6xl md:text-8xl font-vt323 text-green-400">FLOOR {floor} CLEARED</h1>
      
      <div className="my-6 text-2xl font-semibold text-gray-300 grid grid-cols-2 gap-x-8 gap-y-2">
          <span className="text-right text-gray-400">Completion Time:</span>
          <span className="text-left text-white">{formatTime(completionTime)}</span>
          <span className="text-right text-gray-400">Floor Score:</span>
          <span className="text-left text-green-400">+{lastFloorScore.toLocaleString()}</span>
      </div>
      <h2 className="text-4xl font-bold font-vt323 text-cyan-300 mb-8">Total Score: {totalScore.toLocaleString()}</h2>

      {nextFloorDetails ? (
        <div className="max-w-2xl text-center border-2 border-gray-700 rounded-lg p-6 mb-8 bg-gray-800/50">
            <h2 className="text-3xl font-vt323 text-cyan-300 mb-2">{nextFloorDetails.title}</h2>
            <p className="text-gray-400">{nextFloorDetails.description}</p>
        </div>
      ) : (
         <div className="max-w-2xl text-center p-6 mb-8">
            <p className="text-gray-400 animate-pulse">{floor < MAX_FLOORS ? 'Scanning next level...' : 'Final calculations...'}</p>
        </div>
      )}

      <button
        id="next-level-button"
        onClick={handleGoToShop}
        disabled={!nextFloorDetails && floor < MAX_FLOORS}
        className="px-12 py-4 bg-cyan-600 text-white text-2xl font-bold uppercase rounded-lg
                   hover:bg-cyan-500 hover:shadow-lg hover:shadow-cyan-500/50
                   transition-all duration-300 transform hover:scale-105
                   disabled:bg-gray-500 disabled:cursor-wait"
      >
        {floor === MAX_FLOORS ? 'Finish Run' : 'Enter The Shop'} (A)
      </button>
    </div>
  );
};