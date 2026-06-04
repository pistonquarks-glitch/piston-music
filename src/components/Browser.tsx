import React, { useMemo } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, ExternalLink, AlertCircle, Music, Download, Activity, Zap, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface BrowserProps {
  url: string;
  currentUrl: string;
  onUrlChange: (url: string) => void;
  onNavigate: () => void;
  mediaDetected: { title: string; artist: string } | null;
  onDownload: (path: string, quality: string) => void;
  isDownloading: boolean;
  language: 'EN' | 'ES';
  quality: string;
  onQualityChange: (q: string) => void;
  onPathChange: (path: string) => void;
}

const DIRECTORIES = [
  { name: 'ROOT', path: '/' },
  { name: 'MUSIC', path: '/music' },
  { name: 'DOWNLOADS', path: '/music/downloads' },
  { name: 'PLAYLISTS', path: '/music/playlists' },
  { name: 'SYSTEM_CORE', path: '/sys/audio' },
  { name: 'EXTERNAL_DRIVE', path: '/mnt/ext_audio' },
];

export function Browser({ 
  url, currentUrl, onUrlChange, onNavigate, mediaDetected, onDownload, isDownloading,
  language, quality, onQualityChange, onPathChange
}: BrowserProps) {
  const [history, setHistory] = React.useState<string[]>([currentUrl]);
  const [historyIndex, setHistoryIndex] = React.useState(0);
  const [savePath, setSavePath] = React.useState('C:\\USERS\\DOWNLOADS');
  const [showDownloadDropdown, setShowDownloadDropdown] = React.useState(false);
  const [showPathPicker, setShowPathPicker] = React.useState(false);

  const t = {
    EN: {
      openTab: "Open in New Tab",
      download: "Download",
      upload: "Upload",
      quality: "Quality",
      startExtraction: "START EXTRACTION",
      extracting: "EXTRACTING...",
      signalIntercepted: "Signal Intercepted",
      targetPath: "Target Path",
      selectFolder: "SELECT_FOLDER",
      restriction: "💡 NOTE: To select folders from your PC, use the \"OPEN IN NEW TAB\" button (top right)."
    },
    ES: {
      openTab: "Abrir en Pestaña Nueva",
      download: "Descargar",
      upload: "Subir",
      quality: "Calidad",
      startExtraction: "INICIAR EXTRACCIÓN",
      extracting: "EXTRAYENDO...",
      signalIntercepted: "Señal Interceptada",
      targetPath: "Ruta de Destino",
      selectFolder: "SELECCIONAR_CARPETA",
      restriction: "💡 NOTA: Para seleccionar carpetas de tu PC, usa el botón \"ABRIR EN PESTAÑA NUEVA\" (arriba a la derecha)."
    }
  }[language];

  // Enhanced YouTube Parser
  const displayUrl = useMemo(() => {
    try {
      if (currentUrl.includes('youtube.com/watch')) {
        const urlObj = new URL(currentUrl);
        const videoId = urlObj.searchParams.get('v');
        return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0` : currentUrl;
      }
      if (currentUrl.includes('youtu.be/')) {
        const videoId = currentUrl.split('youtu.be/')[1]?.split('?')[0];
        return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0` : currentUrl;
      }
      if (currentUrl.includes('youtube.com/embed/')) {
        return currentUrl;
      }
    } catch (e) {
      return currentUrl;
    }
    return currentUrl;
  }, [currentUrl]);

  // Update history when currentUrl changes from outside (navigation)
  React.useEffect(() => {
    if (currentUrl !== history[historyIndex]) {
      const newHistory = history.slice(0, historyIndex + 1);
      newHistory.push(currentUrl);
      setHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
    }
  }, [currentUrl]);

  const goBack = () => {
    if (historyIndex > 0) {
      const prevUrl = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      onUrlChange(prevUrl);
      setTimeout(() => onNavigate(), 0);
    }
  };

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      const nextUrl = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      onUrlChange(nextUrl);
      setTimeout(() => onNavigate(), 0);
    }
  };

  const [isIframe, setIsIframe] = React.useState(false);

  React.useEffect(() => {
    setIsIframe(window.self !== window.top);
  }, []);

  const handleOpenRealExplorer = async () => {
    if (isIframe) {
      alert(t.restriction);
      return;
    }

    try {
      if ('showDirectoryPicker' in window) {
        const handle = await (window as any).showDirectoryPicker();
        const simulatedPath = `C:\\USERS\\DOWNLOADS\\${handle.name.toUpperCase()}`;
        setSavePath(simulatedPath);
        onPathChange(simulatedPath);
        setShowPathPicker(false);
      } else {
        alert("Your browser does not support direct folder access. Please use the default download location or try a modern browser like Chrome/Edge.");
        setShowPathPicker(!showPathPicker);
      }
    } catch (e: any) {
      console.warn("Directory picker access denied or cancelled", e);
      if (e.name === 'SecurityError') {
        alert(t.restriction);
      }
    }
  };

  const isMediaAvailable = mediaDetected || currentUrl.includes('youtube.com') || currentUrl.includes('spotify.com');

  return (
    <motion.div 
      key="browser"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="h-full flex flex-col gap-4"
    >
      {/* Navigation Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-cyber-gray/50 p-2 rounded-lg border border-cyber-blue/20 z-50">
        <div className="flex items-center gap-2 flex-1">
          <div className="flex gap-0.5 sm:gap-1">
            <button 
              onClick={goBack} 
              disabled={historyIndex === 0}
              className={cn("p-1.5 sm:p-2 rounded transition-colors", historyIndex === 0 ? "text-cyber-text/10" : "text-cyber-blue hover:bg-white/5")}
            >
              <ArrowLeft size={16} />
            </button>
            <button 
              onClick={goForward} 
              disabled={historyIndex === history.length - 1}
              className={cn("p-1.5 sm:p-2 rounded transition-colors", historyIndex === history.length - 1 ? "text-cyber-text/10" : "text-cyber-blue hover:bg-white/5")}
            >
              <ArrowRight size={16} />
            </button>
            <button className="p-1.5 sm:p-2 hover:bg-white/5 rounded text-cyber-blue" onClick={onNavigate}><RotateCcw size={16} /></button>
          </div>
          <div className="flex-1 relative">
            <input 
              type="text" 
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onNavigate()}
              placeholder="ENTER NEURAL LINK (URL)..."
              className="w-full bg-black/40 border border-cyber-blue/10 rounded px-3 py-1 text-xs font-mono focus:outline-none focus:border-cyber-blue text-cyber-blue"
            />
          </div>
        </div>
        <div className="flex gap-1 justify-end items-center relative flex-shrink-0">
          {/* Main Download Button */}
          <button 
            onClick={() => setShowDownloadDropdown(!showDownloadDropdown)}
            className={cn(
              "flex items-center gap-2 px-3 sm:px-4 py-2 rounded font-black text-[10px] uppercase tracking-tighter transition-all border-2",
              isMediaAvailable 
                ? "bg-cyber-blue text-black border-cyber-blue shadow-[0_0_15px_rgba(0,242,255,0.4)] hover:bg-white" 
                : "bg-cyber-gray/50 text-cyber-text/30 border-cyber-blue/10 cursor-not-allowed"
            )}
            disabled={!isMediaAvailable}
          >
            <Download size={14} />
            <span className="hidden xs:inline">{t.download}</span>
          </button>

          {/* Download Dropdown */}
          <AnimatePresence>
            {showDownloadDropdown && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-full mt-2 w-80 bg-black/95 border-2 border-cyber-blue p-5 rounded-lg shadow-[0_0_50px_rgba(0,242,255,0.5)] z-[100] backdrop-blur-xl"
              >
                <button 
                  onClick={() => setShowDownloadDropdown(false)}
                  className="absolute top-2 right-2 p-1 text-cyber-blue/50 hover:text-cyber-pink transition-colors"
                >
                  <X size={16} />
                </button>
                <div className="space-y-5">
                  <div className="flex items-center gap-3 border-b border-cyber-blue/20 pb-4">
                    <div className="w-12 h-12 bg-cyber-blue/10 rounded flex items-center justify-center border border-cyber-blue/30 relative overflow-hidden">
                      <div className="absolute inset-0 bg-cyber-blue/5 animate-pulse" />
                      <Music className="text-cyber-blue relative z-10" size={24} />
                    </div>
                    <div className="overflow-hidden flex-1">
                      <p className="text-[8px] font-mono text-cyber-blue uppercase tracking-[0.2em] mb-1">{t.signalIntercepted}</p>
                      <p className="text-[11px] font-bold truncate text-white">
                        {mediaDetected?.title || (currentUrl.includes('youtube.com') ? "YouTube Stream Pattern" : "Web Media Stream")}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[9px] font-mono text-cyber-blue/70 uppercase tracking-widest">{t.targetPath}</label>
                      <button 
                        onClick={handleOpenRealExplorer}
                        className="text-[9px] font-mono text-cyber-pink hover:text-white transition-colors bg-cyber-pink/10 px-2 py-0.5 rounded border border-cyber-pink/20"
                      >
                        [ {t.selectFolder} ]
                      </button>
                    </div>
                    <div className="bg-black/60 p-3 rounded border border-cyber-blue/30 text-[10px] font-mono text-cyber-blue break-all flex items-center gap-2">
                      <Activity size={12} className="shrink-0 opacity-50" />
                      {savePath}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-mono text-cyber-blue/70 uppercase tracking-widest">{t.quality}</label>
                    <div className="grid grid-cols-4 gap-1">
                      {['320', '256', '192', '128'].map(q => (
                        <button
                          key={q}
                          onClick={() => onQualityChange(q)}
                          className={cn(
                            "py-1 text-[9px] font-mono border rounded transition-all",
                            quality === q 
                              ? "bg-cyber-blue text-black border-cyber-blue" 
                              : "bg-black text-cyber-blue/40 border-cyber-blue/20 hover:border-cyber-blue/50"
                          )}
                        >
                          {q}K
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button 
                      onClick={() => { onDownload(savePath, quality); setShowDownloadDropdown(false); }}
                      disabled={isDownloading}
                      className="bg-cyber-blue text-black py-3 rounded font-black text-[10px] uppercase tracking-widest hover:bg-white transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,242,255,0.2)]"
                    >
                      {isDownloading ? <Activity className="animate-spin" size={12} /> : <Download size={12} />}
                      <span>{isDownloading ? t.extracting : t.download}</span>
                    </button>
                    <button 
                      onClick={() => alert("Upload feature coming soon to Neural-Link v4.3")}
                      className="bg-cyber-pink/20 text-cyber-pink border border-cyber-pink/30 py-3 rounded font-black text-[10px] uppercase tracking-widest hover:bg-cyber-pink hover:text-white transition-all flex items-center justify-center gap-2"
                    >
                      <ExternalLink size={12} />
                      <span>{t.upload}</span>
                    </button>
                  </div>

                  {isIframe && (
                    <div className="bg-cyber-pink/10 border border-cyber-pink/30 p-2 rounded">
                      <p className="text-[7px] font-mono text-cyber-pink uppercase leading-tight text-center">
                        {t.restriction}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-[7px] font-mono text-cyber-blue/40 uppercase tracking-widest border-t border-cyber-blue/10 pt-3">
                    <span>Neural-Link v4.2</span>
                    <span className="text-cyber-pink">{quality}kbps Lossless</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <a 
            href={window.location.href} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="p-2 bg-cyber-blue/20 text-cyber-blue rounded hover:bg-cyber-blue hover:text-black transition-colors flex items-center gap-2 px-3"
            title={t.openTab}
          >
            <ExternalLink size={14} />
            <span className="text-[10px] font-bold uppercase hidden sm:inline">{t.openTab}</span>
          </a>
          <a 
            href={currentUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="p-2 bg-cyber-pink/10 text-cyber-pink rounded hover:bg-cyber-pink hover:text-white transition-colors"
            title="Bypass Restrictions"
          >
            <Zap size={16} />
          </a>
        </div>
      </div>

      {/* Main Viewport */}
      <div className="flex-1 bg-black rounded-lg border border-cyber-blue/10 relative overflow-hidden group">
        <iframe 
          src={displayUrl} 
          className="w-full h-full border-none"
          title="Cyber Browser"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
        
        {/* Status Overlay */}
        <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 bg-black/80 p-2 rounded border border-cyber-blue/30 text-[9px] font-mono text-cyber-blue">
            <Activity size={12} className="animate-pulse" />
            <span>SECURE LINK: ESTABLISHED</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
