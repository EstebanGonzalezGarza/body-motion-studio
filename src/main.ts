import './interfaz/estilos.css';
import * as THREE from 'three';
import { ControladorCamara } from './camara/ControladorCamara';
import { SeguimientoManos } from './seguimiento-corporal/SeguimientoManos';
import { EscenaVisual } from './visualizacion/EscenaVisual';
import { SimuladorEsferas } from './simulacion-particulas/SimuladorEsferas';
import { InterfazMundoCromado } from './interfaz/InterfazMundoCromado';

const lienzo = document.querySelector<HTMLCanvasElement>('#escena');
if (!lienzo) throw new Error('No se encontró el lienzo principal.');

const escena = new EscenaVisual(lienzo);
const simulador = new SimuladorEsferas(1500, 0.7);
escena.escena.add(simulador.malla);
const interfaz = new InterfazMundoCromado(
  { cantidadEsferas: 1500, intensidadMovimiento: 0.7, intensidadInteraccion: 1, radioInfluencia: 0.19, modoInteraccion: 'repulsion' },
  (configuracion) => {
    simulador.establecerCantidad(configuracion.cantidadEsferas);
    simulador.establecerIntensidad(configuracion.intensidadMovimiento);
    simulador.establecerInteraccion(configuracion.intensidadInteraccion, configuracion.radioInfluencia, configuracion.modoInteraccion);
  },
  () => void alternarCamara(),
);
escena.vincularVideo(interfaz.video);

const camara = new ControladorCamara(interfaz.video, (mensaje) => interfaz.establecerEstado(mensaje));
const seguimiento = new SeguimientoManos(
  interfaz.video,
  (manos) => {
    simulador.establecerManos(manos);
    escena.establecerManos(manos);
    interfaz.establecerCantidadManos(manos.length);
  },
  (puntos) => {
    simulador.establecerCuerpo(puntos);
    escena.establecerCuerpo(puntos);
  },
  (mensaje) => interfaz.establecerEstado(mensaje),
);

async function alternarCamara(): Promise<void> {
  if (camara.activa) {
    seguimiento.detener();
    camara.detener();
    interfaz.establecerCamaraActiva(false);
    escena.establecerVideoActivo(false);
    return;
  }
  try {
    await camara.activar();
    interfaz.establecerCamaraActiva(true);
    escena.establecerVideoActivo(true);
    await seguimiento.iniciar();
  } catch (error) {
    seguimiento.detener();
    camara.detener();
    interfaz.establecerCamaraActiva(false);
    escena.establecerVideoActivo(false);
    interfaz.establecerEstado(error instanceof Error ? error.message : 'No se pudo activar la cámara.');
  }
}

const reloj = new THREE.Clock();
let animacionActiva = true;
function animar(): void {
  if (!animacionActiva) return;
  requestAnimationFrame(animar);
  const delta = Math.min(reloj.getDelta(), 0.05);
  const dimensiones = escena.obtenerDimensionesMundo();
  simulador.establecerDimensionesMundo(dimensiones.ancho, dimensiones.alto);
  simulador.actualizar(delta, reloj.elapsedTime);
  escena.visualizar(reloj.elapsedTime);
}

const alRedimensionar = (): void => escena.redimensionar();
window.addEventListener('resize', alRedimensionar);
animar();

window.addEventListener('beforeunload', () => {
  animacionActiva = false;
  window.removeEventListener('resize', alRedimensionar);
  seguimiento.detener();
  camara.detener();
  interfaz.liberar();
  escena.escena.remove(simulador.malla);
  simulador.liberar();
  escena.liberar();
});
