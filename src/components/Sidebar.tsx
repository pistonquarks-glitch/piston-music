import React from 'react';
import { Plus, ListMusic, HardDrive, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { Playlist, Track } from '../types';

interface SidebarProps {
  playlists: Playlist[];
  selectedPlaylistId: string | null;
  activeTab: string;
  onSelectPlaylist: (id: string) => void;
  onCreatePlaylist: () => void;
  library: Track[];
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ playlists, selectedPlaylistId, activeTab, onSelectPlaylist, onCreatePlaylist, library, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Backdrop for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 md:hidden" 
          onClick={onClose} 
        />
      )}

      <aside className={cn(
        "w-64 border-r border-cyber-blue/10 p-6 flex flex-col gap-8 z-40 transition-transform duration-300",
        "fixed inset-y-0 left-0 md:relative md:translate-x-0 bg-cyber-bg/95 md:bg-black/20 backdrop-blur-xl md:backdrop-blur-none",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[10px] font-mono text-cyber-blue/50 uppercase tracking-widest">Playlists</h3>
            <div className="flex items-center gap-3">
              <button onClick={onCreatePlaylist} className="text-cyber-blue hover:text-white transition-colors">
                <Plus size={14} />
              </button>
              <button 
                onClick={onClose} 
                className="md:hidden text-cyber-blue/50 hover:text-cyber-pink transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <div className="space-y-1">
            {playlists.map(p => (
              <button 
                key={p.id}
                onClick={() => {
                  onSelectPlaylist(p.id);
                  if (onClose) onClose();
                }}
                className={cn(
                  "w-full text-left px-3 py-2 rounded text-xs transition-all flex items-center gap-2",
                  selectedPlaylistId === p.id && activeTab === 'playlist' ? "bg-cyber-blue/10 text-cyber-blue border border-cyber-blue/20" : "text-cyber-text/50 hover:text-cyber-text hover:bg-white/5"
                )}
              >
                <ListMusic size={14} />
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-[10px] font-mono text-cyber-blue/50 uppercase mb-4 tracking-widest">Storage Status</h3>
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono">
                <span>LOCAL CORE</span>
                <span>{library.filter(t => t.origin === 'Local').length} TRACKS</span>
              </div>
              <div className="h-1 bg-cyber-gray overflow-hidden">
                <div className="h-full bg-cyber-blue w-2/3 shadow-[0_0_5px_rgba(0,242,255,0.5)]" />
              </div>
            </div>
          </div>
        </section>

        <div className="mt-auto p-4 border border-cyber-blue/20 bg-cyber-blue/5 rounded-lg">
          <p className="text-[9px] font-mono leading-relaxed text-cyber-blue/80 uppercase flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-cyber-blue rounded-full animate-pulse" />
            Neural Sync: Active
          </p>
          <p className="text-[8px] font-mono text-cyber-blue/40 mt-1 uppercase">
            Pattern Learning Optimized
          </p>
        </div>
      </aside>
    </>
  );
}
