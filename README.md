# Bienestar UNSCH

Prototipo académico no oficial para gestionar beca de comedor, atención psicológica y asistencia social. Incluye un portal de estudiante, un panel profesional por área, solicitudes, citas, derivaciones, historial y un asistente de consulta. Usa únicamente cuentas y datos ficticios.

## Demostración desplegada

URL: https://bienestar-unsch.techstore-peru.workers.dev

- Estudiante: `estudiante.ana@demo.unsch.pe` o `estudiante.luis@demo.unsch.pe`.
- Profesional: `profesional.comedor@demo.unsch.pe`, `profesional.psicologia@demo.unsch.pe` o `profesional.social@demo.unsch.pe`.
- La contraseña remota se conserva fuera del repositorio en `DEMO_PASSWORD` dentro del archivo local ignorado `.dev.vars.remote`. No se debe publicar ni copiar a Git.
- La página, la API y el acceso por ambos roles respondieron en la comprobación mínima. Las validaciones funcionales remotas completas y la inferencia real de Workers AI continúan pendientes; véase [validación del despliegue](docs/validation-deployment.md).

## Tecnologías y metodología

React, TypeScript, Vite, CSS, Cloudflare Workers, Workers Static Assets, Cloudflare D1, Workers AI y Vitest. La documentación se organiza con GitHub Spec Kit y la metodología SDD. El modo local del chatbot simula Workers AI; el sistema desplegado tiene el binding real configurado, pendiente de la prueba de integración controlada.

## Requisitos locales

- Node.js 22 o posterior y npm.
- Dependencias instalables desde `package-lock.json`.

## Inicio local

Desde la raíz del proyecto, en PowerShell:

```powershell
npm install
npm run db:migrate:local
npm run db:seed:local
npm run dev
```

Abre la URL que muestre Vite, normalmente `http://localhost:5173`. D1 local se guarda en `.cloudflare/state` y se conserva al reiniciar. La semilla crea `DEMO_PASSWORD` en `.dev.vars` si no existe; ese archivo está excluido de Git. Puedes consultar la contraseña local con:

```powershell
Get-Content .dev.vars
```

Las cuentas locales son las listadas arriba y comparten esa contraseña ficticia. No uses datos ni credenciales reales.

## Verificación local

```powershell
npm test
npm run typecheck
npm run build
```

Las pruebas usan Workers AI simulado y no hacen inferencias remotas. Los comandos de inicio y validación local no requieren cuenta Cloudflare ni ejecutan despliegues o migraciones remotas.

## Documentación

- [Constitución](.specify/memory/constitution.md)
- [Especificación](specs/001-gestionar-bienestar-unsch/spec.md)
- [Plan](specs/001-gestionar-bienestar-unsch/plan.md)
- [Tareas](specs/001-gestionar-bienestar-unsch/tasks.md)
- [Guía de validación local](specs/001-gestionar-bienestar-unsch/quickstart.md)
- [Resultados de validación local](docs/validation-local.md)
- [Validación del despliegue](docs/validation-deployment.md)
- [Contrato REST](specs/001-gestionar-bienestar-unsch/contracts/api.md)
- [Preparación de despliegue](docs/deployment-readiness.md)

Los recursos visuales originales y la referencia de interfaz están en `assets/reference/`. No se encontró en el proyecto documentación de permisos para redistribuirlos públicamente; revisar ese permiso antes de hacer público el repositorio.
