# Validación de despliegue

Fecha: 2026-12-11. El proyecto está desplegado como Worker con Workers Static Assets. Esta evidencia separa el smoke test público de las validaciones completas aún pendientes.

## Entorno

- Worker `bienestar-unsch`: https://bienestar-unsch.techstore-peru.workers.dev
- D1 exclusiva `bienestar-unsch-db`, con migraciones 0001–0005 y datos de demostración ficticios.
- Bindings D1 y Workers AI configurados. Modelo: `@cf/google/gemma-4-26b-a4b-it`. No se invocó Workers AI en la corrección del error de sesión.
- El sitio y las pruebas de esta sesión usaron datos ficticios. No se habilitó un plan de pago ni se modificó otro proyecto.
- Para el límite de CPU gratuito, los hashes PBKDF2 de las cinco cuentas ficticias remotas usan 10 000 iteraciones. Se conservó la contraseña aleatoria y no se cambió el esquema.

## Corrección del error de rol del estudiante

La API remota puede responder `403 FORBIDDEN` cuando la cookie de una pestaña corresponde a una cuenta distinta del rol que la interfaz todavía muestra, por ejemplo, después de iniciar sesión con otro rol en otra pestaña. El servidor mantiene la validación de permisos; el cliente ahora vuelve a consultar `/api/me` y redirige al portal del rol vigente.

Después del despliegue de la corrección se observó:

| Comprobación pública | Resultado |
|---|---|
| GET `/` | HTTP 200 |
| Inicio de sesión de estudiante y `/api/me` | HTTP 200, rol `student` |
| GET `/api/services` como estudiante | HTTP 200 |
| POST `/api/requests` vacío como estudiante | HTTP 400 de validación; la comprobación de rol se superó y no se creó solicitud |
| Inicio de sesión de profesional y `/api/me` | HTTP 200, rol `professional` |
| GET `/api/services` como profesional | HTTP 403, acceso denegado como corresponde |
| Cierre de las sesiones temporales de comprobación | Ejecutado |

La prueba UI `tests/ui/session-sync.test.tsx` confirma el cambio del portal visible cuando el servidor informa otro rol. No se relajaron permisos ni se usaron solicitudes de prueba válidas que escribieran registros.

## Validación local de la corrección

- `npm test`: 14 archivos y 49 pruebas aprobadas.
- `npm run typecheck`: aprobado.
- `npm run build`: aprobado para Worker y Workers Static Assets.
- Se desplegó la corrección al Worker existente. No se recreó ni se volvió a sembrar D1.

## Validaciones pendientes

- T063: prueba real controlada de Workers AI para ambos roles, incluida la comprobación de permisos, límites y fallback. El binding y el modelo están configurados; la inferencia real no se verificó.
- T072: recorridos funcionales y de seguridad completos desde la URL pública para solicitudes, cambios de estado, citas, pases, derivaciones, cierre, historial y persistencia; revisión visual completa en escritorio y móvil.
- Verificación externa de SC-001–SC-008 en el despliegue. Las pruebas automatizadas locales no se presentan como pruebas remotas ni como evaluación de usabilidad con participantes.

## Repositorio

Repositorio GitHub privado: https://github.com/SaulLima436/bienestar-unsch. Se publicó `main`; no se incluyeron credenciales, variables secretas ni estado local de Cloudflare.

La contraseña ficticia remota permanece en `DEMO_PASSWORD` dentro del archivo local ignorado `.dev.vars.remote`. Este informe no contiene contraseñas, tokens ni identificadores internos. Los permisos para redistribuir públicamente los recursos de marca no están documentados; por esa razón, el repositorio se mantuvo privado.
