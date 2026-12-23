using DTOs;
using Entidades;
using Npgsql;
using NpgsqlTypes;

namespace Datos;

public class DaoPedidos
{
    private readonly AccesoDatos accesoDatos;
    private const string function_pedido = "SELECT fn_AgregarPedido(@ID_CLIENTE, @ID_ESTADO, @NOTA, @SEGUIMIENTO)";
    private const string numero_pedido = "SELECT NumeroPedido_Ped FROM Pedidos WHERE Id_Pedido_Ped = @ID_PEDIDO";
    private const string function_estado = "SELECT CAMBIO_ESTADO FROM fn_ActualizarEstadoPedido(@ID_PEDIDO, @ID_ESTADO, @SEGUIMIENTO)";

    private const string call_intento = "CALL sp_MarcarIntentoPedido(@ID_PEDIDO, @CLAVE)";
    private const string call_registrar_mail = "CALL sp_RegistrarMailPedido(@ID_PEDIDO, @FECHA)";
    private const string call_restaurar_mail = "CALL sp_RestaurarMailPedido(@ID_PEDIDO, @RESERVA, @ANTERIOR)";
    private const string function_reservar_mail = "SELECT RESERVADO, ANTERIOR, ULTIMO, SEGUNDOS FROM fn_ReservarMailPedido(@ID_PEDIDO)";

    // Columnas 0 a 10: pedido y detalle. Columnas 11 a 17: el cliente dueño del pedido. Columna 18: último mail.
    private const string select_pedidos = @"
        SELECT p.Id_Pedido_Ped, p.NumeroPedido_Ped, p.FechaPedido_Ped, e.Codigo_EST, e.Estado_EST,
               p.NotaPedido_Ped, p.Seguimiento_Ped, d.Nombre_Dped, d.Cantidad_Dped, d.Precio_Dped, d.Importe_Dped,
               " + DaoClientes.columnas_cliente + @", p.UltimoMail_Ped
        FROM Pedidos p
        JOIN Clientes c ON c.Id_cliente_Cli = p.Id_cliente_Ped
        JOIN EstadoPedido e ON e.Id_EstadoPedido_EST = p.Id_EstadoPedido_Ped
        LEFT JOIN DetallePedido d ON d.Id_Pedido_Dped = p.Id_Pedido_Ped";

    private const string pedidos_por_telefono = select_pedidos + @"
        WHERE c.Telefono_Cli = @TELEFONO
        ORDER BY p.NumeroPedido_Ped DESC, d.Id_DetallePedido_Dped";

    private const string pedido_por_id = select_pedidos + @"
        WHERE p.Id_Pedido_Ped = @ID_PEDIDO
        ORDER BY d.Id_DetallePedido_Dped";

    // Todos los pedidos del cliente al que pertenece ese pedido.
    private const string pedidos_del_mismo_cliente = select_pedidos + @"
        WHERE p.Id_cliente_Ped = (SELECT Id_cliente_Ped FROM Pedidos WHERE Id_Pedido_Ped = @ID_PEDIDO)
        ORDER BY p.NumeroPedido_Ped DESC, d.Id_DetallePedido_Dped";

    private const string pedido_por_intento = @"
        SELECT p.Id_Pedido_Ped, p.NumeroPedido_Ped, c.CorreoElectronico_Cli, p.UltimoMail_Ped
        FROM Pedidos p
        JOIN Clientes c ON c.Id_cliente_Cli = p.Id_cliente_Ped
        WHERE p.ClaveIntento_Ped = @CLAVE";

    // shortcut: trae todos los pedidos; paginar cuando pasen de unos 1000.
    private const string lista_pedidos = @"
        SELECT p.Id_Pedido_Ped, p.NumeroPedido_Ped, p.FechaPedido_Ped, e.Codigo_EST, e.Estado_EST,
               p.Seguimiento_Ped, COALESCE(d.Total, 0), c.Nombre_Cli, c.Apellido_Cli, c.Telefono_Cli
        FROM Pedidos p
        JOIN Clientes c ON c.Id_cliente_Cli = p.Id_cliente_Ped
        JOIN EstadoPedido e ON e.Id_EstadoPedido_EST = p.Id_EstadoPedido_Ped
        LEFT JOIN (SELECT Id_Pedido_Dped, SUM(Importe_Dped) AS Total FROM DetallePedido GROUP BY Id_Pedido_Dped) d
               ON d.Id_Pedido_Dped = p.Id_Pedido_Ped
        ORDER BY p.NumeroPedido_Ped DESC";

    public DaoPedidos(AccesoDatos datos) => accesoDatos = datos;

    public async Task<List<PedidoListaResponse>> listar()
    {
        return await accesoDatos.consultar(
            lista_pedidos,
            reader => new PedidoListaResponse
            {
                idpedido = reader.GetGuid(0),
                numero = reader.GetInt32(1),
                fecha = reader.GetFieldValue<DateTimeOffset>(2),
                codigoestado = reader.GetString(3),
                estado = reader.GetString(4),
                seguimiento = reader.IsDBNull(5) ? null : reader.GetString(5),
                total = reader.GetDecimal(6),
                cliente = new ClienteListaPedidoResponse
                {
                    nombre = reader.GetString(7),
                    apellido = reader.GetString(8),
                    telefono = reader.GetString(9)
                }
            });
    }

    public async Task<SeguimientoResponse?> buscarPorId(Guid idPedido)
    {
        var (pedidos, cliente) = await leerPedidos(pedidos_del_mismo_cliente, parametros =>
            parametros.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido);

        return cliente is null ? null : new SeguimientoResponse { cliente = cliente, pedidos = pedidos };
    }

    public async Task marcarIntento(Guid idPedido, Guid clave, NpgsqlConnection conexion, NpgsqlTransaction transaccion)
    {
        await using var command = new NpgsqlCommand(call_intento, conexion, transaccion);
        command.Parameters.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido;
        command.Parameters.Add("@CLAVE", NpgsqlDbType.Uuid).Value = clave;
        await command.ExecuteNonQueryAsync();
    }

    public async Task<(Guid idPedido, int numero, string? correo, bool mailEnviado)?> obtenerPorIntento(Guid clave)
    {
        var filas = await accesoDatos.consultar(
            pedido_por_intento,
            reader => (reader.GetGuid(0), reader.GetInt32(1), reader.IsDBNull(2) ? null : reader.GetString(2), !reader.IsDBNull(3)),
            parametros => parametros.Add("@CLAVE", NpgsqlDbType.Uuid).Value = clave);

        return filas.Count == 0 ? null : filas[0];
    }

    public async Task<(bool reservado, DateTimeOffset? anterior, DateTimeOffset ultimo, int segundos)?> reservarMail(Guid idPedido)
    {
        var filas = await accesoDatos.consultar(
            function_reservar_mail,
            reader => (
                reader.GetBoolean(0),
                reader.IsDBNull(1) ? (DateTimeOffset?)null : reader.GetFieldValue<DateTimeOffset>(1),
                reader.GetFieldValue<DateTimeOffset>(2),
                reader.GetInt32(3)),
            parametros => parametros.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido);

        return filas.Count == 0 ? null : filas[0];
    }

    public async Task registrarMail(Guid idPedido, DateTimeOffset fecha)
    {
        await using var conexion = await accesoDatos.obtenerConexion();
        await using var command = new NpgsqlCommand(call_registrar_mail, conexion);
        command.Parameters.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido;
        command.Parameters.Add("@FECHA", NpgsqlDbType.TimestampTz).Value = fecha;
        await command.ExecuteNonQueryAsync();
    }

    public async Task restaurarMail(Guid idPedido, DateTimeOffset reserva, DateTimeOffset? anterior)
    {
        await using var conexion = await accesoDatos.obtenerConexion();
        await using var command = new NpgsqlCommand(call_restaurar_mail, conexion);
        command.Parameters.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido;
        command.Parameters.Add("@RESERVA", NpgsqlDbType.TimestampTz).Value = reserva;
        command.Parameters.Add("@ANTERIOR", NpgsqlDbType.TimestampTz).Value = (object?)anterior ?? DBNull.Value;
        await command.ExecuteNonQueryAsync();
    }

    public async Task<Guid> agregarPedido(Pedidos pedidos, NpgsqlConnection conexion, NpgsqlTransaction transaccion)
    {
        await using var command = new NpgsqlCommand(function_pedido, conexion, transaccion);
        armarParametrosAgregarPedido(command, pedidos);

        var result = await command.ExecuteScalarAsync();
        if (result is not Guid idPedido)
        {
            throw new InvalidOperationException("La función no devolvió el UUID del pedido.");
        }

        return idPedido;
    }

    public async Task<int> obtenerNumero(Guid idPedido, NpgsqlConnection conexion, NpgsqlTransaction transaccion)
    {
        await using var command = new NpgsqlCommand(numero_pedido, conexion, transaccion);
        command.Parameters.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido;
        return (int)(await command.ExecuteScalarAsync())!;
    }

    // null si el pedido no existe; si existe, devuelve true cuando cambió el estado (no solo la observación).
    public async Task<bool?> actualizarEstado(Guid idPedido, int idEstado, string? seguimiento)
    {
        await using var connection = await accesoDatos.obtenerConexion();
        await using var command = new NpgsqlCommand(function_estado, connection);
        command.Parameters.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido;
        command.Parameters.Add("@ID_ESTADO", NpgsqlDbType.Integer).Value = idEstado;
        command.Parameters.Add("@SEGUIMIENTO", NpgsqlDbType.Varchar, 300).Value = (object?)seguimiento ?? DBNull.Value;

        return await command.ExecuteScalarAsync() as bool?;
    }

    public async Task<List<PedidoResponse>> listarPorTelefono(string telefono)
    {
        var (pedidos, _) = await leerPedidos(pedidos_por_telefono, parametros =>
            parametros.Add("@TELEFONO", NpgsqlDbType.Varchar, 20).Value = telefono);

        return pedidos;
    }

    // Un pedido con su cliente en una sola consulta.
    public async Task<(Clientes cliente, PedidoResponse pedido)?> obtenerPorId(Guid idPedido)
    {
        var (pedidos, cliente) = await leerPedidos(pedido_por_id, parametros =>
            parametros.Add("@ID_PEDIDO", NpgsqlDbType.Uuid).Value = idPedido);

        return cliente is null || pedidos.Count == 0 ? null : (cliente, pedidos[0]);
    }

    // Cada fila trae un renglón del detalle, así que se agrupan por pedido.
    private async Task<(List<PedidoResponse> pedidos, Clientes? cliente)> leerPedidos(string consulta, Action<NpgsqlParameterCollection> parametros)
    {
        var pedidos = new List<PedidoResponse>();
        Clientes? cliente = null;

        await accesoDatos.consultar(consulta, reader =>
        {
            cliente ??= DaoClientes.leerCliente(reader, 11);

            var idPedido = reader.GetGuid(0);
            var pedido = pedidos.LastOrDefault();

            if (pedido is null || pedido.idpedido != idPedido)
            {
                pedido = new PedidoResponse
                {
                    idpedido = idPedido,
                    numero = reader.GetInt32(1),
                    fecha = reader.GetFieldValue<DateTimeOffset>(2),
                    codigoestado = reader.GetString(3),
                    estado = reader.GetString(4),
                    nota = reader.IsDBNull(5) ? null : reader.GetString(5),
                    seguimiento = reader.IsDBNull(6) ? null : reader.GetString(6),
                    ultimomail = reader.IsDBNull(18) ? null : reader.GetFieldValue<DateTimeOffset>(18)
                };
                pedidos.Add(pedido);
            }

            if (!reader.IsDBNull(7))
            {
                var detalle = new DetalleResponse
                {
                    nombre = reader.GetString(7),
                    cantidad = reader.GetInt32(8),
                    precio = reader.GetDecimal(9),
                    importe = reader.GetDecimal(10)
                };
                pedido.detalle.Add(detalle);
                pedido.total += detalle.importe;
            }

            return 0;
        }, parametros);

        return (pedidos, cliente);
    }

    public void armarParametrosAgregarPedido(NpgsqlCommand command, Pedidos pedidos)
    {
        command.Parameters.Add("@ID_CLIENTE", NpgsqlDbType.Uuid).Value = pedidos.IdCliente;
        command.Parameters.Add("@ID_ESTADO", NpgsqlDbType.Integer).Value = pedidos.IdEstadoPedido;
        command.Parameters.Add("@NOTA", NpgsqlDbType.Varchar, 300).Value = (object?)pedidos.Nota ?? DBNull.Value;
        command.Parameters.Add("@SEGUIMIENTO", NpgsqlDbType.Varchar, 300).Value = (object?)pedidos.Seguimiento ?? DBNull.Value;
    }
}
