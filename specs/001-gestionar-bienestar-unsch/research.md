# Investigación técnica: Bienestar UNSCH v1.0

Fecha: 2026-12-11. Alcance: decisiones para `spec.md`; no se crearon recursos ni se hicieron llamadas a Workers AI.

## 1. Proyecto Cloudflare y desarrollo local

**Decision**: Un proyecto con `cf`, Vite y la integración oficial de Cloudflare; `cloudflare.config.ts` declarará el Worker y sus bindings cuando empiece la implementación. Fijar versiones compatibles en el lockfile.

**Rationale**: El repositorio no contiene configuración Cloudflare existente. La [guía oficial de `cf`](https://developers.cloudflare.com/cf/get-started/first-worker/) usa `cf init`, `cf dev`, `cf build` y configuración TypeScript para proyectos nuevos. Desarrollo local y despliegue comparten configuración.

**Alternatives considered**: Wrangler es compatible, pero iniciar ambos CLI agregaría configuración y comandos duplicados. No se usará `cf migrate` porque no existe proyecto Wrangler previo.

## 2. Frontend y API del mismo origen

**Decision**: React/TypeScript con Vite y CSS; el Worker sirve activos estáticos y atiende `/api/*`. El enrutamiento de la aplicación usa fallback solo fuera de `/api/*`.

**Rationale**: [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) y su [enrutamiento](https://developers.cloudflare.com/workers/static-assets/routing/) permiten una aplicación de página única y API del mismo origen, evitando CORS y un segundo despliegue. Probar que `/api/ruta-inexistente` devuelve JSON 404 y no HTML.

**Alternatives considered**: Frontend y API separados añaden orígenes, configuración y superficie de error sin beneficio para la demostración.

## 3. Datos y migraciones

**Decision**: D1 como única base relacional, migraciones SQL versionadas e inmutables tras aplicación, consultas preparadas con parámetros y datos semilla ficticios locales. Secuencia: 0001 tablas/índices (incluido el único índice parcial de cita activa), 0002 elegibilidad/solapamiento, 0003 cancelación por derivación, 0004 cierre administrativo y 0005 límite de chatbot. El límite persistente por usuario es 10 mensajes válidos por 60 segundos, actualizado mediante UPSERT atómico. Probar base nueva y actualización de una existente sin pérdida de datos.

**Rationale**: D1 mantiene los datos entre reinicios locales y remotos; [`cf d1 migrations apply <DB_ID> --local`](https://developers.cloudflare.com/d1/reference/migrations/) aplica cambios a la base local separada. Las [consultas preparadas](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) evitan concatenar entradas al SQL. El despliegue autorizado usa una D1 exclusiva y migraciones secuenciales sin modificar recursos previos.

**Alternatives considered**: KV o almacenamiento del navegador no dan las relaciones y reglas de cita necesarias; un ORM añadiría dependencia para seis tablas pequeñas.

## 4. Reglas atómicas de citas y derivación

**Decision**: Reforzar los controles de negocio en D1: índice único parcial para una cita vigente por solicitud; trigger de inserción que comprueba área actual, estado permitido y solapamiento de intervalos para el profesional; y actualizaciones condicionadas por estado/área. Un trigger posterior a la derivación cancela la cita activa y otro, al pasar a `Atendida`, la cierra dentro de la misma sentencia atómica.

**Rationale**: Consultar área, estado o disponibilidad y luego insertar permite carreras entre peticiones. [D1 permite cambios condicionales y triggers de SQLite](https://developers.cloudflare.com/d1/sql-api/sql-statements/). El trigger del `INSERT` observa la solicitud al escribir; si la derivación o el cierre se completó antes, rechaza la cita. Los triggers de cancelación y cierre solo actúan si su `UPDATE` correspondiente se ejecuta. `cancelled` y `closed` no generan pase vigente ni bloquean agenda; `closed` no prueba asistencia física.

Si la cita se inserta primero, ambas operaciones pueden tener éxito: la transferencia o finalización posterior cancela o cierra esa cita. La prueba valida los dos órdenes y la consistencia final, sin exigir que siempre falle una operación.

**Alternatives considered**: Bloques de inicio obligatoriamente alineados simplificarían un índice único, pero añadirían una restricción no aprobada en la especificación. Un coordinador externo contradice D1 como única base y la simplicidad requerida.

## 5. Sesiones y contraseñas

**Decision**: Cuentas ficticias preasignadas con contraseñas derivadas con sal y algoritmo resistente a intentos; token de sesión aleatorio, opaco, con hash en D1 y cookie `HttpOnly`, `Secure` en HTTPS y `SameSite=Lax`. Validar `Origin` y permisos en cada ruta mutable.

**Rationale**: Evita contraseñas en claro, impide que el cliente elija rol y permite revocación al cerrar sesión. Datos y secretos de semilla se suministrarán localmente fuera de Git. [Cloudflare recomienda secretos para valores sensibles](https://developers.cloudflare.com/workers/configuration/secrets/).

**Alternatives considered**: Rol enviado por el cliente y sesión solo en memoria no cumplen FR-001/002 ni la persistencia de usuarios. Un proveedor de identidad externo es innecesario para cuentas de demostración.

## 6. Workers AI con respuestas controladas

**Decision**: Un binding de Workers AI solo en el servidor. Recuperar datos autorizados antes de invocar el modelo; admitir únicamente `{ intent, facts: [{ ref, value }] }` según el contrato interno de `contracts/api.md`. Verificar referencias y coincidencia estructural de valores, rechazar texto libre/instrucciones, comprobar permisos actuales y construir la respuesta desde plantillas del servidor. Fechas, estados, cantidades y demás valores proceden de datos comprobados. Datos ausentes, salida inválida o falla → fallback determinista. Las pruebas inyectan referencias ajenas, hechos inventados, valores alterados e intentos de escritura.

`npm run dev` y `npm test` usan `AI_MODE=simulated` por defecto; la suite automática fuerza simulación aunque el entorno solicite modo real. La inferencia real exige autorización previa registrada, `AI_MODE=real` y `AI_REAL_AUTHORIZED=true` explícitos. Un modo ausente/desconocido no realiza llamadas remotas. Antes del despliegue se realiza la prueba real autorizada con datos ficticios y luego se restablece simulación.

**Rationale**: El modelo no decide permisos ni ejecuta escrituras. La [documentación de bindings de Workers AI](https://developers.cloudflare.com/workers-ai/configuration/bindings/) indica que la inferencia de desarrollo local se ejecuta remotamente y puede consumir cuota; por eso no forma parte de los tests automatizados locales. La prueba real separada comprobará el binding, los límites de respuesta y el aislamiento de permisos antes del despliegue.

**Alternatives considered**: Enviar todos los registros al modelo o confiar solo en instrucciones de prompt expondría datos y no garantizaría FR-020/021. Una búsqueda vectorial es innecesaria para tres servicios y datos estructurados.

## 7. Pruebas y límites de alcance

**Decision**: Vitest para reglas puras y componentes, pruebas del Worker con entorno Cloudflare y D1 local, dobles de Workers AI, más recorridos funcionales del equipo en escritorio y móvil. Si se organiza una evaluación de usabilidad con participantes externos, registrar cantidad real, tareas y resultados por separado; no asumir disponibilidad de participantes. La identidad visual se basa en la captura y los originales de marca disponibles, sin copiar funciones fuera de `spec.md`.

**Rationale**: La [integración de Vitest para Workers](https://developers.cloudflare.com/workers/testing/vitest-integration/) ejercita bindings y comportamiento del runtime. Las decisiones de duración, una cita vigente, cancelación por derivación y cierre al finalizar necesitan pruebas de concurrencia y persistencia. Las pruebas del equipo verifican función; una prueba con usuarios externos mediría usabilidad.

**Alternatives considered**: Solo pruebas de componentes no verifican autorización, transacciones ni D1. La IA real no se incorpora a la suite automática porque sus resultados varían y puede consumir cuota.

## 8. Recursos visuales y repositorio

**Decision**: Conservar los originales verificados en `assets/reference/`: `escudo-unsch-referencia.jpg`, `logo-unsch-vertical.png`, `logo-unsch-vertical.jpg` y `logo-unsch-vertical.ai`. La captura también está disponible físicamente en `assets/reference/referencia-interfaz.png` y se usa como referencia de composición sin copiar funciones excluidas. El repositorio Git se inicializó localmente en `main` y excluye secretos, salidas y datos locales mediante `.gitignore`; no hay remoto configurado.

**Rationale**: Los cuatro archivos de marca se copiaron conservando sus bytes y se comprobaron con SHA-256 frente a sus orígenes. La captura disponible permite verificar el diseño aprobado; se mantienen las proporciones de las marcas y el alcance de tres servicios y cuatro estados.

## 9. Límites y respuestas verificables

**Decision**: Tras recorte, motivo de 1–500, lugar de 1–200 y mensaje de 1–1.000 puntos de código Unicode; no truncar. Paginación de 20 por defecto y máximo 50; cursor base64url de versión, recurso y tupla fecha/ID, máximo 512 caracteres, sin autoridad sobre permisos. El contrato define esquemas completos de detalle/dashboard y sus listas resumidas de hasta cinco elementos. Credenciales incorrectas → `401` genérico; sesión vencida/revocada → `401`; Origin inválido/ausente en POST/PATCH/DELETE → `403`. Tras derivación: detalle ajeno `404`, lista autorizada `200` aunque esté vacía, y filtros equivalentes en panel, historial y chat.

**Rationale**: Estos límites mantienen breves las entradas de la demostración y permiten pruebas de frontera inequívocas. Los filtros se reaplican al consultar cada página; un cursor nunca amplía el acceso. El formato íntegro está en `contracts/api.md` y es compartido por cliente, servidor y pruebas.

## Decisiones de alcance aplicadas

- Solo dos roles y tres servicios; sin atención médica ni otros servicios de la captura.
- Cuatro estados oficiales de `spec.md`; no se incorpora un quinto estado visual.
- Un formulario común, citas de 30 minutos, una cita vigente por solicitud y cancelación al derivar.
- No se crea pantalla de historial de citas ni módulos de notificación, QR, diagnóstico o administración. El historial requerido es el de atenciones finalizadas del área profesional.
- No quedan marcas `NEEDS CLARIFICATION` para este plan. La selección exacta del modelo de Workers AI y las versiones de paquetes se fijarán al implementar y probar compatibilidad, sin alterar el comportamiento contratado.


## Preflight de Workers AI (2026-12-11)

El modelo previo @cf/meta/llama-3.1-8b-instruct fue retirado del catalogo. Para la futura integracion real se selecciona @cf/google/gemma-4-26b-a4b-it: la documentacion oficial vigente lo incluye en Workers AI y declara soporte multilingue de mas de 35 idiomas; la asignacion sin costo permite hasta 10,000 Neurons al dia y al superarla las inferencias fallan en lugar de cobrar, sujeto a que la cuenta permanezca en Workers Free. No se probara inferencia real sin confirmar el plan y cuota de la cuenta autenticada. La prueba de contrato local usa un doble del binding y no llama a Cloudflare.
