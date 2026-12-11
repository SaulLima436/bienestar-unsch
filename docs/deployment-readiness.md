# Preparación futura de despliegue

Este documento es una lista de preparación. No indica que exista un entorno remoto ni autoriza llamadas a Workers AI, creación de recursos, publicación o despliegue.

## Verificado en desarrollo local

- [x] Cloudflare Vite plugin con `remoteBindings: false` durante desarrollo local.
- [x] D1 local persistente bajo `.cloudflare/state`, con identificador ficticio definido solo para el binding local.
- [x] `AI_MODE=simulated` como valor de desarrollo; la falta de modo, un modo desconocido o la ausencia de autorización no activan inferencia real.
- [x] `npm test`: 47 pruebas aprobadas en trece archivos.
- [x] `npm run typecheck`: aprobado.
- [x] `npm run build`: compilación Worker y activos estáticos aprobada.
- [x] Smoke local tras reiniciar el servidor: sesiones de estudiante y profesional; solicitudes, cita activa e historial atendido persistieron en D1.
- [x] `.gitignore` excluye `.dev.vars*`, `.env*`, `.cloudflare/`, bases locales y salidas de compilación.
- [x] No hay remoto Git configurado. El repositorio permanece local.

## Pendiente antes de una publicación o despliegue

- [x] Ejecutar recorridos funcionales y visuales locales para ambos roles, registrar SC-001 a SC-008 en `docs/validation-local.md`; no hubo evaluacion con participantes externos.
- [ ] Obtener autorización explícita para una prueba de integración real de Workers AI. Hasta entonces, conservar `AI_MODE=simulated`; no usar datos personales.
- [ ] Crear recursos Cloudflare remotos: autorizado el 2026-12-11 solo para el plan gratuito, pendiente de autenticacion CLI y comprobacion de cuenta/cuotas.
- [ ] Revisar secretos, variables, politica de cookies HTTPS, permisos y migraciones contra el entorno remoto, sin exponer credenciales.
- [ ] Aplicar migraciones remotas secuenciales y sembrar solo datos ficticios despues de autenticar y confirmar recursos dedicados.
- [ ] Ejecutar la suite local y la compilación inmediatamente antes de un despliegue autorizado.
- [ ] Configurar un remoto GitHub autorizado y publicar solo después de una solicitud expresa; revisar que `.dev.vars`, datos locales y secretos no estén en el historial.

## Restricciones vigentes

No se han creado recursos remotos, efectuado migraciones remotas, hecho llamadas reales a Workers AI ni desplegado la aplicación. El UUID incluido en `cloudflare.config.ts` es un identificador ficticio estable para D1 local y no es un identificador de una base remota.
