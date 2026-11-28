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
    this.renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderizador.outputColorSpace = THREE.SRGBColorSpace;
    this.renderizador.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderizador.toneMappingExposure = 1.18;
    this.camara.position.set(0, 0, 13);
    this.escena.background = new THREE.Color(0x030508);
    this.escena.fog = new THREE.FogExp2(0x030508, 0.009);

    this.generadorEntorno = new THREE.PMREMGenerator(this.renderizador);
    this.entornoHabitacion = new RoomEnvironment();
    this.agregarPanelesDeEstudio();
    this.objetivoEntorno = this.generadorEntorno.fromScene(this.entornoHabitacion, 0.04);
    this.escena.environment = this.objetivoEntorno.texture;

    const luzPrincipal = new THREE.DirectionalLight(0xeaf4ff, 1.6);
    luzPrincipal.position.set(4, 7, 9);
    this.escena.add(luzPrincipal);
    const luzAzul = new THREE.DirectionalLight(0x5987c8, 0.65);
    luzAzul.position.set(-7, 1, 4);
    this.escena.add(luzAzul);
    this.escena.add(new THREE.HemisphereLight(0xd5e7f8, 0x080a0e, 0.28));
    this.redimensionar();
  }

  private agregarPanelesDeEstudio(): void {
    const paneles: Array<{ posicion: [number, number, number]; escala: [number, number, number]; color: number; intensidad: number }> = [
      { posicion: [-8, 3, 1], escala: [0.18, 8, 3], color: 0xdcecff, intensidad: 7 },
      { posicion: [8, 2, -1], escala: [0.2, 7, 4], color: 0x8db8ff, intensidad: 5 },
      { posicion: [0, 8, -3], escala: [7, 0.12, 3], color: 0xffffff, intensidad: 8 },
      { posicion: [-2, -7, -2], escala: [5, 0.12, 2], color: 0xa9d7ff, intensidad: 4 },
      { posicion: [0, 0, -9], escala: [8, 6, 0.12], color: 0x070b12, intensidad: 0 },
    ];
    const geometria = new THREE.BoxGeometry(1, 1, 1);
    for (const panel of paneles) {
      const material = panel.intensidad > 0
        ? new THREE.MeshBasicMaterial({ color: panel.color, toneMapped: false })
        : new THREE.MeshStandardMaterial({ color: panel.color, roughness: 1, metalness: 0 });
      const malla = new THREE.Mesh(geometria, material);
      malla.position.set(...panel.posicion);
      malla.scale.set(...panel.escala);
      this.entornoHabitacion.add(malla);
    }
  }

  redimensionar(): void {
    const ancho = Math.max(window.innerWidth, 1);
    const alto = Math.max(window.innerHeight, 1);
    this.camara.aspect = ancho / alto;
    this.camara.updateProjectionMatrix();
    this.renderizador.setSize(ancho, alto, false);
  }

  obtenerDimensionesMundo(): { ancho: number; alto: number } {
    const alto = 2 * this.camara.position.z * Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    return { ancho: alto * this.camara.aspect, alto };
  }

  visualizar(): void {
    this.renderizador.render(this.escena, this.camara);
  }

  liberar(): void {
    this.escena.environment = null;
    // La textura es propiedad del WebGLRenderTarget y se libera con él.
    this.objetivoEntorno.dispose();
    this.generadorEntorno.dispose();
    this.entornoHabitacion.dispose();
    this.renderizador.dispose();
  }
}
