import React from 'react';
import { Shuffle, SkipBack, Pause, Play, SkipForward, Repeat1, Repeat, ListMusic, Volume2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { PlayerState } from '../types';

interface PlayerBarProps {
  player: PlayerState;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onSeek: (progress: number) => void;
  onVolumeChange: (volume: number) => void;
}

export function PlayerBar({ 
  player, onTogglePlay, onNext, onPrev, onToggleShuffle, onToggleRepeat, onSeek, onVolumeChange 
}: PlayerBarProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentSeconds = player.currentTrack ? (player.progress / 100) * player.currentTrack.duration : 0;

  return (
    <footer className="h-auto md:h-24 border-t border-cyber-blue/30 bg-black/80 backdrop-blur-xl flex flex-col md:flex-row items-center px-4 md:px-8 py-4 md:py-0 gap-4 md:gap-8 z-50">
      {/* Track Info */}
      <div className="w-full md:w-72 flex items-center justify-between md:justify-start gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 md:w-14 md:h-14 bg-cyber-gray border border-cyber-blue/30 rounded overflow-hidden flex-shrink-0">
            {player.currentTrack && (
              <img src={player.currentTrack.cover} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            )}
          </div>
          <div className="overflow-hidden">
            <h4 className="font-bold text-xs md:text-sm truncate">{player.currentTrack?.title || "No Track Selected"}</h4>
            <p className="text-[9px] md:text-[10px] text-cyber-blue font-mono truncate">{player.currentTrack?.artist || "---"}</p>
          </div>
        </div>
        {/* Simple play toggle for mobile when list is stacked */}
        <button 
          onClick={onTogglePlay}
          className="md:hidden p-2 text-cyber-blue hover:text-white"
        >
          {player.isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
      </div>

      {/* Controls */}
      <div className="flex-1 w-full flex flex-col items-center gap-2">
        <div className="flex items-center gap-4 md:gap-6">
          <button 
            onClick={onToggleShuffle}
            className={cn("transition-colors", player.shuffle ? "text-cyber-blue" : "text-cyber-text/30 hover:text-cyber-text")}
            title="Modo Oratorio (Shuffle)"
          >
            <Shuffle size={16} md:size={18} />
          </button>
          <button onClick={onPrev} className="text-cyber-text/70 hover:text-cyber-blue transition-colors">
            <SkipBack size={20} md:size={24} fill="currentColor" />
          </button>
          <button 
            onClick={onTogglePlay}
            className="w-10 h-10 md:w-14 md:h-14 bg-cyber-blue rounded-full flex items-center justify-center text-black hover:scale-110 transition-transform shadow-[0_0_30px_rgba(0,242,255,0.6)] border-2 border-white/20"
          >
            {player.isPlaying ? <Pause size={20} md:size={28} fill="black" /> : <Play size={20} md:size={28} fill="black" className="ml-0.5 md:ml-1" />}
          </button>
          <button onClick={onNext} className="text-cyber-text/70 hover:text-cyber-blue transition-colors">
            <SkipForward size={20} md:size={24} fill="currentColor" />
          </button>
          <button 
            onClick={onToggleRepeat}
            className={cn("transition-colors", player.repeat !== 'none' ? "text-cyber-blue" : "text-cyber-text/30 hover:text-cyber-text")}
          >
            {player.repeat === 'one' ? <Repeat1 size={16} md:size={18} /> : <Repeat size={16} md:size={18} />}
          </button>
        </div>

        <div className="w-full max-w-xl flex items-center gap-3">
          <span className="text-[9px] md:text-[10px] font-mono text-cyber-blue/50">{formatTime(currentSeconds)}</span>
          <div 
            className="flex-1 h-1 bg-cyber-gray rounded-full overflow-hidden cursor-pointer group relative"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const percent = (x / rect.width) * 100;
              onSeek(percent);
            }}
          >
            <div 
              className="h-full bg-cyber-blue shadow-[0_0_10px_rgba(0,242,255,0.5)] transition-all" 
              style={{ width: `${player.progress}%` }}
            />
          </div>
          <span className="text-[9px] md:text-[10px] font-mono text-cyber-blue/50">
            {player.currentTrack ? formatTime(player.currentTrack.duration) : "0:00"}
          </span>
        </div>
      </div>

      {/* Volume & Extra - Hidden on Mobile */}
      <div className="w-72 hidden md:flex items-center justify-end gap-4">
        <ListMusic size={18} className="text-cyber-text/50 hover:text-cyber-blue cursor-pointer" />
        <div className="flex items-center gap-2 w-32">
          <Volume2 size={18} className="text-cyber-blue" />
          <div 
            className="flex-1 h-1 bg-cyber-gray rounded-full overflow-hidden cursor-pointer relative"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const vol = Math.max(0, Math.min(1, x / rect.width));
              onVolumeChange(vol);
            }}
          >
            <div className="h-full bg-cyber-blue" style={{ width: `${player.volume * 100}%` }} />
          </div>
        </div>
      </div>
    </footer>
  );
}
