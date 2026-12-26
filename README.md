# SK Music Pro

A mobile-friendly online + offline music player PWA built with HTML, CSS and JavaScript.

## Features
- Add audio files from your device. They are stored in IndexedDB for offline playback.
- Add a direct audio file URL to stream online.
- Use **Save** to fetch an eligible direct audio URL and store it for offline playback.
- Search, favorites, recent additions, playback controls and volume.
- App shell is cached by a service worker for repeat visits.

## Important limitations
- This app does not download or extract music from YouTube, Spotify, or other protected streaming services.
- For URL-based offline saving, the audio host must allow cross-origin requests (CORS) and provide the actual audio file. Login-protected, DRM-protected, or stream-manifest URLs are not supported.
- The first time you visit the hosted app, internet is required to load it. After the service worker has installed, the app shell can open offline.
- Audio saved in IndexedDB is stored in this browser on this device. Clearing site data, using private browsing, or uninstalling/clearing browser storage can remove it. Keep your original audio files as backup.
- Background playback and install-to-home-screen behavior depend on the browser and device.

## Run locally
Serve this folder from a local web server (service workers require HTTPS or localhost). Opening `index.html` directly with `file://` will not enable the PWA offline shell.

## Publish on GitHub Pages
1. Create a public GitHub repository.
2. Upload all files in this folder to the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment choose **Deploy from a branch**.
5. Select `main` and `/(root)`, then Save.
6. Open the Pages URL in Chrome on Android. Wait for it to finish loading once.
7. Chrome menu → **Add to Home screen** (or **Install app**, if shown).

## Use
- Tap **Add music** and choose audio files for immediate offline availability.
- Or enter a direct audio file URL, add it, play it online, then tap **Save** in its row to store it offline.
