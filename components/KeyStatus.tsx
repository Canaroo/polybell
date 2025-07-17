import React from 'react';
import type { Keys } from '../types';
import { KeyType } from '../types';

interface KeyStatusProps {
  keys: Keys;
  shines: number;
}

const KeyIcon: React.FC<{ type: KeyType; collected: boolean }> = ({ type, collected }) => {
  const baseClasses = "w-14 h-14 border-2 rounded-lg flex items-center justify-center transition-all duration-300";
  const collectedClasses = "bg-cyan-400 border-cyan-200 shadow-[0_0_15px_rgba(0,255,255,0.7)]";
  const notCollectedClasses = "bg-gray-800 border-gray-600 opacity-50";
  
  const getIcon = () => {
    switch (type) {
      case KeyType.CIRCLE: return <div className={`w-7 h-7 rounded-full border-2 ${collected ? 'border-gray-900' : 'border-gray-400'}`}></div>;
      case KeyType.TRIANGLE: return <div style={{width: 0, height: 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderBottom: `24px solid ${collected ? '#111827' : '#9ca3af'}`}}></div>;
      case KeyType.SQUARE: return <div className={`w-6 h-6 border-2 ${collected ? 'border-gray-900' : 'border-gray-400'}`}></div>;
    }
  };

  return (
    <div className={`${baseClasses} ${collected ? collectedClasses : notCollectedClasses}`}>
      {getIcon()}
    </div>
  );
};

export const KeyStatus: React.FC<KeyStatusProps> = ({ keys, shines }) => {
  return (
    <div className="w-full">
      <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest text-center mb-4">Keys</h3>
      <div className="flex gap-4 justify-center">
        <KeyIcon type={KeyType.CIRCLE} collected={keys[KeyType.CIRCLE]} />
        <KeyIcon type={KeyType.TRIANGLE} collected={keys[KeyType.TRIANGLE]} />
        <KeyIcon type={KeyType.SQUARE} collected={keys[KeyType.SQUARE]} />
      </div>
       <div className="mt-8 text-center">
         <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest text-center mb-3">Currency / Items</h3>
         <div className="flex items-center justify-center gap-3 bg-gray-800/50 rounded-lg p-2">
            <span className="text-3xl" title="Shines">✨</span>
            <span className="text-2xl font-bold text-yellow-300">x {shines}</span>
         </div>
         <p className="text-xs text-gray-500 mt-2">Press 'E' or (X) for Shine Bomb</p>
      </div>
    </div>
  );
};