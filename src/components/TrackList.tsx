import React, { useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { Track, Playlist } from '../types';
import { HardDrive, Globe } from 'lucide-react';

interface TrackListProps {
  tracks: Track[];
  currentTrackId?: string;
  onPlay: (t: Track) => void;
  playlists?: Playlist[];
  onAddToPlaylist?: (pid: string, tid: string) => void;
  onRemove?: (tid: string) => void;
}

export function TrackList({ tracks, currentTrackId, onPlay, playlists, onAddToPlaylist, onRemove }: TrackListProps) {
  const [showMenu, setShowMenu] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-mono text-cyber-blue/50 uppercase tracking-widest border-b border-cyber-blue/10">
        <div className="col-span-1">#</div>
        <div className="col-span-7 sm:col-span-4">Title</div>
        <div className="col-span-3 hidden sm:block">Artist</div>
        <div className="col-span-2 hidden md:block">Origin</div>
        <div className="col-span-4 sm:col-span-2 text-right">Actions</div>
      </div>
      {tracks.map((track, idx) => (
        <motion.div 
          key={track.id}
          whileHover={{ x: 10, backgroundColor: 'rgba(0, 242, 255, 0.05)' }}
          className={cn(
            "grid grid-cols-12 px-4 py-3 items-center cursor-pointer border border-transparent rounded transition-all group",
            currentTrackId === track.id ? "bg-cyber-blue/10 border-cyber-blue/30" : ""
          )}
        >
          <div className="col-span-1 font-mono text-xs text-cyber-blue/50" onClick={() => onPlay(track)}>{idx + 1}</div>
          <div className="col-span-7 sm:col-span-4 flex items-center gap-3" onClick={() => onPlay(track)}>
            <img src={track.cover} alt="" className="w-8 h-8 rounded-sm object-cover border border-cyber-blue/20 flex-shrink-0" referrerPolicy="no-referrer" />
            <div className="overflow-hidden">
              <p className="text-sm font-bold leading-none truncate">{track.title}</p>
              <p className="text-[10px] text-cyber-text/50 mt-1 truncate">
                {track.album} <span className="sm:hidden text-cyber-blue/70 font-mono">• {track.artist}</span>
              </p>
            </div>
          </div>
          <div className="col-span-3 text-xs hidden sm:block truncate" onClick={() => onPlay(track)}>{track.artist}</div>
          <div className="col-span-2 flex items-center gap-2 text-[10px] font-mono hidden md:flex" onClick={() => onPlay(track)}>
            {track.origin === 'Local' ? <HardDrive size={12} className="text-cyber-blue" /> : <Globe size={12} className="text-cyber-pink" />}
            <span className={track.origin === 'Local' ? "text-cyber-blue" : "text-cyber-pink"}>{track.origin}</span>
          </div>
          <div className="col-span-4 sm:col-span-2 text-right flex justify-end gap-1 sm:gap-2 relative">
            {onAddToPlaylist && playlists && (
              <div className="relative">
                <button 
                  onClick={() => setShowMenu(showMenu === track.id ? null : track.id)}
                  className="p-2 hover:text-cyber-blue transition-colors text-cyber-text/30"
                >
                  <Plus size={16} />
                </button>
                <AnimatePresence>
                  {showMenu === track.id && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="absolute right-0 bottom-full mb-2 w-48 bg-black border border-cyber-blue/30 rounded shadow-xl z-50 p-2"
                    >
                      <p className="text-[8px] font-mono text-cyber-blue/50 uppercase mb-2 px-2">Add to Playlist</p>
                      {playlists.map(p => (
                        <button 
                          key={p.id}
                          onClick={() => { onAddToPlaylist(p.id, track.id); setShowMenu(null); }}
                          className="w-full text-left px-2 py-1 text-[10px] hover:bg-cyber-blue/10 hover:text-cyber-blue rounded transition-all"
                        >
                          {p.name}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            {onRemove && (
              <button onClick={() => onRemove(track.id)} className="p-2 hover:text-red-500 transition-colors text-cyber-text/30">
                <Trash2 size={16} />
              </button>
            )}
            <button onClick={() => onPlay(track)} className="p-2 text-cyber-blue hover:scale-125 transition-all">
              <Play size={20} fill="currentColor" />
            </button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
