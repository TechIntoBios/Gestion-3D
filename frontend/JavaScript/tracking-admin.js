import { mensajeError, pedirApi } from "./api.js";
import { crearOption, formatoFecha, mostrarMensaje, nombreCompleto } from "./funciones.js";
import { exigirSesion } from "./sesion.js";
import { mostrarCliente as mostrarDatosCliente, mostrarPedido as mostrarDatosPedido } from "./vista-pedido.js";

const contenido = document.querySelector("main");
const formBuscar = document.getElementById("form-buscar");
const txtBuscarTelefono = document.getElementById("txt-buscar-telefono");
const btnBuscar = document.getElementById("btn-buscar");
const lblBusqueda = document.getElementById("lbl-busqueda");
const lnkVolverPedidos = document.getElementById("lnk-volver-pedidos");
const contenedorPedidos = document.getElementById("contenedor-pedidos");
const ddlPedidos = document.getElementById("ddl-pedidos");

const formContacto = document.getElementById("form-contacto");
const btnEditarContacto = document.getElementById("btn-editar-contacto");
const btnCancelarContacto = document.getElementById("btn-cancelar-contacto");
const accionesEdicion = formContacto.querySelector(".acciones-edicion");
const lblContactoGuardado = document.getElementById("lbl-contacto-guardado");

const btnGuardarEstado = document.getElementById("btn-guardar-estado");
const txtObservacion = document.getElementById("txt-observacion");
const lblEstadoGuardado = document.getElementById("lbl-estado-guardado");
const btnReenviarMail = document.getElementById("btn-reenviar-mail");
const txtReenviarMail = btnReenviarMail.querySelector("span");
const lblMail = document.getElementById("lbl-mail");

const formatoFechaHora = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const ERROR_ABRIR_PEDIDO = "No pudimos abrir ese pedido. Buscalo por teléfono.";

let pedidos = [];
let pedidoActual = null;
let clienteActual = null;
const pedidosEnviando = new Set();
const esperasMail = new Map();

function tieneCorreo() {
    return Boolean(clienteActual?.correo?.trim());
}

function textoUltimoMail(valor) {
    if (!valor) {
        return "";
    }

    const fecha = new Date(valor);
    return Number.isNaN(fecha.getTime()) ? "" : `Último mail: ${formatoFechaHora.format(fecha)}`;
}

function actualizarBotonMail() {
    const id = pedidoActual?.idpedido;
    const enviando = Boolean(id && pedidosEnviando.has(id));
    const esperando = Boolean(id && esperasMail.has(id));

    txtReenviarMail.textContent = enviando ? "Enviando..." : "Reenviar mail";
    btnReenviarMail.disabled = !pedidoActual || !tieneCorreo() || enviando || esperando;
}

function actualizarEstadoMail() {
    actualizarBotonMail();

    if (!pedidoActual) {
        mostrarMensaje(lblMail, "");
        return;
    }

    if (!tieneCorreo()) {
        mostrarMensaje(lblMail, "El cliente no tiene mail cargado.");
        return;
    }

    mostrarMensaje(lblMail, textoUltimoMail(pedidoActual.ultimomail));
}

function mostrarCliente(cliente) {
    clienteActual = cliente ?? null;
    contenido.toggleAttribute("data-cliente-cargado", Boolean(clienteActual));
    mostrarDatosCliente(formContacto, cliente);
    modoEdicionContacto(false);
    btnEditarContacto.disabled = !cliente;
    mostrarMensaje(lblContactoGuardado, "");
    actualizarEstadoMail();
}

function mostrarPedido(pedido) {
    pedidoActual = pedido ?? null;
    contenido.toggleAttribute("data-pedido-cargado", Boolean(pedidoActual));
    btnGuardarEstado.disabled = !pedido;
    mostrarMensaje(lblEstadoGuardado, "");
    actualizarEstadoMail();
    txtObservacion.value = pedido?.seguimiento ?? "";

    document.querySelectorAll('input[name="estado"]').forEach((radio) => {
        radio.checked = radio.value === pedido?.codigoestado?.toLowerCase();
    });

    mostrarDatosPedido(pedido, {
        sinPedido: "Buscá un pedido para ver su estado.",
        sinProductos: "Todavía no hay un pedido cargado."
    });
}

function limpiarPantalla() {
    pedidos = [];
    contenedorPedidos.hidden = true;
    mostrarCliente(null);
    mostrarPedido(null);
}

function textoOpcion(pedido) {
    return `#${pedido.numero} · ${formatoFecha.format(new Date(pedido.fecha))} · ${pedido.estado}`;
}

function mostrarResultados({ cliente, pedidos: pedidosEncontrados }, idPedido = null) {
    const pedidoElegido = idPedido
        ? pedidosEncontrados.find((pedido) => pedido.idpedido.toLowerCase() === idPedido)
        : pedidosEncontrados[0];

    if (idPedido && !pedidoElegido) {
        limpiarPantalla();
        mostrarMensaje(lblBusqueda, ERROR_ABRIR_PEDIDO, false);
        return;
    }

    pedidos = pedidosEncontrados;
    mostrarCliente(cliente);

    if (!pedidoElegido) {
        contenedorPedidos.hidden = true;
        mostrarPedido(null);
        mostrarMensaje(lblBusqueda, `${nombreCompleto(cliente)} todavía no tiene pedidos.`, false);
        return;
    }

    ddlPedidos.replaceChildren(...pedidos.map((pedido) => crearOption(textoOpcion(pedido), pedido.idpedido)));
    contenedorPedidos.hidden = pedidos.length < 2;
    ddlPedidos.value = pedidoElegido.idpedido;
    mostrarPedido(pedidoElegido);

    const cantidad = pedidos.length === 1 ? "1 pedido" : `${pedidos.length} pedidos`;
    mostrarMensaje(lblBusqueda, `${nombreCompleto(cliente)}: ${cantidad}.`, true);
}

formBuscar.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (btnBuscar.disabled) {
        return;
    }

    const telefono = txtBuscarTelefono.value.trim();
    btnBuscar.disabled = true;

    const resultado = await pedirApi(`/Pedidos/por_telefono/${encodeURIComponent(telefono)}`);
    btnBuscar.disabled = false;

    if (!resultado.ok) {
        limpiarPantalla();
        mostrarMensaje(lblBusqueda, mensajeError(resultado, "No se pudo buscar el pedido."), false);
        return;
    }

    mostrarResultados(resultado.datos);
});

ddlPedidos.addEventListener("change", () => {
    mostrarPedido(pedidos.find((pedido) => pedido.idpedido === ddlPedidos.value));
});

btnGuardarEstado.addEventListener("click", async () => {
    const estadoElegido = document.querySelector('input[name="estado"]:checked');

    if (!pedidoActual || !estadoElegido) {
        mostrarMensaje(lblEstadoGuardado, "Elegí un estado.", false);
        return;
    }

    btnGuardarEstado.disabled = true;

    const resultado = await pedirApi(`/Pedidos/${pedidoActual.idpedido}/estado`, {
        metodo: "PUT",
        cuerpo: { codigoestado: estadoElegido.value, seguimiento: txtObservacion.value }
    });

    if (!resultado.ok) {
        mostrarMensaje(lblEstadoGuardado, mensajeError(resultado, "No se pudieron guardar los cambios."), false);
        btnGuardarEstado.disabled = !pedidoActual;
        return;
    }

    const { pedido, mensaje } = resultado.datos;

    if (pedido) {
        pedidos[pedidos.findIndex((actual) => actual.idpedido === pedido.idpedido)] = pedido;
        const opcion = [...ddlPedidos.options].find((actual) => actual.value === pedido.idpedido);
        if (opcion) {
            opcion.textContent = textoOpcion(pedido);
        }
        mostrarPedido(pedido);
    }

    mostrarMensaje(lblEstadoGuardado, mensaje, true);
    btnGuardarEstado.disabled = !pedidoActual;
});

btnReenviarMail.addEventListener("click", async () => {
    if (!pedidoActual || !tieneCorreo()) {
        return;
    }

    const pedidoEnviado = pedidoActual;
    const id = pedidoEnviado.idpedido;

    if (pedidosEnviando.has(id) || esperasMail.has(id)) {
        return;
    }

    pedidosEnviando.add(id);
    actualizarBotonMail();

    const resultado = await pedirApi(`/Pedidos/${id}/reenviar_mail`, { metodo: "POST" });
    pedidosEnviando.delete(id);

    if (!resultado.ok) {
        if (resultado.status === 429) {
            const segundos = Number(resultado.datos?.segundos);
            if (segundos > 0) {
                clearTimeout(esperasMail.get(id));
                const temporizador = setTimeout(() => {
                    esperasMail.delete(id);
                    if (pedidoActual?.idpedido === id) {
                        actualizarBotonMail();
                    }
                }, segundos * 1000);
                esperasMail.set(id, temporizador);
            }
        }

        if (pedidoActual?.idpedido === id) {
            mostrarMensaje(lblMail, mensajeError(resultado, "No se pudo reenviar el mail."), false);
            actualizarBotonMail();
        }
        return;
    }

    const { ultimoMail, mensaje } = resultado.datos;

    if (ultimoMail) {
        pedidoEnviado.ultimomail = ultimoMail;
        const enLista = pedidos.find((actual) => actual.idpedido === id);
        if (enLista) {
            enLista.ultimomail = ultimoMail;
        }
    }

    if (pedidoActual?.idpedido === id) {
        mostrarMensaje(lblMail, mensaje, true);
        actualizarBotonMail();
    }
});

function modoEdicionContacto(editar) {
    formContacto.querySelectorAll(".dato-item").forEach((item) => {
        const valor = item.querySelector(".dato-valor");
        const input = item.querySelector(".dato-input");

        if (editar) {
            input.value = valor.textContent === "—" ? "" : valor.textContent;
        }

        valor.hidden = editar;
        input.hidden = !editar;
    });

    accionesEdicion.hidden = !editar;
    btnEditarContacto.hidden = editar;
    btnEditarContacto.setAttribute("aria-pressed", String(editar));

    if (editar) {
        formContacto.querySelector(".dato-input").focus();
    }
}

btnEditarContacto.addEventListener("click", () => modoEdicionContacto(true));
btnCancelarContacto.addEventListener("click", () => modoEdicionContacto(false));

formContacto.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    if (!clienteActual) {
        return;
    }

    const datos = new FormData(formContacto);
    const botonGuardar = formContacto.querySelector('button[type="submit"]');
    botonGuardar.disabled = true;

    const resultado = await pedirApi(`/Clientes/${clienteActual.idcliente}`, {
        metodo: "PUT",
        cuerpo: Object.fromEntries(datos)
    });
    botonGuardar.disabled = false;

    if (!resultado.ok) {
        mostrarMensaje(lblContactoGuardado, mensajeError(resultado, "No se pudieron guardar los datos de contacto."), false);
        return;
    }

    const { cliente, mensaje } = resultado.datos;
    mostrarCliente(cliente);
    txtBuscarTelefono.value = cliente.telefono;
    mostrarMensaje(lblContactoGuardado, mensaje, true);
});

document.addEventListener("DOMContentLoaded", async () => {
    const parametroPedido = new URLSearchParams(window.location.search).get("pedido");
    lnkVolverPedidos.hidden = parametroPedido === null;

    const idPedido = UUID.test(parametroPedido ?? "") ? parametroPedido.toLowerCase() : null;
    if (idPedido) {
        btnBuscar.disabled = true;
        mostrarMensaje(lblBusqueda, "Cargando pedido...");
    }

    if (!(await exigirSesion()) || !idPedido) {
        return;
    }

    const resultado = await pedirApi(`/Pedidos/por_id/${idPedido}`);
    btnBuscar.disabled = false;

    if (!resultado.ok) {
        const mensaje = mensajeError(resultado, ERROR_ABRIR_PEDIDO) || ERROR_ABRIR_PEDIDO;
        mostrarMensaje(lblBusqueda, mensaje, false);
        return;
    }

    txtBuscarTelefono.value = resultado.datos.cliente.telefono;
    mostrarResultados(resultado.datos, idPedido);
});
