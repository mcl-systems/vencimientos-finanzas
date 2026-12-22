# Manual de uso

Guía para el área financiera: qué hace la app, qué significa cada campo y cómo hacer las tareas del día a día.

## Para qué sirve y cómo entrar

La app avisa con anticipación cada declaración o informe que el área debe presentar ante Hacienda y otras instituciones, y guarda quién lo presentó, cuándo y con qué constancia.

- **Quién entra:** solo las personas dadas de alta en *Equipo y roles*.
- **Cómo entrar con Google (lo más rápido):** pulsa *Continuar con Google* y elige tu cuenta del trabajo. Google confirma que el correo es tuyo; la app nunca ve tu contraseña.
- **Cómo entrar con código:** escribe tu correo de trabajo y pulsa *Enviarme un código*. Te llega un código de 6 dígitos que vence en 10 minutos. Pide uno solo: cada código nuevo anula el anterior.
- **Cuánto dura la sesión:** 12 horas. Después vuelve a pedir el código.
- **Ayuda dentro de la app:** el menú *Ayuda y manual* resume este manual y muestra lo que tu rol puede hacer.
- **Buscar rápido:** pulsa Ctrl + K (Cmd + K en Mac) y escribe el formulario, la obligación o el nombre de una persona.

## Conceptos clave

Todo parte de una **obligación**; la app crea sola cada **vencimiento** con su fecha.

| Concepto | Qué es | Ejemplo |
| --- | --- | --- |
| Obligación | Algo que la empresa presenta de forma periódica ante una institución. | Declaración y pago de IVA (F-07) |
| Vencimiento o tarea | Cada fecha concreta de una obligación. Es lo que se marca como presentado. | IVA de enero 2026, vence el 13 de febrero de 2026 |
| Periodo | El mes, trimestre o año que se declara. | Enero 2026 |
| Institución | Ante quién se presenta. Define si se exige comprobante. | Ministerio de Hacienda (DGII) |
| Responsable | Quien hace la tarea. Recibe avisos e invitación de calendario. | La coordinadora |
| Suplente | Quien la cubre si el responsable no está. También recibe avisos. | El sustituto |
| Delegación temporal | Rango de fechas en que alguien cubre todas las tareas de otra persona. | Vacaciones del 21 de diciembre al 4 de enero |
| Día hábil | Lunes a viernes, sin los asuetos cargados en Configuración. | El 2 de noviembre no cuenta |

## Roles y qué puede hacer cada uno

Hoy la coordinadora administra y ejecuta casi todo, con un sustituto; los roles ya están listos para cuando el área crezca.

| Rol | Para quién | Qué hace |
| --- | --- | --- |
| Coordinador(a) | Quien lleva el día a día | Configura obligaciones, instituciones, parámetros y feriados; da de alta usuarios; asigna, ejecuta y aprueba. |
| Delegado / Sustituto | Quien ejecuta o cubre | Hace las tareas que le asignan o que cubre como suplente. Sube comprobantes. |
| Gerente de Finanzas | Jefatura del área | Ve todo el tablero y aprueba. Puede hacer lo mismo que la coordinadora si lo necesita. |
| Gerente General | Dirección | Ve el tablero ejecutivo, recibe el último escalamiento y descarga comprobantes. Puede ejecutar o aprobar tareas. |
| Gerente Administrativo | Dirección administrativa | Consulta avances e indicadores y descarga comprobantes. No ejecuta tareas. |
| Auditor / Consulta | Auditoría interna o externa | Solo lectura: ve vencimientos, indicadores y bitácora, y descarga comprobantes. |
| Administrador del sistema | Marca adicional (por ejemplo, TI) | Siempre puede gestionar usuarios y configuración, para que nadie quede sin acceso. |

- **Permisos editables:** en *Equipo y roles → Permisos por rol*, la coordinadora o el Gerente de Finanzas marcan qué puede hacer cada rol y pulsan *Guardar permisos*. *Restablecer* vuelve a los valores de esta tabla.
- **Segregación de funciones:** nadie aprueba su propio trabajo. La coordinadora aprueba lo de delegados; lo que prepara un gerente lo aprueba otro de igual o mayor nivel.
- **Usuarios inactivos:** se desactivan en lugar de borrarse, para conservar su historial.

## Estados de una tarea

Una tarea nace Pendiente y se cierra al marcarla Presentada; Revisada y Pagada solo aparecen si la obligación lo pide.

{{DIAGRAMA_ESTADOS}}

Quien puede anular o reabrir una tarea es quien tiene el permiso de asignar (por omisión, gerencias y coordinación).

## Cómo se calculan las fechas

Cada obligación tiene una forma de vencimiento; si la fecha cae en sábado, domingo o asueto, se corre al siguiente día hábil, igual que en Hacienda.

| Forma de vencimiento | Dato que pide | Se usa para | Ejemplo con el calendario 2026 |
| --- | --- | --- | --- |
| El día hábil número N del mes siguiente | Día hábil número (ej. 10) | IVA (F-07), pago a cuenta (F-14), planilla ISSS/AFP | El IVA de enero 2026 vence el viernes 13 de febrero de 2026. El de marzo vence el lunes 20 de abril, porque del 1 al 6 de abril fue asueto. |
| Un día fijo del mes siguiente | Día del mes, 1 a 31 | Algunos impuestos municipales | Día 15: el periodo de febrero 2026 vence el lunes 16 de marzo, porque el 15 fue domingo. |
| El último día hábil del mes siguiente | Nada | Informes de fin de mes | El periodo de noviembre 2026 vence el miércoles 23 de diciembre, porque del 24 al 31 es asueto. |
| En fechas fijas del año | Día/mes, varias separadas por punto y coma (ej. 30/04 o 31/01; 31/07) | Renta anual (F-11), informes anuales o semestrales | 31/01: el F-910 de 2026 venció el lunes 2 de febrero, porque el 31 de enero fue sábado. |
| Una sola vez, en una fecha | La fecha | Requerimientos o trámites puntuales | Responder un requerimiento de la DGII el 15/12/2026. |

- **Periodicidad (¿cada cuánto se presenta?):** mensual, bimestral, trimestral, semestral o anual. Solo aplica a las tres primeras formas; las fechas fijas y la fecha única no la necesitan.
- **Comprobar antes de guardar:** al crear o editar una obligación, la app escribe la regla en una frase, muestra la próxima fecha y deja ver las 6 siguientes.
- **Asuetos:** viven en *Configuración → Feriados y asuetos*. Al agregar o quitar uno, se recalculan las fechas abiertas de ese año. Los de 2027 están cargados como provisionales hasta que Hacienda publique su calendario.

## Avisos, calendario, escalamiento y comprobantes

La app avisa sola antes de cada fecha y, si nadie presenta, sube el aviso a la jefatura.

| Cuándo | Quién recibe | Cómo |
| --- | --- | --- |
| Al asignar o reasignar | Responsable y suplente | Correo |
| 5, 2 y 1 día antes, y el mismo día | Responsable, suplente y quien los cubra | Correo |
| Siempre | Todo el equipo | La fecha aparece en el calendario compartido “Vencimientos fiscales” |
| 1 día antes sin presentar | Coordinación | Correo de escalamiento |
| El día del vencimiento sin presentar | Gerencia de Finanzas | Correo de escalamiento |
| Al día siguiente de vencer | Gerencia General | Correo de escalamiento |
| Cada lunes | Cada usuario, con lo suyo de la semana | Correo resumen |

- **Un solo correo al día por persona:** si ese día tienes varias fechas, o una tuya y otra que te llega por escalamiento, todo viene junto en el mismo correo, en las secciones *A tu cargo* y *Para tu seguimiento*. Los lunes ese correo incluye también tu semana.
- **No se repite:** cada aviso sale una sola vez. Si alguien ejecuta la tarea diaria otra vez el mismo día, no se reenvía nada.
- **Los avisos se detienen** al marcar la tarea como presentada o anulada.
- **Los días se cambian** en *Configuración → Parámetros* (Días de aviso y Escalamiento).
- **Los correos** llegan desde la dirección del sistema (por ejemplo, vencimientos@empresa.com). Si respondes, la respuesta le llega a la coordinación.

### Agregar el calendario a tu Google Calendar (una sola vez)

1. Pulsa *Agregar a mi calendario* en el correo “Agrega el calendario de vencimientos fiscales”, o *Agregar* en el aviso de *Inicio* de la app.
2. Google Calendar pregunta si quieres agregar “Vencimientos fiscales”: acepta.
3. Para recibir la notificación en tu computadora: en Google Calendar, entra a ⚙️ *Configuración → Vencimientos fiscales → Notificaciones de eventos de todo el día* y elige *1 día antes a las 9:00*. Deja una sola notificación: los demás recordatorios ya te llegan por correo.
4. Si no quieres ver todas las fechas del área, puedes ocultar el calendario; los correos te seguirán avisando de lo tuyo.

### Comprobantes

- **Dónde se guardan:** en Google Drive, en carpetas por año, institución y mes.
- **Cuándo son obligatorios:** se define por institución en *Obligaciones → Instituciones → Exige comprobante*. Por omisión lo exigen Hacienda (DGII) y la Planilla Única (ISSS/AFP).
- **Excepciones:** cada obligación puede decir *Exigir siempre* o *No exigir*, sin importar la institución.
- **Sin comprobante no se cierra:** si es obligatorio, la app no deja marcar la tarea como presentada hasta adjuntar la constancia (PDF o imagen, máximo 10 MB).
- **Quién descarga:** gerencias, coordinación y auditoría, más las personas asignadas a esa tarea. Uno por uno desde la tarea, o varios en un ZIP desde *Vencimientos* (hasta 80 por descarga, ordenados por institución). Cada descarga queda en la bitácora.

## Paso a paso por rol

Estas son las tareas más frecuentes de cada persona.

### Coordinación

**Marcar una tarea como presentada**

1. Abre la tarea desde *Inicio*, *Mis tareas* o el *Calendario*.
2. Pulsa *Marcar presentada*.
3. Revisa la fecha de presentación y adjunta la constancia.
4. Confirma. Los avisos se detienen y el evento del calendario queda con ✔.

**Crear una obligación**

1. Ve a *Obligaciones → + Obligación*.
2. Escribe qué es y ante qué institución se presenta.
3. Elige cuándo vence y completa el dato. Revisa la frase y la próxima fecha que muestra la app.
4. Asigna responsable y suplente y define si exige comprobante.
5. Guarda. La app crea las fechas de los próximos 12 meses y las publica en el calendario. Cada día agrega el mes que entra, así que nunca hay que generarlas a mano.

**Ver el historial de una obligación**

1. Ve a *Obligaciones* y toca la obligación (o su botón *Historial*).
2. Se abre un panel con su porcentaje a tiempo, todos sus vencimientos (pasados y futuros) con la fecha en que se presentó, quién lo hizo y el comprobante, y la lista de cambios: quién la creó, qué se editó y cuándo.
3. *Exportar CSV* descarga ese historial para auditoría.

**Eliminar una obligación**

1. Abre su historial (o *Editar*) y pulsa *Eliminar*.
2. La app te muestra antes qué va a pasar y te pide el motivo:
    - las fechas futuras sin trabajar se borran, con sus eventos del calendario;
    - las que estaban en curso o vencidas quedan anuladas;
    - si ya tuvo presentaciones, la obligación no se borra: pasa a la pestaña *Eliminadas* con todo su historial y comprobantes, y se puede *Restaurar*. Si nunca se presentó, se borra por completo.

Si solo quieres pausarla, mejor desmárcala como *Activa*: deja de crear fechas y se quitan las futuras sin trabajar, pero sigue en la lista.

**Cargar muchas obligaciones a la vez**

1. Ve a *Carga masiva* y descarga la plantilla.
2. Llénala en Excel, una fila por obligación, y guárdala como CSV.
3. Súbela. Revisa la vista previa: solo se importan las filas sin errores.

**Preparar el año siguiente**

En *Configuración*, revisa los asuetos del año nuevo cuando Hacienda publique su calendario. Las fechas se crean solas (siempre 12 meses hacia adelante) y se recalculan al cambiar un asueto.

**Agregar a una persona**

1. Ve a *Equipo y roles → + Usuario*.
2. Escribe nombre, correo y rol. Le llega un correo con el acceso.

**Hacer que una institución exija comprobante**

Ve a *Obligaciones → Instituciones* y marca *Exige comprobante*.

### Sustituto o delegado

1. En *Inicio* verás tu tarea más urgente y un botón para resolverla.
2. En *Mis tareas* están agrupadas: atrasadas, hoy y mañana, esta semana y próximos 30 días.
3. Si la obligación requiere revisión, pulsa *Marcar preparada*. Avisaremos a quien debe aprobarla.

### Gerencias

1. *Inicio* muestra el porcentaje presentado a tiempo y el calendario de los próximos 30 días.
2. También muestra lo que requiere atención, la tendencia por mes, el semáforo por institución y la carga del equipo.
3. Para aprobar, abre lo que está en *Por revisar y aprobar* y pulsa *Aprobar revisión*, o *Devolver* con el motivo.
4. *Indicadores* tiene el detalle por mes, responsable e institución.

### Auditoría

1. Ve a *Vencimientos* y pulsa *Presentadas*.
2. Filtra por año, mes o institución.
3. Pulsa *Comprobantes (ZIP)*.
4. Revisa la *Bitácora* en *Configuración* para ver quién hizo cada cambio.

### Vacaciones o ausencias (todos)

1. Ve a *Equipo y roles → + Delegación*.
2. Elige quién te cubre y el rango de fechas.
3. En ese rango, esa persona recibe tus avisos y puede ejecutar tus tareas. Al terminar, todo vuelve solo.

## Glosario de campos

Cada campo de los formularios, en el orden en que aparece en la app.

### Obligación (Obligaciones → + Obligación)

| Campo | Qué significa | Ejemplo |
| --- | --- | --- |
| Nombre | Cómo la conoce el equipo; aparece en correos y calendario. | Declaración y pago de IVA |
| Formulario o código | Número del formulario oficial, si tiene. | F-07 |
| Institución | Ante quién se presenta. | Ministerio de Hacienda (DGII) |
| ¿Cuándo vence? | La forma de calcular la fecha límite (ver la sección de fechas). | El día hábil número N del mes siguiente |
| ¿Cada cuánto se presenta? | Periodicidad: mensual, bimestral, trimestral, semestral o anual. | Mensual |
| Día hábil número / Día del mes / Fechas / Fecha | El dato que pide la forma de vencimiento elegida. | 10 · 15 · 30/04 · 15/12/2026 |
| Responsable | Quien hace la tarea y recibe los avisos. | Coordinadora |
| Suplente | Quien la cubre; también recibe avisos. | Sustituto |
| Comprobante al marcar presentada | Según la institución, Exigir siempre o No exigir. | Según la institución |
| Requiere revisión | Otra persona debe aprobarla antes de presentarla. | Sí, para la renta anual |
| Implica pago | Agrega el paso Pagada después de Presentada. | Sí, para el IVA |
| Activa | Si se desactiva, deja de crear fechas y se quitan las futuras que aún no se trabajaron. | Sí |
| Notas | Instrucciones o documentos necesarios. | Pedir libro de ventas a contabilidad |

### Institución (Obligaciones → Instituciones)

| Campo | Qué significa |
| --- | --- |
| Nombre | Nombre completo. |
| Sigla o nombre corto | Se usa en listas, carpetas de Drive y la plantilla. Ej.: DGII. |
| Portal | Dirección web; aparece como *Abrir portal* en cada tarea. |
| Exige comprobante | Obliga a adjuntar la constancia en todas sus obligaciones, salvo excepciones. |

### Tarea o vencimiento (al abrir una tarea)

| Campo | Qué significa |
| --- | --- |
| Fecha límite | Ya corrida por fines de semana y asuetos. |
| Plazo | Días que faltan, o días de atraso. |
| Periodo | Lo que se declara. Ej.: Enero 2026. |
| Fecha de presentación | Cuándo se presentó en realidad; define si fue a tiempo. |
| Comprobante | La constancia adjunta. |
| Historial | Quién la preparó, aprobó, presentó y pagó, y cuándo. |
| Notas | Comentarios y motivos de devolución, con fecha y autor. |

### Parámetros generales (Configuración)

| Campo | Qué significa | Valor inicial |
| --- | --- | --- |
| Nombre de la empresa | Aparece en la app y en los correos. | — |
| Dirección de la app | Enlace del botón *Abrir la app* en los correos. | — |
| Las respuestas a los avisos llegan a | Correo que recibe las respuestas cuando alguien contesta un aviso. | El de la coordinación |
| Enlace al manual de uso | Opcional: otro manual en lugar de esta página. | Vacío (usa esta página) |
| Días de aviso | Días antes del vencimiento en que se envía correo. | 5, 2, 1, 0 |
| Escalamiento | Días antes del vencimiento para avisar a Coordinación, Gerencia de Finanzas y Gerencia General. Negativo = después de vencer. | 1, 0, −1 |
| Los correos salen desde (alias) | Alias de la cuenta dueña desde el que se envían los correos. | vencimientos@empresa.com |
| Calendario | Compartido (cada persona agrega “Vencimientos fiscales”) o Invitación al responsable y suplente. | Compartido |
| Anticipación del evento | Con cuántos días se crea el evento de calendario. | 60 |
| Resumen semanal | Enviar el resumen de los lunes. | SI |
| Exigir comprobante (valor general) | Se aplica a instituciones sin regla propia. | NO |

### Plantilla de carga masiva

Una fila por obligación, con las columnas separadas por punto y coma.

| Columna | ¿Obligatoria? | Qué va | Ejemplo |
| --- | --- | --- | --- |
| nombre | Sí | Nombre de la obligación. | Declaración y pago de IVA |
| formulario | No | Código del formulario. | F-07 |
| institucion | Sí | Sigla o nombre; si no existe se crea. | DGII |
| periodicidad | Sí, salvo FECHAS y UNICA | MENSUAL, BIMESTRAL, TRIMESTRAL, SEMESTRAL o ANUAL. | MENSUAL |
| regla | Sí | HABILES, DIA_FIJO, ULTIMO_HABIL, FECHAS o UNICA. | HABILES |
| parametro | Según la regla | HABILES: número de día hábil. DIA_FIJO: día. FECHAS: día/mes. UNICA: día/mes/año. ULTIMO_HABIL: vacío. | 10 · 15 · 30/04 · 30/06/2027 |
| responsable_email | Sí | Correo de un usuario activo. | coordinacion@empresa.com |
| suplente_email | No | Correo de otra persona. | sustituto@empresa.com |
| requiere_revision | No | SI o NO. | NO |
| implica_pago | No | SI o NO. | SI |
| exigir_comprobante | No | SI, NO o vacío (lo que diga la institución). | — |
| notas | No | Comentarios. | — |

## Preguntas frecuentes

### ¿Por qué una fecha no coincide con el día que dice la ley?

Si cae en fin de semana o asueto, la app la corre al siguiente día hábil. Revisa que los asuetos del año estén cargados en *Configuración*.

### ¿Puedo cambiar una fecha ya generada?

Si el cambio es para todos los periodos, edita la obligación: las fechas futuras que aún no se trabajaron se recalculan solas con la regla nueva. Si es una excepción, crea un vencimiento puntual con *+ Vencimiento* y anula el anterior.

### Eliminé una obligación por error

Si ya tenía presentaciones, búscala en *Obligaciones → Eliminadas*, abre su historial y pulsa *Restaurar*. Queda inactiva: edítala y márcala como *Activa* para que vuelva a crear fechas.

### No me deja marcar la tarea como presentada

La institución u obligación exige comprobante. Adjunta la constancia en PDF o como foto.

### Dejé de recibir avisos de una tarea

Los avisos se detienen cuando está presentada o anulada. Si sigue abierta, confirma que eres responsable, suplente o que tienes una delegación activa.

### ¿Por qué el Gerente Administrativo no ve el botón para marcar presentada?

Su rol es de consulta. Si un día debe ejecutar tareas, la coordinadora lo activa en *Permisos por rol*.

### El equipo creció, ¿qué cambio?

Da de alta a las personas, asígnales obligaciones y, si hace falta, ajusta *Permisos por rol*. No hay que modificar la app.

### Me llegaron correos repetidos

Desde la versión 1.3 cada persona recibe un solo correo al día y los botones no aceptan un segundo clic mientras se guarda. Si aún ves dos avisos iguales, revisa que no tengas también la notificación del calendario con correo: en Google Calendar → *Vencimientos fiscales* → *Notificaciones*, deja solo la de pantalla.

### ¿Dónde veo quién cambió algo?

En *Configuración → Bitácora*, con fecha, persona y detalle.
