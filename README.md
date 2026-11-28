# BODY MOTION STUDIO

A browser-based generative art project. The first milestone, **The Chrome World**, is a fullscreen-capable Three.js scene with instanced reflective spheres. Webcam tracking and body interaction are planned for later milestones.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A modern browser with WebGL support

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Use the on-screen controls to adjust sphere quantity and movement intensity, and select **Pantalla completa** to enter fullscreen. Fullscreen requires a user gesture and may be restricted by browser policy.

## Production build

```bash
npm run build
npm run preview
```

## Technology and assets

- Three.js with `InstancedMesh` and physically based materials.
- TypeScript and Vite.
- The reflection environment is generated locally using Three.js's `RoomEnvironment` and `PMREMGenerator`; there are no external environment images, API keys, paid services, or runtime asset downloads.

## Architecture

Rendering, environment/material setup, instance management, motion simulation, and UI are separate modules. Interfaces for future pose landmarks, segmentation, body-relative targets, interaction fields, and collision proxies are reserved, but webcam and MediaPipe features are not included in this milestone.

## License

Project code is released under the MIT License. Three.js is also MIT-licensed. See the upstream Three.js repository for its license and notices.
