# Estudio de Movimiento Corporal

Primera fase: **Mundo Cromado**, una visualización generativa en Three.js con aproximadamente 1.500 esferas cromadas instanciadas, movimiento orgánico y controles en español.

## Requisitos

- Node.js 20.19+ o 22.12+
- npm
- Navegador moderno con WebGL 2

## Instalación y ejecución local

```bash
npm install
npm run dev
```

Abre la dirección local indicada por Vite (habitualmente `http://localhost:5173`). Desde la interfaz puedes ajustar la cantidad de esferas y la intensidad del movimiento, o activar pantalla completa. El navegador requiere una acción del usuario para entrar en pantalla completa.

## Compilación de producción

```bash
npm run build
npm run preview
```

## Estructura de esta fase

- `src/main.ts`: arranque, bucle de animación, redimensionamiento y liberación de recursos.
- `src/visualizacion/EscenaVisual.ts`: escena Three.js, cámara, renderizador, luces y entorno local.
- `src/simulacion-particulas/SimuladorEsferas.ts`: instancias persistentes y movimiento con velocidad, inercia y amortiguación.
- `src/interfaz/InterfazMundoCromado.ts`: controles y pantalla completa.
- `src/interfaz/estilos.css`: presentación adaptable.

El mapa de reflexión se genera localmente con `RoomEnvironment` y `PMREMGenerator`; no se descargan imágenes de entorno ni se requieren servicios, claves o pagos.

Esta fase no incluye cámara, seguimiento corporal, MediaPipe, partículas del cuerpo, audio ni grabación. El material y la escena usan APIs de Three.js y su licencia MIT; el proyecto no distribuye recursos HDRI externos.

## Licencia

El código del proyecto se publica bajo MIT. Three.js está publicado también bajo MIT; consulta el repositorio oficial de Three.js para sus avisos y licencia.
