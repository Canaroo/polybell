import React, { useEffect } from 'react';
import { playSound } from '../../utils/audio';

interface PauseScreenProps {
  onResume: () => void;
  onQuit: () => void;
}

export const PauseScreen: React.FC<PauseScreenProps> = ({ onResume, onQuit }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onResume();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onResume]);

  const handleResumeClick = () => {
      playSound('click');
      onResume();
  }

  const handleQuitClick = () => {
      playSound('click');
      onQuit();
  }

  return (
    <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-8xl font-vt323 text-cyan-400 mb-8 animate-pulse">PAUSED</h1>
        <div className="flex flex-col items-center gap-4">
          <button
            onClick={handleResumeClick}
            className="w-64 py-3 bg-green-600 text-white text-2xl font-bold uppercase rounded-lg hover:bg-green-500 transition-colors shadow-lg hover:shadow-green-500/50"
          >
            Resume (A)
          </button>
          <button
            onClick={handleQuitClick}
            className="w-64 py-3 bg-red-700 text-white text-2xl font-bold uppercase rounded-lg hover:bg-red-600 transition-colors shadow-lg hover:shadow-red-600/50"
          >
            Quit Game (B)
          </button>
        </div>
      </div>
    </div>
  );
};
