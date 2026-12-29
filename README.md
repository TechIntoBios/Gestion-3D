<div align="center">

<img src="frontend/Iconos/logo.svg" alt="Logo de ZUNOX 3D" width="72">

# ZUNOX 3D

**Sistema de gestión de pedidos para un emprendimiento de impresión 3D**
Catálogo público, panel de administración, seguimiento para el cliente y avisos por mail.

![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Render-2496ED?logo=docker&logoColor=white)
![Frontend](https://img.shields.io/badge/Frontend-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-F7DF1E?logo=javascript&logoColor=black)

[**Ver el sitio en producción → zunox3d.com.ar**](https://zunox3d.com.ar)

</div>

<p align="center">
  <img src="docs/imagenes/01-inicio-impresora.png" alt="Página de inicio de ZUNOX 3D con la impresora 3D animada" width="720">
</p>

---

## Índice

1. [¿Qué es ZUNOX 3D?](#qué-es-zunox-3d)
2. [El equipo](#el-equipo)
3. [Qué puede hacer el sistema](#qué-puede-hacer-el-sistema)
4. [Novedades de la última versión](#novedades-de-la-última-versión)
5. [Capturas](#capturas)
6. [Arquitectura](#arquitectura)
7. [Estructura del repositorio](#estructura-del-repositorio)
8. [Base de datos](#base-de-datos)
9. [API](#api)
10. [Seguridad](#seguridad)
11. [Tecnologías](#tecnologías)
12. [Infraestructura](#infraestructura)
13. [Adaptable a otros negocios](#adaptable-a-otros-negocios)
14. [Próximos pasos](#próximos-pasos)
15. [Derechos de uso](#derechos-de-uso)

---

## ¿Qué es ZUNOX 3D?

ZUNOX 3D es el sitio y el sistema interno de un emprendimiento de **impresión 3D a medida**: máscaras, vasos, figuras, piezas funcionales, accesorios, pochocleras, esculturas, llaveros y decoración navideña.

Resuelve dos necesidades a la vez:

- **Para el cliente:** una página pública con el catálogo, un formulario de consulta que arma el mensaje de WhatsApp y un link personal para **seguir el estado de su pedido** sin tener que preguntar.
- **Para el negocio:** un panel privado para ver todos los pedidos en una lista, cargar clientes y pedidos nuevos, administrar el catálogo (productos y categorías), cambiar el estado de cada pedido y **avisar al cliente por mail** automáticamente.

Todo corre en un único servicio: la API en .NET sirve también las páginas, así que el sitio completo vive bajo un solo dominio.

## El equipo

Este proyecto lo desarrollamos **entre tres personas**, dentro de la cuenta de GitHub **TechIntoBios**. No es un trabajo individual: nos repartimos el trabajo, nos ayudamos cuando algo no salía y fuimos resolviendo problemas que no habíamos visto en clase.

Mucho de lo que usamos lo **aprendimos por nuestra cuenta**: seguridad de sesiones, despliegue con contenedores, envío de mails transaccionales, configuración de dominio y DNS, y organización del código. El resultado salió de combinar **lógica, criterio propio y herramientas de inteligencia artificial como apoyo**, revisando y entendiendo cada decisión en lugar de copiarla sin más.


## Qué puede hacer el sistema

### Sitio público

- Página de inicio con una **impresora 3D interactiva** (Three.js) que imprime el nombre y el logo capa por capa, se puede girar y cambia de color de filamento.
- Sección **«De tu idea a la pieza»**, que muestra el recorrido de un trabajo en tres pasos: boceto, modelo 3D y pieza terminada.
- **Catálogo por categorías** con fotos que se deslizan solas; cada categoría abre un detalle con botón directo a WhatsApp.
- **Formulario de consulta** corto, que arma el mensaje y abre WhatsApp (no guarda datos).
- Diseño **adaptable a celular, tableta y escritorio**, con una barra de navegación inferior en pantallas chicas.
- **Alternativa liviana:** si el equipo es limitado o la persona prefiere menos movimiento, se muestra una imagen fija en lugar de la escena 3D.
- **Política de privacidad** alineada con la Ley 25.326 de protección de datos personales.

### Seguimiento para el cliente

- Cada pedido tiene un **link único** (con un identificador imposible de adivinar).
- Muestra el estado, el detalle, el total y las observaciones del negocio.
- Los datos personales se muestran **parcialmente ocultos** (por ejemplo, teléfono `******8888`).

### Panel de administración (requiere iniciar sesión)

- **Pedidos:** todos los pedidos en una lista, con filtro por estado (pendiente, realizado, cancelado) y buscador por nombre, teléfono o número; cada uno abre su seguimiento.
- **Nuevo pedido:** busca al cliente por teléfono (o lo crea), elige productos y cantidades, y guarda todo junto.
- **Catálogo:** productos y categorías, con alta, edición, activar y desactivar.
- **Seguimiento:** busca los pedidos de un cliente, cambia el estado (pendiente, realizado, cancelado), escribe una observación, edita los datos de contacto y **reenvía el mail** al cliente.
- **Aviso por mail** al cliente cuando se registra su pedido y cuando cambia de estado.

## Novedades de la última versión

**Se agregó**

- **Lista de pedidos:** antes había que buscar a cada cliente por teléfono; ahora se ven todos los pedidos juntos, con filtros y buscador.
- **Reenvío del mail** desde el seguimiento, con la fecha del último envío a la vista.
- **«De tu idea a la pieza»** en la página de inicio.
- **Entrada animada del logo**, que aparece una sola vez por visita y se puede saltear.
- Categorías **Figuras** y **Navidad** en el catálogo.
- Página **404** propia, `sitemap.xml`, `robots.txt`, íconos y **vista previa** al compartir el link.

**Se mejoró**

- **Impresora 3D:** se rehizo con Three.js, con luces, sombras y contador de capas.
- **Panel:** diseño nuevo, con menú lateral en computadora y barra inferior en celular.
- **Carga de pedidos:** el apellido pasó a ser opcional y se puede dejar una observación para el cliente desde el primer momento.
- **Formulario de consulta:** menos campos obligatorios.
- **Guardado sin duplicados:** si se corta la conexión y se reintenta, el pedido no se carga dos veces.
- **Sesiones:** cambiar la contraseña o desactivar un usuario cierra las que estaban abiertas.

## Capturas

| Inicio | Catálogo |
|:---:|:---:|
| <img src="docs/imagenes/01-inicio-impresora.png" alt="Inicio" width="380"> | <img src="docs/imagenes/02-inicio-catalogo.png" alt="Catálogo por categorías" width="380"> |

| Ingreso al panel | Lista de pedidos |
|:---:|:---:|
| <img src="docs/imagenes/03-login.png" alt="Pantalla de ingreso" width="380"> | <img src="docs/imagenes/10-lista-pedidos.png" alt="Lista de pedidos con filtros por estado y buscador" width="380"> |

| Nuevo pedido | Catálogo (productos y categorías) |
|:---:|:---:|
| <img src="docs/imagenes/04-panel-nuevo-pedido.png" alt="Panel para cargar un pedido" width="380"> | <img src="docs/imagenes/05-panel-productos.png" alt="Administración de productos y categorías" width="380"> |

| Seguimiento (administración) | Seguimiento (vista del cliente) |
|:---:|:---:|
| <img src="docs/imagenes/06-seguimiento-admin.png" alt="Seguimiento de pedidos para el negocio" width="380"> | <img src="docs/imagenes/07-seguimiento-cliente.png" alt="Seguimiento público del pedido" width="380"> |

| Mail de aviso | En el celular |
|:---:|:---:|
| <img src="docs/imagenes/08-mail-aviso.png" alt="Mail que recibe el cliente" width="380"> | <img src="docs/imagenes/09-vista-celular.png" alt="El sitio en un celular, con la barra de navegación inferior" width="220"> |

## Arquitectura

### Recorrido de un pedido

<p align="center">
  <img src="docs/diagramas/recorrido-pedido.svg" alt="Diagrama animado: del primer contacto del cliente hasta el aviso por mail y el seguimiento del pedido" width="100%">
</p>

### Cómo se conectan los servicios

Un solo servicio en Render sirve las páginas y la API. La base de datos está en Supabase y los mails salen por Resend.

```mermaid
flowchart LR
    U["Cliente / Administrador<br/>(navegador)"] -->|HTTPS| CF["Cloudflare<br/>DNS · zunox3d.com.ar"]
    CF --> R

    subgraph R["Render · contenedor Docker"]
        direction TB
        F["Páginas estáticas<br/>HTML · CSS · JS"]
        A["API ASP.NET Core<br/>.NET 10"]
    end

    A -->|"Npgsql · funciones SQL"| S[("Supabase<br/>PostgreSQL")]
    A -->|"API HTTPS"| M["Resend<br/>mails de aviso"]
    M -.->|"mail"| C["Cliente"]
    UP["UptimeRobot<br/>/healthz/db cada 5 min"] -.-> R
```

### Capas del backend

```mermaid
flowchart TB
    P["Controllers<br/>reciben la petición HTTP"] --> N["Negocio<br/>reglas, validaciones, mails, sesión"]
    N --> D["Datos (DAO)<br/>consultas y funciones SQL"]
    D --> DB[("PostgreSQL")]
    P -. usa .-> T["DTOs<br/>forma de lo que entra y sale"]
    N -. usa .-> E["Entidades<br/>modelos de la base"]
```

**Un pedido de punta a punta**

1. El administrador carga el pedido en `/nuevo-pedido`.
2. `ComprasController` lo recibe y `NegocioCompras` valida productos, cantidades y precios.
3. La base guarda cliente, pedido y detalle en una sola operación.
4. El cliente recibe su **link de seguimiento** y puede abrirlo en `/seguimiento`.
5. Cuando el administrador cambia el estado, `NegocioPedidos` lo guarda y `NegocioMail` envía el aviso por Resend.

## Estructura del repositorio

```text
Gestion-3D/
├── backend/                       API en ASP.NET Core (.NET 10)
│   ├── Program.cs                 Arranque: sesión, límites, cabeceras, archivos estáticos
│   ├── Dockerfile                 Imagen que usa Render (API + frontend)
│   ├── Controllers/               Puertas de entrada HTTP
│   │   ├── AuthController.cs          Login, logout y sesión
│   │   ├── ClientesController.cs      Buscar y editar clientes
│   │   ├── PedidosController.cs       Lista, seguimiento, vista pública, estado y reenvío de mail
│   │   ├── ComprasController.cs       Guardar un pedido completo
│   │   ├── ProductosController.cs     Catálogo de productos
│   │   ├── CategoriasController.cs    Categorías
│   │   ├── EstadoPedidoController.cs  Estados disponibles
│   │   └── FiltroErroresNegocio.cs    Convierte errores de negocio en 400/404/409
│   ├── Negocio/                   Reglas del sistema
│   │   ├── NegocioPedidos / NegocioCompras / NegocioClientes ...
│   │   ├── NegocioMail.cs             Mails de aviso (Resend)
│   │   ├── NegocioJwt.cs              Creación y validación de la sesión
│   │   ├── NegocioProteccionLogin.cs  Bloqueo por intentos fallidos
│   │   ├── NegocioCabecerasSeguridad.cs  CSP, HSTS y otras cabeceras
│   │   ├── NegocioRutasPaginas.cs     Direcciones sin ".html"
│   │   └── NegocioValidaciones.cs     Validaciones comunes
│   ├── Datos/                     Acceso a PostgreSQL (un DAO por tabla)
│   ├── DTOs/                      Objetos de entrada y salida de la API
│   └── Entidades/                 Modelos de la base
│
├── frontend/                      Sitio y paneles (sin framework)
│   ├── index.html                 Inicio público
│   ├── login.html                 Ingreso             → /ingresar
│   ├── lista-pedidos.html         Todos los pedidos   → /pedidos
│   ├── admin.html                 Nuevo pedido        → /nuevo-pedido
│   ├── products.html              Catálogo            → /productos
│   ├── tracking-admin.html        Seguimiento admin   → /seguimientos
│   ├── tracking.html              Seguimiento cliente → /seguimiento?id=...
│   ├── privacidad.html            Política de privacidad
│   ├── 404.html                   Página no encontrada
│   ├── Css/                       Estilos de cada parte del sitio
│   ├── JavaScript/                Lógica de cada página
│   │   ├── impresora3d.js             Escena de la impresora 3D
│   │   └── three/                     Three.js, servido desde el propio sitio
│   ├── Fuentes/                   Tipografía de los títulos (Space Grotesk)
│   ├── Iconos/                    Iconos y logo en SVG
│   └── imagenes/                  Fotos del catálogo en WebP
│
├── docs/                          Capturas y diagrama que usa este README
├── .dockerignore                  Qué NO entra a la imagen de Docker
└── README.md
```

> Los scripts de la base de datos se mantienen **fuera del repositorio** (carpeta `db/` ignorada por git). La estructura se describe en la siguiente sección.

## Base de datos

PostgreSQL, alojada en Supabase. Tiene **7 tablas** y la lógica de escritura vive en **funciones SQL** (`fn_AgregarPedido`, `fn_ActualizarEstadoPedido`, etc.), que la API llama desde C#.

```mermaid
erDiagram
    CATEGORIAS ||--o{ PRODUCTOS : "agrupa"
    CLIENTES ||--o{ PEDIDOS : "realiza"
    ESTADOPEDIDO ||--o{ PEDIDOS : "estado actual"
    PEDIDOS ||--|{ DETALLEPEDIDO : "contiene"
    PRODUCTOS ||--o{ DETALLEPEDIDO : "se vende en"

    CATEGORIAS {
        int Id_Categoria_Cat PK
        varchar Nombre_Cat "único"
        boolean Activo_Cat
    }
    PRODUCTOS {
        int Id_Productos_Prod PK
        int Id_Categoria_Prod FK
        varchar Nombre_Prod
        numeric Precio_Prod "mayor a 0"
        boolean Activo_Prod
    }
    CLIENTES {
        uuid Id_cliente_Cli PK
        varchar Nombre_Cli
        varchar Apellido_Cli
        varchar CorreoElectronico_Cli "opcional"
        varchar Zona_Cli
        varchar Telefono_Cli "único"
        boolean Activo_Cli
    }
    ESTADOPEDIDO {
        int Id_EstadoPedido_EST PK
        varchar Codigo_EST "PENDIENTE, CANCELADO, REALIZADO"
        varchar Estado_EST
    }
    PEDIDOS {
        uuid Id_Pedido_Ped PK "va en el link de seguimiento"
        uuid Id_cliente_Ped FK
        int Id_EstadoPedido_Ped FK
        int NumeroPedido_Ped "correlativo desde 1000"
        varchar NotaPedido_Ped
        varchar Seguimiento_Ped "observación para el cliente"
        timestamptz FechaPedido_Ped
        timestamptz UltimoMail_Ped "último mail enviado"
        uuid ClaveIntento_Ped "única, evita pedidos duplicados"
    }
    DETALLEPEDIDO {
        int Id_DetallePedido_Dped PK
        uuid Id_Pedido_Dped FK
        int Id_Producto_Dped FK
        varchar Nombre_Dped "nombre al momento de la compra"
        int Cantidad_Dped "mayor a 0"
        numeric Precio_Dped "precio al momento de la compra"
        numeric Importe_Dped "calculado: cantidad x precio"
    }
    USUARIOS {
        uuid Id_Usuario_U PK
        varchar User_U "único"
        text Password_U "hash BCrypt"
        timestamptz FechaCreacion_U
        boolean Activo_U
    }
```

**Decisiones de diseño que vale la pena mencionar**

- **El teléfono identifica al cliente:** si vuelve a pedir con el mismo número, se reutiliza el registro.
- **El identificador del pedido es un UUID** al azar (lo que va en el link), y el **número de pedido** que ve la gente es correlativo y empieza en 1000.
- **El detalle guarda una copia** del nombre y del precio del producto en el momento de la compra, así cambiar un precio después no altera los pedidos viejos.
- **El importe se calcula en la base** (`cantidad × precio`), no se envía desde afuera.
- **Cada intento de guardado lleva una clave única:** si se repite por un corte de conexión, la base no crea un segundo pedido.
- **Nada se borra:** clientes, productos y categorías se **desactivan**, para no perder el historial.
- **`Usuarios`** no tiene relación con las demás tablas: guarda solo quién puede entrar al panel, con la contraseña cifrada con BCrypt.

## API

Todas las rutas empiezan con `/api`. Salvo las marcadas como públicas, exigen sesión iniciada.

| Área | Método y ruta | Acceso | Qué hace |
|---|---|:---:|---|
| Sesión | `POST /Auth/login` | público | Inicia sesión (cookie segura) |
| | `POST /Auth/logout` | público | Cierra la sesión |
| | `GET /Auth/sesion` | sesión | Indica si la sesión sigue activa |
| Clientes | `GET /Clientes/por_telefono/{telefono}` | sesión | Busca un cliente |
| | `PUT /Clientes/{id}` | sesión | Edita los datos de contacto |
| Pedidos | `GET /Pedidos/listar` | sesión | Todos los pedidos, sin el detalle |
| | `GET /Pedidos/por_id/{id}` | sesión | Un pedido, con su cliente y sus otros pedidos |
| | `GET /Pedidos/por_telefono/{telefono}` | sesión | Pedidos de un cliente |
| | `POST /Pedidos/{id}/reenviar_mail` | sesión | Reenvía el mail (una vez por minuto como máximo) |
| | `PUT /Pedidos/{id}/estado` | sesión | Cambia el estado y avisa por mail |
| | `GET /Pedidos/publico/{id}` | **público** | Seguimiento del cliente (datos parcialmente ocultos) |
| Compras | `POST /Compras/guardar` | sesión | Guarda cliente, pedido y detalle juntos |
| Productos | `GET /Productos/listar_productos` | sesión | Lista el catálogo |
| | `POST /Productos/Agregar` · `PUT /Productos/{id}` | sesión | Alta y edición |
| Categorías | `GET /Categorias/listar_Categorias` | sesión | Lista las categorías |
| | `POST /Categorias/agregar_Categorias` · `PUT /Categorias/{id}` | sesión | Alta y edición |
| Estados | `GET /EstadoPedido/estados` | sesión | Estados posibles |
| Salud | `GET /healthz` · `GET /healthz/db` | público | Estado del servicio y de la base |

**Direcciones de las páginas**

| Página | Dirección |
|---|---|
| Inicio | `/` |
| Ingreso | `/ingresar` |
| Pedidos | `/pedidos` |
| Nuevo pedido | `/nuevo-pedido` |
| Catálogo (administración) | `/productos` |
| Seguimiento (administración) | `/seguimientos` |
| Seguimiento (cliente) | `/seguimiento?id=…` |
| Privacidad | `/privacidad` |

## Seguridad

Pensamos la seguridad desde el principio, porque el sistema guarda datos personales de clientes.

- **Sesión con JWT en una cookie `HttpOnly`, `Secure` y `SameSite=Strict`** (nombre `__Host-…`): el JavaScript de la página no puede leerla.
- **Sesión validada en cada pedido a la API:** si cambia la contraseña o se desactiva el usuario, las sesiones abiertas dejan de servir.
- **Contraseñas cifradas con BCrypt**; nunca se guardan en texto plano.
- **Protección contra fuerza bruta:** tras 10 intentos fallidos, se bloquea ese usuario desde esa IP durante 15 minutos, además de un límite de pedidos por minuto.
- **Acceso cerrado por defecto:** toda ruta exige sesión salvo las marcadas como públicas.
- **Cabeceras de seguridad:** política de contenido estricta (CSP: solo recursos propios), `HSTS`, `X-Frame-Options`, `nosniff`, entre otras.
- **Paneles fuera de Google:** las páginas privadas y el seguimiento de cada cliente no se indexan.
- **Seguimiento público con datos ocultos:** el link usa un UUID al azar y muestra el teléfono y el mail parcialmente tapados.
- **Sin secretos en el código:** claves, contraseñas y cadena de conexión viven en variables de entorno, nunca en el repositorio.
- **Consultas parametrizadas:** los datos del usuario nunca se pegan dentro del SQL.
- **Base de datos protegida:** acceso restringido a la API, con seguridad a nivel de fila activada en Supabase.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Backend | C# · ASP.NET Core (.NET 10) |
| Acceso a datos | Npgsql (PostgreSQL) con funciones SQL |
| Base de datos | PostgreSQL en Supabase |
| Autenticación | JWT (cookie `HttpOnly`) y BCrypt |
| Frontend | HTML, CSS y JavaScript puro, sin frameworks |
| Escena 3D | Three.js |
| Mails | Resend |
| Contenedor | Docker |
| Hosting | Render |
| Dominio y DNS | NIC.ar y Cloudflare |
| Monitoreo | UptimeRobot |

## Infraestructura

El sitio funciona como **un único servicio en la nube**, con cada pieza en el proveedor que mejor le calza:

| Pieza | Servicio |
|---|---|
| Aplicación (API y páginas) | Contenedor Docker en Render |
| Base de datos | PostgreSQL en Supabase |
| Mails de aviso | Resend |
| Dominio | NIC.ar, con DNS en Cloudflare |
| Monitoreo | UptimeRobot |

Las claves y datos de conexión se guardan como variables de entorno del servicio, nunca dentro del código ni del repositorio.

## Adaptable a otros negocios

ZUNOX 3D se hizo para un emprendimiento puntual, pero la base es **reutilizable**: un catálogo con categorías, clientes, pedidos con estados, seguimiento para el cliente y avisos por mail sirven igual para cualquier negocio que venda productos a pedido. Con el mismo sistema se puede armar la versión de otra persona o marca cambiando el catálogo, los textos, los colores y los datos de contacto.

Si te interesa algo así para tu negocio, escribinos.

## Próximos pasos

- Pruebas automáticas del backend.
- Cambio de contraseña desde el panel y soporte para varios usuarios.
- Más fotos en las categorías del catálogo que todavía tienen una sola.

## Derechos de uso

El código se publica **para mostrar cómo está hecho el proyecto y cómo funciona**. No incluye la configuración, las claves ni los scripts de la base de datos, y no está pensado para instalarse ni ponerse en marcha por cuenta de terceros.

© TechIntoBios. **Todos los derechos reservados.**

---

<div align="center">

Hecho por el equipo de **TechIntoBios** · Impresión 3D a medida

</div>
