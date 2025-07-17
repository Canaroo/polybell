import React, { useState, useEffect, useCallback } from 'react';
import { KeyType } from '../types';
import { MINIGAME_REFLEX_TIME } from '../constants';
import { playSound } from '../utils/audio';

interface MiniGameModalProps {
  keyType: KeyType;
  onComplete: (result: 'success' | 'failure' | 'abort') => void;
  requiredSuccesses: number;
}

enum MiniGameState {
  IDLE,
  WAITING,
  READY,
  SUCCESS,
  FAILURE,
  ABORTING,
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({ keyType, onComplete, requiredSuccesses }) => {
  const [state, setState] = useState<MiniGameState>(MiniGameState.IDLE);
  const [startTime, setStartTime] = useState<number>(0);
  const [successCount, setSuccessCount] = useState<number>(0);
  const [timeoutId, setTimeoutId] = useState<ReturnType<typeof setTimeout> | null>(null);

  const keyColor =
    keyType === KeyType.CIRCLE ? "text-red-400" :
    keyType === KeyType.TRIANGLE ? "text-blue-400" :
    "text-yellow-400";
    
  const keyName = keyType.toLowerCase();

  const startSequence = useCallback(() => {
    setState(MiniGameState.WAITING);
    const delay = Math.random() * 2000 + 1000; // 1-3 seconds
    const timer = setTimeout(() => {
      playSound('ready');
      setState(MiniGameState.READY);
      setStartTime(Date.now());
    }, delay);
    setTimeoutId(timer);
  }, []);

  const handleFullSuccess = useCallback(() => {
    setState(MiniGameState.SUCCESS);
    setTimeout(() => onComplete('success'), 1500);
  }, [onComplete]);
  
  const handleFailure = useCallback(() => {
      setState(MiniGameState.FAILURE);
      setTimeout(() => onComplete('failure'), 1500);
  }, [onComplete]);

  useEffect(() => {
    startSequence();
    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleActivation = useCallback(() => {
    if (state === MiniGameState.READY) {
      const reactionTime = Date.now() - startTime;
      if (reactionTime <= MINIGAME_REFLEX_TIME) {
          const newSuccessCount = successCount + 1;
          setSuccessCount(newSuccessCount);
          if (newSuccessCount >= requiredSuccesses) {
              handleFullSuccess();
          } else {
              // More presses required, restart the sequence for the next one
              playSound('success');
              startSequence();
          }
      } else {
        handleFailure();
      }
    } else if (state === MiniGameState.WAITING) {
      // Clicked too early
      if (timeoutId) clearTimeout(timeoutId);
      handleFailure();
    }
  }, [state, startTime, successCount, requiredSuccesses, handleFullSuccess, handleFailure, startSequence, timeoutId]);
  
  const handleExit = useCallback(() => {
    if (state === MiniGameState.SUCCESS || state === MiniGameState.FAILURE || state === MiniGameState.ABORTING) return;
    if (timeoutId) clearTimeout(timeoutId);
    setState(MiniGameState.ABORTING);
    setTimeout(() => {
        onComplete('abort');
    }, 1000); // Show aborting message before closing
  }, [onComplete, timeoutId, state]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.code === 'Space') {
            e.preventDefault();
            handleActivation();
        }
        if (e.key.toLowerCase() === 'r') {
            e.preventDefault();
            handleExit();
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleActivation, handleExit]);

  const getMessage = () => {
    switch (state) {
      case MiniGameState.IDLE:
        return "Initializing...";
      case MiniGameState.WAITING:
        return "WAIT...";
      case MiniGameState.READY:
        return <span className="text-green-400 animate-ping">PRESS NOW</span>;
      case MiniGameState.SUCCESS:
        return <span className="text-cyan-400">Key Acquired.</span>;
      case MiniGameState.FAILURE:
        return <span className="text-red-500">Sequence Failed.</span>;
      case MiniGameState.ABORTING:
        return <span className="text-yellow-500">Sequence Aborted.</span>;
    }
  };

  const getHintText = () => {
    switch (state) {
        case MiniGameState.READY: return `Time limit: ${MINIGAME_REFLEX_TIME}ms`;
        case MiniGameState.WAITING: return 'Do not press yet.';
        case MiniGameState.ABORTING: return 'Exiting...';
        default: return 'Stand by.';
    }
  };

  return (
    <div className="w-full h-full bg-gray-900/90 backdrop-blur-sm border-2 border-cyan-500/50 rounded-lg p-6 text-center flex flex-col items-center justify-center shadow-2xl shadow-cyan-500/20">
      <h2 className="text-xl font-bold uppercase mb-1">Key System Interface</h2>
      <p className="mb-3 text-gray-400">Calibrating for <span className={`${keyColor} font-bold`}>{keyName}</span> key.</p>
      
      {requiredSuccesses > 1 && (
          <div className="mb-3 w-full">
              <p className="text-base text-gray-300">Progress: <span className="font-bold text-white">{successCount} / {requiredSuccesses}</span></p>
              <div className="w-full bg-gray-700 rounded-full h-2.5 mt-1">
                  <div className="bg-cyan-500 h-2.5 rounded-full" style={{width: `${(successCount / requiredSuccesses) * 100}%`}}></div>
              </div>
          </div>
      )}

      <div className="w-full h-24 bg-black rounded-md flex items-center justify-center mb-4">
        <p className="text-4xl font-vt323 tracking-widest">{getMessage()}</p>
      </div>
      <button
        id="minigame-activate-button"
        onClick={handleActivation}
        disabled={state === MiniGameState.SUCCESS || state === MiniGameState.FAILURE || state === MiniGameState.ABORTING}
        className="w-full py-3 text-xl font-bold uppercase rounded-lg transition-all duration-200
                   bg-cyan-600 hover:bg-cyan-500 text-white
                   disabled:bg-gray-600 disabled:cursor-not-allowed"
      >
        Activate (Spacebar / A)
      </button>
       <p className="mt-2 text-sm text-gray-500">
        {getHintText()}
      </p>
      <p className="mt-1 text-xs text-gray-500 uppercase tracking-wider">Press 'R' or (Y) to Exit</p>
    </div>
  );
};