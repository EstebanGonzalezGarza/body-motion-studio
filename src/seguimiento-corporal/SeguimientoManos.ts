import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { ManoDetectada } from '../simulacion-particulas/SimuladorEsferas';

interface RegistroMano {
  identificador: string;
  lado: string;
  x: number;
  y: number;
  anteriorX: number;
  anteriorY: number;
  velocidadX: number;
  velocidadY: number;
  confianza: number;
  ultimaDeteccion: number;
  puntas: Array<{ x: number; y: number }>;
}

export class SeguimientoManos {
  private detector: HandLandmarker | null = null;
  private cuadroAnimacion = 0;
  private ultimoTiempoVideo = -1;
  private ultimaInferencia = 0;
  private marcaTiempoInferencia = 0;
  private registros: RegistroMano[] = [];
  private activo = false;

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly alActualizar: (manos: readonly ManoDetectada[]) => void,
    private readonly alCambiarEstado: (mensaje: string) => void,
  ) {}

  async iniciar(): Promise<void> {
    this.alCambiarEstado('Cargando el modelo de manos…');
    const archivos = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm',
    );
    const opciones = {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
        delegate: 'GPU' as const,
      },
      runningMode: 'VIDEO' as const,
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };
    try {
      this.detector = await HandLandmarker.createFromOptions(archivos, opciones);
    } catch {
      this.detector = await HandLandmarker.createFromOptions(archivos, {
        ...opciones,
        baseOptions: { ...opciones.baseOptions, delegate: 'CPU' },
      });
    }

    this.activo = true;
    this.ultimoTiempoVideo = -1;
    this.ultimaInferencia = 0;
    this.marcaTiempoInferencia = 0;
    this.alCambiarEstado('Seguimiento activo · muestra una o dos manos');
    this.cuadroAnimacion = requestAnimationFrame(this.procesarCuadro);
  }

  private readonly procesarCuadro = (tiempo: number): void => {
    if (!this.activo || !this.detector) return;
    this.cuadroAnimacion = requestAnimationFrame(this.procesarCuadro);
    if (this.video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || this.video.currentTime === this.ultimoTiempoVideo) return;
    if (tiempo - this.ultimaInferencia < 32) return;

    this.ultimaInferencia = tiempo;
    this.ultimoTiempoVideo = this.video.currentTime;
    const marca = Math.max(performance.now(), this.marcaTiempoInferencia + 1);
    const delta = this.marcaTiempoInferencia === 0 ? 1 / 30 : Math.max((marca - this.marcaTiempoInferencia) / 1000, 1 / 120);
    this.marcaTiempoInferencia = marca;

    try {
      const resultado = this.detector.detectForVideo(this.video, marca);
      const ahora = performance.now();
      const observadas: RegistroMano[] = [];

      for (let indice = 0; indice < resultado.landmarks.length && indice < 2; indice += 1) {
        const landmarks = resultado.landmarks[indice];
        if (landmarks.length < 21) continue;
        const categoria = resultado.handedness[indice]?.[0];
        const lado = categoria?.categoryName ?? `mano-${indice + 1}`;
        const identificador = lado.toLocaleLowerCase();
        let registro = this.registros.find((elemento) => elemento.identificador === identificador);
        const palma = [0, 5, 9, 13, 17];
        let x = 0;
        let y = 0;
        for (const punto of palma) {
          x += landmarks[punto].x;
          y += landmarks[punto].y;
        }
        x /= palma.length;
        y /= palma.length;

        if (!registro || ahora - registro.ultimaDeteccion > 350) {
          registro = {
            identificador,
            lado,
            x,
            y,
            anteriorX: x,
            anteriorY: y,
            velocidadX: 0,
            velocidadY: 0,
            confianza: categoria?.score ?? 0.8,
            ultimaDeteccion: ahora,
            puntas: [],
          };
        } else {
          const suavizado = 1 - Math.exp(-16 * delta);
          const nuevoX = registro.x + (x - registro.x) * suavizado;
          const nuevoY = registro.y + (y - registro.y) * suavizado;
          const velocidadBrutaX = (nuevoX - registro.x) / delta;
          const velocidadBrutaY = (nuevoY - registro.y) / delta;
          registro.velocidadX += (velocidadBrutaX - registro.velocidadX) * 0.32;
          registro.velocidadY += (velocidadBrutaY - registro.velocidadY) * 0.32;
          registro.anteriorX = registro.x;
          registro.anteriorY = registro.y;
          registro.x = nuevoX;
          registro.y = nuevoY;
          registro.confianza = categoria?.score ?? 0.8;
          registro.ultimaDeteccion = ahora;
        }

        registro.puntas = [4, 8, 12, 16, 20].map((punto) => ({
          x: 1 - landmarks[punto].x,
          y: landmarks[punto].y,
        }));
        // El vídeo se muestra reflejado: reflejar también las coordenadas.
        registro.x = 1 - registro.x;
        registro.velocidadX *= -1;
        observadas.push(registro);
      }

      for (const registro of this.registros) {
        if (observadas.some((mano) => mano.identificador === registro.identificador)) continue;
        if (ahora - registro.ultimaDeteccion <= 220) {
          registro.confianza *= 0.82;
          registro.velocidadX *= 0.65;
          registro.velocidadY *= 0.65;
          observadas.push(registro);
        }
      }
      this.registros = observadas;

      const manos: ManoDetectada[] = observadas.map((registro) => ({
        identificador: registro.identificador,
        lado: registro.lado,
        x: registro.x,
        y: registro.y,
        velocidadX: registro.velocidadX,
        velocidadY: registro.velocidadY,
        confianza: registro.confianza,
        puntas: registro.puntas,
      }));
      this.alActualizar(manos);
      this.alCambiarEstado(manos.length > 0 ? 'Seguimiento activo' : 'Seguimiento activo · muestra una o dos manos');
    } catch (error) {
      console.error('Error al procesar el seguimiento de manos.', error);
      this.alCambiarEstado('No se pudo procesar el vídeo de manos');
    }
  };

  detener(): void {
    this.activo = false;
    cancelAnimationFrame(this.cuadroAnimacion);
    this.detector?.close();
    this.detector = null;
    this.registros = [];
    this.ultimoTiempoVideo = -1;
    this.alActualizar([]);
    this.alCambiarEstado('Cámara desactivada');
  }
}
