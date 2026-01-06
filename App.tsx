
import React, { useState, useEffect, useRef } from 'react';
import { RetroWindow } from './components/RetroWindow';
import { VisualizerCanvas } from './components/VisualizerCanvas';
import { FileInput } from './components/FileInput';
import { PlayerState, VisualizerMode, VisualizerDimension, SongMetadata } from './types';

const App: React.FC = () => {
  const [playerState, setPlayerState] = useState<PlayerState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.7,
    mode: 'file',
    sourceUrl: null,
    file: null,
  });

  const [metadata, setMetadata] = useState<SongMetadata>({
    title: 'No track loaded',
    artist: 'Unknown Artist'
  });

  const [vizMode, setVizMode] = useState<VisualizerMode>('bars');
  const [dimension, setDimension] = useState<VisualizerDimension>('2D');
  const [isStyleMenuOpen, setIsStyleMenuOpen] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const initAudio = () => {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
    }
    
    if (audioRef.current && !sourceRef.current && audioContextRef.current && analyserRef.current) {
      try {
        sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
      } catch (err) {
        console.warn("Audio connection already established:", err);
      }
    }

    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  useEffect(() => {
    if (playerState.sourceUrl && audioRef.current) {
      initAudio();
    }
  }, [playerState.sourceUrl]);

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsStyleMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleFileUpload = (file: File) => {
    if (playerState.sourceUrl) {
      URL.revokeObjectURL(playerState.sourceUrl);
    }

    const url = URL.createObjectURL(file);
    setPlayerState(prev => ({
      ...prev,
      file,
      sourceUrl: url,
      isPlaying: false,
      currentTime: 0,
      duration: 0
    }));
    setMetadata({
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: 'Local Audio File'
    });
    sourceRef.current = null;
  };

  const togglePlay = () => {
    if (!playerState.sourceUrl) return; // Prevent play if no file loaded

    if (audioRef.current) {
      if (playerState.isPlaying) {
        audioRef.current.pause();
      } else {
        initAudio();
        audioRef.current.play().catch(e => console.error("Playback failed:", e));
      }
    }
    setPlayerState(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const styles2D: VisualizerMode[] = ['bars', 'oscilloscope', 'fire', 'dots', 'matrix', 'rainbow', 'spectrograph', 'circles'];
  const styles3D: VisualizerMode[] = ['3d-city', '3d-tunnel', '3d-nebula', '3d-vortex', '3d-terrain', '3d-grid', '3d-cubes', '3d-dna'];
  const currentStyles = dimension === '2D' ? styles2D : styles3D;

  // Sync mode when dimension changes
  useEffect(() => {
    if (dimension === '2D' && !styles2D.includes(vizMode)) setVizMode('bars');
    if (dimension === '3D' && !styles3D.includes(vizMode)) setVizMode('3d-city');
  }, [dimension]);

  return (
    <div 
      className="h-screen w-screen overflow-hidden flex items-center justify-center bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url('https://upload.wikimedia.org/wikipedia/en/2/27/Bliss_%28Windows_XP%29.png')` }}
    >
      <div className="p-4 max-h-screen overflow-visible flex items-center justify-center w-full">
        <RetroWindow
          title="Win98 Multi-Dimension Visualizer"
          className="w-full max-w-xl shadow-2xl shrink-0"
        >
          <div className="flex flex-col gap-2">
            {/* Visualizer area */}
            <div className="bg-black p-1 border-2 border-indigo-900 shadow-[inset_2px_2px_#000] rounded-sm overflow-hidden h-[240px] md:h-[320px] flex flex-col relative">
              <VisualizerCanvas 
                analyser={analyserRef.current} 
                mode={vizMode} 
                dimension={dimension}
                isPlaying={playerState.isPlaying}
              />
            </div>

            {/* Info Bar */}
            <div className="bg-[#EBEBFF] border border-white shadow-sm p-1.5 flex items-center justify-between font-mono text-[9px] uppercase">
              <div className="flex flex-col max-w-[65%]">
                <span className="font-bold text-indigo-900 truncate leading-tight">{metadata.title}</span>
                <span className="text-indigo-400 truncate leading-tight">{metadata.artist}</span>
              </div>
              <div className="text-right leading-tight">
                <div className="text-indigo-600 font-bold">{dimension} / {vizMode.replace('3d-', '').replace('-', ' ').toUpperCase()}</div>
                <div className="text-indigo-800">{formatTime(playerState.currentTime)} - {formatTime(playerTime(playerState.duration))}</div>
              </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#D1D1F0] border-t border-indigo-400 relative">
               <WinButton 
                 onClick={togglePlay} 
                 disabled={!playerState.sourceUrl}
                 className="px-5 py-1.5 text-base hover:bg-white active:bg-[#B8B8FF]"
               >
                 {playerState.isPlaying ? '❚❚' : '▶'}
               </WinButton>
               
               <div className="h-6 w-[1px] bg-indigo-400 mx-0.5"></div>

               {/* STYLE Dropdown Trigger */}
               <div className="relative" ref={dropdownRef}>
                 <WinButton 
                   onClick={() => setIsStyleMenuOpen(!isStyleMenuOpen)} 
                   className={`h-full px-3 py-1.5 flex items-center gap-2 ${isStyleMenuOpen ? 'bg-white' : ''}`}
                 >
                   STYLE <span className="text-[8px] transform transition-transform" style={{ transform: isStyleMenuOpen ? 'rotate(180deg)' : 'none' }}>▼</span>
                 </WinButton>
                 
                 {isStyleMenuOpen && (
                   <div className="absolute bottom-full left-0 mb-1 z-50 bg-[#E6E6FA] border-2 border-t-white border-l-white border-b-indigo-900 border-r-indigo-900 shadow-xl min-w-[140px] py-1">
                     <div className="text-[8px] px-3 py-1 text-indigo-400 border-b border-indigo-200 mb-1 uppercase font-bold">Select {dimension} Style</div>
                     {currentStyles.map(s => (
                       <button
                         key={s}
                         onClick={() => {
                           setVizMode(s);
                           setIsStyleMenuOpen(false);
                         }}
                         className={`w-full text-left px-4 py-1.5 text-[10px] uppercase font-bold text-indigo-900 hover:bg-indigo-700 hover:text-white flex items-center justify-between ${vizMode === s ? 'bg-indigo-100' : ''}`}
                       >
                         {s.replace('3d-', '').replace('-', ' ')}
                         {vizMode === s && <span className="text-indigo-600">✓</span>}
                       </button>
                     ))}
                   </div>
                 )}
               </div>

               <WinButton 
                 onClick={() => {
                   setDimension(prev => prev === '2D' ? '3D' : '2D');
                   setIsStyleMenuOpen(false);
                 }} 
                 className={`h-full px-3 py-1.5 ${dimension === '3D' ? 'bg-white text-indigo-900 italic' : ''}`}
               >
                 DIM: {dimension}
               </WinButton>

               <div className="flex-grow flex items-center gap-2 px-3 py-1.5 bg-[#EBEBFF] border border-indigo-200 rounded-sm shadow-inner">
                 <span className="text-[9px] font-bold text-indigo-400">VOL</span>
                 <input 
                  type="range" 
                  className="w-full h-1 bg-indigo-100 rounded-lg appearance-none cursor-pointer accent-indigo-400"
                  min="0" 
                  max="1" 
                  step="0.05" 
                  value={playerState.volume}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setPlayerState(prev => ({ ...prev, volume: val }));
                    if (audioRef.current) audioRef.current.volume = val;
                  }}
                 />
               </div>
            </div>
            
            {/* Input Area */}
            <div className="pt-2 border-t border-white shadow-[0_-1px_0_#B0B0D0]">
              <FileInput onFileSelected={handleFileUpload} />
            </div>
          </div>

          {playerState.sourceUrl && (
            <audio 
              ref={audioRef}
              src={playerState.sourceUrl}
              onEnded={() => setPlayerState(prev => ({ ...prev, isPlaying: false }))}
              onTimeUpdate={(e) => {
                const currentTime = e.currentTarget.currentTime;
                setPlayerState(prev => ({ ...prev, currentTime }));
              }}
              onDurationChange={(e) => {
                const duration = e.currentTarget.duration;
                setPlayerState(prev => ({ ...prev, duration }));
              }}
            />
          )}
        </RetroWindow>
      </div>

      <div className="fixed bottom-2 right-2 text-indigo-900/30 text-[9px] uppercase tracking-widest font-sans font-bold bg-white/5 px-2 py-0.5 rounded pointer-events-none">
        Lavender Edition &bull; Visual Dynamics
      </div>
    </div>
  );
};

function playerTime(d: number) {
    return isNaN(d) ? 0 : d;
}

export const WinButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({ children, className, ...props }) => (
  <button 
    {...props}
    className={`bg-[#EBEBFF] border-2 border-t-white border-l-white border-b-indigo-900 border-r-indigo-900 active:border-b-white active:border-r-white active:border-t-indigo-900 active:border-l-indigo-900 text-[10px] font-bold text-indigo-900 focus:outline-dotted outline-1 outline-offset-[-4px] transition-all disabled:opacity-50 ${className}`}
  >
    {children}
  </button>
);

export default App;
