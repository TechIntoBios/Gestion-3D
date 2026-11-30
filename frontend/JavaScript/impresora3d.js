import * as THREE from "./three/three.module.min.js";
import { RoomEnvironment } from "./three/RoomEnvironment.js";
import { mergeGeometries } from "./three/BufferGeometryUtils.js";
import { FORMAS_NOMBRE, FORMAS_LOGO } from "./three/formas-zunox.js";

const FONDO = "#0a1018";
const ALTO_CAPA = 0.22;
const ANCHO_NOMBRE = 167;
const ANCHO_SKIRT = 0.6;
const Z_BOQUILLA = 12;
const CAPAS = 24;
const DURACION = 34000;
const INICIO = 0.02;
const IMPRESION = 0.34;
const RETIRO = 0.44;
const FIN_RETIRO = 0.48;
const TRANSICION_CAMARA = 1200 * DURACION / 26000;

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
    const aspas = guardar(new THREE.MeshStandardMaterial({ color: 0x38434b, roughness: 0.46 }));
    const cromado = guardar(new THREE.MeshStandardMaterial({ color: 0xc1c9d0, metalness: 1, roughness: 0.2 }));
    const aluminio = guardar(new THREE.MeshStandardMaterial({ color: 0x8e969d, metalness: 0.8, roughness: 0.33 }));
    const bronce = guardar(new THREE.MeshStandardMaterial({ color: 0xdb9a54, metalness: 0.74, roughness: 0.28 }));
    const led = guardar(new THREE.MeshStandardMaterial({
        color: 0xffd3a2, emissive: 0xffb35c, emissiveIntensity: 2
    }));

    const lotes = new Map();

    function agregar(grupo, material, geometria, x, y, z) {
        geometria.translate(x, y, z);
        if (!lotes.has(grupo)) {
            lotes.set(grupo, new Map());
        }
        const materiales = lotes.get(grupo);
        if (!materiales.has(material)) {
            materiales.set(material, []);
        }
        const sinIndice = geometria.index ? geometria.toNonIndexed() : geometria;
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
            new THREE.Vector3(lado * 5, 58, -8),
            new THREE.Vector3(lado * 6, 102, -12),
            new THREE.Vector3(-36, 82, -60),
            new THREE.Vector3(-54, 94, -69)
        );
        agregar(carro, lado < 0 ? ranura : carcasa, new THREE.TubeGeometry(ruta, 20, lado < 0 ? 1.45 : 1, 6), 0, 0, 0);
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

    return { cama, portico, carro, frente, costado, luz, blanca, pei };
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
        const exteriorP = borde(p, 1, ALTO_CAPA);
        const exteriorQ = borde(q, 1, ALTO_CAPA);
        const interiorP = borde(p, -1, ALTO_CAPA);
        const interiorQ = borde(q, -1, ALTO_CAPA);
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

function prepararRelleno(formas, centro, escala, ancho, alterno = false) {
    const bordes = formas.map(({ forma }) => forma.getPoints()
        .map(({ x, y }) => ({ x: (x - centro.x) * escala, z: (y - centro.y) * escala })));
    const tramos = [];
    let longitud = 0;
    let anterior;
    let haciaAbajo = true;

    function agregar(punto, extruye) {
        if (anterior) {
            const distancia = Math.hypot(punto.x - anterior.x, punto.z - anterior.z);
            const duracion = distancia * (extruye ? 1 : 0.85);
            if (duracion > 0) {
                tramos.push({ inicio: anterior, fin: punto, desde: longitud, duracion, extruye });
                longitud += duracion;
            }
        }
        anterior = punto;
    }

    // Cuatro pasadas por capa, como en el texto.
    for (let columna = 0; columna < 4; columna++) {
        const x = interpolar(-ancho / 2 + 0.35, ancho / 2 - 0.35, columna / 3);
        const franjas = [];
        for (const borde of bordes) {
            const cruces = [];
            for (let i = 0; i < borde.length; i++) {
                const a = borde[i];
                const b = borde[(i + 1) % borde.length];
                if ((a.x <= x && x < b.x) || (b.x <= x && x < a.x)) {
                    cruces.push(interpolar(a.z, b.z, (x - a.x) / (b.x - a.x)));
                }
            }
            cruces.sort((a, b) => a - b);
            for (let i = 0; i + 1 < cruces.length; i += 2) {
                const margen = Math.min(0.24, (cruces[i + 1] - cruces[i]) / 4);
                franjas.push([cruces[i] + margen, cruces[i + 1] - margen]);
            }
        }
        franjas.sort((a, b) => a[0] - b[0]);
        const arriba = (columna === 1) !== alterno;
        const [inicio, fin] = arriba ? franjas[0] : franjas.at(-1);
        const centroZ = THREE.MathUtils.clamp(columna === 0 || columna === 3 ? -7 : arriba ? -20 : 26,
            inicio, fin);
        const desde = THREE.MathUtils.clamp(centroZ - 4.5, inicio, Math.max(inicio, fin - 9));
        const hasta = Math.min(fin, desde + 9);
        agregar({ x, z: haciaAbajo ? desde : hasta }, false);
        agregar({ x, z: haciaAbajo ? hasta : desde }, true);
        haciaAbajo = !haciaAbajo;
    }
    return { tramos, longitud };
}

function suavizarAvance(paso) {
    const rampa = 0.15;
    if (paso < rampa) {
        return paso * paso / (2 * rampa * (1 - rampa));
    }
    if (paso > 1 - rampa) {
        return 1 - suavizarAvance(1 - paso);
    }
    return (paso - rampa / 2) / (1 - rampa);
}

function posicionRelleno({ tramos, longitud }, avance, haciaDerecha) {
    const recorrido = (haciaDerecha ? avance : 1 - avance) * longitud;
    const tramo = tramos.find(({ desde, duracion }) => recorrido < desde + duracion) ?? tramos.at(-1);
    const { inicio, fin, desde, duracion, extruye } = tramo;
    const paso = suavizarAvance(THREE.MathUtils.clamp((recorrido - desde) / duracion, 0, 1));
    return {
        x: interpolar(inicio.x, fin.x, paso),
        z: interpolar(inicio.z, fin.z, paso),
        corteX: haciaDerecha ? inicio.x : fin.x,
        salto: extruye ? 0 : 1.8 * Math.sin(Math.PI * paso)
    };
}

function crearPieza(formas, ancho, cama, guardar, esLogo = false) {
    if (!formas.length) {
        throw new Error("La pieza no tiene contornos");
    }

    const grupo = new THREE.Group();
    cama.add(grupo);
    const geometria = guardar(new THREE.ExtrudeGeometry(formas.map(({ forma }) => forma), {
        depth: ALTO_CAPA, bevelEnabled: false, curveSegments: 7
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
    geometria.clearGroups();
    const centro = geometria.boundingBox.getCenter(new THREE.Vector3());
    const medidas = geometria.boundingBox.getSize(new THREE.Vector3());
    const escala = ancho / medidas.x;

    // El eje vertical del SVG pasa a la profundidad de la chapa.
    geometria.translate(-centro.x, -centro.y, 0);
    geometria.scale(escala, escala, 1);
    geometria.rotateX(Math.PI / 2);
    geometria.translate(0, ALTO_CAPA, 0);
    const largo = medidas.y * escala;

    const corte = new THREE.Plane(new THREE.Vector3(-1, 0, 0));
    const materiales = new Map();

    function materialCapa(color, alterna, recortada) {
        const clave = color + (alterna ? "/mate" : "/liso") + (recortada ? "/corte" : "");
        if (!materiales.has(clave)) {
            const material = guardar(new THREE.MeshStandardMaterial({
                color, roughness: alterna ? 0.62 : 0.55, clipShadows: true, vertexColors: true,
                clippingPlanes: recortada ? [corte] : null, toneMapped: !esLogo
            }));
            material.color.multiplyScalar((alterna ? 0.9 : 1) * (esLogo ? 0.55 : 1));
            materiales.set(clave, material);
        }
        return materiales.get(clave);
    }

    const capas = Array.from({ length: CAPAS }, (_, i) => {
        const malla = new THREE.Mesh(geometria, materialCapa("#00e5ff", false, false));
        malla.position.y = i * ALTO_CAPA + 0.015;
        malla.receiveShadow = true;
        malla.visible = false;
        grupo.add(malla);
        return malla;
    });

    const skirt = crearSkirt(ancho, largo, guardar);
    grupo.add(skirt.malla);
    grupo.visible = false;
    const relleno = esLogo ? [
        prepararRelleno(formas, centro, escala, ancho),
        prepararRelleno(formas, centro, escala, ancho, true)
    ] : null;
    return { grupo, ancho, largo, corte, capas, skirt, pintadas: 0, materialCapa, relleno };
}

function interpolar(a, b, t) {
    return a + (b - a) * t;
}

function suave(t) {
    const p = THREE.MathUtils.clamp(t, 0, 1);
    return p * p * (3 - 2 * p);
}

function enfoqueDelLogo(tiempo) {
    const inicioLogo = DURACION / 2;
    const finLogo = DURACION * (0.5 + FIN_RETIRO);
    let fase = tiempo % DURACION;
    if (tiempo >= DURACION && fase < finLogo + TRANSICION_CAMARA - DURACION) {
        fase += DURACION;
    }
    return suave((fase - inicioLogo) / TRANSICION_CAMARA)
        * (1 - suave((fase - finLogo) / TRANSICION_CAMARA));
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

function actualizarImpresion(piezas, maquina, tiempo, color, alContar) {
    const progreso = (tiempo % DURACION) / DURACION;
    const indice = progreso < 0.5 ? 0 : 1;
    const fase = progreso - indice * 0.5;
    const pieza = piezas[indice];
    const siguiente = piezas[1 - indice];
    siguiente.grupo.visible = false;
    siguiente.pintadas = 0;

    const avance = Math.min(CAPAS, Math.max(0, (fase - INICIO) / IMPRESION * CAPAS));
    const impresas = Math.min(CAPAS, Math.floor(avance + 0.000001));
    const imprimiendo = fase >= INICIO && avance < CAPAS;
    const retirando = fase >= RETIRO && fase < FIN_RETIRO;
    const retiro = suave((fase - RETIRO) / (FIN_RETIRO - RETIRO));
    pieza.grupo.visible = fase < FIN_RETIRO;
    pieza.grupo.position.set(0, 7 * retiro, -56 * retiro);
    pieza.skirt.malla.visible = fase < FIN_RETIRO;

    let x;
    let z;
    let y;

    if (!pieza.skirt.iniciada) {
        pieza.skirt.malla.material.color.set(color);
        pieza.skirt.iniciada = true;
    }
    if (fase < INICIO) {
        ({ x, z } = pasadaSkirt(pieza.skirt, fase / INICIO));
        y = ALTO_CAPA;
    } else if (imprimiendo) {
        pasadaSkirt(pieza.skirt, 1);
        const pasada = Math.max(0, avance - impresas);
        const haciaDerecha = impresas % 2 === 0;
        y = (impresas + 1) * ALTO_CAPA;
        if (pieza.relleno) {
            const ruta = pieza.relleno[Math.floor(impresas / 2) % 2];
            const punto = posicionRelleno(ruta, pasada, haciaDerecha);
            ({ x, z } = punto);
            y += punto.salto;
            pieza.corte.normal.x = haciaDerecha ? -1 : 1;
            pieza.corte.constant = haciaDerecha ? punto.corteX : -punto.corteX;
        } else {
            const avanceSuave = suavizarAvance(pasada);
            x = (haciaDerecha ? avanceSuave - 0.5 : 0.5 - avanceSuave) * pieza.ancho;
            z = Math.sin(avanceSuave * Math.PI * 4) * Math.min(pieza.largo * 0.3, 16);
            pieza.corte.normal.x = haciaDerecha ? -1 : 1;
            pieza.corte.constant = haciaDerecha ? x : -x;
        }
    } else {
        const salida = suave((fase - INICIO - IMPRESION) / 0.04);
        const regreso = suave((fase - FIN_RETIRO) / (0.5 - FIN_RETIRO));
        const inicioSkirt = siguiente.skirt.segmentos[0].p;
        const estacionamiento = indice === 1 ? 43 : 26;
        const ultimoPunto = pieza.relleno?.at(-1).tramos[0].inicio;
        x = interpolar(ultimoPunto?.x ?? -pieza.ancho / 2, pieza.ancho / 2 + estacionamiento, salida);
        x = interpolar(x, inicioSkirt.x, regreso);
        y = interpolar(CAPAS * ALTO_CAPA + salida * 15, ALTO_CAPA, regreso);
        z = interpolar(interpolar(ultimoPunto?.z ?? 0, 0, salida), inicioSkirt.z, regreso);
    }
    siguiente.skirt.iniciada = false;
    pieza.skirt.malla.material.transparent = retirando;
    pieza.skirt.malla.material.depthWrite = !retirando;
    pieza.skirt.malla.material.opacity = 1 - retiro;

    for (let i = 0; i < CAPAS; i++) {
        const capa = pieza.capas[i];
        const actual = imprimiendo && i === impresas && avance - impresas > 0.000001;
        capa.visible = i < impresas || actual;
        if (!capa.visible) {
            continue;
        }
        if (i >= pieza.pintadas) {
            capa.userData.filamento = color;
            pieza.pintadas = i + 1;
        }
        const material = pieza.materialCapa(capa.userData.filamento, i % 2 !== 0, actual);
        capa.material = material;
        capa.castShadow = actual || i === impresas - 1;
        material.transparent = retirando;
        material.depthWrite = !retirando;
        material.opacity = 1 - retiro;
    }

    maquina.carro.position.x = x;
    maquina.portico.position.y = y;
    maquina.cama.position.z = Z_BOQUILLA - z
        - 12 * retiro * (1 - suave((fase - FIN_RETIRO) / 0.02));
    maquina.frente.rotation.z = -tiempo * 0.012;
    maquina.costado.rotation.z = tiempo * 0.016;
    maquina.luz.intensity = 2200 + 32 * Math.sin(tiempo * 0.013) + 18 * Math.sin(tiempo * 0.027);
    maquina.luz.position.z = Z_BOQUILLA + (indice === 1 ? 0 : 5);
    maquina.luz.target.position.z = Z_BOQUILLA + (indice === 1 ? 0 : 6);
    maquina.blanca.intensity = 36 + 2 * Math.sin(tiempo * 0.011);
    alContar(fase < FIN_RETIRO ? impresas : 0, retirando);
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
    const foco = new THREE.Vector3(0, 24, 6);
    const principal = new THREE.DirectionalLight(0xffead7, 2.65);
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
    let impresasAnteriores = -1;
    let retiroAnterior = false;
    let ancho = 0;
    let alto = 0;
    let color = enganche.color;
    const rendimientoMovil = window.matchMedia("(width < 600px)");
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
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, rendimientoMovil.matches ? 1.5 : 1.75));
        }
    }

    function adaptarSombras() {
        const resolucion = rendimientoMovil.matches ? 512 : 1024;
        if (principal.shadow.mapSize.x !== resolucion) {
            principal.shadow.dispose();
            principal.shadow.map = null;
            principal.shadow.mapSize.set(resolucion, resolucion);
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

    function moverCamara(delta) {
        const objetivo = enganche.obtenerGiro();
        const enfoqueLogo = enfoqueDelLogo(tiempo);
        const enLogo = tiempo % DURACION >= DURACION / 2 || enfoqueLogo > 0;
        const control = !enLogo || objetivo.manual ? 1 : 0;
        const factor = 1 - Math.exp(-delta / 95);
        giro = interpolar(giro, objetivo.giro * control, factor);
        inclinacion = interpolar(inclinacion, objetivo.inclinacion * control, factor);
        const azimut = THREE.MathUtils.degToRad(interpolar(7, 0, enfoqueLogo) + giro * 0.86);
        const elevacion = THREE.MathUtils.degToRad(interpolar(33, 76, enfoqueLogo) + inclinacion * 0.68);
        const proporcion = ancho < 450 ? 0.675 : 0.56;
        const extension = 2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * camara.aspect;
        const distancia = Math.max(165, ANCHO_NOMBRE / (extension * proporcion) - 8)
            * interpolar(1, 1.05, enfoqueLogo);
        foco.y = interpolar(24, 4, enfoqueLogo);
        foco.z = interpolar(6, maquina.cama.position.z, enfoqueLogo);
        const radio = distancia * Math.cos(elevacion);
        camara.position.set(radio * Math.sin(azimut), foco.y + distancia * Math.sin(elevacion),
            foco.z + radio * Math.cos(azimut));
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

    function contar(impresas, retirando) {
        if (impresas !== impresasAnteriores || retirando !== retiroAnterior) {
            enganche.alContar(impresas, retirando, CAPAS);
            impresasAnteriores = impresas;
            retiroAnterior = retirando;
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
            actualizarImpresion(piezas, maquina, tiempo, color, contar);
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
        const entorno = new RoomEnvironment();
        const pmrem = new THREE.PMREMGenerator(renderer);
        try {
            escena.environment = guardar(pmrem.fromScene(entorno, 0.04)).texture;
            escena.environmentIntensity = 0.52;
        } finally {
            entorno.dispose();
            pmrem.dispose();
        }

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
        escena.add(principal, relleno);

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
        quitarColor = enganche.alCambiarColor((seleccionado) => { color = seleccionado; });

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

