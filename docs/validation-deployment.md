# Validación de despliegue

Fecha: 2026-12-11. El Worker se desplegó en Cloudflare Workers con Workers Static Assets. Esta nota registra únicamente el smoke test público solicitado; las verificaciones amplias quedan pendientes.

## Entorno remoto

- Worker: `bienestar-unsch`.
- URL HTTPS: https://bienestar-unsch.techstore-peru.workers.dev
- D1 exclusiva: `bienestar-unsch-db`; migraciones 0001–0005 y datos ficticios ya cargados. No se recreó la base ni se volvió a sembrar durante esta continuación.
- Bindings de D1 y Workers AI presentes. Modo AI desplegado: real; modelo configurado: `@cf/google/gemma-4-26b-a4b-it`.
- Se verificó la cuenta autenticada y se procedió con los recursos gratuitos. No se habilitó un plan de pago ni se crearon recursos de otros proyectos.
- Para que el inicio de sesión funcionara dentro del límite de CPU gratuito, se recalcularon únicamente los hashes PBKDF2 de las cinco cuentas ficticias existentes a 10 000 iteraciones. La contraseña aleatoria remota se conservó; no se copiaron valores de contraseña a este documento. No se cambió código ni esquema.

## Comprobación mínima ejecutada

Resultados observados desde la URL pública:

| Comprobación | Resultado |
|---|---|
| GET `/` (frontend) | HTTP 200 |
| Inicio de sesión de estudiante | HTTP 200 |
| `/api/me` tras iniciar sesión como estudiante | HTTP 200, rol `student` |
| Inicio de sesión de profesional | HTTP 200 |
| `/api/me` tras iniciar sesión como profesional | HTTP 200, rol `professional` |

Las sesiones se leyeron y escribieron en la D1 remota. No se ejecutó la batería funcional pública completa. No se llamó al modelo Workers AI durante esta comprobación, para dejar pendiente la prueba controlada y evitar consumo innecesario.

## Acceso de demostración

- Estudiante: `estudiante.ana@demo.unsch.pe` (también existe `estudiante.luis@demo.unsch.pe`).
- Profesional: `profesional.comedor@demo.unsch.pe` (también existen las cuentas de Psicología y Asistencia Social).
- La contraseña ficticia remota se encuentra en `DEMO_PASSWORD` dentro del archivo local ignorado por Git `.dev.vars.remote`. Leerla desde la máquina del proyecto; no se publica aquí.

## Validaciones que continúan pendientes

- T063: prueba real controlada de Workers AI con información D1 autorizada para ambos roles, revisión de permisos, límites y fallback. El binding y el modelo están configurados, pero la inferencia real no se comprobó.
- T072: flujos funcionales y seguridad completos desde URL pública: solicitudes, cambios de estado, citas, pase, derivación, cierre, historial, persistencia tras nuevas sesiones y rechazo de accesos no autorizados.
- Prueba visual responsive en navegadores de escritorio y móvil.
- Criterios SC-001–SC-008 en entorno desplegado. La matriz automatizada local (48 pruebas en 13 archivos, TypeScript y compilación aprobados en la ejecución local previa) no equivale a estas validaciones remotas ni a pruebas de usabilidad con participantes externos.
- README con la URL pública y preparación/publicación en GitHub. El repositorio no se publicó.

## Seguridad y costos

Solo se usaron cuentas y datos ficticios. Los archivos `.dev.vars.remote`, `.dev.vars*`, `.env*` y el identificador local de despliegue no deben compartirse ni incorporarse a Git. Este informe no contiene contraseñas, tokens ni identificadores internos. El chatbot remoto todavía requiere su prueba controlada antes de considerar validada su integración.
