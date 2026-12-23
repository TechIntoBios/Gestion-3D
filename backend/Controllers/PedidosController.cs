using DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Negocio;

namespace Controllers;

[ApiController]
[Route("api/[controller]")]
public class PedidosController : ControllerBase
{
    private readonly NegocioPedidos negocioPedidos;

    public PedidosController(NegocioPedidos pedidos) => negocioPedidos = pedidos;

    [HttpGet("listar")]
    public async Task<IActionResult> listar() => Ok(await negocioPedidos.listar());

    [HttpGet("por_id/{idPedido:guid}")]
    public async Task<IActionResult> buscarPorId(Guid idPedido)
    {
        var seguimiento = await negocioPedidos.buscarPorId(idPedido);
        return seguimiento is null ? NotFound(new { mensaje = "El pedido no existe." }) : Ok(seguimiento);
    }

    [HttpPost("{idPedido:guid}/reenviar_mail")]
    public async Task<IActionResult> reenviarMail(Guid idPedido)
    {
        var resultado = await negocioPedidos.reenviarMail(idPedido);
        if (resultado is null)
        {
            return NotFound(new { mensaje = "El pedido no existe." });
        }

        var (correo, ultimoMail, segundos) = resultado.Value;
        if (correo is null)
        {
            return BadRequest(new { mensaje = "El cliente no tiene correo." });
        }

        if (segundos > 0)
        {
            return StatusCode(StatusCodes.Status429TooManyRequests, new { mensaje = $"Ya salió un mail hace un momento. Probá de nuevo en {segundos} segundos.", segundos });
        }

        if (ultimoMail is null)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new { mensaje = "No se pudo reenviar el mail." });
        }

        return Ok(new { ultimoMail, mensaje = $"Mail reenviado a {correo}." });
    }

    [HttpGet("por_telefono/{telefono}")]
    public async Task<IActionResult> buscarPorTelefono(string telefono)
    {
        var seguimiento = await negocioPedidos.buscarPorTelefono(telefono);
        if (seguimiento is null)
        {
            return NotFound(new { mensaje = "No hay ningún cliente con ese teléfono." });
        }

        return Ok(seguimiento);
    }

    [AllowAnonymous]
    [EnableRateLimiting(NegocioLimitesApi.Publico)]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    [HttpGet("publico/{idPedido:guid}")]
    public async Task<IActionResult> obtenerPublico(Guid idPedido)
    {
        var seguimiento = await negocioPedidos.obtenerPublico(idPedido);
        if (seguimiento is null)
        {
            return NotFound(new { mensaje = "No encontramos ese pedido. Revisá que el link esté completo." });
        }

        return Ok(seguimiento);
    }

    [HttpPut("{idPedido:guid}/estado")]
    public async Task<IActionResult> cambiarEstado(Guid idPedido, [FromBody] CambioEstadoRequest request)
    {
        var resultado = await negocioPedidos.cambiarEstado(idPedido, request.codigoestado, request.seguimiento);
        if (resultado is null)
        {
            return NotFound(new { mensaje = "El pedido no existe." });
        }

        var (pedido, mailEnviado) = resultado.Value;
        var mensaje = mailEnviado ? "Cambios guardados. Le avisamos al cliente por mail." : "Cambios guardados.";
        return Ok(new { pedido, mailEnviado, mensaje });
    }
}
