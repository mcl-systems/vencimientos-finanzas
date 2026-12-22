/**
 * Instalación, menú de la hoja y disparadores.
 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('📅 Vencimientos')
    .addItem('1. Instalar / reparar', 'instalar')
    .addItem('2. Generar vencimientos del año…', 'menuGenerar')
    .addSeparator()
    .addItem('Ejecutar tarea diaria ahora', 'tareaDiaria')
    .addItem('Limpiar y sincronizar calendario', 'menuSincronizar')
    .addItem('Compartir calendario con el equipo', 'menuCompartir')
    .addItem('Configurar inicio con Google (opcional)…', 'menuClienteGoogle')
    .addItem('Revisar instalación', 'revisarInstalacion')
    .addToUi();
}

/** Crea hojas, catálogo, calendario, carpeta y el disparador diario. Se puede repetir sin perder datos. */
function instalar() {
  var ui = null;
  try { ui = SpreadsheetApp.getUi(); } catch (e) { /* sin interfaz */ }
  // Solo la cuenta dueña del sistema (la que envía correos y crea eventos) puede instalar.
  var yoMismo = Session.getEffectiveUser().getEmail().toLowerCase();
  var dueno = prop_('PROPIETARIO');
  if (dueno && dueno !== yoMismo) {
    var aviso = 'Este sistema funciona con la cuenta ' + dueno + '.\n\nEntra a la hoja con esa cuenta para instalar, implementar o ejecutar tareas. ' +
      'Si de verdad quieres cambiar de cuenta dueña, borra la propiedad PROPIETARIO en Apps Script (Configuración del proyecto → Propiedades de la secuencia de comandos) y vuelve a instalar.';
    if (ui) ui.alert(aviso); else console.log(aviso);
    return;
  }
  if (!dueno) PropertiesService.getScriptProperties().setProperty('PROPIETARIO', yoMismo);
  var lib = SpreadsheetApp.getActiveSpreadsheet();
  if (lib && !prop_('LIBRO_ID')) PropertiesService.getScriptProperties().setProperty('LIBRO_ID', lib.getId());
  Object.keys(TABLAS).forEach(function (t) { hoja_(t); });
  var h1 = libro_().getSheetByName('Hoja 1') || libro_().getSheetByName('Sheet1');
  if (h1 && h1.getLastRow() === 0 && libro_().getSheets().length > 1) libro_().deleteSheet(h1);
  secreto_();

  var yo = Session.getEffectiveUser().getEmail();
  var n = nucleo_();
  n.instalar(yo, 'Administrador');

  var store = crearStoreSheets_();
  function ponerConfig(k, v) { store.actualizar('Config', k, { valor: v }); }
  var cfg = n.config();
  if (!cfg.CALENDARIO_ID || !CalendarApp.getCalendarById(cfg.CALENDARIO_ID)) {
    var cal = CalendarApp.createCalendar('Vencimientos fiscales', { color: CalendarApp.Color.TEAL, timeZone: ZONA });
    ponerConfig('CALENDARIO_ID', cal.getId());
  }
  var carpetaOk = false;
  try { carpetaOk = !!(cfg.CARPETA_ID && DriveApp.getFolderById(cfg.CARPETA_ID)); } catch (e) { carpetaOk = false; }
  if (!carpetaOk) ponerConfig('CARPETA_ID', DriveApp.createFolder('Comprobantes · Vencimientos fiscales').getId());
  NUCLEO_ = null;
  // repara: celdas de la hoja Vencimientos en formato texto y vencimientos repetidos
  var hv = libro_().getSheetByName('Vencimientos');
  // (solo las filas vacías: las que ya tienen datos se dejan como están)
  if (hv && hv.getMaxRows() > hv.getLastRow()) hv.getRange(hv.getLastRow() + 1, 1, hv.getMaxRows() - hv.getLastRow(), Math.max(hv.getLastColumn(), TABLAS.Vencimientos.columnas.length)).setNumberFormat('@');
  var repetidos = 0, limpios = { borrados: 0 };
  try { repetidos = nucleo_().depurarDuplicados(); } catch (e) { console.log(e); }
  try { limpios = nucleo_().limpiarCalendario(); } catch (e) { console.log(e); }
  NUCLEO_ = null;

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'tareaDiaria') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('tareaDiaria').timeBased().everyDays(1).atHour(6).inTimezone(ZONA).create();

  var msg = 'Instalación lista.\n\n• Usuario administrador: ' + yo + ' (Gerente de Finanzas)\n• Catálogo base, feriados 2026–2027 y configuración cargados\n' +
    '• Calendario "Vencimientos fiscales" y carpeta de comprobantes creados\n• Tarea diaria programada a las 6:00 a. m. (una sola)\n' +
    (repetidos ? '• Vencimientos repetidos eliminados: ' + repetidos + '\n' : '') +
    (limpios.borrados ? '• Eventos repetidos o sobrantes eliminados del calendario: ' + limpios.borrados + '\n' : '') + '\n' +
    'Siguiente paso: Implementar → Nueva implementación → Aplicación web (Ejecutar como: Yo · Acceso: Cualquier usuario) y copia la URL /exec en web/js/config.js.';
  if (ui) ui.alert(msg); else console.log(msg);
}

/** Disparador diario: avisos, escalamiento, calendario y resumen semanal. */
function tareaDiaria() {
  var dueno = prop_('PROPIETARIO');
  if (dueno && dueno !== Session.getEffectiveUser().getEmail().toLowerCase()) {
    console.log('Tarea diaria omitida: solo la ejecuta ' + dueno + ' (evita avisos duplicados).');
    try { SpreadsheetApp.getUi().alert('La tarea diaria solo la ejecuta la cuenta dueña: ' + dueno + '.'); } catch (e) { /* disparador */ }
    return null;
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var r = nucleo_().tareaDiaria();
    console.log(JSON.stringify(r));
    try {
      // si se ejecutó desde el menú, se muestra el resultado
      SpreadsheetApp.getUi().alert(r.omitido ? 'Tarea diaria: ' + r.omitido + '\n\nSe revisó el calendario (eventos actualizados: ' + ((r.calendario || {}).sincronizados || 0) + ').' :
        'Tarea diaria lista.\n\nCorreos enviados: ' + r.correos + (r.errores ? ' · con error: ' + r.errores : '') + '\nRepetidos eliminados: ' + (r.duplicados || 0) +
        '\nEventos de calendario actualizados: ' + ((r.calendario || {}).sincronizados || 0));
    } catch (e) { /* disparador automático: sin interfaz */ }
    return r;
  } finally {
    lock.releaseLock();
  }
}

function menuGenerar() {
  var ui = SpreadsheetApp.getUi();
  var anio = new Date().getFullYear();
  var resp = ui.prompt('Generar vencimientos', '¿De qué año? (fechas de vencimiento que caen en ese año)', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  anio = parseInt(resp.getResponseText(), 10) || anio;
  var admin = Session.getEffectiveUser().getEmail();
  var r = nucleo_().ejecutar('generarVencimientos', admin, { anio: anio });
  ui.alert('Se crearon ' + r.creados + ' vencimientos para ' + anio + '.');
}

function menuSincronizar() {
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var n = nucleo_();
    var dup = n.depurarDuplicados();
    var l = n.limpiarCalendario();
    var r = n.sincronizarCalendario(150);
    SpreadsheetApp.flush();
    SpreadsheetApp.getUi().alert('Calendario revisado.\n\nEventos repetidos o sobrantes eliminados: ' + l.borrados + '\nVencimientos repetidos eliminados: ' + dup +
      '\nEventos creados o actualizados: ' + r.sincronizados + (r.errores ? ' · errores: ' + r.errores : '') +
      (r.sincronizados >= 150 ? '\n\nQuedan eventos por actualizar: vuelve a ejecutar esta opción.' : '\n\nListo: el calendario está al día.'));
  } finally {
    lock.releaseLock();
  }
}

function menuCompartir() {
  var ui = SpreadsheetApp.getUi();
  var n = nucleo_();
  var r = n.compartirCalendario();
  if (!r) return ui.alert('El calendario está en modo Invitación (hoja Config → CALENDARIO_MODO).');
  if (r.error) return ui.alert('No se pudo compartir: ' + r.error + '\n\nRevisa que appsscript.json tenga el servicio avanzado "Calendar" (Servicios → + → Google Calendar API).');
  var s = n.sincronizarCalendario(150);
  ui.alert('Calendario compartido.\n\nPersonas nuevas: ' + (r.nuevos || []).length + (r.nuevos && r.nuevos.length ? ' (' + r.nuevos.join(', ') + ', se les envió el enlace para agregarlo)' : '') +
    '\nYa lo tenían: ' + (r.yaTenian || 0) + '\nEventos sincronizados: ' + s.sincronizados + (s.errores ? ' · errores: ' + s.errores : ''));
}

function menuClienteGoogle() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Inicio con Google', 'Pega el "ID de cliente" OAuth (termina en .apps.googleusercontent.com). Déjalo vacío para desactivarlo.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var v = r.getResponseText().trim();
  if (v) PropertiesService.getScriptProperties().setProperty('GOOGLE_CLIENT_ID', v);
  else PropertiesService.getScriptProperties().deleteProperty('GOOGLE_CLIENT_ID');
  ui.alert(v ? 'Listo. Pon el mismo ID en web/js/config.js (GOOGLE_CLIENT_ID).' : 'Inicio con Google desactivado.');
}

function revisarInstalacion() {
  var n = nucleo_(), c = n.config(), lineas = [];
  function ok(b, t) { lineas.push((b ? '✅ ' : '❌ ') + t); }
  Object.keys(TABLAS).forEach(function (t) { ok(!!libro_().getSheetByName(t), 'Hoja ' + t); });
  var cal = null; try { cal = c.CALENDARIO_ID && CalendarApp.getCalendarById(c.CALENDARIO_ID); } catch (e) { cal = null; }
  ok(!!cal, 'Calendario de vencimientos');
  var car = null; try { car = c.CARPETA_ID && DriveApp.getFolderById(c.CARPETA_ID); } catch (e) { car = null; }
  ok(!!car, 'Carpeta de comprobantes');
  ok(ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'tareaDiaria'; }), 'Tarea diaria programada');
  ok(!!c.URL_APP, 'URL_APP configurada en la hoja Config (para los enlaces de los correos)');
  ok(true, 'Cuenta dueña (envía correos y crea eventos): ' + (prop_('PROPIETARIO') || 'sin instalar'));
  ok(true, 'Correos disponibles hoy: ' + MailApp.getRemainingDailyQuota());
  var rep = n.obligacionesRepetidas();
  ok(!rep.length, rep.length ? 'Obligaciones que parecen repetidas (elimina una de cada grupo en la app):\n   ' + rep.map(function (g) { return g.join('  =  '); }).join('\n   ') : 'Sin obligaciones repetidas');
  ok(ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'tareaDiaria'; }).length <= 1, 'Una sola tarea diaria programada');
  ok(!!prop_('GOOGLE_CLIENT_ID') || true, 'Inicio con Google: ' + (prop_('GOOGLE_CLIENT_ID') ? 'activado' : 'desactivado (se usa código por correo)'));
  SpreadsheetApp.getUi().alert(lineas.join('\n'));
}
