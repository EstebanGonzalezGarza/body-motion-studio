import './interfaz/estilos.css';
import * as THREE from 'three';
import { EscenaVisual } from './visualizacion/EscenaVisual';
import { SimuladorEsferas } from './simulacion-particulas/SimuladorEsferas';
import { InterfazMundoCromado } from './interfaz/InterfazMundoCromado';

const lienzo = document.querySelector<HTMLCanvasElement>('#escena');
if (!lienzo) throw new Error('No se encontró el lienzo principal.');

const escena = new EscenaVisual(lienzo);
const simulador = new SimuladorEsferas(1500, 0.7);
escena.escena.add(simulador.malla);
const interfaz = new InterfazMundoCromado(
  { cantidadEsferas: 1500, intensidadMovimiento: 0.7 },
  (configuracion) => {
    simulador.establecerCantidad(configuracion.cantidadEsferas);
    simulador.establecerIntensidad(configuracion.intensidadMovimiento);
  },
);

const reloj = new THREE.Clock();
let animacionActiva = true;
function animar(): void {
  if (!animacionActiva) return;
  requestAnimationFrame(animar);
  const delta = Math.min(reloj.getDelta(), 0.05);
  simulador.actualizar(delta, reloj.elapsedTime);
  escena.visualizar();
}

const alRedimensionar = (): void => escena.redimensionar();
window.addEventListener('resize', alRedimensionar);
animar();

window.addEventListener('beforeunload', () => {
  animacionActiva = false;
  window.removeEventListener('resize', alRedimensionar);
  interfaz.liberar();
  escena.escena.remove(simulador.malla);
  simulador.liberar();
  escena.liberar();
});
