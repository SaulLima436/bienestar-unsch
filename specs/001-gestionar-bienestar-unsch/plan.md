# Implementation Plan: Gestión de Bienestar UNSCH v1.0

**Branch**: `main` (repositorio Git local, sin remoto configurado) | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-gestionar-bienestar-unsch/spec.md` y las decisiones de clarificación del 2026-12-11.

## Summary

Construir una demostración web en español para estudiantes y profesionales, limitada a tres servicios, cuatro estados y los recorridos de `spec.md`. Una aplicación React con TypeScript y CSS servida como activos estáticos comparte origen con una API JSON en un Cloudflare Worker. D1 conserva cuentas ficticias, solicitudes, citas y cierres administrativos; Workers AI asiste consultas de solo lectura tras autorización y recuperación controlada de datos. La validación local precede cualquier despliegue.

## Technical Context

**Language/Version**: TypeScript para cliente y Worker; versión concreta fijada en el archivo de dependencias durante implementación.

**Primary Dependencies**: React, Vite, integración oficial de Cloudflare con Vite, Cloudflare CLI (`cf`), Workers AI; CSS sin biblioteca visual adicional.

**Storage**: Una base Cloudflare D1; estado local separado durante desarrollo. Sin almacenamiento adicional.

**Testing**: Vitest para reglas y componentes; integración del Worker con D1 local y Workers AI simulado; recorridos funcionales del equipo en computadora/móvil. Una prueba real de Workers AI requiere autorización previa y datos ficticios antes del despliegue.

**Target Platform**: Navegadores actuales de computadora y móvil; Cloudflare Worker con Static Assets para despliegue eventual.

**Project Type**: Aplicación web de un solo origen y una API privada JSON.

**Performance Goals**: Verificar los objetivos funcionales SC-001–SC-008 con pruebas del equipo. Los tiempos y tasas de finalización de tareas solo se medirán en una evaluación externa de usabilidad, si se organiza; mantener listados paginados para evitar cargar registros ilimitados.

**Constraints**: Solo datos ficticios; tres servicios; dos roles; cuatro estados; una cita vigente por solicitud; citas de 30 minutos sin solapamiento; ningún recurso remoto o costo durante planificación.

**Scale/Scope**: Demostración local con cuentas preasignadas y datos pequeños; no se infiere capacidad de producción ni trámites reales.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Comprobación antes de investigación | Comprobación tras diseño |
|---|---|---|
| I. Simplicidad | Un Worker, una base, sin servicios auxiliares. | Pasa: esquema y rutas mínimos; sin módulos extra. |
| II. Especificaciones | Solo FR-001–FR-024 y SC-001–SC-008. | Pasa: contratos y recorridos enlazados a `spec.md`. |
| III. Seguridad y privacidad | Cuentas y datos ficticios; secretos fuera del repositorio. | Pasa: sesiones opacas, contraseñas derivadas, contexto mínimo para IA y `.gitignore`. |
| IV. Responsabilidades | Roles y área verificados por el servidor. | Pasa: cada ruta privada define acceso y filtros por titular o área actual. |
| V. Interfaz | Español, identidad UNSCH, móvil y computadora. | Pasa: diseño adaptable y referencia visual limitada al alcance aprobado. |
| VI. IA responsable | Consultas de solo lectura, sin diagnósticos. | Pasa: recuperación autorizada y respuesta controlada con fallback. |
| VII. Calidad | Historias con aceptación y pruebas locales. | Pasa: quickstart distingue verificación funcional, evaluación externa y prueba real de IA autorizada. |
| VIII. Tecnología | Stack Cloudflare y documentación trazable. | Pasa: Worker, Static Assets, D1, Workers AI y repositorio Git local listo para futura publicación autorizada. |

**Gate**: aprobado antes de Fase 0 y tras Fase 1. No hay excepciones a la constitución ni aclaraciones técnicas pendientes.

## Project Structure

### Documentation (this feature)

```text
specs/001-gestionar-bienestar-unsch/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
└── contracts/api.md
assets/reference/         # originales visuales verificados; sin sustitutos genéricos
```

### Source Code (repository root; estructura implementada)

```text
src/
├── app/
│   ├── components/       # navegación, tarjetas, formularios y pase reutilizables
│   ├── pages/            # acceso, portal estudiantil y panel profesional
│   ├── api/              # cliente JSON del mismo origen
│   └── styles/           # CSS y tokens visuales
├── worker/
│   ├── routes/           # API REST y autorización por ruta
│   ├── domain/           # estados, citas y derivaciones
│   ├── data/             # consultas parametrizadas de D1
│   └── ai/               # recuperación autorizada y respuestas
└── shared/               # tipos y validaciones de frontera compartidos
migrations/               # esquema D1 versionado
tests/
├── unit/
├── integration/
└── ui/
cloudflare.config.ts      # configuración local y futura de Worker/bindings
vite.config.ts
```

**Structure Decision**: Un solo proyecto TypeScript evita duplicar tipos y despliegues. Las rutas del cliente distinguen `/estudiante/*` y `/profesional/*`; `/api/*` siempre llega al Worker y el resto sirve la aplicación. El cliente oculta acciones no permitidas para claridad, pero la autorización real ocurre en cada ruta del Worker.

## Diseño de arquitectura y seguridad

- **Sesión**: pantalla única con correo institucional ficticio y contraseña; sin selector de rol. El Worker valida la cuenta preasignada, compara un derivado de contraseña con sal y crea un token aleatorio opaco. D1 guarda solo el hash del token, usuario y vencimiento; la cookie usa `HttpOnly`, `Secure` en HTTPS y `SameSite=Lax`. Cerrar sesión revoca la sesión. El cliente obtiene rol y área de `/api/me`, nunca de un valor elegido en pantalla.
- **Protección de operaciones**: exigir sesión y comprobar rol, titular o área actual en cada lectura y escritura. Verificar `Origin` en POST/PATCH/DELETE; origen ausente o inválido → `403` sin efectos. Sesión vencida/revocada → `401`; credenciales incorrectas → `401` con mensaje genérico. Límites tras recorte en puntos de código Unicode: motivo 1–500, lugar 1–200 y mensaje 1–1.000. Listas paginadas: 20 por defecto, máximo 50; cursor base64url validado y filtros de sesión reaplicados según `contracts/api.md`. Usar consultas parametrizadas. No registrar contraseñas, cookies, motivos ni respuestas privadas en logs.
- **Solicitudes**: un formulario común con servicio y motivo breve ficticio. El servidor asigna estudiante desde la sesión y área desde el catálogo, genera ID único y estado «Solicitada». Cambios de estado con condición sobre estado y área actuales para impedir actualizaciones tardías.
- **Citas**: inicio futuro y duración fija de 30 minutos. Un trigger de D1 verifica en el momento de insertar que la solicitud aún está en el área del profesional autenticado y en «En revisión» o «En atención»; otras restricciones impiden dos citas vigentes de la misma solicitud y solapamientos para el mismo profesional. Las canceladas y cerradas no bloquean agenda ni producen pase vigente.
- **Derivaciones**: una actualización condicional por ID, área y estado activo cambia área y estado a «En revisión»; un trigger de D1 cancela la cita vigente dentro de la misma operación atómica. Cero filas actualizadas significa rechazo sin cancelación. El área de origen deja de consultar la solicitud por cualquier ruta o chatbot.
- **Cierre**: transición exclusiva «En atención» → «Atendida» con fecha de cierre; un trigger cierra cualquier cita vigente dentro de la misma operación. El resultado administrativo guarda únicamente estado y fecha y no acredita asistencia física. El historial profesional filtra solicitudes atendidas por área actual.
- **Asistente**: una sola interfaz flotante reutilizable. El Worker determina la consulta autorizada y recupera hechos antes de consultar al modelo. El contrato interno `{ intent, facts: [{ ref, value }] }` admite solo referencias del contexto y valores estructuralmente idénticos, sin campos extra ni instrucciones; se define íntegramente en `contracts/api.md`. El servidor comprueba de nuevo permisos y vigencia al responder y construye el texto con plantillas y valores comprobados. Salida inválida, datos cambiados, datos ausentes o error → fallback determinista. El modelo no decide permisos ni ejecuta escrituras. Las pruebas incluyen hechos inventados, valores alterados, referencias ajenas e intentos de escritura.
- **Modo de IA**: `AI_MODE=simulated` por defecto en `npm run dev` y `npm test`; ausencia o valor desconocido nunca activa inferencia remota. La suite automatizada fuerza simulación. Solo una prueba real previamente autorizada puede usar `AI_MODE=real` junto con `AI_REAL_AUTHORIZED=true` en configuración local explícita; terminado el ensayo se restaura simulación. Estas opciones no son credenciales y no sustituyen la autorización humana.
- **Persistencia**: D1 local se conserva entre reinicios del entorno de desarrollo; migraciones y datos semilla ficticios son reproducibles. La demostración no usa datos de estudiantes reales.
- **Migraciones**: 0001 crea tablas e índices, incluido el único índice parcial de cita activa; 0002 agrega elegibilidad/solapamiento, 0003 cancelación por derivación, 0004 cierre de cita y 0005 el contador de consultas del chatbot. No se modifican archivos ya aplicados. Se prueban base nueva y actualización incremental con datos conservados según `data-model.md`.
- **Concurrencia**: derivar/cerrar primero puede invalidar la inserción posterior; insertar primero permite que la derivación/cierre posterior tenga éxito y desactive la cita. Las pruebas comprueban ambos órdenes y consistencia final.
- **Visibilidad**: tras derivación, detalle directo del origen → `404`; listas → `200` con registros autorizados o `items: []`. Paneles, historial y chatbot aplican el mismo filtro actual.

## Diseño visual

**Ajuste de presentación aprobado (2026-12-11)**: `src/app/styles/redesign.css` concentra la paleta `#65090C`, `#800000`, `#C9A227`, `#F4F5F7`, `#FFFFFF` y `#1F2937` y los ajustes de densidad. `Icon.tsx` aporta iconos SVG de interfaz, sin sustituir marcas. El login usa únicamente el escudo original, proporcionado, junto a identidad tipográfica; el mismo escudo aparece en el encabezado privado. Los otros originales permanecen en `assets/reference/` sin alterarse. La navegación lateral y el encabezado son comunes; en móvil la navegación se adapta al borde inferior. Mesa DBU usa la lista de solicitudes autorizadas existente en una tabla que se apila en móvil. El detalle profesional separa información, cuatro estados, cita y derivación; los identificadores técnicos se muestran al abrir el detalle secundario. Se conservan la API, D1, roles y acciones existentes.

- Referencias disponibles físicamente en `assets/reference/`: `escudo-unsch-referencia.jpg`, `logo-unsch-vertical.png`, `logo-unsch-vertical.jpg`, `logo-unsch-vertical.ai` y `referencia-interfaz.png`. Los cuatro originales de marca se conservan sin alteraciones; la captura aporta composición (barra lateral, encabezado, tarjetas), contraste borgoña/dorado y espacios. Preservar proporción y texto alternativo de los logotipos. Verificar autorización institucional antes de publicar la marca fuera de la demostración local.
- La captura contiene consulta médica, cinco tarjetas de estado y Mesa DBU en el menú estudiantil. Esos elementos no se trasladan: el catálogo tendrá solo los tres servicios y el estudiante verá solo inicio, servicios, mis trámites y mis citas; Mesa DBU pertenece al profesional.
- Barra lateral compacta en escritorio; en móvil, navegación adaptable que conserva las mismas secciones. Encabezados y tarjetas breves, foco visible, contraste legible, controles con etiquetas y botón del asistente que no cubre acciones.
- Acceso: escudo, nombre del sistema, correo institucional, contraseña con opción mostrar/ocultar, botón y errores claros. No hay registro ni selector de rol.

## Cobertura de la especificación

| Recorrido | Plan de implementación | Validación |
|---|---|---|
| HU01 / FR-001–002 | Sesión única, `/api/me`, rutas y autorización por rol | Inicio, cierre, credenciales inválidas y acceso directo prohibido |
| HU02–05 / FR-003–008 | Inicio, catálogo, formulario común, solicitudes, citas y pase | Tres servicios, campos obligatorios, titularidad, estados vacíos |
| HU06–10 / FR-009–017 | Mesa DBU, estados, agenda, derivación y cierre | Secuencia, conflictos, transferencia, historial y bloqueo final |
| HU11–12 / FR-018–021 | Chat único con recuperación por rol | Datos autorizados, ausencia, diagnóstico, escritura y caída de IA |
| Transversal / FR-022–024 | D1, datos ficticios, identidad y diseño adaptable | Reinicio, computadora/móvil y revisión visual |

## Complexity Tracking

No se registran violaciones que requieran justificación. Las tablas de sesión y cita son necesarias para FR-001 y FR-011; no se añade un servicio de almacenamiento ni un módulo ajeno a la especificación.
