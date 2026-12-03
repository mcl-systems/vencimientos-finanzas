/**
 * Catálogo base precargado (El Salvador) y configuración inicial.
 * Fuente principal: Calendario Tributario 2026 del Ministerio de Hacienda.
 * Las filas con verificar:true deben confirmarse con el contador o auditor fiscal.
 *
 * Se usa SIN CAMBIOS en web/js/catalogo.js y apps-script/Catalogo.gs.
 */
var Catalogo = (function () {
  'use strict';

  var INSTITUCIONES = [
    { id: 'DGII', sigla: 'DGII', nombre: 'Ministerio de Hacienda (DGII)', portal: 'https://portaldgii.mh.gob.sv', comprobanteObligatorio: true },
    { id: 'ISSS', sigla: 'ISSS', nombre: 'Instituto Salvadoreño del Seguro Social', portal: 'https://ovisss.isss.gob.sv' },
    { id: 'SPU', sigla: 'SPU', nombre: 'Sistema de Planilla Única (ISSS / AFP)', portal: 'https://www.ssf.gob.sv', comprobanteObligatorio: true },
    { id: 'CNR', sigla: 'CNR', nombre: 'Centro Nacional de Registros', portal: 'https://www.cnr.gob.sv' },
    { id: 'ALC', sigla: 'Alcaldía', nombre: 'Alcaldía municipal', portal: '' },
    { id: 'SSF', sigla: 'SSF', nombre: 'Superintendencia del Sistema Financiero', portal: 'https://www.ssf.gob.sv' },
    { id: 'BCR', sigla: 'BCR', nombre: 'Banco Central de Reserva', portal: 'https://www.bcr.gob.sv' },
    { id: 'DIGESTYC', sigla: 'DIGESTYC', nombre: 'Dirección General de Estadística y Censos', portal: '' }
  ];

  var OBLIGACIONES = [
    { id: 'OB-F07', nombre: 'Declaración y pago de IVA', formulario: 'F-07', institucionId: 'DGII', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '10', implicaPago: true, requiereRevision: false },
    { id: 'OB-F14', nombre: 'Pago a cuenta y retenciones de renta', formulario: 'F-14', institucionId: 'DGII', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '10', implicaPago: true, requiereRevision: false },
    { id: 'OB-F930', nombre: 'Informe de retención, percepción o anticipo a cuenta de IVA', formulario: 'F-930', institucionId: 'DGII', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '15', implicaPago: false, requiereRevision: false, verificar: true },
    { id: 'OB-SPU', nombre: 'Planilla Única ISSS y AFP', formulario: 'SPU', institucionId: 'SPU', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '10', implicaPago: true, requiereRevision: false },
    { id: 'OB-F910', nombre: 'Informe anual de retención de renta', formulario: 'F-910', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '01-31', implicaPago: false, requiereRevision: true },
    { id: 'OB-F915', nombre: 'Distribución de utilidades y lista de socios', formulario: 'F-915', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '01-31', implicaPago: false, requiereRevision: false },
    { id: 'OB-F987', nombre: 'Informe semestral de proveedores, clientes, acreedores y deudores', formulario: 'F-987', institucionId: 'DGII', periodicidad: 'SEMESTRAL', regla: 'FECHAS', parametro: '01-31;07-31', implicaPago: false, requiereRevision: false, verificar: true },
    { id: 'OB-F211', nombre: 'Actualización de dirección para notificaciones (si cambió)', formulario: 'F-211', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '01-15', implicaPago: false, requiereRevision: false, verificar: true },
    { id: 'OB-F11', nombre: 'Declaración anual de impuesto sobre la renta', formulario: 'F-11', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '04-30', implicaPago: true, requiereRevision: true },
    { id: 'OB-AUD', nombre: 'Nombramiento de auditor fiscal', formulario: '', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '05-31', implicaPago: false, requiereRevision: false, verificar: true },
    { id: 'OB-F455', nombre: 'Dictamen e informe fiscal', formulario: 'F-455', institucionId: 'DGII', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '05-31', implicaPago: false, requiereRevision: true, verificar: true },
    { id: 'OB-MUN', nombre: 'Impuestos municipales', formulario: '', institucionId: 'ALC', periodicidad: 'MENSUAL', regla: 'DIA_FIJO', parametro: '15', implicaPago: true, requiereRevision: false, verificar: true },
    { id: 'OB-CNR', nombre: 'Renovación de matrícula de comercio', formulario: '', institucionId: 'CNR', periodicidad: 'ANUAL', regla: 'FECHAS', parametro: '12-31', implicaPago: true, requiereRevision: false, verificar: true }
  ];

  // Días de asueto del Calendario Tributario 2026 (Ministerio de Hacienda).
  // 2027: feriados de ley provisionales; ajustar cuando se publique el calendario 2027.
  var FERIADOS = [];
  function rango(desde, hasta, motivo) {
    var d = new Date(desde + 'T00:00:00Z'), h = new Date(hasta + 'T00:00:00Z');
    for (; d <= h; d = new Date(d.getTime() + 864e5)) FERIADOS.push({ fecha: d.toISOString().slice(0, 10), motivo: motivo });
  }
  rango('2026-01-01', '2026-01-02', 'Año Nuevo');
  rango('2026-03-30', '2026-04-06', 'Semana Santa');
  rango('2026-05-01', '2026-05-01', 'Día del Trabajo');
  rango('2026-06-17', '2026-06-17', 'Día del Padre');
  rango('2026-08-03', '2026-08-06', 'Fiestas Patronales del Salvador del Mundo');
  rango('2026-09-15', '2026-09-15', 'Día de la Independencia');
  rango('2026-11-02', '2026-11-02', 'Día de los Difuntos');
  rango('2026-12-24', '2026-12-31', 'Fiestas Navideñas y Fin de Año');
  rango('2027-01-01', '2027-01-01', 'Año Nuevo (provisional)');
  rango('2027-03-25', '2027-03-26', 'Semana Santa (provisional)');
  rango('2027-05-01', '2027-05-01', 'Día del Trabajo (provisional)');
  rango('2027-05-10', '2027-05-10', 'Día de la Madre (provisional)');
  rango('2027-06-17', '2027-06-17', 'Día del Padre (provisional)');
  rango('2027-08-03', '2027-08-06', 'Fiestas Patronales (provisional)');
  rango('2027-09-15', '2027-09-15', 'Día de la Independencia (provisional)');
  rango('2027-11-02', '2027-11-02', 'Día de los Difuntos (provisional)');
  rango('2027-12-24', '2027-12-31', 'Fiestas Navideñas y Fin de Año (provisional)');

  var CONFIG = [
    ['NOMBRE_EMPRESA', 'Mi Empresa, S.A. de C.V.', 'Nombre que aparece en la app y en los correos'],
    ['URL_APP', '', 'Dirección de la app (GitHub Pages). Se usa en los correos'],
    ['CORREO_REMITENTE', '', 'Alias desde el que salen los correos (ej. vencimientos@empresa.com). Debe estar agregado en Gmail de la cuenta dueña (Configuración → Cuentas → Enviar como). Vacío = la dirección de la cuenta dueña'],
    ['CALENDARIO_MODO', 'COMPARTIDO', 'COMPARTIDO: las fechas van en un calendario "Vencimientos fiscales" que cada persona agrega a su Google Calendar, sin invitaciones a nombre de nadie. INVITACION: se envía invitación al responsable y suplente desde la cuenta dueña'],
    ['CORREO_RESPUESTA', '', 'Correo que recibe las respuestas a los avisos (por ejemplo, el de la coordinación). Vacío = la cuenta dueña del sistema'],
    ['URL_MANUAL', '', 'Opcional: enlace a otro manual. Vacío = el manual publicado con la app (manual.html)'],
    ['GENERACION_AUTOMATICA', 'SI', 'Crear solas las fechas de los próximos 12 meses de cada obligación activa (SI/NO)'],
    ['DIAS_AVISO', '5,2,1,0', 'Días antes del vencimiento en que se envía correo al responsable y suplente'],
    ['ESCALAMIENTO', '1,0,-1', 'Días antes del vencimiento (sin presentar) en que se escala a: Coordinador, Gerente de Finanzas, Gerente General'],
    ['RESUMEN_SEMANAL', 'SI', 'Enviar cada lunes el resumen de la semana (SI/NO)'],
    ['CALENDARIO_DIAS', '60', 'Solo en modo Invitación: con cuántos días de anticipación se envía la invitación. En modo Compartido se publican los próximos 12 meses'],
    ['COMPROBANTE_OBLIGATORIO', 'NO', 'Valor general para instituciones sin regla propia: exigir comprobante al marcar Presentada (SI/NO). Cada institución u obligación puede definir el suyo'],
    ['CALENDARIO_ID', '', 'Lo llena la instalación: calendario "Vencimientos" de la cuenta dueña'],
    ['CARPETA_ID', '', 'Lo llena la instalación: carpeta de Drive para comprobantes']
  ];

  return { INSTITUCIONES: INSTITUCIONES, OBLIGACIONES: OBLIGACIONES, FERIADOS: FERIADOS, CONFIG: CONFIG };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Catalogo;
