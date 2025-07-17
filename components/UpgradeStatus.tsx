
import React from 'react';
import type { UpgradeState } from '../types';

interface UpgradeStatusProps {
  upgrades: UpgradeState;
}

export const UpgradeStatus: React.FC<UpgradeStatusProps> = ({ upgrades }) => {
  const activeUpgrades = (Object.keys(upgrades) as Array<keyof UpgradeState>)
    .filter(key => upgrades[key]);

  const upgradeMap: Record<keyof UpgradeState, { emoji: string, title: string }> = {
    permaBubble: { emoji: '🛡️', title: 'Perma-Bubble: Start each floor with a shield.' },
    doubleHaunting: { emoji: '👻', title: 'Double Haunting: Two ghost power-ups spawn per floor.' },
    keyWhisperer: { emoji: '🎛️', title: 'Key Whisperer: Easier key machine minigames.' },
    shineOverload: { emoji: '💣', title: 'Shine Overload: Larger shine bomb radius.' },
    phaseChip: { emoji: '🧿', title: 'Phase Chip: Phase through a wall once per floor (C / Y key).' },
  };

  if (activeUpgrades.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 text-center">
      <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest text-center mb-3">Persistent Upgrades</h3>
      <div className="flex justify-center items-center flex-wrap gap-4 text-4xl">
        {activeUpgrades.map(key => (
          <span key={key} title={upgradeMap[key].title}>{upgradeMap[key].emoji}</span>
        ))}
      </div>
    </div>
  );
};
