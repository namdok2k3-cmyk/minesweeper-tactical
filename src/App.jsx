import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Bomb, Volume2, VolumeX, Music, Music2, ArrowLeft, Play, User, 
  Clock, Skull, HelpCircle, ChevronRight, ChevronLeft,
  Trophy, Anchor, Plane, Shield
} from 'lucide-react';

/**
 * --- AUDIO ENGINE V8 (FINAL PRODUCTION) ---
 */
const audioCtx = typeof window !== 'undefined' ? new (window.AudioContext || window.webkitAudioContext)() : null;
let musicInterval = null;

const SoundEngine = {
  resume: () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(e => console.log("Audio resume failed:", e));
    }
  },

  playSFX: (type) => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime;
    
    // Helper: Create a noise buffer for explosions
    const createNoiseBuffer = () => {
      const bufferSize = audioCtx.sampleRate * 2.0;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      return buffer;
    };

    const gain = audioCtx.createGain();
    gain.connect(audioCtx.destination);

    if (type === 'click') {
      const osc = audioCtx.createOscillator();
      osc.connect(gain);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(300, t + 0.1);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } 
    else if (type === 'flag') {
      const osc = audioCtx.createOscillator();
      osc.connect(gain);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200, t);
      osc.frequency.exponentialRampToValueAtTime(600, t + 0.1);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    }
    else if (type === 'error') {
      const osc = audioCtx.createOscillator();
      osc.connect(gain);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    }
    else if (type === 'explosion') {
      const masterGain = audioCtx.createGain();
      masterGain.connect(audioCtx.destination);
      masterGain.gain.setValueAtTime(0.8, t); 
      masterGain.gain.exponentialRampToValueAtTime(0.01, t + 3.0);

      const sub = audioCtx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(150, t);
      sub.frequency.exponentialRampToValueAtTime(10, t + 1.0);
      sub.connect(masterGain);
      sub.start(t);
      sub.stop(t + 2.0);

      const buffer = createNoiseBuffer();
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(3000, t);
      noiseFilter.frequency.exponentialRampToValueAtTime(100, t + 1.5);
      
      noise.connect(noiseFilter);
      noiseFilter.connect(masterGain);
      noise.start(t);
      noise.stop(t + 3.0);
    }
    else if (type === 'win') {
      const notes = [523.25, 659.25, 783.99, 1046.50]; 
      notes.forEach((freq, i) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        o.connect(g);
        g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 0.1 + i * 0.05);
        g.gain.linearRampToValueAtTime(0, t + 2.0);
        o.start(t);
        o.stop(t + 2.0);
      });
    }
  },

  playPianoNote: (freq, duration, volume = 0.05) => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    
    osc.start(t);
    osc.stop(t + duration);
  },

  startMusic: () => {
    if (!audioCtx) return;
    SoundEngine.stopMusic();
    
    const scale = [220.00, 261.63, 329.63, 196.00, 174.61, 220.00, 261.63]; 
    
    const playNote = () => {
       const note = scale[Math.floor(Math.random() * scale.length)];
       const duration = 2 + Math.random() * 2; 
       SoundEngine.playPianoNote(note, duration, 0.04);
    };

    if (audioCtx.state === 'running') playNote();
    
    musicInterval = setInterval(() => {
        if(audioCtx.state === 'running') {
            playNote();
            if(Math.random() > 0.6) {
                setTimeout(() => {
                     const harmony = scale[Math.floor(Math.random() * scale.length)] * 0.5;
                     SoundEngine.playPianoNote(harmony, 4, 0.03);
                }, 200);
            }
        }
    }, 2800); 
  },

  stopMusic: () => {
    if (musicInterval) clearInterval(musicInterval);
    musicInterval = null;
  }
};

/**
 * --- ENHANCED BATTLE ANIMATIONS ---
 */

const Soldier = ({ side, top, delay }) => (
  <div className={`absolute w-6 h-8 text-black opacity-80 z-10`}
       style={{ 
         top: top, 
         animation: `march${side === 'left' ? 'Left' : 'Right'} 15s linear infinite`,
         animationDelay: `${delay}s`,
         left: side === 'left' ? '-5%' : 'auto',
         right: side === 'right' ? '-5%' : 'auto',
       }}>
     <svg viewBox="0 0 20 30" fill="currentColor">
       <circle cx="10" cy="5" r="3" /> {/* Head */}
       <rect x="8" y="8" width="4" height="12" /> {/* Body */}
       <line x1="10" y1="12" x2={side === 'left' ? 18 : 2} y2="14" stroke="currentColor" strokeWidth="2" /> {/* Gun */}
       <line x1="10" y1="20" x2="6" y2="30" stroke="currentColor" strokeWidth="2" /> {/* Leg 1 */}
       <line x1="10" y1="20" x2="14" y2="30" stroke="currentColor" strokeWidth="2" className="animate-[legMove_0.5s_infinite_alternate]" /> {/* Leg 2 */}
     </svg>
     {/* Muzzle Flash */}
     <div className={`absolute top-3 ${side==='left' ? 'right-0' : 'left-0'} w-1 h-1 bg-yellow-400 rounded-full animate-[ping_0.5s_infinite] opacity-0`}></div>
  </div>
);

const Tank = ({ delay, duration, top, scale = 1, reverse = false }) => (
  <div 
    className={`absolute drop-shadow-2xl z-20 ${reverse ? 'animate-[tankMoveReverse_35s_linear_infinite]' : 'animate-[tankMove_35s_linear_infinite]'}`}
    style={{ bottom: top, animationDelay: `${delay}s`, animationDuration: `${duration}s`, transform: `scale(${scale})` }}
  >
     <svg width="100" height="40" viewBox="0 0 100 40" transform={reverse ? "scale(-1,1)" : ""}>
        {/* Dark Green Body */}
        <path d="M10,25 L90,25 L80,35 L20,35 Z" fill="#2f4f2f" /> {/* Tracks Base */}
        <path d="M20,25 L30,15 L70,15 L80,25" fill="#3a5f3a" /> {/* Main Body */}
        <rect x="50" y="5" width="30" height="10" rx="2" fill="#2f4f2f" /> {/* Turret */}
        <rect x="80" y="8" width="30" height="4" fill="#1a1a1a" /> {/* Barrel */}
        
        {/* Camo Spots */}
        <circle cx="35" cy="20" r="4" fill="#1a2f1a" opacity="0.5"/>
        <circle cx="65" cy="20" r="5" fill="#1a2f1a" opacity="0.5"/>
        <circle cx="60" cy="10" r="3" fill="#1a2f1a" opacity="0.5"/>

        {/* Muzzle Flash */}
        <circle cx="115" cy="10" r="10" fill="yellow" className="animate-[flash_3s_infinite] opacity-0" />
        
        {/* Wheels */}
        <g fill="#111">
          <circle cx="20" cy="35" r="4"/> <circle cx="35" cy="35" r="4"/> 
          <circle cx="50" cy="35" r="4"/> <circle cx="65" cy="35" r="4"/> <circle cx="80" cy="35" r="4"/>
        </g>
     </svg>
     
     {/* Fire on Tank */}
     <div className="absolute top-0 left-10 text-orange-500 animate-[pulse_2s_infinite]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C12 2 12 10 12 10C12 10 8 12 8 16C8 19 10 21 12 21C14 21 16 19 16 16C16 13 13 11 13 11C13 11 15 13 15 15C15 17 14 19 12 19C10 19 10 17 10 15C10 13 12 2 12 2Z"/></svg>
     </div>

     {/* High Velocity Shell */}
     <div className="absolute top-2 left-28 w-6 h-1 bg-yellow-400 animate-[shoot_3s_infinite] opacity-0 shadow-[0_0_10px_orange]"></div>
  </div>
);

const GroundBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-b from-orange-950/60 via-stone-800 to-black opacity-80" />
    
    {/* Ruins with Fire */}
    <div className="absolute bottom-0 right-10 w-32 h-60 bg-black opacity-80 clip-ruin animate-pulse border-t border-orange-500/30">
       <div className="absolute bottom-10 left-4 text-orange-500 animate-bounce"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C12 2 12 10 12 10C12 10 8 12 8 16C8 19 10 21 12 21C14 21 16 19 16 16C16 13 13 11 13 11C13 11 15 13 15 15C15 17 14 19 12 19C10 19 10 17 10 15C10 13 12 2 12 2Z"/></svg></div>
    </div>
    <div className="absolute bottom-0 right-64 w-48 h-40 bg-black opacity-70 clip-ruin-2 border-t border-orange-500/30">
       <div className="absolute top-0 right-10 text-red-500 animate-pulse"><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C12 2 12 10 12 10C12 10 8 12 8 16C8 19 10 21 12 21C14 21 16 19 16 16C16 13 13 11 13 11C13 11 15 13 15 15C15 17 14 19 12 19C10 19 10 17 10 15C10 13 12 2 12 2Z"/></svg></div>
    </div>
    
    {/* Infantry */}
    <Soldier side="left" top="65%" delay={0} />
    <Soldier side="left" top="70%" delay={2} />
    <Soldier side="right" top="68%" delay={1} />
    <Soldier side="right" top="75%" delay={3} />
    <Soldier side="left" top="80%" delay={5} />
    <Soldier side="right" top="82%" delay={4} />

    {/* Tanks */}
    <Tank delay={0} duration={30} top="15%" scale={1.5} />
    <Tank delay={15} duration={25} top="15%" scale={1.5} />
    <Tank delay={5} duration={40} top="25%" scale={0.8} reverse={true} /> 
    <Tank delay={20} duration={35} top="20%" scale={1} reverse={true} />

    {/* Ambient Particles */}
    {[...Array(30)].map((_, i) => (
      <div key={i} className="absolute bottom-0 w-2 h-2 bg-orange-500 rounded-full blur-[2px] animate-[rise_4s_linear_infinite]"
        style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 5}s`, opacity: Math.random() }} />
    ))}
  </div>
);

const Ship = ({ delay, duration, right, scale = 1, reverse = false }) => (
  <div className={`absolute bottom-32 animate-[bob_4s_ease-in-out_infinite] opacity-90 text-black`}
       style={{ right: right, transform: `scale(${scale}) ${reverse ? 'scaleX(-1)' : ''}`, zIndex: 10 }}>
       <svg width="200" height="80" viewBox="0 0 200 80" fill="#0f172a">
         <path d="M20,40 L180,40 L160,60 L40,60 Z" />
         <rect x="80" y="25" width="20" height="15" />
         <rect x="110" y="30" width="15" height="10" />
         <rect x="130" y="35" width="20" height="2" />
         <circle cx="155" cy="36" r="5" fill="yellow" className="animate-[flash_4s_infinite] opacity-0" style={{ animationDelay: `${delay}s`}}/>
         <circle cx="90" cy="20" r="10" className="text-gray-500 animate-[smoke_2s_linear_infinite]" fill="currentColor" opacity="0.5"/>
       </svg>
       {/* Artillery Arc */}
       <div className="absolute top-8 right-0 w-3 h-3 bg-yellow-400 rounded-full animate-[arcShot_4s_infinite] shadow-[0_0_15px_red]" style={{ animationDelay: `${delay}s`}}></div>
       
       {/* Rocket/Missile */}
       <div className="absolute top-10 right-10 w-8 h-2 bg-white animate-[missileLaunch_6s_ease-in_infinite]" style={{ animationDelay: `${delay + 1}s` }}>
          <div className="absolute right-0 top-0.5 w-10 h-1 bg-gray-400 blur-sm"></div>
       </div>
  </div>
);

const FastBoat = ({ delay, top, reverse }) => (
  <div className={`absolute w-16 h-8 text-stone-900 animate-[jetPass_10s_linear_infinite]`}
       style={{ bottom: top, animationDelay: `${delay}s`, animationDuration: '8s', left: reverse ? 'auto' : '-10%', right: reverse ? '-10%' : 'auto', animationName: reverse ? 'tankMoveReverse' : 'tankMove' }}>
     <svg width="60" height="20" viewBox="0 0 60 20" fill="currentColor" transform={reverse ? "scale(-1,1)" : ""}>
        <path d="M0,20 L50,20 L60,5 L10,5 Z" />
        <rect x="15" y="0" width="10" height="5" />
        <path d="M40,5 L30,0 L20,5" />
     </svg>
     <div className="absolute bottom-0 -left-10 w-20 h-1 bg-white/30 blur-sm"></div>
  </div>
);

const Submarine = () => (
   <div className="absolute bottom-10 left-[10%] animate-[subPass_40s_linear_infinite] opacity-40 text-black z-0 scale-[2]">
      <svg width="120" height="40" viewBox="0 0 120 40" fill="#020617">
         <path d="M20,20 Q10,20 10,25 Q10,30 20,30 L100,30 Q110,30 110,25 Q110,20 100,20 Z" />
         <path d="M50,20 L50,10 L60,10 L60,20" />
         <rect x="55" y="5" width="2" height="5" />
      </svg>
   </div>
);

const Fish = ({ top, delay, duration, reverse }) => (
  <div className={`absolute text-blue-300/20 animate-[fishSwim_15s_linear_infinite]`}
       style={{ 
         top: top, 
         animationDelay: `${delay}s`, 
         animationDuration: `${duration}s`,
         left: reverse ? 'auto' : '-10%',
         right: reverse ? '-10%' : 'auto',
         transform: reverse ? 'scaleX(-1)' : 'scaleX(1)',
         animationName: reverse ? 'tankMoveReverse' : 'tankMove'
       }}>
     <svg width="20" height="10" viewBox="0 0 30 20" fill="currentColor">
        <path d="M25,10 Q20,0 10,5 L0,10 L10,15 Q20,20 25,10 L30,5 L30,15 Z" />
     </svg>
  </div>
);

const FallingBomb = ({ left, delay }) => (
  <div className="absolute -top-10 animate-[bombDrop_4s_ease-in_infinite]"
       style={{ left: left, animationDelay: `${delay}s` }}>
     <div className="w-2 h-4 bg-black rounded-b-full"></div>
  </div>
);

const Splash = ({ left, delay }) => (
   <div className="absolute bottom-40 animate-[splash_4s_ease-out_infinite]"
        style={{ left: left, animationDelay: `${delay}s` }}>
      <div className="w-12 h-4 bg-white/60 rounded-full blur-md"></div>
      <div className="absolute bottom-0 left-4 w-4 h-16 bg-white/40 blur-md transform -translate-x-1/2"></div>
   </div>
);

const NavalBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-b from-slate-800 via-blue-900 to-black opacity-90" />
    
    {/* UNDERWATER LAYER */}
    <Submarine />
    <Fish top="70%" delay={0} duration={20} />
    <Fish top="80%" delay={5} duration={25} reverse={true} />
    <Fish top="60%" delay={10} duration={18} />
    <Fish top="85%" delay={2} duration={30} reverse={true} />

    {/* HORIZON */}
    <div className="absolute bottom-40 w-full h-1 bg-white/5"></div>

    {/* SURFACE BATTLE */}
    <Ship delay={0} right="10%" scale={1.8} />
    <Ship delay={2} right="60%" scale={1.2} reverse={true} />
    <FastBoat delay={0} top="35%" />
    <FastBoat delay={4} top="40%" reverse={true} />
    
    {/* BOMBARDMENT */}
    <FallingBomb left="20%" delay={0.5} />
    <Splash left="20%" delay={0.5} />
    <FallingBomb left="50%" delay={2.5} />
    <Splash left="50%" delay={2.5} />
    <FallingBomb left="80%" delay={1.2} />
    <Splash left="80%" delay={1.2} />

    {/* Sinking Ship */}
    <div className="absolute bottom-24 left-[10%] animate-[sink_15s_ease-in-out_infinite] opacity-80 text-black scale-[1.5]">
       <svg width="200" height="80" viewBox="0 0 200 80" fill="#0f172a">
         <path d="M20,40 L180,40 L160,60 L40,60 Z" />
         <rect x="80" y="25" width="20" height="15" />
         <circle cx="95" cy="30" r="15" className="text-orange-500 animate-pulse" fill="currentColor"/>
       </svg>
    </div>

    {/* Dynamic Waves */}
    <div className="absolute bottom-0 w-[200%] h-48 bg-blue-500/20 blur-md animate-[wave_8s_linear_infinite] z-20" />
    <div className="absolute bottom-10 w-[200%] h-48 bg-cyan-400/10 blur-md animate-[wave_12s_linear_infinite_reverse] z-20" />
  </div>
);

const Jet = ({ top, delay, duration, reverse }) => (
  <div className={`absolute animate-[jetPass_5s_linear_infinite] opacity-90 text-black scale-150`}
       style={{ top: top, animationDelay: `${delay}s`, animationDuration: `${duration}s`, left: reverse ? 'auto' : '-10%', right: reverse ? '-10%' : 'auto', animationName: reverse ? 'jetPassReverse' : 'jetPass' }}>
    <svg width="40" height="30" viewBox="0 0 40 30" fill="#111" transform={reverse ? "rotate(-10) scale(-1,1)" : "rotate(10)"}>
      <path d="M0,15 L30,0 L30,30 Z M30,15 L40,15" />
      <rect x="-5" y="14" width="5" height="2" fill="orange" className="animate-pulse"/>
    </svg>
    
    {/* TRACER ROUNDS */}
    <div className={`absolute top-4 ${reverse ? 'right-10' : 'left-10'} w-24 h-1 flex gap-2 ${reverse ? 'flex-row-reverse' : 'flex-row'}`}>
       <div className="w-3 h-0.5 bg-yellow-300 animate-[ping_0.1s_linear_infinite]"></div>
       <div className="w-3 h-0.5 bg-yellow-500 animate-[ping_0.1s_linear_infinite_0.05s]"></div>
       <div className="w-3 h-0.5 bg-orange-500 animate-[ping_0.1s_linear_infinite_0.1s]"></div>
    </div>
    
    {/* MISSILE */}
    <div className={`absolute top-5 ${reverse ? 'right-0' : 'left-0'} w-4 h-1 bg-white animate-[missileLaunch_1s_ease-in_infinite]`} style={{ animationDelay: `${delay + 1}s` }}></div>
  </div>
);

const AirBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute inset-0 bg-gradient-to-b from-sky-950 via-slate-800 to-black opacity-90" />
    
    {/* More Clouds for Depth */}
    {[...Array(8)].map((_, i) => (
      <div key={i} className="absolute w-64 h-24 bg-white/10 blur-3xl rounded-full animate-[cloud_20s_linear_infinite]"
           style={{ top: `${Math.random() * 80}%`, left: `-20%`, animationDuration: `${15 + Math.random() * 10}s` }} />
    ))}

    <Jet top="10%" delay={0} duration={6} />
    <Jet top="20%" delay={3} duration={5} reverse={true} />
    <Jet top="40%" delay={1} duration={7} />
    <Jet top="60%" delay={2} duration={4} reverse={true} />
    
    <div className="absolute top-[30%] left-[50%] animate-[hover_8s_ease-in-out_infinite] opacity-60 text-black scale-125">
       <svg width="80" height="40" viewBox="0 0 80 40" fill="#1c1917">
          <path d="M20,15 L60,15 L60,25 L30,25 L20,20 Z" />
          <rect x="35" y="5" width="2" height="10" />
          <rect x="10" y="5" width="50" height="2" className="animate-spin origin-[36px_6px]" />
          <path d="M60,20 L75,18" stroke="currentColor" strokeWidth="2" />
          <circle cx="75" cy="18" r="2" />
          <circle cx="20" cy="25" r="2" fill="yellow" className="animate-[flash_0.5s_infinite]" />
       </svg>
       <div className="absolute top-8 left-6 w-0.5 h-10 bg-gradient-to-b from-yellow-500 to-transparent animate-pulse"></div>
    </div>

    <div className="absolute top-10 left-[40%] animate-[crash_8s_linear_infinite] opacity-90 z-0">
      <svg width="60" height="60" viewBox="0 0 60 60" fill="currentColor" className="text-stone-900">
         <path d="M30,10 L40,50 L30,45 L20,50 Z" />
         <path d="M10,40 L50,40 L30,20 Z" /> 
         <circle cx="30" cy="10" r="5" className="text-orange-500 animate-pulse" fill="currentColor"/>
         <circle cx="30" cy="0" r="8" className="text-red-500 opacity-50" fill="currentColor"/>
         <circle cx="30" cy="-10" r="12" className="text-gray-500 opacity-40" fill="currentColor"/>
      </svg>
    </div>
  </div>
);

/**
 * --- CONFIGURATION ---
 */
const DIFFICULTIES = {
  recruit: { rows: 9, cols: 9, mines: 10, label: 'Recruit', scoreMult: 1 },
  veteran: { rows: 16, cols: 16, mines: 40, label: 'Veteran', scoreMult: 2 },
  general: { rows: 16, cols: 30, mines: 99, label: 'General', scoreMult: 3 },
};

const THEMES = {
  ground: { label: 'Ground War', color: 'text-orange-500', icon: Shield },
  naval:  { label: 'Naval Strike', color: 'text-blue-400', icon: Anchor },
  air:    { label: 'Air Supremacy', color: 'text-sky-400', icon: Plane },
};

const NUMBER_COLORS = [
  'opacity-0',      
  'text-blue-400 font-black drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]',  
  'text-green-400 font-black drop-shadow-[0_0_8px_rgba(74,222,128,0.6)]', 
  'text-red-400 font-black drop-shadow-[0_0_8px_rgba(248,113,113,0.6)]',   
  'text-purple-400 font-black',
  'text-yellow-600 font-black',
  'text-pink-400 font-black',  
  'text-gray-200',  
  'text-gray-400'   
];

/**
 * --- TUTORIAL ---
 */
const Tutorial = ({ onBack }) => {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "OBJECTIVE: SURVIVE",
      desc: "There are invisible mines hidden on the grid. Your mission is to reveal all the SAFE squares. If you click a mine, it's Game Over.",
      visual: (
        <div className="grid grid-cols-3 gap-1 bg-stone-700 p-2 rounded">
           {[...Array(9)].map((_,i) => (
             <div key={i} className={`w-10 h-10 ${i===4 ? 'bg-stone-800 border-2 border-red-500/50' : 'bg-stone-600'} flex items-center justify-center rounded`}>
               {i===4 ? <Bomb size={20} className="text-red-500"/> : ''}
             </div>
           ))}
        </div>
      )
    },
    {
      title: "INTEL (THE NUMBERS)",
      desc: "This is NOT a guessing game. When you reveal a safe square, a number appears. This number tells you EXACTLY how many mines are touching that square.",
      visual: (
        <div className="relative">
          <div className="grid grid-cols-3 gap-1 bg-stone-700 p-2 rounded">
             {[...Array(9)].map((_,i) => {
               if(i === 4) return <div key={i} className="w-10 h-10 bg-[#1a1a1a] flex items-center justify-center text-blue-400 font-bold border border-white/10">1</div>
               if(i === 5) return <div key={i} className="w-10 h-10 bg-stone-600 flex items-center justify-center"><Bomb size={16} className="text-white/20"/></div> 
               return <div key={i} className="w-10 h-10 bg-stone-600 opacity-50"></div>
             })}
          </div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 border-2 border-yellow-500 rounded animate-pulse pointer-events-none"/>
        </div>
      )
    },
    {
      title: "MARK THE THREAT",
      desc: "If you are 100% sure a square hides a mine, RIGHT CLICK (or long press) to place a Flag. This protects you from clicking it.",
      visual: (
        <div className="relative grid grid-cols-3 gap-1 bg-stone-700 p-2 rounded">
           {[...Array(9)].map((_,i) => (
             <div key={i} className={`w-10 h-10 flex items-center justify-center rounded transition-all ${i===4 ? 'bg-stone-600' : 'bg-[#1a1a1a]'}`}>
               {i===4 ? <div className="text-yellow-500 animate-bounce">⚑</div> : ''}
               {i===3 ? <span className="text-blue-400 font-bold">1</span> : ''}
             </div>
           ))}
        </div>
      )
    }
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 z-20 animate-in fade-in slide-in-from-bottom-4">
      <div className="glass-panel bg-stone-900/60 backdrop-blur-xl border border-stone-700 p-8 rounded-2xl max-w-lg w-full shadow-2xl relative">
        <div className="text-yellow-500 font-bold text-xs tracking-[0.3em] uppercase mb-2">How to Play</div>
        <h2 className="text-2xl font-black text-white mb-8 flex items-center gap-2">{steps[step].title}</h2>

        <div className="min-h-[150px] flex items-center justify-center bg-black/20 rounded-xl mb-8 border border-white/5">
          {steps[step].visual}
        </div>

        <p className="text-stone-300 text-lg mb-8 leading-relaxed">{steps[step].desc}</p>

        <div className="flex justify-between items-center">
          <button 
            onClick={() => setStep(s => Math.max(0, s-1))}
            disabled={step === 0}
            className="glass-btn px-4 py-2 rounded text-sm font-bold uppercase transition-colors flex items-center gap-2 disabled:opacity-30"
          >
            <ChevronLeft size={16}/> Prev
          </button>
          {step < steps.length - 1 ? (
            <button 
              onClick={() => setStep(s => Math.min(steps.length-1, s+1))}
              className="px-6 py-2 bg-yellow-500 text-black rounded hover:bg-yellow-400 font-bold uppercase text-sm transition-colors flex items-center gap-2"
            >
              Next <ChevronRight size={16}/>
            </button>
          ) : (
             <button onClick={onBack} className="px-6 py-2 bg-green-500 text-black rounded hover:bg-green-400 font-bold uppercase text-sm transition-colors flex items-center gap-2">
              I'm Ready <Play size={16} fill="black"/>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * --- MASCOT COMPONENT ---
 */
const Mascot = ({ gameState, onReset, theme }) => {
  const [eyePos, setEyePos] = useState({ x: 0, y: 0 });
  const faceRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!faceRef.current || gameState === 'lost') return;
      const rect = faceRef.current.getBoundingClientRect();
      const faceX = rect.left + rect.width / 2;
      const faceY = rect.top + rect.height / 2;
      const angle = Math.atan2(e.clientY - faceY, e.clientX - faceX);
      const distance = Math.min(3, Math.hypot(e.clientX - faceX, e.clientY - faceY) / 15);
      setEyePos({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [gameState]);

  return (
    <button ref={faceRef} onClick={onReset} className="relative w-14 h-14 transition-transform hover:scale-105 active:scale-95 group z-50">
      <svg viewBox="0 0 64 64" className="drop-shadow-lg overflow-visible">
        <circle cx="32" cy="32" r="30" fill={gameState === 'lost' ? '#57534e' : '#fbbf24'} stroke="#78350f" strokeWidth="2" />
        
        {gameState === 'lost' ? (
          <g>
            <path d="M18 34 L26 42 M26 34 L18 42" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
            <path d="M38 34 L46 42 M46 34 L38 42" stroke="#1f2937" strokeWidth="3" strokeLinecap="round" />
            <path d="M24 50 Q32 44 40 50" stroke="#1f2937" strokeWidth="3" fill="none" />
          </g>
        ) : gameState === 'won' ? (
          <g>
             <path d="M14 34 Q32 34 32 42 Q32 49 22 49 Q12 49 14 42 Z" fill="#111" />
             <path d="M38 42 Q38 34 56 34 L56 42 Q56 49 46 49 Q38 49 38 42 Z" fill="#111" />
             <line x1="32" y1="38" x2="38" y2="38" stroke="#111" strokeWidth="2" />
             <path d="M24 54 Q32 60 40 54" stroke="#1f2937" strokeWidth="3" fill="none" />
          </g>
        ) : (
          <g>
             <circle cx="22" cy="36" r="6" fill="white" stroke="#333" strokeWidth="1"/>
             <circle cx="42" cy="36" r="6" fill="white" stroke="#333" strokeWidth="1"/>
             <circle cx={22 + eyePos.x} cy={36 + eyePos.y} r="2.5" fill="#111" />
             <circle cx={42 + eyePos.x} cy={36 + eyePos.y} r="2.5" fill="#111" />
             <path d="M22 50 Q32 56 42 50" stroke="#1f2937" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}

        {theme === 'ground' && (
          <g transform="translate(-5, -15) scale(1.15)">
            <path d="M6 25 Q32 -5 58 25" fill="#4a5d23" stroke="#2a3313" strokeWidth="2" />
            <rect x="6" y="24" width="52" height="6" fill="#3f4f1d" rx="2" />
            <circle cx="20" cy="15" r="4" fill="#2a3313" opacity="0.4"/>
            <circle cx="45" cy="10" r="5" fill="#2a3313" opacity="0.4"/>
            <path d="M10 28 Q32 50 54 28" fill="none" stroke="#2a3313" strokeWidth="2" opacity="0.5"/>
          </g>
        )}
        {theme === 'naval' && (
          <g transform="translate(-6, -18) scale(1.2)">
            <path d="M10 20 Q32 2 54 20 L52 28 L12 28 Z" fill="#fff" stroke="#999" strokeWidth="1"/>
            <path d="M12 28 Q32 35 52 28" fill="none" stroke="#ccc" strokeWidth="2"/>
            <rect x="20" y="26" width="24" height="3" fill="navy" />
            <path d="M30 15 L34 15 L32 12 Z" fill="gold"/> 
          </g>
        )}
        {theme === 'air' && (
          <g transform="translate(-5, -12) scale(1.15)">
             <path d="M8 28 Q32 -8 56 28" fill="#333" stroke="#000" strokeWidth="2" />
             <rect x="28" y="0" width="8" height="28" fill="#222"/> 
             <g transform="translate(0, -4)">
                <path d="M8 20 Q32 15 56 20" stroke="#111" strokeWidth="4" fill="none"/> 
                <rect x="10" y="16" width="44" height="14" rx="6" fill="#87ceeb" stroke="#555" strokeWidth="2" opacity="0.3"/> 
                <rect x="10" y="16" width="44" height="14" rx="6" fill="url(#glare)" opacity="0.3"/> 
             </g>
          </g>
        )}
        <defs>
          <linearGradient id="glare" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.8"/>
            <stop offset="100%" stopColor="white" stopOpacity="0"/>
          </linearGradient>
        </defs>
      </svg>
    </button>
  );
};

/**
 * --- MAIN APP ---
 */
export default function App() {
  const [view, setView] = useState('menu'); 
  const [difficulty, setDifficulty] = useState('recruit');
  const [themeKey, setThemeKey] = useState('ground');
  
  const [grid, setGrid] = useState([]);
  const [gameState, setGameState] = useState('idle'); 
  const [flags, setFlags] = useState(0);
  const [time, setTime] = useState(0);
  const [score, setScore] = useState(0);
  
  const [sfx, setSfx] = useState(true);
  const [music, setMusic] = useState(true);

  const timerRef = useRef(null);

  const getConfig = () => ({ ...DIFFICULTIES[difficulty], ...THEMES[themeKey] });

  const initBoard = useCallback(() => {
    const config = { ...DIFFICULTIES[difficulty], ...THEMES[themeKey] };
    const { rows, cols } = config;
    const newGrid = Array(rows).fill(null).map((_, r) =>
      Array(cols).fill(null).map((_, c) => ({
        row: r, col: c, isMine: false, isOpen: false, isFlagged: false, count: 0, isExploded: false
      }))
    );
    setGrid(newGrid);
    setGameState('idle');
    setFlags(0);
    setTime(0);
    setScore(0);
    if (timerRef.current) clearInterval(timerRef.current);
  }, [difficulty, themeKey]);

  useEffect(() => {
    if (music) {
      SoundEngine.resume();
      SoundEngine.startMusic();
    } else {
      SoundEngine.stopMusic();
    }
    return () => SoundEngine.stopMusic();
  }, [music]);

  useEffect(() => {
    const wakeUp = () => {
      SoundEngine.resume();
      if(music) SoundEngine.startMusic();
      window.removeEventListener('click', wakeUp);
    };
    window.addEventListener('click', wakeUp);
    return () => window.removeEventListener('click', wakeUp);
  }, [music]);

  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = setInterval(() => {
        setTime((t) => t + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [gameState]);

  const placeMines = (safeRow, safeCol, currentGrid) => {
    const config = getConfig();
    const { rows, cols, mines } = config;
    let placed = 0;
    const newGrid = currentGrid.map(row => row.map(cell => ({ ...cell })));

    while (placed < mines) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);
      const isSafe = Math.abs(r - safeRow) <= 1 && Math.abs(c - safeCol) <= 1;
      
      if (!newGrid[r][c].isMine && !isSafe) {
        newGrid[r][c].isMine = true;
        placed++;
      }
    }
    
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!newGrid[r][c].isMine) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && newGrid[nr][nc].isMine) count++;
            }
          }
          newGrid[r][c].count = count;
        }
      }
    }
    return newGrid;
  };

  const reveal = (r, c, currentGrid) => {
    const config = getConfig();
    if (r < 0 || r >= config.rows || c < 0 || c >= config.cols || currentGrid[r][c].isOpen || currentGrid[r][c].isFlagged) return 0;
    
    const cell = currentGrid[r][c];
    cell.isOpen = true;
    let points = 10 * config.scoreMult; 

    if (cell.count === 0 && !cell.isMine) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          points += reveal(r + dr, c + dc, currentGrid);
        }
      }
    }
    return points;
  };

  const handleClick = (r, c) => {
    if (gameState === 'won' || gameState === 'lost' || grid[r][c].isFlagged) return;
    SoundEngine.resume(); 

    let newGrid = grid.map(row => row.map(cell => ({ ...cell })));
    let currentScore = score;

    if (gameState === 'idle') {
      newGrid = placeMines(r, c, newGrid);
      setGameState('playing');
    }

    const cell = newGrid[r][c];
    const config = getConfig();

    if (cell.isMine) {
      cell.isExploded = true;
      cell.isOpen = true;
      newGrid.forEach(row => row.forEach(c => { if (c.isMine) c.isOpen = true; }));
      setGrid(newGrid);
      setGameState('lost');
      if (sfx) SoundEngine.playSFX('explosion');
    } else {
      const points = reveal(r, c, newGrid);
      setGrid(newGrid);
      setScore(currentScore + points);
      if (sfx) SoundEngine.playSFX('click');
      
      let opened = 0;
      newGrid.forEach(row => row.forEach(c => { if (c.isOpen) opened++; }));
      if (opened === (config.rows * config.cols - config.mines)) {
        winGame();
      }
    }
  };

  const winGame = () => {
    setGameState('won');
    setScore(s => s + 500); 
    if (sfx) SoundEngine.playSFX('win');
  };

  const handleRightClick = (e, r, c) => {
    e.preventDefault();
    if (gameState !== 'playing' && gameState !== 'idle') return;
    
    const config = getConfig();
    const newGrid = grid.map(row => row.map(cell => ({ ...cell })));
    const cell = newGrid[r][c];
    
    if (!cell.isOpen) {
      if (!cell.isFlagged) {
        if (flags >= config.mines) {
          if(sfx) SoundEngine.playSFX('error');
          return; 
        }
        if (sfx) SoundEngine.playSFX('flag');
        cell.isFlagged = true;
        setFlags(prev => prev + 1);
      } else {
        if (sfx) SoundEngine.playSFX('flag');
        cell.isFlagged = false;
        setFlags(prev => prev - 1);
      }
      setGrid(newGrid);
    }
  };

  const startGame = () => {
    initBoard();
    setView('game');
    if (music) SoundEngine.startMusic();
  };

  const renderBackground = () => {
    if (themeKey === 'naval') return <NavalBackground />;
    if (themeKey === 'air') return <AirBackground />;
    return <GroundBackground />;
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-white font-mono selection:bg-yellow-500/50 flex flex-col relative overflow-hidden">
      
      {/* --- DYNAMIC BACKGROUND --- */}
      {renderBackground()}

      {/* --- TOP BAR (AUDIO CONTROLS) --- */}
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <button 
          onClick={() => setSfx(!sfx)} 
          className={`glass-btn p-2 rounded-full border transition-all ${sfx ? 'bg-yellow-500 text-black border-yellow-500' : 'bg-red-500 text-white border-red-500'}`}
        >
          {sfx ? <Volume2 size={16} /> : <div className="relative"><VolumeX size={16}/><div className="absolute inset-0 flex items-center justify-center"><div className="w-full h-0.5 bg-white rotate-45"></div></div></div>}
        </button>
        <button 
          onClick={() => setMusic(!music)} 
          className={`glass-btn p-2 rounded-full border transition-all ${music ? 'bg-yellow-500 text-black border-yellow-500' : 'bg-red-500 text-white border-red-500'}`}
        >
          {music ? <Music size={16} /> : <div className="relative"><Music2 size={16}/><div className="absolute inset-0 flex items-center justify-center"><div className="w-full h-0.5 bg-white rotate-45"></div></div></div>}
        </button>
      </div>

      {/* --- TUTORIAL VIEW --- */}
      {view === 'tutorial' && <Tutorial onBack={() => setView('menu')} />}

      {/* --- MENU SCREEN --- */}
      {view === 'menu' && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 z-10 animate-in fade-in zoom-in duration-300">
          <div className="mb-10 text-center">
            <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-yellow-400 to-yellow-700 drop-shadow-lg tracking-tighter">
              MINESWEEPER
            </h1>
            <div className="mt-2 text-yellow-600 tracking-[0.5em] text-xs font-bold uppercase">Tactical Operations</div>
          </div>

          <div className="w-full max-w-lg space-y-6">
            
            {/* DIFFICULTY SELECTION */}
            <div className="space-y-2">
              <span className="text-xs uppercase text-stone-500 font-bold tracking-widest pl-1">1. Select Intel Level</span>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(DIFFICULTIES).map(([key, lvl]) => (
                  <button
                    key={key}
                    onClick={() => setDifficulty(key)}
                    className={`py-3 px-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all backdrop-blur-sm ${
                      difficulty === key
                        ? 'border-yellow-500 bg-yellow-500/20 text-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]' 
                        : 'border-stone-800 bg-black/40 text-stone-500 hover:border-stone-600'
                    }`}
                  >
                    <span className="font-bold uppercase text-[10px] tracking-wider">{lvl.label}</span>
                    <span className="text-[10px] opacity-70">{lvl.rows}x{lvl.cols}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* THEME SELECTION */}
            <div className="space-y-2">
              <span className="text-xs uppercase text-stone-500 font-bold tracking-widest pl-1">2. Select Theater of War</span>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(THEMES).map(([key, thm]) => (
                  <button
                    key={key}
                    onClick={() => setThemeKey(key)}
                    className={`py-3 px-2 rounded-lg border-2 flex flex-col items-center gap-1 transition-all backdrop-blur-sm ${
                      themeKey === key
                        ? `border-white/50 bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)]` 
                        : 'border-stone-800 bg-black/40 text-stone-500 hover:border-stone-600'
                    }`}
                  >
                    <thm.icon size={18} className={themeKey === key ? thm.color : ''} />
                    <span className="font-bold uppercase text-[10px] tracking-wider">{thm.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button 
              onClick={startGame}
              className="w-full py-4 bg-yellow-500 hover:bg-yellow-400 text-black font-black text-lg uppercase tracking-widest rounded-lg shadow-lg hover:shadow-yellow-500/20 transition-all flex items-center justify-center gap-2 mt-8"
            >
              <Play size={20} fill="black" /> Deploy
            </button>
            
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setView('tutorial')}
                className="glass-btn w-full py-3 bg-stone-900/60 hover:bg-stone-800 text-stone-300 font-bold text-sm uppercase tracking-widest rounded-lg border border-stone-700 transition-all flex items-center justify-center gap-2 backdrop-blur"
              >
                <HelpCircle size={16}/> How to Play
              </button>
              <button 
                onClick={() => setView('credits')}
                className="glass-btn w-full py-3 bg-stone-900/60 hover:bg-stone-800 text-stone-400 font-bold text-sm uppercase tracking-widest rounded-lg border border-stone-700 transition-all backdrop-blur"
              >
                Credits
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CREDITS SCREEN --- */}
      {view === 'credits' && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 z-10">
          <div className="glass-panel bg-stone-900/60 backdrop-blur-xl border border-stone-700 p-8 rounded-2xl text-center max-w-md w-full shadow-2xl">
            <User size={48} className="mx-auto text-yellow-500 mb-4" />
            <h2 className="text-2xl font-bold text-white mb-6">OPERATIONS TEAM</h2>
            <div className="space-y-4 mb-8">
              <div>
                <p className="text-xs text-stone-500 uppercase tracking-widest">Lead Engineer</p>
                <p className="text-lg text-yellow-400 font-bold">Nhat Nam Do</p>
              </div>
              <div>
                <p className="text-xs text-stone-500 uppercase tracking-widest">Secure Comms</p>
                <p className="text-stone-300">namdok2k3@gmail.com</p>
              </div>
            </div>
            <button onClick={() => setView('menu')} className="glass-btn px-6 py-2 border border-stone-600 hover:bg-stone-800 rounded-full text-sm transition-all">
              Return to Base
            </button>
          </div>
        </div>
      )}

      {/* --- GAME SCREEN --- */}
      {view === 'game' && (
        <div className="flex-1 flex flex-col items-center p-4 relative z-10">
          
          <div className="w-full max-w-5xl flex items-center justify-between mb-4">
            <button onClick={() => setView('menu')} className="glass-btn flex items-center gap-2 text-stone-400 hover:text-white transition-colors uppercase text-xs font-bold tracking-wider bg-black/40 px-3 py-1 rounded-full backdrop-blur">
              <ArrowLeft size={16} /> Abort Mission
            </button>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <div className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Score</div>
                <div className="text-2xl font-mono text-yellow-500 leading-none">{score}</div>
              </div>
            </div>
          </div>

          {/* HEADS UP DISPLAY */}
          <div className="bg-stone-900/60 backdrop-blur-md rounded-t-xl border border-stone-700 p-3 flex items-center justify-between w-fit min-w-[300px] gap-8 shadow-2xl relative overflow-visible">
             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-[shimmer_2s_infinite] pointer-events-none rounded-t-xl"></div>

            <div className="flex items-center gap-3 bg-black/50 px-3 py-1.5 rounded border border-white/5 relative z-10">
              <div className="flex flex-col">
                <span className="text-[9px] uppercase text-stone-500 leading-none">Mines</span>
                <div className="flex items-center gap-2">
                   <Bomb className="text-red-500" size={16} />
                   <span className="font-mono text-xl text-red-500">{Math.max(0, getConfig().mines - flags)}</span>
                </div>
              </div>
            </div>

            <Mascot gameState={gameState} onReset={initBoard} theme={themeKey} />

            <div className="flex items-center gap-3 bg-black/50 px-3 py-1.5 rounded border border-white/5 relative z-10">
              <div className="flex flex-col items-end">
                <span className="text-[9px] uppercase text-stone-500 leading-none">Time</span>
                <div className="flex items-center gap-2">
                   <span className="font-mono text-xl text-green-500">{String(time).padStart(3, '0')}</span>
                   <Clock className="text-green-500" size={16} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-black/40 backdrop-blur-sm border-x border-b border-stone-700 p-4 rounded-b-xl shadow-2xl overflow-auto max-w-full max-h-[80vh] custom-scrollbar relative">
            
            <div 
              className="grid gap-[2px] bg-stone-800/50 p-[2px]"
              style={{ gridTemplateColumns: `repeat(${getConfig().cols}, 30px)` }}
              onContextMenu={(e) => e.preventDefault()}
            >
              {grid.map((row, r) => 
                row.map((cell, c) => (
                  <button
                    key={`${r}-${c}`}
                    className={`
                      w-[30px] h-[30px] flex items-center justify-center text-sm font-bold transition-all duration-75 relative
                      ${!cell.isOpen 
                        ? 'bg-stone-600 hover:bg-stone-500 shadow-[inset_1px_1px_0_rgba(255,255,255,0.1)]' 
                        : 'bg-[#151515]/90'
                      }
                      ${cell.isMine && cell.isExploded ? 'bg-red-600 !shadow-none' : ''}
                      ${gameState === 'lost' && cell.isMine && !cell.isExploded ? 'bg-stone-800 border-red-900/50 border' : ''}
                    `}
                    onClick={() => handleClick(r, c)}
                    onContextMenu={(e) => handleRightClick(e, r, c)}
                  >
                    {cell.isFlagged && <div className="text-yellow-500 drop-shadow-md">⚑</div>}
                    {cell.isOpen && !cell.isMine && cell.count > 0 && (
                      <span className={NUMBER_COLORS[cell.count]}>{cell.count}</span>
                    )}
                    {cell.isOpen && cell.isMine && (
                      <Bomb size={18} className={cell.isExploded ? 'text-white fill-white animate-pulse' : 'text-red-900'} />
                    )}
                  </button>
                ))
              )}
            </div>

            {/* --- CRYSTAL CLEAR GLASS VICTORY/LOSS MODAL --- */}
            {(gameState === 'won' || gameState === 'lost') && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/10 backdrop-blur-[2px] animate-in fade-in duration-500">
                <div className="bg-stone-900/20 backdrop-blur-xl border border-white/20 p-8 rounded-2xl shadow-2xl text-center transform scale-100 max-w-sm w-full ring-1 ring-white/10">
                  <div className="flex justify-center mb-4">
                     {gameState === 'won' ? <Trophy size={64} className="text-yellow-400 animate-bounce"/> : <Skull size={64} className="text-red-600"/>}
                  </div>
                  <h2 className={`text-4xl font-black mb-2 uppercase italic ${gameState === 'won' ? 'text-yellow-400' : 'text-red-500'}`}>
                    {gameState === 'won' ? 'Mission Success' : 'KIA'}
                  </h2>
                  <div className="grid grid-cols-2 gap-4 my-6">
                    <div className="bg-white/10 p-3 rounded border border-white/10">
                      <div className="text-[10px] uppercase text-white/70 font-bold">Final Score</div>
                      <div className="text-2xl font-mono text-white">{score}</div>
                    </div>
                    <div className="bg-white/10 p-3 rounded border border-white/10">
                      <div className="text-[10px] uppercase text-white/70 font-bold">Time Elapsed</div>
                      <div className="text-2xl font-mono text-white">{time}s</div>
                    </div>
                  </div>
                  <div className="flex gap-2 justify-center">
                    <button onClick={initBoard} className="px-6 py-3 bg-yellow-500 text-black font-bold rounded hover:bg-yellow-400 transition-colors uppercase text-sm w-full shadow-lg">
                      Retry
                    </button>
                    <button onClick={() => setView('menu')} className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/10 text-white font-bold rounded transition-colors uppercase text-sm shadow-lg backdrop-blur-md">
                      Menu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
        
        .glass-btn {
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }

        .clip-ruin { clip-path: polygon(10% 0, 30% 20%, 50% 10%, 70% 30%, 90% 10%, 100% 100%, 0% 100%); }
        .clip-ruin-2 { clip-path: polygon(20% 10%, 40% 30%, 60% 0%, 80% 20%, 100% 100%, 0% 100%); }

        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        @keyframes rise {
          0% { transform: translateY(0) scale(1); opacity: 0; }
          20% { opacity: 0.8; }
          100% { transform: translateY(-80vh) scale(0); opacity: 0; }
        }
        @keyframes wave {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes cloud {
          0% { transform: translateX(0); opacity: 0; }
          10% { opacity: 0.4; }
          90% { opacity: 0.4; }
          100% { transform: translateX(120vw); opacity: 0; }
        }
        @keyframes jetPass {
          0% { transform: translate(-100px, 100px); }
          100% { transform: translate(120vw, -200px); }
        }
        @keyframes jetPassReverse {
          0% { transform: translate(120vw, 100px); }
          100% { transform: translate(-100px, -200px); }
        }
        @keyframes crash {
          0% { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(300px, 300px) rotate(720deg); opacity: 0; }
        }
        @keyframes sink {
          0% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(10px) rotate(2deg); }
          100% { transform: translateY(0) rotate(0deg); }
        }
        @keyframes smoke {
           0% { transform: translateY(0) scale(1); opacity: 0.5; }
           100% { transform: translateY(-20px) scale(2); opacity: 0; }
        }
        @keyframes tankMove {
          0% { transform: translateX(-20vw); }
          100% { transform: translateX(120vw); }
        }
        @keyframes tankMoveReverse {
          0% { transform: translateX(120vw); }
          100% { transform: translateX(-20vw); }
        }
        @keyframes hover {
          0%, 100% { transform: translate(0, 0); }
          50% { transform: translate(0, -20px); }
        }
        @keyframes bob {
          0%, 100% { transform: translateY(0) rotate(1deg); }
          50% { transform: translateY(5px) rotate(-1deg); }
        }
        @keyframes flash {
          0%, 100% { opacity: 0; transform: scale(1); }
          5% { opacity: 1; transform: scale(1.5); }
          10% { opacity: 0; transform: scale(1); }
        }
        @keyframes shoot {
          0% { transform: translateX(0); opacity: 1; }
          100% { transform: translateX(200px); opacity: 0; }
        }
        @keyframes arcShot {
          0% { transform: translate(0, 0); opacity: 1; }
          50% { transform: translate(-50px, -50px); opacity: 1; }
          100% { transform: translate(-100px, 20px); opacity: 0; }
        }
        @keyframes fishSwim {
          0% { transform: translateX(-100px); }
          100% { transform: translateX(120vw); }
        }
        @keyframes bombDrop {
          0% { transform: translateY(0); opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateY(80vh); opacity: 0; }
        }
        @keyframes splash {
          0% { transform: scale(0); opacity: 1; }
          50% { opacity: 0.8; }
          100% { transform: scale(2); opacity: 0; }
        }
        @keyframes subPass {
          0% { transform: translateX(120vw); }
          100% { transform: translateX(-120vw); }
        }
        @keyframes missileLaunch {
           0% { transform: translateX(0); opacity: 1; }
           100% { transform: translateX(200px); opacity: 0; }
        }
        @keyframes marchLeft {
           0% { left: -10%; opacity: 1; }
           50% { left: 45%; opacity: 1; }
           55% { left: 45%; opacity: 0; }
           100% { left: 45%; opacity: 0; }
        }
        @keyframes marchRight {
           0% { right: -10%; opacity: 1; }
           50% { right: 45%; opacity: 1; }
           55% { right: 45%; opacity: 0; }
           100% { right: 45%; opacity: 0; }
        }
        @keyframes legMove {
           0% { transform: rotate(-10deg); }
           100% { transform: rotate(10deg); }
        }
        @keyframes pulse {
           0%, 100% { transform: scale(1); opacity: 0.8; }
           50% { transform: scale(1.2); opacity: 1; }
        }
      `}</style>
    </div>
  );
}