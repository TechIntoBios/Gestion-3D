const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
const pantallaAncha = window.matchMedia("(min-width: 1024px)");

// ===== Nosotros: "De tu idea a la pieza" =====

function iniciarProceso() {
    const seccion = document.getElementById("nosotros");
    if (!seccion) {
        return;
    }

    const cuerpo = seccion.querySelector(".proceso-cuerpo");
    const visual = seccion.querySelector(".proceso-visual");
    const marco = seccion.querySelector(".proceso-marco");
    const capas = [...seccion.querySelectorAll(".proceso-capa")];
    const botones = [...seccion.querySelectorAll(".proceso-paso")];

    if (!cuerpo || !visual || !marco || capas.length < 3 || botones.length < 3) {
        return;
    }

    const DURACION_PASE_MS = 600;
    const TRAMOS = 2.4; // Dos pasos y la pausa final, igual que en secciones.css.
    let pasoActual = 0;
    let animacionId = null;
    let cuadroScroll = null;
    let observadorAuto = null;
    let timersAuto = [];
    let autoEjecutado = false;
    let usuarioInteractuo = false;

    function cancelarAuto() {
        timersAuto.forEach((id) => clearTimeout(id));
        timersAuto = [];
        observadorAuto?.disconnect();
        observadorAuto = null;
    }

    function cancelarAnimacion() {
        if (animacionId !== null) {
            cancelAnimationFrame(animacionId);
            animacionId = null;
        }
    }

    function marcarPasoActivo(indice) {
        pasoActual = indice;
        botones.forEach((boton, i) => {
            boton.setAttribute("aria-pressed", String(i === indice));
        });
    }

    function limpiarEstilosMarco() {
        marco.style.removeProperty("--p1");
        marco.style.removeProperty("--p2");
        marco.style.removeProperty("--p-entrada");
        marco.style.removeProperty("--linea-pos");
        marco.style.removeProperty("--linea-opacidad");
        capas.forEach((capa) => capa.classList.remove("capa-base", "capa-entrante", "capa-activa"));
    }

    function aplicarPasoInstantaneo(indice) {
        cancelarAnimacion();
        marcarPasoActivo(indice);

        if (reducirMovimiento.matches) {
            capas.forEach((capa, i) => capa.classList.toggle("capa-activa", i === indice));
            return;
        }

        capas.forEach((capa, i) => {
            capa.classList.toggle("capa-base", i === indice);
            capa.classList.remove("capa-entrante");
        });
        marco.style.setProperty("--p-entrada", "1");
        marco.style.setProperty("--linea-pos", "0");
        marco.style.setProperty("--linea-opacidad", "0");
    }

    function transicionarAPaso(indiceDestino) {
        if (indiceDestino === pasoActual && animacionId === null) {
            return;
        }

        if (reducirMovimiento.matches) {
            aplicarPasoInstantaneo(indiceDestino);
            return;
        }

        cancelarAnimacion();
        const origen = pasoActual;
        marcarPasoActivo(indiceDestino);

        capas.forEach((capa, i) => {
            capa.classList.toggle("capa-base", i === origen);
            capa.classList.toggle("capa-entrante", i === indiceDestino);
        });

        const inicio = performance.now();

        function cuadro(ahora) {
            const t = limitar((ahora - inicio) / DURACION_PASE_MS, 0, 1);
            // Curva cúbica suave
            const progreso = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            const opacidadLinea = Math.sin(t * Math.PI);

            marco.style.setProperty("--p-entrada", progreso.toFixed(4));
            marco.style.setProperty("--linea-pos", progreso.toFixed(4));
            marco.style.setProperty("--linea-opacidad", opacidadLinea.toFixed(4));

            if (t < 1) {
                animacionId = requestAnimationFrame(cuadro);
            } else {
                animacionId = null;
                capas.forEach((capa, i) => {
                    capa.classList.toggle("capa-base", i === indiceDestino);
                    capa.classList.remove("capa-entrante");
                });
                marco.style.setProperty("--linea-opacidad", "0");
            }
        }

        animacionId = requestAnimationFrame(cuadro);
    }

    // Desde dónde queda fija la imagen y cuánto hay que bajar por cada paso.
    function medirRecorrido() {
        const arriba = parseFloat(getComputedStyle(visual).top) || 0;
        return {
            inicio: cuerpo.getBoundingClientRect().top + window.scrollY - arriba,
            tramo: Math.max(1, (cuerpo.offsetHeight - visual.offsetHeight) / TRAMOS)
        };
    }

    function actualizarScrollCompu() {
        cuadroScroll = null;
        if (!pantallaAncha.matches || reducirMovimiento.matches) {
            return;
        }

        // Cada estado se completa cuando su paso se frena debajo del anterior.
        const { inicio, tramo } = medirRecorrido();
        const progreso = limitar((window.scrollY - inicio) / tramo, 0, 2);
        const p1 = limitar((progreso - 0.15) / 0.7, 0, 1);
        const p2 = limitar((progreso - 1.15) / 0.7, 0, 1);

        marco.style.setProperty("--p1", p1.toFixed(4));
        marco.style.setProperty("--p2", p2.toFixed(4));

        let lineaPos = 0;
        let lineaOpacidad = 0;
        if (p1 > 0 && p1 < 1) {
            lineaPos = p1;
            lineaOpacidad = Math.min(p1 * 10, (1 - p1) * 10, 1);
        } else if (p2 > 0 && p2 < 1) {
            lineaPos = p2;
            lineaOpacidad = Math.min(p2 * 10, (1 - p2) * 10, 1);
        }

        marco.style.setProperty("--linea-pos", lineaPos.toFixed(4));
        marco.style.setProperty("--linea-opacidad", lineaOpacidad.toFixed(4));

        const indiceActivo = Math.round(progreso);
        marcarPasoActivo(indiceActivo);
    }

    function pedirScrollCompu() {
        if (cuadroScroll === null) {
            cuadroScroll = requestAnimationFrame(actualizarScrollCompu);
        }
    }

    function programarAutoAvanceMovil() {
        if (autoEjecutado || usuarioInteractuo || pantallaAncha.matches || reducirMovimiento.matches) {
            return;
        }
        if (!("IntersectionObserver" in window)) {
            return;
        }

        observadorAuto = new IntersectionObserver(([entrada]) => {
            if (!entrada.isIntersecting || autoEjecutado || usuarioInteractuo) {
                return;
            }
            autoEjecutado = true;
            observadorAuto?.disconnect();
            observadorAuto = null;

            timersAuto.push(
                setTimeout(() => {
                    if (!usuarioInteractuo && !pantallaAncha.matches && !reducirMovimiento.matches) {
                        transicionarAPaso(1);
                    }
                }, 700),
                setTimeout(() => {
                    if (!usuarioInteractuo && !pantallaAncha.matches && !reducirMovimiento.matches) {
                        transicionarAPaso(2);
                    }
                }, 2200)
            );
        }, { threshold: 0.35 });

        observadorAuto.observe(seccion);
    }

    function configurarModo() {
        cancelarAnimacion();
        cancelarAuto();
        limpiarEstilosMarco();

        if (reducirMovimiento.matches) {
            seccion.classList.remove("proceso-activo", "proceso-modo-botones");
            seccion.classList.add("proceso-reducido");
            aplicarPasoInstantaneo(2);
            return;
        }

        seccion.classList.remove("proceso-reducido");
        seccion.classList.add("proceso-activo");

        if (pantallaAncha.matches) {
            seccion.classList.remove("proceso-modo-botones");
            actualizarScrollCompu();
        } else {
            seccion.classList.add("proceso-modo-botones");
            aplicarPasoInstantaneo(pasoActual);
            programarAutoAvanceMovil();
        }
    }

    botones.forEach((boton) => {
        boton.addEventListener("click", () => {
            const indice = Number(boton.dataset.paso);
            usuarioInteractuo = true;
            cancelarAuto();

            if (reducirMovimiento.matches) {
                aplicarPasoInstantaneo(indice);
                return;
            }

            if (pantallaAncha.matches) {
                const { inicio, tramo } = medirRecorrido();
                window.scrollTo({ top: inicio + tramo * indice, behavior: "smooth" });
            } else {
                transicionarAPaso(indice);
            }
        });
    });

    window.addEventListener("scroll", () => {
        if (pantallaAncha.matches && !reducirMovimiento.matches) {
            pedirScrollCompu();
        }
    }, { passive: true });

    window.addEventListener("resize", () => {
        if (pantallaAncha.matches && !reducirMovimiento.matches) {
            pedirScrollCompu();
        }
    });

    pantallaAncha.addEventListener("change", configurarModo);
    reducirMovimiento.addEventListener("change", configurarModo);
    configurarModo();
}

iniciarProceso();
