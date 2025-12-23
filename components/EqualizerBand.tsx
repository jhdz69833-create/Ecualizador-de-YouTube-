
import React, { useEffect, useState } from 'react';

interface EqualizerBandProps {
  frequency: number;
  gain: number;
  onChange: (value: number) => void;
}

const EqualizerBand: React.FC<EqualizerBandProps> = ({ frequency, gain, onChange }) => {
  const [isChanging, setIsChanging] = useState(false);

  // Trigger a brief "active" state when gain changes significantly
  useEffect(() => {
    setIsChanging(true);
    const timer = setTimeout(() => setIsChanging(false), 600);
    return () => clearTimeout(timer);
  }, [gain]);

  const formatFreq = (f: number) => {
    if (f >= 1000) return `${f / 1000}k`;
    return f.toString();
  };

  // Calculate percentage for visual positioning (-12dB to +12dB)
  // 0% is -12dB, 50% is 0dB, 100% is +12dB
  const percentage = ((gain + 12) / 24) * 100;

  return (
    <div className="flex flex-col items-center gap-4 group w-full max-w-[40px]">
      <div className="h-48 flex items-center justify-center relative w-full">
        {/* Visual Track */}
        <div className="absolute w-1 h-40 bg-zinc-800/50 rounded-full overflow-hidden">
          {/* Active track part (from middle 0dB) */}
          <div 
            className="absolute left-0 right-0 bg-red-500/30 transition-all duration-500 ease-out"
            style={{ 
              bottom: gain >= 0 ? '50%' : `${percentage}%`,
              top: gain >= 0 ? `${100 - percentage}%` : '50%'
            }}
          />
        </div>

        {/* Visual Thumb */}
        <div 
          className={`absolute w-4 h-4 rounded-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)] transition-all duration-500 ease-out z-10 pointer-events-none ${isChanging ? 'scale-125' : 'scale-100'}`}
          style={{ bottom: `calc(${percentage}% - 8px)` }}
        >
          <div className="absolute inset-0 rounded-full border border-white/20"></div>
        </div>

        {/* Hidden Interactive Input */}
        <input
          type="range"
          min="-12"
          max="12"
          step="0.5"
          value={gain}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="vertical-slider absolute inset-0 opacity-0 cursor-pointer z-20 h-48"
          style={{ WebkitAppearance: 'slider-vertical' }}
        />
      </div>

      <div className="text-center relative">
        <span className={`text-[10px] font-bold transition-all duration-300 uppercase tracking-tighter ${isChanging ? 'text-white' : 'text-zinc-500'} group-hover:text-red-400`}>
          {formatFreq(frequency)}
        </span>
        <div className={`text-[9px] font-mono mt-0.5 transition-all duration-300 ${isChanging ? 'text-red-500 scale-110' : 'text-zinc-600'}`}>
          {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
        </div>
        
        {/* Glow indicator */}
        <div className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-[1px] bg-red-500 transition-all duration-500 ${isChanging ? 'opacity-100 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'opacity-0'}`} />
      </div>
    </div>
  );
};

export default EqualizerBand;
