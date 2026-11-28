export interface ConfiguracionInterfaz {
  cantidadEsferas: number;
  intensidadMovimiento: number;
}

export class InterfazMundoCromado {
  private readonly contenedor = document.createElement('section');
  private readonly controlCantidad = document.createElement('input');
  private readonly controlIntensidad = document.createElement('input');
  private readonly textoCantidad = document.createElement('span');
  private readonly textoIntensidad = document.createElement('span');
  private readonly botonPantalla = document.createElement('button');
  private readonly alCambiar: (configuracion: ConfiguracionInterfaz) => void;

  constructor(configuracion: ConfiguracionInterfaz, alCambiar: (configuracion: ConfiguracionInterfaz) => void) {
    this.alCambiar = alCambiar;
    this.contenedor.className = 'panel-mundo';
    this.contenedor.innerHTML = '<header class="encabezado"><span class="marca">ESTUDIO DE MOVIMIENTO CORPORAL</span><h1>Mundo Cromado</h1><p>Un paisaje de reflejos en movimiento</p></header>';

    const filaCantidad = document.createElement('label');
    filaCantidad.className = 'control';
    this.textoCantidad.textContent = `Cantidad de esferas · ${configuracion.cantidadEsferas.toLocaleString('es-ES')}`;
    this.configurarRango(this.controlCantidad, '500', '3000', '100', String(configuracion.cantidadEsferas));
    filaCantidad.append(this.textoCantidad, this.controlCantidad);

    const filaIntensidad = document.createElement('label');
    filaIntensidad.className = 'control';
    this.textoIntensidad.textContent = `Intensidad del movimiento · ${Math.round(configuracion.intensidadMovimiento * 100)} %`;
    this.configurarRango(this.controlIntensidad, '0', '200', '5', String(Math.round(configuracion.intensidadMovimiento * 100)));
    filaIntensidad.append(this.textoIntensidad, this.controlIntensidad);

    this.botonPantalla.type = 'button';
    this.botonPantalla.className = 'boton-pantalla';
    this.botonPantalla.textContent = 'Pantalla completa';
    this.contenedor.append(filaCantidad, filaIntensidad, this.botonPantalla);
    document.body.append(this.contenedor);

    this.controlCantidad.addEventListener('input', this.publicarCambio);
    this.controlIntensidad.addEventListener('input', this.publicarCambio);
    this.botonPantalla.addEventListener('click', () => void this.alternarPantalla());
    document.addEventListener('fullscreenchange', this.actualizarBotonPantalla);
  }

  private configurarRango(control: HTMLInputElement, minimo: string, maximo: string, paso: string, valor: string): void {
    control.type = 'range';
    control.min = minimo;
    control.max = maximo;
    control.step = paso;
    control.value = valor;
    control.setAttribute('aria-label', control === this.controlCantidad ? 'Cantidad de esferas' : 'Intensidad del movimiento');
  }

  private readonly publicarCambio = (): void => {
    const cantidadEsferas = Number(this.controlCantidad.value);
    const intensidadMovimiento = Number(this.controlIntensidad.value) / 100;
    this.textoCantidad.textContent = `Cantidad de esferas · ${cantidadEsferas.toLocaleString('es-ES')}`;
    this.textoIntensidad.textContent = `Intensidad del movimiento · ${Math.round(intensidadMovimiento * 100)} %`;
    this.alCambiar({ cantidadEsferas, intensidadMovimiento });
  };

  private readonly actualizarBotonPantalla = (): void => {
    this.botonPantalla.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  };

  private async alternarPantalla(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('El navegador no permitió activar la pantalla completa.', error);
    }
  }

  liberar(): void {
    document.removeEventListener('fullscreenchange', this.actualizarBotonPantalla);
    this.contenedor.remove();
  }
}
