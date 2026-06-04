import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import morgan from "morgan";
import fs from "fs/promises";
import { existsSync } from "fs";
import { parseFile } from "music-metadata";
import { spawn } from "child_process";
const DATA_DIR = path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");
const LIBRARY_FILE = path.join(DATA_DIR, "library.json");
const PLAYLISTS_FILE = path.join(DATA_DIR, "playlists.json");
async function ensureDataFiles() {
    if (!existsSync(DATA_DIR)) {
        await fs.mkdir(DATA_DIR, { recursive: true });
    }
    if (!existsSync(CONFIG_FILE)) {
        await fs.writeFile(CONFIG_FILE, JSON.stringify({
            downloadPath: "C:\\Users\\USER\\Downloads\\MUSIC",
            ffmpegStatus: "UNKNOWN",
            autoScan: true,
            saveToDatabase: true
        }, null, 2));
    }
    if (!existsSync(LIBRARY_FILE)) {
        await fs.writeFile(LIBRARY_FILE, JSON.stringify([], null, 2));
    }
    if (!existsSync(PLAYLISTS_FILE)) {
        await fs.writeFile(PLAYLISTS_FILE, JSON.stringify([], null, 2));
    }
}
async function readJson(filePath) {
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data);
}
async function writeJson(filePath, data) {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2));
}
async function scanLocalDirectory(dirPath) {
    const tracks = [];
    if (!existsSync(dirPath)) {
        console.warn(`[SYSTEM] SCAN_PATH_NOT_FOUND: ${dirPath}`);
        return tracks;
    }
    try {
        const files = await fs.readdir(dirPath);
        for (const file of files) {
            if (file.toLowerCase().match(/\.(mp3|wav|flac)$/)) {
                const fullPath = path.join(dirPath, file);
                try {
                    const metadata = await parseFile(fullPath);
                    let cover = "https://picsum.photos/seed/cyberpunk/400/400";
                    tracks.push({
                        id: Math.random().toString(36).substr(2, 9),
                        title: metadata.common.title || file.replace(/\.[^/.]+$/, ""),
                        artist: metadata.common.artist || "Unknown Artist",
                        album: metadata.common.album || "Unknown Album",
                        duration: metadata.format.duration || 0,
                        path: `/api/stream?path=${encodeURIComponent(fullPath)}`,
                        cover: cover,
                        origin: "Local",
                        bitrate: metadata.format.bitrate ? `${Math.round(metadata.format.bitrate / 1000)}kbps` : "Unknown",
                        downloadPath: fullPath
                    });
                }
                catch (e) {
                    console.warn(`[SYSTEM] ERROR_PARSING_METADATA: ${file}`);
                }
            }
        }
    }
    catch (err) {
        console.error(`[SYSTEM] FAILED_TO_SCAN_DIRECTORY: ${dirPath}`, err);
    }
    return tracks;
}
await ensureDataFiles();
async function startServer() {
    const app = express();
    const PORT = 3000;
    app.use(cors());
    app.use(express.json());
    app.use(morgan("dev"));
    app.get("/api/config", async (req, res) => {
        res.set('Cache-Control', 'no-store');
        const config = await readJson(CONFIG_FILE);
        res.json(config);
    });
    app.post("/api/config", async (req, res) => {
        try {
            const { downloadPath, saveToDatabase } = req.body;
            const config = await readJson(CONFIG_FILE);
            let updated = false;
            if (downloadPath !== undefined) {
                config.downloadPath = downloadPath;
                updated = true;
            }
            if (saveToDatabase !== undefined) {
                config.saveToDatabase = saveToDatabase;
                updated = true;
            }
            if (updated) {
                console.log(`[SYSTEM] CONFIG_UPDATED`, config);
                await writeJson(CONFIG_FILE, config);
            }
            res.json(config);
        }
        catch (err) {
            console.error("[SYSTEM] ERROR in /api/config:", err);
            res.status(500).json({ error: "Internal Server Error" });
        }
    });
    // Local file streaming endpoint
    app.get("/api/stream", async (req, res) => {
        const filePath = req.query.path;
        if (!filePath || !existsSync(filePath)) {
            return res.status(404).send("File not found");
        }
        res.sendFile(filePath);
    });
    app.get("/api/scan", async (req, res) => {
        try {
            const config = await readJson(CONFIG_FILE);
            console.log(`[SYSTEM] SCANNING_DIRECTORY: ${config.downloadPath} | SAVE_TO_DB: ${config.saveToDatabase}`);
            const newTracks = await scanLocalDirectory(config.downloadPath);
            if (config.saveToDatabase === false) {
                // Return real-time scan without saving
                return res.json(newTracks);
            }
            const library = await readJson(LIBRARY_FILE);
            const mergedLibrary = [...library];
            for (const newTrack of newTracks) {
                if (!mergedLibrary.some((t) => t.downloadPath === newTrack.downloadPath)) {
                    mergedLibrary.push(newTrack);
                }
            }
            await writeJson(LIBRARY_FILE, mergedLibrary);
            res.json(mergedLibrary);
        }
        catch (err) {
            console.error("[SYSTEM] ERROR in /api/scan:", err);
            res.status(500).json({ error: "Internal Server Error" });
        }
    });
    app.get("/api/library", async (req, res) => {
        const library = await readJson(LIBRARY_FILE);
        res.json(library);
    });
    app.get("/api/playlists", async (req, res) => {
        const playlists = await readJson(PLAYLISTS_FILE);
        res.json(playlists);
    });
    app.post("/api/playlists", async (req, res) => {
        const { name } = req.body;
        const playlists = await readJson(PLAYLISTS_FILE);
        const newPlaylist = { id: Math.random().toString(36).substr(2, 9), name, trackIds: [] };
        playlists.push(newPlaylist);
        await writeJson(PLAYLISTS_FILE, playlists);
        res.json(newPlaylist);
    });
    app.post("/api/playlists/:id/tracks", async (req, res) => {
        const { id } = req.params;
        const { trackId } = req.body;
        const playlists = await readJson(PLAYLISTS_FILE);
        const playlist = playlists.find(p => p.id === id);
        if (playlist && !playlist.trackIds.includes(trackId)) {
            playlist.trackIds.push(trackId);
            await writeJson(PLAYLISTS_FILE, playlists);
        }
        res.json(playlist);
    });
    app.delete("/api/playlists/:id/tracks/:trackId", async (req, res) => {
        const { id, trackId } = req.params;
        const playlists = await readJson(PLAYLISTS_FILE);
        const playlist = playlists.find(p => p.id === id);
        if (playlist) {
            playlist.trackIds = playlist.trackIds.filter(tid => tid !== trackId);
            await writeJson(PLAYLISTS_FILE, playlists);
        }
        res.json(playlist);
    });
    app.post("/api/download", async (req, res) => {
        try {
            const { url, targetPath, quality } = req.body;
            const config = await readJson(CONFIG_FILE);
            let finalPath = targetPath || config.downloadPath;
            if (finalPath.toUpperCase() === "C:\\USERS\\DOWNLOADS\\MUSIC") {
                finalPath = "C:\\Users\\USER\\Downloads\\MUSIC";
            }
            console.log(`[SYSTEM] EXTRACTION_PROTOCOL_INITIATED`);
            console.log(`[SYSTEM] TARGET_URL: ${url}`);
            console.log(`[SYSTEM] DESTINATION: ${finalPath}`);
            if (!existsSync(finalPath)) {
                await fs.mkdir(finalPath, { recursive: true });
            }
            if (!url || !url.startsWith("http")) {
                return res.status(400).json({ error: "Invalid Neural Link: URL protocol mismatch." });
            }
            const ffmpegPath = path.join(process.cwd(), "bin");
            const ytDlpProcess = spawn('yt-dlp', [
                '--ffmpeg-location', ffmpegPath,
                '--extract-audio',
                '--audio-format', 'mp3',
                '--audio-quality', '0',
                '--no-playlist',
                '-o', `${finalPath}/%(title)s.%(ext)s`,
                url
            ]);
            let ytDlpOutput = '';
            ytDlpProcess.stdout.on('data', (data) => {
                ytDlpOutput += data.toString();
                console.log(`[YT-DLP] ${data.toString().trim()}`);
            });
            ytDlpProcess.stderr.on('data', (data) => {
                console.error(`[YT-DLP ERROR] ${data.toString().trim()}`);
            });
            ytDlpProcess.on('close', async (code) => {
                try {
                    if (code === 0) {
                        console.log(`[SYSTEM] EXTRACTION_COMPLETE for ${url}`);
                        // Scan specifically for the new files
                        const newTracks = await scanLocalDirectory(finalPath);
                        const library = await readJson(LIBRARY_FILE);
                        const mergedLibrary = [...library];
                        let recentlyAdded = null;
                        for (const newTrack of newTracks) {
                            if (!mergedLibrary.some((t) => t.downloadPath === newTrack.downloadPath)) {
                                mergedLibrary.push(newTrack);
                                recentlyAdded = newTrack;
                            }
                        }
                        await writeJson(LIBRARY_FILE, mergedLibrary);
                        // Return the newly added track to the frontend so it plays immediately
                        res.json(recentlyAdded || { success: true });
                    }
                    else {
                        console.error(`[SYSTEM] EXTRACTION_FAILED with code ${code}`);
                        res.status(500).json({ error: "Extraction failed." });
                    }
                }
                catch (innerErr) {
                    console.error("[SYSTEM] ERROR in yt-dlp close handler:", innerErr);
                    res.status(500).json({ error: "Extraction cleanup failed." });
                }
            });
        }
        catch (err) {
            console.error("[SYSTEM] ERROR in /api/download:", err);
            res.status(500).json({ error: "Internal Server Error" });
        }
    });
    app.get("/api/search", (req, res) => {
        const { q } = req.query;
        res.json([]);
    });
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    }
    else {
        const distPath = path.join(process.cwd(), "dist");
        app.use(express.static(distPath));
        app.get("*", (req, res) => {
            res.sendFile(path.join(distPath, "index.html"));
        });
    }
    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Piston Music Universal Server running on http://localhost:${PORT}`);
    });
}
startServer();
