import * as THREE from 'three';

export interface ControladorEsferasOpciones {
  cantidadInicial?: number;
  intensidadInicial?: number;
}

interface EsferaPersistente {
  posicion: THREE.Vector3;
  posicionObjetivo: THREE.Vector3;
  velocidad: THREE.Vector3;
  fase: number;
  frecuencia: number;
  escala: number;
  profundidadVisual: number;
}

export class ControladorEsferas {
  public readonly instancias: THREE.InstancedMesh;
  public cantidad: number;
  public intensidad: number;

  private readonly esferaEsferas: EsferaPersistente[] = [];
  private readonly matrizTemporal = new THREE.Matrix4();
  private readonly posicionTemporal = new THREE.Vector3();
  private readonly rotacionTemporal = new THREE.Quaternion();
  private readonly escalaTemporal = new THREE.Vector3();

  private readonly semillaAleatoria: () => number;

  constructor(opciones: ControladorEsferasOpciones = {}) {
    this.cantidad = opciones.cantidadInicial ?? 1500;
    this.intensidad = opciones.intensidadInicial ?? 0.75;

    let semilla = 0x5f3759df;
    this.semillaAleatoria = () => {
      semilla |= 0;
      semilla = (semilla + 0x6d2b79f5) | 0;
      let valor = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      valor = (valor + Math.imul(valor ^ (valor >>> 7), 61 | valor)) ^ valor;
      return ((valor ^ (valor >>> 14)) >>> 0) / 4294967296;
    };

    const geometria = new THREE.IcosahedronGeometry(1, 2);
    const material = new THREE.MeshPhysicalMaterial({
      color: 0xdfe7ed,
      metalness: 1,
      roughness: 0.13,
      envMapIntensity: 1.8,
      clearcoat: 0.18,
      clearcoatRoughness: 0.12,
    });

    this.instancias = new THREE.InstancedMesh(geometria, material, this.cantidad);
    this.instancias.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instancias.frustumCulled = false;
    this.instancias.name = 'Esferas cromadas persistentes';

    this.generarEsferas(this.cantidad);
  }

  private generarEsferas(cantidad: number): void {
    this.esferaEsferas.length = 0;

    for (let indice = 0; indice < cantidad; indice += 1) {
      const capa = this.semillaAleatoria();
      const radio = 3.4 + this.semillaAleatoria() * 5.4;
      const angulo = this.semillaAleatoria() * Math.PI * 2;
      const elevacion = (this.semillaAleatoria() - 0.5) * Math.PI;
      const profundidad = -4 + this.semillaAleatoria() * 10;

      const posicion = new THREE.Vector3(
        Math.cos(angulo) * radio * (0.72 + capa * 0.28),
        Math.sin(elevacion) * 5.2 + (this.semillaAleatoria() - 0.5) * 2.2,
        profundidad,
      );

      const escala = THREE.MathUtils.lerp(0.055, 0.24, Math.pow(this.semillaAleatoria(), 2.3));

      this.esferaEsferas.push({
        posicion,
        posicionObjetivo: posicion.clone(),
        velocidad: new THREE.Vector3(
          (this.semillaAleatoria() - 0.5) * 0.008,
          (this.semillaAleatoria() - 0.5) * 0.008,
          (this.semillaAleatoria() - 0.5) * 0.004,
        ),
        fase: this.semillaAleatoria() * Math.PI * 2,
        frecuencia: 0.18 + this.semillaAleatoria() * 0.34,
        escala,
        profundidadVisual: (profundidad + 4) / 10,
      });
    }

    this.instancias.count = cantidad;
  }

  public establecerCantidad(nuevaCantidad: number): void {
    const cantidadSegura = THREE.MathUtils.clamp(Math.round(nuevaCantidad), 1, 3000);
    if (cantidadSegura === this.cantidad) return;

    this.cantidad = cantidadSegura;
    this.generarEsferas(cantidadSegura);
  }

  public establecerIntensidad(nuevaIntensidad: number): void {
    this.intensidad = THREE.MathUtils.clamp(nuevaIntensidad, 0, 2);
  }

  public actualizar(intervaloSegundos: number, tiempoSegundos: number): void {
    const intervaloLimitado = Math.min(intervaloSegundos, 1 / 20);

    for (let indice = 0; indice < this.esferaEsferas.length; indice += 1) {
      const esfera = this.esferaEsferas[indice];

      const movimientoX = Math.sin(tiempoSegundos * esfera.frecuencia + esfera.fase) * 0.09;
      const movimientoY = Math.cos(tiempoSegundos * esfera.frecuencia * 0.73 + esfera.fase * 1.31) * 0.11;
      const movimientoZ = Math.sin(tiempoSegundos * esfera.frecuencia * 0.47 + esfera.fase * 0.67) * 0.06;

      esfera.posicionObjetivo.set(
        esfera.posicion.x + movimientoX * this.intensidad * intervaloLimitado,
        esfera.posicion.y + movimientoY * this.intensidad * intervaloLimitado,
        esfera.posicion.z + movimientoZ * this.intensidad * intervaloLimitado,
      );

      const fuerza = esfera.posicionObjetivo.clone().sub(esfera.posicion).multiplyScalar(0.032);
      esfera.velocidad.addScaledVector(fuerza, intervaloLimitado * 60);
      esfera.velocidad.multiplyScalar(Math.pow(0.965, intervaloLimitado * 60));
      esfera.posicion.addScaledVector(esfera.velocidad, intervaloLimitado * 60);

      const escalaLejana = THREE.MathUtils.lerp(0.82, 1.12, 1 - esfera.profundidadVisual);
      const escala = esfera.escala * escalaLejana;

      this.posicionTemporal.copy(esfera.posicion);
      this.rotacionTemporal.identity();
      this.escalaTemporal.set(escala, escala, escala);
      this.matrizTemporal.compose(this.posicionTemporal, this.rotacionTemporal, this.escalaTemporal);
      this.instancias.setMatrixAt(indice, this.matrizTemporal);
    }

    this.instancias.instanceMatrix.needsUpdate = true;
  }

  public liberar(): void {
    this.instancias.geometry.dispose();
    const material = this.instancias.material;
    if (Array.isArray(material)) {
      material.forEach((elemento) => elemento.dispose());
    } else {
      material.dispose();
    }
  }
}
