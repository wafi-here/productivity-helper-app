# Architectural Proposal: Breaktime Music Integration (YouTube Music & Native Media Players)

This Architectural Decision Record (ADR) outlines the design, security, and implementation for Zenith's breaktime music feature. It details how the system will automatically play songs/playlists from YouTube Music (via Chrome) or local media players (like VLC) when the work timer transitions to a break session.

---

## 1. Deep Context & Problem Diagnosis

Currently, Zenith has an excellent focus timer that switches between Focus Time and Break Time. However, there is no support for playing music during breaks. Users want recovery periods to be relaxing, which often involves listening to chill or ambient music. 

We need to implement a fully functional, configurable Breaktime Music system with the following specs:
1. **Breaktime Music Setting**: A toggle to enable/disable playing music during breaktime.
2. **Music Source Selection**: Choose between YouTube Music (via Google Chrome) or a detected system media player (like VLC or Windows Media Player).
3. **YouTube Music Flow**:
   - Launches Google Chrome and opens the YouTube Music URL.
   - Using Chrome ensures the user is already logged in (using their existing active Chrome session cookies/credentials), bypassing Google's strict security blocks against logging in inside embedded webviews/iframes.
   - The user can paste a custom YouTube Music playlist/video URL or select from curated premium presets (Lofi Chill, Synthwave, Classical, Alpha Waves).
4. **Local Media Player Flow**:
   - The application automatically scans the system to detect installed media players (specifically **VLC Media Player** and **Windows Media Player** on Windows).
   - The user can choose to play a specific playlist file (like `.m3u`, `.pls`, or `.xspf`) or play in "General Mode" (which opens the player and shuffles all songs in their default `Music` or `My Music` folder).
   - If VLC is detected and chosen, we will run it with command-line flags `--random` and `--loop` to play files dynamically.

---

## 2. Proposed Architecture & System Flow

```
   +--------------------------------------------------------+
   |                  Focus Timer Lifecycle                 |
   |                                                        |
   |              Focus Session Completes                   |
   +---------------------------+----------------------------+
                               |
                               v
   +--------------------------------------------------------+
   |            handleTimerComplete() (isBreak = true)     |
   +---------------------------+----------------------------+
                               |
                               | (Check settings)
                               v
            /========================================\
           /     Is breaktime music enabled?          \
           \                                          /
            \===================+====================/
                                |
                      Yes       |       No
             +------------------+------------------+
             |                                     |
             v                                     v
   +----------------------------+         [ Continue normal break ]
   |  Check music source        |         [    Reminders display  ]
   +-------------+--------------+
                 |
         +-------+-------+
         |               |
         v (youtube)     v (media_player)
   +-----------------+ +------------------------------+
   |  play_yt_music  | |   play_media_player          |
   |  (Chrome open)  | |   (VLC/WMP folder play or    |
   +-----------------+ |   playlist file launch)      |
                       +------------------------------+
```

---

## 3. Implementation Plan (Why, What, & How)

### Phase 1: Tauri Backend commands (`src-tauri/src/lib.rs`)
We will create three custom Tauri commands in Rust to enable system-level operations:
1. `get_detected_players`: Checks if VLC or Windows Media Player exists in common installation paths on Windows and returns a list of detected players.
2. `play_youtube_music`: Automatically finds Google Chrome (checking both system-wide and user-specific Local AppData paths) and launches it with the specified YouTube Music URL. If Chrome is not found, it falls back gracefully to opening the URL via the system's default browser.
3. `play_media_player`: Plays a specific folder or playlist using a chosen media player.
   - If player path is empty, it uses default system execution.
   - If VLC is used, it adds `--random` and `--loop` flags to cleanly shuffle-play.
   - Handles the "General" option by reading the user's localized `%USERPROFILE%\Music` directory.

### Phase 2: Reactive State Settings (`src/store.js`)
We will extend `store.js`'s default settings object to include these configuration settings:
```javascript
settings: {
  // Existing settings...
  breaktimeMusicEnabled: false,
  breaktimeMusicSource: 'youtube_music', // 'youtube_music' | 'media_player'
  youtubeMusicUrl: 'https://music.youtube.com/',
  selectedMediaPlayer: '', // Path to selected media player
  mediaPlayerMode: 'general', // 'general' | 'playlist'
  mediaPlayerPlaylistPath: '', // Path to playlist file or directory
}
```

### Phase 3: Premium UI Configuration (`src/pages/Settings.js`)
We will add a beautiful, highly interactive configuration panel in the Settings page:
- **Breaktime Music Section**: Uses clean HSL custom colors and glowing active states.
- **Dynamic Input Fields**:
  - Toggling music on/off shows/hides settings with smooth animations.
  - Selecting "YouTube Music" shows preset options (Lofi Chill, Alpha Waves, etc.) and a custom URL text input.
  - Selecting "Detected Media Player" queries the Rust backend, displays a dropdown of detected players, and lets the user toggle between "General" (Music Folder) and "Playlist" (file path input).

### Phase 4: Integration with Timer (`src/pages/FocusMode.js`)
We will hook the break music playback into `handleTimerComplete()`:
- When a work session is finished and the app transitions into break mode (`isBreak = true`), we check settings and invoke the corresponding Rust Tauri command to trigger the music player.

---

## 4. Verification Plan

### Automated Checks
- Ensure the project builds perfectly with `npm run build` and `src-tauri` builds without any compilation errors.

### Manual Verification Flow
1. Open the Settings page, toggle on **Breaktime Music**.
2. Select **YouTube Music**, click on a preset (e.g. "Lofi Chill"), and verify the text input updates.
3. Select **Detected Media Player**, check the dropdown to confirm VLC or Windows Media Player is auto-detected.
4. Set the timer to 1 second for testing (or run down the timer) and verify that when focus completes:
   - If YouTube Music: Chrome launches with the correct URL.
   - If Media Player (General): VLC or WMP launches and plays the system Music folder automatically.
