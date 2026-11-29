import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export class EscenaVisual {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  readonly renderizador: THREE.WebGLRenderer;
  private readonly generadorEntorno: THREE.PMREMGenerator;
  private readonly entornoHabitacion: RoomEnvironment;
  private readonly objetivoEntorno: THREE.WebGLRenderTarget;
  private readonly planoVideo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly texturaVideo: THREE.VideoTexture;
  private readonly video: HTMLVideoElement;
  private readonly dimensionesMundo = { ancho: 0, alto: 0 };
  private readonly zComposicion = -1.5;
  private readonly ajustarEncuadrePorMetadata = (): void => this.ajustarEncuadreVideo(this.camara.aspect);

  constructor(lienzo: HTMLCanvasElement, video: HTMLVideoElement) {
    this.video = video;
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
    const luzAzul = new THREE.DirectionalLight(0x91a9c5, 0.45);
    luzAzul.position.set(-7, 1, 4);
    this.escena.add(luzAzul);
    this.escena.add(new THREE.HemisphereLight(0xd5e7f8, 0x080a0e, 0.28));

    this.texturaVideo = new THREE.VideoTexture(video);
    this.texturaVideo.colorSpace = THREE.SRGBColorSpace;
    this.texturaVideo.minFilter = THREE.LinearFilter;
    this.texturaVideo.magFilter = THREE.LinearFilter;
    this.texturaVideo.generateMipmaps = false;
    const materialVideo = new THREE.MeshBasicMaterial({
      map: this.texturaVideo,
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      toneMapped: false,
    });
    this.planoVideo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), materialVideo);
    this.planoVideo.position.z = this.zComposicion;
    this.planoVideo.scale.x = -1;
    this.planoVideo.visible = false;
    this.escena.add(this.planoVideo);
    this.video.addEventListener('loadedmetadata', this.ajustarEncuadrePorMetadata);
    this.redimensionar();
  }

  private agregarPanelesDeEstudio(): void {
    const paneles: Array<{ posicion: [number, number, number]; escala: [number, number, number]; color: number; intensidad: number }> = [
      { posicion: [-8, 3, 1], escala: [0.18, 8, 3], color: 0xe7edf2, intensidad: 7 },
      { posicion: [8, 2, -1], escala: [0.2, 7, 4], color: 0xa9bad0, intensidad: 5 },
      { posicion: [0, 8, -3], escala: [7, 0.12, 3], color: 0xffffff, intensidad: 8 },
      { posicion: [-2, -7, -2], escala: [5, 0.12, 2], color: 0xc3cfdb, intensidad: 4 },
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
    const dimensiones = this.obtenerDimensionesMundo();
    this.planoVideo.scale.set(-dimensiones.ancho, dimensiones.alto, 1);
    this.ajustarEncuadreVideo(ancho / alto);
  }

  establecerVideoActivo(activo: boolean): void {
    this.planoVideo.visible = activo;
    if (activo && this.video.paused) void this.video.play().catch(() => undefined);
  }

  private ajustarEncuadreVideo(aspectoVista: number): void {
    const aspectoVideo = this.video.videoWidth > 0 && this.video.videoHeight > 0
      ? this.video.videoWidth / this.video.videoHeight
      : 4 / 3;
    let escalaX = 1;
    let escalaY = 1;
    if (aspectoVista > aspectoVideo) escalaY = aspectoVideo / aspectoVista;
    else escalaX = aspectoVista / aspectoVideo;
    this.texturaVideo.repeat.set(escalaX, escalaY);
    this.texturaVideo.offset.set((1 - escalaX) / 2, (1 - escalaY) / 2);
    this.texturaVideo.needsUpdate = true;
  }

  obtenerDimensionesMundo(): { ancho: number; alto: number } {
    const alto = 2 * this.camara.position.z * Math.tan(THREE.MathUtils.degToRad(this.camara.fov / 2));
    this.dimensionesMundo.ancho = alto * this.camara.aspect;
    this.dimensionesMundo.alto = alto;
    return this.dimensionesMundo;
  }

  visualizar(): void {
    if (this.planoVideo.visible && this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      this.texturaVideo.needsUpdate = true;
    }
    this.renderizador.render(this.escena, this.camara);
  }

  liberar(): void {
    this.escena.environment = null;
    this.video.removeEventListener('loadedmetadata', this.ajustarEncuadrePorMetadata);
    this.escena.remove(this.planoVideo);
    this.texturaVideo.dispose();
    this.planoVideo.geometry.dispose();
    this.planoVideo.material.dispose();
    this.objetivoEntorno.dispose();
    this.generadorEntorno.dispose();
    this.entornoHabitacion.dispose();
    this.renderizador.dispose();
  }
}
