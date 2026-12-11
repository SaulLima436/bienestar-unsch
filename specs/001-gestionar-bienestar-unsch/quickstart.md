# GuÃ­a de validaciÃ³n local: Bienestar UNSCH v1.0

Esta guÃ­a permite preparar, ejecutar y comprobar la demostraciÃ³n local. Incluye la ejecución local y, en una sección separada, el procedimiento remoto aprobado por el responsable.

## Prerrequisitos

- Node.js 22 o posterior, npm y dependencias del proyecto. El paquete `cf` se instala con `npm install`.
- ConfiguraciÃ³n local con D1 y cuentas **ficticias**; contraseÃ±a de semilla suministrada mediante variable local excluida de Git. No usar estudiantes, profesionales ni credenciales reales.
- Referencias: [modelo de datos](data-model.md), [contrato API](contracts/api.md) y los cinco archivos de `assets/reference/`: `escudo-unsch-referencia.jpg`, `logo-unsch-vertical.png`, `logo-unsch-vertical.jpg`, `logo-unsch-vertical.ai` y `referencia-interfaz.png`. Conservar originales y proporciones.
- Trabajar en el mismo origen para frontend y `/api/*`. No ejecutar despliegue ni invocar Workers AI real durante pruebas automatizadas. Para integración autorizada, habilitar temporalmente los bindings remotos con `BIENESTAR_REMOTE_TEST=true`; mantener `npm test` y el desarrollo ordinario sin llamadas remotas.

## PreparaciÃ³n y comandos previstos

Cuando la implementaciÃ³n de estas tareas estÃ© completa, desde la raÃ­z del proyecto:

```powershell
npm install
npm run db:migrate:local
npm run db:seed:local
npm test
npm run build
npm run dev
```

Los scripts `db:migrate:local` y `db:seed:local` actÃºan solo sobre D1 local en `.cloudflare/state`. Aplican en orden 0001, 0002, 0003, 0004 y 0005, sin modificar ni volver a ejecutar migraciones ya aplicadas. La semilla genera una contraseÃ±a ficticia en `.dev.vars` si no existe; el archivo estÃ¡ excluido de Git. `npm run dev` levanta `cf dev` en `http://localhost:5173`. El plugin mantiene `remoteBindings: false`; Workers AI permanece simulado. `npm test` usa un doble local y no hace inferencias remotas. Para ver la contraseÃ±a ficticia: `Get-Content .dev.vars`.

## Recorridos manuales de aceptaciÃ³n

Para revisar FR-023 tras el ajuste visual, abrir a 1440 px y 390 px el login y todas las rutas de ambos roles; comprobar un solo escudo proporcionado en el login, visibilidad del mÃ³dulo activo, foco y etiquetas, ausencia de desplazamiento horizontal, tabla Mesa DBU legible en mÃ³vil, progreso de cuatro estados y acciones visibles en el detalle, pases y asistente flotante. Esta comprobaciÃ³n visual no sustituye las pruebas de permisos del Worker.

| Paso | AcciÃ³n | Resultado esperado |
|---|---|---|
| 1 | Entrar desde el acceso Ãºnico con cuenta estudiantil ficticia; cerrar sesiÃ³n; probar contraseÃ±a errÃ³nea. | Portal correcto, sesiÃ³n revocada y error claro sin fuga de datos. |
| 2 | Consultar Servicios en computadora y mÃ³vil. | Solo beca de comedor, atenciÃ³n psicolÃ³gica y asistencia social; requisitos seÃ±alados como ficticios; escudo proporcionado sin deformaciÃ³n. |
| 3 | Enviar el formulario comÃºn sin motivo y luego con servicio y motivo breve ficticio. | Error de campo obligatorio sin crear registro; despuÃ©s, ID Ãºnico y estado `Solicitada`. |
| 4 | Consultar Mis trÃ¡mites con cuenta titular, cuenta sin solicitudes y otro estudiante. | Estado/detalle propios, estado vacÃ­o y acceso ajeno rechazado. |
| 5 | Entrar como profesional del Ã¡rea, abrir Mesa DBU y avanzar `Solicitada â†’ En revisiÃ³n â†’ En atenciÃ³n`. | Solo solicitudes del Ã¡rea; cada avance se refleja para el estudiante; saltos y retrocesos se rechazan. |
| 6 | Programar cita futura de 30 minutos; intentar una segunda de la misma solicitud, una superpuesta y una en fecha pasada. | Solo la primera se crea; el resto se rechaza. Cita y pase muestran servicio, fecha, hora y lugar. |
| 7 | Consultar destinos de derivaciÃ³n y derivar una solicitud con cita. | Solo aparecen Ã¡reas habilitadas distintas de la actual; destino queda responsable y en `En revisiÃ³n`; cita cancelada sin pase vigente; origen pierde toda visibilidad; destino puede programar otra. |
| 8 | Finalizar una solicitud `En atenciÃ³n` con cita vigente; intentar editarla o consultar su pase. | Estado `Atendida`, fecha y apariciÃ³n en historial del Ã¡rea; cita cerrada sin pase vigente ni bloqueo de agenda; no se modifica despuÃ©s. El cierre no afirma asistencia fÃ­sica. |
| 9 | Consultar el asistente con ambos roles; pedir dato ajeno, diagnÃ³stico y cambio de cita; simular indisponibilidad. | Respuestas breves con datos autorizados, rechazo o desconocimiento sin invenciÃ³n, ninguna escritura y aviso de indisponibilidad sin afectar otros mÃ³dulos. |
| 10 | Detener y reiniciar la aplicaciÃ³n local; repetir consultas. | Usuarios, solicitudes, citas y atenciones ficticias persisten y respetan permisos. |
| 11 | Vencer una sesiÃ³n y revocar otra mediante cierre de sesiÃ³n; reutilizar ambas. | `401 AUTH_REQUIRED`, sin datos privados; se solicita nuevo acceso. Credenciales errÃ³neas de cuenta existente/inexistente producen el mismo `401` genÃ©rico. |
| 12 | Enviar POST/PATCH/DELETE con Origin ausente o ajeno; abrir directamente una solicitud ajena. | `403` sin efectos para Origin invÃ¡lido; `404` para detalle ajeno. Las listas permanecen `200` y solo muestran registros autorizados. |
| 13 | Provocar error de validaciÃ³n en el formulario; corregirlo. | Conserva servicio y motivo, seÃ±ala el error y solo crea registro al enviar datos vÃ¡lidos. |
| 14 | Abrir el botÃ³n flotante en ambos portales e inyectar respuestas simuladas invÃ¡lidas o fallo del binding. | Widget utilizable en ambos roles; fallback sin datos inventados/ajenos, sin escrituras y sin bloquear otras funciones. |

## Pruebas automatizadas mÃ­nimas

- Unitarias: transiciÃ³n de estados, validaciÃ³n de formulario, intervalo de cita y reglas de derivaciÃ³n.
- IntegraciÃ³n Worker + D1 local: sesiÃ³n, acceso cruzado, consulta filtrada de Ã¡reas destino, operaciones condicionales, conflicto concurrente de citas, inserciÃ³n frente a derivaciÃ³n/cierre, cancelaciÃ³n y cierre transaccionales, ausencia de pase/agenda para citas canceladas o cerradas y persistencia.
- Contrato: cÃ³digos/JSON de [api.md](contracts/api.md), incluido `/api/ruta-inexistente` como JSON `404`.
- Interfaz: navegaciÃ³n por rol, errores y estados vacÃ­os, campos accesibles, diseÃ±o en ancho mÃ³vil y de escritorio.
- IA simulada: contexto recuperado por rol, respuesta sin datos, peticiÃ³n prohibida y caÃ­da del binding. La prueba no hace inferencia remota.
- Respuestas de IA adversas: JSON mal formado, referencia inventada o ajena, fecha/estado/cantidad alterados e instrucciones de escritura; siempre fallback determinista, ninguna salida invÃ¡lida visible ni cambios de registros. Revalidar permisos si se deriva la solicitud durante la inferencia.
- Fronteras: motivo 500, lugar 200 y mensaje 1.000 puntos de cÃ³digo Unicode vÃ¡lidos; mÃ¡ximo + 1 o vacÃ­o tras recorte â†’ `400`; no truncar. PaginaciÃ³n 20 por defecto, lÃ­mite 50, cursor base64url invÃ¡lido/ajeno al recurso â†’ `400`; cursor manipulado nunca permite datos ajenos.
- Concurrencia: probar derivaciÃ³n/cierre antes de crear cita (rechazo de cita si perdiÃ³ elegibilidad) y cita antes de derivaciÃ³n/cierre (ambas pueden tener Ã©xito y cita final cancelada/cerrada). Repetir doble cita/solapamiento: solo una cita activa. No exigir un error en el segundo orden vÃ¡lido.
- Migraciones: base nueva con 0001â€“0004 y base existente con 0001 seguida por 0002â€“0004. Verificar mismos Ã­ndices/triggers, datos ficticios conservados, restricciones activas y nueva ejecuciÃ³n del migrador sin volver a aplicar versiones. Usar bases locales de prueba aisladas.

## EvaluaciÃ³n y puerta previa al despliegue

Los SC-001â€“SC-008 de [spec.md](spec.md) son objetivos por comprobar, no resultados ya obtenidos. El equipo registra por separado las pruebas funcionales y sus casos aprobados o fallidos. Si se organiza una prueba de usabilidad con participantes externos, se registra el nÃºmero realmente disponible, las tareas, los tiempos observados y el resultado; no se presupone una muestra de diez personas.

Antes de cualquier despliegue futuro, ejecutar todas las pruebas locales. AdemÃ¡s, solicitar autorizaciÃ³n para una prueba de integraciÃ³n **real** del binding Workers AI, ya que puede usar un servicio remoto: emplear solo cuentas y consultas ficticias, comprobar respuesta ante datos autorizados, consulta ajena y error/fallback, y registrar el resultado sin incluir secretos ni motivos privados en el informe. Esa prueba es separada de `npm test` y no se ejecuta sin autorizaciÃ³n. Esta guÃ­a no autoriza desplegar ni crear recursos remotos.

Procedimiento real previsto: registrar la autorizaciÃ³n en `docs/deployment-readiness.md`; con los bindings ya disponibles y sin crear recursos automÃ¡ticamente, establecer `AI_MODE=real` y `AI_REAL_AUTHORIZED=true` en configuraciÃ³n local excluida de Git. La ausencia de cualquiera de ambas opciones mantiene simulaciÃ³n. Ejecutar consultas ficticias de ambos roles, verificar el contrato estructurado y los resultados y restaurar `AI_MODE=simulated` y desactivar la autorizaciÃ³n local al terminar. Si faltan bindings, autorizaciÃ³n o acceso, registrar la prueba como pendiente; no marcarla aprobada ni desplegar.
