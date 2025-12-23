
import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Music, Settings, Sliders, Wand2, Search, Volume2, ListMusic, Save, Trash2, X, Plus } from 'lucide-react';
import { FREQUENCIES, Track, Preset } from './types';
import { EQ_PRESETS, DEMO_TRACKS } from './constants';
import { geminiService } from './services/geminiService';
import EqualizerBand from './components/EqualizerBand';
import Visualizer from './components/Visualizer';

const App: React.FC = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gains, setGains] = useState<number[]>(EQ_PRESETS[0].bands);
  const [volume, setVolume] = useState(0.7);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  // Custom Presets State
  const [customPresets, setCustomPresets] = useState<Preset[]>(() => {
    const saved = localStorage.getItem('yt_music_custom_eq');
    return saved ? JSON.parse(saved) : [];
  });
  const [isSaving, setIsSaving] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  // Audio Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const currentTrack = DEMO_TRACKS[currentTrackIndex];

  // Persist custom presets
  useEffect(() => {
    localStorage.setItem('yt_music_custom_eq', JSON.stringify(customPresets));
  }, [customPresets]);

  // Initialize Audio Context & Filters
  useEffect(() => {
    if (!audioRef.current) return;

    const setupAudio = () => {
      if (!audioContextRef.current) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        audioContextRef.current = ctx;

        const source = ctx.createMediaElementSource(audioRef.current!);
        sourceNodeRef.current = source;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        analyserRef.current = analyser;

        let lastFilter: AudioNode = source;
        const newFilters = FREQUENCIES.map((freq) => {
          const filter = ctx.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = freq;
          filter.Q.value = 1.4;
          filter.gain.value = 0;
          
          lastFilter.connect(filter);
          lastFilter = filter;
          return filter;
        });

        lastFilter.connect(analyser);
        analyser.connect(ctx.destination);
        filtersRef.current = newFilters;
      }
    };

    // User interaction required to start audio context
    const handleFirstInteraction = () => {
      setupAudio();
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };

    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('keydown', handleFirstInteraction);

    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, []);

  // Sync gains with filters
  useEffect(() => {
    filtersRef.current.forEach((filter, i) => {
      if (filter && audioContextRef.current) {
        filter.gain.setTargetAtTime(gains[i], audioContextRef.current.currentTime, 0.01);
      }
    });
  }, [gains]);

  const handlePlayPause = () => {
    if (!audioContextRef.current) return;

    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    
    if (isPlaying) {
      audioRef.current?.pause();
    } else {
      audioRef.current?.play().catch(e => console.error("Playback failed", e));
    }
    setIsPlaying(!isPlaying);
  };

  const handleTrackChange = (direction: 'next' | 'prev') => {
    let nextIndex = direction === 'next' ? currentTrackIndex + 1 : currentTrackIndex - 1;
    if (nextIndex >= DEMO_TRACKS.length) nextIndex = 0;
    if (nextIndex < 0) nextIndex = DEMO_TRACKS.length - 1;
    
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(false);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(console.error);
      }
    }, 100);
  };

  const updateBandGain = (index: number, value: number) => {
    const newGains = [...gains];
    newGains[index] = value;
    setGains(newGains);
  };

  const applyPreset = (preset: Preset) => {
    setGains(preset.bands);
  };

  const saveCurrentAsPreset = () => {
    if (!newPresetName.trim()) return;
    const newPreset: Preset = {
      id: Date.now().toString(),
      name: newPresetName.trim(),
      bands: [...gains],
      isCustom: true
    };
    setCustomPresets([...customPresets, newPreset]);
    setNewPresetName('');
    setIsSaving(false);
  };

  const deletePreset = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomPresets(customPresets.filter(p => p.id !== id));
  };

  const handleAiSuggest = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    const suggestedGains = await geminiService.suggestEQ(aiPrompt);
    if (suggestedGains) {
      setGains(suggestedGains);
      setAiPrompt('');
    }
    setIsAiLoading(false);
  };

  return (
    <div className="flex h-screen bg-[#09090b] text-white selection:bg-red-500 selection:text-white">
      {/* Sidebar */}
      <div className="w-64 bg-zinc-950 border-r border-zinc-900 flex flex-col p-4 space-y-8 overflow-y-auto">
        <div className="flex items-center gap-2 px-2">
          <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
            <Music size={18} className="text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">YT Music <span className="text-zinc-500 font-light">Pro</span></h1>
        </div>

        <nav className="space-y-1">
          <SidebarItem icon={<Search size={20} />} label="Search" />
          <SidebarItem icon={<Sliders size={20} />} label="Equalizer" active />
          <SidebarItem icon={<ListMusic size={20} />} label="Library" />
        </nav>

        <div>
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest px-4 mb-4 flex justify-between items-center">
            Mis Ajustes
            <Plus 
              size={14} 
              className="cursor-pointer hover:text-white transition-colors" 
              onClick={() => setIsSaving(true)} 
            />
          </p>
          <div className="space-y-1 pr-2">
            {customPresets.length === 0 && (
              <p className="px-4 text-[11px] text-zinc-700 italic">No hay ajustes guardados</p>
            )}
            {customPresets.map(preset => (
              <div
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className="group w-full flex items-center justify-between px-4 py-2 text-sm rounded-lg hover:bg-zinc-900 transition-colors text-zinc-400 hover:text-white cursor-pointer"
              >
                <span className="truncate">{preset.name}</span>
                <Trash2 
                  size={14} 
                  className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-500 transition-all" 
                  onClick={(e) => deletePreset(preset.id, e)}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest px-4 mb-4">Predeterminados</p>
          <div className="space-y-1 pr-2">
            {EQ_PRESETS.map(preset => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className="w-full text-left px-4 py-2 text-sm rounded-lg hover:bg-zinc-900 transition-colors text-zinc-400 hover:text-white"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="h-16 border-b border-zinc-900 flex items-center justify-between px-8 bg-zinc-950/50 backdrop-blur-md">
          <div className="flex items-center gap-4">
             <h2 className="text-sm font-medium text-zinc-400 uppercase tracking-tighter">Fidelidad de Audio: 24-bit PCM</h2>
          </div>
          <div className="flex items-center gap-4">
            <button className="p-2 text-zinc-500 hover:text-white transition-colors">
              <Settings size={20} />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 pb-32">
          {/* AI Helper Card */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
               <Wand2 size={80} />
            </div>
            <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
              <div className="w-12 h-12 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20">
                <Wand2 size={24} className="text-red-500" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-lg font-semibold mb-1">Optimizador Gemini AI</h3>
                <p className="text-zinc-500 text-sm">"Más brillo", "Bajos profundos", "Como un club nocturno". Tú pides, la IA ajusta.</p>
              </div>
              <div className="flex w-full md:w-96 gap-2">
                <input
                  type="text"
                  placeholder="Describe el sonido que buscas..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAiSuggest()}
                  className="bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2 text-sm w-full focus:ring-2 ring-red-500/50 outline-none transition-all placeholder:text-zinc-600"
                />
                <button
                  onClick={handleAiSuggest}
                  disabled={isAiLoading || !aiPrompt.trim()}
                  className="bg-white text-black px-6 py-2 rounded-xl text-sm font-bold hover:bg-zinc-200 transition-all disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
                >
                  {isAiLoading ? 'Sintonizando...' : 'Aplicar'}
                </button>
              </div>
            </div>
          </div>

          {/* Equalizer Grid & Save UI */}
          <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-3xl p-8 backdrop-blur-sm relative">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-2">
                <Sliders size={18} className="text-red-500" />
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Controles de Banda</h3>
              </div>
              
              {!isSaving ? (
                <button 
                  onClick={() => setIsSaving(true)}
                  className="flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-white transition-colors bg-zinc-800/50 px-3 py-1.5 rounded-full border border-zinc-700"
                >
                  <Save size={14} />
                  GUARDAR AJUSTE
                </button>
              ) : (
                <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 duration-300">
                  <input
                    autoFocus
                    type="text"
                    placeholder="Nombre del ajuste..."
                    value={newPresetName}
                    onChange={(e) => setNewPresetName(e.target.value)}
                    className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1 text-xs outline-none focus:ring-1 ring-red-500"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveCurrentAsPreset();
                      if (e.key === 'Escape') setIsSaving(false);
                    }}
                  />
                  <button 
                    onClick={saveCurrentAsPreset}
                    className="p-1 text-green-500 hover:bg-green-500/10 rounded"
                    title="Confirmar"
                  >
                    <Plus size={18} />
                  </button>
                  <button 
                    onClick={() => setIsSaving(false)}
                    className="p-1 text-zinc-500 hover:bg-zinc-500/10 rounded"
                    title="Cancelar"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-end justify-between gap-2 md:gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {FREQUENCIES.map((freq, i) => (
                <EqualizerBand
                  key={freq}
                  frequency={freq}
                  gain={gains[i]}
                  onChange={(val) => updateBandGain(i, val)}
                />
              ))}
            </div>
          </div>

          {/* Visualizer and Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="md:col-span-2">
                <Visualizer analyser={analyserRef.current} isActive={isPlaying} />
             </div>
             <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-center gap-2">
                <div className="text-xs text-zinc-500 uppercase tracking-widest font-bold border-b border-zinc-800 pb-2 mb-2">Motor de Audio</div>
                <div className="flex items-center justify-between">
                   <span className="text-sm text-zinc-400">Estado</span>
                   <span className="flex items-center gap-1.5 text-sm font-mono text-green-500">
                     <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                     ACTIVO
                   </span>
                </div>
                <div className="flex items-center justify-between">
                   <span className="text-sm text-zinc-400">Latencia</span>
                   <span className="text-sm font-mono text-zinc-200">2.4 ms</span>
                </div>
                <div className="flex items-center justify-between">
                   <span className="text-sm text-zinc-400">Render</span>
                   <span className="text-sm font-mono text-zinc-200">Canvas 2D</span>
                </div>
             </div>
          </div>
        </div>
      </main>

      {/* Player Bar */}
      <footer className="fixed bottom-0 left-0 right-0 h-24 bg-zinc-950 border-t border-zinc-900 px-8 flex items-center justify-between z-50">
        <div className="flex items-center gap-4 w-1/3">
          <img
            src={currentTrack.cover}
            alt="Album art"
            className="w-14 h-14 rounded-md object-cover shadow-lg border border-zinc-800"
          />
          <div className="overflow-hidden">
            <h4 className="font-bold text-sm leading-tight hover:underline cursor-pointer truncate">{currentTrack.title}</h4>
            <p className="text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer truncate">{currentTrack.artist}</p>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2 w-1/3">
          <div className="flex items-center gap-6">
            <button
              onClick={() => handleTrackChange('prev')}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <SkipBack size={24} />
            </button>
            <button
              onClick={handlePlayPause}
              className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-xl"
            >
              {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
            </button>
            <button
              onClick={() => handleTrackChange('next')}
              className="text-zinc-400 hover:text-white transition-colors"
            >
              <SkipForward size={24} />
            </button>
          </div>
          <div className="w-full max-w-md h-1 bg-zinc-800 rounded-full relative group cursor-pointer overflow-hidden">
             <div className={`h-full bg-red-600 transition-all ${isPlaying ? 'duration-1000' : ''}`} style={{ width: isPlaying ? '100%' : '0%' }}></div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 w-1/3">
          <Volume2 size={20} className="text-zinc-400" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setVolume(val);
              if (audioRef.current) audioRef.current.volume = val;
            }}
            className="w-24 h-1 bg-zinc-800 rounded-full appearance-none cursor-pointer"
          />
        </div>
      </footer>

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        src={currentTrack.url}
        crossOrigin="anonymous"
        onEnded={() => handleTrackChange('next')}
      />
    </div>
  );
};

const SidebarItem: React.FC<{ icon: React.ReactNode; label: string; active?: boolean }> = ({ icon, label, active }) => (
  <button
    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-zinc-900 text-white shadow-lg' : 'text-zinc-500 hover:text-white hover:bg-zinc-900/50'
    }`}
  >
    {icon}
    <span className="text-sm font-semibold">{label}</span>
  </button>
);

export default App;
