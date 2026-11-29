export interface ConfiguracionInterfaz {
  cantidadEsferas: number;
  intensidadMovimiento: number;
  intensidadInteraccion: number;
  radioInfluencia: number;
  modoInteraccion: 'repulsion' | 'atraccion';
}

export class InterfazMundoCromado {
  readonly video = document.createElement('video');
  private readonly contenedor = document.createElement('section');
  private readonly controlCantidad = document.createElement('input');
  private readonly controlMovimiento = document.createElement('input');
  private readonly controlInteraccion = document.createElement('input');
  private readonly controlRadio = document.createElement('input');
  private readonly selectorModo = document.createElement('select');
  private readonly botonCamara = document.createElement('button');
  private readonly botonPantalla = document.createElement('button');
  private readonly estado = document.createElement('p');
  private readonly conteoManos = document.createElement('span');
  private readonly alCambiar: (configuracion: ConfiguracionInterfaz) => void;

  constructor(
    configuracion: ConfiguracionInterfaz,
    alCambiar: (configuracion: ConfiguracionInterfaz) => void,
    private readonly alAlternarCamara: () => void,
  ) {
    this.alCambiar = alCambiar;
    this.contenedor.className = 'panel-mundo';
    this.contenedor.innerHTML = '<header class="encabezado"><span class="marca">ESTUDIO DE MOVIMIENTO CORPORAL</span><h1>Mundo Cromado</h1><p>Un paisaje de reflejos en movimiento</p></header>';

    const vista = document.createElement('div');
    vista.className = 'vista-camara';
    this.video.className = 'video-camara';
    this.video.setAttribute('aria-label', 'Vista previa en vivo de la cámara');
    this.video.hidden = true;
    vista.append(this.video);

    this.botonCamara.type = 'button';
    this.botonCamara.className = 'boton-camara';
    this.botonCamara.textContent = 'Activar cámara y manos';
    this.estado.className = 'estado-seguimiento';
    this.estado.textContent = 'Cámara desactivada';
    this.conteoManos.className = 'conteo-manos';
    this.conteoManos.textContent = 'Manos detectadas: 0';

    const filaCantidad = this.crearControl('Cantidad de esferas', this.controlCantidad, '500', '3000', '100', String(configuracion.cantidadEsferas));
    const filaMovimiento = this.crearControl('Movimiento autónomo', this.controlMovimiento, '0', '200', '5', String(Math.round(configuracion.intensidadMovimiento * 100)));
    const filaInteraccion = this.crearControl('Intensidad de interacción', this.controlInteraccion, '0', '200', '5', String(Math.round(configuracion.intensidadInteraccion * 100)));
    const filaRadio = this.crearControl('Radio de influencia', this.controlRadio, '6', '45', '1', String(Math.round(configuracion.radioInfluencia * 100)));

    const filaModo = document.createElement('label');
    filaModo.className = 'control';
    const textoModo = document.createElement('span');
    textoModo.textContent = 'Respuesta de las esferas';
    this.selectorModo.innerHTML = '<option value="repulsion">Repulsión · empujar</option><option value="atraccion">Atracción · reunir</option>';
    this.selectorModo.value = configuracion.modoInteraccion;
    filaModo.append(textoModo, this.selectorModo);

    this.botonPantalla.type = 'button';
    this.botonPantalla.className = 'boton-pantalla';
    this.botonPantalla.textContent = 'Pantalla completa';
    this.contenedor.append(vista, this.botonCamara, this.estado, this.conteoManos, filaCantidad, filaMovimiento, filaInteraccion, filaRadio, filaModo, this.botonPantalla);
    document.body.append(this.contenedor);

    for (const control of [this.controlCantidad, this.controlMovimiento, this.controlInteraccion, this.controlRadio]) {
      control.addEventListener('input', this.publicarCambio);
    }
    this.selectorModo.addEventListener('change', this.publicarCambio);
    this.botonCamara.addEventListener('click', this.alternarCamara);
    this.botonPantalla.addEventListener('click', () => void this.alternarPantalla());
    document.addEventListener('fullscreenchange', this.actualizarBotonPantalla);
  }

  private crearControl(etiqueta: string, control: HTMLInputElement, minimo: string, maximo: string, paso: string, valor: string): HTMLLabelElement {
    const fila = document.createElement('label');
    fila.className = 'control';
    const texto = document.createElement('span');
    texto.textContent = `${etiqueta} · ${valor}`;
    control.type = 'range';
    control.min = minimo;
    control.max = maximo;
    control.step = paso;
    control.value = valor;
    control.setAttribute('aria-label', etiqueta);
    control.dataset.etiqueta = etiqueta;
    control.dataset.porcentaje = String(maximo === '200' || maximo === '45' || maximo === '3000');
    fila.append(texto, control);
    control.addEventListener('input', () => {
      const sufijo = control.dataset.porcentaje === 'true' ? '%' : '';
      texto.textContent = `${etiqueta} · ${control.value}${sufijo}`;
    });
    return fila;
  }

  private readonly publicarCambio = (): void => {
    this.alCambiar({
      cantidadEsferas: Number(this.controlCantidad.value),
      intensidadMovimiento: Number(this.controlMovimiento.value) / 100,
      intensidadInteraccion: Number(this.controlInteraccion.value) / 100,
      radioInfluencia: Number(this.controlRadio.value) / 100,
      modoInteraccion: this.selectorModo.value as ConfiguracionInterfaz['modoInteraccion'],
    });
  };

  private readonly alternarCamara = (): void => this.alAlternarCamara();

  establecerEstado(mensaje: string): void {
    this.estado.textContent = mensaje;
  }

  establecerCantidadManos(cantidad: number): void {
    this.conteoManos.textContent = `Manos detectadas: ${cantidad}`;
  }

  establecerCamaraActiva(activa: boolean): void {
    this.video.hidden = !activa;
    this.botonCamara.textContent = activa ? 'Desactivar cámara' : 'Activar cámara y manos';
    this.botonCamara.classList.toggle('activa', activa);
  }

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
    this.botonCamara.removeEventListener('click', this.alternarCamara);
    this.contenedor.remove();
  }
}
