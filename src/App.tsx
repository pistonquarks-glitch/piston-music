import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Search, Settings, Activity, Zap, Sliders, X, Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Track, PlayerState, Playlist } from './types';
import { TrackList } from './components/TrackList';
import { Equalizer, PRESETS } from './components/Equalizer';
import { Browser } from './components/Browser';
import { Sidebar } from './components/Sidebar';
import { PlayerBar } from './components/PlayerBar';

const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];

export default function App() {
  const [library, setLibrary] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [filteredLibrary, setFilteredLibrary] = useState<Track[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [browserUrl, setBrowserUrl] = useState('https://www.youtube.com/watch?v=iArXv64tCJA&list=RDiArXv64tCJA&start_radio=1');
  const [currentBrowserUrl, setCurrentBrowserUrl] = useState('https://www.youtube.com/watch?v=iArXv64tCJA&list=RDiArXv64tCJA&start_radio=1');
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState<'library' | 'browser' | 'playlist'>('library');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mediaDetected, setMediaDetected] = useState<{ title: string; artist: string } | null>(null);
  const [language, setLanguage] = useState<'EN' | 'ES'>('ES');
  const [downloadQuality, setDownloadQuality] = useState<'320' | '256' | '192' | '128'>('320');
  const [serverUrl, setServerUrl] = useState(() => {
    return localStorage.getItem('piston_server_url') || '';
  });
  const [isAutonomous, setIsAutonomous] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const t = {
    EN: {
      library: "Library",
      browser: "Browser",
      dashboard: "Universal Dashboard",
      search: "SEARCH ARTIST, ALBUM, ORIGIN...",
      systemStable: "SYSTEM STABLE",
      refresh: "REFRESH_SCAN",
      syncPath: "SYNC_PATH",
      extractionError: "EXTRACTION_ERROR: The neural link could not be processed.",
      openTab: "Open in New Tab",
      download: "Download",
      upload: "Upload",
      quality: "Quality",
      startExtraction: "START EXTRACTION",
      extracting: "EXTRACTING...",
      signalIntercepted: "Signal Intercepted",
      targetPath: "Target Path",
      selectFolder: "SELECT_FOLDER"
    },
    ES: {
      library: "Librería",
      browser: "Navegador",
      dashboard: "Panel Universal",
      search: "BUSCAR ARTISTA, ÁLBUM, ORIGEN...",
      systemStable: "SISTEMA ESTABLE",
      refresh: "ACTUALIZAR_ESCANEO",
      syncPath: "RUTA_SINCRONIZACIÓN",
      extractionError: "ERROR_EXTRACCIÓN: El enlace neural no pudo ser procesado.",
      openTab: "Abrir en Pestaña Nueva",
      download: "Descargar",
      upload: "Subir",
      quality: "Calidad",
      startExtraction: "INICIAR EXTRACCIÓN",
      extracting: "EXTRAYENDO...",
      signalIntercepted: "Señal Interceptada",
      targetPath: "Ruta de Destino",
      selectFolder: "SELECCIONAR_CARPETA"
    }
  }[language];
  
  const [downloadPath, setDownloadPath] = useState('C:\\Users\\USER\\Downloads\\MUSIC');
  const [saveToDatabase, setSaveToDatabase] = useState(true);
  const [player, setPlayer] = useState<PlayerState>({
    isPlaying: false,
    currentTrack: null,
    volume: 0.7,
    progress: 0,
    shuffle: false,
    repeat: 'none',
    equalizer: {
      preset: 'Flat',
      bands: EQ_BANDS.map(f => ({ frequency: f, gain: 0 }))
    }
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  const getApiUrl = (endpoint: string) => {
    if (serverUrl) {
      const cleanServer = serverUrl.endsWith('/') ? serverUrl.slice(0, -1) : serverUrl;
      const cleanEndpoint = endpoint.startsWith('/') ? endpoint : '/' + endpoint;
      return `${cleanServer}${cleanEndpoint}`;
    }
    return endpoint;
  };

  useEffect(() => {
    const init = async () => {
      await fetchConfig();
      await fetchLibrary();
      await fetchPlaylists();
    };
    init();
  }, [serverUrl]);

  const fetchConfig = async () => {
    try {
      const res = await fetch(getApiUrl('/api/config'));
      if (!res.ok) throw new Error("API configuration unreachable");
      const data = await res.json();
      setDownloadPath(data.downloadPath);
      if (data.saveToDatabase !== undefined) setSaveToDatabase(data.saveToDatabase);
      setIsAutonomous(false);
    } catch (err) {
      console.warn("Failed to fetch config, running in autonomous mode", err);
      setIsAutonomous(true);
      setDownloadPath("Mobile Local Storage");
    }
  };

  const handleConfigUpdate = async (newPath: string, newSave?: boolean) => {
    if (isAutonomous) {
      setDownloadPath(newPath);
      if (newSave !== undefined) setSaveToDatabase(newSave);
      return;
    }
    try {
      const payload: any = { downloadPath: newPath };
      if (newSave !== undefined) payload.saveToDatabase = newSave;
      
      const res = await fetch(getApiUrl('/api/config'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setDownloadPath(data.downloadPath);
      if (data.saveToDatabase !== undefined) setSaveToDatabase(data.saveToDatabase);
    } catch (err) { console.error("Failed to update config", err); }
  };

  const refreshLibrary = async () => {
    if (isAutonomous) {
      loadLocalLibrary();
      return;
    }
    try {
      const res = await fetch(getApiUrl('/api/scan'));
      const data = await res.json();
      setLibrary(data);
    } catch (err) { console.error("Failed to refresh library", err); }
  };

  useEffect(() => {
    const filtered = library.filter(track => 
      track.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.album.toLowerCase().includes(searchQuery.toLowerCase()) ||
      track.origin.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredLibrary(filtered);
  }, [searchQuery, library]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = player.volume;
    }
  }, [player.volume]);

  useEffect(() => {
    if (filtersRef.current.length > 0 && audioCtxRef.current) {
      player.equalizer.bands.forEach((band, i) => {
        if (filtersRef.current[i]) {
          filtersRef.current[i].gain.setTargetAtTime(band.gain, audioCtxRef.current!.currentTime, 0.1);
        }
      });
    }
  }, [player.equalizer.bands]);

  const loadLocalLibrary = () => {
    const localLib = localStorage.getItem('piston_local_library');
    if (localLib) {
      const data = JSON.parse(localLib);
      setLibrary(data);
      if (data.length > 0 && !player.currentTrack) {
        setPlayer(prev => ({ ...prev, currentTrack: data[0] }));
      }
    } else {
      const defaultTracks: Track[] = [
        {
          id: "cyberpunk-track-1",
          title: "Neo-Tokyo Drift",
          artist: "Sovereign Intelligence",
          album: "Piston Quarks OST",
          path: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
          origin: "Embedded",
          youtubeUrl: ""
        },
        {
          id: "cyberpunk-track-2",
          title: "Hexagonal Sinfonia",
          artist: "Rony Valverde",
          album: "Piston Quarks OST",
          path: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
          origin: "Embedded",
          youtubeUrl: ""
        }
      ];
      setLibrary(defaultTracks);
      localStorage.setItem('piston_local_library', JSON.stringify(defaultTracks));
      if (!player.currentTrack) {
        setPlayer(prev => ({ ...prev, currentTrack: defaultTracks[0] }));
      }
    }
  };

  const fetchLibrary = async () => {
    try {
      if (isAutonomous) {
        loadLocalLibrary();
        return;
      }
      const res = await fetch(getApiUrl('/api/library'));
      if (!res.ok) throw new Error("API library unreachable");
      const data = await res.json();
      setLibrary(data);
      if (data.length > 0 && !player.currentTrack) {
        setPlayer(prev => ({ ...prev, currentTrack: data[0] }));
      }
    } catch (err) { 
      console.warn("Failed to fetch library from API, falling back to local storage", err);
      setIsAutonomous(true);
      loadLocalLibrary();
    }
  };

  const loadLocalPlaylists = () => {
    const localPlaylists = localStorage.getItem('piston_local_playlists');
    if (localPlaylists) {
      setPlaylists(JSON.parse(localPlaylists));
    } else {
      setPlaylists([]);
      localStorage.setItem('piston_local_playlists', JSON.stringify([]));
    }
  };

  const fetchPlaylists = async () => {
    try {
      if (isAutonomous) {
        loadLocalPlaylists();
        return;
      }
      const res = await fetch(getApiUrl('/api/playlists'));
      if (!res.ok) throw new Error("API playlists unreachable");
      const data = await res.json();
      setPlaylists(data);
    } catch (err) { 
      console.warn("Failed to fetch playlists, falling back to local storage", err);
      setIsAutonomous(true);
      loadLocalPlaylists();
    }
  };

  const createPlaylist = async () => {
    const name = `New Playlist ${playlists.length + 1}`;
    if (isAutonomous) {
      const newPlaylist: Playlist = {
        id: `local-playlist-${Date.now()}`,
        name,
        trackIds: []
      };
      const updated = [...playlists, newPlaylist];
      setPlaylists(updated);
      localStorage.setItem('piston_local_playlists', JSON.stringify(updated));
      return;
    }
    try {
      const res = await fetch(getApiUrl('/api/playlists'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      const data = await res.json();
      setPlaylists(prev => [...prev, data]);
    } catch (err) { console.error("Failed to create playlist", err); }
  };

  const addToPlaylist = async (playlistId: string, trackId: string) => {
    if (isAutonomous) {
      const updated = playlists.map(p => {
        if (p.id === playlistId) {
          if (!p.trackIds.includes(trackId)) {
            return { ...p, trackIds: [...p.trackIds, trackId] };
          }
        }
        return p;
      });
      setPlaylists(updated);
      localStorage.setItem('piston_local_playlists', JSON.stringify(updated));
      return;
    }
    try {
      await fetch(getApiUrl(`/api/playlists/${playlistId}/tracks`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackId })
      });
      fetchPlaylists();
    } catch (err) { console.error("Failed to add to playlist", err); }
  };

  const removeFromPlaylist = async (playlistId: string, trackId: string) => {
    if (isAutonomous) {
      const updated = playlists.map(p => {
        if (p.id === playlistId) {
          return { ...p, trackIds: p.trackIds.filter(id => id !== trackId) };
        }
        return p;
      });
      setPlaylists(updated);
      localStorage.setItem('piston_local_playlists', JSON.stringify(updated));
      return;
    }
    try {
      await fetch(getApiUrl(`/api/playlists/${playlistId}/tracks/${trackId}`), { method: 'DELETE' });
      fetchPlaylists();
    } catch (err) { console.error("Failed to remove from playlist", err); }
  };

  const fetchCobaltStream = async (youtubeUrl: string, quality: string): Promise<string | null> => {
    const COBALT_INSTANCES = [
      "https://api.cobalt.tools/api/json",
      "https://cobalt.api.ryzetech.live/api/json",
      "https://co.wuk.sh/api/json",
      "https://cobalt.tux.im/api/json",
      "https://cobalt.chunky.run/api/json"
    ];

    const payload = {
      url: youtubeUrl,
      downloadMode: "audio",
      audioFormat: "mp3",
      audioQuality: quality === '320' ? '320' : quality === '256' ? '256' : quality === '192' ? '192' : '128',
      isAudioOnly: true
    };

    for (const instance of COBALT_INSTANCES) {
      try {
        console.log(`Trying Cobalt instance: ${instance}`);
        const response = await fetch(instance, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          const data = await response.json();
          if (data.url) {
            console.log(`Success with ${instance}: ${data.url}`);
            return data.url;
          }
        }
      } catch (err) {
        console.warn(`Cobalt instance ${instance} failed:`, err);
      }
    }
    return null;
  };

  const reResolveTrack = async (track: Track) => {
    if (!track.youtubeUrl) return;
    try {
      console.log(`Re-resolving stream URL for YouTube: ${track.youtubeUrl}`);
      const freshUrl = await fetchCobaltStream(track.youtubeUrl, downloadQuality);
      if (freshUrl) {
        const updatedLibrary = library.map(t => {
          if (t.id === track.id) {
            return { ...t, path: freshUrl };
          }
          return t;
        });
        setLibrary(updatedLibrary);
        if (isAutonomous) {
          localStorage.setItem('piston_local_library', JSON.stringify(updatedLibrary));
        }
        
        setPlayer(prev => ({
          ...prev,
          currentTrack: { ...track, path: freshUrl },
          isPlaying: true
        }));
        
        if (audioRef.current) {
          audioRef.current.src = freshUrl;
          audioRef.current.play().catch(console.error);
        }
      } else {
        alert("Enlace neural expirado. No se pudo re-resolver la señal musical. Verifica la red.");
        setPlayer(prev => ({ ...prev, isPlaying: false }));
      }
    } catch (err) {
      console.error("Failed to re-resolve track", err);
      setPlayer(prev => ({ ...prev, isPlaying: false }));
    }
  };

  const handleDownload = async (path: string, quality: string) => {
    setIsDownloading(true);
    try {
      if (isAutonomous) {
        console.log(`Autonomous Mode: Downloading YouTube stream from URL: ${currentBrowserUrl}`);
        const streamUrl = await fetchCobaltStream(currentBrowserUrl, quality);
        if (!streamUrl) {
          throw new Error("All Cobalt instances failed to extract audio.");
        }
        
        const title = mediaDetected?.title || "Cobalt Track";
        const artist = mediaDetected?.artist || "YouTube Extraction";
        const newTrack: Track = {
          id: `youtube-${Date.now()}`,
          title,
          artist,
          album: "YouTube Extraction",
          path: streamUrl,
          origin: "YouTube",
          youtubeUrl: currentBrowserUrl
        };
        
        const updatedLibrary = [...library, newTrack];
        setLibrary(updatedLibrary);
        localStorage.setItem('piston_local_library', JSON.stringify(updatedLibrary));
        
        setMediaDetected(null);
        setActiveTab('library');
        return;
      }
      
      const res = await fetch(getApiUrl('/api/download'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          url: currentBrowserUrl, 
          targetPath: path,
          quality: quality 
        })
      });
      
      if (!res.ok) throw new Error("Server extraction failed");
      const newTrack = await res.json();
      
      if (newTrack && newTrack.id) {
        setLibrary(prev => {
          if (!prev.some(t => t.id === newTrack.id)) {
            return [...prev, newTrack];
          }
          return prev;
        });
      }
      
      await refreshLibrary();
      setMediaDetected(null);
      setActiveTab('library');
    } catch (err) { 
      console.error("Download failed", err instanceof Error ? err.message : String(err));
      alert(t.extractionError);
    } finally { 
      setIsDownloading(false); 
    }
  };

  const playPromiseRef = useRef<Promise<void> | null>(null);

  const initAudio = () => {
    if (audioRef.current && !audioCtxRef.current) {
      try {
        const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
        audioCtxRef.current = new AudioContextClass();
        sourceRef.current = audioCtxRef.current.createMediaElementSource(audioRef.current);
        let lastNode: AudioNode = sourceRef.current;
        filtersRef.current = EQ_BANDS.map(freq => {
          const filter = audioCtxRef.current!.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = freq;
          filter.Q.value = 1;
          filter.gain.value = 0;
          lastNode.connect(filter);
          lastNode = filter;
          return filter;
        });
        lastNode.connect(audioCtxRef.current.destination);
        console.log("[SYSTEM] AUDIO_ENGINE_INITIALIZED");
      } catch (err) {
        console.error("[SYSTEM] AUDIO_ENGINE_FAILURE:", err);
      }
    }
  };

  const togglePlay = async () => {
    if (!player.currentTrack) {
      if (library.length > 0) {
        playTrack(library[0]);
      }
      return;
    }
    
    initAudio();
    const audio = audioRef.current;
    if (!audio) return;

    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume().catch(console.error);
    }
    
    if (player.isPlaying) {
      audio.pause();
      setPlayer(prev => ({ ...prev, isPlaying: false }));
    } else {
      try {
        audio.volume = player.volume;
        const playPromise = audio.play();
        playPromiseRef.current = playPromise;
        
        if (playPromise !== undefined) {
          await playPromise;
          if (playPromiseRef.current === playPromise) {
            setPlayer(prev => ({ ...prev, isPlaying: true }));
          }
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          console.log("[SYSTEM] PLAY_INTERRUPTED: Expected behavior during rapid switching.");
          return;
        }
        console.error("Playback failed (toggle):", err.message || "Unknown error");
        setPlayer(prev => ({ ...prev, isPlaying: false }));
      }
    }
  };

  const playTrack = async (track: Track) => {
    if (!track) return;
    console.log(`[SYSTEM] ATTEMPTING_PLAYBACK: ${track.title} | URL: ${track.path}`);
    
    initAudio();
    const audio = audioRef.current;
    if (!audio) return;

    if (audioCtxRef.current?.state === 'suspended') {
      await audioCtxRef.current.resume().catch(console.error);
    }

    if (player.currentTrack?.id === track.id && audio.src === track.path && player.isPlaying) {
      return;
    }

    if (player.currentTrack?.id === track.id && audio.src === track.path) {
      try {
        audio.volume = player.volume;
        const playPromise = audio.play();
        playPromiseRef.current = playPromise;
        if (playPromise !== undefined) {
          await playPromise;
          if (playPromiseRef.current === playPromise) {
            setPlayer(prev => ({ ...prev, isPlaying: true }));
          }
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return;
        console.error("Playback failed (resume):", err.message || "Unknown error");
      }
      return;
    }

    setPlayer(prev => ({ ...prev, currentTrack: track, isPlaying: true, progress: 0 }));
    
    try {
      audio.pause();
      audio.src = track.path;
      audio.volume = player.volume;
      
      const playPromise = audio.play();
      playPromiseRef.current = playPromise;
      
      if (playPromise !== undefined) {
        await playPromise;
        if (playPromiseRef.current === playPromise) {
          setPlayer(prev => ({ ...prev, isPlaying: true }));
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log("[SYSTEM] PLAY_INTERRUPTED: New track load initiated.");
        return;
      }
      console.error("Playback failed (playTrack):", err.message || "Unknown error");
      setPlayer(prev => {
        if (prev.currentTrack?.id === track.id) {
          return { ...prev, isPlaying: false };
        }
        return prev;
      });
    }
  };

  const nextTrack = () => {
    if (!player.currentTrack || library.length === 0) return;
    const currentIndex = library.findIndex(t => t.id === player.currentTrack?.id);
    
    if (player.shuffle) {
      const nextIndex = Math.floor(Math.random() * library.length);
      playTrack(library[nextIndex]);
    } else {
      const isLastTrack = currentIndex === library.length - 1;
      if (isLastTrack && player.repeat === 'none') {
        setPlayer(prev => ({ ...prev, isPlaying: false, progress: 0 }));
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
      } else {
        const nextIndex = (currentIndex + 1) % library.length;
        playTrack(library[nextIndex]);
      }
    }
  };

  const prevTrack = () => {
    if (!player.currentTrack) return;
    const currentIndex = library.findIndex(t => t.id === player.currentTrack?.id);
    const prevIndex = (currentIndex - 1 + library.length) % library.length;
    playTrack(library[prevIndex]);
  };

  const handleSeek = (percent: number) => {
    if (audioRef.current && !isNaN(audioRef.current.duration)) {
      const time = (percent / 100) * audioRef.current.duration;
      audioRef.current.currentTime = time;
      setPlayer(prev => ({ ...prev, progress: percent }));
    }
  };

  const handleVolumeChange = (vol: number) => {
    if (audioRef.current) {
      audioRef.current.volume = vol;
      setPlayer(prev => ({ ...prev, volume: vol }));
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && !isNaN(audioRef.current.duration) && audioRef.current.duration > 0) {
      const progress = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setPlayer(prev => ({ ...prev, progress }));
    }
  };

  const handleEnded = () => { 
    if (player.repeat === 'one' && player.currentTrack) {
      playTrack(player.currentTrack);
    } else {
      nextTrack();
    }
  };

  const applyPreset = (name: string) => {
    const gains = PRESETS[name];
    setPlayer(prev => ({
      ...prev,
      equalizer: { preset: name, bands: prev.equalizer.bands.map((b, i) => ({ ...b, gain: gains[i] })) }
    }));
  };

  const updateBand = (index: number, gain: number) => {
    setPlayer(prev => {
      const newBands = [...prev.equalizer.bands];
      newBands[index] = { ...newBands[index], gain };
      return { ...prev, equalizer: { ...prev.equalizer, preset: 'Custom', bands: newBands } };
    });
  };

  const navigateBrowser = () => {
    setCurrentBrowserUrl(browserUrl);
    if (browserUrl.includes('youtube.com') || browserUrl.includes('spotify.com')) {
      setTimeout(() => { setMediaDetected({ title: "Detected Sonic Pattern", artist: "Web Source" }); }, 2000);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = player.volume;
    }
  }, []);

  useEffect(() => {
    if (filtersRef.current.length > 0) {
      player.equalizer.bands.forEach((band, i) => {
        if (filtersRef.current[i]) {
          filtersRef.current[i].gain.value = band.gain;
        }
      });
    }
  }, [player.equalizer]);

  const activePlaylist = useMemo(() => playlists.find(p => p.id === selectedPlaylistId), [playlists, selectedPlaylistId]);
  const playlistTracks = useMemo(() => activePlaylist ? library.filter(t => activePlaylist.trackIds.includes(t.id)) : [], [activePlaylist, library]);

  return (
    <div className="h-screen w-screen flex flex-col bg-cyber-bg text-cyber-text font-sans selection:bg-cyber-blue selection:text-cyber-bg">
      <div className="scanline" />
      <header className="h-16 border-b border-cyber-blue/30 flex items-center justify-between px-4 md:px-6 bg-black/50 backdrop-blur-md z-30">
        <div className="flex items-center gap-2 md:gap-3">
          {/* Mobile Sidebar Toggle Button */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden p-2 text-cyber-blue hover:bg-cyber-blue/10 rounded transition-all flex items-center justify-center"
            title="Toggle Sidebar"
          >
            <Menu size={20} />
          </button>
          <div className="w-10 h-10 bg-cyber-blue rounded-sm flex items-center justify-center shadow-[0_0_15px_rgba(0,242,255,0.5)]">
            <Zap className="text-black fill-black" size={24} />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-black tracking-tighter cyber-glow-text">PISTON MUSIC</h1>
            <p className="text-[9px] md:text-[10px] font-mono text-cyber-blue/70 uppercase tracking-widest">Universal Command Center v1.1</p>
          </div>
        </div>
        <nav className="flex gap-4 md:gap-6">
          <button onClick={() => setActiveTab('library')} className={cn("text-xs font-mono uppercase tracking-widest transition-all hover:text-cyber-blue", activeTab === 'library' ? "text-cyber-blue border-b-2 border-cyber-blue pb-1" : "text-cyber-text/50")}>{t.library}</button>
          <button onClick={() => setActiveTab('browser')} className={cn("text-xs font-mono uppercase tracking-widest transition-all hover:text-cyber-blue", activeTab === 'browser' ? "text-cyber-blue border-b-2 border-cyber-blue pb-1" : "text-cyber-text/50")}>{t.browser}</button>
        </nav>
        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center bg-cyber-gray/50 rounded-full p-0.5 md:p-1 border border-cyber-blue/20">
            <button 
              onClick={() => setLanguage('EN')}
              className={cn(
                "px-2 md:px-3 py-1 rounded-full text-[9px] md:text-[10px] font-bold transition-all",
                language === 'EN' ? "bg-cyber-blue text-black" : "text-cyber-blue/50 hover:text-cyber-blue"
              )}
            >
              EN
            </button>
            <button 
              onClick={() => setLanguage('ES')}
              className={cn(
                "px-2 md:px-3 py-1 rounded-full text-[9px] md:text-[10px] font-bold transition-all",
                language === 'ES' ? "bg-cyber-blue text-black" : "text-cyber-blue/50 hover:text-cyber-blue"
              )}
            >
              ES
            </button>
          </div>
          <button onClick={() => setShowEqualizer(!showEqualizer)} className={cn("p-2 rounded transition-all", showEqualizer ? "bg-cyber-blue text-black" : "text-cyber-blue hover:bg-cyber-blue/10")}><Sliders size={18} /></button>
          <div className="flex items-center gap-1.5 md:gap-2 text-[9px] md:text-[10px] font-mono">
            <div className={cn("w-1.5 h-1.5 md:w-2 md:h-2 rounded-full", isAutonomous ? "bg-cyber-pink animate-pulse" : "bg-cyber-blue animate-pulse")} />
            <span className={isAutonomous ? "text-cyber-pink" : "text-cyber-blue"}>
              {isAutonomous ? "AUTÓNOMO" : "CONECTADO"}
            </span>
          </div>
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded hover:bg-cyber-blue/10 transition-all"
            title="System Config"
          >
            <Settings 
              size={18} 
              className={cn("transition-colors", showSettings ? "text-cyber-blue" : "text-cyber-text/50 hover:text-cyber-blue")} 
            />
          </button>
        </div>
      </header>
      <main className="flex-1 flex overflow-hidden">
        <Sidebar 
          playlists={playlists} 
          selectedPlaylistId={selectedPlaylistId} 
          activeTab={activeTab} 
          onSelectPlaylist={(id) => { setSelectedPlaylistId(id); setActiveTab('playlist'); }} 
          onCreatePlaylist={createPlaylist} 
          library={library}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />
        <div className="flex-1 overflow-y-auto p-8 relative">
          <AnimatePresence mode="wait">
            {activeTab === 'library' && (
              <motion.div key="library" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h2 className="text-3xl font-black italic tracking-tighter uppercase">{t.dashboard}</h2>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-cyber-blue/50">
                      <Activity size={10} />
                      <span>{t.syncPath}: {downloadPath}</span>
                      <button 
                        onClick={refreshLibrary}
                        className="ml-2 px-2 py-0.5 bg-cyber-blue/10 border border-cyber-blue/20 rounded hover:bg-cyber-blue hover:text-black transition-all"
                      >
                        [ {t.refresh} ]
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-cyber-blue/50" size={16} />
                    <input type="text" placeholder={t.search} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-cyber-gray border border-cyber-blue/30 rounded-full py-2 pl-10 pr-4 text-xs font-mono focus:outline-none focus:border-cyber-blue transition-all w-64" />
                  </div>
                </div>
                <TrackList tracks={filteredLibrary} currentTrackId={player.currentTrack?.id} onPlay={playTrack} playlists={playlists} onAddToPlaylist={addToPlaylist} />
              </motion.div>
            )}
            {activeTab === 'playlist' && activePlaylist && (
              <motion.div key="playlist" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-8">
                <h2 className="text-3xl font-black italic tracking-tighter uppercase">{activePlaylist.name}</h2>
                <TrackList tracks={playlistTracks} currentTrackId={player.currentTrack?.id} onPlay={playTrack} onRemove={(tid) => removeFromPlaylist(activePlaylist.id, tid)} />
              </motion.div>
            )}
            {activeTab === 'browser' && (
              <Browser 
                url={browserUrl} 
                currentUrl={currentBrowserUrl} 
                onUrlChange={setBrowserUrl} 
                onNavigate={navigateBrowser} 
                mediaDetected={mediaDetected} 
                onDownload={handleDownload} 
                isDownloading={isDownloading}
                language={language}
                quality={downloadQuality}
                onQualityChange={setDownloadQuality}
                onPathChange={handleConfigUpdate}
              />
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {showEqualizer && <Equalizer settings={player.equalizer} onUpdateBand={updateBand} onApplyPreset={applyPreset} onClose={() => setShowEqualizer(false)} />}
          {showSettings && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              onClick={() => setShowSettings(false)}
            >
              <div 
                className="bg-cyber-gray border-2 border-cyber-blue p-8 rounded-lg max-w-md w-full space-y-6 relative shadow-[0_0_50px_rgba(0,242,255,0.3)]"
                onClick={e => e.stopPropagation()}
              >
                <button onClick={() => setShowSettings(false)} className="absolute top-4 right-4 text-cyber-blue/50 hover:text-cyber-blue"><X size={20} /></button>
                <div className="flex items-center justify-between border-b border-cyber-blue/20 pb-2">
                  <h3 className="text-2xl font-black italic tracking-tighter uppercase">System Config</h3>
                  <div className={cn(
                    "px-3 py-1 rounded text-[10px] font-bold tracking-widest uppercase border",
                    isAutonomous 
                      ? "bg-cyber-pink/10 text-cyber-pink border-cyber-pink/30 shadow-[0_0_10px_rgba(255,0,127,0.3)]" 
                      : "bg-cyber-blue/10 text-cyber-blue border-cyber-blue/30 shadow-[0_0_10px_rgba(0,242,255,0.3)]"
                  )}>
                    {isAutonomous ? "AUTÓNOMO" : "SERVIDOR"}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-cyber-blue/70 uppercase tracking-widest">Server Connection URL</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="e.g. http://192.168.1.50:3000"
                        value={serverUrl} 
                        onChange={(e) => {
                          setServerUrl(e.target.value);
                          localStorage.setItem('piston_server_url', e.target.value);
                        }}
                        className="flex-1 bg-black/40 border border-cyber-blue/20 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-cyber-blue"
                      />
                      <button 
                        onClick={async () => {
                          await fetchConfig();
                          await fetchLibrary();
                          await fetchPlaylists();
                        }}
                        className="bg-cyber-blue text-black px-4 py-2 rounded text-[10px] font-bold uppercase hover:bg-white transition-all"
                      >
                        Connect
                      </button>
                    </div>
                    <p className="text-[9px] font-mono text-cyber-text/40">Leave empty to auto-detect or connect locally.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-cyber-blue/70 uppercase tracking-widest">Default Download Path</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={downloadPath} 
                        onChange={(e) => setDownloadPath(e.target.value)}
                        className="flex-1 bg-black/40 border border-cyber-blue/20 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-cyber-blue"
                        disabled={isAutonomous}
                      />
                      <button 
                        onClick={() => handleConfigUpdate(downloadPath)}
                        className="bg-cyber-blue text-black px-4 py-2 rounded text-[10px] font-bold uppercase hover:bg-white transition-all disabled:opacity-50"
                        disabled={isAutonomous}
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-cyber-blue/70 uppercase tracking-widest">Database Persistence</label>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleConfigUpdate(downloadPath, true)}
                        className={cn("flex-1 py-2 rounded text-[10px] font-bold border transition-all", saveToDatabase ? "bg-cyber-blue text-black border-cyber-blue" : "border-cyber-blue/20 text-cyber-blue/50")}
                        disabled={isAutonomous}
                      >
                        SAVE TO DB
                      </button>
                      <button 
                        onClick={() => handleConfigUpdate(downloadPath, false)}
                        className={cn("flex-1 py-2 rounded text-[10px] font-bold border transition-all", !saveToDatabase ? "bg-cyber-blue text-black border-cyber-blue" : "border-cyber-blue/20 text-cyber-blue/50")}
                        disabled={isAutonomous}
                      >
                        REALTIME READ
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-cyber-blue/70 uppercase tracking-widest">Interface Language</label>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setLanguage('EN')}
                        className={cn("flex-1 py-2 rounded text-[10px] font-bold border transition-all", language === 'EN' ? "bg-cyber-blue text-black border-cyber-blue" : "border-cyber-blue/20 text-cyber-blue/50")}
                      >
                        ENGLISH
                      </button>
                      <button 
                        onClick={() => setLanguage('ES')}
                        className={cn("flex-1 py-2 rounded text-[10px] font-bold border transition-all", language === 'ES' ? "bg-cyber-blue text-black border-cyber-blue" : "border-cyber-blue/20 text-cyber-blue/50")}
                      >
                        ESPAÑOL
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-cyber-blue/10">
                    <p className="text-[9px] font-mono text-cyber-text/30 leading-relaxed">
                      PISTON MUSIC UNIVERSAL COMMAND CENTER v1.1<br/>
                      Neural-Link Protocol: Active<br/>
                      Neural Sync: {isAutonomous ? "Offline (Autonomous)" : "Enabled"}<br/>
                      Secure Link: Operational
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <PlayerBar 
        player={player} 
        onTogglePlay={togglePlay} 
        onNext={nextTrack} 
        onPrev={prevTrack} 
        onToggleShuffle={() => setPlayer(prev => ({ ...prev, shuffle: !prev.shuffle }))} 
        onToggleRepeat={() => setPlayer(prev => ({ ...prev, repeat: prev.repeat === 'none' ? 'all' : prev.repeat === 'all' ? 'one' : 'none' }))} 
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
      />
      <audio 
        ref={audioRef} 
        onTimeUpdate={handleTimeUpdate} 
        onEnded={handleEnded} 
        crossOrigin="anonymous"
        className="hidden" 
        onError={(e) => {
          const target = e.target as HTMLAudioElement;
          console.error("Audio playback error. Code:", target.error?.code, "Message:", target.error?.message);
          
          if (isAutonomous && player.currentTrack && player.currentTrack.youtubeUrl) {
            console.log("Autonomous mode: Attempting to re-resolve expired YouTube URL...");
            reResolveTrack(player.currentTrack);
          } else {
            setPlayer(prev => ({ ...prev, isPlaying: false }));
          }
        }}
      />
    </div>
  );
}
