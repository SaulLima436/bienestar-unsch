# Resultados de validación local

Fecha de ejecución: 2026-12-11. Datos y cuentas usados: ficticios.

## Revisión visual posterior (T066, 2026-12-11)

- Se revisaron en Chrome local, a 1440 × 900 px y 390 × 844 px, el acceso, las cinco rutas principales y el detalle de solicitud del estudiante, las cuatro rutas principales y el detalle del profesional, y el asistente abierto en ambos roles. En todas las rutas revisadas se comprobó ausencia de desbordamiento horizontal. El login mostró un único escudo con su proporción original, la navegación indicó el módulo activo y los formularios y acciones permanecieron visibles.
- La Mesa DBU se presentó como tabla en escritorio y como filas apiladas en móvil. El detalle profesional mostró los cuatro estados, cita y derivación por separado. El chatbot simulado respondió a una consulta ficticia de cada rol con mensajes diferenciados. La revisión visual no sustituye una evaluación externa de usabilidad ni amplía la afirmación de cobertura exhaustiva de SC-004.
- Tras el ajuste de sincronización de sesión (T073), `npm test` aprobó 49 pruebas en 14 archivos; `npm run typecheck` terminó sin errores y `npm run build` compiló correctamente Worker y activos del cliente. La prueba local confirma que una respuesta `403 FORBIDDEN` refresca `/api/me` y cambia al portal del rol vigente.

## Comprobaciones ejecutadas

| Comprobación | Resultado observado |
|---|---|
| `npm test` | Aprobado en esta ejecución: 14 archivos, 49 pruebas. Incluye matriz REST SC-004 y sincronización de sesión ante cambio entre pestañas. |
| `npm run typecheck` | Aprobado: `tsc --noEmit`, sin errores. |
| `npm run build` | Aprobado: compilación del Worker y los activos estáticos con `cf build`. No despliega. |
| Inicio local por `npm run dev` | Aprobado: `http://localhost:5173`, sin proxy a bindings remotos. |
| Acceso en Worker local | Aprobado para cuenta estudiantil y profesional; se identificó automáticamente cada rol y el profesional quedó limitado al área Comedor. |
| Persistencia D1 tras reinicio | Aprobada en la comprobación ejecutada: una solicitud ficticia creada por REST siguió disponible; también se consultaron solicitudes, una cita vigente y el historial atendido tras detener y reiniciar el servidor local. |
| Recorridos en navegador local | Aprobados en Chrome local: estudiante consultó catálogo, creó y siguió solicitud, consultó citas y usó chat; profesionales avanzaron estado, programaron cita, derivaron con cancelación, recibieron la solicitud en el área destino, programaron una nueva cita y cerraron otra atención con historial. |
| Adaptación escritorio/móvil | Aprobada para portales y acciones principales en 1440 px y 390 px; no se detectó desbordamiento horizontal y se completaron los recorridos móviles de estudiante y profesional. |
| Workers AI | Solo simulación. Las pruebas automatizadas verifican respuestas autorizadas, rechazos y que no se invoque el binding en configuraciones no autorizadas. No se hizo inferencia real. |

La integración de pruebas usa SQLite local mediante el adaptador D1 de pruebas; además, el smoke test usó el Worker de desarrollo con D1 local persistente. Ninguno de estos resultados representa un despliegue Cloudflare.

## Criterios de éxito

Estos son resultados funcionales del equipo para los casos probados; no son una evaluación externa de usabilidad.

| Criterio | Estado |
|---|---|
| SC-001: catálogo con solo tres servicios ficticios | Verificado en pruebas API e interfaz. |
| SC-002: registro válido e inválido de solicitudes | Verificado en casos automatizados de creación y límites. |
| SC-003: transiciones y cierre administrativo | Verificado en casos automatizados, incluidos cierre de cita e historial. |
| SC-004: separacion de acceso | Verificado: matriz automatizada sobre cuentas estudiante/profesional, las tres areas y lecturas/escrituras de cada ruta REST; titular y area ajena reciben solo el acceso permitido o 404/403. Chat se prueba aparte contra datos ajenos y mutaciones. |
| SC-005: citas, conflictos, derivación y cierre | Verificado en casos automatizados de bloques, transferencias, carreras de operación y pase. |
| SC-006: persistencia tras reinicio | Verificada en la comprobación local descrita arriba con registros ficticios. |
| SC-007: recorridos completos en computadora y móvil | Verificado por el equipo en Chrome local a 1440 px y 390 px con recorridos de los dos roles. No se midió usabilidad con participantes externos. |
| SC-008: chatbot simulado | Verificado en casos automatizados seleccionados de ambos roles, rechazo de consultas y ausencia de escrituras. La integración real continúa pendiente y no se ejecutó. |

## Pendiente

- Una prueba de usabilidad con participantes externos solo se reportará si se organiza; no se presupone cantidad de participantes ni resultado.
- La autorizacion para Workers AI real fue concedida en la solicitud actual, pero no se ejecuto: `cf whoami` muestra que no hay sesion autenticada.
- No se han creado recursos remotos, aplicado migraciones remotas, configurado un remoto GitHub ni desplegado. La CLI no estaba autenticada.
