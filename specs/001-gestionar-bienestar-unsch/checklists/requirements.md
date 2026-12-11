# Specification Quality Checklist: Gestión de Bienestar UNSCH v1.0

**Propósito**: revisión documental de alcance, coherencia y trazabilidad. No certifica que la aplicación o sus pruebas se hayan ejecutado.
**Fuentes**: [spec.md](../spec.md), [plan.md](../plan.md), [tasks.md](../tasks.md), [data-model.md](../data-model.md), [research.md](../research.md), [quickstart.md](../quickstart.md), [api.md](../contracts/api.md) y constitución vigente.

## Revisión documental

- [x] Se mantienen dos roles, tres servicios, cuatro estados de solicitud y datos ficticios.
- [x] Las 12 historias conservan sus prioridades y escenarios de aceptación.
- [x] Los 24 requisitos funcionales tienen tareas y pruebas previstas.
- [x] Los 8 criterios de éxito son objetivos pendientes de verificar; las pruebas del equipo y la usabilidad externa se distinguen.
- [x] Permisos y consultas se validan en el servidor; el modelo de IA no determina permisos ni escribe datos.
- [x] Se fijan límites de campos, formato de cursor y respuestas JSON de detalle/dashboard.
- [x] Las migraciones son secuenciales y las versiones aplicadas son inmutables; el índice parcial tiene una única tarea responsable.
- [x] La concurrencia contempla los dos órdenes válidos y comprueba el estado final.
- [x] El chatbot valida hechos estructurados y usa respuestas construidas por el servidor; los casos adversos están previstos.
- [x] Desarrollo y pruebas locales usan simulación por defecto, con prueba real separada y autorizada.
- [x] Las dependencias de tareas y ediciones compartidas están documentadas.
- [x] Se reconocen los cinco recursos visuales existentes y se conservan los originales de marca.
- [x] GitHub y despliegue tienen preparación documental; las acciones remotas requieren autorización.
- [x] La constitución no se modifica y no se amplía el alcance funcional ni el stack.

## Validaciones de la implementación

- [x] Ejecutar las pruebas unitarias, de integración, contrato, permisos, concurrencia y chatbot de `tasks.md`.
- [x] Verificar migraciones desde base nueva y existente, y persistencia tras reinicio.
- [x] Completar los recorridos del equipo para ambos roles en computadora y móvil, y registrar resultados reales.
- [x] Ejecutar la compilación local.
- [x] Comprobar exhaustivamente los criterios SC-001–SC-008.
- [ ] Realizar la integración real de Workers AI con autorización previa y datos ficticios antes del despliegue.

Los resultados funcionales se detallan en [validation-local.md](../../../docs/validation-local.md). SC-004 cuenta ahora con una matriz automatizada por ruta, rol, titular y area. La prueba real de Workers AI esta autorizada, pero no se ejecuto porque `cf whoami` reporta que no hay sesion autenticada; sigue pendiente en T063.
