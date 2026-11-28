# Estudio de Movimiento Corporal

**Mundo Cromado** es una experiencia visual en Three.js con esferas metálicas instanciadas, un entorno de reflexión generado localmente e interacción opcional mediante manos detectadas desde la webcam.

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

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`. Pulsa **Activar cámara y manos** y concede permiso para habilitar la vista previa y el seguimiento. La primera activación descarga el runtime WASM y el modelo oficial de MediaPipe desde sus CDN públicos; no requiere claves ni servicios de pago.

Controles disponibles: cantidad de esferas, movimiento autónomo, intensidad y radio de interacción, repulsión/atracción y pantalla completa. El seguimiento procesa como máximo aproximadamente 30 cuadros por segundo y detecta hasta dos manos.

## Compilación y vista previa

```bash
npm run build
npm run preview
```

## Arquitectura actual

- `src/main.ts`: composición de módulos y bucle de renderizado.
- `src/camara/ControladorCamara.ts`: permisos, vídeo real de `getUserMedia()` y liberación de pistas.
- `src/seguimiento-corporal/SeguimientoManos.ts`: MediaPipe Hand Landmarker, palma, puntas, suavizado y velocidad.
- `src/simulacion-particulas/SimuladorEsferas.ts`: una `THREE.InstancedMesh` compartida, escalas persistentes, integración amortiguada e interacción de ambas manos.
- `src/visualizacion/EscenaVisual.ts`: escena, cámara, entorno de estudio, PMREM y liberación de recursos.
- `src/interfaz/InterfazMundoCromado.ts` y `src/interfaz/estilos.css`: controles y vista previa reflejada.

El entorno de reflexión usa `RoomEnvironment`, paneles de estudio y `PMREMGenerator`; no descarga HDRI. La cámara no funciona desde HTTP en una IP pública: el sitio debe servirse mediante HTTPS. MediaPipe descarga WASM y el archivo de modelo de sus URLs públicas al activar la cámara.

## Licencias

El código del proyecto y Three.js se distribuyen bajo MIT. MediaPipe Tasks Vision está sujeto a sus términos y licencia publicados por Google. El modelo de mano se sirve desde el repositorio público de modelos de MediaPipe; consulta sus avisos aplicables antes de redistribuirlo localmente.
