
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface EntornoVisualOpciones {
  lienzo: HTMLCanvasElement;
}

export class EscenaTridimensional {
  public readonly lienzo: HTMLCanvasElement;
  public readonly renderizador: THREE.WebGLRenderer;
  public readonly camara: THREE.PerspectiveCamera;
  public readonly escena: THREE.Scene;

  private readonly generadorPMREM: THREE.PMREMGenerator;
  private readonly entornoHabitacion: RoomEnvironment;
  private readonly objetivoEntorno: THREE.WebGLRenderTarget;

  constructor(opciones: EntornoVisualOpciones) {
    this.lienzo = opciones.lienzo;

    this.renderizador = new THREE.WebGLRenderer({
      canvas: this.lienzo,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    this.renderizador.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderizador.outputColorSpace = THREE.SRGBColorSpace;
    this.renderizador.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderizador.toneMappingExposure = 1.05;

    this.camara = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
    this.camara.position.set(0, 0, 11);

    this.escena = new THREE.Scene();
    this.escena.background = new THREE.Color(0x05070b);
    this.escena.fog = new THREE.FogExp2(0x05070b, 0.018);

    this.generadorPMREM = new THREE.PMREMGenerator(this.renderizador);
    this.entornoHabitacion = new RoomEnvironment();

    this.objetivoEntorno = this.generadorPMREM.fromScene(
      this.entornoHabitacion,
      0.04
    );

    this.escena.environment = this.objetivoEntorno.texture;

    this.configurarIluminacion();
    this.redimensionar();
  }

  private configurarIluminacion(): void {
    const luzCentral = new THREE.DirectionalLight(0xf5fbff, 3.2);
    luzCentral.position.set(3, 6, 8);
    this.escena.add(luzCentral);

    const luzAzul = new THREE.DirectionalLight(0x76a8ff, 1.35);
    luzAzul.position.set(-7, -2, 5);
    this.escena.add(luzAzul);

    const luzSuave = new THREE.HemisphereLight(
      0xddeeff,
      0x080a10,
      0.45
    );
    this.escena.add(luzSuave);
  }

  public redimensionar(): void {
    const ancho = window.innerWidth;
    const alto = Math.max(window.innerHeight, 1);

    this.camara.aspect = ancho / alto;
    this.camara.updateProjectionMatrix();

    this.renderizador.setSize(ancho, alto, false);
  }

  public visualizar(): void {
    this.renderizador.render(this.escena, this.camara);
  }

  public liberar(): void {
    this.escena.environment = null;

    this.objetivoEntorno.dispose();
    this.generadorPMREM.dispose();
    this.entornoHabitacion.dispose();
    this.renderizador.dispose();
  }
}

