/**
 * Conexión con el backend (Apps Script) o, si no hay API_URL, con el modo demostración,
 * que ejecuta el MISMO núcleo en el navegador con datos de ejemplo en localStorage.
 */
var API = (function () {
  'use strict';
  var CLAVE_TOKEN = 'venc.token', CLAVE_DEMO = 'venc.demo.v6', CLAVE_DEMO_USR = 'venc.demo.usuario';
  var demo = !(window.CONFIG && window.CONFIG.API_URL);

  var respaldo = {}; // si el navegador no permite localStorage, se usa memoria
  function guardar(k, v) {
    if (v === null) delete respaldo[k]; else respaldo[k] = v;
    try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ }
  }
  function leer(k) { try { var x = localStorage.getItem(k); return x === null && respaldo[k] !== undefined ? respaldo[k] : x; } catch (e) { return respaldo[k] === undefined ? null : respaldo[k]; } }

  // -------------------------------------------------------------------------
  // modo real
  // -------------------------------------------------------------------------
  function remoto(accion, datos) {
    return fetch(window.CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ accion: accion, token: leer(CLAVE_TOKEN), datos: datos || {} })
    }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) {
        var err = new Error(String(r.error || 'Error').replace(/^SESION: /, ''));
        if (/^SESION:/.test(r.error || '')) { err.sesion = true; guardar(CLAVE_TOKEN, null); }
        throw err;
      }
      return r.resultado;
    });
  }

  // -------------------------------------------------------------------------
  // modo demostración
  // -------------------------------------------------------------------------
  var mem = null, nucleo = null, bandeja = [];
  function hoyLocal() { var d = new Date(); return Reglas.iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  function persistir() { guardar(CLAVE_DEMO, JSON.stringify({ tablas: mem, bandeja: bandeja.slice(-80) })); }
  function crearStore() {
    return {
      todos: function (t) { return (mem[t] || []).map(function (x) { return Object.assign({}, x); }); },
      insertar: function (t, o) { (mem[t] = mem[t] || []).push(Object.assign({}, o)); },
      actualizar: function (t, id, c) {
        var k = TABLAS[t].clave, x = (mem[t] || []).filter(function (r) { return String(r[k]).toLowerCase() === String(id).toLowerCase(); })[0];
        if (!x) throw new ErrorApp('No existe el registro.');
        Object.assign(x, c);
      },
      eliminar: function (t, id) { var k = TABLAS[t].clave; mem[t] = (mem[t] || []).filter(function (r) { return String(r[k]) !== String(id); }); }
    };
  }
  var contador = 0;
  var efectosDemo = {
    hoy: hoyLocal,
    ahora: function () { return new Date().toISOString().slice(0, 19); },
    nuevoId: function (p) { contador++; return (p ? p + '-' : '') + Date.now().toString(36) + contador.toString(36) + Math.random().toString(36).slice(2, 5); },
    correo: function (m) { bandeja.push({ fecha: new Date().toISOString(), para: m.para, asunto: m.asunto, html: m.html }); },
    calendario: { guardar: function (e) { return e.eventoId || ('demo-ev-' + Math.random().toString(36).slice(2, 9)); }, eliminar: function () {} },
    drive: {
      guardar: function (a) { var u = 'data:' + (a.mime || 'application/octet-stream') + ';name=' + encodeURIComponent(a.nombre) + ';base64,' + a.base64; return { url: u, id: u }; },
      leer: function (ref) { return leerDataUrl(ref); },
      zip: function (lista, nombre) {
        var archivos = lista.map(function (x, i) { var a = leerDataUrl(x.ref); return { nombre: x.carpeta + '/' + (i + 1) + '-' + a.nombre, base64: a.base64 }; });
        return { nombre: nombre, base64: zipSinCompresion(archivos) };
      }
    }
  };

  // PDF mínimo de una página para los comprobantes de ejemplo
  var PDF_DEMO = 'JVBERi0xLjQKMSAwIG9iago8PC9UeXBlL0NhdGFsb2cvUGFnZXMgMiAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlL1BhZ2VzL0tpZHNbMyAwIFJdL0NvdW50IDE+PgplbmRvYmoKMyAwIG9iago8PC9UeXBlL1BhZ2UvUGFyZW50IDIgMCBSL01lZGlhQm94WzAgMCAzMDAgMjAwXS9Db250ZW50cyA0IDAgUi9SZXNvdXJjZXM8PC9Gb250PDwvRjE8PC9UeXBlL0ZvbnQvU3VidHlwZS9UeXBlMS9CYXNlRm9udC9IZWx2ZXRpY2E+Pj4+Pj4+PgplbmRvYmoKNCAwIG9iago8PC9MZW5ndGggNTI+PgpzdHJlYW0KQlQgL0YxIDE0IFRmIDQwIDEwMCBUZCAoQ29uc3RhbmNpYSBkZSBlamVtcGxvKSBUaiBFVAplbmRzdHJlYW0KZW5kb2JqCnRyYWlsZXIKPDwvUm9vdCAxIDAgUj4+CiUlRU9G';
  function leerDataUrl(u) {
    var m = /^data:([^;,]+)?(?:;name=([^;,]*))?;base64,(.*)$/.exec(String(u));
    if (!m) throw new ErrorApp('Comprobante no disponible.');
    return { mime: m[1] || 'application/octet-stream', nombre: m[2] ? decodeURIComponent(m[2]) : 'comprobante', base64: m[3] };
  }
  /** ZIP mínimo (sin compresión) para el modo demostración. */
  function zipSinCompresion(archivos) {
    var tabla = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tabla[n] = c >>> 0; }
    function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = tabla[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
    function bytes64(s) { var t = atob(s), r = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) r[i] = t.charCodeAt(i); return r; }
    function utf8(s) { return new TextEncoder().encode(s); }
    var partes = [], centrales = [], off = 0;
    function u16(x) { return [x & 255, (x >>> 8) & 255]; }
    function u32(x) { return [x & 255, (x >>> 8) & 255, (x >>> 16) & 255, (x >>> 24) & 255]; }
    archivos.forEach(function (a) {
      var d = bytes64(a.base64), nm = utf8(a.nombre), cr = crc(d);
      var loc = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(cr), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      partes.push(new Uint8Array(loc), nm, d);
      centrales.push([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(cr), u32(d.length), u32(d.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off)), nm);
      off += loc.length + nm.length + d.length;
    });
    var tamC = 0;
    centrales.forEach(function (x, i) { if (i % 2 === 0) { partes.push(new Uint8Array(x)); tamC += x.length; } else { partes.push(x); tamC += x.length; } });
    partes.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(archivos.length), u16(archivos.length), u32(tamC), u32(off), u16(0))));
    var total = partes.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(total), pos = 0;
    partes.forEach(function (p) { out.set(p, pos); pos += p.length; });
    var bin = ''; for (var i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode.apply(null, out.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  var EQUIPO_DEMO = [
    ['gerencia.general@empresa.com', 'Roberto Martínez', 'GERENTE_GENERAL', false],
    ['gerencia.finanzas@empresa.com', 'Carolina Rivas', 'GERENTE_FINANZAS', false],
    ['gerencia.admin@empresa.com', 'Luis Alvarado', 'GERENTE_ADMINISTRATIVO', false],
    ['coordinacion@empresa.com', 'Marcela Hernández', 'COORDINADOR', true],
    ['ana.lopez@empresa.com', 'Ana López', 'DELEGADO', false],
    ['auditoria@empresa.com', 'Auditoría externa', 'CONSULTA', false]
  ];

  function sembrar() {
    mem = {}; bandeja = [];
    Object.keys(TABLAS).forEach(function (t) { mem[t] = []; });
    nucleo = crearNucleo(crearStore(), efectosDemo);
    var gf = EQUIPO_DEMO[1][0];
    nucleo.instalar(gf, EQUIPO_DEMO[1][1]);
    EQUIPO_DEMO.forEach(function (u) { if (u[0] !== gf) nucleo.ejecutar('guardarUsuario', gf, { email: u[0], nombre: u[1], rol: u[2], adminSistema: u[3] }); });
    nucleo.ejecutar('guardarConfig', gf, { valores: { NOMBRE_EMPRESA: 'Comercial Demo, S.A. de C.V.' } });
    nucleo.ejecutar('guardarUsuario', gf, { email: gf, nombre: EQUIPO_DEMO[1][1], rol: 'GERENTE_FINANZAS', adminSistema: false });
    // equipo pequeño: la coordinadora atiende casi todo y Ana la sustituye
    var coord = 'coordinacion@empresa.com', sust = 'ana.lopez@empresa.com';
    var especiales = { 'OB-SPU': [sust, coord], 'OB-MUN': [sust, coord], 'OB-AUD': ['gerencia.general@empresa.com', coord] };
    mem.Obligaciones.forEach(function (o) {
      var par = especiales[o.id] || [coord, sust];
      o.responsable = par[0]; o.suplente = par[1];
    });
    var anio = +hoyLocal().slice(0, 4);
    nucleo.ejecutar('generarVencimientos', gf, { anio: anio, incluirPasados: true });
    nucleo.ejecutar('generarVencimientos', gf, { anio: anio + 1 });
    // historial: lo ya vencido, casi todo presentado
    var hoy = hoyLocal(), semilla = 7;
    function azar() { semilla = (semilla * 9301 + 49297) % 233280; return semilla / 233280; }
    mem.Vencimientos.forEach(function (v) {
      if (v.fechaVence >= hoy) return;
      var r = azar();
      if (r < 0.04) return; // vencida sin presentar
      var antes = r < 0.86 ? Math.floor(azar() * 6) : -Math.ceil(azar() * 4);
      var f = Reglas.sumarDias(v.fechaVence, -antes);
      if (f > hoy) f = hoy;
      v.estado = Reglas.esVerdadero(v.implicaPago) ? 'PAGADA' : 'PRESENTADA';
      v.presentadoEn = f; v.presentadoPor = v.responsable; v.preparadoPor = v.responsable; v.preparadoEn = f; v.pagadoEn = Reglas.esVerdadero(v.implicaPago) ? f : '';
      v.avisos = 'A5,A2,A1,A0';
      if (r < 0.75) { // comprobante de ejemplo
        var nom = v.fechaVence + ' ' + ((mem.Obligaciones.filter(function (o) { return o.id === v.obligacionId; })[0] || {}).formulario || 'comprobante') + ' - constancia.pdf';
        v.comprobanteUrl = v.comprobanteId = 'data:application/pdf;name=' + encodeURIComponent(nom) + ';base64,' + PDF_DEMO;
        v.comprobanteNombre = nom;
      }
    });
    // algo en curso para mostrar el flujo
    var abiertos = mem.Vencimientos.filter(function (v) { return v.fechaVence >= hoy; }).sort(function (a, b) { return a.fechaVence < b.fechaVence ? -1 : 1; });
    if (abiertos[0]) { abiertos[0].estado = 'PREPARADA'; abiertos[0].preparadoPor = abiertos[0].responsable; abiertos[0].preparadoEn = hoy; abiertos[0].requiereRevision = true; }
    // vencimientos puntuales cercanos para ver los avisos en acción
    nucleo.ejecutar('crearVencimiento', gf, { obligacionId: 'OB-F14', fechaVence: Reglas.siguienteHabil(Reglas.sumarDias(hoy, 1), Reglas.conjuntoFeriados(mem.Feriados)), etiqueta: 'Requerimiento DGII de información', responsable: coord, suplente: sust, notas: 'Respuesta a requerimiento de la DGII' });
    nucleo.ejecutar('crearVencimiento', gf, { obligacionId: 'OB-SPU', fechaVence: Reglas.siguienteHabil(Reglas.sumarDias(hoy, 4), Reglas.conjuntoFeriados(mem.Feriados)), etiqueta: 'Planilla complementaria', responsable: sust, suplente: coord });
    nucleo.ejecutar('crearDelegacion', gf, { de: coord, a: sust, desde: Reglas.sumarDias(hoy, 20), hasta: Reglas.sumarDias(hoy, 34), motivo: 'Vacaciones de fin de año' });
    bandeja = [];
    persistir();
  }

  function cargarDemo() {
    if (nucleo) return;
    var raw = leer(CLAVE_DEMO);
    if (raw) {
      try { var d = JSON.parse(raw); mem = d.tablas; bandeja = d.bandeja || []; nucleo = crearNucleo(crearStore(), efectosDemo); return; } catch (e) { /* se vuelve a sembrar */ }
    }
    sembrar();
  }

  function local(accion, datos) {
    return new Promise(function (ok, mal) {
      setTimeout(function () {
        try {
          cargarDemo();
          if (accion === 'configPublica') return ok({ empresa: nucleo.config().NOMBRE_EMPRESA, googleClientId: '', version: VERSION_APP });
          var email = leer(CLAVE_DEMO_USR);
          if (!email) { var e = new Error('Elige un usuario de demostración.'); e.sesion = true; throw e; }
          var d = Object.assign({}, datos || {}); delete d._sol;
          var r = nucleo.ejecutar(accion, email, d);
          persistir();
          ok(JSON.parse(JSON.stringify(r)));
        } catch (err) { mal(err); }
      }, 120);
    });
  }

  return {
    demo: demo,
    llamar: function (accion, datos) { return demo ? local(accion, datos) : remoto(accion, datos); },
    haySesion: function () { return !!leer(demo ? CLAVE_DEMO_USR : CLAVE_TOKEN); },
    salir: function () { guardar(demo ? CLAVE_DEMO_USR : CLAVE_TOKEN, null); },
    guardarToken: function (t) { guardar(CLAVE_TOKEN, t); },
    // solo demo
    equipoDemo: function () { return EQUIPO_DEMO.map(function (u) { return { email: u[0], nombre: u[1], rol: u[2] }; }); },
    entrarDemo: function (email) { guardar(CLAVE_DEMO_USR, email); },
    bandejaDemo: function () { cargarDemo(); return bandeja.slice().reverse(); },
    tareaDiariaDemo: function () { cargarDemo(); var r = nucleo.tareaDiaria(); persistir(); return r; },
    reiniciarDemo: function () { guardar(CLAVE_DEMO, null); nucleo = null; sembrar(); }
  };
})();
