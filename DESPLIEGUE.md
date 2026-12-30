# Poner PIAR en línea

PIAR va en **piar.laureado.co**. Desde **laureado.co/piar** se presenta y se entra.
La aplicación corre en Hostinger (Node.js) y los datos quedan en Supabase (PostgreSQL),
porque los planes web de Hostinger no tienen PostgreSQL.

## Antes de cargar un estudiante real

PIAR guarda datos de salud y discapacidad de menores de edad. Primero se abre con ejemplos.
Para datos reales hacen falta, además:

- La autorización firmada de cada familia y el acuerdo con cada colegio, revisados por un abogado.
- Un plan de Supabase con copias de seguridad diarias. El gratuito no las tiene y se pausa tras 7 días sin uso.
- `PIAR_EJEMPLOS` sin definir y una base nueva, sin los colegios de muestra.

## 1. La base de datos (Supabase)

1. Cree un proyecto en https://supabase.com. Guarde la contraseña de la base.
2. En **Connect**, copie la dirección **Session pooler** y ponga su contraseña donde dice `[YOUR-PASSWORD]`.

## 2. La aplicación (Hostinger)

1. **Sitios web → Agregar sitio web → Web app**, con el dominio `piar.laureado.co`. Tiene que ser un sitio propio, no una carpeta de laureado.co.
2. **Import Git repository** → `PassBri/piar`, rama `main`.
3. Instalación y compilación: `npm run build`. Inicio: `server/src/index.js` (`npm start`). Node.js 22.
4. Variables de entorno:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | la dirección de Supabase |
| `JWT_SECRET` | una clave al azar de 32 caracteres o más |
| `ADMIN_CORREO` | el correo del administrador general |
| `ADMIN_CLAVE` | su contraseña, de 12 caracteres o más |
| `PIAR_EJEMPLOS` | `si`, solo para mostrar PIAR con estudiantes ficticios |
| `CLAVE_EJEMPLOS` | contraseña de las cuentas de muestra (docente@piar.co y las demás), de 8 caracteres o más |

5. Publique y abra https://piar.laureado.co/api/health: debe decir `"ok":true`.
6. Entre con `ADMIN_CORREO`. Después puede borrar `ADMIN_CLAVE`: solo se usa para crear la cuenta la primera vez.

La primera vez, PIAR crea sola sus tablas. Sin `PIAR_EJEMPLOS` empieza vacía, con los departamentos,
los municipios y el catálogo de ajustes.

La contraseña `piar123` de los datos de prueba es pública. En producción toda cuenta que la tenga queda apagada
al arrancar, también las de una base que ya existía: defina `ADMIN_CORREO` y `ADMIN_CLAVE` antes de actualizar.

## Otra opción: Render

`render.yaml` crea la aplicación y la base en https://render.com (**New → Blueprint**). Agregue a mano
`ADMIN_CORREO` y `ADMIN_CLAVE`. La base gratuita se vence a los 30 días y se borra 14 días después si no se paga.

## Respaldos

- **Supabase:** copias diarias en los planes de pago.
- **En su equipo:** `respaldo.bat` crea una copia `.sql` de la base local.
- **Desde la aplicación:** Administración → «Descargar respaldo» (JSON). No incluye los documentos adjuntos.
