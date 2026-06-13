# 🎵 Piston Music (Free Edition) — Core Repository
### Sinfonía Hexagonal de Streaming de Audio para Programadores
**Desarrollado bajo la organización Piston Quarks**

---

## 🎧 ¿Qué es Piston Music?

**Piston Music** es un reproductor de música y extractor de streaming desacoplado, diseñado específicamente para programadores y entusiastas de la tecnología que buscan una experiencia de audio limpia, personalizable y sin interrupciones ni anuncios distractores.

Con una interfaz estética **Cyberpunk / Hexagonal** de alto impacto visual, Piston Music combina el acceso a archivos de audio locales en tu PC con un navegador interno inteligente capaz de capturar enlaces de streaming de tus plataformas de video preferidas en tiempo real.

---

## ✨ Características Principales

* **🎵 Reproductor Local de Alta Calidad:** Escanea y reproduce de forma nativa tus archivos en formato `MP3`, `WAV` y `FLAC` con soporte completo de metadatos (carátula, artista, álbum y tasa de bits).
* **🌐 Navegador Neural (Extracción de Audio):** Integra un navegador web interno que detecta flujos multimedia en tiempo real y permite la descarga/conversión directa a tu carpeta local.
* **🎛️ Ecualizador Gráfico de 10 Bandas:** Ajusta tu experiencia acústica mediante filtros de peaking conectados por la API Web Audio de HTML5 con presets profesionales integrados (*Bass Boost, Rock, Techno, Vocal*, etc.).
* **📂 Listas de Reproducción Flexibles:** Crea, modifica y administra tus playlists personales con almacenamiento inmediato en caché local.
* **🔒 Soberanía del Dato (Base de Datos Local):** Sin bases de datos complejas ni nubes intrusivas. Toda tu biblioteca, listas de reproducción y configuraciones se almacenan localmente en archivos JSON estructurados (`/data`).
* **🌍 Interfaz Bilingüe:** Soporte completo en **Español** e **Inglés** intercambiable al instante desde el panel de ajustes.

---

## 🛠️ Requisitos de Instalación

Antes de iniciar el reproductor localmente, asegúrate de tener instalado:

1. **Node.js** (Versión 18 o superior) → [Descargar Node.js](https://nodejs.org)
2. **FFmpeg** instalado en tu sistema (para la transcodificación y extracción de pistas locales).
3. **yt-dlp** disponible en el `PATH` del sistema operativo (para permitir la descarga de flujos de audio).

---

## 🚀 Guía de Inicio Rápido (Desarrollo Local)

Sigue estos sencillos pasos para clonar e inicializar el entorno de desarrollo:

### 1. Clonar el repositorio
```bash
git clone https://github.com/PistonQuarks/piston-music.git
cd piston-music
```

### 2. Instalar dependencias del proyecto
Instala todas las librerías necesarias del frontend y backend en un solo comando:
```bash
npm install
```

### 3. Configurar variables de entorno (Opcional)
Crea una copia del archivo `.env.example` y nómbralo `.env`:
```bash
cp .env.example .env
```

### 4. Lanzar el Servidor y la Interfaz
Inicia el entorno integrado de desarrollo. Este comando arrancará el servidor de Express (Backend) y levantará Vite para servir la interfaz web (Frontend):
```bash
npm run dev
```

Una vez ejecutado, abre tu navegador preferido e ingresa a: **`http://localhost:3000`**

---

## 🖥️ Manual de Uso de la Interfaz

### 🔍 Paso 1: Escanear Música Local
* Dirígete a la pestaña **Ajustes (Settings)** en la esquina inferior izquierda.
* Configura tu ruta de sincronización de música local (ej. `C:\Users\MiUsuario\Music`).
* Presiona **Actualizar Escaneo**. Toda tu música compatible aparecerá en la pestaña **Librería**.

### 🌐 Paso 2: Extraer Audio desde el Navegador
* Ve a la pestaña **Navegador (Browser)**.
* Navega de manera usual o ingresa un enlace en la barra superior.
* Cuando el reproductor detecte un flujo multimedia compatible, el botón **Descargar** en la parte superior derecha se iluminará con un brillo cian.
* Presiona **Descargar**, selecciona la calidad (320k, 256k, 192k o 128k) y haz clic en **Iniciar Extracción**.
* La pista se descargará localmente y se añadirá de inmediato a tu **Librería** para que puedas escucharla de forma local y libre de anuncios.

### 🎛️ Paso 3: Ajustar el Ecualizador
* Haz clic en el botón **Sliders (Ecualizador)** ubicado en la barra inferior de reproducción.
* Experimenta con las 10 bandas de frecuencia disponibles o selecciona un preset para cambiar el color del audio según tu género musical favorito.

---

## 📄 Licencia

Este proyecto está bajo la Licencia de Piston Quarks — Free Edition.  
Permitido para uso personal y educativo. Todos los derechos reservados © 2026.
