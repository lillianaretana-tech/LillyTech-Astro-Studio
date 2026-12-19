# Astro Studio · Edición 2027

## Entrega del regalo

Ingresa con la cuenta administradora autorizada y abre **Administrar invitaciones y licencias**. Selecciona **Regalo**, pega un correo por línea y elige la fecha límite y los días de vigencia. **Generar invitaciones** devuelve un enlace por persona. Guarda los enlaces en un lugar privado antes de cerrar la sesión. Cada enlace abre la tarjeta con la dedicatoria y las instrucciones de activación e instalación.

Al vincular el código a un correo, la persona debe confirmar y usar esa misma cuenta. Un código ya aplicado queda asociado a esa cuenta y permite usarla en otros dispositivos. Puedes consultar el estado y revocar la licencia desde el panel.

## Cambios técnicos

- Los códigos se generan en PostgreSQL con 24 bytes aleatorios y se almacenan como hashes. La actualización condicional de un único registro impide asignar un código a dos cuentas. El listado y la emisión verifican la identidad administradora vinculada por UUID.
- Las políticas de la agenda combinan propiedad del registro y licencia vigente. Las operaciones de licencia usan funciones privadas con permisos explícitos. El navegador usa la clave pública y los permisos de la sesión.
- El anuario y las guías mensuales consultan la función Edge `astro-studio-year`. La función comprueba licencia y carga únicamente el perfil autorizado por RLS. Su lógica de presentación puede leerse en el repositorio público. Estudio y clima diario se calculan en el navegador después de cargar la agenda autorizada.
- Las tres anotaciones conservan borradores por cuenta y fecha en el dispositivo. Los guardados comparan la versión del servidor y combinan cambios en campos diferentes. Un cambio coincidente en el mismo campo requiere confirmación.
- Las portadas comparten un WebP optimizado de 12 ilustraciones. Cada colección modifica la paleta de página, el marco y el color de la portada. Las ruedas muestran posiciones, casas y aspectos.
- El estudio ofrece el retorno 2026 al añadir sus coordenadas, además del retorno 2027. En latitudes polares donde Placidus no aplica, la rueda conserva los ángulos y las posiciones planetarias y omite las casas.

## Validación astronómica

Cuatro perfiles de prueba con zonas de Costa Rica, Nueva York, Sídney y Calcuta. Los máximos corresponden a los escenarios probados, no a una garantía universal.

| Comparación contra Swiss Ephemeris (Moshier) | Casos | Diferencia máxima |
| --- | ---: | ---: |
| Longitudes aparentes geocéntricas | 120 | 0,00365° |
| Ascendente y Medio Cielo | 24 | 0,00609° |
| Cúspides Placidus | 144 | 0,00609° |
| Retorno solar | 8 | 22,9 segundos |
| Fases lunares 2027 | 49 | 0,70 minutos |
| Estaciones directas y retrógradas 2027 | 17 | 39,27 minutos |

Los cinco días UTC de eclipse coincidieron con el [catálogo 2027 de la NASA](https://eclipse.gsfc.nasa.gov/OH/OH2027.html). Las horas locales ambiguas e inexistentes por cambio de horario se rechazan. Las ventanas personales se estiman con muestreo cada seis horas e interpolación de contactos y orbes. Se verificaron los límites de selección por área y la conservación de un mismo período al cruzar un mes.

Para repetir las comparaciones, ejecuta `node tests/astro-reference.cjs | python tests/astro-reference.py` desde la raíz. El entorno de prueba requiere Astronomy Engine 2.1.19 y PySwisseph 2.10.3.2. Astronomy Engine usa licencia MIT. Swiss Ephemeris se utilizó únicamente como referencia en pruebas y no se distribuye con la aplicación.

## Verificaciones y alcance

- PostgreSQL, con transacción revertida: permisos de la cuenta propietaria, consulta aislada por usuario, escritura rechazada sin licencia, correo vinculado, activación con reintento, revocación y acceso de la cuenta de prueba.
- Chromium automatizado a 320 px con autenticación y API simuladas: licencia requerida, creación sin astrología, tres campos, cambio de fecha, recuperación tras reconexión, resolución explícita de conflicto, tarjeta, ruedas de carta natal y ambos retornos, capítulos del anuario y carga de la PWA sin red.
- Deno con API simulada: respuesta autorizada con doce meses y seis áreas, rechazo de solicitudes sin sesión o sin licencia y respuesta al faltar datos de nacimiento. El servicio Edge publicado respondió a la comprobación CORS y rechazó una solicitud sin sesión.
- La agenda abierta permite escribir durante un corte. Después de cerrar la PWA, hace falta conexión para volver a verificar sesión y licencia. Los borradores se recuperan al volver a entrar en el mismo dispositivo. Borrar datos del navegador elimina los borradores locales que todavía no se hayan sincronizado.
- Queda pendiente una prueba de entrega con un correo real, desde la confirmación hasta la activación y la sincronización en dos dispositivos físicos, y una prueba de instalación en iOS y Android físicos. La interfaz de pagos se mantiene fuera de esta edición. Antes de vender la aplicación, contratar geocodificación comercial o sustituir la API gratuita de [Open-Meteo](https://open-meteo.com/en/terms).

## Despliegue y recuperación

Publicar desde GitHub Pages y desplegar `astro-studio-year` en el proyecto de Supabase existente. El paquete Edge lleva `index.ts`, `astro-engine.js`, `astro-reading.js` y `year-guide.js`; al crear un paquete plano para el conector, resolver las tres importaciones relativas desde el mismo directorio. Las dos migraciones están versionadas y separan el esquema de licencias de la política de acceso. Conservar las tablas y filas para recuperar una actualización del frontend sin perder activaciones ni notas.
