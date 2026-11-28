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

export class SimuladorEsferas {
  readonly malla: THREE.InstancedMesh;
  cantidad: number;
  intensidad: number;
  intensidadInteraccion = 1;
  radioInfluencia = 0.19;
  modoInteraccion: 'repulsion' | 'atraccion' = 'repulsion';

  private readonly esferas: EsferaPersistente[] = [];
  private readonly manos: ManoInterna[] = [this.crearMano(), this.crearMano()];
  private readonly matriz = new THREE.Matrix4();
  private readonly rotacion = new THREE.Quaternion();
  private readonly escalaVector = new THREE.Vector3();
  private anchoMundo = 24;
  private altoMundo = 14;
  private semilla = 0x5f3759df;

  constructor(cantidad = 1500, intensidad = 0.7) {
    this.cantidad = THREE.MathUtils.clamp(Math.round(cantidad), 500, 3000);
    this.intensidad = intensidad;
    const geometria = new THREE.SphereGeometry(1, 18, 14);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xe9f0f5,
      metalness: 1,
      roughness: 0.075,
      envMapIntensity: 2.15,
      clearcoat: 0.32,
      clearcoatRoughness: 0.08,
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
      const profundidad = (this.aleatorio() - 0.5) * 20;
      const posicion = new THREE.Vector3(
        Math.cos(angulo) * radio * this.anchoMundo,
        Math.sin(angulo) * radio * this.altoMundo * 1.5,
        profundidad,
      );
      const forma = this.aleatorio();
      let escala: number;
      if (forma < 0.004) escala = 1.05 + this.aleatorio() * 0.8;
      else if (forma < 0.045) escala = 0.35 + this.aleatorio() * 0.5;
      else escala = 0.045 + Math.pow(this.aleatorio(), 2.4) * 0.22;

      this.esferas.push({
        posicion,
        velocidad: new THREE.Vector3((this.aleatorio() - 0.5) * 0.04, (this.aleatorio() - 0.5) * 0.04, (this.aleatorio() - 0.5) * 0.025),
        fase: this.aleatorio() * Math.PI * 2,
        velocidadFase: 0.22 + this.aleatorio() * 0.72,
        escala,
        profundidad: profundidad / 20 + 0.5,
      });
    }
    this.malla.count = this.cantidad;
  }

  establecerDimensionesMundo(ancho: number, alto: number): void {
    this.anchoMundo = ancho;
    this.altoMundo = alto;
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
  }

  actualizar(delta: number, tiempo: number): void {
    const paso = Math.min(delta, 0.04);
    const radioBase = this.radioInfluencia * this.altoMundo;

    for (let indice = 0; indice < this.cantidad; indice += 1) {
      const esfera = this.esferas[indice];
      const fase = tiempo * esfera.velocidadFase + esfera.fase;
      let fuerzaX = Math.sin(fase + esfera.posicion.y * 0.14) * 0.13 * this.intensidad;
      let fuerzaY = Math.cos(fase * 0.73 + esfera.posicion.x * 0.11) * 0.16 * this.intensidad;
      let fuerzaZ = Math.sin(fase * 0.47 + esfera.posicion.z * 0.18) * 0.07 * this.intensidad;

      for (const mano of this.manos) {
        if (!mano.activa || mano.confianza < 0.12) continue;
        const manoX = (0.5 - mano.x) * this.anchoMundo;
        const manoY = (0.5 - mano.y) * this.altoMundo;
        const velocidadX = -mano.velocidadX * this.anchoMundo;
        const velocidadY = -mano.velocidadY * this.altoMundo;
        const rapidez = Math.min(Math.hypot(velocidadX, velocidadY), 8);
        const impulsoX = rapidez > 0.001 ? velocidadX / rapidez : 0;
        const impulsoY = rapidez > 0.001 ? velocidadY / rapidez : 0;

        let dx = esfera.posicion.x - manoX;
        let dy = esfera.posicion.y - manoY;
        let distancia = Math.hypot(dx, dy);
        let radio = radioBase;
        if (distancia > radio * 1.25) {
          for (const punta of mano.puntas) {
            dx = esfera.posicion.x - (0.5 - punta.x) * this.anchoMundo;
            dy = esfera.posicion.y - (0.5 - punta.y) * this.altoMundo;
            distancia = Math.hypot(dx, dy);
            radio = radioBase * 0.58;
            if (distancia < radio * 1.25) break;
          }
        }
        if (distancia >= radio || radio <= 0) continue;

        const proporcion = 1 - distancia / radio;
        const peso = proporcion * proporcion * mano.confianza * this.intensidadInteraccion;
        const normalX = distancia > 0.0001 ? dx / distancia : 0;
        const normalY = distancia > 0.0001 ? dy / distancia : 0;
        const direccion = this.modoInteraccion === 'repulsion' ? 1 : -1;
        const magnitud = (3.4 + rapidez * 1.25) * peso * direccion;
        fuerzaX += normalX * magnitud + impulsoX * rapidez * peso * 0.85;
        fuerzaY += normalY * magnitud + impulsoY * rapidez * peso * 0.85;
        fuerzaZ += (0.18 + rapidez * 0.12) * peso * (this.modoInteraccion === 'repulsion' ? 1 : -1);
      }

      esfera.velocidad.x += fuerzaX * paso;
      esfera.velocidad.y += fuerzaY * paso;
      esfera.velocidad.z += fuerzaZ * paso;
      const amortiguacion = Math.exp(-1.25 * paso);
      esfera.velocidad.multiplyScalar(amortiguacion);
      esfera.velocidad.clampLength(0, 6.5);
      esfera.posicion.addScaledVector(esfera.velocidad, paso);

      const limiteX = this.anchoMundo * 0.57;
      const limiteY = this.altoMundo * 0.68;
      if (esfera.posicion.x > limiteX || esfera.posicion.x < -limiteX) esfera.velocidad.x *= -0.68;
      if (esfera.posicion.y > limiteY || esfera.posicion.y < -limiteY) esfera.velocidad.y *= -0.68;
      esfera.posicion.x = THREE.MathUtils.clamp(esfera.posicion.x, -limiteX, limiteX);
      esfera.posicion.y = THREE.MathUtils.clamp(esfera.posicion.y, -limiteY, limiteY);
      esfera.posicion.z = THREE.MathUtils.clamp(esfera.posicion.z, -10, 9);
    }

    this.actualizarMatrices();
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
