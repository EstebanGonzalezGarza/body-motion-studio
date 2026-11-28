import * as THREE from 'three';

interface Esfera {
  posicion: THREE.Vector3;
  velocidad: THREE.Vector3;
  fase: number;
  frecuencia: number;
  escala: number;
  profundidad: number;
}

export class SimuladorEsferas {
  readonly malla: THREE.InstancedMesh;
  cantidad: number;
  intensidad: number;
  private readonly esferas: Esfera[] = [];
  private readonly matriz = new THREE.Matrix4();
  private readonly punto = new THREE.Vector3();
  private readonly escalaVector = new THREE.Vector3();
  private semilla = 0x5f3759df;

  constructor(cantidad = 1500, intensidad = 0.7) {
    this.cantidad = cantidad;
    this.intensidad = intensidad;
    const geometria = new THREE.IcosahedronGeometry(1, 2);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xe7edf2,
      metalness: 1,
      roughness: 0.12,
      envMapIntensity: 1.7,
      clearcoat: 0.22,
      clearcoatRoughness: 0.1,
    });
    this.malla = new THREE.InstancedMesh(geometria, material, 3000);
    this.malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.malla.frustumCulled = false;
    this.malla.name = 'Esferas cromadas';
    this.generar(cantidad);
  }

  private aleatorio(): number {
    this.semilla |= 0;
    this.semilla = (this.semilla + 0x6d2b79f5) | 0;
    let valor = Math.imul(this.semilla ^ (this.semilla >>> 15), 1 | this.semilla);
    valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;
    return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
  }

  private generar(cantidad: number): void {
    this.esferas.length = 0;
    for (let indice = 0; indice < cantidad; indice += 1) {
      const angulo = this.aleatorio() * Math.PI * 2;
      const radio = Math.sqrt(this.aleatorio()) * 8.5;
      const profundidad = (this.aleatorio() - 0.5) * 9;
      const posicion = new THREE.Vector3(
        Math.cos(angulo) * radio,
        Math.sin(angulo) * radio * 0.62,
        profundidad,
      );
      this.esferas.push({
        posicion,
        velocidad: new THREE.Vector3((this.aleatorio() - 0.5) * 0.08, (this.aleatorio() - 0.5) * 0.08, (this.aleatorio() - 0.5) * 0.04),
        fase: this.aleatorio() * Math.PI * 2,
        frecuencia: 0.25 + this.aleatorio() * 0.55,
        escala: THREE.MathUtils.lerp(0.055, 0.23, Math.pow(this.aleatorio(), 2)),
        profundidad: (profundidad + 4.5) / 9,
      });
    }
    this.malla.count = cantidad;
    this.actualizarMatrices();
  }

  establecerCantidad(cantidad: number): void {
    const nueva = THREE.MathUtils.clamp(Math.round(cantidad), 500, 3000);
    if (nueva === this.cantidad) return;
    this.cantidad = nueva;
    this.generar(nueva);
  }

  establecerIntensidad(intensidad: number): void {
    this.intensidad = THREE.MathUtils.clamp(intensidad, 0, 2);
  }

  actualizar(delta: number, tiempo: number): void {
    const paso = Math.min(delta, 0.05);
    for (let indice = 0; indice < this.esferas.length; indice += 1) {
      const esfera = this.esferas[indice];
      const profundidadFase = esfera.fase;
      const fuerza = new THREE.Vector3(
        Math.sin(tiempo * esfera.frecuencia + profundidadFase) * 0.42,
        Math.cos(tiempo * esfera.frecuencia * 0.83 + profundidadFase * 1.7) * 0.5,
        Math.sin(tiempo * esfera.frecuencia * 0.61 + profundidadFase * 0.71) * 0.2,
      ).multiplyScalar(this.intensidad);
      esfera.velocidad.addScaledVector(fuerza, paso);
      esfera.velocidad.multiplyScalar(Math.exp(-1.35 * paso));
      esfera.posicion.addScaledVector(esfera.velocidad, paso);

      const limiteX = 9.5;
      const limiteY = 6.3;
      if (esfera.posicion.x > limiteX || esfera.posicion.x < -limiteX) esfera.velocidad.x *= -0.75;
      if (esfera.posicion.y > limiteY || esfera.posicion.y < -limiteY) esfera.velocidad.y *= -0.75;
      esfera.posicion.x = THREE.MathUtils.clamp(esfera.posicion.x, -limiteX, limiteX);
      esfera.posicion.y = THREE.MathUtils.clamp(esfera.posicion.y, -limiteY, limiteY);
    }
    this.actualizarMatrices();
  }

  private actualizarMatrices(): void {
    for (let indice = 0; indice < this.esferas.length; indice += 1) {
      const esfera = this.esferas[indice];
      const escalaProfundidad = THREE.MathUtils.lerp(0.78, 1.12, 1 - esfera.profundidad);
      const tamaño = esfera.escala * escalaProfundidad;
      this.punto.copy(esfera.posicion);
      this.escalaVector.setScalar(tamaño);
      this.matriz.compose(this.punto, new THREE.Quaternion(), this.escalaVector);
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
