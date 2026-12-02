/**
 * Núcleo de la aplicación: todas las acciones (permisos, validaciones, cambios de estado,
 * alertas, escalamiento y sincronización de calendario) independientes del almacenamiento.
 *
 * Se usa SIN CAMBIOS en:
 *   - Apps Script (apps-script/Nucleo.gs) con Google Sheets, Gmail, Calendar y Drive
 *   - el navegador (web/js/nucleo.js) para el modo demostración, con localStorage
 *   - Node (tests/) con un almacenamiento en memoria
 *
 * crearNucleo(store, efectos)
 *   store:   todos(tabla) · insertar(tabla, obj) · actualizar(tabla, id, cambios) · eliminar(tabla, id)
 *   efectos: hoy() · ahora() · nuevoId(prefijo) · correo({para, asunto, html})
 *            calendario: guardar({eventoId, fecha, titulo, descripcion, invitados}) → eventoId · eliminar(eventoId)
 *            drive: guardar({nombre, mime, base64}, ruta[]) → url
 */
var VERSION_APP = '1.0.0';

var TABLAS = {
  Usuarios: { clave: 'email', columnas: ['email', 'nombre', 'rol', 'adminSistema', 'activo', 'creadoEn'] },
  Instituciones: { clave: 'id', columnas: ['id', 'sigla', 'nombre', 'portal', 'activa', 'comprobanteObligatorio'] },
  Obligaciones: { clave: 'id', columnas: ['id', 'nombre', 'formulario', 'institucionId', 'periodicidad', 'regla', 'parametro', 'responsable', 'suplente', 'requiereRevision', 'implicaPago', 'comprobante', 'activa', 'verificar', 'notas', 'actualizadoEn'] },
  Vencimientos: { clave: 'id', columnas: ['id', 'obligacionId', 'periodo', 'etiqueta', 'fechaVence', 'manual', 'responsable', 'suplente', 'requiereRevision', 'implicaPago', 'estado', 'preparadoPor', 'preparadoEn', 'revisadoPor', 'revisadoEn', 'presentadoPor', 'presentadoEn', 'pagadoEn', 'comprobanteUrl', 'comprobanteId', 'comprobanteNombre', 'notas', 'eventoId', 'eventoFirma', 'avisos', 'creadoPor', 'creadoEn', 'actualizadoEn'] },
  Delegaciones: { clave: 'id', columnas: ['id', 'de', 'a', 'desde', 'hasta', 'motivo', 'creadoPor', 'creadoEn'] },
  Feriados: { clave: 'fecha', columnas: ['fecha', 'motivo'] },
  Config: { clave: 'clave', columnas: ['clave', 'valor', 'descripcion'] },
  Bitacora: { clave: 'id', columnas: ['id', 'fecha', 'usuario', 'accion', 'detalle'] }
};

function ErrorApp(mensaje) { this.name = 'ErrorApp'; this.message = mensaje; }
ErrorApp.prototype = Object.create(Error.prototype);

function crearNucleo(store, efectos) {
  'use strict';
  var R = (typeof Reglas !== 'undefined') ? Reglas : require('./reglas.js');
  var C = (typeof Catalogo !== 'undefined') ? Catalogo : require('./catalogo.js');
  var si = R.esVerdadero, mismo = R.mismo;

  // -------------------------------------------------------------------------
  // utilidades
  // -------------------------------------------------------------------------
  function falla(m) { throw new ErrorApp(m); }
  function exigir(u, permiso, msg) { if (!R.puede(u, permiso)) falla(msg || 'No tienes permiso para esta acción.'); }
  function limpiarEmail(e) { return String(e || '').trim().toLowerCase(); }
  function esEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function buscar(tabla, campo, valor) { return store.todos(tabla).filter(function (x) { return String(x[campo]) === String(valor); })[0] || null; }
  function config() {
    var c = {};
    C.CONFIG.forEach(function (x) { c[x[0]] = x[1]; });
    store.todos('Config').forEach(function (x) { c[x.clave] = x.valor; });
    return c;
  }
  function listaNumeros(s) { return String(s || '').split(/[,;\s]+/).filter(function (x) { return x !== ''; }).map(Number).filter(function (n) { return !isNaN(n); }); }
  function feriados() { return R.conjuntoFeriados(store.todos('Feriados')); }
  function usuarios() { return store.todos('Usuarios'); }
  function usuario(email) { return usuarios().filter(function (u) { return mismo(u.email, email); })[0] || null; }
  function nombreDe(email) { var u = usuario(email); return u ? (u.nombre || u.email) : (email || '—'); }
  function activos() { return usuarios().filter(function (u) { return si(u.activo); }); }
  function delegaciones() { return store.todos('Delegaciones'); }
  function registrar(u, accion, detalle) {
    store.insertar('Bitacora', { id: efectos.nuevoId('B'), fecha: efectos.ahora(), usuario: u ? u.email : 'sistema', accion: accion, detalle: detalle || '' });
  }
  function obligacion(id) { return buscar('Obligaciones', 'id', id); }
  function institucion(id) { return buscar('Instituciones', 'id', id); }
  function vencimiento(id) { var v = buscar('Vencimientos', 'id', id); if (!v) falla('No se encontró el vencimiento.'); return v; }
  function tituloVenc(v) {
    var ob = obligacion(v.obligacionId) || {};
    return (ob.formulario ? ob.formulario + ' · ' : '') + (ob.nombre || 'Vencimiento') + ' · ' + (v.etiqueta || v.periodo);
  }
  /** ¿Se exige comprobante? Obligación (SI/NO) > institución > valor general. */
  function requiereComprobante(v) {
    var ob = obligacion(v.obligacionId) || {};
    var o = String(ob.comprobante || '').toUpperCase();
    if (o === 'SI') return true;
    if (o === 'NO') return false;
    var inst = institucion(ob.institucionId) || {};
    if (si(inst.comprobanteObligatorio)) return true;
    return si(config().COMPROBANTE_OBLIGATORIO);
  }
  function modoCompartido() { return String(config().CALENDARIO_MODO || '').toUpperCase() === 'COMPARTIDO'; }
  /** En modo COMPARTIDO, da acceso de lectura al calendario a los usuarios activos (sin enviar correo). */
  function compartirCalendario() {
    if (!modoCompartido() || !efectos.calendario || !efectos.calendario.compartir) return null;
    try { return efectos.calendario.compartir(activos().map(function (x) { return x.email; })); } catch (e) { return { error: String(e.message || e) }; }
  }
  function aplicarPermisos() { R.establecerPermisos(config().PERMISOS || null); }
  function puedeVerComprobante(u, v) {
    return R.puede(u, 'DESCARGAR_COMPROBANTES') || mismo(v.responsable, u.email) || mismo(v.suplente, u.email) || mismo(v.presentadoPor, u.email);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function plantillaCorreo(titulo, cuerpo) {
    var cfg = config();
    var boton = cfg.URL_APP ? '<p style="margin:24px 0"><a href="' + esc(cfg.URL_APP) + '" style="background:#0f5c4d;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Abrir la app</a></p>' : '';
    return '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;color:#1f2933">' +
      '<div style="border-bottom:3px solid #0f5c4d;padding:8px 0 12px;margin-bottom:16px;font-size:13px;color:#52606d">' + esc(cfg.NOMBRE_EMPRESA) + ' · Vencimientos fiscales</div>' +
      '<h2 style="margin:0 0 12px;font-size:20px">' + esc(titulo) + '</h2>' + cuerpo + boton +
      '<p style="font-size:12px;color:#7b8794;margin-top:24px">Correo automático. Para dejar de recibir avisos de una tarea, márcala como presentada.</p></div>';
  }
  function tablaVencs(lista, hoy) {
    if (!lista.length) return '<p>Sin pendientes.</p>';
    return '<table style="border-collapse:collapse;width:100%;font-size:14px">' +
      '<tr style="text-align:left;color:#52606d"><th style="padding:6px;border-bottom:1px solid #ddd">Vence</th><th style="padding:6px;border-bottom:1px solid #ddd">Obligación</th><th style="padding:6px;border-bottom:1px solid #ddd">Responsable</th><th style="padding:6px;border-bottom:1px solid #ddd">Estado</th></tr>' +
      lista.map(function (v) {
        var est = R.estadoEfectivo(v, hoy);
        return '<tr><td style="padding:6px;border-bottom:1px solid #eee;white-space:nowrap">' + esc(R.formatoCorto(v.fechaVence)) + '</td><td style="padding:6px;border-bottom:1px solid #eee">' + esc(tituloVenc(v)) +
          '</td><td style="padding:6px;border-bottom:1px solid #eee">' + esc(nombreDe(v.responsable)) + '</td><td style="padding:6px;border-bottom:1px solid #eee;color:' + (est === 'VENCIDA' ? '#b42318' : '#1f2933') + '">' + esc(R.ESTADOS[est]) + '</td></tr>';
      }).join('') + '</table>';
  }
  function enviar(para, asunto, titulo, cuerpo) {
    var lista = [];
    (para || []).forEach(function (e) { e = limpiarEmail(e); if (e && lista.indexOf(e) < 0) lista.push(e); });
    if (!lista.length) return 0;
    efectos.correo({ para: lista, asunto: asunto, html: plantillaCorreo(titulo, cuerpo) });
    return lista.length;
  }

  // -------------------------------------------------------------------------
  // visibilidad
  // -------------------------------------------------------------------------
  function vencimientosVisibles(u) {
    var hoy = efectos.hoy(), dl = delegaciones();
    return store.todos('Vencimientos').filter(function (v) { return R.puedeVer(u, v, dl, hoy); });
  }

  // -------------------------------------------------------------------------
  // calendario
  // -------------------------------------------------------------------------
  function sincronizarUno(v, forzar) {
    if (!efectos.calendario) return false;
    var cfg = config(), hoy = efectos.hoy();
    if (v.estado === 'ANULADA') {
      if (v.eventoId) {
        try { efectos.calendario.eliminar(v.eventoId); } catch (e) { /* ya no existe */ }
        store.actualizar('Vencimientos', v.id, { eventoId: '', eventoFirma: '' });
      }
      return true;
    }
    var limite = R.sumarDias(hoy, parseInt(cfg.CALENDARIO_DIAS, 10) || 60);
    if (!v.eventoId && (v.fechaVence < hoy || v.fechaVence > limite || R.estaCerrado(v))) return false;
    var ob = obligacion(v.obligacionId) || {};
    var inst = institucion(ob.institucionId) || {};
    var cerrado = R.estaCerrado(v);
    var titulo = (cerrado ? '✔ ' : 'Vence: ') + tituloVenc(v);
    // COMPARTIDO: el evento va en el calendario "Vencimientos fiscales" que el equipo agrega a su Google Calendar;
    // no se envían invitaciones, así que no aparece el nombre de la cuenta dueña.
    var invitados = modoCompartido() ? [] : [v.responsable, v.suplente].filter(Boolean);
    var firma = [v.fechaVence, titulo, invitados.join(',')].join('|');
    if (!forzar && v.eventoFirma === firma) return false;
    var desc = [
      'Institución: ' + (inst.nombre || '—'),
      'Regla: ' + R.describirRegla(ob),
      'Responsable: ' + nombreDe(v.responsable),
      'Suplente: ' + (v.suplente ? nombreDe(v.suplente) : '—'),
      inst.portal ? 'Portal: ' + inst.portal : '',
      cfg.URL_APP ? 'App: ' + cfg.URL_APP : ''
    ].filter(Boolean).join('\n');
    var id = efectos.calendario.guardar({ eventoId: v.eventoId, fecha: v.fechaVence, titulo: titulo, descripcion: desc, invitados: invitados });
    store.actualizar('Vencimientos', v.id, { eventoId: id || '', eventoFirma: firma });
    return true;
  }
  function sincronizarCalendario(limite) {
    var n = 0, errores = 0, max = limite || 40;
    var lista = store.todos('Vencimientos').sort(function (a, b) { return a.fechaVence < b.fechaVence ? -1 : 1; });
    for (var i = 0; i < lista.length && n < max; i++) {
      try { if (sincronizarUno(lista[i])) n++; } catch (e) { errores++; }
    }
    return { sincronizados: n, errores: errores };
  }

  // -------------------------------------------------------------------------
  // generación de vencimientos
  // -------------------------------------------------------------------------
  /** Crea los vencimientos que faltan. Por defecto omite fechas ya pasadas (para no generar "vencidas" ficticias). */
  function generarPara(obs, anio, u, incluirPasados) {
    var fer = feriados(), existentes = {}, creados = 0, hoy = efectos.hoy();
    store.todos('Vencimientos').forEach(function (v) { existentes[v.obligacionId + '|' + v.periodo] = true; });
    obs.forEach(function (ob) {
      if (!si(ob.activa)) return;
      R.calcularVencimientos(ob, anio, fer).forEach(function (x) {
        if (existentes[ob.id + '|' + x.periodo]) return;
        if (!incluirPasados && x.fecha < hoy) return;
        existentes[ob.id + '|' + x.periodo] = true;
        store.insertar('Vencimientos', {
          id: efectos.nuevoId('V'), obligacionId: ob.id, periodo: x.periodo, etiqueta: x.etiqueta, fechaVence: x.fecha, manual: false,
          responsable: ob.responsable, suplente: ob.suplente || '', requiereRevision: si(ob.requiereRevision), implicaPago: si(ob.implicaPago),
          estado: 'PENDIENTE', avisos: '', notas: '', creadoPor: u ? u.email : 'sistema', creadoEn: efectos.ahora(), actualizadoEn: efectos.ahora()
        });
        creados++;
      });
    });
    return creados;
  }

  /** Recalcula fechas de vencimientos abiertos (p. ej. al cambiar feriados). */
  function recalcularFechas(anio) {
    var fer = feriados(), n = 0;
    store.todos('Vencimientos').forEach(function (v) {
      if (si(v.manual) || R.estaCerrado(v) || String(v.fechaVence).slice(0, 4) !== String(anio)) return;
      var ob = obligacion(v.obligacionId);
      if (!ob) return;
      var nueva = R.calcularVencimientos(ob, +anio, fer).filter(function (x) { return x.periodo === v.periodo; })[0];
      if (nueva && nueva.fecha !== v.fechaVence) {
        store.actualizar('Vencimientos', v.id, { fechaVence: nueva.fecha, avisos: '', actualizadoEn: efectos.ahora() });
        n++;
      }
    });
    return n;
  }

  // -------------------------------------------------------------------------
  // acciones
  // -------------------------------------------------------------------------
  var A = {};

  A.sesion = function (u) {
    var cfg = config();
    return {
      usuario: { email: u.email, nombre: u.nombre, rol: u.rol, rolNombre: (R.ROLES[u.rol] || {}).nombre, adminSistema: si(u.adminSistema) },
      permisos: R.permisosDe(u),
      empresa: cfg.NOMBRE_EMPRESA,
      hoy: efectos.hoy(),
      version: VERSION_APP
    };
  };

  A.datos = function (u) {
    var verTodo = R.puede(u, 'VER_TODO'), asignar = R.puede(u, 'ASIGNAR');
    var cfg = config();
    var res = {
      hoy: efectos.hoy(),
      instituciones: store.todos('Instituciones'),
      obligaciones: store.todos('Obligaciones'),
      vencimientos: vencimientosVisibles(u).map(function (v) {
        v.requiereComprobante = requiereComprobante(v);
        v.tieneComprobante = !!(v.comprobanteId || v.comprobanteUrl);
        if (!puedeVerComprobante(u, v)) { v.comprobanteUrl = ''; v.comprobanteId = ''; }
        if (String(v.comprobanteUrl).indexOf('data:') === 0) v.comprobanteUrl = ''; // demo: se descarga con la acción
        delete v.eventoId; delete v.eventoFirma;
        return v;
      }),
      permisosRoles: JSON.parse(JSON.stringify(R.PERMISOS)),
      usuarios: (R.puede(u, 'GESTIONAR_USUARIOS') ? usuarios() : activos()).map(function (x) {
        var o = { email: x.email, nombre: x.nombre, rol: x.rol, activo: si(x.activo) };
        if (R.puede(u, 'GESTIONAR_USUARIOS')) o.adminSistema = si(x.adminSistema);
        return o;
      }),
      delegaciones: delegaciones().filter(function (d) { return asignar || verTodo || mismo(d.de, u.email) || mismo(d.a, u.email); }),
      feriados: store.todos('Feriados').sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }),
      config: R.puede(u, 'CONFIGURAR') ? store.todos('Config').filter(function (x) { return x.clave !== 'PERMISOS'; }) : [],
      parametros: { DIAS_AVISO: cfg.DIAS_AVISO, ESCALAMIENTO: cfg.ESCALAMIENTO, COMPROBANTE_OBLIGATORIO: cfg.COMPROBANTE_OBLIGATORIO, NOMBRE_EMPRESA: cfg.NOMBRE_EMPRESA, URL_MANUAL: cfg.URL_MANUAL, CALENDARIO_MODO: cfg.CALENDARIO_MODO, CALENDARIO_ID: cfg.CALENDARIO_ID }
    };
    if (!verTodo) {
      var mias = {};
      res.vencimientos.forEach(function (v) { mias[v.obligacionId] = true; });
      res.obligaciones = res.obligaciones.filter(function (o) { return mias[o.id] || mismo(o.responsable, u.email) || mismo(o.suplente, u.email); });
    }
    return res;
  };

  A.guardarInstitucion = function (u, d) {
    exigir(u, 'EDITAR_OBLIGACIONES');
    var nombre = String(d.nombre || '').trim();
    if (!nombre) falla('Escribe el nombre de la institución.');
    var datos = { sigla: String(d.sigla || '').trim(), nombre: nombre, portal: String(d.portal || '').trim(), activa: d.activa === undefined ? true : si(d.activa), comprobanteObligatorio: si(d.comprobanteObligatorio) };
    if (d.id && buscar('Instituciones', 'id', d.id)) {
      store.actualizar('Instituciones', d.id, datos);
      registrar(u, 'Editar institución', nombre);
      return { id: d.id };
    }
    var id = efectos.nuevoId('I');
    datos.id = id;
    store.insertar('Instituciones', datos);
    registrar(u, 'Crear institución', nombre);
    return { id: id };
  };

  function validarObligacion(d) {
    var fila = {
      nombre: d.nombre, formulario: d.formulario, institucion: (institucion(d.institucionId) || {}).nombre || d.institucionId,
      periodicidad: d.periodicidad, regla: d.regla, parametro: d.parametro, responsable_email: d.responsable,
      suplente_email: d.suplente, requiere_revision: si(d.requiereRevision) ? 'SI' : 'NO', implica_pago: si(d.implicaPago) ? 'SI' : 'NO', exigir_comprobante: d.comprobante || '', notas: d.notas
    };
    var r = R.validarFila(fila, { usuarios: activos(), instituciones: store.todos('Instituciones') });
    if (r.obligacion.institucionNueva) r.errores.push('Elige una institución del catálogo.');
    if (r.errores.length) falla(r.errores.join(' '));
    return r.obligacion;
  }

  A.guardarObligacion = function (u, d) {
    exigir(u, 'EDITAR_OBLIGACIONES');
    var ob = validarObligacion(d);
    ob.activa = d.activa === undefined ? true : si(d.activa);
    ob.actualizadoEn = efectos.ahora();
    var id = d.id, previa = id ? obligacion(id) : null, actualizados = 0;
    if (previa) {
      store.actualizar('Obligaciones', id, ob);
      if (si(d.aplicarPendientes)) {
        var hoy = efectos.hoy();
        store.todos('Vencimientos').forEach(function (v) {
          if (v.obligacionId !== id || R.estaCerrado(v) || v.fechaVence < hoy) return;
          store.actualizar('Vencimientos', v.id, { responsable: ob.responsable, suplente: ob.suplente, requiereRevision: ob.requiereRevision, implicaPago: ob.implicaPago, actualizadoEn: efectos.ahora() });
          actualizados++;
        });
      }
      registrar(u, 'Editar obligación', ob.nombre + (actualizados ? ' (+' + actualizados + ' pendientes actualizados)' : ''));
    } else {
      id = efectos.nuevoId('OB');
      ob.id = id;
      store.insertar('Obligaciones', ob);
      registrar(u, 'Crear obligación', ob.nombre);
    }
    var creados = 0;
    if (si(d.generar)) creados = generarPara([obligacion(id)], +(d.anio || efectos.hoy().slice(0, 4)), u);
    sincronizarCalendario(15);
    return { id: id, pendientesActualizados: actualizados, creados: creados };
  };

  A.generarVencimientos = function (u, d) {
    exigir(u, 'EDITAR_OBLIGACIONES');
    var anio = parseInt(d.anio, 10);
    if (!(anio >= 2020 && anio <= 2100)) falla('Año no válido.');
    var obs = store.todos('Obligaciones');
    if (d.obligacionIds && d.obligacionIds.length) obs = obs.filter(function (o) { return d.obligacionIds.indexOf(o.id) >= 0; });
    var n = generarPara(obs, anio, u, si(d.incluirPasados));
    registrar(u, 'Generar vencimientos', anio + ': ' + n + ' nuevos' + (si(d.incluirPasados) ? ' (incluye fechas pasadas)' : ''));
    var cal = sincronizarCalendario(20);
    return { creados: n, calendario: cal };
  };

  A.crearVencimiento = function (u, d) {
    if (!R.puede(u, 'ASIGNAR') && !R.puede(u, 'EDITAR_OBLIGACIONES')) falla('No tienes permiso para crear vencimientos.');
    var ob = obligacion(d.obligacionId);
    if (!ob) falla('Elige la obligación.');
    if (!R.esFechaValida(d.fechaVence)) falla('Fecha no válida.');
    var resp = limpiarEmail(d.responsable || ob.responsable), sup = limpiarEmail(d.suplente === undefined ? ob.suplente : d.suplente);
    if (!usuario(resp) || !si(usuario(resp).activo)) falla('El responsable no es un usuario activo.');
    if (sup && (!usuario(sup) || mismo(sup, resp))) falla('El suplente debe ser otro usuario activo.');
    var v = {
      id: efectos.nuevoId('V'), obligacionId: ob.id, periodo: 'M-' + d.fechaVence + '-' + efectos.nuevoId('').slice(-4),
      etiqueta: String(d.etiqueta || '').trim() || R.formatoCorto(d.fechaVence), fechaVence: d.fechaVence, manual: true,
      responsable: resp, suplente: sup, requiereRevision: si(ob.requiereRevision), implicaPago: si(ob.implicaPago), estado: 'PENDIENTE',
      avisos: '', notas: d.notas ? '[' + efectos.hoy() + ' ' + u.email + '] ' + d.notas : '', creadoPor: u.email, creadoEn: efectos.ahora(), actualizadoEn: efectos.ahora()
    };
    store.insertar('Vencimientos', v);
    registrar(u, 'Crear vencimiento', tituloVenc(v) + ' · ' + v.fechaVence);
    try { sincronizarUno(buscar('Vencimientos', 'id', v.id)); } catch (e) { /* se reintenta en la tarea diaria */ }
    return { id: v.id };
  };

  A.cambiarEstado = function (u, d) {
    var v = vencimiento(d.id), hoy = efectos.hoy(), accion = d.accion;
    var motivo = R.motivoNoPuede(u, v, accion, { delegaciones: delegaciones(), hoy: hoy, usuarios: usuarios() });
    if (motivo) falla(motivo);
    var cfg = config(), cambios = { estado: R.NUEVO_ESTADO[accion], actualizadoEn: efectos.ahora() };
    var nota = String(d.nota || '').trim();
    if (nota) cambios.notas = (v.notas ? v.notas + '\n' : '') + '[' + hoy + ' ' + u.email + '] ' + nota;
    if (accion === 'PREPARAR') { cambios.preparadoPor = u.email; cambios.preparadoEn = efectos.ahora(); }
    if (accion === 'REVISAR') { cambios.revisadoPor = u.email; cambios.revisadoEn = efectos.ahora(); }
    if (accion === 'RECHAZAR') {
      if (!nota) falla('Escribe el motivo de la devolución.');
      cambios.revisadoPor = ''; cambios.revisadoEn = '';
    }
    if (accion === 'PRESENTAR') {
      var fecha = d.fecha || hoy;
      if (!R.esFechaValida(fecha) || fecha > hoy) falla('La fecha de presentación no puede ser futura.');
      if (d.comprobante && d.comprobante.base64) {
        var ob = obligacion(v.obligacionId) || {}, inst = institucion(ob.institucionId) || {};
        var nombre = [v.fechaVence, ob.formulario || ob.nombre, v.etiqueta].join(' ').replace(/[\\/:*?"<>|]+/g, '-') + ' - ' + (d.comprobante.nombre || 'comprobante');
        var g = efectos.drive.guardar({ nombre: nombre, mime: d.comprobante.mime, base64: d.comprobante.base64 },
          [v.fechaVence.slice(0, 4), inst.sigla || inst.nombre || 'Otras', v.fechaVence.slice(0, 7)]);
        if (typeof g === 'string') g = { url: g, id: g };
        cambios.comprobanteUrl = g.url; cambios.comprobanteId = g.id; cambios.comprobanteNombre = nombre;
      }
      if (requiereComprobante(v) && !cambios.comprobanteUrl && !v.comprobanteUrl) {
        var instR = institucion((obligacion(v.obligacionId) || {}).institucionId) || {};
        falla('Esta obligación exige comprobante' + (instR.sigla || instR.nombre ? ' (' + (instR.sigla || instR.nombre) + ')' : '') + '. Adjunta la constancia de presentación.');
      }
      cambios.presentadoPor = u.email; cambios.presentadoEn = fecha;
      if (!v.preparadoPor) { cambios.preparadoPor = u.email; cambios.preparadoEn = efectos.ahora(); }
    }
    if (accion === 'PAGAR') cambios.pagadoEn = d.fecha && R.esFechaValida(d.fecha) ? d.fecha : hoy;
    if (accion === 'REABRIR') {
      cambios.presentadoPor = ''; cambios.presentadoEn = ''; cambios.pagadoEn = ''; cambios.revisadoPor = ''; cambios.revisadoEn = '';
      cambios.preparadoPor = ''; cambios.preparadoEn = '';
    }
    store.actualizar('Vencimientos', v.id, cambios);
    var nv = buscar('Vencimientos', 'id', v.id);
    registrar(u, R.NOMBRE_ACCION[accion], tituloVenc(nv) + (nota ? ' — ' + nota : ''));

    // avisos del flujo de revisión
    var titulo = tituloVenc(nv);
    if (accion === 'PREPARAR' && si(nv.requiereRevision)) {
      var prep = usuario(u.email);
      var revisores = activos().filter(function (x) { return R.puedeAprobar(x, prep); }).map(function (x) { return x.email; });
      enviar(revisores, 'Por revisar: ' + titulo, 'Hay una tarea lista para revisión',
        '<p><b>' + esc(nombreDe(u.email)) + '</b> preparó <b>' + esc(titulo) + '</b>, que vence el ' + esc(R.formatoLargo(nv.fechaVence)) + '.</p><p>Entra a la app para aprobarla o devolverla.</p>');
    }
    if ((accion === 'REVISAR' || accion === 'RECHAZAR') && v.preparadoPor) {
      enviar([v.preparadoPor], (accion === 'REVISAR' ? 'Aprobada: ' : 'Devuelta: ') + titulo,
        accion === 'REVISAR' ? 'Tu trabajo fue aprobado' : 'Tu trabajo fue devuelto',
        '<p><b>' + esc(titulo) + '</b> — ' + (accion === 'REVISAR' ? 'ya puede presentarse.' : 'motivo: ' + esc(nota)) + '</p>');
    }
    try { sincronizarUno(nv); } catch (e) { /* tarea diaria */ }
    return { vencimiento: buscar('Vencimientos', 'id', v.id) };
  };

  A.reasignar = function (u, d) {
    exigir(u, 'ASIGNAR', 'Solo gerentes y coordinador pueden reasignar.');
    var v = vencimiento(d.id);
    var resp = limpiarEmail(d.responsable), sup = limpiarEmail(d.suplente);
    var ur = usuario(resp);
    if (!ur || !si(ur.activo) || !R.puede(ur, 'EJECUTAR')) falla('El responsable debe ser un usuario activo que pueda ejecutar tareas.');
    if (sup) { var us = usuario(sup); if (!us || !si(us.activo) || !R.puede(us, 'EJECUTAR') || mismo(sup, resp)) falla('El suplente debe ser otro usuario activo que pueda ejecutar tareas.'); }
    store.actualizar('Vencimientos', v.id, { responsable: resp, suplente: sup, actualizadoEn: efectos.ahora() });
    var nv = buscar('Vencimientos', 'id', v.id);
    registrar(u, 'Reasignar', tituloVenc(nv) + ' → ' + resp + (sup ? ' / ' + sup : ''));
    enviar([resp, sup], 'Te asignaron: ' + tituloVenc(nv), 'Tienes una nueva tarea asignada',
      '<p><b>' + esc(tituloVenc(nv)) + '</b> vence el <b>' + esc(R.formatoLargo(nv.fechaVence)) + '</b>.</p><p>Responsable: ' + esc(nombreDe(resp)) + (sup ? '<br>Suplente: ' + esc(nombreDe(sup)) : '') + '</p>');
    try { sincronizarUno(nv); } catch (e) { /* tarea diaria */ }
    return { vencimiento: nv };
  };

  // --- carga masiva --------------------------------------------------------
  A.importar = function (u, d) {
    exigir(u, 'CARGA_MASIVA');
    var filas = d.filas || [];
    if (!filas.length) falla('El archivo no tiene filas.');
    if (filas.length > 500) falla('Máximo 500 filas por carga.');
    var ctx = { usuarios: activos(), instituciones: store.todos('Instituciones') };
    var obs = store.todos('Obligaciones'), vistos = {};
    var resultado = filas.map(function (f, i) {
      var r = R.validarFila(f, ctx), ob = r.obligacion;
      var llave = R.normalizar(ob.nombre) + '|' + R.normalizar(ob.formulario);
      if (vistos[llave]) r.errores.push('Fila repetida en el archivo (misma obligación y formulario que la fila ' + vistos[llave] + ').');
      vistos[llave] = i + 2;
      var previa = obs.filter(function (o) { return R.normalizar(o.nombre) + '|' + R.normalizar(o.formulario) === llave; })[0];
      return { fila: i + 2, nombre: ob.nombre, errores: r.errores, accion: previa ? 'actualizar' : 'crear', id: previa ? previa.id : null, obligacion: ob };
    });
    var validas = resultado.filter(function (r) { return !r.errores.length; });
    var res = { total: filas.length, validas: validas.length, conErrores: filas.length - validas.length, filas: resultado.map(function (r) { return { fila: r.fila, nombre: r.nombre, errores: r.errores, accion: r.accion }; }) };
    if (si(d.simular)) return res;
    if (!validas.length) falla('Ninguna fila es válida; corrige el archivo.');
    var nuevasInst = {}, ids = [];
    validas.forEach(function (r) {
      var ob = r.obligacion;
      if (ob.institucionNueva) {
        var k = R.normalizar(ob.institucionNueva);
        if (!nuevasInst[k]) {
          nuevasInst[k] = efectos.nuevoId('I');
          store.insertar('Instituciones', { id: nuevasInst[k], sigla: '', nombre: ob.institucionNueva, portal: '', activa: true });
        }
        ob.institucionId = nuevasInst[k];
      }
      delete ob.institucionNueva;
      ob.actualizadoEn = efectos.ahora();
      if (r.id) { store.actualizar('Obligaciones', r.id, ob); ids.push(r.id); }
      else { ob.id = efectos.nuevoId('OB'); store.insertar('Obligaciones', ob); ids.push(ob.id); }
    });
    var anio = parseInt(d.anio, 10) || +efectos.hoy().slice(0, 4);
    var creados = si(d.generar === undefined ? true : d.generar) ? generarPara(store.todos('Obligaciones').filter(function (o) { return ids.indexOf(o.id) >= 0; }), anio, u) : 0;
    registrar(u, 'Carga masiva', validas.length + ' obligaciones, ' + creados + ' vencimientos ' + anio + ', ' + res.conErrores + ' filas con error');
    sincronizarCalendario(20);
    res.importadas = validas.length;
    res.vencimientosCreados = creados;
    return res;
  };

  // --- usuarios ------------------------------------------------------------
  A.guardarUsuario = function (u, d) {
    exigir(u, 'GESTIONAR_USUARIOS');
    var email = limpiarEmail(d.email);
    if (!esEmail(email)) falla('Correo no válido.');
    if (!R.ROLES[d.rol]) falla('Rol no válido.');
    var datos = { nombre: String(d.nombre || '').trim() || email, rol: d.rol, adminSistema: si(d.adminSistema), activo: d.activo === undefined ? true : si(d.activo) };
    var previo = usuario(email);
    if (previo) {
      if (mismo(email, u.email) && (!datos.activo || !R.puede(Object.assign({}, previo, datos), 'GESTIONAR_USUARIOS'))) falla('No puedes quitarte tu propio acceso de administración.');
      store.actualizar('Usuarios', previo.email, datos);
      registrar(u, 'Editar usuario', email + ' · ' + R.ROLES[d.rol].nombre + (datos.adminSistema ? ' · admin' : '') + (datos.activo ? '' : ' · inactivo'));
    } else {
      datos.email = email; datos.creadoEn = efectos.ahora();
      store.insertar('Usuarios', datos);
      registrar(u, 'Crear usuario', email + ' · ' + R.ROLES[d.rol].nombre);
      compartirCalendario();
      enviar([email], 'Acceso a la app de vencimientos', 'Te dieron acceso a la app de vencimientos',
        '<p>Hola ' + esc(datos.nombre) + ', ya puedes entrar con tu correo <b>' + esc(email) + '</b>. Tu rol es <b>' + esc(R.ROLES[d.rol].nombre) + '</b>.</p>');
    }
    return { email: email };
  };

  // --- delegaciones --------------------------------------------------------
  A.crearDelegacion = function (u, d) {
    var de = limpiarEmail(d.de || u.email), a = limpiarEmail(d.a);
    if (!mismo(de, u.email) && !R.puede(u, 'ASIGNAR')) falla('Solo puedes registrar delegaciones propias.');
    var ua = usuario(a);
    if (!ua || !si(ua.activo) || !R.puede(ua, 'EJECUTAR')) falla('Elige a un usuario activo que pueda ejecutar tareas.');
    if (mismo(de, a)) falla('No puedes delegarte a ti mismo.');
    if (!R.esFechaValida(d.desde) || !R.esFechaValida(d.hasta) || d.hasta < d.desde) falla('Revisa las fechas.');
    var id = efectos.nuevoId('D');
    store.insertar('Delegaciones', { id: id, de: de, a: a, desde: d.desde, hasta: d.hasta, motivo: String(d.motivo || '').trim(), creadoPor: u.email, creadoEn: efectos.ahora() });
    registrar(u, 'Crear delegación', de + ' → ' + a + ' del ' + d.desde + ' al ' + d.hasta);
    enviar([a], 'Cubrirás las tareas de ' + nombreDe(de), 'Te asignaron una delegación temporal',
      '<p>Del <b>' + esc(R.formatoLargo(d.desde)) + '</b> al <b>' + esc(R.formatoLargo(d.hasta)) + '</b> recibirás los avisos y podrás ejecutar las tareas de <b>' + esc(nombreDe(de)) + '</b>.</p>');
    return { id: id };
  };
  A.eliminarDelegacion = function (u, d) {
    var del = buscar('Delegaciones', 'id', d.id);
    if (!del) falla('No existe la delegación.');
    if (!mismo(del.de, u.email) && !mismo(del.creadoPor, u.email) && !R.puede(u, 'ASIGNAR')) falla('No puedes eliminar esta delegación.');
    store.eliminar('Delegaciones', del.id);
    registrar(u, 'Eliminar delegación', del.de + ' → ' + del.a);
    return { ok: true };
  };

  // --- feriados y configuración -------------------------------------------
  A.guardarFeriado = function (u, d) {
    exigir(u, 'CONFIGURAR');
    if (!R.esFechaValida(d.fecha)) falla('Fecha no válida.');
    var motivo = String(d.motivo || '').trim() || 'Asueto';
    if (buscar('Feriados', 'fecha', d.fecha)) store.actualizar('Feriados', d.fecha, { motivo: motivo });
    else store.insertar('Feriados', { fecha: d.fecha, motivo: motivo });
    var n = recalcularFechas(d.fecha.slice(0, 4));
    registrar(u, 'Guardar feriado', d.fecha + ' ' + motivo + (n ? ' (' + n + ' fechas recalculadas)' : ''));
    return { recalculados: n };
  };
  A.eliminarFeriado = function (u, d) {
    exigir(u, 'CONFIGURAR');
    if (!buscar('Feriados', 'fecha', d.fecha)) falla('No existe ese feriado.');
    store.eliminar('Feriados', d.fecha);
    var n = recalcularFechas(String(d.fecha).slice(0, 4));
    registrar(u, 'Eliminar feriado', d.fecha + (n ? ' (' + n + ' fechas recalculadas)' : ''));
    return { recalculados: n };
  };
  var EDITABLES = ['NOMBRE_EMPRESA', 'URL_APP', 'URL_MANUAL', 'CORREO_RESPUESTA', 'CORREO_REMITENTE', 'CALENDARIO_MODO', 'DIAS_AVISO', 'ESCALAMIENTO', 'RESUMEN_SEMANAL', 'CALENDARIO_DIAS', 'COMPROBANTE_OBLIGATORIO'];
  A.guardarConfig = function (u, d) {
    exigir(u, 'CONFIGURAR');
    var vals = d.valores || {}, n = 0;
    Object.keys(vals).forEach(function (k) {
      if (EDITABLES.indexOf(k) < 0) return;
      var v = String(vals[k] == null ? '' : vals[k]).trim();
      if ((k === 'DIAS_AVISO') && listaNumeros(v).some(function (x) { return x < 0 || x > 60; })) falla('Días de aviso: números de 0 a 60 separados por coma.');
      if ((k === 'CORREO_RESPUESTA' || k === 'CORREO_REMITENTE') && v && !esEmail(v)) falla('Correo no válido: ' + v);
      if (k === 'CALENDARIO_MODO' && ['INVITACION', 'COMPARTIDO'].indexOf(v.toUpperCase()) < 0) falla('Modo de calendario: INVITACION o COMPARTIDO.');
      if (k === 'CALENDARIO_MODO') v = v.toUpperCase();
      if (k === 'ESCALAMIENTO' && listaNumeros(v).length !== 3) falla('Escalamiento: tres números (coordinador, gerente de finanzas, gerente general).');
      var desc = (C.CONFIG.filter(function (x) { return x[0] === k; })[0] || [])[2] || '';
      if (buscar('Config', 'clave', k)) store.actualizar('Config', k, { valor: v }); else store.insertar('Config', { clave: k, valor: v, descripcion: desc });
      n++;
    });
    if (vals.CALENDARIO_MODO !== undefined) {
      store.todos('Vencimientos').forEach(function (x) { if (x.eventoFirma) store.actualizar('Vencimientos', x.id, { eventoFirma: '' }); });
      compartirCalendario();
      sincronizarCalendario(40);
    }
    registrar(u, 'Guardar configuración', Object.keys(vals).join(', '));
    return { guardados: n };
  };

  A.guardarPermisos = function (u, d) {
    exigir(u, 'GESTIONAR_USUARIOS');
    var mapa = d.restablecer ? null : (d.mapa || {});
    var limpio = null;
    if (mapa) {
      limpio = {};
      Object.keys(R.PERMISOS_BASE).forEach(function (p) {
        limpio[p] = (Array.isArray(mapa[p]) ? mapa[p] : R.PERMISOS_BASE[p]).filter(function (r) { return R.ROLES[r] || r === 'ADMIN'; });
      });
    }
    var antes = JSON.stringify(R.PERMISOS);
    R.establecerPermisos(limpio);
    if (!R.puede(u, 'GESTIONAR_USUARIOS')) { R.establecerPermisos(JSON.parse(antes)); falla('Ese cambio te quitaría el permiso de gestionar usuarios. Marca tu rol o pide a un Administrador del sistema que lo haga.'); }
    var valor = limpio ? JSON.stringify(limpio) : '';
    if (buscar('Config', 'clave', 'PERMISOS')) store.actualizar('Config', 'PERMISOS', { valor: valor });
    else store.insertar('Config', { clave: 'PERMISOS', valor: valor, descripcion: 'Matriz de permisos por rol (se edita desde la app)' });
    registrar(u, 'Cambiar permisos', limpio ? 'Matriz personalizada' : 'Permisos por omisión');
    return { permisosRoles: JSON.parse(JSON.stringify(R.PERMISOS)) };
  };

  function comprobantePermitido(u, id) {
    var v = vencimiento(id);
    if (!R.puedeVer(u, v, delegaciones(), efectos.hoy()) || !puedeVerComprobante(u, v)) falla('No tienes permiso para descargar este comprobante.');
    if (!v.comprobanteId && !v.comprobanteUrl) falla('Este vencimiento no tiene comprobante.');
    return v;
  }
  A.descargarComprobante = function (u, d) {
    var v = comprobantePermitido(u, d.id);
    var a = efectos.drive.leer(v.comprobanteId || v.comprobanteUrl);
    registrar(u, 'Descargar comprobante', tituloVenc(v));
    return { nombre: a.nombre || v.comprobanteNombre || 'comprobante', mime: a.mime, base64: a.base64 };
  };
  A.descargarComprobantes = function (u, d) {
    exigir(u, 'DESCARGAR_COMPROBANTES', 'No tienes permiso para descargar comprobantes.');
    var ids = (d.ids || []).slice(0, 80);
    var lista = [];
    ids.forEach(function (id) {
      var v = buscar('Vencimientos', 'id', id);
      if (!v || (!v.comprobanteId && !v.comprobanteUrl)) return;
      var ob = obligacion(v.obligacionId) || {}, inst = institucion(ob.institucionId) || {};
      lista.push({ ref: v.comprobanteId || v.comprobanteUrl, carpeta: (inst.sigla || inst.nombre || 'Otras').replace(/[\\/:*?"<>|]+/g, '-'), nombre: v.comprobanteNombre || (v.fechaVence + ' ' + (ob.formulario || ob.nombre)) });
    });
    if (!lista.length) falla('No hay comprobantes en la selección.');
    var z = efectos.drive.zip(lista, 'comprobantes-' + efectos.hoy() + '.zip');
    registrar(u, 'Descargar comprobantes (ZIP)', lista.length + ' archivo(s)');
    return { nombre: z.nombre, mime: 'application/zip', base64: z.base64, cantidad: lista.length };
  };

  A.bitacora = function (u, d) {
    exigir(u, 'VER_BITACORA');
    var lim = Math.min(parseInt((d || {}).limite, 10) || 300, 2000);
    return store.todos('Bitacora').sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).slice(0, lim);
  };

  A.probarCorreo = function (u) {
    exigir(u, 'CONFIGURAR');
    enviar([u.email], 'Prueba de correo', 'El correo funciona', '<p>Si lees esto, los avisos llegarán sin problema.</p>');
    return { ok: true };
  };

  // -------------------------------------------------------------------------
  // tarea diaria: avisos, escalamiento, calendario y resumen semanal
  // -------------------------------------------------------------------------
  function tareaDiaria() {
    aplicarPermisos();
    var cfg = config(), hoy = efectos.hoy(), dl = delegaciones();
    var dias = listaNumeros(cfg.DIAS_AVISO).sort(function (a, b) { return b - a; });
    var esc3 = listaNumeros(cfg.ESCALAMIENTO);
    var niveles = [
      { clave: 'E1', dias: esc3[0] === undefined ? 1 : esc3[0], roles: ['COORDINADOR'], nombre: 'Coordinación' },
      { clave: 'E2', dias: esc3[1] === undefined ? 0 : esc3[1], roles: ['GERENTE_FINANZAS'], nombre: 'Gerencia de Finanzas' },
      { clave: 'E3', dias: esc3[2] === undefined ? -1 : esc3[2], roles: ['GERENTE_GENERAL'], nombre: 'Gerencia General' }
    ];
    var r = { avisos: 0, escalamientos: 0, correos: 0, resumen: 0 };
    var lista = store.todos('Vencimientos').filter(function (v) { return !R.estaCerrado(v) && v.fechaVence; });
    lista.forEach(function (v) {
      var dr = R.diasRestantes(v, hoy);
      var enviados = String(v.avisos || '').split(',').filter(Boolean), nuevos = [];
      var titulo = tituloVenc(v);
      // aviso al responsable, suplente y quien los cubra
      var pend = dias.filter(function (d) { return dr <= d && enviados.indexOf('A' + d) < 0; });
      if (pend.length && dr >= 0) {
        var cuando = dr === 0 ? 'vence HOY' : dr === 1 ? 'vence mañana' : 'vence en ' + dr + ' días';
        r.correos += enviar(R.atiendenHoy(v, dl, hoy), (dr <= 1 ? '⚠ ' : '') + titulo + ' ' + cuando, titulo + ' ' + cuando,
          '<p>Fecha límite: <b>' + esc(R.formatoLargo(v.fechaVence)) + '</b>.</p><p>Estado: ' + esc(R.ESTADOS[v.estado]) + '. Responsable: ' + esc(nombreDe(v.responsable)) + (v.suplente ? ' · Suplente: ' + esc(nombreDe(v.suplente)) : '') + '</p>');
        pend.forEach(function (d) { nuevos.push('A' + d); });
        r.avisos++;
      } else if (dr < 0 && enviados.indexOf('AV') < 0) {
        r.correos += enviar(R.atiendenHoy(v, dl, hoy), '⛔ Vencida: ' + titulo, 'Esta obligación ya venció sin presentarse',
          '<p><b>' + esc(titulo) + '</b> vencía el ' + esc(R.formatoLargo(v.fechaVence)) + '. Si ya se presentó, márcala como presentada en la app.</p>');
        nuevos.push('AV');
        pend.forEach(function (d) { nuevos.push('A' + d); });
      }
      // escalamiento por niveles (si hay varios pendientes a la vez, un solo correo para todos)
      var niv = niveles.filter(function (n) { return dr <= n.dias && enviados.indexOf(n.clave) < 0; });
      if (niv.length) {
        var para = activos().filter(function (x) { return niv.some(function (n) { return n.roles.indexOf(x.rol) >= 0; }); }).map(function (x) { return x.email; });
        r.correos += enviar(para, '[Escalamiento] ' + titulo + (dr < 0 ? ' — vencida' : dr === 0 ? ' — vence hoy' : ' — vence en ' + dr + ' día(s)'),
          'Escalamiento a ' + niv.map(function (n) { return n.nombre; }).join(', '),
          '<p><b>' + esc(titulo) + '</b> ' + (dr < 0 ? 'venció' : 'vence') + ' el <b>' + esc(R.formatoLargo(v.fechaVence)) + '</b> y aún no está presentada.</p>' +
          '<p>Estado: ' + esc(R.ESTADOS[v.estado]) + '<br>Responsable: ' + esc(nombreDe(v.responsable)) + '<br>Suplente: ' + esc(v.suplente ? nombreDe(v.suplente) : '—') + '</p>');
        niv.forEach(function (n) { nuevos.push(n.clave); });
        r.escalamientos++;
      }
      if (nuevos.length) store.actualizar('Vencimientos', v.id, { avisos: enviados.concat(nuevos).join(',') });
    });

    // resumen semanal (lunes)
    if (si(cfg.RESUMEN_SEMANAL) && R.diaSemana(hoy) === 1) {
      var fin = R.sumarDias(hoy, 7);
      var semana = store.todos('Vencimientos').filter(function (v) { return !R.estaCerrado(v) && v.fechaVence <= fin; })
        .sort(function (a, b) { return a.fechaVence < b.fechaVence ? -1 : 1; });
      activos().forEach(function (x) {
        var suyas = R.puede(x, 'VER_TODO') ? semana : semana.filter(function (v) { return R.atiendenHoy(v, dl, hoy).some(function (e) { return mismo(e, x.email); }); });
        if (!suyas.length) return;
        r.correos += enviar([x.email], 'Resumen semanal: ' + suyas.length + ' vencimiento(s) por atender', 'Tu semana', tablaVencs(suyas, hoy));
        r.resumen++;
      });
    }
    r.calendario = sincronizarCalendario(60);
    r.compartido = compartirCalendario();
    registrar(null, 'Tarea diaria', JSON.stringify(r));
    return r;
  }

  // -------------------------------------------------------------------------
  // instalación
  // -------------------------------------------------------------------------
  function instalar(adminEmail, adminNombre) {
    adminEmail = limpiarEmail(adminEmail);
    if (!usuarios().length) {
      if (!esEmail(adminEmail)) falla('Correo del administrador no válido.');
      store.insertar('Usuarios', { email: adminEmail, nombre: adminNombre || adminEmail, rol: 'GERENTE_FINANZAS', adminSistema: true, activo: true, creadoEn: efectos.ahora() });
    }
    var resp = adminEmail || usuarios()[0].email;
    if (!store.todos('Instituciones').length) C.INSTITUCIONES.forEach(function (i) { store.insertar('Instituciones', Object.assign({ activa: true }, i)); });
    if (!store.todos('Obligaciones').length) C.OBLIGACIONES.forEach(function (o) {
      store.insertar('Obligaciones', Object.assign({ responsable: resp, suplente: '', activa: true, verificar: !!o.verificar, notas: o.verificar ? 'Verificar plazo con el contador o auditor fiscal.' : '', actualizadoEn: efectos.ahora() }, o));
    });
    if (!store.todos('Feriados').length) C.FERIADOS.forEach(function (f) { store.insertar('Feriados', f); });
    var hay = {};
    store.todos('Config').forEach(function (x) { hay[x.clave] = true; });
    C.CONFIG.forEach(function (x) { if (!hay[x[0]]) store.insertar('Config', { clave: x[0], valor: x[1], descripcion: x[2] }); });
    return { ok: true };
  }

  /** Ejecuta una acción con un usuario ya autenticado (email). */
  function ejecutar(accion, email, datos) {
    var u = usuario(email);
    if (!u || !si(u.activo)) falla('Tu usuario no está registrado o está inactivo. Pide acceso al administrador.');
    if (!A[accion]) falla('Acción desconocida: ' + accion);
    aplicarPermisos();
    return A[accion](u, datos || {});
  }

  return {
    ejecutar: ejecutar, acciones: A, tareaDiaria: tareaDiaria, instalar: instalar, config: config,
    usuario: usuario, sincronizarCalendario: sincronizarCalendario, recalcularFechas: recalcularFechas
  };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { crearNucleo: crearNucleo, TABLAS: TABLAS, ErrorApp: ErrorApp, VERSION_APP: VERSION_APP };
