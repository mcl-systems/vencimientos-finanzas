// Ejecuta el backend de Apps Script (archivos .gs reales) con simuladores de los servicios de Google.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

function crearGoogle(hoyISO) {
  const props = {}, cache = {}, correos = [], eventos = {}, archivos = [], disparadores = [];
  const libro = { hojas: [], id: 'LIBRO1' };
  function rango(h, r, c, nr, nc) {
    const api = {
      setValues(v) { v.forEach((fila, i) => fila.forEach((x, j) => { (h.celdas[r - 1 + i] = h.celdas[r - 1 + i] || [])[c - 1 + j] = x; })); return api; },
      setFontWeight() { return api; }, setBackground() { return api; }, setFontColor() { return api; }, setNumberFormat() { return api; },
      getValues() { return h.datos().slice(r - 1, r - 1 + nr).map((f) => f.slice(c - 1, c - 1 + nc)); }
    };
    return api;
  }
  function nuevaHoja(nombre) {
    const h = {
      nombre, celdas: [],
      getName: () => nombre,
      datos() { const ancho = Math.max(0, ...h.celdas.map((f) => (f || []).length)); return h.celdas.map((f) => Array.from({ length: ancho }, (_, i) => (f && f[i] !== undefined ? f[i] : ''))); },
      getRange: (r, c, nr = 1, nc = 1) => rango(h, r, c, nr, nc),
      getDataRange: () => ({ getValues: () => h.datos() }),
      appendRow(f) { h.celdas.push(f.slice()); },
      deleteRow(i) { h.celdas.splice(i - 1, 1); },
      setFrozenRows() {}, getMaxRows: () => 1000, getLastRow: () => h.celdas.length
    };
    return h;
  }
  const ahora = new Date(hoyISO + 'T12:00:00');
  const g = {
    console: { log() {}, error() {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getId: () => libro.id,
        getSheetByName: (n) => libro.hojas.find((h) => h.nombre === n) || null,
        insertSheet: (n) => { const h = nuevaHoja(n); libro.hojas.push(h); return h; },
        getSheets: () => libro.hojas, deleteSheet: (h) => { libro.hojas = libro.hojas.filter((x) => x !== h); }
      }),
      openById() { return g.SpreadsheetApp.getActiveSpreadsheet(); },
      flush() {}, getUi() { throw new Error('sin interfaz'); }
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: (k) => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
    Utilities: {
      formatDate(d, tz, f) {
        const iso = new Date(d.getTime() - 6 * 3600e3).toISOString();
        return f === 'yyyy-MM-dd' ? iso.slice(0, 10) : iso.slice(0, 19);
      },
      getUuid: () => crypto.randomUUID(),
      base64EncodeWebSafe: (x) => Buffer.from(typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64DecodeWebSafe: (s) => Array.from(Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
      base64Decode: (s) => Array.from(Buffer.from(s, 'base64')),
      base64Encode: (b) => Buffer.from(b).toString('base64'),
      zip: (blobs, nombre) => ({ getBytes: () => Array.from(Buffer.from(blobs.map((b) => b.nombre).join('|'))) }),
      newBlob: (bytes, mime, nombre) => ({ getDataAsString: () => Buffer.from(bytes).toString('utf8'), mime, nombre, bytes }),
      computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', k).update(v).digest()),
      computeDigest: (alg, v) => Array.from(crypto.createHash('sha256').update(v).digest()),
      DigestAlgorithm: { SHA_256: 'SHA_256' }
    },
    MailApp: { sendEmail: (m) => correos.push(m), getRemainingDailyQuota: () => 100 },
    GmailApp: { getAliases: () => ['vencimientos@empresa.com'], sendEmail: (to, subject, cuerpo, o) => correos.push({ to, subject, ...o, viaGmail: true }) },
    Calendar: { Acl: { _r: [], list() { return { items: this._r }; }, insert(r, id, o) { this._r.push({ ...r, id: 'acl' + this._r.length, opciones: o }); }, remove(id, ruleId) { this._r = this._r.filter((x) => x.id !== ruleId); } } },
    CalendarApp: {
      Color: { TEAL: 'teal' },
      createCalendar: () => ({ getId: () => 'CAL1' }),
      getCalendarById: (id) => id !== 'CAL1' ? null : {
        createAllDayEvent(titulo, fecha, o) {
          const id = 'EV' + Object.keys(eventos).length;
          const ev = { id, titulo, fecha, invitados: o.guests.split(','), recordatorios: [],
            getId: () => id, setTitle(t) { ev.titulo = t; }, setDescription() {}, setAllDayDate(f) { ev.fecha = f; },
            getGuestList: () => ev.invitados.map((e) => ({ getEmail: () => e })), addGuest(e) { ev.invitados.push(e); }, removeGuest(e) { ev.invitados = ev.invitados.filter((x) => x !== e); },
            removeAllReminders() { ev.recordatorios = []; }, addPopupReminder(m) { ev.recordatorios.push(m); }, addEmailReminder() {}, setGuestsCanSeeGuests() {}, deleteEvent() { delete eventos[id]; } };
          eventos[id] = ev; return ev;
        },
        getEventById: (id) => eventos[id] || null
      }
    },
    DriveApp: (() => {
      function carpeta(nombre) {
        const hijos = [];
        const c = {
          nombre, getId: () => 'CARP1',
          getFoldersByName(n) { const f = hijos.find((x) => x.nombre === n); return { hasNext: () => !!f, next: () => f }; },
          createFolder(n) { const f = carpeta(n); hijos.push(f); return f; },
          createFile(b) { archivos.push(b); const id = 'ARCHIVO' + String(archivos.length).padStart(20, '0'); return { getUrl: () => 'https://drive.google.com/file/d/' + id + '/view', getId: () => id }; }
        };
        return c;
      }
      const raiz = carpeta('raiz');
      return {
        createFolder: () => raiz, getFolderById: () => raiz,
        getFileById: (id) => { const b = archivos[+id.replace('ARCHIVO', '') - 1]; return { getName: () => b.nombre, getBlob: () => ({ getBytes: () => b.bytes, getContentType: () => b.mime, setName(n) { return { ...b, nombre: n }; } }) }; }
      };
    })(),
    ScriptApp: {
      getProjectTriggers: () => disparadores, deleteTrigger() {},
      newTrigger: (f) => { const t = { f }; const api = { timeBased: () => api, everyDays: () => api, atHour: () => api, inTimezone: () => api, create: () => { disparadores.push({ getHandlerFunction: () => f }); } }; return api; }
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: (s) => ({ contenido: s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'admin@empresa.com' }) },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => 400, getContentText: () => '{}' }) }
  };
  g.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora.getTime()); } static now() { return ahora.getTime(); } };
  return { g, props, cache, correos, eventos, archivos, libro, disparadores };
}

function cargar(hoy = '2026-02-06') {
  const s = crearGoogle(hoy);
  const ctx = vm.createContext(s.g);
  for (const f of ['Reglas.gs', 'Catalogo.gs', 'Nucleo.gs', 'Code.gs', 'Datos.gs', 'Efectos.gs', 'Setup.gs']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', f), 'utf8'), ctx, { filename: f });
  }
  const post = (accion, datos, token) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ accion, datos, token }) } }).contenido);
  return { ...s, ctx, post };
}

test('Apps Script: instalación, acceso por código, acciones y tarea diaria', () => {
  const a = cargar();
  a.ctx.instalar();
  assert.ok(a.libro.hojas.some((h) => h.nombre === 'Vencimientos'));
  assert.equal(a.disparadores.length, 1);
  assert.ok(String(a.props.SECRETO).length >= 60);

  // acceso
  assert.equal(a.post('datos', {}, 'x.y').ok, false);
  const r1 = a.post('solicitarCodigo', { email: 'nadie@empresa.com' });
  assert.equal(r1.ok, true); assert.equal(a.correos.length, 0); // misma respuesta, sin correo
  a.post('solicitarCodigo', { email: 'Admin@Empresa.com' });
  const codigo = a.correos.at(-1).subject.match(/(\d{6})/)[1];
  assert.equal(a.post('verificarCodigo', { email: 'admin@empresa.com', codigo: '000000' }).ok, false);
  const ses = a.post('verificarCodigo', { email: 'admin@empresa.com', codigo });
  assert.equal(ses.ok, true, ses.error);
  const tk = ses.resultado.token;
  assert.equal(a.post('verificarCodigo', { email: 'admin@empresa.com', codigo }).ok, false); // código de un solo uso
  const manipulado = tk.replace(/^./, (c) => (c === 'e' ? 'f' : 'e'));
  assert.match(a.post('datos', {}, manipulado).error, /Sesión no válida|Inicia sesión|expir/);

  // acciones sobre Sheets
  const s = a.post('sesion', {}, tk);
  assert.equal(s.resultado.usuario.rol, 'GERENTE_FINANZAS');
  assert.ok(a.post('guardarUsuario', { email: 'ana@empresa.com', nombre: '=HYPERLINK("x")', rol: 'DELEGADO' }, tk).ok);
  const hojaU = a.libro.hojas.find((h) => h.nombre === 'Usuarios');
  assert.ok(hojaU.celdas.some((f) => f[1] === "'=HYPERLINK(\"x\")"), 'texto con = se guarda como texto');
  const g = a.post('generarVencimientos', { anio: 2026, incluirPasados: true }, tk);
  assert.ok(g.ok && g.resultado.creados > 60, g.error);
  const d = a.post('datos', {}, tk).resultado;
  const f07 = d.vencimientos.find((v) => v.obligacionId === 'OB-F07' && v.periodo === '2026-01');
  assert.equal(f07.fechaVence, '2026-02-13');
  assert.equal(d.usuarios.find((u) => u.email === 'ana@empresa.com').nombre, '=HYPERLINK("x")');
  const re = a.post('reasignar', { id: f07.id, responsable: 'ana@empresa.com', suplente: 'admin@empresa.com' }, tk);
  assert.ok(re.ok, re.error);
  const ev = Object.values(a.eventos).find((e) => /F-07/.test(e.titulo));
  assert.deepEqual(ev.invitados.filter(Boolean), []); // modo COMPARTIDO: sin invitaciones
  assert.deepEqual(ev.recordatorios, [900, 2340]);
  const pr = a.post('cambiarEstado', { id: f07.id, accion: 'PRESENTAR', fecha: '2026-02-06', comprobante: { nombre: 'acuse.pdf', mime: 'application/pdf', base64: Buffer.from('pdf').toString('base64') } }, tk);
  assert.ok(pr.ok, pr.error);
  assert.match(pr.resultado.vencimiento.comprobanteUrl, /drive\.google\.com/);
  const dc = a.post('descargarComprobante', { id: f07.id }, tk);
  assert.ok(dc.ok, dc.error); assert.equal(Buffer.from(dc.resultado.base64, 'base64').toString(), 'pdf');
  const dz = a.post('descargarComprobantes', { ids: [f07.id] }, tk);
  assert.ok(dz.ok, dz.error); assert.match(Buffer.from(dz.resultado.base64, 'base64').toString(), /^DGII\//);
  assert.match(ev.titulo, /^✔/);
  // los booleanos sobreviven a la hoja
  const d2 = a.post('datos', {}, tk).resultado;
  assert.ok(d2.obligaciones.find((o) => o.id === 'OB-F07').implicaPago === 'true' || d2.obligaciones.find((o) => o.id === 'OB-F07').implicaPago === true);

  // alias de envío y calendario compartido
  assert.ok(a.post('guardarConfig', { valores: { CORREO_REMITENTE: 'vencimientos@empresa.com', CORREO_RESPUESTA: 'coord@empresa.com' } }, tk).ok);
  a.correos.length = 0;
  a.post('probarCorreo', {}, tk);
  assert.equal(a.correos[0].from, 'vencimientos@empresa.com');
  assert.equal(a.correos[0].replyTo, 'coord@empresa.com');
  a.ctx.tareaDiaria();
  assert.ok(a.g.Calendar.Acl._r.some((r) => r.scope.value === 'ana@empresa.com' && r.opciones.sendNotifications === false));
  assert.ok(a.post('guardarConfig', { valores: { CORREO_REMITENTE: 'otro@empresa.com' } }, tk).ok);
  assert.match(a.post('probarCorreo', {}, tk).error || '', /no está agregado/);
  a.post('guardarConfig', { valores: { CORREO_REMITENTE: '' } }, tk);

  // funciones que usa el menú de la hoja
  for (const f of ['compartirCalendario', 'sincronizarCalendario', 'generarHorizonte', 'tareaDiaria', 'ejecutar', 'config']) assert.equal(typeof a.ctx.nucleo_()[f], 'function', f);
  for (const f of ['onOpen', 'instalar', 'tareaDiaria', 'menuGenerar', 'menuSincronizar', 'menuCompartir', 'menuClienteGoogle', 'revisarInstalacion']) assert.equal(typeof a.ctx[f], 'function', f);

  // otra cuenta no puede reinstalar ni duplicar la tarea diaria
  assert.equal(a.props.PROPIETARIO, 'admin@empresa.com');
  a.g.Session.getEffectiveUser = () => ({ getEmail: () => 'otro@empresa.com' });
  a.ctx.instalar();
  assert.equal(a.disparadores.length, 1);
  assert.equal(a.ctx.tareaDiaria(), null);
  a.g.Session.getEffectiveUser = () => ({ getEmail: () => 'admin@empresa.com' });

  // tarea diaria
  a.correos.length = 0;
  const t = a.ctx.tareaDiaria();
  assert.ok(t && t.calendario); // los avisos de hoy ya salieron en la corrida anterior
  assert.ok(a.post('bitacora', {}, tk).resultado.some((b) => b.accion === 'Tarea diaria'));
});
