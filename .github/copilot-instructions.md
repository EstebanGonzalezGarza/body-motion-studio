# Instructions

## Project summary

- This is a Spanish-named, client-only interactive 3D experience built with TypeScript, Vite, Three.js, and MediaPipe Tasks Vision.
- The active entry point is `src/main.ts`. It composes the camera controller, body tracking, visualization, particle simulation, and settings UI.
- Do not introduce a backend or server-side framework; camera and model features run in the browser.

## Architecture

- Keep module boundaries aligned with the existing folders:
  - `src/camara/`: browser camera access and `getUserMedia()` lifecycle.
  - `src/seguimiento-corporal/`: MediaPipe hand and pose detection, smoothing, mirroring, and tracking callbacks.
  - `src/simulacion-particulas/`: sphere data, forces, spatial-grid collisions, and Three.js instancing.
  - `src/visualizacion/`: Three.js scene, renderer, environment, video plane, skeleton lines, and screen/world mapping.
  - `src/interfaz/`: DOM controls, accessibility state, and settings.
- Keep `src/main.ts` as composition and lifecycle code. Add behavior to the responsible module instead of growing `main.ts`.
- The repository contains older, alternate modules such as `ControladorEsferas.ts`, `EscenaTridimensional.ts`, and `InterfazEstudio.ts`. Before changing or removing them, verify whether they are still referenced; the README and active entry point describe the current modules.
- Preserve the existing Spanish identifiers and UI copy unless the task explicitly requires a language or naming migration.

## TypeScript and code style

- Use strict, idiomatic TypeScript and preserve `strict` and `verbatimModuleSyntax` behavior.
- Use `import type` for type-only imports.
- Reuse existing callback interfaces and readonly arrays at module boundaries.
- Keep browser/DOM work out of the simulation and Three.js scene classes unless the module already owns that integration.
- Add explicit cleanup for event listeners, animation frames, MediaStreams, MediaPipe landmarkers, Three.js geometry, materials, textures, render targets, and PMREM resources.
- Avoid allocations and per-frame object creation in hot paths such as the particle integration and collision loops. Preserve the instancing, spatial-grid, and existing buffer-update patterns.
- Prefer bounded numeric inputs and `THREE.MathUtils.clamp()` for public controls that affect quantities or forces.
- Do not add dependencies for functionality that can be implemented with the existing Three.js, MediaPipe, DOM, or Web API APIs.

## UI and browser behavior

- Keep the settings panel initially hidden and preserve keyboard/focus behavior, including Escape and visible focus styles.
- Keep camera controls usable with a one-button camera lifecycle and a clear status message.
- Preserve mirrored video and landmark coordinates because the tracking, visualization, and simulation currently use the mirrored coordinate system consistently.
- Camera activation requires secure browser context: `localhost` or HTTPS. Handle permission, missing-device, busy-device, and unsupported-browser errors with actionable Spanish messages.
- MediaPipe WASM and model assets may load from public CDNs when tracking starts. Preserve GPU-first initialization with a CPU fallback and avoid automatic network/download behavior outside that user-initiated flow.
- Preserve responsive behavior, reduced window sizing, fullscreen controls, and WebGL/pixel-ratio safeguards.

## Validation

- Run `npm run build` after code changes. It runs `tsc -b` and a Vite production build.
- For changes to browser-only behavior, also run `npm run dev` and manually verify the relevant flow in a modern browser.
- Camera or landmark changes require an HTTPS deployment or `localhost` and, where applicable, camera permission.
- There is currently no test runner or test script. Do not claim tests pass unless a test command is actually added and executed.
- Before finishing, verify resource disposal and the relevant lifecycle: activate/deactivate camera, tracking start/stop, resize, fullscreen, and page unload.

## Deployment

- Preserve the Vite `base: '/body-motion-studio/'` setting and the repository's GitHub Pages workflow.
- Put deployable output only in `dist/`; do not edit generated files by hand.
- The Node.js version used by CI is 22. Keep dependency and package changes compatible with it and the README's Node 20.19+/22.12+ requirements.
