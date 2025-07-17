

import type { SoundType } from '../types';

let audioContext: AudioContext | null = null;
let musicSourceNode: AudioBufferSourceNode | null = null;
let musicGainNode: GainNode | null = null;


export const initAudio = async () => {
    if (!audioContext && typeof window !== 'undefined') {
        try {
            audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        } catch (e) {
            console.error("Web Audio API is not supported in this browser");
        }
    }
    // If context is suspended, resume it on a user gesture.
    if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume();
    }
};

const playNote = (frequency: number, duration: number, type: OscillatorType, startTime: number, gainValue = 1) => {
    if (!audioContext) return;
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    gainNode.gain.setValueAtTime(gainValue, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
};

export const playSound = (sound: SoundType) => {
    // If we have no context, or it's not running, we can't play.
    // It's the responsibility of user gesture handlers to call initAudio() to resume it.
    if (!audioContext || audioContext.state !== 'running') {
        return;
    }
    const now = audioContext.currentTime;

    switch (sound) {
        case 'click':
            playNote(600, 0.05, 'triangle', now);
            break;
        case 'move':
            playNote(150, 0.05, 'square', now, 0.3);
            break;
        case 'success':
            playNote(523.25, 0.1, 'sine', now); // C5
            playNote(659.25, 0.1, 'sine', now + 0.1); // E5
            playNote(783.99, 0.1, 'sine', now + 0.2); // G5
            break;
        case 'fail':
            playNote(110, 0.4, 'sawtooth', now);
            break;
        case 'level_complete':
            playNote(523.25, 0.1, 'square', now); // C5
            playNote(659.25, 0.1, 'square', now + 0.1); // E5
            playNote(783.99, 0.1, 'square', now + 0.2); // G5
            playNote(1046.50, 0.15, 'square', now + 0.3); // C6
            break;
        case 'game_over':
            playNote(440, 0.2, 'sawtooth', now); // A4
            playNote(349.23, 0.2, 'sawtooth', now + 0.2); // F4
            playNote(261.63, 0.3, 'sawtooth', now + 0.4); // C4
            break;
        case 'ready':
            playNote(1200, 0.15, 'sine', now);
            break;
        case 'trap':
            playNote(220, 0.1, 'triangle', now);
            playNote(207.65, 0.2, 'triangle', now + 0.1); // G#3
            break;
        case 'enemy_spawn':
            playNote(100, 0.5, 'sawtooth', now, 0.6);
            playNote(90, 0.5, 'sawtooth', now + 0.05, 0.6);
            break;
        case 'shine_bomb':
            playNote(2000, 0.05, 'sine', now, 1);
            playNote(1000, 0.4, 'sine', now, 1);
            break;
        case 'pickup':
            playNote(880, 0.05, 'triangle', now);
            playNote(1046.50, 0.05, 'triangle', now + 0.1);
            break;
        case 'score':
            playNote(600, 0.05, 'sine', now, 0.5);
            playNote(800, 0.05, 'sine', now + 0.1, 0.5);
            playNote(1100, 0.1, 'sine', now + 0.2, 0.6);
            break;
        case 'secret_door':
            playNote(300, 0.1, 'sine', now);
            playNote(600, 0.1, 'sine', now + 0.15);
            playNote(900, 0.2, 'sine', now + 0.3);
            break;
        case 'teleport':
            playNote(400, 0.1, 'sine', now, 0.8);
            playNote(1200, 0.2, 'sine', now, 0.8);
            break;
        case 'item_spawn':
             playNote(1200, 0.1, 'triangle', now, 0.3);
             playNote(1500, 0.1, 'triangle', now + 0.1, 0.3);
             break;
        case 'ghost':
            playNote(700, 0.3, 'sine', now, 0.2);
            playNote(1000, 0.3, 'sine', now + 0.1, 0.3);
            break;
        case 'extra_life':
            playNote(523.25, 0.1, 'triangle', now, 0.8); // C5
            playNote(698.46, 0.1, 'triangle', now + 0.1, 0.8); // F5
            playNote(880.00, 0.1, 'triangle', now + 0.2, 0.8); // A5
            playNote(1046.50, 0.15, 'triangle', now + 0.3, 0.8); // C6
            break;
        case 'pause_in':
            playNote(440, 0.1, 'sine', now);
            playNote(220, 0.2, 'sine', now + 0.1);
            break;
        case 'pause_out':
            playNote(220, 0.1, 'sine', now);
            playNote(440, 0.2, 'sine', now + 0.1);
            break;
        case 'exit_ready':
            playNote(150, 0.2, 'sawtooth', now, 0.7);
            break;
        case 'teleport_ready':
            playNote(900, 0.15, 'sine', now, 0.5);
            break;
        case 'key_machine_ready':
            playNote(250, 0.1, 'square', now, 0.4);
            playNote(240, 0.1, 'square', now + 0.05, 0.4);
            break;
        case 'minigame_start':
            playNote(440, 0.1, 'triangle', now);
            playNote(880, 0.1, 'triangle', now + 0.15);
            break;
        case 'shop_buy':
            playNote(783.99, 0.1, 'triangle', now); // G5
            playNote(1046.50, 0.1, 'triangle', now + 0.1); // C6
            break;
        case 'phase':
            playNote(100, 0.05, 'sawtooth', now, 0.7);
            playNote(800, 0.15, 'sawtooth', now + 0.05, 0.7);
            break;
        case 'blackout_on':
            playNote(150, 0.8, 'sawtooth', now, 0.4);
            break;
        case 'blackout_off':
            playNote(300, 0.4, 'sine', now, 0.4);
            break;
        case 'reverse_teleport':
            playNote(1000, 0.1, 'sine', now, 0.7);
            playNote(500, 0.3, 'sine', now + 0.1, 0.7);
            break;
        case 'inversion':
            playNote(200, 0.2, 'square', now, 0.5);
            playNote(600, 0.2, 'square', now + 0.2, 0.5);
            break;
        case 'win':
            playNote(523.25, 0.15, 'square', now); // C5
            playNote(659.25, 0.15, 'square', now + 0.2); // E5
            playNote(783.99, 0.15, 'square', now + 0.4); // G5
            playNote(1046.50, 0.2, 'square', now + 0.6); // C6
            playNote(1318.51, 0.25, 'square', now + 0.9); // E6
            break;
    }
};

export const playMusic = async (url: string, volume: number = 0.3) => {
    if (!audioContext) {
        console.warn("Audio context not initialized. Cannot play music.");
        return;
    }
    if (audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    
    // Stop any currently playing music
    if (musicSourceNode) {
        try { musicSourceNode.stop(); } catch(e) {}
        musicSourceNode.disconnect();
        musicSourceNode = null;
    }
    if (musicGainNode) {
        musicGainNode.disconnect();
        musicGainNode = null;
    }

    try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        const decodedData = await audioContext.decodeAudioData(arrayBuffer);

        musicSourceNode = audioContext.createBufferSource();
        musicGainNode = audioContext.createGain();

        musicSourceNode.buffer = decodedData;
        musicSourceNode.loop = true;
        musicGainNode.gain.setValueAtTime(volume, audioContext.currentTime);

        musicSourceNode.connect(musicGainNode);
        musicGainNode.connect(audioContext.destination);
        musicSourceNode.start(0);

    } catch (e) {
        console.error(`Error loading or playing music from ${url}:`, e);
    }
};

export const stopMusic = () => {
    if (musicSourceNode) {
        try {
            musicSourceNode.stop();
            musicSourceNode.disconnect();
            musicSourceNode = null;
        } catch (e) {
            console.error("Error stopping music:", e);
        }
    }
    if (musicGainNode) {
        musicGainNode.disconnect();
        musicGainNode = null;
    }
};