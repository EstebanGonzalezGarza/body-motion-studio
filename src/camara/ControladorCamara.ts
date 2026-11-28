export class ControladorCamara {
  private flujo: MediaStream | null = null;

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly alCambiarEstado: (mensaje: string) => void,
  ) {
    this.video.muted = true;
    this.video.autoplay = true;
    this.video.playsInline = true;
  }

  get activa(): boolean {
    return this.flujo !== null;
  }

  async activar(): Promise<void> {
    if (this.flujo) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Este navegador no permite acceso a la cámara. Usa una versión actualizada y una conexión HTTPS o localhost.');
    }

    this.alCambiarEstado('Solicitando permiso para la cámara…');
    try {
      this.flujo = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } },
      });
      this.video.srcObject = this.flujo;
      await this.video.play();
      this.alCambiarEstado('Cámara activa');
    } catch (error) {
      this.detener();
      const nombre = error instanceof DOMException ? error.name : '';
      if (nombre === 'NotAllowedError' || nombre === 'SecurityError') {
        throw new Error('Permiso denegado. Autoriza el uso de la cámara en el navegador y vuelve a intentarlo.');
      }
      if (nombre === 'NotFoundError' || nombre === 'DevicesNotFoundError') {
        throw new Error('No se encontró una cámara disponible. Conecta una cámara y vuelve a intentarlo.');
      }
      if (nombre === 'NotReadableError' || nombre === 'TrackStartError') {
        throw new Error('La cámara está ocupada por otra aplicación o no se pudo iniciar.');
      }
      throw new Error('No se pudo iniciar la cámara. Comprueba los permisos, la conexión segura y que ningún programa la esté usando.');
    }
  }

  detener(): void {
    this.flujo?.getTracks().forEach((pista) => pista.stop());
    this.flujo = null;
    this.video.pause();
    this.video.srcObject = null;
  }
}
