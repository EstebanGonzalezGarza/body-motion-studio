import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class EscenaVisual {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  readonly renderizador: THREE.WebGLRenderer;
  private readonly generadorEntorno: THREE.PMREMGenerator;
  private readonly entornoHabitacion: RoomEnvironment;
  private readonly objetivoEntorno: THREE.WebGLRenderTarget;

  constructor(lienzo: HTMLCanvasElement) {
    this.renderizador = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    this.renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderizador.outputColorSpace = THREE.SRGBColorSpace;
    this.renderizador.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderizador.toneMappingExposure = 1.15;
    this.camara.position.set(0, 0, 13);
    this.escena.background = new THREE.Color(0x05070a);
    this.escena.fog = new THREE.FogExp2(0x05070a, 0.012);

    this.generadorEntorno = new THREE.PMREMGenerator(this.renderizador);
    this.entornoHabitacion = new RoomEnvironment();
    this.objetivoEntorno = this.generadorEntorno.fromScene(this.entornoHabitacion, 0.04);
    this.escena.environment = this.objetivoEntorno.texture;

    const luzPrincipal = new THREE.DirectionalLight(0xeaf4ff, 2.4);
    luzPrincipal.position.set(4, 7, 9);
    this.escena.add(luzPrincipal);
    const luzAzul = new THREE.DirectionalLight(0x8dbaff, 1.3);
    luzAzul.position.set(-7, 1, 4);
    this.escena.add(luzAzul);
    this.escena.add(new THREE.HemisphereLight(0xc8d7e9, 0x10131a, 0.55));
    this.redimensionar();
  }

  redimensionar(): void {
    const ancho = window.innerWidth;
    const alto = Math.max(window.innerHeight, 1);
    this.camara.aspect = ancho / alto;
    this.camara.updateProjectionMatrix();
    this.renderizador.setSize(ancho, alto, false);
  }

  visualizar(): void {
    this.renderizador.render(this.escena, this.camara);
  }

  liberar(): void {
    this.escena.environment = null;
    this.objetivoEntorno.texture.dispose();
    this.objetivoEntorno.dispose();
    this.generadorEntorno.dispose();
    // En la versión declarada (Three.js 0.180.x), RoomEnvironment implementa
    // dispose() y libera sus geometrías y materiales internos.
    this.entornoHabitacion.dispose();
    this.renderizador.dispose();
  }
}
