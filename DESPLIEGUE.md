# Poner PIAR en línea

PIAR va en **piar.laureado.co**. Desde **laureado.co/piar** se presenta y se entra.
La aplicación necesita Node.js y PostgreSQL. Los planes web de Hostinger no tienen PostgreSQL,
así que corre en Render y Hostinger solo apunta la dirección.

## Antes de cargar un estudiante real

PIAR guarda datos de salud y discapacidad de menores de edad. Primero se abre con ejemplos.
Para datos reales hacen falta, además:

- La autorización firmada de cada familia y el acuerdo con cada colegio, revisados por un abogado.
- Una base de pago con copias de seguridad. Las gratuitas no las tienen: la de Render se vence a los 30 días y la de Supabase se pausa tras 7 días sin uso.
- `PIAR_EJEMPLOS` sin definir y una base nueva, sin los colegios de muestra.

## Render, con la dirección piar.laureado.co

PIAR ya está instalada en Render. `NODE_ENV`, `DATABASE_URL` y `JWT_SECRET` los puso Render.

1. En https://dashboard.render.com abra **piar → Environment** y agregue estas variables **antes** de actualizar PIAR:

| Variable | Valor |
|---|---|
| `ADMIN_CORREO` | el correo del administrador general |
| `ADMIN_CLAVE` | su contraseña, de 12 caracteres o más |
| `PIAR_EJEMPLOS` | `si`, solo para mostrar PIAR con estudiantes ficticios |
| `CLAVE_EJEMPLOS` | contraseña de las cuentas de muestra (docente@piar.co y las demás), de 8 caracteres o más |

2. Una los cambios a `main`. Render publica solo.
3. En **piar → Settings → Custom Domains**, agregue `piar.laureado.co`.
4. En Hostinger, **Dominios → laureado.co → DNS**, agregue un registro **CNAME**: nombre `piar`, destino la dirección `.onrender.com` que muestra Render, sin `https://`. Si ya hay un registro A o AAAA con el nombre `piar`, bórrelo. No toque los demás.
5. En Render pulse **Verify**. Cuando el certificado esté listo, https://piar.laureado.co/api/health debe decir `"ok":true`.

Después de entrar la primera vez puede borrar `ADMIN_CLAVE`: solo se usa para crear la cuenta.

**La base gratuita de Render se vence a los 30 días** y se borra 14 días después si no se pasa a un plan de pago. Si ya venció
y no tenía nada que guardar, cree otra y cambie `DATABASE_URL`.

La primera vez, PIAR crea sola sus tablas. Sin `PIAR_EJEMPLOS` empieza vacía, con los departamentos,
los municipios y el catálogo de ajustes.

La contraseña `piar123` de los datos de prueba es pública. En producción toda cuenta que la tenga queda apagada
al arrancar, también las de una base que ya existía: defina `ADMIN_CORREO` y `ADMIN_CLAVE` antes de actualizar.

## Otra opción: Hostinger y Supabase

### La base de datos (Supabase)

1. Cree un proyecto en https://supabase.com. Guarde la contraseña de la base.
2. En **Connect**, copie la dirección **Session pooler** y ponga su contraseña donde dice `[YOUR-PASSWORD]`.

### La aplicación (Hostinger)

1. **Sitios web → Agregar sitio web → Web app**, con el dominio `piar.laureado.co`. Tiene que ser un sitio propio, no una carpeta de laureado.co.
2. **Import Git repository** → `PassBri/piar`, rama `main`.
3. Instalación y compilación: `npm run build`. Inicio: `server/src/index.js` (`npm start`). Node.js 22.
4. Variables de entorno: las de la tabla de arriba, con `DATABASE_URL` de Supabase, `NODE_ENV` = `production` y un `JWT_SECRET` propio.

5. Publique y abra https://piar.laureado.co/api/health: debe decir `"ok":true`.
6. Entre con `ADMIN_CORREO`. Después puede borrar `ADMIN_CLAVE`: solo se usa para crear la cuenta la primera vez.

## Respaldos

- **En línea:** copias automáticas en los planes de pago de Render y de Supabase.
- **En su equipo:** `respaldo.bat` crea una copia `.sql` de la base local.
- **Desde la aplicación:** Administración → «Descargar respaldo» (JSON). No incluye los documentos adjuntos.
