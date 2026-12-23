using Datos;
using DTOs;
using Entidades;
using Npgsql;

namespace Negocio;

public class NegocioPedidos
{
    private readonly DaoPedidos daoPedidos;
    private readonly NegocioClientes negocioClientes;
    private readonly NegocioEstadoPedido negocioEstadoPedido;
    private readonly NegocioMail negocioMail;
    private readonly ILogger<NegocioPedidos> logger;

    public NegocioPedidos(DaoPedidos daoPedidos, NegocioClientes clientes, NegocioEstadoPedido estados, NegocioMail mail, ILogger<NegocioPedidos> logger)
    {
        this.daoPedidos = daoPedidos;
        negocioClientes = clientes;
        negocioEstadoPedido = estados;
        negocioMail = mail;
        this.logger = logger;
    }

    public async Task<(PedidoResponse? pedido, bool mailEnviado)?> cambiarEstado(Guid idPedido, string? codigoEstado, string? seguimiento)
    {
        var estado = await negocioEstadoPedido.obtenerPorCodigo(codigoEstado)
            ?? throw new ArgumentException("Elegí un estado válido.");

        var observacion = NegocioValidaciones.textoOpcional(seguimiento, "La observación", 300);

        var cambioEstado = await daoPedidos.actualizarEstado(idPedido, estado.IdEstadoPedido, observacion);
        if (cambioEstado is null)
        {
            return null;
        }

        try
        {
            var datos = await daoPedidos.obtenerPorId(idPedido);
            if (datos is null)
            {
                return (null, false);
            }

            var (cliente, pedido) = datos.Value;
            var mailEnviado = cambioEstado.Value && await enviarAviso(cliente, pedido, NegocioAvisoPedido.CambioEstado);
            return (pedido, mailEnviado);
        }
        catch (Exception e)
        {
            logger.LogWarning(e, "El pedido {IdPedido} se actualizó pero no se pudo leer o avisar al cliente.", idPedido);
            return (null, false);
        }
    }

    public async Task<List<PedidoListaResponse>> listar() => await daoPedidos.listar();

    public async Task<SeguimientoResponse?> buscarPorId(Guid idPedido) => await daoPedidos.buscarPorId(idPedido);

    public async Task<(string? correo, DateTimeOffset? ultimoMail, int segundos)?> reenviarMail(Guid idPedido)
    {
        var datos = await daoPedidos.obtenerPorId(idPedido);
        if (datos is null)
        {
            return null;
        }

        var (cliente, pedido) = datos.Value;
        if (string.IsNullOrWhiteSpace(cliente.Correo))
        {
            return (null, null, 0);
        }

        var reserva = await daoPedidos.reservarMail(idPedido);
        if (reserva is null)
        {
            return null;
        }

        var (reservado, anterior, ultimo, segundos) = reserva.Value;
        if (!reservado)
        {
            return (cliente.Correo, null, segundos);
        }

        var enviado = false;
        try
        {
            enviado = await negocioMail.enviarEstadoPedido(cliente, pedido, NegocioAvisoPedido.Reenvio);
            return (cliente.Correo, enviado ? ultimo : null, 0);
        }
        finally
        {
            if (!enviado)
            {
                try
                {
                    // La restauración conserva los registros de mail que llegaron después de la reserva.
                    await daoPedidos.restaurarMail(idPedido, ultimo, anterior);
                }
                catch (Exception e)
                {
                    logger.LogError(e, "No se pudo restaurar la fecha de mail del pedido {IdPedido}.", idPedido);
                }
            }
        }
    }

    public async Task<bool> enviarAviso(Clientes cliente, PedidoResponse pedido, NegocioAvisoPedido aviso)
    {
        if (!await negocioMail.enviarEstadoPedido(cliente, pedido, aviso))
        {
            return false;
        }

        try
        {
            var fecha = DateTimeOffset.UtcNow;
            await daoPedidos.registrarMail(pedido.idpedido, fecha);
            pedido.ultimomail = fecha;
        }
        catch (Exception e)
        {
            logger.LogWarning(e, "Se envió el mail del pedido {IdPedido} pero no se pudo registrar la fecha.", pedido.idpedido);
        }

        return true;
    }

    public async Task<SeguimientoResponse?> buscarPorTelefono(string? telefono)
    {
        var cliente = await negocioClientes.buscarPorTelefono(telefono);
        if (cliente is null)
        {
            return null;
        }

        return new SeguimientoResponse
        {
            cliente = cliente,
            pedidos = await daoPedidos.listarPorTelefono(cliente.Telefono)
        };
    }

    public async Task<(Clientes cliente, PedidoResponse pedido)?> obtenerPorId(Guid idPedido)
    {
        return await daoPedidos.obtenerPorId(idPedido);
    }

    public async Task<(Guid idPedido, int numero, string? correo, bool mailEnviado)?> obtenerPorIntento(Guid clave) =>
        await daoPedidos.obtenerPorIntento(clave);

    public async Task<SeguimientoPublicoResponse?> obtenerPublico(Guid idPedido)
    {
        var datos = await daoPedidos.obtenerPorId(idPedido);
        if (datos is null)
        {
            return null;
        }

        var (cliente, pedido) = datos.Value;
        pedido.ultimomail = null;
        return new SeguimientoPublicoResponse
        {
            cliente = new ClientePublicoResponse
            {
                nombre = cliente.Nombre,
                apellido = cliente.Apellido,
                correo = enmascararCorreo(cliente.Correo),
                telefono = enmascararTelefono(cliente.Telefono),
                zona = cliente.Zona
            },
            pedido = pedido
        };
    }

    private static string enmascararTelefono(string telefono) =>
        telefono.Length <= 4 ? telefono : new string('*', telefono.Length - 4) + telefono[^4..];

    private static string? enmascararCorreo(string? correo)
    {
        var arroba = correo?.IndexOf('@') ?? -1;
        return arroba <= 0 ? null : $"{correo![0]}***{correo[arroba..]}";
    }

    public async Task<int> obtenerNumero(Guid idPedido, NpgsqlConnection conexion, NpgsqlTransaction transaccion)
    {
        return await daoPedidos.obtenerNumero(idPedido, conexion, transaccion);
    }

    public async Task<Guid> agregarPedido(Guid idCliente, int idEstadoPedido, string? nota, string? seguimiento, Guid? intento, NpgsqlConnection conexion, NpgsqlTransaction transaccion)
    {
        var pedido = new Pedidos
        {
            IdCliente = idCliente,
            IdEstadoPedido = idEstadoPedido,
            Nota = NegocioValidaciones.textoOpcional(nota, "La nota", 300)!,
            Seguimiento = NegocioValidaciones.textoOpcional(seguimiento, "El seguimiento", 300)!
        };

        var idPedido = await daoPedidos.agregarPedido(pedido, conexion, transaccion);
        if (intento is Guid clave)
        {
            await daoPedidos.marcarIntento(idPedido, clave, conexion, transaccion);
        }

        return idPedido;
    }
}
