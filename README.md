# Taufiek Maulana — A Journey Through What I Build

Interactive 3D portfolio website built like a claymation miniature floating planet in outer space, with a Dual-Path **Direct Portfolio** view for fast recruiter scanning.

## Tech Stack
- **Frontend:** Vite + React 18 + TypeScript + Tailwind CSS + Zustand
- **3D Engine:** Three.js + React Three Fiber + `@react-three/drei`
- **Post-Processing:** `@react-three/postprocessing` (`N8AO` ambient occlusion, `Bloom`, `Vignette`) + procedural `<Environment>` reflections + `High FX / Smooth` HUD toggle
- **3D Asset Pipeline:** Tripo `ufo-rover.glb` loaded via `useGLTF` + Three.js `MeshoptDecoder`
- **Procedural Craft:** Tangent-space RGB Normal Maps, PBR canvas textures, 360° GLSL nebula & Milky Way sky, aurora halo rings, spiral galaxy, ringed gas giant, asteroids, and shooting stars

## Run Locally
```powershell
npm.cmd install
npm.cmd run dev
```
Open `http://127.0.0.1:5173`.

## Build Production
```powershell
npm.cmd run build
```

## Customize Personal Data & Screenshots
Edit a single file: **`src/data/portfolioData.ts`**
- **Contact & CV:** Update `DESIGNER_PROFILE.contact.email`, `cvUrl` (e.g., `/cv-taufiek-maulana.pdf` placed in `public/`), and `links` (LinkedIn, Behance, Dribbble).
- **Real Project Screenshots:** Place PNG/JPG images inside `public/projects/` and list them under `PROJECTS.<id>.screenshotUrls`. When empty, each Case Study drawer displays a crisp schematic UX wireframe preview.
- **Swap 3D Models:** Place additional `.glb` models in `public/models/` (meshopt/Draco supported) and mount them inside the corresponding component in `src/components/scene/zones/`.

## Controls
- **Desktop:** `W/A/S/D` or Arrow keys to pilot · `Shift` boost · Click + Drag to orbit camera · Scroll to zoom · Click any zone or **Map** to auto-fly.
- **Mobile / Tablet:** Virtual thumb joystick + Boost button (bottom-left) · 1-finger drag to orbit · 2-finger pinch to zoom.

## Deploy to Vercel
Includes `vercel.json` with SPA rewrites and immutable cache headers for `/models/` and `/assets/`.
1. Push this folder to a GitHub repository and import it on Vercel (framework preset: **Vite**), **or**
2. Run `npx.cmd vercel` directly from this project directory.
