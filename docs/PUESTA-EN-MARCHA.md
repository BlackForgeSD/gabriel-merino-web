# Puesta en marcha

## Antes del primer despliegue

1. Crear un proyecto de Railway con PostgreSQL en la red privada y una aplicación conectada al repositorio. Usar Node 24 y el archivo `railway.json`. El build genera el servidor, el predeploy prepara la base y el arranque usa el puerto asignado por Railway. Configurar `HOST=0.0.0.0`. La ruta de salud es `/health`.
2. Definir `DATABASE_URL` con la referencia privada de PostgreSQL. Usar una base independiente para pruebas. Generar `BETTER_AUTH_SECRET` con `openssl rand -hex 32` y mantenerlo estable entre despliegues. Guardar secretos únicamente en las variables privadas del servicio.
3. Fijar `SITE_URL` al origen HTTPS que abrirá Gabriel, sin subcarpeta. Usar `INDEXAR=no` mientras dure la revisión. Configurar `ADMIN_EMAIL` con el correo de acceso, independiente del contacto público.
4. Crear un bucket privado exclusivo en R2. Desactivar acceso público y dominio público del bucket. Dar a la aplicación permisos de lectura y escritura de objetos limitados al bucket. Completar `R2_ENDPOINT` con el endpoint S3 de la cuenta, `R2_BUCKET`, `R2_ACCESS_KEY_ID` y `R2_SECRET_ACCESS_KEY`. El navegador carga por el mismo dominio del panel. Las descargas pasan por Node y consumen transferencia en Railway.
5. Para recuperar el acceso, verificar el dominio de envío en Resend con los registros DNS indicados y desactivar el seguimiento de enlaces y aperturas. Crear una clave exclusiva del proyecto con permiso de envío limitado a ese dominio. En el servicio web de Railway, guardar la clave en `RESEND_API_KEY` y una dirección de ese dominio en `MAIL_FROM`. La API usa HTTPS y funciona en Railway Hobby.
6. Configurar el dominio de la aplicación en Railway y los registros DNS que indique en Cloudflare. Verificar HTTPS y que los encabezados lleguen correctamente. Excluir de la caché el panel, API, medios y HTML dinámico. Se pueden cachear los recursos estáticos versionados de `/_astro/`.

## Traducción opcional

El editor y las traducciones manuales funcionan sin Azure. Para habilitar la generación automática en el servicio web de Railway, seguir estos pasos.

1. En la cuenta de BlackForge, verificar en el portal que el recurso **Translator** sea de nivel gratuito **F0**. Si no está disponible, dejar desactivada la integración. No usar una clave de un recurso de pago.
2. Configurar `AZURE_TRANSLATOR_KEY` como secreto y `AZURE_TRANSLATOR_REGION` con la región del recurso si es regional. Para el recurso global, dejar la región vacía. La aplicación llama por HTTPS al endpoint global de Translator con la API v3.
3. Después de verificar el nivel, definir `AZURE_TRANSLATOR_TIER=F0`. Esta variable confirma la decisión del operador. **No consulta ni modifica la facturación de Azure**. Para deshabilitar la generación, retirar la variable y reiniciar la app. Nunca usar variables públicas, valores en Git ni credenciales en el navegador.
4. Probar con un borrador ficticio. Verificar título, resumen y cuerpo en los tres destinos, enlaces, revisión manual y publicación. Revisar el consumo en Azure. No enviar material confidencial sin autorización.

El panel admite generar desde español hasta 100.000 caracteres de cuerpo con formato y 12.000 de resumen. Cada idioma consume cuota. Las notas se dividen entre bloques completos para respetar el [límite de la API](https://learn.microsoft.com/en-us/azure/ai-services/translator/service-limits). Si un solo bloque excede el límite, hay que dividirlo. Si Azure rechaza el pedido o demora demasiado, se conservan los campos del formulario. Los fragmentos ya procesados pueden consumir cuota. No hay reintentos automáticos ni cambio automático a otro proveedor. Las visitas al sitio, la publicación y la sincronización de YouTube no generan pedidos de traducción.

## Importación y cuenta

Antes del corte, verificar si hubo ediciones en la vista previa desde la creación de la rama. Incorporar cualquier actualización pública al archivo inicial y trasladar los adjuntos nuevos al bucket antes de importar. Los JSON históricos y el historial de Git siguen siendo públicos. Nunca guardar borradores en esos archivos.

`npm run db:migrate` prepara las tablas de Better Auth y crea la configuración y las publicaciones dentro de una transacción. Si ya existe la fila de configuración conserva todos los cambios posteriores, incluso los borrados. Ejecutar una sola migración a la vez. Verificar recuento y enlaces en los cuatro idiomas.

Ejecutar una vez en una consola privada del servicio web con Bash y las variables de producción disponibles.

```bash
read -rs -p 'Contraseña inicial: ' clave
printf '%s' "$clave" | npm run editor
unset clave
```

Usar al menos 12 caracteres. Gabriel puede elegir su propia contraseña mediante «Olvidé mi contraseña». El registro web está deshabilitado. Antes de entregar el panel, comprobar que llega el correo, que el enlace abre el sitio correcto y que al cambiar la clave se cierran las sesiones anteriores. El enlace es de un solo uso y dura una hora. El formulario siempre responde igual para proteger la privacidad de la cuenta. Ante fallos de envío, revisar los registros del servicio web y de Resend.

Comprobar acceso, guardar un borrador con foto, verificar desde un navegador sin sesión que ambos devuelven 404, publicar, editar y retirar. Confirmar también PDF y reproducción de audio.

## YouTube

Crear un segundo servicio de Railway desde la misma versión del código para el cron. Configurarlo sin el archivo de despliegue de la web, sin ruta de salud ni dominio, con `DATABASE_URL` y comando `npm run sync:youtube`. Programar `23 9 * * *` UTC (06:23 de Argentina). Comprobar el primer resultado con `npm run sync:youtube -- --probar` y después ejecutar una sincronización real.

Los feeds se descargan antes de bloquear la escritura. Se vuelve a comprobar la lista de videos existentes y ocultos dentro de la transacción. Si un canal falla, se procesan los otros y la tarea termina con error para que el problema sea visible. Activar alertas por fallos.

## Respaldo y corte

- Activar backups automáticos de PostgreSQL y guardar una copia independiente de R2. Probar la restauración de ambos en un ambiente aislado. Los objetos desvinculados quedan privados para permitir su recuperación. Revisar huérfanos antes de purgar manualmente.
- Verificar el dominio, foto, contacto, traducciones y lista de pendientes editoriales. Sólo entonces activar `INDEXAR=si` y comprobar URL canónicas, sitemap y RSS.
- Retirar la vista previa de GitHub Pages y revocar las credenciales antiguas del panel al completar el corte. Eliminar el workflow de publicación por sí solo no da de baja un sitio publicado anteriormente.
- Para volver atrás, restaurar la versión compatible del servicio y, si hizo falta, la base y el bucket desde la misma fecha. Evitar reabrir la edición en GitHub. Vigilar espacio, tráfico, errores de subida y consumo del servicio.
