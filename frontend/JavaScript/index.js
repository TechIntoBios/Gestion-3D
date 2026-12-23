const NUMERO_WHATSAPP = "5491123353700";

const MENSAJES = {
    categoria: "Hola ZUNOX 3D! Me interesa la categoría {categoria}. ¿Me pasan más info?",

    flotante: "Hola ZUNOX 3D! Quería hacer una consulta.",

    formulario: "Hola ZUNOX 3D! Quería hacer una consulta.\n\n" +
        "Nombre: {nombre}\n" +
        "Mail: {correo}\n" +
        "Zona: {zona}\n" +
        "Tipo de consulta: {tipo}{descripcion}"
};

function linkWhatsapp(mensaje) {
    return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

function completar(plantilla, datos) {
    return plantilla.replace(/\{(\w+)\}/g, (_, clave) => datos[clave] ?? "");
}

document.querySelectorAll(".btn-whatsapp[data-categoria]").forEach((boton) => {
    boton.href = linkWhatsapp(completar(MENSAJES.categoria, { categoria: boton.dataset.categoria }));
});

// ===== Galerías de fotos =====
// Las categorías con más de una foto las pasan solas, deslizándose hacia un costado (la animación está en el CSS).
// Se detienen con el mouse encima, con la pestaña oculta, con la galería fuera de pantalla
// y para quien pidió "reducir movimiento".

const PAUSA_ENTRE_FOTOS = 4000;
const DURACION_PASE = 750;
const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");

function crearPuntosGaleria(galeria, fotos) {
    const puntos = document.createElement("span");
    puntos.className = "puntos-galeria";
    puntos.setAttribute("aria-hidden", "true");
    fotos.forEach((foto) => {
        const punto = document.createElement("span");
        punto.classList.toggle("activo", foto.classList.contains("activa"));
        puntos.append(punto);
    });
    galeria.append(puntos);
    return puntos;
}

function marcarPunto(puntos, indice) {
    [...puntos.children].forEach((punto, i) => punto.classList.toggle("activo", i === indice));
}

function pasarFoto(fotos, puntos) {
    const actual = fotos.findIndex((foto) => foto.classList.contains("activa"));
    const indiceSiguiente = (actual + 1) % fotos.length;
    const siguiente = fotos[indiceSiguiente];

    // Si la siguiente todavía no se descargó, se espera al próximo turno para no mostrar un hueco.
    if (!siguiente.complete) {
        return;
    }

    const saliente = fotos[actual];
    fotos.forEach((foto) => foto.classList.remove("saliendo", "entrando"));
    siguiente.classList.add("activa", "entrando");
    saliente.classList.remove("activa");
    saliente.classList.add("saliendo");
    marcarPunto(puntos, indiceSiguiente);
    setTimeout(() => {
        saliente.classList.remove("saliendo");
        siguiente.classList.remove("entrando");
    }, DURACION_PASE);
}

function iniciarGaleria(galeria) {
    const fotos = [...galeria.querySelectorAll("img")];
    if (fotos.length < 2) {
        return;
    }
    const puntos = galeria.querySelector(".puntos-galeria") ?? crearPuntosGaleria(galeria, fotos);
    if (reducirMovimiento.matches) {
        return;
    }

    let enPausa = false;
    let enPantalla = true;

    let observador;
    if ("IntersectionObserver" in window) {
        observador = new IntersectionObserver(([entrada]) => {
            enPantalla = entrada.isIntersecting;
        });
        observador.observe(galeria);
    }

    galeria.addEventListener("pointerenter", () => { enPausa = true; });
    galeria.addEventListener("pointerleave", () => { enPausa = false; });

    // Cada galería arranca con un pequeño desfasaje para que no cambien todas a la vez.
    const intervalo = PAUSA_ENTRE_FOTOS + Math.random() * 800;
    const reloj = setInterval(() => {
        if (!galeria.isConnected) {
            clearInterval(reloj);
            observador?.disconnect();
            return;
        }
        if (!enPausa && enPantalla && !document.hidden) {
            pasarFoto(fotos, puntos);
        }
    }, intervalo);
}

document.querySelectorAll(".galeria").forEach(iniciarGaleria);

const panel = document.getElementById("panel-categoria");
const panelCuerpo = document.getElementById("panel-cuerpo");
let mosaicoAbierto = null;

function abrirPanel(boton) {
    const mosaico = boton.closest(".mosaico");
    const imagen = mosaico.querySelector(".tarjeta-imagen").cloneNode(true);
    const detalle = [...mosaico.querySelector(".mosaico-detalle").children].map((nodo) => nodo.cloneNode(true));

    panelCuerpo.replaceChildren(imagen, ...detalle);
    iniciarGaleria(imagen);
    panelCuerpo.querySelector("h3").id = "panel-titulo";
    mosaicoAbierto = boton;

    panel.showModal();
    history.pushState({ panel: true }, "");
}

document.querySelectorAll(".mosaico-boton[aria-haspopup]").forEach((boton) => {
    boton.addEventListener("click", () => abrirPanel(boton));
});

panel.querySelector("[data-cerrar-panel]").addEventListener("click", () => panel.close());

panel.addEventListener("click", (evento) => {
    if (evento.target === panel) {
        panel.close();
    }
});

panel.addEventListener("close", () => {
    if (history.state?.panel) {
        history.back();
    }
    mosaicoAbierto?.focus();
    mosaicoAbierto = null;
});

window.addEventListener("popstate", () => {
    if (panel.open) {
        panel.close();
    }
});

document.getElementById("catalogo").classList.add("catalogo-activo");

const botonFlotante = document.getElementById("btn-whatsapp-flotante");
botonFlotante.href = linkWhatsapp(MENSAJES.flotante);

function mostrarFlotante() {
    const alto = window.scrollY || document.documentElement.scrollTop;
    if (alto > 200) {
        botonFlotante.classList.add("visible");
    } else if (alto < 80) {
        botonFlotante.classList.remove("visible");
    }
}

window.addEventListener("scroll", mostrarFlotante, { passive: true });
mostrarFlotante();

// ===== Formulario de consulta =====

const formConsulta = document.getElementById("form-consulta");
const botonConsulta = document.getElementById("btn-enviar-consulta");
const confirmacionConsulta = document.getElementById("confirmacion-consulta");

formConsulta.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const datos = Object.fromEntries(new FormData(formConsulta));
    for (const clave in datos) {
        datos[clave] = datos[clave].trim();
    }
    datos.nombre = [datos.nombre, datos.apellido].filter(Boolean).join(" ");
    datos.correo = datos.correo || "No indicado";
    datos.descripcion = datos.descripcion ? `\n\n${datos.descripcion}` : "";

    window.open(linkWhatsapp(completar(MENSAJES.formulario, datos)), "_blank", "noopener");
    confirmacionConsulta.textContent = "Abrimos WhatsApp con tu mensaje listo. Solo te falta tocar enviar.";
    botonConsulta.classList.add("enviado");
    setTimeout(() => botonConsulta.classList.remove("enviado"), 1800);
});

// ===== Header =====

const cabecera = document.querySelector("header");
const pantallaAncha = window.matchMedia("(min-width: 1024px)");
const enlacesMenu = [...document.querySelectorAll("#panel-menu .item-menu")];
const seccionesMenu = enlacesMenu.map((enlace) => document.querySelector(enlace.hash));
let seccionActual = null;
let destinoMenu = null;
let esperaMenu = null;
let limiteMenu;
let observadorMenu;

function marcarSeccionActual(seccion) {
    if (seccion === seccionActual) {
        return;
    }
    seccionActual = seccion;
    enlacesMenu.forEach((enlace) => {
        if (enlace.hash === `#${seccion.id}`) {
            enlace.setAttribute("aria-current", "true");
        } else {
            enlace.removeAttribute("aria-current");
        }
    });
}

function actualizarSeccionActual() {
    if (destinoMenu) {
        return;
    }

    const alto = document.documentElement.clientHeight;
    const seccion = seccionesMenu.findLast((elemento) => elemento.getBoundingClientRect().top <= alto / 2)
        ?? seccionesMenu[0];
    marcarSeccionActual(seccion);
}

function retomarSeccionActual() {
    clearTimeout(esperaMenu);
    esperaMenu = null;
    destinoMenu = null;
    actualizarSeccionActual();
}

function esperarFinDesplazamiento() {
    clearTimeout(esperaMenu);
    esperaMenu = setTimeout(() => {
        const destino = destinoMenu.getBoundingClientRect();
        if (destino.top < document.documentElement.clientHeight
            && destino.bottom > cabecera.getBoundingClientRect().bottom) {
            esperaMenu = null;
        } else if (performance.now() < limiteMenu) {
            esperarFinDesplazamiento();
        } else {
            retomarSeccionActual();
        }
    }, Math.min(150, Math.max(0, limiteMenu - performance.now())));
}

enlacesMenu.forEach((enlace, indice) => {
    enlace.addEventListener("click", (evento) => {
        if (evento.defaultPrevented || evento.button !== 0 || evento.altKey
            || evento.ctrlKey || evento.metaKey || evento.shiftKey) {
            return;
        }

        destinoMenu = seccionesMenu[indice];
        limiteMenu = performance.now() + 2000;
        marcarSeccionActual(destinoMenu);
        esperarFinDesplazamiento();
    });
});

function interrumpirDesplazamientoMenu() {
    if (esperaMenu !== null) {
        window.scrollTo({ top: window.scrollY, behavior: "instant" });
    }
    if (destinoMenu) {
        retomarSeccionActual();
    }
}

window.addEventListener("wheel", (evento) => {
    if (evento.deltaY !== 0 && !evento.ctrlKey) {
        interrumpirDesplazamientoMenu();
    }
}, { passive: true });
window.addEventListener("touchmove", interrumpirDesplazamientoMenu, { passive: true });

const teclasDesplazamiento = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
window.addEventListener("keydown", (evento) => {
    if (!evento.defaultPrevented && teclasDesplazamiento.includes(evento.key)
        && !evento.target.closest("input, textarea, select, button, [contenteditable]")) {
        interrumpirDesplazamientoMenu();
    }
});

function observarSeccionActual() {
    if ("IntersectionObserver" in window) {
        observadorMenu?.disconnect();
        const alto = document.documentElement.clientHeight;
        const mitad = Math.floor(alto / 2);
        // Los márgenes en píxeles mantienen la franja centrada al cambiar el ancho.
        observadorMenu = new IntersectionObserver(actualizarSeccionActual, {
            rootMargin: `-${Math.max(0, mitad - 1)}px 0px -${Math.max(0, alto - mitad - 1)}px 0px`
        });
        seccionesMenu.forEach((seccion) => observadorMenu.observe(seccion));
    }
    actualizarSeccionActual();
}

window.addEventListener("resize", observarSeccionActual);
observarSeccionActual();

// ===== Entrada de secciones =====

const pendientes = new Set();
let observadorEntrada;

function revelar(elemento) {
    elemento.classList.add("visible");
    pendientes.delete(elemento);
    observadorEntrada?.unobserve(elemento);
}

function revelarHasta(limite) {
    pendientes.forEach((elemento) => {
        if (elemento.getBoundingClientRect().top <= limite) {
            revelar(elemento);
        }
    });
}

function revelarDestino() {
    const destino = seccionesMenu.find((seccion) => `#${seccion.id}` === location.hash);
    if (destino) {
        revelarHasta(destino.getBoundingClientRect().top + document.documentElement.clientHeight);
    }
}

function iniciarEntrada() {
    const elementos = [...document.querySelectorAll("#nosotros, #catalogo, #contacto, .mosaico")];
    if (reducirMovimiento.matches || !("IntersectionObserver" in window)) {
        elementos.forEach(revelar);
        return;
    }
    observadorEntrada = new IntersectionObserver((entradas) => {
        entradas.forEach((entrada) => {
            if (entrada.intersectionRatio >= 0.15) {
                revelar(entrada.target);
            }
        });
    }, { threshold: 0.15 });

    document.querySelectorAll(".mosaico").forEach((mosaico, i) => {
        mosaico.style.setProperty("--i", i);
    });

    const alto = document.documentElement.clientHeight;
    const destino = seccionesMenu.find((seccion) => `#${seccion.id}` === location.hash);
    const limiteInicial = alto + Math.max(0, destino?.getBoundingClientRect().top ?? 0);
    elementos.forEach((elemento) => {
        if (elemento.getBoundingClientRect().top <= limiteInicial) {
            revelar(elemento);
        } else {
            elemento.classList.add("revelar");
            pendientes.add(elemento);
            observadorEntrada.observe(elemento);
        }
    });

    function descubrirAlCargar() {
        revelarHasta(document.documentElement.clientHeight);
        setTimeout(() => revelarHasta(16), 3000);
    }

    if (document.readyState === "complete") {
        descubrirAlCargar();
    } else {
        window.addEventListener("load", descubrirAlCargar, { once: true });
    }
    window.addEventListener("hashchange", revelarDestino);
    reducirMovimiento.addEventListener("change", (evento) => {
        if (evento.matches) {
            pendientes.forEach(revelar);
        }
    });
}

iniciarEntrada();

// ===== Impresora 3D del hero =====

const impresora = document.querySelector(".impresora");
const panelImpresora = impresora.querySelector(".panel-impresora");
const estadoImpresora = panelImpresora.querySelector(".estado-impresora");
const capasImpresora = panelImpresora.querySelector(".capas-impresora");
const filamentoImpresora = panelImpresora.querySelector(".filamento-impresora");
const botonesFilamento = impresora.querySelectorAll(".color-filamento");

let impresora3D;
let filamentoElegido = botonesFilamento[0];
let avisarColor;

function datosFilamento() {
    return {
        color: getComputedStyle(document.documentElement).getPropertyValue(filamentoElegido.dataset.color).trim(),
        nombre: filamentoElegido.getAttribute("aria-label")
    };
}

function mostrarEstado(estado, impresas, capas, progreso) {
    const capa = `Capa ${impresas} de ${capas}`;
    if (estadoImpresora.textContent !== estado) {
        estadoImpresora.textContent = estado;
    }
    if (capasImpresora.textContent !== capa) {
        capasImpresora.textContent = capa;
    }
    panelImpresora.style.setProperty("--progreso-impresora", progreso);
}

botonesFilamento.forEach((boton) => {
    boton.addEventListener("click", () => {
        filamentoElegido = boton;
        document.documentElement.style.setProperty("--acento", `var(${boton.dataset.color})`);
        botonesFilamento.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
        avisarColor?.(datosFilamento());
    });
});

// ===== Girar la impresora =====
// Arrastrando de costado gira la cámara; de arriba abajo la inclina un poco. Al soltar vuelve sola.
// touch-action: pan-y deja que el dedo siga desplazando la página hacia abajo.

const GIRO_MAXIMO = 50;
const INCLINACION_MINIMA = -18;
const INCLINACION_MAXIMA = 10;
const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

let giro = 0;
let inclinacion = 0;
let arrastre = null;
let giroConTeclado = false;

function volverAlCentro() {
    giroConTeclado = false;
    giro = 0;
    inclinacion = 0;
}

impresora.addEventListener("pointerdown", (evento) => {
    if (!impresora3D || evento.target.closest(".colores-filamento") || evento.button > 0) {
        return;
    }
    arrastre = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, ...impresora3D.orientacion() };
    impresora.setPointerCapture(evento.pointerId);
    impresora.classList.add("arrastrando");
});

impresora.addEventListener("pointermove", (evento) => {
    if (!arrastre || evento.pointerId !== arrastre.id) {
        return;
    }
    giro = limitar(arrastre.giro + (evento.clientX - arrastre.x) * 0.35, -GIRO_MAXIMO, GIRO_MAXIMO);
    inclinacion = limitar(arrastre.inclinacion - (evento.clientY - arrastre.y) * 0.15, INCLINACION_MINIMA, INCLINACION_MAXIMA);
    if (Math.hypot(evento.clientX - arrastre.x, evento.clientY - arrastre.y) > 12) {
        impresora.classList.add("girada");
    }
});

function soltar(evento) {
    if (!arrastre || evento.pointerId !== arrastre.id) {
        return;
    }
    arrastre = null;
    impresora.classList.remove("arrastrando");
    volverAlCentro();
}

impresora.addEventListener("pointerup", soltar);
impresora.addEventListener("pointercancel", soltar);

impresora.addEventListener("keydown", (evento) => {
    const pasos = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] };
    const paso = pasos[evento.key];
    if (!paso || evento.target !== impresora) {
        return;
    }
    evento.preventDefault();
    giroConTeclado = true;
    giro = limitar(giro + paso[0], -GIRO_MAXIMO, GIRO_MAXIMO);
    inclinacion = limitar(inclinacion + paso[1], INCLINACION_MINIMA, INCLINACION_MAXIMA);
    impresora.classList.add("girada");
});

impresora.addEventListener("blur", volverAlCentro);


const punteroFino = window.matchMedia("(hover: hover) and (pointer: fine)");

function inclinarConPuntero(evento) {
    if (!impresora3D || !punteroFino.matches || evento.pointerType !== "mouse" || arrastre !== null || giroConTeclado) {
        return;
    }
    const marco = impresora.getBoundingClientRect();
    const x = limitar((evento.clientX - marco.left) / marco.width, 0, 1);
    const y = limitar((evento.clientY - marco.top) / marco.height, 0, 1);
    giro = (x - 0.5) * 24;
    inclinacion = (y - 0.5) * -6;
}

function centrarSinArrastre() {
    if (arrastre === null && !giroConTeclado) {
        volverAlCentro();
    }
}

impresora.addEventListener("pointermove", inclinarConPuntero);
impresora.addEventListener("pointerleave", centrarSinArrastre);
punteroFino.addEventListener("change", centrarSinArrastre);

const hero = document.getElementById("inicio");
let cuadroScroll = null;

function actualizarParallax() {
    if (pantallaAncha.matches || reducirMovimiento.matches) {
        impresora.style.removeProperty("--escala-escena");
        impresora.style.removeProperty("--opacidad-escena");
        return;
    }
    const marco = hero.getBoundingClientRect();
    const salida = limitar(-marco.top / marco.height, 0, 1);
    impresora.style.setProperty("--escala-escena", 1 - salida * 0.08);
    impresora.style.setProperty("--opacidad-escena", 1 - salida * 0.4);
}

function actualizarDesplazamiento() {
    cuadroScroll = null;
    cabecera.classList.toggle("header-compacto", window.scrollY > 24);
    actualizarSeccionActual();
    // Los elementos que saltaron por encima de la pantalla pueden no cruzar el umbral.
    revelarHasta(16);
    actualizarParallax();
}

function pedirCuadroScroll() {
    if (cuadroScroll === null) {
        cuadroScroll = requestAnimationFrame(actualizarDesplazamiento);
    }
}

window.addEventListener("scroll", () => {
    if (esperaMenu !== null) {
        esperarFinDesplazamiento();
    } else {
        destinoMenu = null;
    }
    pedirCuadroScroll();
}, { passive: true });
window.addEventListener("resize", pedirCuadroScroll);
window.addEventListener("load", pedirCuadroScroll);
reducirMovimiento.addEventListener("change", pedirCuadroScroll);
pedirCuadroScroll();

function permiteImpresora3D() {
    return !reducirMovimiento.matches && !navigator.connection?.saveData
        && !(navigator.deviceMemory <= 2) && !(navigator.hardwareConcurrency <= 2);
}

function mostrarRespaldo(motivo) {
    impresora3D?.dispose();
    impresora3D = null;
    impresora.classList.remove("modo-3d");
    if (arrastre && impresora.hasPointerCapture(arrastre.id)) {
        impresora.releasePointerCapture(arrastre.id);
    }
    arrastre = null;
    volverAlCentro();
    impresora.classList.remove("arrastrando", "girada");
    impresora.removeAttribute("tabindex");
    impresora.removeAttribute("aria-roledescription");
    impresora.removeAttribute("aria-label");
    impresora.removeAttribute("role");
    impresora.querySelector(".impresora-fija").removeAttribute("aria-hidden");
    if (motivo) {
        console.warn(`Impresora 3D: ${motivo}. Se muestra la imagen fija.`);
    }
}

async function cargarImpresora3D() {
    if (!permiteImpresora3D()) {
        return;
    }

    const canvas = document.createElement("canvas");
    let contexto;
    try {
        contexto = canvas.getContext("webgl2", { antialias: true, alpha: false });
        if (!contexto) {
            return;
        }

        const { iniciarImpresora3D } = await import("./impresora3d.js");
        if (!permiteImpresora3D()) {
            contexto.getExtension("WEBGL_lose_context")?.loseContext();
            return;
        }

        impresora3D = iniciarImpresora3D(impresora, {
            canvas,
            contexto,
            obtenerGiro: () => ({ giro, inclinacion, manual: arrastre !== null || giroConTeclado }),
            get filamento() { return datosFilamento(); },
            alCambiarColor(avisar) {
                avisarColor = avisar;
                return () => { avisarColor = undefined; };
            },
            alContar: mostrarEstado,
            alLlegarColor({ color, nombre }) {
                filamentoImpresora.textContent = nombre;
                panelImpresora.style.setProperty("--muestra-panel", color);
            },
            alPrimerCuadro() {
                impresora.classList.add("modo-3d");
                impresora.setAttribute("role", "group");
                impresora.setAttribute("tabindex", "0");
                impresora.setAttribute("aria-roledescription", "impresora 3D interactiva");
                impresora.setAttribute("aria-label", "Impresora 3D imprimiendo ZUNOX 3D y el logo. Arrastrala o usá las flechas para girarla.");
                impresora.querySelector(".impresora-fija").setAttribute("aria-hidden", "true");
            },
            alFallar: mostrarRespaldo
        });
        if (!permiteImpresora3D()) {
            mostrarRespaldo();
        }
    } catch {
        if (contexto && !contexto.isContextLost()) {
            contexto.getExtension("WEBGL_lose_context")?.loseContext();
        }
        mostrarRespaldo("falló la carga");
    }
}

function programarImpresora3D() {
    if (!permiteImpresora3D() || !("IntersectionObserver" in window)) {
        return;
    }
    const cercania = new IntersectionObserver(([entrada]) => {
        if (!entrada.isIntersecting) {
            return;
        }
        cercania.disconnect();
        if ("requestIdleCallback" in window) {
            window.requestIdleCallback(cargarImpresora3D);
        } else {
            setTimeout(cargarImpresora3D, 600);
        }
    }, { rootMargin: "200px" });
    cercania.observe(impresora);
}

function programarImpresoraAlCargar() {
    if (document.readyState === "complete") {
        programarImpresora3D();
    } else {
        window.addEventListener("load", programarImpresora3D, { once: true });
    }
}

function prepararIntro(intro) {
    const clases = document.documentElement.classList;
    const eventos = new AbortController();
    const respaldo = setTimeout(terminarIntro, 6000);
    let saltada = false;

    function terminarIntro() {
        clearTimeout(respaldo);
        eventos.abort();
        intro.remove();
        programarImpresoraAlCargar();
    }

    function comprobarMovimiento() {
        if (reducirMovimiento.matches) {
            clases.remove("intro-activa");
            terminarIntro();
        }
    }

    function saltarIntro(evento) {
        evento.preventDefault();
        evento.stopImmediatePropagation();
        if (saltada) {
            return;
        }

        saltada = true;
        if (!clases.contains("intro-lista")) {
            intro.classList.add("intro-saltada-en-frio");
        }
        intro.getAnimations({ subtree: true }).forEach((animacion) => animacion.pause());
        intro.animate([{ opacity: getComputedStyle(intro).opacity }, { opacity: 0 }], {
            duration: 200,
            fill: "forwards"
        }).addEventListener("finish", terminarIntro, { signal: eventos.signal });

        clases.add("intro-saltada", "intro-lista");
        // Al cambiar la demora, volver al primer cuadro del hero para que entre desde ahora.
        hero.getAnimations({ subtree: true }).forEach((animacion) => {
            if (animacion.animationName === "entrar-renglon" || animacion.animationName === "entrar-hero") {
                animacion.currentTime = 0;
            }
        });
    }

    const { signal } = eventos;
    for (const tipo of ["pointerdown", "wheel", "touchmove", "keydown", "click"]) {
        window.addEventListener(tipo, saltarIntro, { capture: true, passive: false, signal });
    }
    intro.addEventListener("animationend", (evento) => {
        if (!saltada && evento.target === intro && evento.animationName === "intro-fin") {
            terminarIntro();
        }
    }, { signal });
    reducirMovimiento.addEventListener("change", comprobarMovimiento, { signal });
    comprobarMovimiento();
}

const intro = document.querySelector("html.intro-activa .intro");
if (intro) {
    prepararIntro(intro);
} else {
    programarImpresoraAlCargar();
}

function comprobarPreferencias3D() {
    if (impresora3D && !permiteImpresora3D()) {
        mostrarRespaldo();
    }
}

reducirMovimiento.addEventListener("change", comprobarPreferencias3D);
navigator.connection?.addEventListener?.("change", comprobarPreferencias3D);
