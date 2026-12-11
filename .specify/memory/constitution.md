<!--
Sync Impact Report
- Version change: plantilla sin versión → 1.0.0
- Modified principles: ninguno; primera adopción.
- Added principles: I. Simplicidad; II. Desarrollo basado en especificaciones;
  III. Seguridad y privacidad; IV. Separación de responsabilidades;
  V. Interfaz clara y accesible; VI. Inteligencia artificial responsable;
  VII. Calidad verificable; VIII. Tecnología y trazabilidad.
- Added sections: Restricciones del producto; Flujo de desarrollo.
- Removed sections: ninguna.
- Follow-up TODOs: ninguno.
-->
# Constitución de Bienestar UNSCH

## Core Principles

### I. Simplicidad ante todo
La primera versión DEBE incluir solo soluciones sencillas y funcionales justificadas por la
especificación. Toda funcionalidad o infraestructura adicional DEBE quedar fuera hasta que una
necesidad documentada la requiera.

### II. Desarrollo basado en especificaciones
Cada funcionalidad DEBE estar definida en una especificación de GitHub Spec Kit antes de
implementarse. Los cambios DEBEN seguir el flujo de especificación, planificación, tareas e
implementación; no se DEBE implementar alcance no especificado.

### III. Seguridad y privacidad
El sistema DEBE proteger los datos de los usuarios. El desarrollo y las demostraciones DEBEN usar
datos ficticios. Las credenciales y los secretos NO DEBEN almacenarse en el código fuente.

### IV. Separación de responsabilidades
Los permisos de estudiantes y profesionales DEBEN estar diferenciados. El acceso a información y
operaciones DEBE validarse en el servidor según el rol y el área autorizada.

### V. Interfaz clara y accesible
La interfaz DEBE usar español, conservar la identidad visual de la UNSCH, presentar textos breves y
evitar la saturación de información. DEBE permitir el uso en computadoras y dispositivos móviles.

### VI. Inteligencia artificial responsable
El chatbot DEBE responder solo con información disponible y autorizada para el usuario. NO DEBE
inventar datos, realizar diagnósticos ni modificar solicitudes o citas.

### VII. Calidad verificable
Cada historia de usuario DEBE incluir criterios de aceptación comprobables y pruebas. Las pruebas
locales pertinentes DEBEN ejecutarse antes de cada despliegue.

### VIII. Tecnología y trazabilidad
El sistema DEBE utilizar el stack tecnológico de Cloudflare. GitHub DEBE utilizarse para el control
de versiones y la documentación del proyecto.

## Restricciones del producto

Bienestar UNSCH gestiona servicios de Bienestar Universitario de la Universidad Nacional de San
Cristóbal de Huamanga. El alcance de cada entrega DEBE permanecer dentro de su especificación
aprobada.

## Flujo de desarrollo

Cada cambio DEBE poder trazarse desde una historia y sus criterios de aceptación hasta sus pruebas.
La revisión previa al despliegue DEBE comprobar el alcance, los permisos, la privacidad y el
resultado de las pruebas locales.

## Governance

Esta constitución prevalece sobre prácticas que la contradigan. Toda enmienda DEBE documentar el
motivo, el impacto en las especificaciones vigentes y su aprobación por el responsable del proyecto.
La versión sigue SemVer: MAJOR para cambios incompatibles de principios, MINOR para nuevos
principios o ampliaciones sustanciales y PATCH para aclaraciones sin cambio de significado. Cada
especificación, plan y revisión de cambios DEBE comprobar su cumplimiento; toda excepción DEBE
quedar justificada y aprobada mediante una enmienda.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
