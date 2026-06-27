# Architecture Decision Record: Tauri v2 Packaging

## 1. Context & Why
Zenith is built as a highly responsive PWA. However, the ultimate goal of the "Command Center" is a native desktop experience with system-level integrations (tray icon, global shortcuts, native notifications, filesystem access).
To achieve this without rewriting the application, we will wrap the existing Vite + Vanilla JS frontend inside a Tauri shell.

## 2. What (The Proposal)
We will execute `npx tauri init` with flags configured for our Vite environment:
- App Name: Zenith
- Window Title: Zenith
- Frontend Dist: `../dist`
- Dev URL: `http://localhost:5173`
- Before Build Command: `npm run build`
- Before Dev Command: `npm run dev`

This will generate the `src-tauri` directory containing the Rust backend scaffold and `tauri.conf.json`.

## 3. How (Technical Implementation)
1. Ensure `@tauri-apps/cli` and `@tauri-apps/api` are installed. (Completed)
2. Run `npx tauri init --ci -A Zenith -W Zenith -D ../dist -P http://localhost:5173 --before-build-command "npm run build" --before-dev-command "npm run dev"`.
3. Update `package.json` to include `tauri` scripts (`tauri dev`, `tauri build`).
4. Modify `src-tauri/tauri.conf.json` if needed (e.g., allow specific API access).

## 4. PlantUML Architecture Diagram
```plantuml
@startuml
package "Tauri Application" {
  [Rust Backend (src-tauri)] <--> [Webview (Vite Dist)] : IPC Bridge
  [Webview (Vite Dist)] --> [Local Storage] : State persistence
}
@enduml
```
