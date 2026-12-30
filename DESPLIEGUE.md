# Poner PIAR en línea

PIAR funciona en Hostinger, en la misma cuenta que laureado.co, con la dirección **piar.laureado.co** y su propia
base de datos. GitHub guarda el código: cada cambio en `main` se publica solo.
Desde **laureado.co/piar** se presenta y se entra.

## Antes de cargar un estudiante real

PIAR guarda datos de salud y discapacidad de menores de edad. Primero se abre con ejemplos.
Para datos reales hacen falta, además:

- La autorización firmada de cada familia y el acuerdo con cada colegio, revisados por un abogado.
- Comprobar que Hostinger haga copias de seguridad de esta base y que se puedan restaurar.
- `PIAR_EJEMPLOS` sin definir y una base nueva, sin los colegios de muestra.

## Instalar en Hostinger

1. **Sitios web → Agregar sitio web → Web app**, con el dominio `piar.laureado.co`. Es un sitio propio, no una carpeta de laureado.co.
2. **Import Git repository** → `PassBri/piar`, rama `main`, con la publicación automática encendida.
3. Tipo **Express** u **Other**, Node.js 22. Compilación: `npm run build`. Archivo de inicio: `server/src/index.js`.
4. En **Databases → Hostinger MySQL → Create**, cree una base solo para PIAR y pulse **Add to app**. Hostinger agrega los datos de conexión.
5. Agregue estas variables de entorno y reinicie la aplicación:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `ADMIN_CORREO` | el correo del administrador general |
| `ADMIN_CLAVE` | su contraseña, de 12 caracteres o más |
| `PIAR_EJEMPLOS` | `si`, solo para mostrar PIAR con estudiantes ficticios |
| `CLAVE_EJEMPLOS` | contraseña de las cuentas de muestra (docente@piar.co y las demás), de 8 caracteres o más |

   La clave que protege las sesiones la crea PIAR sola y la guarda en su base. Para fijar otra, defina `JWT_SECRET`.

6. Abra https://piar.laureado.co/api/health: debe decir `"ok":true`. Entre con `ADMIN_CORREO`.
   Después puede borrar `ADMIN_CLAVE`: solo se usa para crear la cuenta la primera vez.

La primera vez, PIAR crea sola sus tablas. Sin `PIAR_EJEMPLOS` empieza vacía, con los departamentos,
los municipios y el catálogo de ajustes.

La contraseña `piar123` de los datos de prueba es pública. En producción toda cuenta que la tenga queda apagada al arrancar.

## Venta a colegios

El colegio elige plan y se registra en **piar.laureado.co/planes**, paga en Laureado con la cuenta de Wompi que ya
existe y, al aprobarse, PIAR crea su espacio y la cuenta de quien compró. Las llaves de Wompi solo están en Laureado:
PIAR le pregunta a Laureado si la compra quedó aprobada, y Laureado le avisa cuando Wompi confirma.

- Precios, compras e interruptor: Administración → «Venta a colegios». Empieza cerrada.
- Una transferencia se registra allí mismo, con «Recibí transferencia».
- Al vencer el año, el colegio puede consultar e imprimir, pero no cambiar nada hasta renovar.
- Antes de abrir la venta, cumpla lo de «Antes de cargar un estudiante real».

## La base de datos

Las consultas están escritas para PostgreSQL y `server/src/db/mariadb.js` las traduce a MariaDB.
Un cambio de tablas va en los dos lados: `server/db/migrations.sql` y `server/db/mariadb/esquema.sql`.
Con `DATABASE_URL=postgresql://…` PIAR sigue funcionando sobre PostgreSQL, por ejemplo en el equipo de desarrollo o en Render.

## Respaldos

- **En línea:** las copias de Hostinger. Revise en el panel cada cuánto se hacen.
- **En su equipo:** `respaldo.bat` crea una copia `.sql` de la base local.
- **Desde la aplicación:** Administración → «Descargar respaldo» (JSON). No incluye los documentos adjuntos.
