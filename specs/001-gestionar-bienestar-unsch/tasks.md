---
description: "Tareas de implementación de Bienestar UNSCH v1.0"
---

# Tasks: Gestión de Bienestar UNSCH v1.0

**Fuentes**: [constitución](../../.specify/memory/constitution.md), [especificación](spec.md), [plan](plan.md), [investigación](research.md), [modelo](data-model.md), [validación](quickstart.md) y [contrato REST](contracts/api.md).

**Alcance**: demostración con cuentas y datos ficticios; solo tres servicios, dos roles y cuatro estados de solicitud. Los identificadores US1–US12 corresponden a las historias de `spec.md`. `[P]` indica tareas que pueden ejecutarse en paralelo una vez completadas sus dependencias. Cada tarea enumera los archivos que creará o modificará. Los casos de prueba de historia se escriben primero y se comprueba que fallan antes de implementar su comportamiento.

## Fase 1. Preparación del proyecto

**Meta**: proyecto local ejecutable, sin recursos remotos. **Dependencia**: ninguna.

- [x] T001 Crear `package.json`, `package-lock.json` y `tsconfig.json` con React, TypeScript, Vite, integración oficial de Cloudflare con Vite y scripts locales previstos en `quickstart.md`.
- [x] T002 Configurar entrada React y estructura inicial en `index.html`, `src/main.tsx`, `src/app/App.tsx` y `src/app/styles/base.css` (depende de T001).
- [x] T003 Configurar Worker, activos estáticos y bindings en `cloudflare.config.ts` y `vite.config.ts`, con `AI_MODE=simulated` por defecto para desarrollo/pruebas; no realizar llamadas remotas automáticas ni crear recursos. El modo real requiere `AI_MODE=real`, `AI_REAL_AUTHORIZED=true` y autorización previa; `npm test` siempre fuerza simulación (depende de T001).
- [x] T004 [P] Configurar Vitest y entorno de pruebas del Worker en `vitest.config.ts`, `tests/setup.ts` y `package.json`, con doble de Workers AI y bases D1 de prueba aisladas (depende de T001).
- [x] T005 [P] Crear carpetas previstas mediante archivos de entrada `src/app/api/client.ts`, `src/worker/index.ts` y `src/shared/types.ts`; revisar `.gitignore` para excluir secretos y estado local (depende de T001; no editar `package.json`).

## Fase 2. Fundamentos del sistema

**Meta**: persistencia, API y elementos comunes disponibles para las historias. **Dependencia**: T001–T005.

- [x] T006 Crear `migrations/0001_initial.sql` con las seis tablas, FKs e índices de `data-model.md`: `users.role` solo `student`/`professional`, estudiante con `area_id IS NULL`, profesional con `area_id IS NOT NULL`, `requests.status` solo `Solicitada`/`En revisión`/`En atención`/`Atendida`, `appointments.status` solo `active`/`cancelled`/`closed`. Esta tarea es la única responsable de crear el índice único parcial de cita `active` por solicitud. Incluir `attended_at`, `cancelled_at` y `closed_at` anulables, motivo de 1–500 y lugar de 1–200 puntos de código Unicode tras recorte; no modificar esta migración después de aplicada.
- [x] T007 Implementar migrador y semilla **local** en `scripts/migrate-local.ts` y `scripts/seed-local.ts`: aplicar solo archivos numerados pendientes en orden, sin modificar versiones aplicadas ni borrar datos. Crear tres áreas/servicios, cuentas ficticias, solicitudes en distintos estados y citas válidas; usar correos normalizados únicos, motivo 1–500, lugar 1–200 tras recorte y contraseñas derivadas de valores fuera de Git (depende de T006).
- [x] T008 [P] Crear validaciones compartidas en `src/shared/validation.ts` y tipos de respuestas en `src/shared/types.ts` según `contracts/api.md`: motivo 1–500, lugar 1–200, mensaje 1–1.000 puntos de código Unicode tras recorte; IDs y fechas UTC válidos; enums; campos obligatorios y sin extras; páginas de 20 por defecto y máximo 50; cursor base64url máximo 512 con versión/recurso/tupla válidos. No truncar (depende de T005).
- [x] T009 [P] Crear componentes compartidos de navegación, estados vacíos, errores, formulario y tarjetas en `src/app/components/Layout.tsx`, `src/app/components/EmptyState.tsx`, `src/app/components/ErrorNotice.tsx`, `src/app/components/FormField.tsx` y `src/app/components/StatusCard.tsx` (depende de T002).
- [x] T010 Crear en `src/worker/index.ts` el despacho `/api/*` y respuestas JSON `400/401/403/404/409`; `/api/ruta-inexistente` debe devolver JSON `404`, nunca HTML (depende de T005 y T008).
- [x] T011 Crear consultas preparadas y filtros base de D1 en `src/worker/data/queries.ts` para titular, área actual, cita `active` y paginación; ninguna consulta privada se autoriza por ID de ruta solamente (depende de T006).
- [x] T012 Crear en `src/app/api/client.ts` el cliente JSON del mismo origen, manejo uniforme de errores en español y sesión por cookie (depende de T010).

## Fase 3. Autenticación — US1 (P1)

**Meta**: acceso único con rol automático y permisos verificados por el servidor. **Criterio independiente**: las tres situaciones de aceptación de US1 pasan. **Trazabilidad**: FR-001, FR-002, SC-004.

- [x] T013 [P] [US1] Escribir pruebas de sesión en `tests/integration/api-flows.test.ts`: acceso de ambos roles; credenciales incorrectas de cuenta existente/inexistente → mismo `401 INVALID_CREDENTIALS` genérico; sesión vencida o revocada al cerrar → `401 AUTH_REQUIRED`, sin datos privados; acceso por rol incorrecto → rechazo (depende de T006, T010).
- [x] T014 [US1] Implementar autenticación con contraseña derivada con sal, token opaco aleatorio, solo `token_hash` en D1, expiración y cookie `HttpOnly`, `Secure` en HTTPS, `SameSite=Lax` en `src/worker/routes/session.ts` y `src/worker/data/sessions.ts`; devolver los códigos y mensajes de T013 (depende de T013).
- [x] T015 [US1] Implementar middleware de sesión, rol, titular, área y verificación de `Origin` en mutaciones en `src/worker/auth.ts`; el cliente no decide `role`, `userId` ni `areaId` (depende de T014).
- [x] T016 [US1] Crear acceso único y cierre de sesión en `src/app/pages/LoginPage.tsx` y `src/app/components/AccountMenu.tsx`, sin registro público ni selector de rol (depende de T014).
- [x] T017 [US1] Proteger navegación `/estudiante/*` y `/profesional/*` mediante `GET /api/me` en `src/app/App.tsx`; probar redirección y rechazo de acceso directo en `tests/ui/auth.test.tsx` (depende de T015 y T016).

## Fase 4. Portal del estudiante — US2, US3 y US4 (P1)

**Meta**: catálogo, solicitud y seguimiento propios. **Criterios independientes**: US2 muestra solo tres servicios y etiqueta ficticia; US3 registra con ID/área/estado o rechaza campos vacíos; US4 permite detalle propio, estado vacío y rechaza un ID ajeno. **Trazabilidad**: FR-003–FR-007, FR-024; SC-001, SC-002, SC-004.

- [x] T018 [P] [US2] Escribir pruebas de catálogo de tres servicios, requisitos y etiqueta de demostración en `tests/integration/api-flows.test.ts` y `tests/ui/services.test.tsx` (depende de T007 y T015).
- [x] T019 [US2] Implementar `GET /api/services` y vista estudiantil en `src/worker/routes/services.ts` y `src/app/pages/ServicesPage.tsx`; nunca agregar consulta médica ni otros servicios (depende de T018).
- [x] T020 [P] [US3] Escribir pruebas de creación en `tests/integration/api-flows.test.ts` y `tests/ui/request-form.test.tsx`: tres servicios, campos obligatorios, ID único, área y `Solicitada`; motivo vacío o 501 caracteres → `400` sin inserción, 500 → válido. Tras error de validación, la interfaz conserva servicio/motivo y permite corregirlos (depende de T007 y T015).
- [x] T021 [US3] Implementar creación de solicitud con `student_id` de sesión, `current_area_id` del servicio, `reason` recortado y no vacío, `status = Solicitada` y `attended_at = NULL` en `src/worker/routes/requests.ts` (depende de T020).
- [x] T022 [US3] Crear formulario común en `src/app/pages/NewRequestPage.tsx`, solo servicio y motivo ficticio de 1–500 caracteres obligatorios, conservando los campos tras error y mostrando mensajes de validación (depende de T021).
- [x] T023 [P] [US4] Escribir pruebas de lista/detalle/dashboard propios según los JSON completos de `contracts/api.md`, próxima cita futura activa o `null`, estado vacío y detalle ajeno `404` en `tests/integration/api-flows.test.ts` y `tests/ui/student-requests.test.tsx` (depende de T015).
- [x] T024 [US4] Implementar `GET /api/requests`, `GET /api/requests/{id}` y parte estudiantil de `GET /api/dashboard` con filtro `student_id` y paginación en `src/worker/routes/requests.ts` y `src/worker/routes/dashboard.ts` (depende de T021 y T023).
- [x] T025 [US4] Crear inicio, lista y detalle del estudiante en `src/app/pages/StudentHomePage.tsx`, `src/app/pages/StudentRequestsPage.tsx` y `src/app/pages/StudentRequestDetailPage.tsx` (depende de T024).

## Fase 5. Panel del profesional — US6 y US7 (P1)

**Meta**: Mesa DBU por área y avance de estados. **Criterios independientes**: US6 filtra dos áreas y muestra pendientes/citas del día/atendidas; US7 avanza paso a paso, refleja cambios al estudiante y rechaza salto o área ajena. **Trazabilidad**: FR-009, FR-010, FR-002; SC-003, SC-004.

- [x] T026 [P] [US6] Escribir pruebas de dashboard/lista profesional según los JSON completos del contrato, dos áreas, conteos y resúmenes de hasta cinco registros, detalle ajeno `404` y lista `200` autorizada/vacía en `tests/integration/api-flows.test.ts` (depende de T015 y T024).
- [x] T027 [US6] Implementar resumen y lista Mesa DBU filtrados por `current_area_id`, pendientes, citas del día `active` y atenciones `Atendida` en `src/worker/routes/dashboard.ts` y `src/worker/routes/requests.ts` (depende de T026).
- [x] T028 [US6] Crear panel inicial, Mesa DBU y detalle en `src/app/pages/ProfessionalHomePage.tsx`, `src/app/pages/ProfessionalDeskPage.tsx` y `src/app/pages/ProfessionalRequestDetailPage.tsx` (depende de T027).
- [x] T029 [P] [US7] Escribir pruebas de `PATCH /api/requests/{id}/status` para `Solicitada → En revisión → En atención`, reflejo estudiantil, salto inválido y área ajena en `tests/integration/api-flows.test.ts` (depende de T015 y T024).
- [x] T030 [US7] Implementar actualización condicional por ID, área actual y estado previo en `src/worker/domain/request-status.ts` y `src/worker/routes/request-status.ts`; cero filas no altera datos (depende de T029).
- [x] T031 [US7] Añadir acción de avance y error de conflicto a `src/app/pages/ProfessionalRequestDetailPage.tsx`; comprobar recorrido en `tests/ui/professional-status.test.tsx` (depende de T028 y T030).

## Fase 6. Citas y derivaciones — US8, US5, US9 y US10 (P2)

**Meta**: citas de 30 minutos, pase, transferencia y cierre administrativo. **Criterios independientes**: US8 acepta solo cita futura libre de solicitud elegible; US5 muestra solo pase propio activo; US9 transfiere y cancela en una operación; US10 cierra cita al finalizar y muestra historial por área sin afirmar asistencia física. **Trazabilidad**: FR-008, FR-011–FR-017; SC-003, SC-004, SC-005.

- [x] T032 [P] [US8] Escribir pruebas de cita en `En revisión`/`En atención`, fecha pasada, lugar vacío o de 201 caracteres rechazados, lugar de 200 aceptado, duplicidad, bloques superpuestos y adyacentes de 30 minutos y agenda profesional en `tests/integration/api-flows.test.ts` (depende de T030).
- [x] T033 [US8] Crear `migrations/0002_appointment_guards.sql` con trigger que comprueba área/estado atómicamente y rechaza solapamientos; reutilizar y verificar el índice único parcial creado solo por T006. Aplicar la nueva migración mediante el migrador local sin reescribir 0001 (depende de T007 y T032).
- [x] T034 [US8] Implementar `POST /api/requests/{id}/appointments` y agenda `GET /api/appointments` con `professional_id` de sesión, `starts_at` futuro, `place` no vacío, solo `active` y conflicto `409` sin datos ajenos en `src/worker/routes/appointments.ts` (depende de T033).
- [x] T035 [US8] Crear formulario de cita y agenda profesional en `src/app/components/AppointmentForm.tsx` y `src/app/pages/ProfessionalAgendaPage.tsx`; integrar con `src/app/pages/ProfessionalRequestDetailPage.tsx` (depende de T031 y T034).
- [x] T036 [P] [US5] Escribir pruebas de lista y pase propio, estado vacío, cita ajena y cita `cancelled`/`closed` sin pase en `tests/integration/api-flows.test.ts` y `tests/ui/student-appointments.test.tsx` (depende de T034).
- [x] T037 [US5] Implementar `GET /api/appointments` estudiantil y `GET /api/appointments/{id}/pass`, filtrados por titular y `status = active`, en `src/worker/routes/appointments.ts` y `src/worker/routes/passes.ts` (depende de T036).
- [x] T038 [US5] Crear lista y pase con servicio, fecha, hora y lugar en `src/app/pages/StudentAppointmentsPage.tsx` y `src/app/components/DigitalPass.tsx`, sin QR (depende de T037).
- [x] T039 [P] [US9] Escribir pruebas de destinos habilitados distintos al propio, estudiante `403`, transferencia y cancelación, seguimiento estudiantil y destino inválido → `400` en `tests/integration/api-flows.test.ts`. Origen: detalle `404`, lista `200` sin solicitud y exclusión en panel; T042/T056 completan la comprobación del historial (depende de T034).
- [x] T040 [US9] Crear `migrations/0003_derivation_cancel.sql` con trigger de cancelación de cita `active` al cambiar área; aplicarlo después de 0002 sin modificarla. Implementar consulta de destinos y derivación condicional en `src/worker/routes/derivations.ts`; destino distinto/habilitado, nueva área responsable y estado `En revisión` (depende de T033 y T039).
- [x] T041 [US9] Integrar selección de área destino y confirmación en `src/app/components/DerivationForm.tsx` y `src/app/pages/ProfessionalRequestDetailPage.tsx`; actualizar vista tras transferencia (depende de T035 y T040).
- [x] T042 [P] [US10] Escribir pruebas de paso `En atención → Atendida`, `attended_at`, cierre de cita, pase/agenda ausentes, historial por área (sin solicitudes transferidas fuera de ella) y prohibición de cambios posteriores en `tests/integration/api-flows.test.ts` (depende de T034 y T037).
- [x] T043 [US10] Crear `migrations/0004_attention_close.sql` con trigger que marca `closed` y `closed_at` al pasar a `Atendida`; aplicarlo después de 0003. Completar cambio de estado e historial en `src/worker/routes/request-status.ts` y `src/worker/routes/history.ts`. Resultado administrativo: solo estado y fecha, sin asistencia física verificada; no reescribir migraciones aplicadas (depende de T040 y T042).
- [x] T044 [US10] Crear historial de atenciones y acción de finalizar en `src/app/pages/ProfessionalHistoryPage.tsx` y `src/app/pages/ProfessionalRequestDetailPage.tsx` (depende de T041 y T043).

## Fase 7. Chatbot — US11 y US12 (P3)

**Meta**: consultas de solo lectura por rol. **Criterios independientes**: US11 responde con servicios y datos propios, desconoce datos ajenos y no diagnostica ni escribe; US12 responde con agenda/pendientes del área, excluye solicitudes derivadas y no modifica citas. **Trazabilidad**: FR-018–FR-021; SC-004, SC-008.

- [x] T045 [P] [US11] Escribir pruebas de IA simulada en `tests/integration/api-flows.test.ts`: consultas propias, ausencia, datos ajenos, diagnóstico y escritura; mensajes de 1.000 aceptados, 1.001/vacíos rechazados. Inyectar JSON inválido, referencias inventadas/ajenas, fechas/estados/cantidades alterados y órdenes de modificación → fallback seguro, cero escrituras y ninguna salida inválida visible; indisponibilidad → aviso sin bloquear otras funciones (depende de T037 y T043).
- [x] T046 [US11] Implementar consulta autorizada previa a inferencia y adaptador de Workers AI en `src/worker/ai/student-context.ts`, `src/worker/ai/answer.ts`, `src/worker/ai/provider.ts` y `src/worker/routes/chat.ts`. Usar el contrato interno `{ intent, facts: [{ ref, value }] }`, validar referencias/valores exactos, revalidar permisos/vigencia y construir texto desde plantillas del servidor. Rechazar comandos y salida inválida con fallback; ningún permiso ni escritura depende del modelo. Simulación por defecto y modo real solo según T003 (depende de T045).
- [x] T047 [US11] Crear widget compartido en `src/app/components/ChatWidget.tsx`, montarlo en `src/app/App.tsx` y probar apertura, envío autorizado y aviso de error desde estudiante en `tests/ui/chat-student.test.tsx`; el resto del portal sigue utilizable (depende de T017 y T046).
- [x] T048 [P] [US12] Escribir pruebas de IA simulada en `tests/integration/api-flows.test.ts`: agenda/pendientes/resumen autorizados, solicitud derivada fuera del área, datos ajenos, diagnóstico y cambio de cita. Salida inventada/alterada, referencia ajena, comando o indisponibilidad → fallback, cero escrituras; derivación durante inferencia → no revelar hechos ya no autorizados (depende de T027, T040 y T043).
- [x] T049 [US12] Implementar contexto profesional por área actual/agenda propia en `src/worker/ai/professional-context.ts` e integrar con `src/worker/routes/chat.ts`; reutilizar `src/app/components/ChatWidget.tsx`. Probar apertura, envío y fallback desde panel profesional en `tests/ui/chat-professional.test.tsx`, sin bloquear otras funciones (depende de T046, T047 y T048).

## Fase 8. Diseño y usabilidad

**Meta**: aplicar identidad UNSCH y verificar los dos portales en computadora y móvil. **Dependencia**: T017, T025, T028, T035, T038, T041, T044 y T049. **Trazabilidad**: FR-023, FR-024; SC-007, SC-001.

- [x] T050 Aplicar paleta, tipografía, contraste y textos breves en español a `src/app/styles/base.css` y `src/app/components/Layout.tsx`, manteniendo rutas y acciones ya definidas.
- [x] T051 Incorporar los originales existentes `assets/reference/escudo-unsch-referencia.jpg` y `assets/reference/logo-unsch-vertical.png` en `src/app/components/Layout.tsx` y `src/app/pages/LoginPage.tsx`, con proporción y texto alternativo; conservar también `assets/reference/logo-unsch-vertical.jpg` y `assets/reference/logo-unsch-vertical.ai` sin modificarlos (depende de T050).
- [x] T052 Revisar `src/app/pages/StudentHomePage.tsx` y `src/app/pages/ProfessionalHomePage.tsx` usando `assets/reference/referencia-interfaz.png` y los cuatro originales de marca inventariados en `plan.md`; conservar proporciones, composición clara e identidad institucional sin consulta médica, quinto estado ni Mesa DBU estudiantil (depende de T050 y T051).
- [x] T053 Ajustar navegación y formularios para móvil/escritorio, foco visible, etiquetas y botón flotante sin cubrir controles en `src/app/styles/base.css`, `src/app/components/Layout.tsx`, `src/app/components/FormField.tsx` y `src/app/components/ChatWidget.tsx`; verificar navegación, rótulos y marcas en `tests/ui/portal-navigation.test.tsx`, formularios en `tests/ui/auth.test.tsx` y `tests/ui/request-form.test.tsx`, y los recorridos en Chrome local a 1440 px y 390 px registrados en `docs/validation-local.md` (depende de T052).

## Fase 9. Pruebas y validación

**Meta**: ejecutar y registrar la verificación funcional del equipo, sin afirmar resultados antes de medir. **Dependencia**: T013–T053. **Trazabilidad**: todas las HU; SC-001–SC-008 y FR-022.

- [x] T054 [P] Ejecutar y completar pruebas unitarias de validaciones, estados e intervalos en `tests/unit/validation.test.ts` y `tests/unit/request-status.test.ts`; comprobar errores y datos vacíos.
- [x] T055 [P] Verificar contrato completo, esquemas JSON de detalle/dashboard, códigos `400/401/403/404/409`, campos/formatos/enums, límites 500/200/1.000 y máximo + 1, paginación 20/50, cursor inválido `400` y `/api/ruta-inexistente` JSON `404` en `tests/integration/api-flows.test.ts`.
- [x] T056 Verificar exhaustivamente la matriz de rutas REST para ambos roles, titular y las tres areas en `tests/integration/access-matrix.test.ts`: lecturas, listas, detalles, agenda, pase, historial, destinos, mutaciones y chatbot; comprobar titular/area ajena, codigos 403/404 y permisos en servidor. Mantener tambien sesiones vencidas/revocadas, Origin ausente/invalido y efectos nulos en `tests/integration/api-flows.test.ts` (depende de T013-T053).
- [x] T057 Probar en `tests/integration/api-flows.test.ts` doble reserva/solapamiento y ambos órdenes cita–derivación/cierre: derivar/cerrar primero rechaza cita inelegible; insertar primero permite ambas operaciones y deja cita cancelada/cerrada sin pase/agenda. En `tests/integration/migrations.test.ts`, comparar base nueva 0001–0005 y base con 0001/datos que recibe 0002–0005: mismos índices/triggers, datos conservados y reaplicación sin cambios de versiones ya aplicadas (depende de T007, T033, T040 y T043).
- [x] T058 [P] Ejecutar suite simulada y casos adversos en `tests/integration/api-flows.test.ts` y `tests/ui/chat-professional.test.tsx`; verificar además en `tests/integration/api-flows.test.ts` que configuración ausente/desconocida, modo real sin autorización local y `npm test` nunca invocan el servicio remoto. Registrar resultados reales; no inferir seguridad solo de mocks que responden correctamente (depende de T049).
- [x] T059 Realizar recorridos funcionales de ambos roles de `quickstart.md`, incluidos estados vacíos, errores, tres servicios, citas y derivaciones; registrar casos aprobados/fallidos de SC-001–SC-008 en `docs/validation-local.md` (depende de T054–T058).
- [x] T060 Verificar persistencia tras detener y reiniciar D1 local con cuentas, solicitudes, citas y atenciones ficticias; registrar evidencia de SC-006 en `docs/validation-local.md` (depende de T059).
- [x] T061 Ejecutar `npm test` y `npm run build`, comprobar vistas de computadora y móvil y registrar resultados reales y pendientes en `docs/validation-local.md`; si se organiza una evaluación externa de usabilidad, documentar aparte cantidad real de participantes, tareas, tiempos y resultados sin presumir muestra (depende de T059 y T060).

## Fase 10. Preparación del despliegue

**Meta**: dejar un paquete revisable. Esta fase no ejecuta despliegue, migraciones remotas, creación de recursos ni publicación. **Dependencia**: T061.

- [x] T062 Revisar bindings, rutas de activos, variables y separación local/remota en `cloudflare.config.ts`, `vite.config.ts` y `docs/deployment-readiness.md`; excluir secretos y datos personales reales.
- [ ] T063 Integrar y probar Workers AI real con datos ficticios para ambos roles, comprobar aislamiento, salida estructurada y fallback, documentar evidencia en `docs/validation-deployment.md`; la simulación local continúa por defecto. Autorizado el 2026-12-11 bajo cuota gratuita (depende de T069).
- [x] T064 Preparar `README.md` y revisar `.gitignore` para un futuro repositorio GitHub: instrucciones locales, enlaces a especificación/pruebas y ausencia de credenciales; no configurar remoto ni publicar (depende de T061).
- [x] T065 Preparar en `docs/deployment-readiness.md` la revisión de la secuencia completa `migrations/0001_initial.sql`, `migrations/0002_appointment_guards.sql`, `migrations/0003_derivation_cancel.sql`, `migrations/0004_attention_close.sql` y del despliegue según `quickstart.md` (depende de T062 y T064). La preparación puede completarse con T063 pendiente; cualquier ejecución remota requiere autorización posterior y resultados satisfactorios de T061 y T063. No editar simultáneamente el documento con T063.

## Ajuste visual posterior a la implementación

- [x] T066 Refinar la presentación de FR-023/SC-007 para US1–US12 en `src/app/styles/redesign.css`, `src/app/components/Icon.tsx`, `src/app/components/Layout.tsx`, `src/app/components/ChatWidget.tsx` y las páginas de ambos roles. Revisar login, navegación, catálogo, trámites, citas, Mesa DBU, detalle y asistente a 1440 px y 390 px; actualizar las pruebas UI afectadas, ejecutar `npm test`, `npm run typecheck` y `npm run build`, y registrar resultados en `docs/validation-local.md`. Depende de T053 y T061; no modifica Worker, D1 ni contratos.

## Límite del chatbot y ejecución remota autorizada

- [x] T067 Especificar y probar límite de 10 mensajes válidos por usuario cada 60 segundos, independencia entre cuentas, `429 RATE_LIMITED`, `Retry-After: 60` y reinicio de ventana en `tests/integration/api-flows.test.ts` y `tests/integration/migrations.test.ts`; documentar contrato, regla y tabla persistente en `spec.md`, `contracts/api.md` y `data-model.md` (depende de T049).
- [x] T068 Implementar el contador atómico D1 y `migrations/0005_chat_rate_limit.sql` en `src/worker/data/chat-rate-limit.ts` y `src/worker/routes/chat.ts`; mantener el límite de 1.000 caracteres y no invocar Workers AI cuando se exceda. Actualizar `plan.md`, `research.md`, `quickstart.md` (depende de T067).
- [x] T069 Aplicar migraciones 0001–0005 a la D1 exclusiva `bienestar-unsch-db`, cargar cuentas/registros ficticios con contraseña distinta a la local y enlazar los bindings del Worker `bienestar-unsch` sin alterar el entorno local; documentar bindings sin secretos en `docs/validation-deployment.md` (depende de T061 y T068).
- [x] T071 Desplegar Worker y Static Assets sobre recursos exclusivos, configurar `workers.dev`, verificar HTTPS y confirmar lectura/escritura de sesión D1 y acceso por rol; registrar evidencia real en `docs/validation-deployment.md` (depende de T069; el despliegue inmediato autorizado se realizó mientras T063 queda pendiente).
- [ ] T072 Ejecutar pruebas funcionales y de seguridad desde la URL pública en escritorio y móvil; verificar sesiones, permisos, solicitudes, citas, pases, derivación, cierre, persistencia y chatbot para ambos roles. Registrar resultados observados en `docs/validation-deployment.md` (depende de T071).
- [x] T073 [US1] Sincronizar el rol visible con `/api/me` cuando una operación devuelve `403 FORBIDDEN`, redirigir al portal del rol vigente y cubrir el cambio de sesión entre pestañas en `src/app/api/client.ts`, `src/app/App.tsx` y `tests/ui/session-sync.test.tsx`; conservar la autorización del servidor. Criterio: tras cambiar de cuenta en otra pestaña, un rechazo actualiza la identidad y no deja al estudiante en un formulario inaccesible.
- [x] T074 Crear el repositorio GitHub privado autorizado, confirmar que credenciales y estado local están excluidos, y publicar la rama `main` con el código y documentos actuales. Evidencia: URL del repositorio y commit remoto verificado.

## Dependencias y orden de ejecución

```text
F1 (T001–T005) → F2 (T006–T012) → US1 (T013–T017)
US1 → US2 (T018–T019), US3 (T020–T022), US4 (T023–T025), US6 (T026–T028), US7 (T029–T031)
US3 → US4; US4 → US6; US4 + US6 → US7
US7 → US8 (T032–T035) → US5 (T036–T038), US9 (T039–T041)
US8 + US9 → US10 (T042–T044)
US5 + US10 → US11 (T045–T047)
US6 + US9 + US10 + US11 → US12 (T048–T049)
Historias completas → F8 (T050–T053) → F9 (T054–T061) → F10 (T062–T065)
```

Las dependencias de fase son acumulativas: F2 requiere F1 completa; F3 requiere F2 completa. El grafo de historias muestra dependencias de finalización; las pruebas marcadas `[P]` pueden prepararse antes, tras sus prerequisitos explícitos. T033, T040 y T043 crean archivos distintos, pero las migraciones se aplican estrictamente 0001 → 0002 → 0003 → 0004. Ninguna tarea posterior reescribe una versión aplicada.

Ediciones compartidas que deben ser secuenciales: `requests.ts` T021 → T024 → T027; `ProfessionalRequestDetailPage.tsx` T028 → T031 → T035 → T041 → T044; `appointments.ts` T034 → T037; `request-status.ts` T030 → T043; `chat.ts` T046 → T049; `App.tsx` T002 → T017 → T047; `Layout.tsx` T009 → T050 → T051 → T053. T047 → T049 garantiza disponibilidad del widget compartido. T062, T063 y T065 no editan `docs/deployment-readiness.md` simultáneamente; si T063 espera autorización, puede prepararse T065 y luego registrar T063 sin sobrescribirlo.

Ejemplos de paralelismo, solo para tareas que no comparten archivos: US2/US3/US4 T018/T020/T023; US6/US7 T026/T029; US5/US9 T036/T039; después de T037, US9/US10 pueden preparar T039/T042 si aún están pendientes; US11/US12 T045/T048. US1 y US8 no necesitan paralelismo interno: sus implementaciones esperan las pruebas T013 y T032. T004/T005 y T008/T009 también son independientes tras sus prerrequisitos. T054/T055/T056/T058 pueden ejecutarse en paralelo sobre bases de prueba aisladas, después de completar la implementación.

## Trazabilidad y pruebas independientes

| Historia y prioridad | Tareas de historia | FR | Criterio verificable independiente | SC |
|---|---|---|---|---|
| US1 P1 | T013–T017 | FR-001–002 | Dos roles desde el mismo acceso; cierre y rechazo de sesión inválida | SC-004 |
| US2 P1 | T018–T019 | FR-004, FR-024 | Tres servicios, requisitos y etiqueta ficticia | SC-001 |
| US3 P1 | T020–T022 | FR-005–006 | ID/área/estado inicial; vacío no inserta | SC-002 |
| US4 P1 | T023–T025 | FR-003, FR-007 | Inicio, lista/detalle propio, vacío y ajeno `404` | SC-004 |
| US6 P1 | T026–T028 | FR-009, FR-002 | Mesa y resumen solo del área actual | SC-004 |
| US7 P1 | T029–T031 | FR-010 | Avance secuencial visible; salto y ajeno rechazados | SC-003 |
| US8 P2 | T032–T035 | FR-011–012 | Cita futura elegible de 30 minutos; conflictos rechazados | SC-005 |
| US5 P2 | T036–T038 | FR-007–008, FR-012 | Lista/pase propios activos; vacío y cerrada sin pase | SC-005, SC-004 |
| US9 P2 | T039–T041 | FR-013–014 | Destinos filtrados, transferencia y cancelación atómica | SC-005, SC-004 |
| US10 P2 | T042–T044 | FR-015–017 | `Atendida` cierra cita; historial solo de área y sin asistencia verificada | SC-003, SC-005 |
| US11 P3 | T045–T047 | FR-018–021 | Chat estudiantil autorizado, sin invención, diagnóstico ni escritura | SC-008, SC-004 |
| US12 P3 | T048–T049 | FR-018–021 | Chat profesional de área, sin acceso tras derivación ni escritura | SC-008, SC-004 |

SC-006 se verifica en T060; SC-007 en T053/T061. La prueba real de Workers AI de T063 es separada de SC-008 y requiere autorización. Las pruebas de usabilidad externas son opcionales y se reportan por separado de la verificación funcional del equipo.

Los 24 FR quedan cubiertos: FR-001–FR-021 en la tabla de historias; FR-022 por T006/T007 y T060; FR-023 por T009/T050–T053 y T061; FR-024 por T007/T019/T022 y T018/T020/T059. SC-001 se prueba en T018, SC-002 en T020, SC-003 en T029/T042, SC-004 en T056, SC-005 en T032/T036/T039/T042/T057, SC-006 en T060, SC-007 en T053/T061 y SC-008 en T045/T048/T058. Los resultados comprobados por el equipo y los aspectos pendientes se registran en `docs/validation-local.md`; no representan resultados de usabilidad externa. La prueba real de Workers AI sigue pendiente en T063.

## Estrategia de entrega

Primero completar F1 y F2. El primer incremento verificable es US1 (acceso y permisos); el recorrido central P1 se completa con US2, US3, US4, US6 y US7. Continuar con las historias P2 de citas, derivación y cierre y después con P3 del chatbot. Validar cada historia contra su prueba independiente antes de avanzar. F8 y F9 consolidan interfaz y resultados; F10 deja preparada la revisión previa a cualquier acción remota autorizada.
