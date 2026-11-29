# Estudio de Movimiento Corporal

**Mundo Cromado** es una instalación interactiva en Three.js: la imagen en vivo se integra en un entorno de estudio reflejado por un conjunto compacto de esferas de cromo con colisiones. La cámara y el seguimiento son opcionales; el panel de controles permanece oculto hasta abrir los ajustes.

## Requisitos

- Node.js 20.19+ o 22.12+
- npm
- Navegador moderno con WebGL 2 y acceso a cámara
- HTTPS para cámara en despliegues; `localhost` se considera contexto seguro durante el desarrollo

## Instalación y ejecución

```bash
npm install
npm run dev
```

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`. Abre los ajustes con el botón flotante, pulsa **Activar cámara y seguimiento** y concede permiso. El vídeo en vivo se compone detrás de las esferas; el seguimiento de manos y brazos permanece invisible y sirve como controlador de movimiento. La primera activación descarga el runtime WASM y los modelos oficiales de manos y pose de MediaPipe desde sus CDN públicos; no requiere claves ni servicios de pago.

Los ajustes controlan la cantidad de esferas (8–36), el movimiento autónomo, la intensidad y el radio de interacción, la repulsión/atracción y la pantalla completa. Pulsa Escape o el botón de cerrar para volver a la escena. El seguimiento detecta hasta dos manos y una pose corporal; sus movimientos impulsan las esferas. Las colisiones 3D transfieren impulso entre las esferas.

## Compilación y vista previa

```bash
npm run build
npm run preview
```

## Arquitectura

- `src/main.ts`: composición de módulos y bucle de renderizado.
- `src/camara/ControladorCamara.ts`: permisos, vídeo real de `getUserMedia()` y liberación de pistas.
- `src/seguimiento-corporal/SeguimientoManos.ts`: MediaPipe Hand y Pose Landmarkers, puntos reflejados, suavizado ligero y velocidades.
- `src/simulacion-particulas/SimuladorEsferas.ts`: `THREE.InstancedMesh`, fuerzas de manos y cuerpo, integración amortiguada y colisiones esféricas con transferencia de impulso.
- `src/visualizacion/EscenaVisual.ts`: cámara, textura de vídeo en vivo, entorno de estudio PMREM e iluminación para las reflexiones cromadas.
- `src/interfaz/InterfazMundoCromado.ts` y `src/interfaz/estilos.css`: ajustes ocultos de inicio, accesibles desde el botón flotante.

El material metálico usa `RoomEnvironment`, paneles de estudio y `PMREMGenerator`; no descarga HDRI. La cámara no funciona desde HTTP en una IP pública: el sitio debe servirse mediante HTTPS. MediaPipe descarga WASM y los modelos de manos y pose desde sus URLs públicas al activar la cámara.

## Licencias

El código del proyecto y Three.js se distribuyen bajo MIT. MediaPipe Tasks Vision está sujeto a sus términos y licencia publicados por Google. Los modelos de mano y pose se sirven desde el repositorio público de modelos de MediaPipe; consulta sus avisos aplicables antes de redistribuirlos localmente.
