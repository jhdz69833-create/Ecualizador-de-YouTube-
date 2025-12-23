
import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ analyser, isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !analyser) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set high FFT size for better resolution
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.85; // Smoother transitions
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const handleResize = () => {
      if (!containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);
    handleResize();

    const draw = () => {
      if (!isActive) {
        // Clear and draw a subtle base line when inactive
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      requestRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      const width = canvas.width / (window.devicePixelRatio || 1);
      const height = canvas.height / (window.devicePixelRatio || 1);

      ctx.clearRect(0, 0, width, height);

      const barWidth = (width / bufferLength) * 2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * height;

        // Gradient based on height
        const gradient = ctx.createLinearGradient(0, height - barHeight, 0, height);
        gradient.addColorStop(0, '#ef4444'); // Red-500
        gradient.addColorStop(1, '#7f1d1d'); // Red-900

        ctx.fillStyle = gradient;
        
        // Draw rounded bars
        const radius = Math.min(barWidth / 2, 4);
        const barX = x;
        const barY = height - barHeight;
        const barH = barHeight;
        const barW = barWidth - 1; // 1px gap

        if (barH > 1) {
          ctx.beginPath();
          ctx.roundRect(barX, barY, barW, barH, [radius, radius, 0, 0]);
          ctx.fill();
        }

        x += barWidth;
      }
    };

    draw();

    return () => {
      resizeObserver.disconnect();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [analyser, isActive]);

  return (
    <div ref={containerRef} className="w-full h-32 bg-zinc-900/50 rounded-xl overflow-hidden relative border border-zinc-800">
      <canvas ref={canvasRef} className="block" />
      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center text-zinc-600 text-sm font-medium tracking-wide">
          <div className="flex items-center gap-2">
            <div className="flex gap-0.5 h-3 items-end">
               <div className="w-1 h-full bg-zinc-800 animate-[pulse_1.5s_infinite]"></div>
               <div className="w-1 h-1/2 bg-zinc-800 animate-[pulse_1.5s_infinite_0.2s]"></div>
               <div className="w-1 h-3/4 bg-zinc-800 animate-[pulse_1.5s_infinite_0.4s]"></div>
            </div>
            ESPERANDO SEÑAL DE AUDIO...
          </div>
        </div>
      )}
    </div>
  );
};

export default Visualizer;
