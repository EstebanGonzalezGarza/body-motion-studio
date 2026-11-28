export interface EstadoControles {
  cantidadEsferas: number;
  intensidadMovimiento: number;
}

export type ActualizarEstado = (estado: EstadoControles) => void;

export class InterfazEstudio {
  private readonly contenedor: HTMLDivElement;
  private readonly entradaCantidad: HTMLInputElement;
  private readonly entradaIntensidad: HTMLInputElement;
  private readonly etiquetaCantidad: HTMLSpanElement;
  private readonly etiquetaIntensidad: HTMLSpanElement;
  private readonly botonPantallaCompleta: HTMLButtonElement;

  constructor(estadoInicial: EstadoControles, alActualizar: ActualizarEstado) {
    this.contenedor = document.createElement('div');
    this.contenedor.className = 'interfaz-estudio';

    const titulo = document.createElement('div');
    titulo.className = 'titulo-estudio';
    titulo.innerHTML = '<strong>Mundo Cromado</strong><span>Estudio de Movimiento Corporal</span>';

    const controles = document.createElement('div');
    controles.className = 'controles-estudio';

    const filaCantidad = document.createElement('label');
    filaCantidad.className = 'control-estudio';
    this.etiquetaCantidad = document.createElement('span');
    this.etiquetaCantidad.textContent = `Cantidad de esferas: ${estadoInicial.cantidadEsferas}`;

    this.entradaCantidad = document.createElement('input');
    this.entradaCantidad.type = 'range';
    this.entradaCantidad.min = '500';
    this.entradaCantidad.max = '3000';
    this.entradaCantidad.step = '100';
    this.entradaCantidad.value = String(estadoInicial.cantidadEsferas);

    filaCantidad.append(this.etiquetaCantidad, this.entradaCantidad);

    const filaIntensidad = document.createElement('label');
    filaIntensidad.className = 'control-estudio';
    this.etiquetaIntensidad = document.createElement('span');
    this.etiquetaIntensidad.textContent = `Intensidad del movimiento: ${Math.round(estadoInicial.intensidadMovimiento * 100)}%`;

    this.entradaIntensidad = document.createElement('input');
    this.entradaIntensidad.type = 'range';
    this.entradaIntensidad.min = '0';
    this.entradaIntensidad.max = '200';
    this.entradaIntensidad.step = '5';
    this.entradaIntensidad.value = String(Math.round(estadoInicial.intensidadMovimiento * 100));

    filaIntensidad.append(this.etiquetaIntensidad, this.entradaIntensidad);

    this.botonPantallaCompleta = document.createElement('button');
    this.botonPantallaCompleta.type = 'button';
    this.botonPantallaCompleta.textContent = 'Pantalla completa';

    controles.append(filaCantidad, filaIntensidad, this.botonPantallaCompleta);
    this.contenedor.append(titulo, controles);
    document.body.append(this.contenedor);

    this.entradaCantidad.addEventListener('input', () => {
      const cantidad = Number(this.entradaCantidad.value);
      this.etiquetaCantidad.textContent = `Cantidad de esferas: ${cantidad}`;
      alActualizar({
        cantidadEsferas: cantidad,
        intensidadMovimiento: Number(this.entradaIntensidad.value) / 100,
      });
    });

    this.entradaIntensidad.addEventListener('input', () => {
      const intensidad = Number(this.entradaIntensidad.value) / 100;
      this.etiquetaIntensidad.textContent = `Intensidad del movimiento: ${Math.round(intensidad * 100)}%`;
      alActualizar({
        cantidadEsferas: Number(this.entradaCantidad.value),
        intensidadMovimiento: intensidad,
      });
    });

    this.botonPantallaCompleta.addEventListener('click', () => {
      void this.alternarPantallaCompleta();
    });

    document.addEventListener('fullscreenchange', this.actualizarTextoPantallaCompleta);
  }

  private readonly actualizarTextoPantallaCompleta = (): void => {
    this.botonPantallaCompleta.textContent = document.fullscreenElement
      ? 'Salir de pantalla completa'
      : 'Pantalla completa';
  };

  private async alternarPantallaCompleta(): Promise<void> {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch (error) {
      console.warn('No fue posible cambiar el modo de pantalla completa.', error);
    }
  }

  public liberar(): void {
    document.removeEventListener('fullscreenchange', this.actualizarTextoPantallaCompleta);
    this.contenedor.remove();
  }
}
