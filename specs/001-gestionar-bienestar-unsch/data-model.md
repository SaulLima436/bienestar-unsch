# Modelo de datos: Bienestar UNSCH v1.0

Fuente de verdad: [spec.md](spec.md). D1 es la única base. Todas las cuentas, motivos y citas de la demostración son ficticios. Fechas guardadas en UTC y presentadas en la zona de Ayacucho (`America/Lima`).

## Entidades y relaciones

| Tabla | Campos principales | Relaciones y reglas |
|---|---|---|
| `areas` | `id` PK, `name` único, `enabled` | Solo áreas habilitadas reciben derivaciones. |
| `users` | `id` PK, `email` único, `display_name`, `role` (`student`/`professional`), `area_id` nullable, `password_hash`, `created_at` | Estudiante sin área; profesional con `area_id` FK obligatoria. Cuentas preasignadas, sin registro público. |
| `services` | `id` PK, `slug` único, `name`, `short_description`, `requirements`, `area_id` FK, `demo_label` | Exactamente las tres entradas del catálogo; requisitos ficticios visibles. |
| `requests` | `id` PK, `student_id` FK, `service_id` FK, `current_area_id` FK, `reason`, `status`, `created_at`, `updated_at`, `attended_at` nullable | Titular desde sesión; área inicial desde servicio. `attended_at` es la fecha del cierre administrativo; no se guardan notas clínicas. |
| `appointments` | `id` PK, `request_id` FK, `professional_id` FK, `starts_at`, `place`, `status` (`active`/`cancelled`/`closed`), `cancelled_at` nullable, `closed_at` nullable, `created_at` | Intervalo fijo de 30 minutos; máximo una cita activa por solicitud. Solo la activa genera pase. `closed` expresa cierre administrativo, no asistencia física. |
| `sessions` | `id` PK, `token_hash` único, `user_id` FK, `expires_at`, `created_at` | Cookie contiene token aleatorio; la base conserva solo su hash. Cierre de sesión elimina o invalida la sesión. |

Los roles no requieren tablas `students` y `professionals`: `users.role` y `users.area_id` cubren sus diferencias. Tampoco se necesita tabla `attentions`: el historial de atenciones es la consulta de `requests` con estado `Atendida` y fecha `attended_at`, filtrada por `current_area_id`. No se exponen historiales de estados, derivaciones ni citas canceladas como módulos, porque `spec.md` solo requiere estado actual, transferencia y citas vigentes.

## Reglas de integridad

- `users`: correo normalizado y único; `role` limitado a dos valores. Regla de consistencia: `area_id IS NULL` si es estudiante y `area_id IS NOT NULL` si es profesional.
- `services`: tres servicios de demostración con identificadores estables; el servidor no acepta un cuarto `slug` al crear solicitudes. La publicación de requisitos reales exige verificación institucional futura.
- `requests`: `reason` obligatorio de 1–500 puntos de código Unicode tras recortar espacios; `status` limitado a `Solicitada`, `En revisión`, `En atención` y `Atendida`. `attended_at` solo se establece al entrar en `Atendida`.
- `appointments`: `starts_at` futuro en el momento de creación y `place` obligatorio de 1–200 puntos de código Unicode tras recortar espacios. Un trigger de inserción comprueba atómicamente que `professional_id` pertenece al área actual de la solicitud y que esta sigue en `En revisión` o `En atención`; usa la identidad ya autenticada por el servidor. Una restricción única parcial impide dos filas `active` para el mismo `request_id`. El trigger también impide intervalos activos superpuestos `[starts_at, starts_at + 30 min)` del mismo profesional, aun con peticiones concurrentes. Solo `active` bloquea la agenda y produce pase vigente.
- Claves foráneas, índices sobre `requests(student_id, created_at)`, `requests(current_area_id, status)`, `appointments(professional_id, starts_at)` y `sessions(token_hash)` permiten las consultas autorizadas. No se borran solicitudes atendidas durante la demostración.
- Todas las operaciones privadas se filtran por identidad de sesión en el servidor: solicitudes de un estudiante por `student_id`, Mesa DBU e historial por `current_area_id`, agenda por `professional_id`. El ID recibido por ruta nunca sustituye estos filtros.
- IDs: strings de 1–64 caracteres ASCII alfanuméricos, guion o guion bajo. Fechas UTC serializadas como `YYYY-MM-DDTHH:mm:ss.sssZ`. La paginación usa 20 registros por defecto y máximo 50, con cursor base64url de tupla fecha/ID según `contracts/api.md`; nunca sustituye los filtros de autorización. El mensaje de chat admite 1–1.000 puntos de código Unicode tras recorte y no requiere una tabla de conversaciones. `chat_rate_limits` guarda por usuario el inicio de ventana y el contador; la actualización es un UPSERT atómico, con máximo 10 mensajes válidos por ventana de 60 segundos.

## Ciclo de vida

```text
Solicitada → En revisión → En atención → Atendida
                    ↑             │
                    └─ derivación ─┘
```

- El estudiante crea la solicitud en `Solicitada`. Solo un profesional del área actual avanza un paso por vez. `Atendida` es terminal.
- Una derivación desde cualquier estado no finalizado a otra área habilitada cambia `current_area_id`, establece `En revisión` y cancela la cita activa, si existe. El área de origen pierde visibilidad inmediatamente.
- Solo `En revisión` y `En atención` admiten nueva cita; nunca si ya existe una activa. Una cancelada no bloquea el horario y deja de producir pase vigente.
- El cierre desde `En atención` establece `Atendida` y `attended_at`; cualquier cita `active` pasa automáticamente a `closed` con `closed_at` dentro de la misma operación. Una cita cerrada no bloquea horario ni produce pase vigente. El resultado administrativo consiste solo en estado y fecha; no confirma asistencia física.

## Consistencia de escrituras

- Crear solicitud: validar servicio y motivo, resolver área desde `services`, insertar con estado inicial en una sola operación.
- Cambiar estado o cerrar: actualización condicional por `id`, `current_area_id` y estado previo; cero filas actualizadas significa conflicto o falta de permiso, sin cambios secundarios. Un trigger cierra la cita `active` en la misma sentencia que pasa a `Atendida`.
- Crear cita: validar sesión, rol, fecha y campos; insertar con `professional_id` de la sesión. El trigger vuelve a verificar área y estado de la solicitud en el propio `INSERT`, además de unicidad y solapamiento. Así, si una derivación o cierre gana la carrera, el `INSERT` falla sin dejar cita activa. Traducir la infracción a `409` sin revelar datos ajenos.
- Derivar: validar destino distinto y habilitado; hacer un `UPDATE` condicional de área/estado. Un trigger posterior cancela la cita activa dentro de la misma sentencia. Si la precondición falla, cero filas cambian y el trigger no actúa. El destino ve la solicitud y puede programar otra cita.
- Consultar destinos: devolver desde `areas` solo las habilitadas cuyo `id` difiere del área de la sesión profesional; el servidor aplica el filtro.
- Si el INSERT de cita sucede primero, una derivación o cierre posterior puede completarse: la cita queda cancelada o cerrada, respectivamente. Si el UPDATE de derivación/cierre sucede primero, se rechaza la cita cuando área o estado ya no cumplen sus condiciones. Las pruebas comprueban ambos órdenes y el estado final; no exigen un error si ambas operaciones son válidas en secuencia.
- Tras una derivación, el detalle directo devuelve `404` al origen; listas, paneles, historial y chatbot excluyen la solicitud. Una lista autorizada conserva respuesta `200`, aunque resulte vacía.

## Migraciones y datos de demostración

1. `migrations/0001_initial.sql` (T006): seis tablas, FKs, verificaciones e índices, incluido el índice único parcial de cita `active` por solicitud. Es la única tarea que crea ese índice.
2. `migrations/0002_appointment_guards.sql` (T033): trigger de elegibilidad y solapamiento al insertar cita; reutiliza el índice de 0001.
3. `migrations/0003_derivation_cancel.sql` (T040): trigger de cancelación al derivar.
4. `migrations/0004_attention_close.sql` (T043): trigger de cierre al pasar a `Atendida`.
5. `migrations/0005_chat_rate_limit.sql` crea el contador persistente por usuario; cada migración aplicada es inmutable y todo cambio posterior usa un archivo nuevo con número creciente. El ejecutor aplica solo migraciones pendientes en orden, sin borrar la base ni repetir las aplicadas. Las pruebas comparan base nueva y actualización desde 0001, conservando los datos ficticios.
6. Semilla local: tres áreas correspondientes a los tres servicios y varias cuentas ficticias de ambos roles, solicitudes en distintos estados y citas de prueba. Los datos cumplen las restricciones finales. Cargar contraseñas derivadas desde un proceso local con valores fuera de Git; nunca incluir claves reales ni datos de estudiantes reales.
7. Validar primero con D1 local. El despliegue autorizado usa una base exclusiva `bienestar-unsch-db`, aplica 0001–0005 en orden y carga solo cuentas/registros ficticios. El ID remoto se mantiene en estado local ignorado por Git.
