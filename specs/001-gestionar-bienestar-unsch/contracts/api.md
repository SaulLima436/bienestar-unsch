# Contrato REST JSON: Bienestar UNSCH v1.0

Base: mismo origen, prefijo `/api`. Fechas en ISO 8601 UTC; la interfaz las presenta en `America/Lima`. Cuerpo JSON con `Content-Type: application/json`. Todas las rutas salvo `POST /api/session` requieren cookie de sesión. El servidor obtiene rol, titular y área de la sesión; nunca acepta esos valores como autoridad desde el cliente.

## Convenciones

| Resultado | Estado y cuerpo |
|---|---|
| Éxito de lectura/escritura | `200` con objeto JSON; creación `201` con objeto creado. |
| Cierre de sesión | `204`, sin cuerpo. |
| Entrada inválida | `400` y `{ "error": { "code": "VALIDATION_ERROR", "message": "..." } }`. |
| Sin sesión | `401` y `AUTH_REQUIRED`. |
| Credenciales incorrectas | `401` y `INVALID_CREDENTIALS`; mensaje único «Correo o contraseña incorrectos», exista o no la cuenta. |
| Rol no permitido para la operación | `403` y `FORBIDDEN`. |
| Registro ajeno o inexistente | `404` y `NOT_FOUND`, sin distinguir los dos casos. |
| Estado, cita o agenda en conflicto | `409` y `CONFLICT`, sin datos de terceros. |
| IA no disponible | `200` con respuesta segura `source: "fallback"` que indica la limitación; la interfaz conserva las demás funciones. |

Los mensajes de error visibles están en español. Todas las respuestas de error usan `{ "error": { "code": "...", "message": "..." } }`. Una sesión vencida o revocada devuelve `401 AUTH_REQUIRED`, sin datos privados. `Origin` ausente o distinto del origen configurado en métodos POST, PATCH y DELETE devuelve `403 FORBIDDEN`, sin cambios de datos ni llamada a IA. La API no devuelve `password_hash`, `token_hash` ni datos no autorizados.

## Validaciones y paginación

Los cuerpos deben ser objetos JSON con solo los campos definidos en su ruta; campos extra, tipos incorrectos, JSON mal formado o parámetros desconocidos devuelven `400 VALIDATION_ERROR`. No se aceptan campos del cliente como autoridad de identidad o permisos.

| Campo | Validación |
|---|---|
| `reason` | String obligatorio, 1–500 puntos de código Unicode después de recortar espacios extremos. |
| `place` | String obligatorio, 1–200 puntos de código Unicode después de recortar espacios extremos. |
| `message` | String obligatorio, 1–1.000 puntos de código Unicode después de recortar espacios extremos. |
| `email` | String obligatorio de hasta 254 caracteres, recortado y normalizado a minúsculas; formato `parte-local@dominio` sin espacios, ambos componentes no vacíos. Se compara con cuentas ficticias preasignadas. |
| `password` | String obligatorio de 1–256 puntos de código Unicode; no se recorta ni registra. |
| IDs de ruta/cuerpo | Strings de 1–64 caracteres ASCII alfanuméricos, guion o guion bajo. `serviceId` debe existir entre los tres servicios; un servicio o destino inexistente produce `400`. |
| `startsAt`, `from` | String UTC en formato `YYYY-MM-DDTHH:mm:ss.sssZ`, fecha real válida; `startsAt` debe ser futura. `from` es opcional. |
| `to` | Solo `En revisión`, `En atención` o `Atendida`; valor desconocido → `400`, transición no permitida → `409`. |
| `status` de filtro | Solo `Solicitada`, `En revisión`, `En atención` o `Atendida`; otro valor → `400`. |
| `destinationAreaId` | Área existente, habilitada y distinta de la actual; incumplimiento → `400`, sin transferencia ni cancelación. |
| `limit` | Entero decimal de 1–50, predeterminado 20; fracciones, cero, negativos o valores mayores → `400`. |

No se truncan entradas. Las reglas de longitud se comparten con cliente y pruebas. `reason`, `place` y `message` vacíos tras recorte no son válidos. El cliente conserva los campos del formulario tras errores de validación.

`GET /api/requests`, `GET /api/appointments` y `GET /api/professional/history` responden `{ "items": [], "nextCursor": null }` cuando no hay resultados. En páginas con continuación, `nextCursor` es un string base64url sin relleno que codifica exactamente un objeto JSON `{ "v": 1, "resource": "requests", "at": "2026-12-11T15:00:00.000Z", "id": "req_demo_01" }`. `resource` admite `requests`, `appointments` o `history` y debe coincidir con la ruta; `at` y `id` cumplen los formatos anteriores. Máximo 512 caracteres; base64url/JSON inválido, claves extra o versión desconocida → `400`.

El cursor contiene la última tupla entregada: solicitudes por `(created_at DESC, id DESC)`, historial por `(attended_at DESC, id DESC)`, citas por `(starts_at ASC, id ASC)`. La página siguiente usa comparación estricta de esa tupla. Los filtros de la consulta deben mantenerse al continuar; si cambian, el cliente comienza sin cursor. El cursor no concede permisos: cada página reaplica los filtros de titular, área y vigencia desde la sesión. El catálogo y la lista de áreas destino son listas completas pequeñas con `{ "items": [...] }`, sin cursor.

## Sesión y catálogo

| Método y ruta | Actor | Entrada | Salida principal |
|---|---|---|---|
| `POST /api/session` | Sin sesión | `{ "email": "...", "password": "..." }` | `200` con `{ "user": { "id", "displayName", "role", "areaId" } }` y cookie segura; error genérico para credenciales inválidas. |
| `DELETE /api/session` | Ambos | Sin cuerpo | `204`; revoca la sesión y elimina cookie. |
| `GET /api/me` | Ambos | Ninguna | Usuario actual con rol y área si es profesional. |
| `GET /api/services` | Estudiante | Ninguna | Tres servicios con `id`, `name`, `shortDescription`, `requirements`, `demoLabel`. |
| `GET /api/dashboard` | Ambos | Ninguna | Estudiante: resumen propio y próxima cita. Profesional: conteos de pendientes/atendidas, citas del día y solicitudes recientes de su área. |

## Solicitudes y atención

| Método y ruta | Actor | Entrada | Salida principal |
|---|---|---|---|
| `POST /api/requests` | Estudiante | `{ "serviceId": "...", "reason": "..." }` | `201` con solicitud `Solicitada`, ID único y área asignada por el servicio. |
| `GET /api/requests` | Ambos | `status`, `limit`, `cursor` opcionales | Estudiante: solo suyas. Profesional: solo del área actual. Elementos con ID, servicio, estado, área y fecha de creación. |
| `GET /api/requests/{id}` | Ambos | ID de ruta | Detalle propio o del área actual; nunca de otra cuenta/área. |
| `PATCH /api/requests/{id}/status` | Profesional del área actual | `{ "to": "En revisión" | "En atención" | "Atendida" }` | `200` con estado actualizado; `Atendida` añade `attendedAt` y cierra atómicamente cualquier cita vigente. Solo el siguiente estado permitido. |
| `GET /api/professional/derivation-areas` | Profesional | Ninguna | `200` con `{ "items": [{ "id": "...", "name": "..." }] }`: solo áreas habilitadas distintas del área de la sesión. Si no hay destinos, `items: []`. |
| `POST /api/requests/{id}/derivations` | Profesional del área actual | `{ "destinationAreaId": "..." }` | `200` con área nueva y estado `En revisión`; cancela cita vigente si existe. |
| `GET /api/professional/history` | Profesional | `limit`, `cursor` opcionales | Solicitudes `Atendida` del área actual con fecha de cierre; resultado administrativo solo estado y fecha. |

`reason` es el motivo breve ficticio y único campo del formulario aparte de `serviceId`. El estudiante titular ve su solicitud incluso después de derivarla. Desde la transferencia, el detalle directo de la solicitud devuelve `404` al área profesional de origen; los listados devuelven `200` solo con registros autorizados o `items: []`. Paneles, historial y chatbot aplican la misma exclusión. No hay rutas para editar solicitudes atendidas ni consultar registros de derivación o historial de estados.

El cierre administrativo de `Atendida` conserva únicamente estado y fecha como resultado; no verifica asistencia física. La cita cerrada deja de generar pase vigente y de bloquear la agenda. Una transición inválida o concurrente devuelve `409` sin cambios secundarios.

## Citas y pase

| Método y ruta | Actor | Entrada | Salida principal |
|---|---|---|---|
| `POST /api/requests/{id}/appointments` | Profesional del área actual | `{ "startsAt": "ISO-8601", "place": "..." }` | `201` con cita vigente de 30 minutos; solo si solicitud está `En revisión` o `En atención`. |
| `GET /api/appointments` | Ambos | `from`, `limit`, `cursor` opcionales | Estudiante: citas vigentes propias. Profesional: citas vigentes de su agenda. Cada elemento incluye servicio, fecha, hora y lugar. |
| `GET /api/appointments/{id}/pass` | Estudiante titular | ID de cita | Pase JSON con servicio, fecha, hora y lugar para una cita vigente. |

La creación comprueba dentro de la inserción atómica en D1 que la solicitud sigue en el área del profesional autenticado y en `En revisión` o `En atención`. Devuelve `409` si ya tiene cita vigente, el bloque `[startsAt, startsAt + 30 minutos)` se superpone con otra cita vigente del mismo profesional, o la solicitud cambió de área/estado durante la operación; el acceso a una solicitud ya ajena responde `404` sin revelar datos. Fecha pasada devuelve `400`. Tras derivación, la cita anterior no aparece en agendas vigentes ni produce pase; el área de destino puede programar otra. Tras el paso a `Atendida`, la cita anterior queda `closed` y tampoco aparece ni bloquea agenda. `GET /api/appointments/{id}/pass` para una cita cancelada o cerrada devuelve `404`. No existe endpoint de modificación o cancelación manual de citas.

## Asistente de solo lectura

| Método y ruta | Actor | Entrada | Salida principal |
|---|---|---|---|
| `POST /api/chat` | Ambos | `{ "message": "..." }` | `200` con `{ "answer": "...", "source": "available-data" | "fallback" }`; `429 RATE_LIMITED` si se superan 10 mensajes válidos en 60 segundos para esa cuenta, con `Retry-After: 60`. |

El servidor limita la longitud a 1.000 caracteres y la frecuencia a 10 mensajes válidos por cuenta cada 60 segundos, contando de forma atómica en D1. El mensaje número 11 recibe `429 RATE_LIMITED`, `Retry-After: 60` y no invoca Workers AI. Después determina el tipo de consulta, recupera solo servicios, solicitudes/citas propias o agenda/resúmenes del área actual y entrega contexto mínimo al modelo. No acepta `userId`, `role` o `areaId` en el cuerpo como autoridad. Peticiones sobre terceros, diagnósticos, cambios o información no disponible producen respuesta breve de rechazo o desconocimiento, sin modificar datos. Si falla Workers AI, el cliente muestra el aviso de indisponibilidad y el resto de la aplicación continúa.

## Pruebas de contrato obligatorias

1. Cuenta estudiantil frente a solicitud y pase ajenos: `404`, sin contenido privado.
2. Profesional frente a solicitud de otra área o recién derivada fuera de la suya: `404` en detalle y ausencia en listas y chat.
3. Dos reservas simultáneas para la misma solicitud o profesional con bloques superpuestos: una sola confirmación; la otra `409`.
4. Derivación con cita: área y estado cambian juntos; cita queda cancelada; si la operación falla, ninguno cambia.
5. La consulta de destinos solo devuelve áreas habilitadas distintas del área profesional; una cuenta estudiantil recibe `403`.
6. Si la derivación o cierre se completa primero, la creación posterior de cita se rechaza por área ajena (`404`) o estado no permitido (`409`); una pérdida de precondición durante el INSERT puede devolver `409` sin datos privados. Si la cita se inserta primero, ambas operaciones pueden tener éxito: la derivación la cancela y el cierre la marca cerrada. En ambos órdenes el estado final no contiene cita activa de un área anterior ni de una solicitud `Atendida`.
7. Al pasar a `Atendida`, la cita activa queda cerrada en la misma operación; no aparece en agenda ni genera pase. El cierre no afirma asistencia física.
8. Estado fuera de secuencia, cita en `Solicitada`, derivación al mismo área y edición de `Atendida`: rechazo sin cambio de datos.
9. `/api/ruta-inexistente` responde JSON `404`, nunca la página de la aplicación.
10. Credenciales incorrectas de cuenta existente o inexistente: mismo `401 INVALID_CREDENTIALS` y mensaje. Sesión vencida/revocada: `401 AUTH_REQUIRED` sin datos.
11. Origin ausente o inválido en POST/PATCH/DELETE: `403 FORBIDDEN`, ningún registro modificado ni llamada al modelo.
12. Límites de longitud: aceptar el máximo, rechazar máximo + 1 y vacío; paginación predeterminada 20, máximo 50, cursor inválido `400` y ninguna fuga al manipular su contenido.

## Respuestas JSON de detalle y paneles

Estas estructuras son completas. Los nombres y valores mostrados son ficticios. Todos los campos mostrados son obligatorios; solo los marcados con `null` admiten nulo. No se añaden notas clínicas ni afirmaciones de asistencia.

`GET /api/requests/{id}` devuelve el mismo esquema para estudiante titular y profesional del área actual:

```json
{
  "id": "req_demo_01",
  "serviceId": "svc_comedor",
  "serviceName": "Beca de comedor",
  "areaId": "area_comedor",
  "areaName": "Comedor",
  "reason": "Motivo ficticio de demostración",
  "status": "En revisión",
  "createdAt": "2026-12-11T15:00:00.000Z",
  "updatedAt": "2026-12-11T16:00:00.000Z",
  "attendedAt": null
}
```

`attendedAt` es string UTC solo si `status` es `Atendida`; en cualquier otro estado es `null`. Las filas de listados de solicitudes e historial usan este mismo esquema, bajo los filtros de autorización de su ruta.

`GET /api/dashboard` para estudiante:

```json
{
  "role": "student",
  "requestCounts": { "requested": 1, "inReview": 1, "inProgress": 0, "attended": 0 },
  "nextAppointment": {
    "id": "appt_demo_01",
    "requestId": "req_demo_01",
    "serviceId": "svc_comedor",
    "serviceName": "Beca de comedor",
    "startsAt": "2026-12-12T15:00:00.000Z",
    "place": "Sala ficticia 1"
  }
}
```

Los conteos son enteros no negativos de solicitudes propias. `nextAppointment` es la primera cita propia `active` con inicio futuro, ordenada por inicio/ID; vale `null` si no existe. El objeto de cita mostrado es también el esquema de los elementos de `GET /api/appointments` y del pase. Fecha y hora visibles se derivan de `startsAt` en `America/Lima`.

`GET /api/dashboard` para profesional:

```json
{
  "role": "professional",
  "area": { "id": "area_comedor", "name": "Comedor" },
  "pendingCount": 2,
  "attendedCount": 0,
  "todayAppointmentCount": 0,
  "todayAppointments": [],
  "recentRequests": []
}
```

`pendingCount` cuenta solicitudes del área en los tres estados no terminales; `attendedCount` cuenta las `Atendida`. `todayAppointmentCount` cuenta citas `active` del profesional con inicio en el día local de Lima. `todayAppointments` contiene como máximo las primeras cinco, ordenadas por inicio/ID, con el esquema de cita anterior. `recentRequests` contiene como máximo las cinco últimas solicitudes del área, ordenadas por creación/ID descendentes, con el esquema de detalle. Los totales cuentan todos los registros autorizados; las listas del panel son resúmenes, y las vistas paginadas permiten consultar el resto. Sin datos, los conteos son cero y los arrays vacíos.

## Contrato interno del modelo (no expuesto como API pública)

El backend decide la consulta permitida y recupera los datos autorizados antes de invocar Workers AI. Prepara un mapa de hechos con referencias efímeras, por ejemplo `f1`, y valores JSON comprobados. La única salida aceptada del modelo tiene esta forma:

```json
{
  "intent": "requests",
  "facts": [{ "ref": "f1", "value": { "status": "En revisión" } }]
}
```

`intent` admite `services`, `requests`, `appointments` o `summary` y debe coincidir con la consulta que el backend autorizó. `facts` contiene de 1 a 20 referencias únicas del contexto enviado. Cada entrada tiene exactamente `ref` y `value`; `value` debe coincidir estructuralmente con el hecho recuperado, sin campos añadidos, valores alterados ni referencias desconocidas. Se rechazan campos extra, texto libre, comandos, URLs de herramientas o instrucciones de escritura. El modelo no ejecuta herramientas ni selecciona permisos o consultas SQL.

El servidor vuelve a comprobar autorización y vigencia de los hechos antes de responder, para excluir solicitudes derivadas durante la inferencia. Las plantillas en español construyen la respuesta visible usando exclusivamente valores vigentes del servidor: fechas, estados, cantidades y nombres nunca se copian sin comprobar del modelo. Cualquier salida inválida, contexto que cambió, ausencia de hechos o error produce un fallback determinista sin datos privados y `source: "fallback"`. Una respuesta construida con hechos válidos usa `source: "available-data"`. La respuesta pública sigue siendo únicamente `{ "answer": "...", "source": "available-data" | "fallback" }`.

Las pruebas del doble de IA deben incluir referencias ajenas, hechos inventados, fechas/estados/cantidades alterados, JSON mal formado e instrucciones de modificar registros; el resultado esperado es fallback, cero escrituras y ninguna exposición del contenido inválido.
