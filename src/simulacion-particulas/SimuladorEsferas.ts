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
  profundidad: number;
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
  private readonly colorInstancia = new THREE.Color();
  private anchoMundo = 24;
  private altoMundo = 14;
  private readonly tamanoCelda = 2.4;
  private readonly cabezasCeldas = new Int32Array(8192);
  private readonly siguienteEsfera = new Int32Array(3000);
  private celdasX = 1;
  private celdasY = 1;
  private celdasZ = 1;
  private semilla = 0x5f3759df;

  constructor(cantidad = 1500, intensidad = 0.7) {
    this.cantidad = THREE.MathUtils.clamp(Math.round(cantidad), 500, 3000);
    this.intensidad = intensidad;
    const geometria = new THREE.SphereGeometry(1, 18, 14);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xe9f0f5,
      metalness: 1,
      roughness: 0.11,
      envMapIntensity: 2.6,
      clearcoat: 0.22,
      clearcoatRoughness: 0.1,
      emissive: 0x06121b,
      emissiveIntensity: 0.12,
    });
    this.malla = new THREE.InstancedMesh(geometria, material, 3000);
    this.malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malla.frustumCulled = false;
    this.malla.name = 'Esferas cromadas persistentes';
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
    for (let indice = 0; indice < 3000; indice += 1) {
      const angulo = this.aleatorio() * Math.PI * 2;
      const radio = Math.sqrt(this.aleatorio()) * 0.48;
      const profundidad = (this.aleatorio() - 0.5) * 14;
      const posicion = new THREE.Vector3(
        Math.cos(angulo) * radio * this.anchoMundo,
        Math.sin(angulo) * radio * this.altoMundo * 1.5,
        profundidad,
      );
      const forma = this.aleatorio();
      let escala: number;
      if (forma < 0.006) escala = 0.82 + this.aleatorio() * 0.6;
      else if (forma < 0.06) escala = 0.38 + this.aleatorio() * 0.4;
      else escala = 0.11 + Math.pow(this.aleatorio(), 1.8) * 0.38;

      this.esferas.push({
        posicion,
        velocidad: new THREE.Vector3((this.aleatorio() - 0.5) * 0.12, (this.aleatorio() - 0.5) * 0.12, (this.aleatorio() - 0.5) * 0.08),
        fase: this.aleatorio() * Math.PI * 2,
        velocidadFase: 0.22 + this.aleatorio() * 0.72,
        escala,
        profundidad: profundidad / 14 + 0.5,
      });
      this.colorInstancia.setHSL(0.56 + this.aleatorio() * 0.09, 0.12 + this.aleatorio() * 0.2, 0.76 + this.aleatorio() * 0.16);
      this.malla.setColorAt(indice, this.colorInstancia);
    }
    this.malla.count = this.cantidad;
  }

  establecerDimensionesMundo(ancho: number, alto: number): void {
    this.anchoMundo = ancho;
    this.altoMundo = alto;
    this.celdasX = Math.ceil(ancho * 1.14 / this.tamanoCelda);
    this.celdasY = Math.ceil(alto * 1.36 / this.tamanoCelda);
    this.celdasZ = Math.ceil(19 / this.tamanoCelda);
  }

  establecerCantidad(cantidad: number): void {
    this.cantidad = THREE.MathUtils.clamp(Math.round(cantidad), 500, 3000);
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
      for (const punta of origen.puntas) destino.puntas.push({ x: punta.x, y: punta.y });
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
    const pasos = Math.max(1, Math.ceil(paso / (1 / 60)));
    const deltaPaso = paso / pasos;

    for (let subpaso = 0; subpaso < pasos; subpaso += 1) {
      this.integrarEsferas(deltaPaso, tiempo + subpaso * deltaPaso, radioBase);
      this.resolverColisiones();
    }

    this.actualizarMatrices();
  }

  private integrarEsferas(paso: number, tiempo: number, radioBase: number): void {
    const direccion = this.modoInteraccion === 'repulsion' ? 1 : -1;
    const limiteX = this.anchoMundo * 0.57;
    const limiteY = this.altoMundo * 0.68;

    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esfera = this.esferas[indice];
      const fase = tiempo * esfera.velocidadFase + esfera.fase;
      let fuerzaX = Math.sin(fase + esfera.posicion.y * 0.14) * 0.32 * this.intensidad;
      let fuerzaY = Math.cos(fase * 0.73 + esfera.posicion.x * 0.11) * 0.38 * this.intensidad;
      let fuerzaZ = Math.sin(fase * 0.47 + esfera.posicion.z * 0.18) * 0.16 * this.intensidad;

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
        const magnitud = (7 + rapidez * 2.1) * peso * direccion;
        const magnitudNormal = Math.hypot(dxCercano, dyCercano);
        const normalX = magnitudNormal > 0.0001 ? dxCercano / magnitudNormal : 0;
        const normalY = magnitudNormal > 0.0001 ? dyCercano / magnitudNormal : 0;
        fuerzaX += normalX * magnitud + impulsoX * rapidez * peso * 1.4;
        fuerzaY += normalY * magnitud + impulsoY * rapidez * peso * 1.4;
        fuerzaZ += (0.6 + rapidez * 0.22) * peso * direccion;
      }

      for (const punto of this.puntosCuerpo) {
        const dx = esfera.posicion.x - punto.x;
        const dy = esfera.posicion.y - punto.y;
        const distancia = Math.hypot(dx, dy);
        const radio = radioBase * punto.radio;
        if (distancia >= radio || radio <= 0) continue;
        const peso = (1 - distancia / radio) ** 2 * punto.confianza * this.intensidadInteraccion;
        const magnitud = 3.8 * peso * direccion;
        fuerzaX += (distancia > 0.0001 ? dx / distancia : 0) * magnitud;
        fuerzaY += (distancia > 0.0001 ? dy / distancia : 0) * magnitud;
        fuerzaZ += 0.28 * peso * direccion;
      }

      esfera.velocidad.x += fuerzaX * paso;
      esfera.velocidad.y += fuerzaY * paso;
      esfera.velocidad.z += fuerzaZ * paso;
      esfera.velocidad.multiplyScalar(Math.exp(-0.42 * paso));
      esfera.velocidad.clampLength(0, 11);
      esfera.posicion.addScaledVector(esfera.velocidad, paso);

      if (esfera.posicion.x > limiteX || esfera.posicion.x < -limiteX) esfera.velocidad.x *= -0.82;
      if (esfera.posicion.y > limiteY || esfera.posicion.y < -limiteY) esfera.velocidad.y *= -0.82;
      esfera.posicion.x = THREE.MathUtils.clamp(esfera.posicion.x, -limiteX, limiteX);
      esfera.posicion.y = THREE.MathUtils.clamp(esfera.posicion.y, -limiteY, limiteY);
      esfera.posicion.z = THREE.MathUtils.clamp(esfera.posicion.z, -10, 9);
    }
  }

  private resolverColisiones(): void {
    const maxX = this.anchoMundo * 0.57;
    const maxY = this.altoMundo * 0.68;
    const minZ = -10;
    const celdasTotales = this.celdasX * this.celdasY * this.celdasZ;
    this.cabezasCeldas.fill(-1, 0, celdasTotales);

    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const posicion = this.esferas[indice].posicion;
      const x = THREE.MathUtils.clamp(Math.floor((posicion.x + maxX) / this.tamanoCelda), 0, this.celdasX - 1);
      const y = THREE.MathUtils.clamp(Math.floor((posicion.y + maxY) / this.tamanoCelda), 0, this.celdasY - 1);
      const z = THREE.MathUtils.clamp(Math.floor((posicion.z - minZ) / this.tamanoCelda), 0, this.celdasZ - 1);
      const celda = x + this.celdasX * (y + this.celdasY * z);
      this.siguienteEsfera[indice] = this.cabezasCeldas[celda];
      this.cabezasCeldas[celda] = indice;
    }

    const rangoX = Math.ceil(4.4 / this.tamanoCelda);
    const rangoY = rangoX;
    const rangoZ = rangoX;
    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esferaA = this.esferas[indice];
      const celdaX = THREE.MathUtils.clamp(Math.floor((esferaA.posicion.x + maxX) / this.tamanoCelda), 0, this.celdasX - 1);
      const celdaY = THREE.MathUtils.clamp(Math.floor((esferaA.posicion.y + maxY) / this.tamanoCelda), 0, this.celdasY - 1);
      const celdaZ = THREE.MathUtils.clamp(Math.floor((esferaA.posicion.z - minZ) / this.tamanoCelda), 0, this.celdasZ - 1);

      for (let z = Math.max(0, celdaZ - rangoZ); z <= Math.min(this.celdasZ - 1, celdaZ + rangoZ); z += 1) {
        for (let y = Math.max(0, celdaY - rangoY); y <= Math.min(this.celdasY - 1, celdaY + rangoY); y += 1) {
          for (let x = Math.max(0, celdaX - rangoX); x <= Math.min(this.celdasX - 1, celdaX + rangoX); x += 1) {
            const celda = x + this.celdasX * (y + this.celdasY * z);
            for (let siguiente = this.cabezasCeldas[celda]; siguiente !== -1; siguiente = this.siguienteEsfera[siguiente]) {
              if (siguiente <= indice) continue;
              this.resolverPar(esferaA, this.esferas[siguiente]);
            }
          }
        }
      }
    }
  }

  private resolverPar(esferaA: EsferaPersistente, esferaB: EsferaPersistente): void {
    const dx = esferaB.posicion.x - esferaA.posicion.x;
    const dy = esferaB.posicion.y - esferaA.posicion.y;
    const dz = esferaB.posicion.z - esferaA.posicion.z;
    const escalaA = esferaA.escala * THREE.MathUtils.lerp(0.82, 1.18, 1 - esferaA.profundidad);
    const escalaB = esferaB.escala * THREE.MathUtils.lerp(0.82, 1.18, 1 - esferaB.profundidad);
    const radio = escalaA + escalaB;
    const distanciaCuadrada = dx * dx + dy * dy + dz * dz;
    if (distanciaCuadrada >= radio * radio) return;

    const distancia = Math.sqrt(distanciaCuadrada);
    const normalX = distancia > 0.0001 ? dx / distancia : 1;
    const normalY = distancia > 0.0001 ? dy / distancia : 0;
    const normalZ = distancia > 0.0001 ? dz / distancia : 0;
    const masaA = Math.max(escalaA * escalaA * escalaA, 0.0005);
    const masaB = Math.max(escalaB * escalaB * escalaB, 0.0005);
    const inversaA = 1 / masaA;
    const inversaB = 1 / masaB;
    const sumaInversas = inversaA + inversaB;
    const solapamiento = (radio - distancia) * 0.82;
    const correccion = solapamiento / sumaInversas;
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
    const impulso = -(1 + 0.9) * velocidadRelativa / sumaInversas;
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
      const escalaProfundidad = THREE.MathUtils.lerp(0.82, 1.18, 1 - esfera.profundidad);
      escalaVector.setScalar(esfera.escala * escalaProfundidad);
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
