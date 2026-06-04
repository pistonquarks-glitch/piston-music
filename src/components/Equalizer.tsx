import React from 'react';
import { RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { EqualizerSettings } from '../types';

interface EqualizerProps {
  settings: EqualizerSettings;
  onUpdateBand: (index: number, gain: number) => void;
  onApplyPreset: (name: string) => void;
  onClose: () => void;
}

export const PRESETS: Record<string, number[]> = {
  'Flat': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Rock': [4, 3, 2, 1, 0, -1, 1, 2, 3, 4],
  'Jazz': [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
  'Pop': [-1, 0, 1, 2, 3, 3, 2, 1, 0, -1],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
};

export function Equalizer({ settings, onUpdateBand, onApplyPreset, onClose }: EqualizerProps) {
  return (
    <motion.div 
      initial={{ x: 400 }}
      animate={{ x: 0 }}
      exit={{ x: 400 }}
      className="w-80 border-l border-cyber-blue/30 bg-black/90 backdrop-blur-xl p-6 z-40 flex flex-col gap-8"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-black italic tracking-tighter uppercase cyber-glow-text">Equalizer</h3>
        <button onClick={onClose} className="text-cyber-blue/50 hover:text-cyber-blue"><RotateCcw size={16} /></button>
      </div>

      <div className="space-y-4">
        <h4 className="text-[10px] font-mono text-cyber-blue/50 uppercase tracking-widest">Presets</h4>
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(PRESETS).map(name => (
            <button 
              key={name}
              onClick={() => onApplyPreset(name)}
              className={cn(
                "px-3 py-2 rounded text-[10px] font-mono uppercase transition-all border",
                settings.preset === name ? "bg-cyber-blue text-black border-cyber-blue" : "bg-white/5 text-cyber-text/50 border-white/10 hover:border-cyber-blue/50"
              )}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex justify-between items-end gap-1 px-2">
        {settings.bands.map((band, i) => (
          <div key={band.frequency} className="flex flex-col items-center gap-2 h-full">
            <div className="flex-1 w-6 bg-cyber-gray/30 rounded-full relative overflow-hidden group">
              <input 
                type="range"
                min="-12"
                max="12"
                step="0.1"
                value={band.gain}
                onChange={(e) => onUpdateBand(i, parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                style={{ transform: 'rotate(-90deg)', width: '150px', left: '-62px', top: '65px' }}
              />
              <div 
                className="absolute bottom-0 left-0 w-full bg-cyber-blue/40 transition-all"
                style={{ height: `${((band.gain + 12) / 24) * 100}%` }}
              />
              <div 
                className="absolute left-0 w-full h-1 bg-cyber-blue shadow-[0_0_10px_rgba(0,242,255,0.8)] z-20"
                style={{ bottom: `${((band.gain + 12) / 24) * 100}%` }}
              />
            </div>
            <span className="text-[8px] font-mono text-cyber-blue/50 rotate-90 mt-4 origin-left">
              {band.frequency >= 1000 ? `${band.frequency/1000}k` : band.frequency}
            </span>
          </div>
        ))}
      </div>

      <div className="p-4 bg-cyber-blue/5 border border-cyber-blue/20 rounded text-[10px] font-mono text-cyber-blue/70">
        REAL-TIME FREQUENCY MODULATION ACTIVE
      </div>
    </motion.div>
  );
}
