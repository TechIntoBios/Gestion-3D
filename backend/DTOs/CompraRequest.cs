namespace DTOs; 

public class CompraRequest{
    public Guid? intento {get; set;}
    public ClientesRequest? cliente {get; set;}
    public PedidoRequest? pedido {get; set;}
    public List<DetalleRequest>? detalle {get; set;}
}
