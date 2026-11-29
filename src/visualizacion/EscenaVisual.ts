import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ManoDetectada, PuntoCuerpo } from '../simulacion-particulas/SimuladorEsferas';

export class EscenaVisual {
  readonly escena = new THREE.Scene();
  readonly camara = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  readonly renderizador: THREE.WebGLRenderer;
  private readonly generadorEntorno: THREE.PMREMGenerator;
  private readonly entornoHabitacion: RoomEnvironment;
  private readonly objetivoEntorno: THREE.WebGLRenderTarget;
  private readonly planoVideo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly texturaVideo: THREE.VideoTexture;
  private readonly lineasCuerpo: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private readonly lineasManos: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private readonly posicionesCuerpo: THREE.BufferAttribute;
  private readonly posicionesManos: THREE.BufferAttribute;
  private readonly luzDinamicaA: THREE.PointLight;
  private readonly luzDinamicaB: THREE.PointLight;
  private readonly zComposicion = -1.5;
  private readonly dimensionesMundo = { ancho: 0, alto: 0 };
  private readonly conexionesCuerpo = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24], [23, 25], [25, 27],
    [24, 26], [26, 28], [27, 29], [29, 31], [28, 30], [30, 32],
  ] as const;
  private readonly conexionesMano = [
    [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7],
    [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13],
    [13, 14], [14, 15], [15, 16], [13, 17], [17, 18],
    [18, 19], [19, 20], [0, 17],
  ] as const;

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
    this.luzDinamicaA = new THREE.PointLight(0x9bdcff, 54, 28, 2);
    this.luzDinamicaB = new THREE.PointLight(0xffc98d, 42, 24, 2);
    this.escena.add(this.luzDinamicaA, this.luzDinamicaB);

    this.texturaVideo = new THREE.VideoTexture(document.createElement('video'));
    this.texturaVideo.colorSpace = THREE.SRGBColorSpace;
    this.texturaVideo.minFilter = THREE.LinearFilter;
    this.texturaVideo.magFilter = THREE.LinearFilter;
    this.texturaVideo.generateMipmaps = false;
    const materialVideo = new THREE.MeshBasicMaterial({
      map: this.texturaVideo,
      color: 0xc8d7e5,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      toneMapped: false,
    });
    this.planoVideo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), materialVideo);
    this.planoVideo.position.z = this.zComposicion;
    this.planoVideo.scale.x = -1;
    this.planoVideo.visible = false;
    this.escena.add(this.planoVideo);

    this.posicionesCuerpo = new THREE.BufferAttribute(new Float32Array(this.conexionesCuerpo.length * 6), 3);
    const geometriaCuerpo = new THREE.BufferGeometry();
    geometriaCuerpo.setAttribute('position', this.posicionesCuerpo);
    this.lineasCuerpo = new THREE.LineSegments(geometriaCuerpo, new THREE.LineBasicMaterial({
      color: 0x8be4ff,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }));
    this.lineasCuerpo.position.z = this.zComposicion + 0.025;
    this.lineasCuerpo.frustumCulled = false;
    this.escena.add(this.lineasCuerpo);

    this.posicionesManos = new THREE.BufferAttribute(new Float32Array(this.conexionesMano.length * 6 * 2), 3);
    const geometriaManos = new THREE.BufferGeometry();
    geometriaManos.setAttribute('position', this.posicionesManos);
    this.lineasManos = new THREE.LineSegments(geometriaManos, new THREE.LineBasicMaterial({
      color: 0xc8f4ff,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }));
    this.lineasManos.position.z = this.zComposicion + 0.055;
    this.lineasManos.frustumCulled = false;
    this.escena.add(this.lineasManos);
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
    const dimensiones = this.obtenerDimensionesMundo();
    this.planoVideo.scale.set(-dimensiones.ancho, dimensiones.alto, 1);
    this.ajustarEncuadreVideo(ancho / alto);
  }

  vincularVideo(video: HTMLVideoElement): void {
    this.texturaVideo.image = video;
    this.texturaVideo.needsUpdate = true;
  }

  establecerVideoActivo(activo: boolean): void {
    this.planoVideo.visible = activo;
  }

  establecerCuerpo(puntos: readonly PuntoCuerpo[]): void {
    const dimensiones = this.obtenerDimensionesMundo();
    const textura = this.texturaVideo;
    const escalaX = textura.repeat.x || 1;
    const escalaY = textura.repeat.y || 1;
    const desplazamientoX = textura.offset.x;
    const desplazamientoY = textura.offset.y;
    for (let indice = 0; indice < this.conexionesCuerpo.length; indice += 1) {
      const [desde, hasta] = this.conexionesCuerpo[indice];
      this.escribirPuntoCuerpo(this.posicionesCuerpo, indice * 2, puntos[desde], dimensiones, escalaX, escalaY, desplazamientoX, desplazamientoY);
      this.escribirPuntoCuerpo(this.posicionesCuerpo, indice * 2 + 1, puntos[hasta], dimensiones, escalaX, escalaY, desplazamientoX, desplazamientoY);
    }
    this.posicionesCuerpo.needsUpdate = true;
  }

  establecerManos(manos: readonly ManoDetectada[]): void {
    const dimensiones = this.obtenerDimensionesMundo();
    const textura = this.texturaVideo;
    const escalaX = textura.repeat.x || 1;
    const escalaY = textura.repeat.y || 1;
    const desplazamientoX = textura.offset.x;
    const desplazamientoY = textura.offset.y;
    this.posicionesManos.array.fill(-100);
    for (let mano = 0; mano < 2; mano += 1) {
      const puntos = manos[mano]?.puntos;
      if (!puntos || puntos.length < 21) continue;
      for (let indice = 0; indice < this.conexionesMano.length; indice += 1) {
        const [desde, hasta] = this.conexionesMano[indice];
        const segmento = (mano * this.conexionesMano.length + indice) * 2;
        this.escribirPuntoMano(this.posicionesManos, segmento, puntos[desde], dimensiones, escalaX, escalaY, desplazamientoX, desplazamientoY);
        this.escribirPuntoMano(this.posicionesManos, segmento + 1, puntos[hasta], dimensiones, escalaX, escalaY, desplazamientoX, desplazamientoY);
      }
    }
    this.posicionesManos.needsUpdate = true;
  }

  private escribirPuntoCuerpo(
    atributo: THREE.BufferAttribute,
    indice: number,
    punto: PuntoCuerpo | undefined,
    dimensiones: { ancho: number; alto: number },
    escalaX: number,
    escalaY: number,
    desplazamientoX: number,
    desplazamientoY: number,
  ): void {
    if (!punto || punto.confianza < 0.45) {
      atributo.setXYZ(indice, -100, -100, 0);
      return;
    }
    const x = (punto.x - desplazamientoX) / escalaX;
    const y = (punto.y - desplazamientoY) / escalaY;
    atributo.setXYZ(indice, (x - 0.5) * dimensiones.ancho, (0.5 - y) * dimensiones.alto, 0);
  }

  private escribirPuntoMano(
    atributo: THREE.BufferAttribute,
    indice: number,
    punto: { x: number; y: number },
    dimensiones: { ancho: number; alto: number },
    escalaX: number,
    escalaY: number,
    desplazamientoX: number,
    desplazamientoY: number,
  ): void {
    const x = (punto.x - desplazamientoX) / escalaX;
    const y = (punto.y - desplazamientoY) / escalaY;
    atributo.setXYZ(indice, (x - 0.5) * dimensiones.ancho, (0.5 - y) * dimensiones.alto, 0);
  }

  private ajustarEncuadreVideo(aspectoVista: number): void {
    const video = this.texturaVideo.image as HTMLVideoElement;
    const aspectoVideo = video.videoWidth > 0 && video.videoHeight > 0
      ? video.videoWidth / video.videoHeight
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

  visualizar(tiempo = 0): void {
    this.luzDinamicaA.position.set(Math.sin(tiempo * 0.42) * 7, Math.cos(tiempo * 0.31) * 4, 5);
    this.luzDinamicaB.position.set(Math.cos(tiempo * 0.36) * 6, Math.sin(tiempo * 0.29) * 4, -2);
    this.luzDinamicaA.intensity = 48 + Math.sin(tiempo * 0.7) * 8;
    this.luzDinamicaB.intensity = 38 + Math.cos(tiempo * 0.54) * 6;
    this.renderizador.render(this.escena, this.camara);
  }

  liberar(): void {
    this.escena.environment = null;
    this.escena.remove(this.planoVideo, this.lineasCuerpo, this.lineasManos);
    this.texturaVideo.dispose();
    this.planoVideo.geometry.dispose();
    this.planoVideo.material.dispose();
    this.lineasCuerpo.geometry.dispose();
    this.lineasCuerpo.material.dispose();
    this.lineasManos.geometry.dispose();
    this.lineasManos.material.dispose();
    // La textura es propiedad del WebGLRenderTarget y se libera con él.
    this.objetivoEntorno.dispose();
    this.generadorEntorno.dispose();
    this.entornoHabitacion.dispose();
    this.renderizador.dispose();
  }
}
