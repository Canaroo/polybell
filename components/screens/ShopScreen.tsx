import React, { useState, useEffect, useCallback } from 'react';
import { EnvironmentTheme } from '../../types';
import type { UpgradeState, ShopItem } from '../../types';
import { getEnvironmentTheme } from '../../utils/environment';
import { playSound } from '../../utils/audio';
import { MAX_FLOORS } from '../../constants';
import { IMAGES } from '../../assets';
import { ONE_SHINE_ITEMS, THREE_SHINE_ITEMS, SIX_SHINE_ITEM } from '../../constants';

interface ShopScreenProps {
  floor: number;
  shines: number;
  lives: number;
  persistentUpgrades: UpgradeState;
  onPurchase: (item: ShopItem) => void;
  onProceed: () => void;
}

const shopkeeperDialogue: Record<EnvironmentTheme, string[]> = {
  [EnvironmentTheme.DUNGEON]: [
    "Ahh… nothing like the scent of damp stone and fear! Care to browse?",
    "These walls whisper, but I speak deals.",
    "You made it out alive? Rookie luck. Let’s see if we can fix that.",
    "Welcome to my humble crypt... I mean, shop!",
  ],
  [EnvironmentTheme.JUNGLE]: [
    "Watch out for frogs. They owe me money.",
    "If it bites, it's not for sale. If it glows, it's extra.",
    "Jungle’s heating up. You’ll want to cool off with a shiny little trinket.",
    "I wrestled a vine beast to stock this shelf. Worth it.",
  ],
  [EnvironmentTheme.HOSPITAL]: [
    "You look pale. Just browsing, or should I call the nurse?",
    "I sanitize everything. Mostly. Shine bombs are... sterile-ish.",
    "No insurance needed. Just shines.",
    "Paging Dr. Doom. Oh wait—that's you.",
  ],
};

const shopBackground: Record<EnvironmentTheme, string> = {
    [EnvironmentTheme.DUNGEON]: 'from-gray-800 via-gray-900 to-black',
    [EnvironmentTheme.JUNGLE]: 'from-green-800 via-green-900 to-black',
    [EnvironmentTheme.HOSPITAL]: 'from-teal-800 via-teal-900 to-black',
}

const ItemCard: React.FC<{ 
    item: ShopItem, 
    isSelected: boolean, 
    isDisabled: boolean, 
    isOwned: boolean,
    onBuy: () => void,
}> = ({ item, isSelected, isDisabled, isOwned, onBuy }) => {
    
    const borderColor = isSelected ? 'border-yellow-400 scale-105 shadow-lg shadow-yellow-400/20' : 'border-gray-700';
    
    let buttonText = 'Buy';
    if (isOwned) buttonText = 'Owned';
    else if (isDisabled) buttonText = '---';
    
    return (
        <div className={`bg-black/40 p-4 rounded-lg border-2 transition-all duration-200 flex flex-col h-full ${borderColor}`}>
            <h2 className="text-xl font-bold text-cyan-400">{item.emoji} {item.name}</h2>
            <p className="text-lg font-vt323 my-2">Cost: ✨ {item.cost}</p>
            <p className="text-gray-400 flex-grow text-sm">{item.description}</p>
            <button
                onClick={onBuy}
                disabled={isDisabled || isOwned}
                className="w-full mt-4 py-2 bg-cyan-600 font-bold uppercase rounded hover:bg-cyan-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            >
                {buttonText}
            </button>
        </div>
    );
}

export const ShopScreen: React.FC<ShopScreenProps> = ({ floor, shines, lives, persistentUpgrades, onPurchase, onProceed }) => {
  const [dialogue, setDialogue] = useState('');
  const [hasBought, setHasBought] = useState(false);
  const [offeredItems, setOfferedItems] = useState<(ShopItem | null)[]>([null, null]);
  const [showKeeperImage, setShowKeeperImage] = useState(true);
  const [imageError, setImageError] = useState<string | null>(null);

  const [selectedIndex, setSelectedIndex] = useState(0); 
  const theme = getEnvironmentTheme(floor);

  useEffect(() => {
    const lines = shopkeeperDialogue[theme];
    setDialogue(lines[Math.floor(Math.random() * lines.length)]);

    const oneShine = ONE_SHINE_ITEMS[Math.floor(Math.random() * ONE_SHINE_ITEMS.length)];
    
    const availableThreeShine = THREE_SHINE_ITEMS.filter(item => !persistentUpgrades[item.id as keyof UpgradeState]);
    const threeShine = availableThreeShine.length > 0
        ? availableThreeShine[Math.floor(Math.random() * availableThreeShine.length)]
        : null;

    setOfferedItems([oneShine, threeShine]);
  }, [theme, persistentUpgrades]);
  
  const shopInventory = [...offeredItems.filter(Boolean), SIX_SHINE_ITEM] as ShopItem[];
  const itemTotal = shopInventory.length + 1; // items + proceed button

  useEffect(() => {
      // Set default selection to the "Proceed" button when the component loads
      setSelectedIndex(shopInventory.length);
  }, [shopInventory.length]);
  
  const handleBuy = useCallback((item: ShopItem) => {
    if (shines >= item.cost && !hasBought) {
      playSound('shop_buy');
      onPurchase(item);
      setHasBought(true); // Allow only one purchase per visit
    }
  }, [shines, hasBought, onPurchase]);

  const handlePurchaseOrProceed = useCallback(() => {
    if (selectedIndex < shopInventory.length) {
        const item = shopInventory[selectedIndex];
        const isOwned = item.type === 'persistent' && persistentUpgrades[item.id as keyof UpgradeState];
        if (item && !isOwned) {
            handleBuy(item);
        }
    } else {
        playSound('click');
        onProceed();
    }
  }, [selectedIndex, shopInventory, persistentUpgrades, handleBuy, onProceed]);

  useEffect(() => {
    const handleNavigate = (e: Event) => {
        const { detail } = e as CustomEvent;
        if (detail.direction === 'right') {
            setSelectedIndex(prev => (prev + 1) % itemTotal);
        } else if (detail.direction === 'left') {
            setSelectedIndex(prev => (prev - 1 + itemTotal) % itemTotal);
        }
    };
    const handleConfirm = () => handlePurchaseOrProceed();

    window.addEventListener('shop-navigate', handleNavigate);
    window.addEventListener('shop-confirm', handleConfirm);
    
    const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
            setSelectedIndex(prev => (prev + 1) % itemTotal);
        } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
            setSelectedIndex(prev => (prev - 1 + itemTotal) % itemTotal);
        } else if (e.key === 'Enter' || e.key.toLowerCase() === 'f') {
            e.preventDefault();
            handlePurchaseOrProceed();
        }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
        window.removeEventListener('shop-navigate', handleNavigate);
        window.removeEventListener('shop-confirm', handleConfirm);
        window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlePurchaseOrProceed, itemTotal]);
  
  return (
    <div className={`w-full h-screen flex flex-col md:flex-row bg-gradient-to-br ${shopBackground[theme]} text-white font-inter`}>
        {/* Left Pane: Shopkeeper Image & Dialogue */}
        <div className="w-full h-1/2 md:w-5/12 lg:w-1/2 md:h-screen flex-shrink-0 relative flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent md:bg-gradient-to-r md:from-black md:via-black/50 md:to-transparent z-10" />
            {showKeeperImage ? (
              <img 
                src={IMAGES.SHOP_KEEPER} 
                alt="A mysterious shop keeper" 
                className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-[0_5px_15px_rgba(0,0,0,0.7)]"
                onError={() => {
                  setShowKeeperImage(false);
                  const errorMessage = `Failed to load image. Attempted path: ${IMAGES.SHOP_KEEPER}`;
                  setImageError(errorMessage);
                  console.error(errorMessage);
                }}
              />
            ) : (
              <div className="text-center text-white bg-red-900/50 p-4 rounded-lg border-2 border-red-500">
                <span className="text-7xl">👻</span>
                <p className="font-bold text-lg mt-2">Image Load Error</p>
                {imageError && <p className="font-mono text-xs mt-1"><code className="bg-black/50 px-1 rounded">{imageError}</code></p>}
              </div>
            )}
            <div className="absolute bottom-4 left-4 right-4 z-20">
                <p className="text-gray-200 italic text-lg text-center bg-black/60 backdrop-blur-sm rounded-lg px-4 py-3 shadow-lg">"{dialogue}"</p>
            </div>
        </div>
        
        {/* Right Pane: Shop UI */}
        <div className="w-full h-1/2 md:w-7/12 lg:w-1/2 md:h-screen flex-grow flex flex-col items-center justify-center p-4 md:p-6 overflow-y-auto">
            <div className="text-center mb-4 md:mb-6">
                <h1 className="text-5xl font-vt323 text-cyan-300">The Shop</h1>
                <p className="text-2xl font-bold mt-2">Your Shines: <span className="text-yellow-300">✨ {shines}</span></p>
            </div>
        
            <div className="flex-grow grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-6xl mb-6">
                {shopInventory.map((item, index) => {
                    if (!item) return null;
                    const isOwned = item.type === 'persistent' && persistentUpgrades[item.id as keyof UpgradeState];
                    const canBuy = shines >= item.cost;
                    
                    return (
                        <ItemCard 
                            key={item.id}
                            item={item}
                            isSelected={selectedIndex === index}
                            isDisabled={hasBought || !canBuy}
                            isOwned={isOwned}
                            onBuy={() => handleBuy(item)}
                        />
                    );
                })}
            </div>

            <div className="mt-auto w-full max-w-lg text-center">
              <button
                  id="shop-proceed-button"
                  onClick={onProceed}
                  className={`px-12 py-4 bg-purple-600 text-white text-2xl font-bold uppercase rounded-lg
                             hover:bg-purple-500 hover:shadow-lg hover:shadow-purple-500/50
                             transition-all duration-300 transform hover:scale-105
                             ${selectedIndex === shopInventory.length ? 'border-4 border-yellow-400 scale-110' : 'border-4 border-transparent'}`}
              >
                  {floor >= MAX_FLOORS ? 'Finish Run' : `Proceed to Floor ${floor + 1}`} (F)
              </button>
              <p className="text-xs text-gray-500 mt-2">Use Left/Right or A/D to navigate. Press 'F' or Enter to select.</p>
            </div>
        </div>
    </div>
  );
};
