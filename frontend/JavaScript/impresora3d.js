import * as THREE from "./three/three.module.min.js";
import { RoomEnvironment } from "./three/RoomEnvironment.js";
import { mergeGeometries } from "./three/BufferGeometryUtils.js";
import { FORMAS_NOMBRE, FORMAS_LOGO } from "./three/formas-zunox.js";

const FONDO = "#0a1018";
const ALTO_SKIRT = 0.25;
const ANCHO_NOMBRE = 167;
const ANCHO_SKIRT = 0.6;
const Z_BOQUILLA = 12;
const CAPAS = 24;
const CAPAS_MOVIL = 16;
const DURACION = 32000;
const TURNO = DURACION / 2;
const INICIO = 900;
const FIN_IMPRESION = 12560;
const TIEMPO_IMPRESION = FIN_IMPRESION - INICIO;
const FIN_ESTACIONAMIENTO = 13300;
const RETIRO = 15150;
const TRANSITO_FILAMENTO = 1000;
const MUESTRAS_TUBO = 48;

function azarSembrado(semilla) {
    return function siguiente() {
        semilla = (Math.imul(1664525, semilla) + 1013904223) >>> 0;
        return semilla / 4294967296;
    };
}

function superficie(ancho, alto) {
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    return lienzo.getContext("2d");
}

function fondoTaller(resolucion) {
    const ctx = superficie(resolucion, resolucion);
    ctx.scale(resolucion / 768, resolucion / 640);
    const azar = azarSembrado(41);
    const degradado = ctx.createLinearGradient(0, 0, 0, 640);
    degradado.addColorStop(0, "#080b11");
    degradado.addColorStop(0.63, "#131f2a");
    degradado.addColorStop(1, FONDO);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, 768, 640);

    for (let i = 0; i < 26; i++) {
        const x = 30 + azar() * 708;
        const y = 70 + azar() * 375;
        const radio = 9 + azar() * 38;
        const color = i % 3 === 0 ? "0, 229, 255" : "255, 179, 92";
        const halo = ctx.createRadialGradient(x, y, radio * 0.13, x, y, radio);
        halo.addColorStop(0, `rgba(${color}, ${0.08 + azar() * 0.13})`);
        halo.addColorStop(0.55, `rgba(${color}, 0.04)`);
        halo.addColorStop(1, `rgba(${color}, 0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
    }

    const textura = new THREE.CanvasTexture(ctx.canvas);
    textura.colorSpace = THREE.SRGBColorSpace;
    return textura;
}

function texturasChapa(grande) {
    const color = superficie(grande, grande);
    const rugosidad = superficie(grande, grande);
    const imagenColor = color.createImageData(grande, grande);
    const imagenRugosidad = rugosidad.createImageData(grande, grande);
    const azar = azarSembrado(95);
    for (let i = 0; i < imagenColor.data.length; i += 4) {
        const grano = Math.floor(12 + azar() * 19 + azar() * 9);
        imagenColor.data[i] = grano;
        imagenColor.data[i + 1] = grano + 2;
        imagenColor.data[i + 2] = grano + 4;
        imagenColor.data[i + 3] = 255;
        const mate = 146 + grano * 2;
        imagenRugosidad.data[i] = mate;
        imagenRugosidad.data[i + 1] = mate;
        imagenRugosidad.data[i + 2] = mate;
        imagenRugosidad.data[i + 3] = 255;
    }
    color.putImageData(imagenColor, 0, 0);
    rugosidad.putImageData(imagenRugosidad, 0, 0);

    color.fillStyle = "rgba(170, 181, 187, 0.26)";
    for (let i = 0; i < 12500; i++) {
        const lado = (1 + azar() * 2.3) * grande / 1024;
        color.fillRect(azar() * grande, azar() * grande, lado, lado * 0.8);
    }

    color.scale(grande / 1024, grande / 1024);
    rugosidad.scale(grande / 1024, grande / 1024);
    for (let i = 0; i < 16; i++) {
        const x = 80 + azar() * 814;
        const y = 52 + azar() * 916;
        const dx = 12 + azar() * 108;
        const dy = (azar() - 0.5) * 55;
        for (const ctx of [color, rugosidad]) {
            ctx.strokeStyle = ctx === color ? "rgba(189, 195, 199, 0.19)" : "rgba(45, 45, 45, 0.25)";
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + dx * 0.7, y + dy * 0.36, x + dx, y + dy);
            ctx.stroke();
        }
    }

    color.strokeStyle = "rgba(197, 207, 220, 0.29)";
    color.lineWidth = 2;
    color.strokeRect(24, 24, 976, 976);
    for (const x of [34, 990]) {
        for (const y of [34, 990]) {
            color.beginPath();
            color.moveTo(x, y);
            color.lineTo(x + Math.sign(512 - x) * 57, y);
            color.lineTo(x, y + Math.sign(512 - y) * 57);
            color.closePath();
            color.stroke();
        }
    }
    const mapa = new THREE.CanvasTexture(color.canvas);
    mapa.colorSpace = THREE.SRGBColorSpace;
    return { mapa, mapaRugosidad: new THREE.CanvasTexture(rugosidad.canvas) };
}

function crearModelo(escena, guardar, resolucion) {
    const negro = guardar(new THREE.MeshStandardMaterial({ color: 0x20262d, metalness: 0.6, roughness: 0.43 }));
    const ranura = guardar(new THREE.MeshStandardMaterial({ color: 0x080a0d, roughness: 0.76 }));
    const carcasa = guardar(new THREE.MeshStandardMaterial({ color: 0x21262b, roughness: 0.5 }));
    const datosTubo = new Uint8Array(MUESTRAS_TUBO * 4);
    const mapaTubo = guardar(new THREE.DataTexture(datosTubo, MUESTRAS_TUBO, 1));
    carcasa.onBeforeCompile = (shader) => {
        shader.uniforms.mapaFilamento = { value: mapaTubo };
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nattribute float tubo;\nvarying float vTubo;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTubo = tubo;");
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nuniform sampler2D mapaFilamento;\nvarying float vTubo;")
            .replace("#include <color_fragment>", "#include <color_fragment>\n"
                + "if (vTubo >= 1.0) diffuseColor.rgb = texture2D(mapaFilamento, vec2(vTubo - 1.0, 0.5)).rgb;");
    };
    const aspas = guardar(new THREE.MeshStandardMaterial({ color: 0x38434b, roughness: 0.46 }));
    const cromado = guardar(new THREE.MeshStandardMaterial({ color: 0xc1c9d0, metalness: 1, roughness: 0.2 }));
    const aluminio = guardar(new THREE.MeshStandardMaterial({ color: 0x8e969d, metalness: 0.8, roughness: 0.33 }));
    const bronce = guardar(new THREE.MeshStandardMaterial({ color: 0xdb9a54, metalness: 0.74, roughness: 0.28 }));
    const led = guardar(new THREE.MeshStandardMaterial({
        color: 0xffd3a2, emissive: 0xffb35c, emissiveIntensity: 2
    }));

    const lotes = new Map();

    function agregar(grupo, material, geometria, x, y, z, esTubo = false) {
        geometria.translate(x, y, z);
        if (!lotes.has(grupo)) {
            lotes.set(grupo, new Map());
        }
        const materiales = lotes.get(grupo);
        if (!materiales.has(material)) {
            materiales.set(material, []);
        }
        const sinIndice = geometria.index ? geometria.toNonIndexed() : geometria;
        if (material === carcasa) {
            const datos = new Float32Array(sinIndice.attributes.position.count);
            if (esTubo) {
                for (let i = 0; i < datos.length; i++) {
                    datos[i] = 1 + sinIndice.attributes.uv.getX(i);
                }
            }
            sinIndice.setAttribute("tubo", new THREE.BufferAttribute(datos, 1));
        }
        materiales.get(material).push(guardar(sinIndice));
        if (sinIndice !== geometria) {
            geometria.dispose();
        }
    }

    function caja(grupo, material, a, h, p, x, y, z) {
        agregar(grupo, material, new THREE.BoxGeometry(a, h, p), x, y, z);
    }

    function cilindro(grupo, material, radio, alto, x, y, z, giroX = 0, giroZ = 0, segmentos = 20) {
        const geometria = new THREE.CylinderGeometry(radio, radio, alto, segmentos);
        geometria.rotateX(giroX).rotateZ(giroZ);
        agregar(grupo, material, geometria, x, y, z);
    }

    function perfil(grupo, ancho, alto, x, y, z) {
        caja(grupo, negro, ancho, alto, 17, x, y, z);
        const vertical = alto > ancho;
        for (const borde of [-5, 5]) {
            caja(grupo, ranura, vertical ? 1.4 : ancho - 2, vertical ? alto - 2 : 1.4, 0.4,
                x + (vertical ? borde : 0), y + (vertical ? 0 : borde), z + 8.6);
        }
    }

    const base = new THREE.Group();
    const cama = new THREE.Group();
    const portico = new THREE.Group();
    const carro = new THREE.Group();
    escena.add(base, cama, portico);
    portico.add(carro);

    for (const signo of [-1, 1]) {
        const x = 132 * signo;
        perfil(base, 19, 175, x, 66, -65);
        caja(base, negro, 19, 20, 232, x, -24, -5);
        caja(base, ranura, 22, 9, 28, x, -38, 86);
        cilindro(base, aluminio, 3.5, 157, x - signo * 14, 67, -66);
        caja(portico, carcasa, 23, 38, 23, x, 44, -43);
    }
    perfil(base, 283, 19, 0, 154, -65);
    perfil(base, 268, 20, 0, -24, 104);
    caja(base, negro, 49, 8, 169, 0, -15, -1);

    const { mapa, mapaRugosidad } = texturasChapa(resolucion);
    const pei = guardar(new THREE.MeshStandardMaterial({
        map: guardar(mapa), roughnessMap: guardar(mapaRugosidad),
        bumpMap: mapaRugosidad, bumpScale: 0.16, roughness: 0.93, metalness: 0.12
    }));
    const chapa = new THREE.Mesh(guardar(new THREE.BoxGeometry(247, 2, 191)), [
        negro, negro, pei, negro, negro, negro
    ]);
    chapa.position.y = -1;
    chapa.receiveShadow = true;
    cama.add(chapa);
    caja(cama, aluminio, 249, 1.5, 193, 0, -2.8, 0);
    caja(cama, negro, 253, 5, 197, 0, -6, 0);
    for (const x of [-94, 94]) {
        caja(cama, carcasa, 17, 2, 13, x, -0.2, 91);
        cilindro(cama, cromado, 2, 1, x, 1.1, 92);
    }

    for (const y of [33, 59]) {
        cilindro(portico, cromado, 4, 276, 0, y, -43, 0, Math.PI / 2);
    }
    caja(portico, ranura, 271, 3.6, 4, 0, 46, -45);

    caja(carro, negro, 47, 39, 12, 0, 46, -34);
    caja(carro, carcasa, 42, 37, 40, 0, 39, -9);
    caja(carro, negro, 45, 42, 9, 0, 40, 14);
    caja(carro, ranura, 35, 30, 1.2, 0, 39, 19);
    caja(carro, aluminio, 19, 10, 15, 0, 11, Z_BOQUILLA);
    cilindro(carro, bronce, 4.9, 4.5, 0, 5.2, Z_BOQUILLA, 0, 0, 6);
    agregar(carro, bronce, new THREE.CylinderGeometry(3.1, 0.85, 3.4, 18), 0, 1.65, Z_BOQUILLA);
    caja(carro, led, 7, 1.3, 2, -8.9, 8.3, 17.7);
    caja(carro, led, 7, 1.3, 2, 8.9, 8.3, 17.7);

    const giroFrente = Math.PI / 2;
    for (const x of [-18, 18]) {
        for (const y of [23, 57]) {
            cilindro(carro, aluminio, 1.6, 1.4, x, y, 19.3, giroFrente, 0, 8);
        }
    }

    function ventilador(radio, x, y, z, lateral = false) {
        const soporte = new THREE.Group();
        soporte.position.set(x, y, z);
        soporte.rotation.y = lateral ? Math.PI / 2 : 0;
        carro.add(soporte);
        const giro = new THREE.Group();
        soporte.add(giro);

        agregar(soporte, carcasa, new THREE.TorusGeometry(radio, 1.55, 8, 36), 0, 0, 0);
        cilindro(soporte, ranura, radio, 1.2, 0, 0, -2.6, giroFrente);
        cilindro(giro, aluminio, radio * 0.25, 2.7, 0, 0, -0.2, giroFrente);
        const aspa = new THREE.Shape();
        aspa.moveTo(radio * 0.2, 0);
        aspa.quadraticCurveTo(radio * 0.72, -radio * 0.36, radio * 0.88, -radio * 0.18);
        aspa.quadraticCurveTo(radio * 0.97, radio * 0.21, radio * 0.7, radio * 0.39);
        aspa.quadraticCurveTo(radio * 0.59, radio * 0.13, radio * 0.2, radio * 0.17);
        aspa.closePath();
        for (let i = 0; i < 7; i++) {
            const geometria = new THREE.ExtrudeGeometry(aspa, { depth: 0.85, bevelEnabled: false, curveSegments: 4 });
            geometria.rotateZ(i * Math.PI * 2 / 7);
            agregar(giro, aspas, geometria, 0, 0, -0.2);
        }
        return giro;
    }

    const frente = ventilador(14.5, 0, 40, 20.8);
    caja(carro, carcasa, 8, 27, 26, 23, 37, -10);
    const costado = ventilador(10.5, 28, 38, -10, true);

    for (const lado of [-1, 1]) {
        const ruta = new THREE.CubicBezierCurve3(
            new THREE.Vector3(-54, 94, -69),
            new THREE.Vector3(-36, 82, -60),
            new THREE.Vector3(lado * 6, 102, -12),
            new THREE.Vector3(lado * 5, 58, -8)
        );
        agregar(carro, lado < 0 ? ranura : carcasa,
            new THREE.TubeGeometry(ruta, 20, lado < 0 ? 1.45 : 1.1, 6), 0, 0, 0, lado > 0);
    }

    for (const [grupo, materiales] of lotes) {
        for (const [material, geometrias] of materiales) {
            const geometria = guardar(mergeGeometries(geometrias));
            const malla = new THREE.Mesh(geometria, material);
            malla.castShadow = grupo !== base && grupo !== cama && grupo !== frente && grupo !== costado;
            malla.receiveShadow = true;
            grupo.add(malla);
            geometrias.forEach((origen) => {
                origen.dispose();
                guardar(origen, false);
            });
        }
    }

    const luz = new THREE.SpotLight(0xffad65, 2200, 120, 0.92, 0.68, 2);
    luz.position.set(0, 13, Z_BOQUILLA + 5);
    luz.target.position.set(0, -20, Z_BOQUILLA + 6);
    carro.add(luz, luz.target);
    const blanca = new THREE.PointLight(0xfff3e7, 36, 45, 2);
    blanca.position.set(0, 7, Z_BOQUILLA + 1);
    carro.add(blanca);

    return { cama, portico, carro, frente, costado, luz, blanca, pei, mapaTubo };
}

function armarFormas(contornos) {
    return contornos.map(([brillo, borde, huecos]) => {
        const forma = new THREE.Shape(borde.map(([x, y]) => new THREE.Vector2(x, y)));
        forma.holes = huecos.map((hueco) => new THREE.Path(hueco.map(([x, y]) => new THREE.Vector2(x, y))));
        return { forma, brillo };
    });
}

function crearSkirt(ancho, largo, guardar) {
    const a = ancho / 2 + 3.8;
    const b = largo / 2 + 3.8;
    const radio = Math.min(7, a, b);
    const puntos = [];
    const vertices = [];

    for (let esquina = 0; esquina < 4; esquina++) {
        const inicio = Math.PI + esquina * Math.PI / 2;
        const centroX = esquina === 0 || esquina === 3 ? -a + radio : a - radio;
        const centroZ = esquina < 2 ? -b + radio : b - radio;
        for (let i = 0; i <= 8; i++) {
            const angulo = inicio + i * Math.PI / 16;
            const dx = Math.cos(angulo);
            const dz = Math.sin(angulo);
            puntos.push({ x: centroX + dx * radio, z: centroZ + dz * radio, dx, dz });
        }
    }

    function borde(punto, lado, alto) {
        return [punto.x + punto.dx * ANCHO_SKIRT * lado / 2, alto, punto.z + punto.dz * ANCHO_SKIRT * lado / 2];
    }

    function cara(a, b, c, d) {
        vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    }

    const segmentos = [];
    let longitud = 0;
    for (let i = 0; i < puntos.length; i++) {
        const p = puntos[i];
        const q = puntos[(i + 1) % puntos.length];
        const exteriorP = borde(p, 1, ALTO_SKIRT);
        const exteriorQ = borde(q, 1, ALTO_SKIRT);
        const interiorP = borde(p, -1, ALTO_SKIRT);
        const interiorQ = borde(q, -1, ALTO_SKIRT);
        cara(interiorP, interiorQ, exteriorQ, exteriorP);
        cara(exteriorP, exteriorQ, borde(q, 1, 0), borde(p, 1, 0));
        cara(interiorQ, interiorP, borde(p, -1, 0), borde(q, -1, 0));

        const distancia = Math.hypot(q.x - p.x, q.z - p.z);
        segmentos.push({ p, q, desde: longitud, distancia });
        longitud += distancia;
    }

    const geometria = guardar(new THREE.BufferGeometry());
    geometria.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometria.computeVertexNormals();
    const malla = new THREE.Mesh(geometria, guardar(new THREE.MeshStandardMaterial({
        roughness: 0.55, side: THREE.DoubleSide
    })));
    malla.castShadow = true;
    return { malla, segmentos, longitud, iniciada: false };
}

function prepararRelleno(formas, centro, escala, ancho, esLogo) {
    const formasEnCama = formas.map(({ forma }) => [forma, ...forma.holes].map((contorno) =>
        contorno.getPoints().map(({ x, y }) => ({ x: (x - centro.x) * escala, z: (y - centro.y) * escala }))));
    const tramos = [];
    let longitud = 0;
    let anterior;
    let haciaAbajo = true;

    function agregar(punto, extruye) {
        if (anterior) {
            const distancia = Math.hypot(punto.x - anterior.x, punto.z - anterior.z);
            if (distancia > 0) {
                tramos.push({ inicio: anterior, fin: punto, desde: longitud, distancia, extruye });
                longitud += distancia;
            }
        }
        anterior = punto;
    }

    // Cuatro pasadas por capa, con la misma escala de distancia para los dos trabajos.
    for (let columna = 0; columna < 4; columna++) {
        const x = interpolar(-ancho / 2 + 0.4, ancho / 2 - 0.4, columna / 3);
        const franjas = [];
        for (const contornos of formasEnCama) {
            const cruces = [];
            for (const borde of contornos) {
                for (let i = 0; i < borde.length; i++) {
                    const a = borde[i];
                    const b = borde[(i + 1) % borde.length];
                    if ((a.x <= x && x < b.x) || (b.x <= x && x < a.x)) {
                        cruces.push(interpolar(a.z, b.z, (x - a.x) / (b.x - a.x)));
                    }
                }
            }
            cruces.sort((a, b) => a - b);
            for (let i = 0; i + 1 < cruces.length; i += 2) {
                const margen = Math.min(0.24, (cruces[i + 1] - cruces[i]) / 4);
                franjas.push([cruces[i] + margen, cruces[i + 1] - margen]);
            }
        }
        franjas.sort((a, b) => a[0] - b[0]);
        const arriba = esLogo || columna % 2 === 0;
        const [inicio, fin] = arriba ? franjas[0] : franjas.at(-1);
        const largo = Math.min(fin - inicio, esLogo ? 20 : 12);
        const medio = esLogo ? (inicio + fin) / 2 : 0;
        const desde = THREE.MathUtils.clamp(medio - largo / 2, inicio, fin - largo);
        const hasta = desde + largo;
        agregar({ x, z: haciaAbajo ? desde : hasta }, false);
        agregar({ x, z: haciaAbajo ? hasta : desde }, true);
        haciaAbajo = !haciaAbajo;
    }
    return { tramos, longitud };
}

function posicionRelleno({ tramos, longitud }, avance, haciaDerecha) {
    const recorrido = (haciaDerecha ? avance : 1 - avance) * longitud;
    const tramo = tramos.find(({ desde, distancia }) => recorrido < desde + distancia) ?? tramos.at(-1);
    const { inicio, fin, desde, distancia, extruye } = tramo;
    const paso = THREE.MathUtils.clamp((recorrido - desde) / distancia, 0, 1);
    return {
        x: interpolar(inicio.x, fin.x, paso),
        z: interpolar(inicio.z, fin.z, paso),
        salto: extruye ? 0 : 1.3 * Math.sin(Math.PI * paso)
    };
}

function materialPieza(esLogo, estilo, guardar) {
    const material = guardar(new THREE.MeshStandardMaterial({
        roughness: 0.48, vertexColors: true, toneMapped: !esLogo, ...estilo
    }));
    // Sombreado del cord?n en las caras verticales, con filtrado cuando queda lejos.
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vCordon;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCordon = vec2(position.y, abs(normal.y));");
        shader.fragmentShader = shader.fragmentShader
            .replace("#include <common>", "#include <common>\nvarying vec2 vCordon;")
            .replace("#include <color_fragment>", `#include <color_fragment>
                float estria = sin(vCordon.x * 3.14159);
                float detalle = 1.0 - smoothstep(0.45, 1.3, fwidth(vCordon.x));
                diffuseColor.rgb *= mix(1.0, 0.71 + 0.33 * estria, detalle * (1.0 - vCordon.y));
            `);
    };
    return material;
}

function extraerCaras(geometria, rangos, guardar) {
    const caras = guardar(new THREE.BufferGeometry());
    for (const atributo of ["position", "normal", "color"]) {
        const origen = geometria.attributes[atributo].array;
        const datos = new Float32Array(rangos.reduce((total, { count }) => total + count * 3, 0));
        let destino = 0;
        for (const { start, count } of rangos) {
            datos.set(origen.subarray(start * 3, (start + count) * 3), destino);
            destino += count * 3;
        }
        caras.setAttribute(atributo, new THREE.BufferAttribute(datos, 3));
    }
    return caras;
}

function crearPieza(formas, ancho, cama, guardar, esLogo = false) {
    if (!formas.length) {
        throw new Error("La pieza no tiene contornos");
    }

    const grupo = new THREE.Group();
    const cuerpo = new THREE.Group();
    cama.add(grupo);
    grupo.add(cuerpo);
    const geometria = guardar(new THREE.ExtrudeGeometry(formas.map(({ forma }) => forma), {
        depth: 1, bevelEnabled: false, curveSegments: 7
    }));
    geometria.computeBoundingBox();
    const { min, max } = geometria.boundingBox;
    const vertices = geometria.attributes.position;
    const colores = new Float32Array(vertices.count * 3);
    for (const [indice, { start, count }] of geometria.groups.entries()) {
        const brillo = formas[Math.floor(indice / 2)].brillo;
        let superior = min.y;
        let inferior = max.y;
        if (esLogo) {
            superior = Infinity;
            inferior = -Infinity;
            for (let i = start; i < start + count; i++) {
                superior = Math.min(superior, vertices.getY(i));
                inferior = Math.max(inferior, vertices.getY(i));
            }
        }
        for (let i = start; i < start + count; i++) {
            const gradiente = esLogo && brillo !== 1.2
                ? (vertices.getY(i) - superior) / (inferior - superior || 1) : 0;
            colores[i * 3] = brillo;
            colores[i * 3 + 1] = brillo * (1 - 0.56 * gradiente);
            colores[i * 3 + 2] = brillo * (1 - 0.24 * gradiente);
        }
    }
    geometria.setAttribute("color", new THREE.BufferAttribute(colores, 3));
    const paredes = geometria.groups.filter((_, i) => i % 2 === 1);
    const tapas = geometria.groups.filter((_, i) => i % 2 === 0)
        .map(({ start, count }) => ({ start, count: count / 2 }));
    geometria.clearGroups();
    const centro = geometria.boundingBox.getCenter(new THREE.Vector3());
    const medidas = geometria.boundingBox.getSize(new THREE.Vector3());
    const escala = ancho / medidas.x;

    // El eje vertical del SVG pasa a la profundidad de la chapa.
    geometria.translate(-centro.x, -centro.y, 0);
    geometria.scale(escala, escala, 1);
    geometria.rotateX(Math.PI / 2);
    geometria.translate(0, 1, 0);
    const largo = medidas.y * escala;

    const corte = new THREE.Plane(new THREE.Vector3(-1, 0, 0));
    const mallaCapas = guardar(new THREE.InstancedMesh(extraerCaras(geometria, [...paredes, ...tapas], guardar),
        materialPieza(esLogo, {}, guardar), CAPAS));
    const actual = new THREE.Mesh(geometria, materialPieza(esLogo, {
        clippingPlanes: [corte], clipShadows: true
    }, guardar));
    const matriz = new THREE.Matrix4();
    const tono = new THREE.Color();
    for (let i = 0; i < CAPAS; i++) {
        mallaCapas.setMatrixAt(i, matriz.makeTranslation(0, i, 0));
        mallaCapas.setColorAt(i, tono);
    }
    mallaCapas.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mallaCapas.frustumCulled = false;
    for (const malla of [mallaCapas, actual]) {
        malla.castShadow = true;
        malla.receiveShadow = true;
        cuerpo.add(malla);
    }

    const skirt = crearSkirt(ancho, largo, guardar);
    grupo.add(skirt.malla);
    grupo.visible = false;
    const relleno = prepararRelleno(formas, centro, escala, ancho, esLogo);
    return {
        grupo, cuerpo, corte, mallaCapas, actual, skirt, relleno, tono, esLogo, depositos: [],
        altura: esLogo ? 28 : 14, inicio: 0, capas: CAPAS, trabajo: -1
    };
}

function interpolar(a, b, t) {
    return a + (b - a) * t;
}

function suave(t) {
    const p = THREE.MathUtils.clamp(t, 0, 1);
    return p * p * (3 - 2 * p);
}

function pasadaSkirt(skirt, avance) {
    const recorrido = skirt.longitud * avance;
    const encontrado = skirt.segmentos.findIndex((segmento) => segmento.desde + segmento.distancia > recorrido);
    const i = encontrado < 0 ? skirt.segmentos.length - 1 : encontrado;
    const { p, q, desde, distancia } = skirt.segmentos[i];
    const t = (recorrido - desde) / distancia;
    skirt.malla.geometry.setDrawRange(0, (encontrado < 0 ? i + 1 : i) * 18);
    return { x: interpolar(p.x, q.x, t), z: interpolar(p.z, q.z, t) };
}

function puntoDeImpresion(pieza, avance) {
    const indice = Math.min(pieza.capas - 1, Math.floor(avance));
    const haciaDerecha = indice % 2 === 0;
    const pasada = Math.min(1, (avance - indice) / 0.9);
    const punto = posicionRelleno(pieza.relleno, pasada, haciaDerecha);
    pieza.corte.normal.x = haciaDerecha ? -1 : 1;
    pieza.corte.constant = haciaDerecha ? punto.x : -punto.x;
    return punto;
}

function pintarCapas(pieza, tiempo, impresas, fraccion, colorEn) {
    const { mallaCapas, actual, depositos, tono, esLogo } = pieza;
    const duracionCapa = TIEMPO_IMPRESION / pieza.capas;
    const contando = impresas < pieza.capas && fraccion > 0;
    const visibles = impresas + Number(contando);
    let actualizarColor = false;
    for (let i = 0; i < visibles; i++) {
        const comienzo = pieza.inicio + INICIO + i * duracionCapa;
        const deposito = depositos[i] ??= { color: colorEn(comienzo), brillo: -1 };
        const brillo = 1 + 0.19 * (1 - suave((tiempo - comienzo - duracionCapa) / 1000));
        if (deposito.brillo === brillo) {
            continue;
        }
        deposito.brillo = brillo;
        tono.set(deposito.color).multiplyScalar(brillo * (esLogo ? 0.55 : 1));
        mallaCapas.setColorAt(i, tono);
        actualizarColor = true;
    }
    if (actualizarColor) {
        mallaCapas.instanceColor.needsUpdate = true;
    }

    mallaCapas.count = impresas;
    mallaCapas.visible = impresas > 0;
    actual.visible = contando;
    if (actual.visible) {
        mallaCapas.getColorAt(impresas, actual.material.color);
        actual.position.y = impresas;
    }
}

function actualizarImpresion(piezas, maquina, tiempo, movil, colorEn, alContar) {
    const trabajo = Math.floor(tiempo / TURNO);
    const indice = trabajo % piezas.length;
    const fase = tiempo % TURNO;
    const pieza = piezas[indice];
    const siguiente = piezas[1 - indice];
    siguiente.grupo.visible = false;
    if (pieza.trabajo !== trabajo) {
        pieza.trabajo = trabajo;
        pieza.inicio = trabajo * TURNO;
        // Si cambia el ancho durante una impresión, el nuevo perfil arranca con el próximo ciclo.
        if (indice === 0 || siguiente.trabajo !== trabajo - 1) {
            pieza.capas = movil ? CAPAS_MOVIL : CAPAS;
        } else {
            pieza.capas = siguiente.capas;
        }
        pieza.cuerpo.scale.y = pieza.altura / pieza.capas;
        pieza.depositos.length = 0;
        pieza.skirt.malla.material.color.set(colorEn(pieza.inicio));
    }

    const avance = pieza.capas * THREE.MathUtils.clamp((fase - INICIO) / TIEMPO_IMPRESION, 0, 1);
    const impresas = Math.floor(avance);
    const retiro = suave((fase - RETIRO) / (TURNO - RETIRO));
    const alturaCapa = pieza.cuerpo.scale.y;
    pieza.grupo.visible = true;
    pieza.grupo.position.z = -120 * retiro;
    for (const malla of [pieza.skirt.malla, pieza.mallaCapas]) {
        malla.material.transparent = retiro > 0;
        malla.material.depthWrite = retiro === 0;
        malla.material.opacity = 1 - retiro;
        malla.castShadow = retiro === 0;
    }
    pintarCapas(pieza, tiempo, impresas, avance - impresas, colorEn);

    let x;
    let z;
    let y;
    if (fase < INICIO) {
        ({ x, z } = pasadaSkirt(pieza.skirt, suave(Math.min(1, fase / 680))));
        const punto = puntoDeImpresion(pieza, 0);
        const entrada = suave((fase - 680) / (INICIO - 680));
        x = interpolar(x, punto.x, entrada);
        z = interpolar(z, punto.z, entrada);
        y = interpolar(ALTO_SKIRT, alturaCapa, entrada) + 1.5 * Math.sin(Math.PI * entrada);
    } else if (impresas < pieza.capas) {
        pasadaSkirt(pieza.skirt, 1);
        const punto = puntoDeImpresion(pieza, avance);
        ({ x, z } = punto);
        const cambio = impresas + 1 < pieza.capas ? suave((avance - impresas - 0.9) / 0.1) : 0;
        y = (impresas + 1 + cambio) * alturaCapa + punto.salto;
    } else {
        const ultimo = puntoDeImpresion(pieza, pieza.capas);
        const estacionar = suave((fase - FIN_IMPRESION) / (FIN_ESTACIONAMIENTO - FIN_IMPRESION));
        const inicioSkirt = siguiente.skirt.segmentos[0].p;
        x = interpolar(interpolar(ultimo.x, 119, estacionar), inicioSkirt.x, retiro);
        z = interpolar(interpolar(ultimo.z, -5, estacionar), inicioSkirt.z, retiro);
        y = interpolar(pieza.altura + 9 * suave((fase - FIN_IMPRESION) / 320), ALTO_SKIRT,
            suave((fase - RETIRO - 370) / (TURNO - RETIRO - 370)));
    }

    maquina.carro.position.x = x;
    maquina.portico.position.y = y + 0.05;
    maquina.cama.position.z = Z_BOQUILLA - z;
    maquina.frente.rotation.z = -tiempo * 0.012;
    maquina.costado.rotation.z = tiempo * 0.016;
    const estado = fase >= RETIRO || fase < INICIO ? "Preparando"
        : impresas === pieza.capas ? "Pieza lista" : "Imprimiendo";
    alContar(estado, indice * pieza.capas + impresas, pieza.capas * piezas.length,
        (indice * pieza.capas + avance) / (pieza.capas * piezas.length));
}

export function iniciarImpresora3D(contenedor, enganche) {
    const { canvas, contexto } = enganche;
    if (contexto.isContextLost()) {
        throw new Error("Se perdió el contexto inicial");
    }

    const recursos = new Set();
    function guardar(recurso, conservar = true) {
        if (conservar) {
            recursos.add(recurso);
        } else {
            recursos.delete(recurso);
        }
        return recurso;
    }

    const escena = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(47, 1, 2, 1100);
    const foco = new THREE.Vector3();
    const vista = {};
    let vistaManual;
    const principal = new THREE.DirectionalLight(0xffead7, 2.65);
    const ambienteMovil = new THREE.HemisphereLight(0xdcecff, 0x584638, 0.72);
    let mapaEntorno;
    let renderer;
    let interseccion;
    let tamano;
    let quitarColor;
    let cuadro = null;
    let visible = false;
    let descartada = false;
    let primerCuadro = true;
    let ultimoCuadro = null;
    let tamanoPendiente = true;
    let tiempo = 0;
    let medirDesde = Infinity;
    let duracionMuestra = 0;
    const tiemposCuadro = [];
    let giro = 0;
    let inclinacion = 0;

    let ancho = 0;
    let alto = 0;
    const filamentos = [{ ...enganche.filamento, desde: -TRANSITO_FILAMENTO, hasta: -TRANSITO_FILAMENTO }];
    let colorMostrado;
    let tuboPendiente = true;
    const tonoTubo = new THREE.Color();
    const rendimientoMovil = window.matchMedia("(width < 1024px)");
    let movilAnterior = rendimientoMovil.matches;
    let degradada = false;

    function dispose() {
        if (descartada) {
            return;
        }
        descartada = true;
        if (cuadro !== null) {
            cancelAnimationFrame(cuadro);
        }
        interseccion?.disconnect();
        tamano?.disconnect();
        quitarColor?.();
        document.removeEventListener("visibilitychange", sincronizar);
        rendimientoMovil.removeEventListener("change", cambiarPantalla);
        canvas.removeEventListener("webglcontextlost", perderContexto, true);
        canvas.remove();
        principal.shadow.dispose();
        recursos.forEach((recurso) => recurso.dispose());
        recursos.clear();
        escena.clear();
        renderer?.dispose();
        if (!contexto.isContextLost()) {
            contexto.getExtension("WEBGL_lose_context")?.loseContext();
        }
    }

    function fallar(motivo) {
        dispose();
        enganche.alFallar(motivo);
    }

    function perderContexto(evento) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
        fallar("se perdió WebGL");
    }

    function limitarResolucion() {
        if (!degradada) {
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, rendimientoMovil.matches ? 1.2 : 1.75));
        }
    }

    function adaptarSombras() {
        const resolucion = rendimientoMovil.matches ? 256 : 1024;
        if (principal.shadow.mapSize.x !== resolucion) {
            principal.shadow.dispose();
            principal.shadow.map = null;
            principal.shadow.mapSize.set(resolucion, resolucion);
        }
    }

    function adaptarEntorno() {
        ambienteMovil.visible = rendimientoMovil.matches;
        if (rendimientoMovil.matches) {
            escena.environment = null;
        } else {
            if (!mapaEntorno) {
                const entorno = new RoomEnvironment();
                const pmrem = new THREE.PMREMGenerator(renderer);
                try {
                    mapaEntorno = guardar(pmrem.fromScene(entorno, 0.04));
                } finally {
                    entorno.dispose();
                    pmrem.dispose();
                }
            }
            escena.environment = mapaEntorno.texture;
        }
    }

    function cambiarPantalla() {
        tamanoPendiente = true;
    }

    function cambiarTamano() {
        tamanoPendiente = false;
        if (movilAnterior !== rendimientoMovil.matches) {
            movilAnterior = rendimientoMovil.matches;
            limitarResolucion();
            adaptarSombras();
            adaptarEntorno();
            const resolucion = movilAnterior ? 512 : 1024;
            const { mapa, mapaRugosidad } = texturasChapa(resolucion);
            const texturas = [
                [escena.background, fondoTaller(resolucion)],
                [maquina.pei.map, mapa],
                [maquina.pei.roughnessMap, mapaRugosidad]
            ];
            for (const [vigente, nueva] of texturas) {
                vigente.image = nueva.image;
                vigente.needsUpdate = true;
                nueva.dispose();
            }
        }
        const anchoNuevo = canvas.clientWidth;
        const altoNuevo = canvas.clientHeight;
        if (anchoNuevo > 0 && altoNuevo > 0 && (ancho !== anchoNuevo || alto !== altoNuevo)) {
            ancho = anchoNuevo;
            alto = altoNuevo;
            camara.aspect = ancho / alto;
            camara.updateProjectionMatrix();
            renderer.setSize(ancho, alto, false);
        }
    }

    function filamentoEn(instante) {
        return filamentos.findLast(({ hasta }) => hasta <= instante) ?? filamentos[0];
    }

    function recibirFilamento(seleccionado) {
        if (seleccionado.color === filamentos.at(-1).color) {
            return;
        }
        let hasta = tiempo + TRANSITO_FILAMENTO;
        const inicioPieza = Math.floor(hasta / TURNO) * TURNO;
        const fase = hasta - inicioPieza;
        if (fase >= INICIO && fase < FIN_IMPRESION) {
            const piezaVigente = piezas[Math.floor(tiempo / TURNO) % piezas.length];
            const duracionCapa = TIEMPO_IMPRESION / piezaVigente.capas;
            // La punta del color nuevo llega entre capas, en el límite más cercano a un segundo.
            hasta = inicioPieza + INICIO + Math.round((fase - INICIO) / duracionCapa) * duracionCapa;
        }
        filamentos.push({ ...seleccionado, desde: tiempo, hasta: Math.max(hasta, filamentos.at(-1).hasta) });
        tuboPendiente = true;
    }

    function moverFilamento() {
        const filamento = filamentoEn(tiempo);
        if (filamento !== colorMostrado) {
            colorMostrado = filamento;
            enganche.alLlegarColor(filamento);
        }
        if (!tuboPendiente) {
            return;
        }
        const { data } = maquina.mapaTubo.image;
        for (let i = 0; i < MUESTRAS_TUBO; i++) {
            const punto = i / (MUESTRAS_TUBO - 1);
            const tramo = filamentos.findLast(({ desde, hasta }) =>
                tiempo >= interpolar(desde, hasta, punto)) ?? filamentos[0];
            tonoTubo.set(tramo.color).multiplyScalar(0.66);
            data[i * 4] = Math.round(tonoTubo.r * 255);
            data[i * 4 + 1] = Math.round(tonoTubo.g * 255);
            data[i * 4 + 2] = Math.round(tonoTubo.b * 255);
            data[i * 4 + 3] = 255;
        }
        maquina.mapaTubo.needsUpdate = true;
        tuboPendiente = filamento !== filamentos.at(-1);
    }

    function moverCamara(delta) {
        const objetivo = enganche.obtenerGiro();
        const enLogo = Math.floor(tiempo / TURNO) % 2 === 1;
        const fase = tiempo % TURNO;
        const crece = suave((fase - 400) / (FIN_IMPRESION - 400));
        const orbita = enLogo ? suave((fase - FIN_ESTACIONAMIENTO) / (RETIRO - FIN_ESTACIONAMIENTO)) : 0;
        const regreso = suave((fase - RETIRO) / (TURNO - RETIRO));
        const azimut = enLogo ? interpolar(34, 37, crece) - 74 * orbita : interpolar(-37, 34, crece);
        const elevacion = interpolar(interpolar(31, 44, crece), 31, regreso);
        const distancia = interpolar(interpolar(220, 301, crece), 220, regreso);
        const y = interpolar(interpolar(12, enLogo ? 25 : 24, crece), 12, regreso);
        const z = interpolar(interpolar(20, 7, crece), 20, regreso);
        const automatica = { azimut, elevacion, distancia, y, z };
        if (!objetivo.manual) {
            vistaManual = undefined;
        } else if (!vistaManual) {
            vistaManual = { ...vista };
        }
        const destino = vistaManual ?? automatica;
        const factor = 1 - Math.exp(-delta / 110);
        for (const eje of Object.keys(automatica)) {
            vista[eje] = interpolar(vista[eje] ?? automatica[eje], destino[eje] ?? automatica[eje], factor);
        }
        giro = interpolar(giro, objetivo.giro, factor);
        inclinacion = interpolar(inclinacion, objetivo.inclinacion, factor);

        const angulo = THREE.MathUtils.degToRad(vista.azimut + giro * 0.86);
        const altura = THREE.MathUtils.degToRad(vista.elevacion + inclinacion * 0.68);
        const distanciaFinal = vista.distancia * Math.max(1, 1.03 / camara.aspect);
        foco.set(0, vista.y, vista.z);
        const radio = distanciaFinal * Math.cos(altura);
        camara.position.set(radio * Math.sin(angulo), foco.y + distanciaFinal * Math.sin(altura),
            foco.z + radio * Math.cos(angulo));
        camara.lookAt(foco);
    }

    function reiniciarMedicion(desde) {
        medirDesde = desde;
        duracionMuestra = 0;
        tiemposCuadro.length = 0;
    }

    function medir(anterior, ahora) {
        if (anterior === null || anterior < medirDesde) {
            return;
        }
        const delta = ahora - anterior;
        // Con la ventana tapada, el navegador baja a un cuadro por segundo: es una pausa, no una placa lenta.
        if (delta > 900) {
            reiniciarMedicion(ahora);
            return;
        }
        duracionMuestra += delta;
        tiemposCuadro.push(delta);
        if (duracionMuestra < 2000 || tiemposCuadro.length < 8) {
            return;
        }

        tiemposCuadro.sort((a, b) => a - b);
        const mitad = Math.floor(tiemposCuadro.length / 2);
        const mediana = (tiemposCuadro[mitad] + tiemposCuadro[Math.floor((tiemposCuadro.length - 1) / 2)]) / 2;
        reiniciarMedicion(ahora);

        if (!degradada && mediana > 33) {
            degradada = true;
            renderer.shadowMap.enabled = false;
            principal.shadow.dispose();
            principal.shadow.map = null;
            renderer.setPixelRatio(1);
            reiniciarMedicion(performance.now());
        } else if (degradada && mediana > 42) {
            fallar("rendimiento bajo");
        }
    }

    let maquina;
    let piezas;

    function dibujar(ahora) {
        cuadro = null;
        if (descartada || !visible || document.hidden) {
            ultimoCuadro = null;
            return;
        }

        try {
            if (tamanoPendiente) {
                cambiarTamano();
            }
            const anterior = ultimoCuadro;
            const delta = anterior === null ? 0 : ahora - anterior;
            ultimoCuadro = ahora;
            tiempo += delta;
            actualizarImpresion(piezas, maquina, tiempo, rendimientoMovil.matches,
                (instante) => filamentoEn(instante).color, enganche.alContar);
            moverFilamento();
            // Conservar el último color anterior a la capa en curso y los cambios en tránsito.
            while (filamentos.length > 1 && filamentos[1].hasta < tiempo - 800) {
                filamentos.shift();
            }
            moverCamara(delta || 16);
            renderer.render(escena, camara);
            if (primerCuadro && ancho && alto && !contexto.isContextLost()) {
                primerCuadro = false;
                enganche.alPrimerCuadro();
                reiniciarMedicion(performance.now() + 1000);
            } else if (!primerCuadro) {
                medir(anterior, ahora);
            }
        } catch {
            fallar("falló el dibujo");
        }
        if (!descartada) {
            cuadro = requestAnimationFrame(dibujar);
        }
    }

    function sincronizar() {
        if (descartada || !visible || document.hidden) {
            if (cuadro !== null) {
                cancelAnimationFrame(cuadro);
                cuadro = null;
            }
            ultimoCuadro = null;
            if (!primerCuadro) {
                reiniciarMedicion(Math.max(medirDesde, performance.now()));
            }
        } else if (cuadro === null) {
            cuadro = requestAnimationFrame(dibujar);
        }
    }

    try {
        canvas.addEventListener("webglcontextlost", perderContexto, true);
        renderer = new THREE.WebGLRenderer({ canvas, context: contexto, antialias: true, alpha: false });
        limitarResolucion();
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.autoUpdate = true;
        // r187 reemplaza PCFSoftShadowMap por PCFShadowMap.
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.localClippingEnabled = true;

        const resolucion = rendimientoMovil.matches ? 512 : 1024;
        escena.background = guardar(fondoTaller(resolucion));
        escena.fog = new THREE.Fog(FONDO, 390, 760);
        escena.environmentIntensity = 0.52;
        adaptarEntorno();

        principal.position.set(-72, 230, 145);
        principal.castShadow = true;
        Object.assign(principal.shadow.camera, {
            left: -155, right: 155, top: 118, bottom: -118, near: 140, far: 390
        });
        principal.shadow.camera.updateProjectionMatrix();
        principal.shadow.normalBias = 0.22;
        principal.shadow.bias = -0.00035;
        adaptarSombras();
        const relleno = new THREE.DirectionalLight(0x8cc7f6, 0.64);
        relleno.position.set(110, 83, -130);
        escena.add(principal, relleno, ambienteMovil);

        maquina = crearModelo(escena, guardar, resolucion);
        const anisotropia = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        for (const recurso of recursos) {
            if (recurso.isCanvasTexture) {
                recurso.generateMipmaps = true;
                recurso.anisotropy = anisotropia;
            }
        }
        piezas = [
            crearPieza(armarFormas(FORMAS_NOMBRE), ANCHO_NOMBRE, maquina.cama, guardar),
            crearPieza(armarFormas(FORMAS_LOGO), 112, maquina.cama, guardar, true)
        ];
        quitarColor = enganche.alCambiarColor(recibirFilamento);

        canvas.className = "lienzo-impresora";
        canvas.setAttribute("aria-hidden", "true");
        contenedor.append(canvas);
        tamano = new ResizeObserver(cambiarPantalla);
        tamano.observe(canvas);
        interseccion = new IntersectionObserver(([entrada]) => {
            visible = entrada.isIntersecting;
            sincronizar();
        });
        interseccion.observe(contenedor);
        document.addEventListener("visibilitychange", sincronizar);
        rendimientoMovil.addEventListener("change", cambiarPantalla);
        return { dispose, orientacion: () => ({ giro, inclinacion }) };
    } catch (error) {
        dispose();
        throw error;
    }
}

