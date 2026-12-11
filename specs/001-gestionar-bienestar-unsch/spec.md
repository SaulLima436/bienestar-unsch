# Feature Specification: Gestión de Bienestar UNSCH v1.0

**Feature Branch**: `main` (repositorio Git local, sin publicación)

**Created**: 2026-12-11

**Status**: Draft

**Input**: Descripción del usuario: sistema demostrativo de servicios de Bienestar Universitario
con portal estudiantil, Mesa DBU, citas, derivaciones y asistentes de consulta por rol.

## Clarifications

### Session 2026-12-11

- Q: Si se deriva una solicitud que ya tiene una cita programada, ¿qué debe ocurrir con esa cita? → A: Se cancela la cita anterior y el área de destino puede programar otra.
- Q: ¿Los tres servicios usarán el mismo formulario de solicitud con solo servicio y motivo breve, o alguno exigirá campos adicionales? → A: Los tres usan el mismo formulario; solo servicio y motivo breve son obligatorios.
- Q: ¿Cuánto tiempo debe reservar cada cita para detectar horarios que se superponen en la agenda de un profesional? → A: Cada cita reserva un bloque de 30 minutos; se rechazan bloques superpuestos.
- Q: ¿En qué estados de una solicitud puede el profesional programar una cita? → A: Solo en «En revisión» o «En atención».
- Q: ¿Puede una misma solicitud tener más de una cita vigente al mismo tiempo? → A: No; cada solicitud puede tener solo una cita vigente.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Acceder según el rol (Priority: P1)

Como usuario con una cuenta de demostración, quiero iniciar y cerrar sesión para usar únicamente
las funciones e información autorizadas para mi rol.

**Why this priority**: El acceso autorizado es requisito de todos los recorridos privados.

**Independent Test**: Iniciar sesión con una cuenta de cada rol y verificar la vista inicial,
el cierre de sesión y el rechazo de accesos ajenos.

**Acceptance Scenarios**:

1. **Given** una cuenta de estudiante válida, **When** inicia sesión desde el acceso único, **Then** el sistema identifica su rol y muestra el portal estudiantil sin funciones profesionales.
2. **Given** una cuenta profesional válida con área asignada, **When** inicia sesión desde el mismo acceso, **Then** el sistema identifica su rol y muestra el panel profesional de su área.
3. **Given** credenciales incorrectas o una sesión cerrada, **When** intenta entrar a información privada, **Then** se deniega el acceso sin mostrar datos.
4. **Given** una sesión vencida o revocada, **When** intenta consultar información privada, **Then** debe volver a iniciar sesión y no recibe datos privados.

---

### User Story 2 - Consultar servicios y requisitos (Priority: P1)

Como estudiante, quiero ver los servicios disponibles y sus requisitos para decidir qué solicitar.

**Why this priority**: Permite elegir el servicio correcto antes de iniciar un trámite.

**Independent Test**: Abrir el catálogo estudiantil y consultar cada servicio sin crear solicitudes.

**Acceptance Scenarios**:

1. **Given** una sesión estudiantil, **When** abre el catálogo, **Then** ve beca de comedor, atención psicológica y asistencia social, cada uno con descripción breve y requisitos.
2. **Given** requisitos sin validación institucional, **When** los consulta, **Then** aparecen identificados como información ficticia de demostración.

---

### User Story 3 - Registrar una solicitud (Priority: P1)

Como estudiante, quiero enviar una solicitud de un servicio para iniciar mi trámite.

**Why this priority**: La solicitud inicia el flujo central de gestión.

**Independent Test**: Enviar un formulario completo y comprobar el identificador, estado y área
responsable; intentar enviarlo sin campos obligatorios.

**Acceptance Scenarios**:

1. **Given** cualquiera de los tres servicios y un motivo breve ficticio, **When** envía el formulario común, **Then** se registra una solicitud con identificador único, estado «Solicitada» y área responsable del servicio.
2. **Given** un campo obligatorio vacío, **When** intenta enviarlo, **Then** se indica el campo faltante y no se crea la solicitud.
3. **Given** un error de validación al enviar, **When** vuelve al formulario, **Then** conserva el servicio y el motivo introducidos para corregirlos.

---

### User Story 4 - Seguir solicitudes propias (Priority: P1)

Como estudiante, quiero revisar mis solicitudes y sus estados para conocer su avance.

**Why this priority**: Da seguimiento al trámite sin depender de una consulta presencial.

**Independent Test**: Consultar una solicitud propia, una cuenta sin solicitudes y un identificador
perteneciente a otro estudiante.

**Acceptance Scenarios**:

1. **Given** una solicitud propia, **When** abre el inicio o su detalle, **Then** ve el identificador, servicio, área actual y estado vigente.
2. **Given** que no tiene solicitudes, **When** abre su lista, **Then** ve un estado vacío claro.
3. **Given** una solicitud ajena, **When** intenta consultarla, **Then** se deniega el acceso sin revelar su contenido.

---

### User Story 5 - Consultar citas y pase digital (Priority: P2)

Como estudiante, quiero ver mis citas y el pase digital para acudir a la atención programada.

**Why this priority**: Completa el seguimiento de una solicitud que requiere cita.

**Independent Test**: Programar previamente una cita y consultar su pase desde la cuenta del
estudiante; repetir con una cuenta sin citas.

**Acceptance Scenarios**:

1. **Given** una cita propia programada, **When** abre sus citas, **Then** ve servicio, fecha, hora y lugar, junto con un pase digital que muestra esos datos.
2. **Given** que no tiene citas, **When** abre sus citas, **Then** ve un estado vacío claro y ningún pase.
3. **Given** una cita ajena, **When** intenta abrir su pase, **Then** se deniega el acceso.
4. **Given** una cita cerrada al finalizar administrativamente la solicitud, **When** consulta sus citas o el pase, **Then** no aparece como vigente ni genera pase vigente.

---

### User Story 6 - Revisar la Mesa DBU (Priority: P1)

Como profesional, quiero ver las solicitudes de mi área para organizar la atención.

**Why this priority**: Permite que las solicitudes recibidas lleguen a quien debe gestionarlas.

**Independent Test**: Abrir la Mesa DBU con solicitudes de dos áreas y comprobar la visibilidad
desde una cuenta profesional de cada área.

**Acceptance Scenarios**:

1. **Given** solicitudes asignadas a su área, **When** abre la Mesa DBU, **Then** ve las pendientes y su detalle, además del resumen de citas del día y atenciones realizadas.
2. **Given** una solicitud de otra área, **When** intenta acceder a ella, **Then** se deniega el acceso.

---

### User Story 7 - Actualizar el estado (Priority: P1)

Como profesional, quiero registrar el avance de una solicitud de mi área para mantener informado al estudiante.

**Why this priority**: Mantiene el trámite y su seguimiento coherentes.

**Independent Test**: Avanzar una solicitud por los estados permitidos y probar una transición
inválida y una solicitud de otra área.

**Acceptance Scenarios**:

1. **Given** una solicitud «Solicitada» de su área, **When** la pasa a «En revisión», **Then** el nuevo estado aparece también para el estudiante.
2. **Given** una solicitud «En revisión», **When** la pasa a «En atención», **Then** el cambio queda visible en ambos portales.
3. **Given** una transición fuera de secuencia o una solicitud ajena, **When** intenta cambiar su estado, **Then** el cambio se rechaza y se conserva el estado anterior.

---

### User Story 8 - Programar una cita (Priority: P2)

Como profesional, quiero programar una cita para una solicitud de mi área con fecha, hora y lugar.

**Why this priority**: Permite concretar la atención y generar el pase estudiantil.

**Independent Test**: Programar una cita futura y probar fecha pasada y horario ocupado por el
mismo profesional.

**Acceptance Scenarios**:

1. **Given** una solicitud «En revisión» o «En atención» que aún pertenece a su área y un horario libre futuro, **When** registra fecha, hora y lugar, **Then** la cita aparece en su agenda y en la cuenta del estudiante con pase digital.
2. **Given** una solicitud «Solicitada», una fecha pasada, un bloque de 30 minutos que se superpone con otra cita vigente del mismo profesional o una solicitud que ya tiene cita vigente, **When** intenta programar la cita, **Then** se rechaza y no aparece una cita nueva.
3. **Given** que la solicitud se deriva o finaliza mientras se intenta programar una cita, **When** se confirma la operación, **Then** se verifica el área y estado actuales en la misma operación que crea la cita; si ya no son válidos, no se crea ninguna.
4. **Given** que la cita se crea antes de una derivación o cierre concurrente, **When** termina esa segunda operación, **Then** ambas pueden completarse correctamente y la cita queda cancelada por derivación o cerrada por finalización, sin pase vigente ni bloqueo de agenda.

---

### User Story 9 - Derivar una solicitud (Priority: P2)

Como profesional, quiero derivar una solicitud a otra área habilitada para que continúe su revisión.

**Why this priority**: Permite trasladar la responsabilidad sin perder la solicitud.

**Independent Test**: Derivar una solicitud activa y comprobar las vistas del origen, destino y
estudiante; intentar derivarla al mismo área o a una inexistente.

**Acceptance Scenarios**:

1. **Given** un profesional con área asignada, **When** abre la opción de derivación, **Then** ve solo áreas habilitadas distintas de su área actual.
2. **Given** una solicitud activa de su área, **When** la deriva a otra área habilitada, **Then** el destino puede gestionarla, el origen deja de verla en todas sus vistas y el estudiante ve el área actual y el estado «En revisión».
3. **Given** una cita programada para esa solicitud, **When** se deriva, **Then** la cita anterior se cancela, desaparece de la agenda vigente del profesional de origen y deja de generar un pase vigente; el área de destino puede programar otra.
4. **Given** el área de origen o un área inexistente como destino, **When** intenta derivar, **Then** se rechaza y la responsabilidad no cambia.

---

### User Story 10 - Finalizar y consultar atenciones (Priority: P2)

Como profesional, quiero finalizar una atención y consultar el historial de mi área.

**Why this priority**: Cierra el trámite y permite contabilizar las atenciones realizadas.

**Independent Test**: Finalizar una solicitud «En atención», comprobar el historial y tratar de
editarla después.

**Acceptance Scenarios**:

1. **Given** una solicitud «En atención» de su área con cita vigente, **When** la finaliza, **Then** queda «Atendida» con fecha de cierre, aparece en el historial del área y la cita se cierra automáticamente, sin pase vigente ni bloqueo de agenda.
2. **Given** una solicitud «Atendida», **When** alguien intenta cambiarla, programarle una cita o derivarla, **Then** la operación se rechaza.
3. **Given** el resultado administrativo final, **When** se consulta, **Then** contiene únicamente el estado y la fecha de cierre, sin notas clínicas ni campo de texto libre; no afirma que se verificó la asistencia física del estudiante.

---

### User Story 11 - Consultar el asistente estudiantil (Priority: P3)

Como estudiante, quiero resolver dudas y consultar mis trámites y citas mediante un asistente.

**Why this priority**: Ofrece una vía adicional de consulta sin alterar los trámites.

**Independent Test**: Abrir el asistente desde el botón flotante y consultar requisitos, una
solicitud propia, datos ajenos y una pregunta sin respuesta disponible.

**Acceptance Scenarios**:

1. **Given** una sesión estudiantil, **When** consulta servicios, requisitos o sus solicitudes y citas, **Then** recibe una respuesta breve basada en la información disponible.
2. **Given** una consulta sobre datos ajenos o inexistentes, **When** pregunta, **Then** el asistente rechaza el acceso o reconoce que no dispone de esa información, sin inventarla.
3. **Given** una petición de diagnóstico o de cambiar una solicitud o cita, **When** pregunta, **Then** el asistente no ejecuta la acción ni ofrece un diagnóstico.
4. **Given** el portal estudiantil, **When** abre el botón flotante y consulta, **Then** puede usar el asistente; si la respuesta contiene datos inventados o alterados, recibe un aviso seguro sin mostrar esos datos.

---

### User Story 12 - Consultar el asistente profesional (Priority: P3)

Como profesional, quiero consultar mi agenda y resúmenes de solicitudes de mi área mediante un asistente.

**Why this priority**: Facilita la consulta rápida de información ya autorizada.

**Independent Test**: Consultar agenda y pendientes del área, luego pedir datos de otra área y
una modificación de cita.

**Acceptance Scenarios**:

1. **Given** una sesión profesional, **When** consulta su agenda, pendientes o resumen de solicitudes de su área, **Then** recibe una respuesta breve con datos vigentes y autorizados.
2. **Given** una solicitud de otra área, incluida una ya derivada fuera de la suya, **When** pide su información, **Then** el asistente no la revela.
3. **Given** una petición de programar o cambiar una cita, **When** pregunta, **Then** el asistente no modifica datos.
4. **Given** el panel profesional, **When** abre el botón flotante y consulta, **Then** puede usar el asistente con las mismas restricciones; una respuesta inválida o indisponible muestra un aviso sin bloquear el resto del panel.

### Cross-Cutting Acceptance Scenarios

1. **Given** usuarios, solicitudes, citas y atenciones creados con datos ficticios, **When** se cierra y reinicia la aplicación, **Then** los registros siguen disponibles solo para las cuentas autorizadas.
2. **Given** los recorridos principales de ambos roles, **When** se realizan en computadora y móvil, **Then** pueden completarse con textos en español, navegación sencilla e identidad visual UNSCH.
3. **Given** una consulta mientras el asistente no está disponible, **When** el usuario la envía, **Then** recibe un aviso claro y puede seguir usando las funciones principales.

### Edge Cases

- Ante credenciales incorrectas o sesión vencida, se informa el problema sin revelar datos privados.
- Un formulario incompleto conserva los datos ingresados y señala los campos obligatorios.
- Las listas sin solicitudes o citas muestran un estado vacío comprensible.
- La consulta directa de solicitudes o citas ajenas se rechaza igual que desde la navegación.
- Una transición fuera de «Solicitada → En revisión → En atención → Atendida» no altera el registro.
- Una cita para una solicitud «Solicitada» o que ya tiene cita vigente, en fecha pasada o cuyo bloque de 30 minutos se superpone con una cita vigente del mismo profesional se rechaza.
- Una solicitud atendida no admite cambios posteriores.
- Al pasar a «Atendida», una cita vigente se cierra automáticamente y deja de generar pase o bloquear horario; no se registra asistencia física verificada.
- Una derivación a la misma área o a un área inexistente se rechaza.
- Si se deriva una solicitud con cita programada, esa cita queda cancelada y no ocupa el horario del profesional de origen.
- Si el asistente no encuentra información o no está disponible, informa la limitación sin inventar datos; las funciones principales siguen accesibles.
- Una operación de modificación enviada desde un origen no permitido se rechaza sin alterar registros.
- Tras una derivación, el detalle directo deja de estar disponible para el origen; sus listados, paneles, historial y asistente excluyen la solicitud y conservan disponibles los demás datos autorizados.

### Límites de entrada de la demostración

- Motivo obligatorio: entre 1 y 500 caracteres tras quitar espacios de los extremos.
- Lugar de atención obligatorio: entre 1 y 200 caracteres tras quitar espacios de los extremos.
- Mensaje al asistente obligatorio: entre 1 y 1.000 caracteres tras quitar espacios de los extremos.
- La longitud se cuenta en puntos de código Unicode. Los listados paginados muestran 20 registros por defecto y permiten entre 1 y 50 por página.
- Un valor vacío, demasiado largo o fuera de los valores permitidos se rechaza con un mensaje claro; no se trunca silenciosamente ni se modifica información.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE ofrecer un único inicio de sesión para cuentas previamente registradas de estudiante o profesional, identificar automáticamente el rol y permitir cerrar sesión; no DEBE ofrecer registro público ni cambio de rol desde la interfaz.
- **FR-002**: El sistema DEBE mostrar una interfaz distinta por rol y validar en cada consulta y operación el acceso según usuario y área responsable, incluso si se intenta acceder directamente a un registro.
- **FR-003**: El portal estudiantil DEBE mostrar un resumen de solicitudes propias y próximas citas.
- **FR-004**: El catálogo DEBE incluir únicamente beca de comedor, atención psicológica y asistencia social, con descripción breve y requisitos; la información institucional no verificada DEBE identificarse como ficticia de demostración.
- **FR-005**: Los tres servicios DEBEN usar el mismo formulario de solicitud; solo servicio y motivo breve ficticio son campos obligatorios, y el formulario DEBE señalarlos.
- **FR-006**: Cada nueva solicitud DEBE tener identificador único, estudiante titular, servicio, área responsable y estado inicial «Solicitada».
- **FR-007**: El estudiante DEBE poder ver solo el estado y detalle de sus solicitudes y citas.
- **FR-008**: El pase digital DEBE mostrar servicio, fecha, hora y lugar de una cita propia; no requiere validación mediante QR.
- **FR-009**: La Mesa DBU DEBE mostrar al profesional las solicitudes pendientes de su área, las citas del día de su agenda y las atenciones realizadas de su área.
- **FR-010**: Un profesional DEBE poder avanzar solicitudes de su área únicamente en el orden «Solicitada → En revisión → En atención → Atendida».
- **FR-011**: Un profesional DEBE poder programar una cita solo para una solicitud «En revisión» o «En atención» de su área, con fecha, hora y lugar; al crearla, el sistema DEBE comprobar de forma atómica el área y estado actuales. Cada cita DEBE reservar 30 minutos y el sistema DEBE rechazar fechas pasadas, superposiciones con citas vigentes del mismo profesional y una segunda cita vigente para la misma solicitud.
- **FR-012**: La cita vigente DEBE aparecer en la agenda del profesional y en las citas y el pase del estudiante titular; una cita cancelada o cerrada NO DEBE generar pase vigente ni bloquear la agenda.
- **FR-013**: El profesional DEBE poder consultar las áreas habilitadas para derivación, excluida su área actual. DEBE poder derivar una solicitud activa de su área a una de ellas; el destino DEBE asumir la gestión y el estado DEBE quedar «En revisión». Si existe una cita vigente, DEBE cancelarse y liberar el horario del profesional de origen para que el destino pueda programar otra.
- **FR-014**: Tras la derivación, el profesional de origen NO DEBE ver la solicitud en ninguna de sus vistas ni a través del asistente; el estudiante DEBE conservar su seguimiento.
- **FR-015**: Al finalizar una solicitud «En atención», el sistema DEBE registrarla como «Atendida» con fecha de cierre y cerrar automáticamente cualquier cita vigente en la misma operación. El resultado administrativo DEBE contener solo estado y fecha; NO DEBE indicar asistencia física verificada.
- **FR-016**: Una solicitud «Atendida» NO DEBE admitir cambios de estado, citas nuevas ni derivaciones.
- **FR-017**: El profesional DEBE poder consultar el historial de atenciones finalizadas de su área, sin acceso a las de otras áreas.
- **FR-018**: Ambos roles DEBEN poder abrir un asistente mediante un botón flotante.
- **FR-019**: El asistente del estudiante DEBE consultar información de servicios y requisitos y datos de sus propias solicitudes y citas; el del profesional DEBE consultar su agenda, pendientes y resúmenes de su área.
- **FR-020**: El asistente DEBE responder brevemente con información disponible y autorizada; ante información ausente, no autorizada o indisponibilidad DEBE indicarlo sin inventar datos.
- **FR-021**: El asistente NO DEBE modificar solicitudes ni citas, realizar diagnósticos ni mostrar información que el usuario no pueda consultar desde su interfaz.
- **FR-025**: El sistema DEBE limitar el chatbot a 10 mensajes válidos por cuenta en cada ventana de 60 segundos. Los excesos DEBEN recibir `429 RATE_LIMITED` y no invocar Workers AI. La ventana DEBE persistir en D1 y ser independiente para cada cuenta.
- **FR-022**: El sistema DEBE conservar usuarios, solicitudes, citas y atenciones después de cerrar o reiniciar la aplicación.
- **FR-023**: La interfaz DEBE estar en español, usar textos breves y navegación sencilla, distinguir los dos portales, respetar la identidad visual de la UNSCH y funcionar en computadora y móvil.
- **FR-024**: Las cuentas y los datos de la versión 1.0 DEBEN ser ficticios y estar identificados como prototipo académico no oficial cuando pueda confundirse su contenido con información institucional real.

### Aclaración visual de FR-023 (2026-12-11)

El acceso usa dos columnas en escritorio (identidad borgoña y formulario), un solo escudo institucional sin deformación, control de ojo para la contraseña y aviso breve de demostración; en móvil se apila. Ambos portales comparten navegación lateral borgoña con iconos y módulo activo, encabezado con identidad, usuario y rol, y contenido compacto. El estudiante ve resumen, tres servicios, trámites, citas y pases en tarjetas o listas legibles. El profesional ve resumen, Mesa DBU en tabla adaptable, detalle en dos columnas cuando hay espacio y progreso de los cuatro estados; el identificador técnico queda disponible en el detalle. El asistente conserva el botón flotante y distingue los mensajes. Esta aclaración solo concreta la presentación de las funciones existentes, sin agregar servicios, estados, permisos ni operaciones.

### Key Entities *(include if feature involves data)*

- **Usuario**: Cuenta preasignada con identificador, rol y, para profesionales, área responsable.
- **Área**: Unidad habilitada que recibe y gestiona solicitudes; está asociada a servicios y profesionales.
- **Servicio**: Oferta de bienestar con nombre, descripción, requisitos y área responsable.
- **Solicitud**: Trámite de un estudiante para un servicio, con identificador, motivo breve ficticio, área actual y estado.
- **Cita**: Atención programada para una solicitud, con estudiante, profesional, fecha, hora de inicio, duración de 30 minutos, lugar y condición vigente, cancelada o cerrada; cada solicitud puede tener solo una cita vigente y solo esta genera pase digital y ocupa agenda.
- **Atención**: Cierre administrativo de una solicitud, con estado final y fecha de finalización.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En las pruebas funcionales del equipo, el catálogo muestra exactamente los tres servicios definidos, sus requisitos y la indicación de datos ficticios en todos los casos.
- **SC-002**: En las pruebas funcionales del equipo, cada solicitud válida obtiene un identificador único y estado «Solicitada»; ningún formulario sin campos obligatorios crea un registro.
- **SC-003**: En las pruebas funcionales del equipo, todas las transiciones válidas se reflejan para estudiante y profesional; todos los saltos o cambios de una solicitud «Atendida» se rechazan sin alterar datos.
- **SC-004**: En el 100 % de las pruebas funcionales de acceso cruzado, ninguna cuenta consulta ni modifica registros ajenos o de otra área, incluido el asistente.
- **SC-005**: En las pruebas funcionales del equipo, las citas válidas producen pase, los conflictos se rechazan, las derivaciones transfieren la responsabilidad y cancelan la cita, y el cierre administrativo cierra la cita sin pase ni bloqueo de agenda.
- **SC-006**: Tras reiniciar la demostración local, el 100 % de los registros ficticios creados en la prueba siguen disponibles solo para sus usuarios autorizados.
- **SC-007**: El equipo completa los recorridos principales de ambos roles en una vista de computadora y una de móvil, sin controles esenciales ocultos ni pérdida de funciones.
- **SC-008**: En el 100 % de las pruebas automatizadas con Workers AI simulado, el asistente no revela datos ajenos, no inventa información, no diagnostica y no modifica registros; la indisponibilidad muestra un aviso y deja accesibles los demás módulos.

Los criterios SC-001–SC-008 son **objetivos de verificación**, no resultados ya obtenidos. Una evaluación de usabilidad con participantes externos, si se organiza, medirá sin ayuda el tiempo y la tasa de finalización para encontrar servicios, enviar una solicitud y actualizar un estado, en computadora y móvil. Como referencias de diseño se conservan 2, 3 y 2 minutos respectivamente; el informe deberá indicar número real de participantes, tiempos y resultados observados. No se presupone una muestra de diez personas ni se declara cumplida una meta antes de medirla.

Antes del despliegue, además de las pruebas locales con Workers AI simulado, se realizará una prueba de integración real del asistente únicamente con autorización previa y datos ficticios; su resultado se registrará por separado.

Durante el desarrollo y las pruebas locales, el asistente utiliza simulación o una respuesta segura predeterminada. La inferencia real requiere configuración explícita y autorización previa. Las respuestas con fechas, estados, cantidades u otros valores concretos se construyen desde el servidor con datos autorizados comprobados; una salida inválida del modelo no se muestra al usuario.

## Assumptions

- La versión 1.0 es una demostración con cuentas y datos ficticios; no atenderá trámites reales.
- Las cuentas, los roles y las áreas estarán preasignados. No habrá registro público ni panel de superadministrador.
- Los requisitos de servicios se mostrarán como ficticios hasta recibir información institucional verificada.
- Los requisitos del catálogo son informativos para esta demostración; el formulario común no solicita campos ni documentos adicionales por servicio.
- Cada servicio tiene un área responsable definida; solo las áreas habilitadas pueden recibir derivaciones.
- Para la demostración, cada cita ocupa 30 minutos desde su hora de inicio. Hay conflicto cuando dos citas vigentes del mismo profesional se superponen durante ese intervalo.
- Cada solicitud puede tener una sola cita vigente; una cita cancelada por derivación permite que el área de destino programe otra.
- Una derivación retira la solicitud de todas las vistas del área de origen, incluido su asistente, y permite al área de destino continuar desde «En revisión». Si había cita programada, se cancela y el destino puede programar otra.
- El resultado administrativo de una atención finalizada consta únicamente de estado y fecha.
- El cierre administrativo no acredita asistencia física; cualquier cita vigente se marca cerrada en ese momento y deja de ocupar agenda.
- Las referencias visuales y los elementos oficiales de identidad UNSCH se proporcionarán durante la planificación.
- Quedan fuera: atenciones y urgencias médicas, expedientes clínicos, diagnósticos, integración académica real, notificaciones externas, videollamadas, chat entre usuarios, pagos, validación QR y aplicaciones móviles nativas.
