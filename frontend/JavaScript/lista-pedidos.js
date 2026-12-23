import { mensajeError, pedirApi } from "./api.js";
import { formatoFecha, formatoPesos } from "./funciones.js";
import { exigirSesion } from "./sesion.js";

const CLAVE_ESTADO = "zunox_lista_pedidos_estado";
const FILTROS_VALIDOS = ["todos", "pendiente", "realizado", "cancelado"];
const ORDEN_ESTADOS = { pendiente: 0, realizado: 1, cancelado: 2 };
const ETIQUETAS_ESTADO = {
    pendiente: "Pendiente",
    realizado: "Realizado",
    cancelado: "Cancelado"
};
const SVG_NS = "http://www.w3.org/2000/svg";

const filtrosLista = document.getElementById("filtros-lista");
const filtrosIndicador = document.getElementById("filtros-indicador");
const botonesFiltro = Array.from(document.querySelectorAll(".lista-btn-filtro"));
const inputBusqueda = document.getElementById("input-busqueda");
const btnLimpiarInput = document.getElementById("btn-limpiar-input");
const resumenResultados = document.getElementById("resumen-resultados");
const tablaEnvoltorio = document.getElementById("tabla-envoltorio");
const tbodyPedidos = document.getElementById("tbody-pedidos");
const listaTarjetas = document.getElementById("lista-tarjetas");
const estadoVacio = document.getElementById("estado-vacio");
const vacioTitulo = document.getElementById("vacio-titulo");
const vacioTexto = document.getElementById("vacio-texto");
const btnLimpiarVacio = document.getElementById("btn-limpiar-vacio");
const btnReintentar = document.getElementById("btn-reintentar");
const lnkNuevoVacio = document.getElementById("lnk-nuevo-vacio");

let pedidos = [];
let filtroActivo = "todos";
let textoBusqueda = "";
let timerScroll = null;
let cargaExitosa = false;

function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function sinEspaciosNiGuiones(texto) {
    return String(texto ?? "").replace(/[\s-]/g, "").toLowerCase();
}

function claveEstado(pedido) {
    const bruto = normalizarTexto(pedido.codigoestado || pedido.estado);
    if (bruto === "pendiente" || bruto === "realizado" || bruto === "cancelado") {
        return bruto;
    }
    return "neutro";
}

function etiquetaEstado(pedido, clave) {
    const texto = String(pedido.estado ?? "").trim();
    if (texto) {
        return texto;
    }
    if (ETIQUETAS_ESTADO[clave]) {
        return ETIQUETAS_ESTADO[clave];
    }
    const codigo = String(pedido.codigoestado ?? "").trim();
    return codigo || "Sin estado";
}

function nombreCliente(pedido) {
    const nombre = String(pedido.cliente?.nombre ?? "").trim();
    const apellido = String(pedido.cliente?.apellido ?? "").trim();
    const completo = `${nombre} ${apellido}`.trim();
    return completo || "Sin cliente";
}

function textoFecha(valor) {
    if (!valor) {
        return "—";
    }
    const texto = String(valor).trim();
    const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    const fecha = soloFecha
        ? new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]))
        : new Date(texto);

    return Number.isNaN(fecha.getTime()) ? "—" : formatoFecha.format(fecha);
}

function textoTotal(valor) {
    const numero = Number(valor);
    return formatoPesos.format(Number.isFinite(numero) ? numero : 0);
}

function cargarEstadoGuardado() {
    try {
        const guardado = sessionStorage.getItem(CLAVE_ESTADO);
        if (!guardado) {
            return { filtro: "todos", busqueda: "", scrollY: 0 };
        }
        const datos = JSON.parse(guardado);
        return {
            filtro: FILTROS_VALIDOS.includes(datos?.filtro) ? datos.filtro : "todos",
            busqueda: typeof datos?.busqueda === "string" ? datos.busqueda : "",
            scrollY: typeof datos?.scrollY === "number" && datos.scrollY > 0 ? datos.scrollY : 0
        };
    }
    catch {
        return { filtro: "todos", busqueda: "", scrollY: 0 };
    }
}

function guardarEstadoActual() {
    try {
        sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify({
            filtro: filtroActivo,
            busqueda: textoBusqueda,
            scrollY: window.scrollY || 0
        }));
    }
    catch {
        return;
    }
}

function actualizarIndicador(sinAnimacion) {
    const activo = filtrosLista.querySelector('.lista-btn-filtro[aria-pressed="true"]');
    if (!activo || !filtrosIndicador) {
        return;
    }

    if (sinAnimacion) {
        filtrosIndicador.classList.add("lista-sin-animacion");
    }

    filtrosIndicador.style.setProperty("--indicador-x", `${activo.offsetLeft}px`);
    filtrosIndicador.style.setProperty("--indicador-y", `${activo.offsetTop}px`);
    filtrosIndicador.style.setProperty("--indicador-ancho", `${activo.offsetWidth}px`);
    filtrosIndicador.style.setProperty("--indicador-alto", `${activo.offsetHeight}px`);

    if (sinAnimacion) {
        void filtrosIndicador.offsetWidth;
        filtrosIndicador.classList.remove("lista-sin-animacion");
    }
}

function actualizarContadores() {
    const conteo = {
        todos: pedidos.length,
        pendiente: 0,
        realizado: 0,
        cancelado: 0
    };

    pedidos.forEach((pedido) => {
        const clave = claveEstado(pedido);
        if (conteo[clave] !== undefined) {
            conteo[clave] += 1;
        }
    });

    Object.keys(conteo).forEach((clave) => {
        const nodo = document.querySelector(`[data-contador="${clave}"]`);
        if (nodo) {
            nodo.textContent = String(conteo[clave]);
        }
    });
}

function crearElementoSvg(etiqueta, atributos) {
    const el = document.createElementNS(SVG_NS, etiqueta);
    Object.entries(atributos).forEach(([clave, valor]) => {
        el.setAttribute(clave, valor);
    });
    return el;
}

function crearIconoEstado(clave) {
    const svg = crearElementoSvg("svg", {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true"
    });

    svg.appendChild(crearElementoSvg("circle", { cx: "12", cy: "12", r: "9" }));

    if (clave === "pendiente") {
        svg.appendChild(crearElementoSvg("polyline", { points: "12 7 12 12 15 14" }));
    } else if (clave === "realizado") {
        svg.appendChild(crearElementoSvg("polyline", { points: "9 12 11 14 15 10" }));
    } else if (clave === "cancelado") {
        svg.appendChild(crearElementoSvg("line", { x1: "9", y1: "9", x2: "15", y2: "15" }));
        svg.appendChild(crearElementoSvg("line", { x1: "15", y1: "9", x2: "9", y2: "15" }));
    } else {
        svg.appendChild(crearElementoSvg("line", { x1: "12", y1: "8", x2: "12", y2: "12" }));
        svg.appendChild(crearElementoSvg("line", { x1: "12", y1: "16", x2: "12.01", y2: "16" }));
    }

    return svg;
}

function crearBadgeEstado(pedido) {
    const clave = claveEstado(pedido);
    const badge = document.createElement("span");
    badge.className = `lista-badge-estado lista-badge-estado--${clave}`;

    const texto = document.createElement("span");
    texto.textContent = etiquetaEstado(pedido, clave);

    badge.appendChild(crearIconoEstado(clave));
    badge.appendChild(texto);
    return badge;
}

function coincideBusqueda(pedido, consultaNorm, consultaSinSep) {
    if (!consultaNorm) {
        return true;
    }

    const clienteNorm = normalizarTexto(nombreCliente(pedido));
    if (clienteNorm.includes(consultaNorm)) {
        return true;
    }

    const numeroTexto = String(pedido.numero ?? "");
    const consultaSinNumeral = consultaNorm.replace(/^#/, "");
    if (consultaSinNumeral && numeroTexto.includes(consultaSinNumeral)) {
        return true;
    }

    if (consultaSinSep) {
        const telSinSep = sinEspaciosNiGuiones(pedido.cliente?.telefono);
        if (telSinSep.includes(consultaSinSep)) {
            return true;
        }
    }

    return false;
}

function ordenarPedidos(lista) {
    return lista.slice().sort((a, b) => {
        const ordenA = ORDEN_ESTADOS[claveEstado(a)] ?? 3;
        const ordenB = ORDEN_ESTADOS[claveEstado(b)] ?? 3;
        if (ordenA !== ordenB) {
            return ordenA - ordenB;
        }

        const numA = Number(a.numero) || 0;
        const numB = Number(b.numero) || 0;
        if (numB !== numA) {
            return numB - numA;
        }

        return (Number(b.idpedido) || 0) - (Number(a.idpedido) || 0);
    });
}

function obtenerFiltrados() {
    const consultaNorm = normalizarTexto(textoBusqueda);
    const consultaSinSep = sinEspaciosNiGuiones(textoBusqueda);

    const filtrados = pedidos.filter((pedido) => {
        if (filtroActivo !== "todos" && claveEstado(pedido) !== filtroActivo) {
            return false;
        }
        return coincideBusqueda(pedido, consultaNorm, consultaSinSep);
    });

    return ordenarPedidos(filtrados);
}

function urlSeguimiento(pedido) {
    return `seguimientos?pedido=${encodeURIComponent(String(pedido.idpedido))}`;
}

function crearCeldaEnlace(url, principal, claseExtra) {
    const td = document.createElement("td");
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.className = claseExtra ? `lista-celda-link ${claseExtra}` : "lista-celda-link";

    if (!principal) {
        enlace.tabIndex = -1;
    }

    enlace.addEventListener("click", guardarEstadoActual);
    td.appendChild(enlace);
    return { td, enlace };
}

function construirFilaTabla(pedido) {
    const url = urlSeguimiento(pedido);
    const nombre = nombreCliente(pedido);
    const telefono = String(pedido.cliente?.telefono ?? "").trim();
    const total = textoTotal(pedido.total);
    const fecha = textoFecha(pedido.fecha);
    const obsLimpia = String(pedido.seguimiento ?? "").trim();

    const tr = document.createElement("tr");

    const cPedido = crearCeldaEnlace(url, true);
    const spanNumero = document.createElement("span");
    spanNumero.className = "lista-pedido-numero";
    spanNumero.textContent = `#${pedido.numero}`;
    cPedido.enlace.setAttribute("aria-label", `Abrir seguimiento del pedido #${pedido.numero} de ${nombre}`);
    cPedido.enlace.appendChild(spanNumero);

    const cCliente = crearCeldaEnlace(url, false);
    const bloqueCliente = document.createElement("div");
    bloqueCliente.className = "lista-celda-cliente";
    const nombreEl = document.createElement("span");
    nombreEl.className = "lista-celda-cliente-nombre";
    nombreEl.textContent = nombre;
    const telEl = document.createElement("span");
    telEl.className = "lista-celda-cliente-tel";
    telEl.textContent = telefono || "Sin teléfono";
    bloqueCliente.appendChild(nombreEl);
    bloqueCliente.appendChild(telEl);
    cCliente.enlace.appendChild(bloqueCliente);

    const cEstado = crearCeldaEnlace(url, false);
    cEstado.enlace.appendChild(crearBadgeEstado(pedido));

    const cObs = crearCeldaEnlace(url, false);
    const obsEl = document.createElement("span");
    obsEl.className = obsLimpia ? "lista-celda-obs" : "lista-celda-obs lista-vacia";
    obsEl.textContent = obsLimpia || "Sin observación";
    cObs.enlace.appendChild(obsEl);

    const cFecha = crearCeldaEnlace(url, false);
    const fechaEl = document.createElement("span");
    fechaEl.className = "lista-celda-fecha";
    fechaEl.textContent = fecha;
    cFecha.enlace.appendChild(fechaEl);

    const cTotal = crearCeldaEnlace(url, false, "lista-celda-total");
    const totalEl = document.createElement("span");
    totalEl.textContent = total;
    cTotal.enlace.appendChild(totalEl);

    tr.appendChild(cPedido.td);
    tr.appendChild(cCliente.td);
    tr.appendChild(cEstado.td);
    tr.appendChild(cObs.td);
    tr.appendChild(cFecha.td);
    tr.appendChild(cTotal.td);

    return tr;
}

function construirTarjetaMovil(pedido) {
    const url = urlSeguimiento(pedido);
    const nombre = nombreCliente(pedido);
    const total = textoTotal(pedido.total);
    const fecha = textoFecha(pedido.fecha);
    const obsLimpia = String(pedido.seguimiento ?? "").trim();

    const card = document.createElement("a");
    card.href = url;
    card.className = "lista-tarjeta";
    card.addEventListener("click", guardarEstadoActual);

    const top = document.createElement("div");
    top.className = "lista-tarjeta-top";

    const num = document.createElement("span");
    num.className = "lista-pedido-numero";
    num.textContent = `#${pedido.numero}`;

    top.appendChild(num);
    top.appendChild(crearBadgeEstado(pedido));

    const cliente = document.createElement("p");
    cliente.className = "lista-tarjeta-cliente";
    cliente.textContent = nombre;

    const obs = document.createElement("p");
    obs.className = obsLimpia ? "lista-tarjeta-obs" : "lista-tarjeta-obs lista-vacia";
    obs.textContent = obsLimpia || "Sin observación";

    const pie = document.createElement("div");
    pie.className = "lista-tarjeta-pie";

    const fechaEl = document.createElement("span");
    fechaEl.className = "lista-tarjeta-fecha";
    fechaEl.textContent = fecha;

    const totalEl = document.createElement("span");
    totalEl.className = "lista-tarjeta-total";
    totalEl.textContent = total;

    pie.appendChild(fechaEl);
    pie.appendChild(totalEl);

    card.appendChild(top);
    card.appendChild(cliente);
    card.appendChild(obs);
    card.appendChild(pie);

    return card;
}

function mostrarEstadoVacio({ titulo, texto, mostrarLimpiar = false, mostrarReintentar = false, mostrarNuevo = false }) {
    tablaEnvoltorio.hidden = true;
    listaTarjetas.hidden = true;
    estadoVacio.hidden = false;

    vacioTitulo.textContent = titulo;
    vacioTexto.textContent = texto;
    btnLimpiarVacio.hidden = !mostrarLimpiar;
    btnReintentar.hidden = !mostrarReintentar;
    lnkNuevoVacio.hidden = !mostrarNuevo;
}

function renderizar() {
    if (!cargaExitosa) {
        return;
    }

    const hayBusqueda = Boolean(textoBusqueda.trim());
    btnLimpiarInput.hidden = !hayBusqueda;

    if (pedidos.length === 0) {
        resumenResultados.textContent = "Todavía no hay pedidos.";
        mostrarEstadoVacio({
            titulo: "Todavía no hay pedidos.",
            texto: "Cargá el primero para empezar a llevar el seguimiento.",
            mostrarNuevo: true
        });
        return;
    }

    const filtrados = obtenerFiltrados();
    resumenResultados.textContent = filtrados.length === 1
        ? "Mostrando 1 pedido."
        : `Mostrando ${filtrados.length} pedidos.`;

    if (filtrados.length === 0) {
        if (hayBusqueda) {
            mostrarEstadoVacio({
                titulo: "Sin resultados",
                texto: `No encontramos pedidos que coincidan con "${textoBusqueda.trim()}".`,
                mostrarLimpiar: true
            });
        } else {
            mostrarEstadoVacio({
                titulo: "No hay pedidos en este estado",
                texto: "Probá cambiar el filtro para ver el resto de los pedidos.",
                mostrarLimpiar: true
            });
        }
        return;
    }

    estadoVacio.hidden = true;
    tablaEnvoltorio.hidden = false;
    listaTarjetas.hidden = false;

    const fragTabla = document.createDocumentFragment();
    const fragTarjetas = document.createDocumentFragment();

    filtrados.forEach((pedido) => {
        fragTabla.appendChild(construirFilaTabla(pedido));
        fragTarjetas.appendChild(construirTarjetaMovil(pedido));
    });

    tbodyPedidos.replaceChildren(fragTabla);
    listaTarjetas.replaceChildren(fragTarjetas);
}

function seleccionarFiltro(nuevoFiltro, sinAnimacion) {
    filtroActivo = nuevoFiltro;
    botonesFiltro.forEach((btn) => {
        const activo = btn.dataset.filtro === filtroActivo;
        btn.setAttribute("aria-pressed", String(activo));
    });
    actualizarIndicador(sinAnimacion);
    renderizar();
    guardarEstadoActual();
}

function limpiarBusquedaYFiltro() {
    textoBusqueda = "";
    inputBusqueda.value = "";
    if (filtroActivo !== "todos") {
        seleccionarFiltro("todos", false);
    } else {
        renderizar();
        guardarEstadoActual();
    }
    inputBusqueda.focus();
}

async function cargarPedidos(scrollObjetivo = 0) {
    cargaExitosa = false;
    tablaEnvoltorio.hidden = true;
    listaTarjetas.hidden = true;
    estadoVacio.hidden = true;
    resumenResultados.textContent = "Cargando pedidos...";

    // shortcut: trae todos los pedidos, paginar en el backend cuando pasen de unos 1000
    const resultado = await pedirApi("/Pedidos/listar");

    if (!resultado.ok) {
        resumenResultados.textContent = "";
        if (resultado.status === 404) {
            mostrarEstadoVacio({
                titulo: "Lista no disponible",
                texto: "La lista de pedidos todavía no está disponible."
            });
            return;
        }

        mostrarEstadoVacio({
            titulo: "No se pudieron cargar los pedidos",
            texto: mensajeError(resultado, "No se pudo cargar la lista de pedidos."),
            mostrarReintentar: true
        });
        return;
    }

    pedidos = Array.isArray(resultado.datos) ? resultado.datos : [];
    cargaExitosa = true;
    actualizarContadores();
    renderizar();
    actualizarIndicador(true);

    if (scrollObjetivo > 0) {
        requestAnimationFrame(() => {
            window.scrollTo(0, scrollObjetivo);
        });
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    const estadoGuardado = cargarEstadoGuardado();
    filtroActivo = estadoGuardado.filtro;
    textoBusqueda = estadoGuardado.busqueda;
    inputBusqueda.value = textoBusqueda;
    btnLimpiarInput.hidden = !textoBusqueda.trim();

    botonesFiltro.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.filtro === filtroActivo));
    });
    actualizarIndicador(true);

    botonesFiltro.forEach((btn) => {
        btn.addEventListener("click", () => {
            seleccionarFiltro(btn.dataset.filtro, false);
        });
    });

    inputBusqueda.addEventListener("input", () => {
        textoBusqueda = inputBusqueda.value;
        btnLimpiarInput.hidden = !textoBusqueda.trim();
        renderizar();
        guardarEstadoActual();
    });

    btnLimpiarInput.addEventListener("click", () => {
        textoBusqueda = "";
        inputBusqueda.value = "";
        btnLimpiarInput.hidden = true;
        renderizar();
        guardarEstadoActual();
        inputBusqueda.focus();
    });

    btnLimpiarVacio.addEventListener("click", limpiarBusquedaYFiltro);
    btnReintentar.addEventListener("click", () => cargarPedidos(0));

    window.addEventListener("resize", () => actualizarIndicador(true));
    window.addEventListener("scroll", () => {
        if (timerScroll) {
            clearTimeout(timerScroll);
        }
        timerScroll = setTimeout(guardarEstadoActual, 120);
    }, { passive: true });
    window.addEventListener("pagehide", guardarEstadoActual);

    if (await exigirSesion()) {
        await cargarPedidos(estadoGuardado.scrollY);
    }
});
