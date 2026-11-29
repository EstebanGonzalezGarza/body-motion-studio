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
  private readonly botonAjustes = document.createElement('button');
  private readonly botonCerrar = document.createElement('button');
  private readonly controlCantidad = document.createElement('input');
  private readonly controlMovimiento = document.createElement('input');
  private readonly controlInteraccion = document.createElement('input');
  private readonly controlRadio = document.createElement('input');
  private readonly selectorModo = document.createElement('select');
  private readonly botonCamara = document.createElement('button');
  private readonly botonCamaraFlotante = document.createElement('button');
  private readonly estadoFlotante = document.createElement('p');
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
    this.contenedor.hidden = true;
    this.contenedor.innerHTML = '<header class="encabezado"><span class="marca">ESTUDIO DE MOVIMIENTO CORPORAL</span><h1>Mundo Cromado</h1><p>Un paisaje de reflejos en movimiento</p></header>';
    this.video.className = 'fuente-camara';
    this.video.setAttribute('aria-label', 'Fuente de vídeo integrada en la escena 3D');
    this.video.setAttribute('aria-hidden', 'true');
    document.body.append(this.video);

    this.botonAjustes.type = 'button';
    this.botonAjustes.className = 'boton-ajustes';
    this.botonAjustes.setAttribute('aria-label', 'Abrir ajustes');
    this.botonAjustes.setAttribute('aria-expanded', 'false');
    this.botonAjustes.setAttribute('aria-controls', 'ajustes-mundo');
    this.botonAjustes.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h6m4 0h6M4 12h2m4 0h10M4 17h8m4 0h4"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="17" r="2"/></svg>';

    this.contenedor.id = 'ajustes-mundo';
    this.botonCerrar.type = 'button';
    this.botonCerrar.className = 'boton-cerrar';
    this.botonCerrar.setAttribute('aria-label', 'Cerrar ajustes');
    this.botonCerrar.textContent = '×';
    this.contenedor.querySelector('.encabezado')?.append(this.botonCerrar);

    this.botonCamara.type = 'button';
    this.botonCamara.className = 'boton-camara';
    this.botonCamara.textContent = 'Activar cámara y seguimiento';
    this.botonCamaraFlotante.type = 'button';
    this.botonCamaraFlotante.className = 'boton-camara-flotante';
    this.botonCamaraFlotante.textContent = 'Activar cámara';
    this.estadoFlotante.className = 'estado-camara-flotante';
    this.estadoFlotante.textContent = '';
    this.estado.className = 'estado-seguimiento';
    this.estado.textContent = 'Cámara desactivada';
    this.conteoManos.className = 'conteo-manos';
    this.conteoManos.textContent = 'Manos detectadas: 0';

    const filaCantidad = this.crearControl('Cantidad de esferas', this.controlCantidad, '8', '36', '1', String(configuracion.cantidadEsferas));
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
    this.contenedor.append(this.botonCamara, this.estado, this.conteoManos, filaCantidad, filaMovimiento, filaInteraccion, filaRadio, filaModo, this.botonPantalla);
    document.body.append(this.botonAjustes, this.botonCamaraFlotante, this.estadoFlotante, this.contenedor);

    for (const control of [this.controlCantidad, this.controlMovimiento, this.controlInteraccion, this.controlRadio]) {
      control.addEventListener('input', this.publicarCambio);
    }
    this.selectorModo.addEventListener('change', this.publicarCambio);
    this.botonCamara.addEventListener('click', this.alternarCamara);
    this.botonCamaraFlotante.addEventListener('click', this.alternarCamara);
    this.botonAjustes.addEventListener('click', this.alternarAjustes);
    this.botonCerrar.addEventListener('click', this.cerrarAjustes);
    this.botonPantalla.addEventListener('click', () => void this.alternarPantalla());
    document.addEventListener('fullscreenchange', this.actualizarBotonPantalla);
    document.addEventListener('keydown', this.cerrarConEscape);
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
    control.dataset.porcentaje = String(maximo === '200' || maximo === '45');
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

  private readonly alternarAjustes = (): void => {
    const abierto = this.contenedor.hidden;
    this.contenedor.hidden = !abierto;
    this.botonAjustes.setAttribute('aria-expanded', String(abierto));
    if (abierto) this.botonCerrar.focus();
  };

  private readonly cerrarAjustes = (): void => {
    this.contenedor.hidden = true;
    this.botonAjustes.setAttribute('aria-expanded', 'false');
    this.botonAjustes.focus();
  };

  private readonly cerrarConEscape = (evento: KeyboardEvent): void => {
    if (evento.key === 'Escape' && !this.contenedor.hidden) this.cerrarAjustes();
  };

  establecerEstado(mensaje: string): void {
    this.estado.textContent = mensaje;
    this.estadoFlotante.textContent = mensaje;
    this.estadoFlotante.classList.toggle('visible', mensaje !== 'Cámara desactivada');
  }

  establecerCantidadManos(cantidad: number): void {
    this.conteoManos.textContent = `Manos detectadas: ${cantidad}`;
  }

  establecerCamaraActiva(activa: boolean): void {
    this.video.classList.toggle('activa', activa);
    this.botonCamara.textContent = activa ? 'Desactivar cámara' : 'Activar cámara y seguimiento';
    this.botonCamara.classList.toggle('activa', activa);
    this.botonCamaraFlotante.textContent = activa ? 'Desactivar cámara' : 'Activar cámara';
    this.botonCamaraFlotante.classList.toggle('activa', activa);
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
    document.removeEventListener('keydown', this.cerrarConEscape);
    this.botonCamara.removeEventListener('click', this.alternarCamara);
    this.botonCamaraFlotante.removeEventListener('click', this.alternarCamara);
    this.botonAjustes.removeEventListener('click', this.alternarAjustes);
    this.botonCerrar.removeEventListener('click', this.cerrarAjustes);
    this.video.remove();
    this.botonCamaraFlotante.remove();
    this.estadoFlotante.remove();
    this.botonAjustes.remove();
    this.contenedor.remove();
  }
}
