import * as THREE from 'three';

export interface PuntoMano {
  x: number;
  y: number;
}

export interface ManoDetectada {
  identificador: string;
  lado: string;
  x: number;
  y: number;
  velocidadX: number;
  velocidadY: number;
  confianza: number;
  puntas: readonly PuntoMano[];
  puntos: readonly PuntoMano[];
}

export interface PuntoCuerpo {
  x: number;
  y: number;
  confianza: number;
}

interface EsferaPersistente {
  posicion: THREE.Vector3;
  velocidad: THREE.Vector3;
  fase: number;
  velocidadFase: number;
  escala: number;
}

interface ManoInterna {
  activa: boolean;
  x: number;
  y: number;
  velocidadX: number;
  velocidadY: number;
  confianza: number;
  puntas: PuntoMano[];
}

interface PuntoInfluencia {
  x: number;
  y: number;
  confianza: number;
  radio: number;
}

export class SimuladorEsferas {
  readonly malla: THREE.InstancedMesh;
  cantidad: number;
  intensidad: number;
  intensidadInteraccion = 1;
  radioInfluencia = 0.19;
  modoInteraccion: 'repulsion' | 'atraccion' = 'repulsion';

  private readonly esferas: EsferaPersistente[] = [];
  private readonly manos: ManoInterna[] = [this.crearMano(), this.crearMano()];
  private readonly puntosCuerpo: PuntoInfluencia[] = [];
  private readonly indicesInfluencia = [11, 12, 13, 14, 15, 16, 23, 24] as const;
  private readonly matriz = new THREE.Matrix4();
  private readonly rotacion = new THREE.Quaternion();
  private readonly escalaVector = new THREE.Vector3();
  private anchoMundo = 24;
  private altoMundo = 14;
  private semilla = 0x5f3759df;

  constructor(cantidad = 10, intensidad = 0.7) {
    this.cantidad = THREE.MathUtils.clamp(Math.round(cantidad), 8, 36);
    this.intensidad = intensidad;
    const geometria = new THREE.SphereGeometry(1, 40, 32);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xe7edf2,
      metalness: 1,
      roughness: 0.018,
      envMapIntensity: 2.2,
      clearcoat: 0.55,
      clearcoatRoughness: 0.02,
      ior: 1.12,
    });
    this.malla = new THREE.InstancedMesh(geometria, material, 36);
    this.malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malla.frustumCulled = false;
    this.malla.name = 'Esferas de espejo cromado';
    this.generarPoblacion();
    this.actualizarMatrices();
  }

  private crearMano(): ManoInterna {
    return { activa: false, x: 0, y: 0, velocidadX: 0, velocidadY: 0, confianza: 0, puntas: [] };
  }

  private aleatorio(): number {
    this.semilla |= 0;
    this.semilla = (this.semilla + 0x6d2b79f5) | 0;
    let valor = Math.imul(this.semilla ^ (this.semilla >>> 15), 1 | this.semilla);
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  }

  private generarPoblacion(): void {
    const anguloDorado = Math.PI * (3 - Math.sqrt(5));
    for (let indice = 0; indice < 36; indice += 1) {
      const radioDisposicion = Math.sqrt((indice + 0.5) / 36);
      const angulo = indice * anguloDorado;
      const escala = indice === 0
        ? 1.15
        : this.aleatorio() < 0.1
          ? 0.78 + this.aleatorio() * 0.18
          : 0.48 + this.aleatorio() * 0.26;
      const posicion = new THREE.Vector3(
        Math.cos(angulo) * radioDisposicion * this.anchoMundo * 0.39,
        Math.sin(angulo) * radioDisposicion * this.altoMundo * 0.32,
        0.55 + (this.aleatorio() - 0.5) * 1.2,
      );
      this.esferas.push({
        posicion,
        velocidad: new THREE.Vector3((this.aleatorio() - 0.5) * 0.12, (this.aleatorio() - 0.5) * 0.12, (this.aleatorio() - 0.5) * 0.08),
        fase: this.aleatorio() * Math.PI * 2,
        velocidadFase: 0.18 + this.aleatorio() * 0.3,
        escala,
      });
    }
    this.malla.count = this.cantidad;
  }

  establecerDimensionesMundo(ancho: number, alto: number): void {
    const anchoSeguro = Math.max(ancho, 1);
    const altoSeguro = Math.max(alto, 1);
    const escalaX = anchoSeguro / this.anchoMundo;
    const escalaY = altoSeguro / this.altoMundo;
    if (escalaX === 1 && escalaY === 1) return;

    this.anchoMundo = anchoSeguro;
    this.altoMundo = altoSeguro;
    for (const esfera of this.esferas) {
      esfera.posicion.x *= escalaX;
      esfera.posicion.y *= escalaY;
      esfera.velocidad.x *= escalaX;
      esfera.velocidad.y *= escalaY;
    }
  }

  establecerCantidad(cantidad: number): void {
    this.cantidad = THREE.MathUtils.clamp(Math.round(cantidad), 8, 36);
    this.malla.count = this.cantidad;
    this.malla.instanceMatrix.needsUpdate = true;
  }

  establecerIntensidad(intensidad: number): void {
    this.intensidad = THREE.MathUtils.clamp(intensidad, 0, 2);
  }

  establecerInteraccion(intensidad: number, radio: number, modo: 'repulsion' | 'atraccion'): void {
    this.intensidadInteraccion = THREE.MathUtils.clamp(intensidad, 0, 2);
    this.radioInfluencia = THREE.MathUtils.clamp(radio, 0.06, 0.45);
    this.modoInteraccion = modo;
  }

  establecerManos(manosDetectadas: readonly ManoDetectada[]): void {
    for (let indice = 0; indice < this.manos.length; indice += 1) {
      const origen = manosDetectadas[indice];
      const destino = this.manos[indice];
      if (!origen) {
        destino.activa = false;
        destino.velocidadX *= 0.72;
        destino.velocidadY *= 0.72;
        continue;
      }
      destino.activa = true;
      destino.x = origen.x;
      destino.y = origen.y;
      destino.velocidadX = origen.velocidadX;
      destino.velocidadY = origen.velocidadY;
      destino.confianza = origen.confianza;
      destino.puntas.length = 0;
      for (const punta of origen.puntas) destino.puntas.push(punta);
    }
    this.puntosCuerpo.length = 0;
  }

  establecerCuerpo(puntos: readonly PuntoCuerpo[]): void {
    this.puntosCuerpo.length = 0;
    for (const indice of this.indicesInfluencia) {
      const punto = puntos[indice];
      if (!punto || punto.confianza < 0.35) continue;
      const radio = indice === 11 || indice === 12 ? 0.56 : indice === 13 || indice === 14 ? 0.78 : 1;
      this.puntosCuerpo.push({
        x: (punto.x - 0.5) * this.anchoMundo,
        y: (0.5 - punto.y) * this.altoMundo,
        confianza: punto.confianza,
        radio,
      });
    }
  }

  actualizar(delta: number, tiempo: number): void {
    const paso = Math.min(delta, 0.05);
    const radioBase = this.radioInfluencia * this.altoMundo;
    const pasos = Math.max(1, Math.ceil(paso / (1 / 120)));
    const deltaPaso = paso / pasos;

    for (let subpaso = 0; subpaso < pasos; subpaso += 1) {
      this.integrarEsferas(deltaPaso, tiempo + subpaso * deltaPaso, radioBase);
      this.resolverColisiones();
      this.resolverColisiones();
    }

    this.actualizarMatrices();
  }

  private integrarEsferas(paso: number, tiempo: number, radioBase: number): void {
    const direccion = this.modoInteraccion === 'repulsion' ? 1 : -1;
    const limiteX = this.anchoMundo * 0.48;
    const limiteY = this.altoMundo * 0.43;

    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esfera = this.esferas[indice];
      const fase = tiempo * esfera.velocidadFase + esfera.fase;
      let fuerzaX = Math.sin(fase + esfera.posicion.y * 0.14) * 0.08 * this.intensidad;
      let fuerzaY = Math.cos(fase * 0.73 + esfera.posicion.x * 0.11) * 0.1 * this.intensidad;
      let fuerzaZ = Math.sin(fase * 0.47 + esfera.posicion.z * 0.18) * 0.035 * this.intensidad;

      for (const mano of this.manos) {
        if (!mano.activa || mano.confianza < 0.12) continue;
        const manoX = (mano.x - 0.5) * this.anchoMundo;
        const manoY = (0.5 - mano.y) * this.altoMundo;
        const velocidadX = mano.velocidadX * this.anchoMundo;
        const velocidadY = -mano.velocidadY * this.altoMundo;
        const rapidez = Math.min(Math.hypot(velocidadX, velocidadY), 14);
        const impulsoX = rapidez > 0.001 ? velocidadX / rapidez : 0;
        const impulsoY = rapidez > 0.001 ? velocidadY / rapidez : 0;

        let pesoCercano = 0;
        let dxCercano = 0;
        let dyCercano = 0;
        for (let punto = -1; punto < mano.puntas.length; punto += 1) {
          const objetivoX = punto < 0 ? manoX : (mano.puntas[punto].x - 0.5) * this.anchoMundo;
          const objetivoY = punto < 0 ? manoY : (0.5 - mano.puntas[punto].y) * this.altoMundo;
          const radio = punto < 0 ? radioBase : radioBase * 0.58;
          const dx = esfera.posicion.x - objetivoX;
          const dy = esfera.posicion.y - objetivoY;
          const distanciaCuadrada = dx * dx + dy * dy;
          if (distanciaCuadrada >= radio * radio) continue;
          const peso = (1 - Math.sqrt(distanciaCuadrada) / radio) ** 2;
          if (peso > pesoCercano) {
            pesoCercano = peso;
            dxCercano = dx;
            dyCercano = dy;
          }
        }
        if (pesoCercano === 0 || radioBase <= 0) continue;
        const peso = pesoCercano * mano.confianza * this.intensidadInteraccion;
        const magnitud = (30 + rapidez * 4.6) * peso * direccion;
        const magnitudNormal = Math.hypot(dxCercano, dyCercano);
        const normalX = magnitudNormal > 0.0001 ? dxCercano / magnitudNormal : 0;
        const normalY = magnitudNormal > 0.0001 ? dyCercano / magnitudNormal : 0;
        fuerzaX += normalX * magnitud + impulsoX * rapidez * peso * 3;
        fuerzaY += normalY * magnitud + impulsoY * rapidez * peso * 3;
        fuerzaZ += (0.8 + rapidez * 0.24) * peso * direccion;
      }

      for (const punto of this.puntosCuerpo) {
        const dx = esfera.posicion.x - punto.x;
        const dy = esfera.posicion.y - punto.y;
        const distancia = Math.hypot(dx, dy);
        const radio = radioBase * punto.radio;
        if (distancia >= radio || radio <= 0) continue;
        const peso = (1 - distancia / radio) ** 2 * punto.confianza * this.intensidadInteraccion;
        const magnitud = 9 * peso * direccion;
        fuerzaX += (distancia > 0.0001 ? dx / distancia : 0) * magnitud;
        fuerzaY += (distancia > 0.0001 ? dy / distancia : 0) * magnitud;
        fuerzaZ += 0.55 * peso * direccion;
      }

      esfera.velocidad.x += fuerzaX * paso;
      esfera.velocidad.y += fuerzaY * paso;
      esfera.velocidad.z += fuerzaZ * paso;
      esfera.velocidad.multiplyScalar(Math.exp(-0.42 * paso));
      esfera.velocidad.clampLength(0, 18);
      esfera.posicion.addScaledVector(esfera.velocidad, paso);

      const bordeX = limiteX - esfera.escala;
      const bordeY = limiteY - esfera.escala;
      if (esfera.posicion.x > bordeX || esfera.posicion.x < -bordeX) esfera.velocidad.x *= -0.88;
      if (esfera.posicion.y > bordeY || esfera.posicion.y < -bordeY) esfera.velocidad.y *= -0.88;
      esfera.posicion.x = THREE.MathUtils.clamp(esfera.posicion.x, -bordeX, bordeX);
      esfera.posicion.y = THREE.MathUtils.clamp(esfera.posicion.y, -bordeY, bordeY);
      esfera.posicion.z = THREE.MathUtils.clamp(esfera.posicion.z, -0.4, 2.4);
    }
  }

  private resolverColisiones(): void {
    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esferaA = this.esferas[indice];
      for (let siguiente = indice + 1; siguiente < this.cantidad; siguiente += 1) {
        this.resolverPar(esferaA, this.esferas[siguiente]);
      }
    }
  }

  private resolverPar(esferaA: EsferaPersistente, esferaB: EsferaPersistente): void {
    const dx = esferaB.posicion.x - esferaA.posicion.x;
    const dy = esferaB.posicion.y - esferaA.posicion.y;
    const dz = esferaB.posicion.z - esferaA.posicion.z;
    const radio = esferaA.escala + esferaB.escala;
    const distanciaCuadrada = dx * dx + dy * dy + dz * dz;
    if (distanciaCuadrada >= radio * radio) return;

    const distancia = Math.sqrt(distanciaCuadrada);
    const normalX = distancia > 0.0001 ? dx / distancia : 1;
    const normalY = distancia > 0.0001 ? dy / distancia : 0;
    const normalZ = distancia > 0.0001 ? dz / distancia : 0;
    const masaA = Math.max(esferaA.escala ** 3, 0.0005);
    const masaB = Math.max(esferaB.escala ** 3, 0.0005);
    const inversaA = 1 / masaA;
    const inversaB = 1 / masaB;
    const sumaInversas = inversaA + inversaB;
    const correccion = (radio - distancia) * 0.82 / sumaInversas;
    esferaA.posicion.x -= normalX * correccion * inversaA;
    esferaA.posicion.y -= normalY * correccion * inversaA;
    esferaA.posicion.z -= normalZ * correccion * inversaA;
    esferaB.posicion.x += normalX * correccion * inversaB;
    esferaB.posicion.y += normalY * correccion * inversaB;
    esferaB.posicion.z += normalZ * correccion * inversaB;

    const velocidadRelativa = (esferaB.velocidad.x - esferaA.velocidad.x) * normalX
      + (esferaB.velocidad.y - esferaA.velocidad.y) * normalY
      + (esferaB.velocidad.z - esferaA.velocidad.z) * normalZ;
    if (velocidadRelativa >= 0) return;
    const impulso = -(1 + 0.92) * velocidadRelativa / sumaInversas;
    esferaA.velocidad.x -= impulso * normalX * inversaA;
    esferaA.velocidad.y -= impulso * normalY * inversaA;
    esferaA.velocidad.z -= impulso * normalZ * inversaA;
    esferaB.velocidad.x += impulso * normalX * inversaB;
    esferaB.velocidad.y += impulso * normalY * inversaB;
    esferaB.velocidad.z += impulso * normalZ * inversaB;
  }

  private actualizarMatrices(): void {
    const rotacion = this.rotacion;
    const escalaVector = this.escalaVector;
    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esfera = this.esferas[indice];
      escalaVector.setScalar(esfera.escala);
      rotacion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, esfera.fase * 0.08);
      this.matriz.compose(esfera.posicion, rotacion, escalaVector);
      this.malla.setMatrixAt(indice, this.matriz);
    }
    this.malla.instanceMatrix.needsUpdate = true;
  }

  liberar(): void {
    this.malla.geometry.dispose();
    const material = this.malla.material;
    if (Array.isArray(material)) material.forEach((elemento) => elemento.dispose());
    else material.dispose();
  }
}
