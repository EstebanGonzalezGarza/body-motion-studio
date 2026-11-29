export class ControladorCamara {
  private flujo: MediaStream | null = null;
  private readonly alReanudar = (): void => { void this.reproducirSiDebe(); };
  private readonly alCambiarVisibilidad = (): void => {
    if (document.visibilityState === 'visible') void this.reproducirSiDebe();
  };

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly alCambiarEstado: (mensaje: string) => void,
  ) {
    this.video.muted = true;
    this.video.autoplay = true;
    this.video.playsInline = true;
    this.video.addEventListener('pause', this.alReanudar);
    this.video.addEventListener('ended', this.alReanudar);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);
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
      await this.esperarMetadatos();
      await this.reproducirSiDebe();
      await this.esperarDatosIniciales();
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

  liberar(): void {
    this.detener();
    this.video.removeEventListener('pause', this.alReanudar);
    this.video.removeEventListener('ended', this.alReanudar);
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
  }

  private async esperarMetadatos(): Promise<void> {
    if (this.video.readyState >= HTMLMediaElement.HAVE_METADATA) return;
    await this.completarOuFalhar(8000, 'loadedmetadata');
  }

  private async esperarDatosIniciales(): Promise<void> {
    if (this.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return;
    await this.completarOuFalhar(8000, 'loadeddata');
  }

  private async completarOuFalhar(timeout: number, evento: 'loadedmetadata' | 'loadeddata'): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const listo = (): void => {
        limpiar();
        clearTimeout(reloj);
        resolve();
      };
      const fallo = (): void => {
        limpiar();
        clearTimeout(reloj);
        reject(new Error('La cámara inició, pero el navegador no pudo entregar un cuadro de vídeo.'));
      };
      const limpiar = (): void => {
        this.video.removeEventListener(evento, listo);
        this.video.removeEventListener('error', fallo);
      };
      const reloj = setTimeout(fallo, timeout);
      this.video.addEventListener(evento, listo);
      this.video.addEventListener('error', fallo);
    });
  }

  private async reproducirSiDebe(): Promise<void> {
    if (!this.flujo) return;
    try {
      if (this.video.paused) await this.video.play();
    } catch (error) {
      this.alCambiarEstado('La reproducción de la cámara se pausó. Pulsa Activar cámara otra vez.');
      console.warn('No se pudo reanudar automáticamente el vídeo de cámara.', error);
    }
  }
}
