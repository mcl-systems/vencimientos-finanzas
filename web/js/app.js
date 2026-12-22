/* Interfaz de la app de vencimientos. */
(function () {
  'use strict';
  var R = Reglas;
  var S = { sesion: null, datos: null, vista: 'panel', mesCal: null, filtros: { anio: '', mes: '', inst: '', resp: '', estado: 'ABIERTOS', q: '' }, anioInd: null };
  var raiz = document.getElementById('raiz');

  // ---------------------------------------------------------------------------
  // utilidades
  // ---------------------------------------------------------------------------
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function puede(p) { return !!(S.sesion && S.sesion.permisos[p]); }
  function yo() { return S.sesion.usuario.email; }
  function hoy() { return (S.datos && S.datos.hoy) || S.sesion.hoy; }
  function usuarioDe(e) { return (S.datos.usuarios || []).filter(function (u) { return R.mismo(u.email, e); })[0]; }
  function nombre(e) { var u = usuarioDe(e); return u ? u.nombre : (e || '—'); }
  function ob(id) { return S.datos.obligaciones.filter(function (o) { return o.id === id; })[0] || {}; }
  function inst(id) { return S.datos.instituciones.filter(function (i) { return i.id === id; })[0] || {}; }
  function est(v) { return R.estadoEfectivo(v, hoy()); }
  function chip(v) { var e = est(v); return '<span class="chip e-' + e + '">' + R.ESTADOS[e] + '</span>'; }
  function tituloV(v) { var o = ob(v.obligacionId); return (o.formulario ? o.formulario + ' · ' : '') + (o.nombre || 'Vencimiento'); }
  // urgencia: rojo (atrasada), ambar (≤2 días), neutro, verde (cerrada)
  function urgencia(v) {
    if (R.estaCerrado(v)) return 'verde';
    var d = R.diasRestantes(v, hoy());
    return d < 0 ? 'rojo' : d <= 2 ? 'ambar' : 'neutro';
  }
  function textoDias(v) {
    var d = R.diasRestantes(v, hoy());
    return d < 0 ? 'Atrasada ' + (-d) + (d === -1 ? ' día' : ' días') : d === 0 ? 'Vence hoy' : d === 1 ? 'Vence mañana' : 'Faltan ' + d + ' días';
  }
  function diasTxt(v) {
    if (R.estaCerrado(v)) return R.aTiempo(v) === false ? '<span class="cuenta ambar">' + ico('alerta', 13) + 'Presentada tarde</span>' : '<span class="cuenta verde">' + ico('check', 13) + (v.estado === 'ANULADA' ? 'Anulada' : 'Cumplida') + '</span>';
    var u = urgencia(v);
    return '<span class="cuenta ' + (u === 'neutro' ? '' : u) + '">' + (u === 'rojo' ? ico('alerta', 13) : ico('reloj', 13)) + textoDias(v) + '</span>';
  }
  var ICONOS = {
    inicio: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    tareas: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
    calendario: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    bandera: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    subir: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>',
    grafica: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    equipo: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.6.2 4.4 2 5 5.4"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    correo: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    alerta: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    salir: '<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3"/><path d="M10 16l-4-4 4-4M6 12h10"/>',
    escudo: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    campana: '<path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    descargar: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 18v1a1 1 0 001 1h14a1 1 0 001-1v-1"/>',
    rayo: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2"/><path d="M12 17v.01"/>',
    revisar: '<path d="M4 12s3-6.5 8-6.5S20 12 20 12s-3 6.5-8 6.5S4 12 4 12z"/><circle cx="12" cy="12" r="2.5"/>'
  };
  function ico(n, t) { var s = t || 18; return '<svg class="ico-svg" style="width:' + s + 'px;height:' + s + 'px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[n] || '') + '</svg>'; }
  var COLORES_AV = ['#0e8f6f', '#2563eb', '#9333ea', '#d97706', '#db2777', '#0891b2', '#4d7c0f', '#b45309'];
  function avatar(email, chico) {
    var n = nombre(email) || '?', ini = n.split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase();
    var hsh = 0; String(email || '').split('').forEach(function (ch) { hsh = (hsh * 31 + ch.charCodeAt(0)) | 0; });
    return '<span class="avatar' + (chico ? ' chico' : '') + '" style="background:' + COLORES_AV[Math.abs(hsh) % COLORES_AV.length] + '" title="' + h(n) + '">' + h(ini) + '</span>';
  }
  function primerNombre(e) { return String(nombre(e) || '').split(' ')[0]; }
  function saludoHora() { var hr = new Date().getHours(); return hr < 12 ? 'Buenos días' : hr < 18 ? 'Buenas tardes' : 'Buenas noches'; }
  function leerPref(k) { try { return localStorage.getItem('venc.pref.' + k); } catch (e) { return null; } }
  function guardarPref(k, v) { try { localStorage.setItem('venc.pref.' + k, v); } catch (e) { /* sin almacenamiento */ } }
  function enlaceCalendario() {
    var p = (S.datos && S.datos.parametros) || {};
    if (String(p.CALENDARIO_MODO || '').toUpperCase() !== 'COMPARTIDO' || !p.CALENDARIO_ID) return '';
    return 'https://calendar.google.com/calendar/u/0/r?cid=' + encodeURIComponent(p.CALENDARIO_ID);
  }
  function bannerCalendario() {
    if (!enlaceCalendario() || leerPref('calOk')) return '';
    return '<div class="aviso-info" id="avcal">' + ico('calendario') + '<span style="flex:1">Agrega el calendario <b>Vencimientos fiscales</b> a tu Google Calendar: verás todas las fechas y recibirás la notificación en tu computadora.</span><a class="btn primario chico" href="' + h(enlaceCalendario()) + '" target="_blank" rel="noopener">Agregar</a><button class="btn enlace" id="calok">Ya lo agregué</button></div>';
  }
  function enlazarBannerCalendario(c) {
    if ($('#calok', c)) $('#calok', c).onclick = function () { guardarPref('calOk', '1'); $('#avcal').remove(); };
  }
  function vacio(titulo, texto, icono) { return '<div class="vacio"><span class="ico-vacio">' + ico(icono || 'check', 26) + '</span><b>' + titulo + '</b>' + (texto ? '<span>' + texto + '</span>' : '') + '</div>'; }
  function ejecutores() { return (S.datos.usuarios || []).filter(function (u) { return u.activo !== false && R.puede(Object.assign({ activo: true }, u), 'EJECUTAR'); }); }
  function opcionesUsuarios(sel, vacio) {
    return (vacio ? '<option value="">' + h(vacio) + '</option>' : '') + ejecutores().map(function (u) {
      return '<option value="' + h(u.email) + '"' + (R.mismo(u.email, sel) ? ' selected' : '') + '>' + h(u.nombre) + ' · ' + h((R.ROLES[u.rol] || {}).nombre) + '</option>';
    }).join('');
  }
  function toast(msg, error) {
    var t = document.createElement('div');
    t.className = 'toast' + (error ? ' error' : '');
    t.textContent = msg;
    $('#toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, error ? 6000 : 3500);
  }
  var cargas = 0;
  var escrituras = 0;
  function cargando(si) {
    cargas += si ? 1 : -1;
    var b = $('.cargando');
    if (cargas > 0 && !b) { b = document.createElement('div'); b.className = 'cargando'; document.body.appendChild(b); }
    if (cargas <= 0 && b) { b.remove(); cargas = 0; }
  }
  // Si se pulsa dos veces el mismo botón mientras el servidor responde, se reutiliza la misma solicitud:
  // así no se crean registros ni correos dobles. Mientras se guarda, los botones de acción quedan en pausa.
  var enCurso = {}, LECTURAS = { datos: 1, sesion: 1, bitacora: 1, configPublica: 1, historialObligacion: 1, previaEliminarObligacion: 1, descargarComprobante: 1, descargarComprobantes: 1 };
  function llamar(accion, datos) {
    var escribe = !LECTURAS[accion], clave = accion + '|' + JSON.stringify(datos || {});
    if (enCurso[clave]) return enCurso[clave];
    cargando(true);
    if (escribe) { escrituras++; document.body.classList.add('guardando'); }
    var fin = function () {
      cargando(false); delete enCurso[clave];
      if (escribe && --escrituras <= 0) { escrituras = 0; document.body.classList.remove('guardando'); }
    };
    var envio = escribe ? Object.assign({}, datos || {}, { _sol: Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }) : datos;
    var p = API.llamar(accion, envio).then(function (r) { fin(); return r; }, function (e) {
      fin();
      if (e.sesion) { S.sesion = null; pantallaAcceso(e.message); }
      throw e;
    });
    enCurso[clave] = p;
    return p;
  }
  function accion(nombreAccion, datos, exito) {
    return llamar(nombreAccion, datos).then(function (r) {
      if (exito) toast(typeof exito === 'function' ? exito(r) : exito);
      return recargar().then(function () { return r; });
    }).catch(function (e) { if (!e.sesion) toast(e.message, true); throw e; });
  }
  function aplicarPermisos() {
    if (!S.datos || !S.sesion) return;
    R.establecerPermisos(S.datos.permisosRoles || null);
    S.sesion.permisos = R.permisosDe(Object.assign({ activo: true }, S.sesion.usuario));
  }
  function recargar() { return llamar('datos').then(function (d) { S.datos = d; aplicarPermisos(); pintar(); }); }
  function descargarBase64(r) {
    var bin = atob(r.base64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([arr], { type: r.mime || 'application/octet-stream' }));
    a.download = r.nombre || 'archivo'; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function bajarComprobante(id) {
    llamar('descargarComprobante', { id: id }).then(function (r) { descargarBase64(r); toast('Descargando ' + r.nombre); }).catch(function (e) { toast(e.message, true); });
  }
  function descargar(nombreArchivo, texto, tipo) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + texto], { type: tipo || 'text/csv;charset=utf-8' }));
    a.download = nombreArchivo; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csvCelda(x) { x = String(x == null ? '' : x); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }

  // ---------------------------------------------------------------------------
  // modal
  // ---------------------------------------------------------------------------
  function modal(titulo, cuerpo, pie, opciones) {
    cerrarModal();
    opciones = opciones || {};
    var foco = document.activeElement;
    var v = document.createElement('div');
    v.className = 'velo' + (opciones.lado ? ' lado' : ''); v.id = 'velo';
    v.innerHTML = '<div class="modal' + (opciones.ancho ? ' ancho' : '') + (opciones.clase ? ' ' + opciones.clase : '') + '" role="dialog" aria-modal="true" aria-labelledby="mt">' +
      (opciones.sinCabecera ? '' : '<header><div><h3 id="mt">' + titulo + '</h3>' + (opciones.sub ? '<div class="muted peq">' + opciones.sub + '</div>' : '') + '</div><button class="cerrar" aria-label="Cerrar">' + ico('x', 18) + '</button></header>') +
      '<div class="cuerpo">' + cuerpo + '</div>' + (pie ? '<footer>' + pie + '</footer>' : '') + '</div>';
    document.body.appendChild(v);
    if ($('.cerrar', v)) $('.cerrar', v).onclick = cerrarModal;
    $$('[data-cerrar]', v).forEach(function (b) { b.onclick = cerrarModal; });
    v.addEventListener('mousedown', function (e) { if (e.target === v) cerrarModal(); });
    v._foco = foco;
    var f = $(opciones.lado ? '.cerrar' : 'input,select,textarea', v); if (f) setTimeout(function () { f.focus(); }, 30);
    return v;
  }
  /** Confirmación dentro de la página (los navegadores embebidos bloquean confirm()). */
  function confirmar(texto, siFn) {
    var v = modal('Confirmar', '<p>' + h(texto) + '</p>', '<button class="btn" id="cno">Cancelar</button><button class="btn primario" id="csi">Sí, continuar</button>');
    $('#cno', v).onclick = cerrarModal;
    $('#csi', v).onclick = function () { cerrarModal(); siFn(); };
  }
  function cerrarModal() { var v = $('#velo'); if (v) { v.remove(); if (v._foco && v._foco.focus && document.body.contains(v._foco)) v._foco.focus(); } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarModal(); });
  function valores(el) {
    var o = {};
    $$('[name]', el).forEach(function (i) { o[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
    return o;
  }

  // ---------------------------------------------------------------------------
  // acceso
  // ---------------------------------------------------------------------------
  var LOGO = '<span class="logo-marca"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg></span>';

  // Sello del Departamento de Ingeniería (el mismo de las otras apps internas de MCL)
  var G_LOGO = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-2.9-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
  function sello() {
    var rev = (typeof VERSION_APP !== 'undefined' ? VERSION_APP : '1.0').split('.').slice(0, 2).join('.');
    return '<footer class="sello" aria-label="Créditos"><button type="button" class="sello-in" data-sello title="Departamento de Ingeniería · MCL Logística">' +
      '<svg class="engr" viewBox="0 0 60 50" width="58" height="46" aria-hidden="true"><g transform="translate(0 9)"><path class="g1" fill-rule="evenodd" d="M34.78 17.42 L38.89 17.92 L38.89 22.08 L34.78 22.58 L33.47 26.60 L36.50 29.41 L34.05 32.79 L30.44 30.77 L27.02 33.26 L27.82 37.32 L23.85 38.61 L22.11 34.85 L17.89 34.85 L16.15 38.61 L12.18 37.32 L12.98 33.26 L9.56 30.77 L5.95 32.79 L3.50 29.41 L6.53 26.60 L5.22 22.58 L1.11 22.08 L1.11 17.92 L5.22 17.42 L6.53 13.40 L3.50 10.59 L5.95 7.21 L9.56 9.23 L12.98 6.74 L12.18 2.68 L16.15 1.39 L17.89 5.15 L22.11 5.15 L23.85 1.39 L27.82 2.68 L27.02 6.74 L30.44 9.23 L34.05 7.21 L36.50 10.59 L33.47 13.40 Z M26.00 20.00 A6 6 0 1 0 14.00 20.00 A6 6 0 1 0 26.00 20.00 Z"/></g><g transform="translate(30 1.5)"><path class="g2" fill-rule="evenodd" d="M22.21 10.68 L25.35 11.04 L25.35 14.96 L22.21 15.32 L20.56 18.76 L22.23 21.43 L19.17 23.87 L16.93 21.65 L13.21 22.50 L12.16 25.47 L8.35 24.60 L8.69 21.46 L5.71 19.09 L2.72 20.12 L1.03 16.59 L3.69 14.91 L3.69 11.09 L1.03 9.41 L2.72 5.88 L5.71 6.91 L8.69 4.54 L8.35 1.40 L12.16 0.53 L13.21 3.50 L16.93 4.35 L19.17 2.13 L22.23 4.57 L20.56 7.24 Z M16.60 13.00 A3.6 3.6 0 1 0 9.40 13.00 A3.6 3.6 0 1 0 16.60 13.00 Z"/></g></svg>' +
      '<span class="sello-txt"><span class="sello-k">Hecho en casa por</span><b>Departamento de Ingeniería</b><span class="sello-m">MCL Logística · <i>Integra · Optimiza · Crece</i></span></span>' +
      '<span class="sello-rev" aria-hidden="true"><span>PROYECTO</span><b>VENCIMIENTOS FISCALES</b><span>REV ' + h(rev) + ' · 2026</span></span></button></footer>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sello]');
    if (!b) return;
    b.classList.add('rapido');
    setTimeout(function () { b.classList.remove('rapido'); }, 1600);
    toast('⚙ Departamento de Ingeniería · MCL Logística — hecho con precisión');
  });

  function arteAcceso(empresa) {
    return '<div class="acceso-arte"><div class="logo" style="color:#fff">' + LOGO + '<span id="acceso-empresa">' + h(empresa || 'Vencimientos fiscales') + '</span></div>' +
      '<div><h2>Ninguna declaración se nos pasa.</h2><p>Alertas, calendario y control de cumplimiento de las obligaciones ante Hacienda y demás instituciones, en un solo lugar.</p>' +
      '<div class="puntos"><div class="punto"><span>' + ico('campana') + '</span>Avisos por correo y en tu calendario antes de cada fecha</div>' +
      '<div class="punto"><span>' + ico('escudo') + '</span>Responsable, suplente y escalamiento automático</div>' +
      '<div class="punto"><span>' + ico('grafica') + '</span>Indicadores de cumplimiento para la gerencia</div></div></div>' +
      '<p style="font-size:12.5px;color:#7fae9f">Uso interno · Área financiera</p>' +
      '<svg class="decor" viewBox="0 0 200 200" fill="none" stroke="#fff" stroke-width="10"><circle cx="100" cy="100" r="80"/><path d="M100 50v50l32 20"/></svg></div>';
  }

  function pantallaAcceso(mensaje) {
    cerrarModal();
    if (API.demo) {
      raiz.innerHTML = '<div class="acceso">' + arteAcceso('Comercial Demo, S.A. de C.V.') + '<div class="acceso-panel"><div class="acceso-caja anim">' +
        '<h1>Elige un perfil para explorar</h1><p class="sub">Es una demostración: cada rol ve y puede hacer cosas distintas.</p>' +
        '<div class="aviso-demo">Datos de ejemplo guardados solo en este navegador. Los correos que se enviarían aparecen en <b>Correos (demo)</b>.</div>' +
        '<div class="demo-lista">' + API.equipoDemo().map(function (u) {
          return '<button class="demo-usuario" data-email="' + h(u.email) + '">' + avatarLibre(u) + '<span class="txt"><b>' + h(u.nombre) + '</b><br><span class="muted peq">' + h(R.ROLES[u.rol].nombre) + '</span></span>' + ico('flecha', 16) + '</button>';
        }).join('') + '</div>' +
        '<div class="o-sep"><span>en la app real</span></div><button type="button" class="btn-google" id="gdemo">' + G_LOGO + 'Continuar con Google</button>' +
        '<p class="muted peq mt" style="text-align:center"><a href="manual.html" target="_blank" rel="noopener">Ver el manual de uso</a></p>' + sello() + '</div></div></div>';
      $$('.demo-usuario').forEach(function (b) { b.onclick = function () { API.entrarDemo(b.dataset.email); iniciar(); }; });
      $('#gdemo').onclick = function () {
        modal('Continuar con Google', '<p>En la app instalada, este botón abre la ventana oficial de Google para elegir la cuenta del trabajo. La app solo recibe el correo verificado por Google (nunca la contraseña) y entra si ese correo está registrado en <b>Equipo y roles</b>.</p><p class="muted peq">En esta demostración, elige un perfil de la lista.</p>',
          '<button class="btn primario" data-cerrar>Entendido</button>');
      };
      return;
    }
    raiz.innerHTML = '<div class="acceso">' + arteAcceso() + '<div class="acceso-panel"><div class="acceso-caja anim">' +
      '<h1>Bienvenido</h1><p class="sub">Entra con tu correo de trabajo. Solo el equipo registrado tiene acceso.</p>' +
      (mensaje ? '<div class="aviso-demo">' + h(mensaje) + '</div>' : '') +
      '<div id="g"></div>' +
      '<form id="f1" class="form"><div class="campo"><label for="em">Correo de trabajo</label><input id="em" type="email" required autocomplete="email" placeholder="nombre@empresa.com"></div>' +
      '<button class="btn primario grande" type="submit">Enviarme un código ' + ico('flecha', 16) + '</button></form>' +
      '<form id="f2" class="form oculto"><div class="aviso-info">' + ico('correo') + '<span id="msg2"></span></div><div class="campo"><label for="cod">Código de 6 dígitos</label><input id="cod" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required style="font-size:22px;letter-spacing:8px;text-align:center"></div>' +
      '<button class="btn primario grande" type="submit">Entrar</button><button class="btn enlace" type="button" id="otro">Usar otro correo</button></form>' +
      '<p class="muted peq mt" style="text-align:center">¿Primera vez? <a href="manual.html" target="_blank" rel="noopener">Lee el manual de uso</a></p>' + sello() + '</div></div></div>';
    var email = '';
    $('#f1').onsubmit = function (e) {
      e.preventDefault(); email = $('#em').value.trim();
      llamar('solicitarCodigo', { email: email }).then(function (r) {
        $('#f1').classList.add('oculto'); $('#f2').classList.remove('oculto'); $('#msg2').textContent = r.mensaje; $('#cod').focus();
      }).catch(function (er) { toast(er.message, true); });
    };
    $('#f2').onsubmit = function (e) {
      e.preventDefault();
      llamar('verificarCodigo', { email: email, codigo: $('#cod').value }).then(function (r) { API.guardarToken(r.token); iniciar(); })
        .catch(function (er) { toast(er.message, true); });
    };
    $('#otro').onclick = function () { $('#f2').classList.add('oculto'); $('#f1').classList.remove('oculto'); };
    llamar('configPublica').then(function (c) {
      var cid = (window.CONFIG && window.CONFIG.GOOGLE_CLIENT_ID) || c.googleClientId;
      if (c.empresa) { var l = $('#acceso-empresa'); if (l) l.textContent = c.empresa; }
      if (!cid) return;
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        google.accounts.id.initialize({
          client_id: cid,
          callback: function (resp) {
            llamar('loginGoogle', { credential: resp.credential }).then(function (r) { API.guardarToken(r.token); iniciar(); }).catch(function (er) { toast(er.message, true); });
          }
        });
        $('#g').innerHTML = '<div id="gbtn" class="gbtn"></div><div class="o-sep"><span>o recibe un código en tu correo</span></div>';
        var ancho = Math.min(400, Math.max(240, ($('#g').offsetWidth || 360)));
        google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', text: 'continue_with', shape: 'pill', width: ancho, locale: 'es' });
        var f1b = $('#f1 .btn.primario'); if (f1b) f1b.classList.remove('primario');
      };
      document.head.appendChild(s);
    }).catch(function () { /* sin conexión: queda el código por correo */ });
  }
  function avatarLibre(u) {
    var hsh = 0; u.email.split('').forEach(function (ch) { hsh = (hsh * 31 + ch.charCodeAt(0)) | 0; });
    var ini = u.nombre.split(/\s+/).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toUpperCase();
    return '<span class="avatar" style="background:' + COLORES_AV[Math.abs(hsh) % COLORES_AV.length] + '">' + h(ini) + '</span>';
  }
  function iniciar() {
    if (!API.haySesion()) return pantallaAcceso();
    Promise.all([llamar('sesion'), llamar('datos')]).then(function (r) {
      S.sesion = r[0]; S.datos = r[1]; aplicarPermisos();
      S.mesCal = S.mesCal || hoy().slice(0, 7);
      S.anioInd = S.anioInd || +hoy().slice(0, 4);
      var v = (location.hash || '').replace('#', '');
      if (VISTAS[v] && VISTAS[v].visible()) S.vista = v;
      pintar();
    }).catch(function (e) { if (!e.sesion) { toast(e.message, true); pantallaAcceso(e.message); } });
  }

  // ---------------------------------------------------------------------------
  // estructura
  // ---------------------------------------------------------------------------
  var VISTAS = {
    panel: { t: 'Inicio', ico: 'inicio', g: 'Trabajo', visible: function () { return true; } },
    tareas: { t: 'Mis tareas', ico: 'tareas', g: 'Trabajo', visible: function () { return puede('EJECUTAR'); } },
    calendario: { t: 'Calendario', ico: 'calendario', g: 'Trabajo', visible: function () { return true; } },
    vencimientos: { t: 'Vencimientos', ico: 'lista', g: 'Trabajo', visible: function () { return true; } },
    indicadores: { t: 'Indicadores', ico: 'grafica', g: 'Control', visible: function () { return true; } },
    obligaciones: { t: 'Obligaciones', ico: 'bandera', g: 'Control', visible: function () { return true; } },
    carga: { t: 'Carga masiva', ico: 'subir', g: 'Control', visible: function () { return puede('CARGA_MASIVA'); } },
    equipo: { t: 'Equipo y roles', ico: 'equipo', g: 'Administración', visible: function () { return true; } },
    config: { t: 'Configuración', ico: 'ajustes', g: 'Administración', visible: function () { return puede('CONFIGURAR') || puede('VER_BITACORA'); } },
    bandeja: { t: 'Correos (demo)', ico: 'correo', g: 'Administración', visible: function () { return API.demo; } },
    ayuda: { t: 'Ayuda y manual', ico: 'ayuda', g: 'Ayuda', visible: function () { return true; } }
  };

  function misAbiertas() {
    return S.datos.vencimientos.filter(function (v) {
      return !R.estaCerrado(v) && R.atiendenHoy(v, S.datos.delegaciones, hoy()).some(function (e) { return R.mismo(e, yo()); });
    });
  }
  function porRevisar() {
    if (!puede('APROBAR')) return [];
    var me = Object.assign({ activo: true }, usuarioDe(yo()) || S.sesion.usuario);
    return S.datos.vencimientos.filter(function (v) {
      return v.estado === 'PREPARADA' && R.esVerdadero(v.requiereRevision) && R.puedeAprobar(me, usuarioDe(v.preparadoPor) || { email: v.preparadoPor, rol: 'DELEGADO' });
    });
  }
  function esEjecutivo() { return puede('VER_INDICADORES_AREA'); }

  function pintar() {
    if (!S.sesion) return;
    var u = S.sesion.usuario;
    var urg = misAbiertas().filter(function (v) { return R.diasRestantes(v, hoy()) <= 2; }).length;
    var rev = porRevisar().length;
    if (!VISTAS[S.vista].visible()) S.vista = 'panel';
    var grupoActual = '', nav = '';
    Object.keys(VISTAS).filter(function (k) { return VISTAS[k].visible(); }).forEach(function (k) {
      var x = VISTAS[k];
      if (x.g !== grupoActual) { grupoActual = x.g; nav += '<div class="nav-grupo">' + x.g + '</div>'; }
      var b = k === 'tareas' && urg ? '<span class="badge" title="Vencen en 2 días o menos">' + urg + '</span>' : (k === 'panel' && rev ? '<span class="badge rev" title="Por revisar">' + rev + '</span>' : '');
      nav += '<button data-v="' + k + '" class="' + (S.vista === k ? 'activo' : '') + '"' + (S.vista === k ? ' aria-current="page"' : '') + '>' + ico(x.ico) + x.t + b + '</button>';
    });
    raiz.innerHTML = '<div class="app"><aside class="lateral" id="lat"><div class="logo">' + LOGO + '<span>Vencimientos<small>' + h(S.sesion.empresa) + '</small></span></div>' +
      '<button class="buscador-btn" id="bus">' + ico('buscar', 16) + 'Buscar…<kbd>Ctrl K</kbd></button><nav class="nav" aria-label="Secciones">' + nav + '</nav>' +
      '<div class="pie">' + avatar(u.email) + '<div style="flex:1"><b>' + h(u.nombre) + '</b>' + h(u.rolNombre) + (u.adminSistema ? ' · Admin' : '') + '<br><button id="salir">' + (API.demo ? 'Cambiar de perfil' : 'Cerrar sesión') + '</button></div></div></aside>' +
      '<main class="principal">' + (API.demo ? '<div class="franja-demo">' + ico('rayo', 15) + 'Demostración con datos de ejemplo. <button id="dtarea">Simular la tarea diaria (avisos y escalamientos)</button><button id="dreset">Reiniciar datos</button></div>' : '') +
      '<div class="barra"><button class="btn menu-movil" id="mm" aria-label="Abrir menú">' + ico('menu') + '</button><div><h2>' + VISTAS[S.vista].t + '</h2><div class="sub">' + h(R.formatoLargo(hoy()).replace(/^./, function (c) { return c.toUpperCase(); })) + '</div></div><div class="acciones" id="acc"></div></div>' +
      '<div class="contenido anim" id="cont"></div>' + sello() + '</main></div>';
    $$('.nav button').forEach(function (b) { b.onclick = function () { ir(b.dataset.v); }; });
    $('#salir').onclick = function () { API.salir(); S.sesion = null; S.vista = 'panel'; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* sin historial */ } pantallaAcceso(); };
    $('#mm').onclick = function () { $('#lat').classList.toggle('abierto'); };
    $('#bus').onclick = abrirBuscador;
    if (API.demo) {
      $('#dtarea').onclick = function () { var r = API.tareaDiariaDemo(); toast(r.omitido ? 'Tarea diaria: ' + r.omitido + ' (en la app real corre sola cada día a las 6:00 a. m.)' : 'Tarea diaria: ' + r.correos + ' correo(s), uno por persona. Míralos en Correos (demo).'); recargar(); };
      $('#dreset').onclick = function () { confirmar('¿Reiniciar los datos de demostración?', function () { API.reiniciarDemo(); recargar(); toast('Datos reiniciados'); }); };
    }
    VISTAS_PINTAR[S.vista]($('#cont'), $('#acc'));
  }
  function ir(v) { S.vista = v; try { history.replaceState(null, '', '#' + v); } catch (e) { /* marco sin historial */ } pintar(); window.scrollTo(0, 0); }

  // ---------------------------------------------------------------------------
  // tablas reutilizables
  // ---------------------------------------------------------------------------
  function tablaVencimientos(lista, opciones) {
    opciones = opciones || {};
    if (!lista.length) return vacio(opciones.vacio || 'No hay vencimientos', opciones.vacioTexto || '');
    return '<div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Vence</th><th>Plazo</th><th>Obligación</th><th>Periodo</th><th>Responsable</th><th>Estado</th></tr></thead><tbody>' +
      lista.map(function (v) {
        var o = ob(v.obligacionId), i = inst(o.institucionId);
        return '<tr class="clic" data-id="' + h(v.id) + '" tabindex="0"><td class="num" style="white-space:nowrap">' + h(R.formatoCorto(v.fechaVence)) + '</td><td>' + diasTxt(v) + '</td>' +
          '<td class="t-ob"><b>' + h(tituloV(v)) + '</b><span>' + h(i.sigla || i.nombre || '') + (R.esVerdadero(v.requiereRevision) ? ' · <span class="etiqueta rev">Revisión</span>' : '') + '</span></td>' +
          '<td>' + h(v.etiqueta) + '</td><td><div class="persona">' + avatar(v.responsable, true) + '<span>' + h(nombre(v.responsable)) + (v.suplente ? '<small>Suplente: ' + h(nombre(v.suplente)) + '</small>' : '') + '</span></div></td><td>' + chip(v) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function enlazarFilas(el) {
    $$('[data-id]', el).forEach(function (tr) {
      if (tr.classList.contains('punto') || tr.classList.contains('ev')) return;
      tr.onclick = function (e) { if (e.target.closest('[data-rapida]')) return; detalle(tr.dataset.id); };
      tr.onkeydown = function (e) { if (e.key === 'Enter') detalle(tr.dataset.id); };
    });
  }
  function ordenar(lista) { return lista.slice().sort(function (a, b) { return a.fechaVence < b.fechaVence ? -1 : a.fechaVence > b.fechaVence ? 1 : 0; }); }

  // ---------------------------------------------------------------------------
  // vistas
  // ---------------------------------------------------------------------------
  var VISTAS_PINTAR = {};

  function anillo(pct, claro, etiqueta, neutro) {
    var r = 42, c = 2 * Math.PI * r, p = pct == null ? 0 : Math.max(0, Math.min(100, pct));
    var color = pct == null ? '#9fb3ad' : p >= 90 ? '#3fd1a8' : p >= 75 ? '#f5b43a' : '#ff7a6b';
    if (claro && pct != null) color = p >= 90 ? '#12a37f' : p >= 75 ? '#e08a0b' : '#d9443a';
    if (neutro) color = '#12a37f';
    return '<div class="anillo' + (claro ? ' claro' : '') + '" role="img" aria-label="' + h((etiqueta || 'Cumplimiento') + ': ' + (pct == null ? 'sin datos' : p + '%')) + '"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + (claro ? '#e7eeec' : 'rgba(255,255,255,.14)') + '" stroke-width="10"/>' +
      '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (c * p / 100).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg>' +
      '<div class="centro"><b>' + (pct == null ? '—' : Math.round(p) + '%') + '</b><small>' + h(etiqueta || 'a tiempo') + '</small></div></div>';
  }
  function accionPrincipal(v) {
    var me = Object.assign({ activo: true }, usuarioDe(yo()) || S.sesion.usuario);
    var ctx = { delegaciones: S.datos.delegaciones, hoy: hoy(), usuarios: S.datos.usuarios };
    return ['REVISAR', 'PRESENTAR', 'PREPARAR', 'PAGAR'].filter(function (a) { return R.accionesPosibles(v).indexOf(a) >= 0 && !R.motivoNoPuede(me, v, a, ctx); })[0] || '';
  }
  function tarjetaTarea(v) {
    var o = ob(v.obligacionId), i = inst(o.institucionId), a = accionPrincipal(v), u = urgencia(v);
    var franja = (v.estado === 'PREPARADA' || v.estado === 'REVISADA') && u === 'neutro' ? 'azul' : u;
    return '<div class="tarea" data-id="' + h(v.id) + '" tabindex="0" role="button" aria-label="' + h(tituloV(v) + ', ' + textoDias(v)) + '"><span class="franja ' + franja + '"></span>' +
      '<div><b>' + h(tituloV(v)) + '</b><div class="meta"><span>' + h(v.etiqueta) + '</span>·<span>' + h(i.sigla || i.nombre || '') + '</span>·<span>' + h(R.formatoCorto(v.fechaVence)) + '</span>' +
      (R.mismo(v.responsable, yo()) ? '' : '<span class="persona">' + avatar(v.responsable, true) + h(primerNombre(v.responsable)) + '</span>') + (v.estado !== 'PENDIENTE' ? chip(v) : '') + '</div></div>' +
      diasTxt(v) + (a ? '<button class="btn chico' + ((a === 'PRESENTAR' || a === 'REVISAR') && u !== 'neutro' ? ' primario' : '') + '" data-rapida="' + h(v.id) + '|' + a + '">' + R.NOMBRE_ACCION[a] + '</button>' : '<span></span>') + '</div>';
  }
  function enlazarRapidas(el) {
    $$('[data-rapida]', el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var p = b.dataset.rapida.split('|'); detalle(p[0], p[1]); }; });
  }

  VISTAS_PINTAR.panel = function (c, acc) {
    if (esEjecutivo()) return panelEjecutivo(c, acc);
    return panelPersonal(c, acc);
  };

  function panelEjecutivo(c, acc) {
    var vs = S.datos.vencimientos.filter(function (v) { return v.estado !== 'ANULADA'; }), t = hoy(), anio = t.slice(0, 4), mes = t.slice(0, 7);
    var fin7 = R.sumarDias(t, 7);
    var abiertos = vs.filter(function (v) { return !R.estaCerrado(v); });
    var vencidas = ordenar(abiertos.filter(function (v) { return v.fechaVence < t; }));
    var semana = abiertos.filter(function (v) { return v.fechaVence >= t && v.fechaVence <= fin7; });
    var delMes = vs.filter(function (v) { return v.fechaVence.slice(0, 7) === mes; });
    var mesListas = delMes.filter(R.estaCerrado).length;
    var ind = R.indicadores(vs.filter(function (v) { return v.fechaVence.slice(0, 4) === anio; }), t);
    var rev = ordenar(porRevisar());
    var u = S.sesion.usuario;
    var nivel = ind.pctATiempo == null ? '' : ind.pctATiempo >= 90 ? '<span class="nivel bueno">' + ico('escudo', 14) + 'Cumplimiento sólido</span>' : ind.pctATiempo >= 75 ? '<span class="nivel medio">' + ico('alerta', 14) + 'Cumplimiento a vigilar</span>' : '<span class="nivel malo">' + ico('alerta', 14) + 'Cumplimiento en riesgo</span>';
    var frase = vencidas.length ? 'Hay <b style="color:#fff">' + vencidas.length + (vencidas.length > 1 ? ' obligaciones vencidas' : ' obligación vencida') + ' sin presentar</b> y ' + semana.length + ' vence' + (semana.length === 1 ? '' : 'n') + ' en los próximos 7 días.'
      : semana.length ? 'Todo al día. En los próximos 7 días vence' + (semana.length === 1 ? ' 1 obligación.' : 'n ' + semana.length + ' obligaciones.') : 'Todo al día y sin vencimientos en los próximos 7 días.';
    if (puede('EDITAR_OBLIGACIONES')) acc.innerHTML = '<button class="btn" id="gen">' + ico('calendario', 16) + '<span class="txt">Generar año</span></button><button class="btn primario" id="nv">' + ico('mas', 16) + '<span class="txt">Vencimiento</span></button>';

    // radar 30 días
    var fer = {}; S.datos.feriados.forEach(function (f) { fer[f.fecha] = f.motivo; });
    var porDia = {}; vs.forEach(function (v) { (porDia[v.fechaVence] = porDia[v.fechaVence] || []).push(v); });
    var radar = '';
    for (var k = 0; k < 30; k++) {
      var f = R.sumarDias(t, k), l = porDia[f] || [], ds = R.diaSemana(f);
      radar += '<div class="dia-r' + (k === 0 ? ' hoy' : '') + (ds === 0 || ds === 6 ? ' finde' : '') + (fer[f] ? ' feriado' : '') + '" title="' + h(R.formatoLargo(f) + (fer[f] ? ' · ' + fer[f] : '') + (l.length ? ' · ' + l.length + ' vencimiento(s)' : '')) + '">' +
        '<span class="fecha">' + (+f.slice(8)) + '</span>' + l.slice(0, 7).map(function (v) {
          var cls = R.estaCerrado(v) ? 'ok' : (v.estado === 'PREPARADA' || v.estado === 'REVISADA') ? 'prep' : R.diasRestantes(v, t) <= 2 ? 'riesgo' : 'pend';
          return '<button class="punto ' + cls + '" data-id="' + h(v.id) + '" title="' + h(tituloV(v) + ' · ' + v.etiqueta + ' · ' + nombre(v.responsable)) + '" aria-label="' + h(tituloV(v)) + '"></button>';
        }).join('') + '</div>';
    }

    // atención
    var atencion = vencidas.concat(ordenar(abiertos.filter(function (v) { var d = R.diasRestantes(v, t); return d >= 0 && d <= 2; })));
    rev.forEach(function (v) { if (atencion.indexOf(v) < 0) atencion.push(v); });

    // tendencia mensual
    var base = vs.filter(function (v) { return v.fechaVence.slice(0, 4) === anio; });
    var meses = R.MESES.map(function (n, i) { return R.indicadores(base.filter(function (v) { return +v.fechaVence.slice(5, 7) === i + 1; }), t); });
    var pts = meses.map(function (m, i) { return m.pctATiempo == null ? null : [i * (600 / 11), 180 - m.pctATiempo * 1.6]; });
    var conDatos = pts.filter(Boolean);
    var linea = conDatos.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    var area = conDatos.length ? 'M' + conDatos[0][0] + ',180 L' + linea.split(' ').join(' L') + ' L' + conDatos[conDatos.length - 1][0] + ',180 Z' : '';
    var yMeta = 180 - 90 * 1.6;

    // semáforo por institución
    var semaf = R.indicadoresPor(base, t, function (v) { return ob(v.obligacionId).institucionId; }).sort(function (a, b) { return (a.pctATiempo || 0) - (b.pctATiempo || 0); });
    // equipo
    var fin30 = R.sumarDias(t, 30);
    var equipo = ejecutores().map(function (p) {
      var suyas = abiertos.filter(function (v) { return R.mismo(v.responsable, p.email) && v.fechaVence <= fin30; });
      var atr = suyas.filter(function (v) { return v.fechaVence < t; }).length, pron = suyas.filter(function (v) { return v.fechaVence >= t && v.fechaVence <= fin7; }).length;
      var ip = R.indicadores(base.filter(function (v) { return R.mismo(v.responsable, p.email); }), t);
      return { p: p, total: suyas.length, atr: atr, pron: pron, resto: suyas.length - atr - pron, pct: ip.pctATiempo };
    }).filter(function (x) { return x.total || x.pct != null; }).sort(function (a, b) { return b.atr - a.atr || b.total - a.total; });
    var maxCarga = Math.max.apply(null, equipo.map(function (x) { return x.total; }).concat([1]));

    c.innerHTML = bannerCalendario() + '<section class="heroe mb"><div><h1>' + saludoHora() + ', ' + h(primerNombre(u.email) || u.nombre) + '.</h1><p>' + (ind.pctATiempo == null ? 'Aún no hay vencimientos cumplidos este año.' : 'El área lleva <b style="color:#fff">' + Math.round(ind.pctATiempo) + '% de obligaciones presentadas a tiempo</b> en ' + anio + '. ') + frase + '</p>' + nivel +
      '<div class="mini"><span><b>' + mesListas + '/' + delMes.length + '</b>cumplidas este mes</span><span><b>' + rev.length + '</b>por revisar</span><span><b>' + (ind.anticipacionPromedio == null ? '—' : ind.anticipacionPromedio) + '</b>días de anticipación promedio</span></div>' +
      '<div class="acc">' + (vencidas.length ? '<button class="btn primario" data-f="VENCIDA">' + ico('alerta', 16) + 'Ver lo vencido</button>' : '') + '<button class="btn" data-ir="indicadores">' + ico('grafica', 16) + 'Indicadores</button><button class="btn" data-ir="calendario">' + ico('calendario', 16) + 'Calendario</button></div></div>' +
      anillo(ind.pctATiempo, false, 'a tiempo · ' + anio) + '</section>' +

      '<div class="rejilla r-4 mb">' +
      '<button class="kpi rojo" data-f="VENCIDA"><div class="etq"><span class="ico-k">' + ico('alerta') + '</span>Vencidas sin presentar</div><div class="valor">' + vencidas.length + '</div><div class="nota">' + (vencidas.length ? 'Requieren acción hoy' : 'Ninguna, bien') + '</div></button>' +
      '<button class="kpi ambar" data-f="ABIERTOS"><div class="etq"><span class="ico-k">' + ico('reloj') + '</span>Próximos 7 días</div><div class="valor">' + semana.length + '</div><div class="nota">hasta el ' + h(R.formatoCorto(fin7)) + '</div></button>' +
      '<button class="kpi verde" data-ir="vencimientos"><div class="etq"><span class="ico-k">' + ico('check') + '</span>Avance del mes</div><div class="valor">' + (delMes.length ? Math.round(100 * mesListas / delMes.length) + '%' : '—') + '</div><div class="progreso"><span style="width:' + (delMes.length ? 100 * mesListas / delMes.length : 0) + '%;background:var(--esmeralda)"></span></div><div class="nota">' + mesListas + ' de ' + delMes.length + ' de ' + R.MESES[+mes.slice(5) - 1] + '</div></button>' +
      '<button class="kpi azul" data-ir="panel" id="kr"><div class="etq"><span class="ico-k">' + ico('revisar') + '</span>Por revisar y aprobar</div><div class="valor">' + rev.length + '</div><div class="nota">' + (rev.length ? 'Esperan tu visto bueno' : 'Nada pendiente') + '</div></button></div>' +

      '<div class="rejilla r-21 mb"><div class="tarjeta"><header><h3>Radar de los próximos 30 días</h3><div class="leyenda mas"><span><i style="background:#9fb3ad"></i>Pendiente</span><span><i style="background:#f59e0b"></i>Vence en ≤2 días</span><span><i style="background:#6b8afd"></i>En revisión</span><span><i style="background:var(--esmeralda)"></i>Cumplida</span></div></header>' +
      '<div class="cuerpo"><div class="radar" style="--n:30">' + radar + '</div><p class="muted peq" style="margin:10px 0 0">Cada cuadro es una obligación. Las franjas son fines de semana y el fondo naranja, asuetos. Haz clic para ver el detalle.</p></div></div>' +
      '<div class="tarjeta"><header><h3>Requiere atención</h3>' + (atencion.length ? '<span class="cuenta rojo">' + atencion.length + '</span>' : '') + '</header>' +
      (atencion.length ? '<div class="envoltura-tabla" style="max-height:340px">' + atencion.slice(0, 12).map(function (v) {
        var esRev = rev.indexOf(v) >= 0;
        return '<div class="fila-equipo clic" data-id="' + h(v.id) + '" tabindex="0" style="cursor:pointer;grid-template-columns:auto minmax(0,1fr) auto">' + avatar(v.responsable, true) + '<div class="corta"><b style="font-weight:600">' + h(tituloV(v)) + '</b><div class="muted peq">' + h(v.etiqueta) + ' · ' + h(nombre(v.responsable)) + '</div></div>' + (esRev && !R.estaCerrado(v) && R.diasRestantes(v, t) > 2 ? '<span class="cuenta" style="background:var(--morado-suave);color:var(--morado)">Revisar</span>' : diasTxt(v)) + '</div>';
      }).join('') + '</div>' : vacio('Nada urgente', 'No hay vencidas ni fechas en los próximos 2 días.', 'escudo')) + '</div></div>' +

      '<div class="rejilla r-2 mb"><div class="tarjeta"><header><h3>Tendencia de cumplimiento ' + anio + '</h3><div class="leyenda mas"><span><i style="background:var(--esmeralda)"></i>% a tiempo</span><span><i style="background:#f59e0b;height:2px;width:14px"></i>Meta 90%</span></div></header><div class="cuerpo">' +
      (conDatos.length ? '<svg class="tendencia" viewBox="0 0 600 190" preserveAspectRatio="none" role="img" aria-label="Porcentaje a tiempo por mes"><defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12a37f" stop-opacity=".28"/><stop offset="1" stop-color="#12a37f" stop-opacity="0"/></linearGradient></defs>' +
        [20, 100].map(function (y) { return '<line x1="0" x2="600" y1="' + y + '" y2="' + y + '" stroke="#edf1f0" vector-effect="non-scaling-stroke"/>'; }).join('') +
        '<line x1="0" x2="600" y1="' + yMeta + '" y2="' + yMeta + '" stroke="#f59e0b" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke"/>' +
        '<path d="' + area + '" fill="url(#gArea)"/><polyline points="' + linea + '" fill="none" stroke="#12a37f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>' +
        '<div class="ejes">' + meses.map(function (m, i) { return '<span>' + R.MESES[i].slice(0, 3) + '<br><b style="color:' + (m.pctATiempo == null ? '#c0cbc7' : m.pctATiempo >= 90 ? 'var(--verde)' : m.pctATiempo >= 75 ? 'var(--ambar)' : 'var(--rojo-osc)') + '">' + (m.pctATiempo == null ? '—' : Math.round(m.pctATiempo) + '%') + '</b></span>'; }).join('') + '</div>'
        : vacio('Sin datos todavía', 'La tendencia aparece cuando venzan las primeras obligaciones del año.', 'grafica')) + '</div></div>' +
      '<div class="tarjeta"><header><h3>Semáforo por institución</h3><span class="muted peq mas">% presentado a tiempo en ' + anio + '</span></header>' +
      (semaf.length ? semaf.map(function (r) {
        var i = inst(r.clave), luz = r.pctATiempo >= 90 ? 'verde' : r.pctATiempo >= 75 ? 'ambar' : 'rojo';
        return '<div class="fila-sem"><span class="luz ' + luz + '"></span><div><b style="font-weight:600">' + h(i.sigla || i.nombre || '—') + '</b><div class="muted peq">' + r.total + ' vencimientos · ' + (r.tarde + r.vencidas) + ' con incidencia</div></div><div class="medidor"><span style="width:' + (r.pctATiempo || 0) + '%;background:' + (luz === 'verde' ? 'var(--esmeralda)' : luz === 'ambar' ? '#f59e0b' : 'var(--rojo)') + '"></span></div><b class="num" style="text-align:right">' + Math.round(r.pctATiempo) + '%</b></div>';
      }).join('') : vacio('Sin datos todavía', '', 'escudo')) + '</div></div>' +

      '<div class="tarjeta"><header><h3>Carga del equipo · próximos 30 días</h3><div class="leyenda mas"><span><i style="background:var(--rojo)"></i>Atrasadas</span><span><i style="background:#f59e0b"></i>Próximos 7 días</span><span><i style="background:#b6c6c1"></i>Después</span></div></header>' +
      (equipo.length ? equipo.map(function (x) {
        return '<div class="fila-equipo"><div class="persona">' + avatar(x.p.email) + '<span><b style="font-weight:600">' + h(x.p.nombre) + '</b><small>' + h((R.ROLES[x.p.rol] || {}).nombre) + '</small></span></div>' +
          '<div><div class="carga" style="width:' + Math.max(8, 100 * x.total / maxCarga) + '%">' + (x.atr ? '<span style="flex:' + x.atr + ';background:var(--rojo)"></span>' : '') + (x.pron ? '<span style="flex:' + x.pron + ';background:#f59e0b"></span>' : '') + (x.resto ? '<span style="flex:' + x.resto + ';background:#b6c6c1"></span>' : '') + '</div><div class="muted peq">' + x.total + ' abierta(s)' + (x.atr ? ' · <b style="color:var(--rojo-osc)">' + x.atr + ' atrasada(s)</b>' : '') + '</div></div>' +
          '<span class="cuenta ' + (x.pct == null ? '' : x.pct >= 90 ? 'verde' : x.pct >= 75 ? 'ambar' : 'rojo') + '" title="% a tiempo en el año">' + (x.pct == null ? '—' : Math.round(x.pct) + '%') + '</span></div>';
      }).join('') : vacio('Sin tareas asignadas', '', 'equipo')) + '</div>';

    enlazarFilas(c); enlazarBannerCalendario(c);
    $$('.punto[data-id]', c).forEach(function (b) { b.onclick = function () { detalle(b.dataset.id); }; });
    $$('[data-f]', c).forEach(function (b) { b.onclick = function () { S.filtros = { anio: '', mes: '', inst: '', resp: '', estado: b.dataset.f, q: '' }; ir('vencimientos'); }; });
    $$('[data-ir]', c).forEach(function (b) { if (b.id !== 'kr') b.onclick = function () { ir(b.dataset.ir); }; });
    $('#kr').onclick = function () {
      if (!rev.length) return toast('No hay tareas esperando revisión.');
      var m = modal('Por revisar y aprobar', tablaVencimientos(rev), '', { ancho: true }); enlazarFilas(m);
    };
    if ($('#gen')) { $('#gen').onclick = modalGenerar; $('#nv').onclick = modalNuevoVencimiento; }
  }

  function panelPersonal(c, acc) {
    var t = hoy(), mias = ordenar(misAbiertas()), u = S.sesion.usuario;
    var atr = mias.filter(function (v) { return v.fechaVence < t; });
    var semana = mias.filter(function (v) { var d = R.diasRestantes(v, t); return d >= 0 && d <= 7; });
    var mes = t.slice(0, 7);
    var delMes = S.datos.vencimientos.filter(function (v) { return v.estado !== 'ANULADA' && v.fechaVence.slice(0, 7) === mes && (R.mismo(v.responsable, yo()) || R.mismo(v.suplente, yo())); });
    var listas = delMes.filter(R.estaCerrado).length;
    var prox = mias[0];
    var rev = ordenar(porRevisar());
    var frase = atr.length ? 'Tienes <b>' + atr.length + ' tarea' + (atr.length > 1 ? 's atrasadas' : ' atrasada') + '</b>. Empecemos por ahí.' : semana.length ? 'Esta semana tienes <b>' + semana.length + ' tarea' + (semana.length > 1 ? 's' : '') + '</b>. Vas bien.' : prox ? 'Estás al día. Tu próxima fecha es el <b>' + h(R.formatoLargo(prox.fechaVence)) + '</b>.' : 'No tienes tareas pendientes. ¡Excelente!';
    var dl = R.delegacionesActivas(S.datos.delegaciones, yo(), t);
    var cubro = S.datos.delegaciones.filter(function (d) { return R.mismo(d.a, yo()) && d.desde <= t && t <= d.hasta; });
    c.innerHTML = '<section class="saludo"><div><h1>' + saludoHora() + ', ' + h(primerNombre(u.email) || u.nombre) + '</h1><p>' + frase + '</p></div>' + anillo(delMes.length ? Math.round(100 * listas / delMes.length) : null, true, listas + ' de ' + delMes.length + ' del mes', true) + '</section>' +
      bannerCalendario() +
      (dl.length ? '<div class="aviso-info">' + ico('equipo') + '<span>' + h(nombre(dl[0].a)) + ' cubre tus tareas hasta el ' + h(R.formatoCorto(dl[0].hasta)) + '.</span></div>' : '') +
      (cubro.length ? '<div class="aviso-info">' + ico('equipo') + '<span>Estás cubriendo a ' + cubro.map(function (d) { return h(nombre(d.de)) + ' (hasta el ' + h(R.formatoCorto(d.hasta)) + ')'; }).join(', ') + '.</span></div>' : '') +
      (prox ? (function () {
        var d = R.diasRestantes(prox, t), uu = urgencia(prox), a = accionPrincipal(prox), o = ob(prox.obligacionId), i = inst(o.institucionId);
        return '<section class="proximo ' + uu + '"><div class="reloj"><b>' + Math.abs(d) + '</b><small>' + (d < 0 ? 'días tarde' : d === 1 ? 'día' : 'días') + '</small></div>' +
          '<div><div class="etq-p"' + (d < 0 ? ' style="color:var(--rojo-osc)"' : d <= 2 ? ' style="color:var(--ambar)"' : '') + '>' + (d < 0 ? 'Atrasada · atiéndela primero' : 'Lo próximo') + '</div><h3>' + h(tituloV(prox)) + '</h3><div class="muted">' + h(prox.etiqueta) + ' · ' + h(i.nombre || '') + ' · vence el ' + h(R.formatoLargo(prox.fechaVence)) + '</div></div>' +
          (a ? '<button class="btn primario grande" data-rapida="' + h(prox.id) + '|' + a + '">' + ico(a === 'PRESENTAR' ? 'check' : 'flecha', 17) + R.NOMBRE_ACCION[a] + '</button>' : '<button class="btn grande" data-abrir="' + h(prox.id) + '">Ver detalle</button>') + '</section>';
      })() : '') +
      (rev.length ? '<div class="seccion-t"><h3>Esperan tu revisión</h3><span class="cuenta" style="background:var(--morado-suave);color:var(--morado)">' + rev.length + '</span></div><div class="tareas-lista">' + rev.map(tarjetaTarea).join('') + '</div>' : '') +
      '<div class="seccion-t"><h3>Tus próximas tareas</h3><button class="btn enlace mas" data-ir="tareas" style="margin-left:auto">Ver todas ' + ico('flecha', 14) + '</button></div>' +
      (mias.length > 1 ? '<div class="tareas-lista">' + mias.slice(1, 7).map(tarjetaTarea).join('') + '</div>' : '<div class="tarjeta">' + vacio(mias.length ? 'Solo tienes la tarea de arriba' : '¡Todo al día!', 'Te avisaremos por correo y en tu calendario antes de cada fecha.', 'escudo') + '</div>');
    enlazarFilas(c); enlazarRapidas(c);
    enlazarBannerCalendario(c);
    $$('[data-abrir]', c).forEach(function (b) { b.onclick = function () { detalle(b.dataset.abrir); }; });
    $$('[data-ir]', c).forEach(function (b) { b.onclick = function () { ir(b.dataset.ir); }; });
  }

  VISTAS_PINTAR.tareas = function (c) {
    var mias = ordenar(misAbiertas()), t = hoy();
    var grupos = [
      ['Atrasadas', 'rojo', mias.filter(function (v) { return v.fechaVence < t; })],
      ['Hoy y mañana', 'ambar', mias.filter(function (v) { var d = R.diasRestantes(v, t); return d >= 0 && d <= 1; })],
      ['Esta semana', '', mias.filter(function (v) { var d = R.diasRestantes(v, t); return d >= 2 && d <= 7; })],
      ['Próximos 30 días', '', mias.filter(function (v) { var d = R.diasRestantes(v, t); return d > 7 && d <= 30; })],
      ['Más adelante', '', mias.filter(function (v) { return R.diasRestantes(v, t) > 30; }).slice(0, 10)]
    ].filter(function (g) { return g[2].length; });
    c.innerHTML = (grupos.length ? grupos.map(function (g) {
      return '<div class="seccion-t"><h3>' + g[0] + '</h3><span class="cuenta ' + g[1] + '">' + g[2].length + '</span></div><div class="tareas-lista">' + g[2].map(tarjetaTarea).join('') + '</div>';
    }).join('') : '<div class="tarjeta">' + vacio('¡Todo al día!', 'No tienes tareas abiertas. Te avisaremos antes de cada fecha.', 'escudo') + '</div>');
    enlazarFilas(c); enlazarRapidas(c);
  };
  VISTAS_PINTAR.calendario = function (c, acc) {
    var p = S.mesCal.split('-'), a = +p[0], m = +p[1];
    var primero = R.iso(a, m, 1), inicio = R.sumarDias(primero, -((R.diaSemana(primero) + 6) % 7));
    var fer = {}; S.datos.feriados.forEach(function (f) { fer[f.fecha] = f.motivo; });
    var porDia = {};
    S.datos.vencimientos.forEach(function (v) { if (v.estado !== 'ANULADA') (porDia[v.fechaVence] = porDia[v.fechaVence] || []).push(v); });
    var soloMias = S.filtros.calMias;
    acc.innerHTML = '<label class="check peq"><input type="checkbox" id="cm"' + (soloMias ? ' checked' : '') + '> Solo mis tareas</label>';
    var celdas = '';
    for (var i = 0; i < 42; i++) {
      var f = R.sumarDias(inicio, i), lista = (porDia[f] || []);
      if (soloMias) lista = lista.filter(function (v) { return R.atiendenHoy(v, S.datos.delegaciones, hoy()).some(function (e) { return R.mismo(e, yo()); }); });
      var cls = ['dia', f.slice(0, 7) !== S.mesCal ? 'fuera' : '', f === hoy() ? 'hoy' : '', fer[f] ? 'feriado' : ''].join(' ');
      celdas += '<div class="' + cls + '"><span class="n">' + (+f.slice(8)) + '</span>' + (fer[f] ? '<span class="fer">' + h(fer[f]) + '</span>' : '') +
        lista.slice(0, 4).map(function (v) {
          var e = est(v);
          return '<button class="ev e-' + e + '" data-id="' + h(v.id) + '" title="' + h(tituloV(v) + ' · ' + v.etiqueta + ' · ' + nombre(v.responsable) + ' · ' + R.ESTADOS[e]) + '">' + h(ob(v.obligacionId).formulario || ob(v.obligacionId).nombre) + '</button>';
        }).join('') + (lista.length > 4 ? '<button class="ev" data-dia="' + f + '">+' + (lista.length - 4) + ' más</button>' : '') + '</div>';
      if (i === 34 && R.sumarDias(inicio, 35).slice(0, 7) !== S.mesCal) break;
    }
    c.innerHTML = '<div class="tarjeta"><header class="cal-cab"><button class="btn chico" id="ant" aria-label="Mes anterior">‹</button><h3>' + R.MESES[m - 1] + ' ' + a + '</h3><button class="btn chico" id="sig" aria-label="Mes siguiente">›</button><button class="btn chico" id="hoyb">Hoy</button>' +
      '<div class="leyenda mas"><span><i class="e-PENDIENTE"></i>Pendiente</span><span><i class="e-PREPARADA"></i>Preparada</span><span><i class="e-REVISADA"></i>Revisada</span><span><i class="e-PRESENTADA"></i>Presentada</span><span><i class="e-VENCIDA"></i>Vencida</span></div></header>' +
      '<div class="cal">' + ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map(function (d) { return '<div class="dsem">' + d + '</div>'; }).join('') + celdas + '</div></div>' +
      '<p class="muted peq">Los días con rayas son asuetos del calendario tributario. Las fechas que caen en día inhábil ya están corridas al siguiente día hábil.</p>';
    function mover(n) { var mm = m + n, aa = a; if (mm < 1) { mm = 12; aa--; } if (mm > 12) { mm = 1; aa++; } S.mesCal = aa + '-' + R.pad(mm); pintar(); }
    $('#ant').onclick = function () { mover(-1); };
    $('#sig').onclick = function () { mover(1); };
    $('#hoyb').onclick = function () { S.mesCal = hoy().slice(0, 7); pintar(); };
    $('#cm').onchange = function () { S.filtros.calMias = this.checked; pintar(); };
    $$('.ev[data-id]', c).forEach(function (b) { b.onclick = function () { detalle(b.dataset.id); }; });
    $$('.ev[data-dia]', c).forEach(function (b) {
      b.onclick = function () {
        var l = ordenar(porDia[b.dataset.dia] || []);
        var v = modal('Vencimientos del ' + h(R.formatoLargo(b.dataset.dia)), tablaVencimientos(l), '', { ancho: true });
        $$('tr[data-id]', v).forEach(function (tr) { tr.onclick = function () { detalle(tr.dataset.id); }; });
      };
    });
  };

  VISTAS_PINTAR.vencimientos = function (c, acc) {
    var F = S.filtros, vs = S.datos.vencimientos;
    var anios = {}; vs.forEach(function (v) { anios[v.fechaVence.slice(0, 4)] = 1; });
    acc.innerHTML = (puede('DESCARGAR_COMPROBANTES') ? '<button class="btn" id="zip">' + ico('descargar', 16) + '<span class="txt">Comprobantes (ZIP)</span></button>' : '') + '<button class="btn" id="exp">' + ico('lista', 16) + '<span class="txt">Exportar CSV</span></button>' + (puede('ASIGNAR') || puede('EDITAR_OBLIGACIONES') ? '<button class="btn primario" id="nv">+ Vencimiento</button>' : '');
    var resp = {}; vs.forEach(function (v) { resp[v.responsable] = 1; });
    var PILD = [['ABIERTOS', 'Abiertos'], ['VENCIDA', 'Vencidas'], ['PREPARADA', 'En preparación'], ['PRESENTADA', 'Presentadas'], ['', 'Todos']];
    c.innerHTML = '<div class="tarjeta"><div class="filtros" style="border-bottom:0;padding-bottom:0"><div class="pildoras" role="tablist">' + PILD.map(function (p) { return '<button class="pildora' + (F.estado === p[0] ? ' activa' : '') + '" data-est="' + p[0] + '" role="tab" aria-selected="' + (F.estado === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></div><div class="filtros">' +
      '<input type="search" id="fq" placeholder="Buscar obligación o formulario…" value="' + h(F.q) + '">' +
      '<select id="fa"><option value="">Todos los años</option>' + Object.keys(anios).sort().map(function (a) { return '<option' + (F.anio === a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>' +
      '<select id="fm"><option value="">Todos los meses</option>' + R.MESES.map(function (n, i) { var v = R.pad(i + 1); return '<option value="' + v + '"' + (F.mes === v ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
      '<select id="fi"><option value="">Todas las instituciones</option>' + S.datos.instituciones.map(function (i) { return '<option value="' + h(i.id) + '"' + (F.inst === i.id ? ' selected' : '') + '>' + h(i.sigla || i.nombre) + '</option>'; }).join('') + '</select>' +
      '<select id="fr"><option value="">Todos los responsables</option>' + Object.keys(resp).map(function (e) { return '<option value="' + h(e) + '"' + (F.resp === e ? ' selected' : '') + '>' + h(nombre(e)) + '</option>'; }).join('') + '</select>' +
      '<select id="fe">' + [['ABIERTOS', 'Abiertos (sin presentar)'], ['', 'Todos los estados']].concat(Object.keys(R.ESTADOS).map(function (k) { return [k, R.ESTADOS[k]]; }))
        .map(function (o) { return '<option value="' + o[0] + '"' + (F.estado === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      '<span class="muted peq" id="cuenta"></span></div><div id="lista"></div></div>';
    function filtrar() {
      var q = R.normalizar(F.q);
      return ordenar(vs.filter(function (v) {
        var o = ob(v.obligacionId), e = est(v);
        if (F.anio && v.fechaVence.slice(0, 4) !== F.anio) return false;
        if (F.mes && v.fechaVence.slice(5, 7) !== F.mes) return false;
        if (F.inst && o.institucionId !== F.inst) return false;
        if (F.resp && !R.mismo(v.responsable, F.resp)) return false;
        if (F.estado === 'ABIERTOS' && R.estaCerrado(v)) return false;
        if (F.estado && F.estado !== 'ABIERTOS' && e !== F.estado && !(F.estado === 'PRESENTADA' && e === 'PAGADA')) return false;
        if (q && R.normalizar(o.nombre + ' ' + o.formulario + ' ' + v.etiqueta).indexOf(q) < 0) return false;
        return true;
      }));
    }
    function refrescar() {
      var l = filtrar();
      $('#cuenta').textContent = l.length + ' resultado(s)';
      $('#lista').innerHTML = tablaVencimientos(l.slice(0, 400), { vacio: 'No hay vencimientos con estos filtros.' }) + (l.length > 400 ? '<p class="muted peq" style="padding:0 18px">Se muestran 400; usa los filtros para acotar.</p>' : '');
      enlazarFilas($('#lista'));
      return l;
    }
    $$('[data-est]', c).forEach(function (b) { b.onclick = function () { F.estado = b.dataset.est; pintar(); }; });
    [['#fq', 'q', 'input'], ['#fa', 'anio'], ['#fm', 'mes'], ['#fi', 'inst'], ['#fr', 'resp'], ['#fe', 'estado']].forEach(function (x) {
      $(x[0]).addEventListener(x[2] || 'change', function () { F[x[1]] = this.value; refrescar(); });
    });
    refrescar();
    if ($('#zip')) $('#zip').onclick = function () {
      var ids = filtrar().filter(function (v) { return v.tieneComprobante; }).map(function (v) { return v.id; });
      if (!ids.length) return toast('No hay comprobantes en los vencimientos filtrados. Prueba con el filtro “Presentadas”.', true);
      confirmar('Se descargará un ZIP con ' + Math.min(ids.length, 80) + ' comprobante(s) de los vencimientos filtrados, ordenados por institución' + (ids.length > 80 ? ' (máximo 80 por descarga; filtra por mes para el resto)' : '') + '.', function () {
        llamar('descargarComprobantes', { ids: ids.slice(0, 80) }).then(function (r) { descargarBase64(r); toast(r.cantidad + ' comprobante(s) descargados'); }).catch(function (e) { toast(e.message, true); });
      });
    };
    $('#exp').onclick = function () {
      var l = filtrar();
      var filas = [['Vence', 'Obligación', 'Formulario', 'Institución', 'Periodo', 'Responsable', 'Suplente', 'Estado', 'Presentada el', 'A tiempo', 'Comprobante']].concat(l.map(function (v) {
        var o = ob(v.obligacionId), at = R.aTiempo(v);
        return [v.fechaVence, o.nombre, o.formulario, inst(o.institucionId).nombre, v.etiqueta, nombre(v.responsable), v.suplente ? nombre(v.suplente) : '', R.ESTADOS[est(v)], v.presentadoEn || '', at === null ? '' : at ? 'Sí' : 'No', v.comprobanteUrl && v.comprobanteUrl.indexOf('data:') !== 0 ? v.comprobanteUrl : ''];
      }));
      descargar('vencimientos-' + hoy() + '.csv', filas.map(function (r) { return r.map(csvCelda).join(';'); }).join('\r\n'));
    };
    if ($('#nv')) $('#nv').onclick = modalNuevoVencimiento;
  };

  VISTAS_PINTAR.obligaciones = function (c, acc) {
    var editar = puede('EDITAR_OBLIGACIONES');
    if (editar) acc.innerHTML = '<button class="btn" id="gen">' + ico('calendario', 16) + '<span class="txt">Generar año</span></button><button class="btn primario" id="nob">' + ico('mas', 16) + '<span class="txt">Obligación</span></button>';
    var filtroOb = S.filtros.obEstado || 'ACTIVAS';
    var cuenta = { ACTIVAS: 0, INACTIVAS: 0, ELIMINADAS: 0 };
    S.datos.obligaciones.forEach(function (o) { cuenta[R.esVerdadero(o.eliminada) ? 'ELIMINADAS' : R.esVerdadero(o.activa) ? 'ACTIVAS' : 'INACTIVAS']++; });
    var lista = S.datos.obligaciones.filter(function (o) {
      var el = R.esVerdadero(o.eliminada), ac = R.esVerdadero(o.activa);
      return filtroOb === 'TODAS' ? !el : filtroOb === 'ELIMINADAS' ? el : filtroOb === 'INACTIVAS' ? !el && !ac : !el && ac;
    }).sort(function (a, b) { return (a.institucionId + a.nombre) < (b.institucionId + b.nombre) ? -1 : 1; });
    function exige(o) { var x = String(o.comprobante || '').toUpperCase(); return x === 'SI' ? true : x === 'NO' ? false : R.esVerdadero(inst(o.institucionId).comprobanteObligatorio) || R.esVerdadero((S.datos.parametros || {}).COMPROBANTE_OBLIGATORIO); }
    c.innerHTML = '<div class="aviso-info">' + ico('bandera') + '<span>Una <b>obligación</b> es algo que se presenta de forma periódica (por ejemplo, el IVA). A partir de ella la app crea cada <b>vencimiento</b>: la fecha concreta de cada periodo.</span></div>' +
      '<div class="tarjeta mb"><header><div class="pildoras">' + [['ACTIVAS', 'Activas'], ['INACTIVAS', 'Inactivas'], ['TODAS', 'Activas e inactivas'], ['ELIMINADAS', 'Eliminadas']].map(function (p) {
        return '<button class="pildora' + (filtroOb === p[0] ? ' activa' : '') + '" data-obest="' + p[0] + '">' + p[1] + (p[0] === 'TODAS' ? '' : ' · ' + cuenta[p[0]]) + '</button>';
      }).join('') + '</div><span class="muted peq mas">Toca una obligación para ver su historial.</span></header>' +
      (lista.length ? '<div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Obligación</th><th>Institución</th><th>Cuándo vence</th><th>Comprobante</th><th>Responsable / suplente</th><th></th></tr></thead><tbody>' +
        lista.map(function (o) {
          var i = inst(o.institucionId);
          return '<tr class="clic" data-ob="' + h(o.id) + '"' + (R.esVerdadero(o.activa) ? '' : ' style="opacity:.55"') + '><td class="t-ob"><b>' + h((o.formulario ? o.formulario + ' · ' : '') + o.nombre) + '</b><span>' +
            (R.esVerdadero(o.requiereRevision) ? '<span class="etiqueta rev">Revisión</span> ' : '') + (R.esVerdadero(o.implicaPago) ? '<span class="etiqueta pago">Pago</span> ' : '') + (R.esVerdadero(o.verificar) ? '<span class="etiqueta ver">Verificar</span> ' : '') + (R.esVerdadero(o.eliminada) ? '<span class="etiqueta" style="background:var(--rojo-suave);color:var(--rojo-osc)">Eliminada</span>' : R.esVerdadero(o.activa) ? '' : '<span class="etiqueta">Inactiva</span>') + '</span></td>' +
            '<td>' + h(i.sigla || i.nombre || '—') + '</td><td><b style="font-weight:600">' + h(R.describirRegla(o)) + '</b><div class="muted peq">' + h(o.regla === 'FECHAS' || o.regla === 'UNICA' ? '' : (R.PERIODICIDADES[o.periodicidad] || {}).nombre || '') + '</div></td>' +
            '<td>' + (exige(o) ? '<span class="cuenta verde">' + ico('check', 13) + 'Obligatorio</span>' : '<span class="muted peq">Opcional</span>') + '</td>' +
            '<td><div class="persona">' + avatar(o.responsable, true) + '<span>' + h(nombre(o.responsable)) + (o.suplente ? '<small>Suplente: ' + h(nombre(o.suplente)) + '</small>' : '<small style="color:var(--ambar)">Sin suplente</small>') + '</span></div></td><td style="white-space:nowrap"><button class="btn chico" data-hist="' + h(o.id) + '">' + ico('reloj', 14) + 'Historial</button>' + (editar && !R.esVerdadero(o.eliminada) ? ' <button class="btn chico" data-edit="' + h(o.id) + '">Editar</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : vacio(filtroOb === 'ELIMINADAS' ? 'No hay obligaciones eliminadas' : 'No hay obligaciones aquí', filtroOb === 'ELIMINADAS' ? 'Cuando elimines una obligación que ya tuvo presentaciones, su historial quedará aquí.' : 'Crea una o usa la carga masiva.', 'bandera')) + '</div>' +
      '<div class="tarjeta"><header><h3>Instituciones</h3><span class="muted peq">Define aquí cuáles exigen comprobante.</span>' + (editar ? '<button class="btn chico mas" id="ninst">' + ico('mas', 14) + 'Institución</button>' : '') + '</header>' +
      '<div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Institución</th><th>Exige comprobante</th><th>Obligaciones</th><th>Portal</th><th></th></tr></thead><tbody>' +
      S.datos.instituciones.map(function (i) {
        var n = S.datos.obligaciones.filter(function (o) { return o.institucionId === i.id; }).length;
        return '<tr><td><b>' + h(i.sigla || '') + '</b> <span class="muted">' + h(i.nombre) + '</span></td><td>' +
          (editar ? '<label class="check"><input type="checkbox" data-comp="' + h(i.id) + '"' + (R.esVerdadero(i.comprobanteObligatorio) ? ' checked' : '') + '> ' + (R.esVerdadero(i.comprobanteObligatorio) ? 'Sí' : 'No') + '</label>' : (R.esVerdadero(i.comprobanteObligatorio) ? 'Sí' : 'No')) +
          '</td><td class="num">' + n + '</td><td>' + (i.portal ? '<a href="' + h(i.portal) + '" target="_blank" rel="noopener">Abrir</a>' : '<span class="muted">—</span>') + '</td><td>' + (editar ? '<button class="btn chico" data-inst="' + h(i.id) + '">Editar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    $$('tr[data-ob]', c).forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest('[data-edit]')) return; historialObligacion(tr.dataset.ob); }; });
    $$('[data-edit]', c).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); modalObligacion(b.dataset.edit); }; });
    $$('[data-obest]', c).forEach(function (b) { b.onclick = function () { S.filtros.obEstado = b.dataset.obest; pintar(); }; });
    $$('[data-inst]', c).forEach(function (b) { b.onclick = function () { modalInstitucion(b.dataset.inst); }; });
    $$('[data-comp]', c).forEach(function (cb) {
      cb.onchange = function () {
        var i = inst(cb.dataset.comp);
        accion('guardarInstitucion', { id: i.id, nombre: i.nombre, sigla: i.sigla, portal: i.portal, activa: i.activa, comprobanteObligatorio: cb.checked }, (i.sigla || i.nombre) + (cb.checked ? ': ahora exige comprobante' : ': ya no exige comprobante')).catch(function () { cb.checked = !cb.checked; });
      };
    });
    if (editar) { $('#nob').onclick = function () { modalObligacion(); }; $('#gen').onclick = modalGenerar; $('#ninst').onclick = function () { modalInstitucion(); }; }
  };

  function eliminarObligacion(id) {
    var o = ob(id);
    llamar('previaEliminarObligacion', { id: id }).then(function (p) {
      var v = modal('Eliminar “' + h(o.nombre) + '”', '<div class="aviso-demo">Esta acción no se puede deshacer para las fechas futuras.</div><ul>' +
        '<li><b>' + p.futuras + '</b> fecha(s) futura(s) sin trabajar se borran, junto con sus eventos del calendario.</li>' +
        (p.enCurso ? '<li><b>' + p.enCurso + '</b> en curso o vencida(s) sin presentar quedan <b>anuladas</b>.</li>' : '') +
        (p.cerradas ? '<li><b>' + p.cerradas + '</b> ya presentada(s) se conservan: la obligación queda en <b>Eliminadas</b> con su historial y comprobantes, y se puede restaurar.</li>' : '<li>No tiene presentaciones: se borra por completo.</li>') +
        '</ul><div class="campo"><label for="mot">Motivo (queda en el historial)</label><textarea id="mot" rows="2" placeholder="Ej.: la empresa dejó de estar obligada desde enero"></textarea></div>',
        '<button class="btn" id="cx">Cancelar</button><button class="btn peligro" id="ok">Eliminar</button>');
      $('#cx', v).onclick = cerrarModal;
      $('#ok', v).onclick = function () {
        var m = $('#mot', v).value.trim();
        if (!m) { $('#mot', v).focus(); return toast('Escribe el motivo.', true); }
        accion('eliminarObligacion', { id: id, motivo: m }, function (r) { cerrarModal(); return 'Obligación eliminada' + (r.conservada ? '; su historial quedó en “Eliminadas”' : ''); }).catch(function () {});
      };
    }).catch(function (e) { toast(e.message, true); });
  }

  function historialObligacion(id) {
    llamar('historialObligacion', { id: id }).then(function (r) {
      var o = r.obligacion, i = inst(o.institucionId), ind = r.indicadores, t = r.hoy;
      var el = R.esVerdadero(o.eliminada), editar = puede('EDITAR_OBLIGACIONES');
      var abiertos = r.vencimientos.filter(function (v) { return !R.estaCerrado(v); }).length;
      var filas = r.vencimientos.map(function (v) {
        var at = R.aTiempo(v);
        return '<tr><td>' + h(v.etiqueta) + '</td><td class="num" style="white-space:nowrap">' + h(R.formatoCorto(v.fechaVence)) + '</td><td>' + chip(Object.assign({}, v)) + '</td>' +
          '<td class="num" style="white-space:nowrap">' + (v.presentadoEn ? h(R.formatoCorto(v.presentadoEn)) + (at === false ? ' <span class="cuenta ambar">tarde</span>' : at ? ' <span class="cuenta verde">a tiempo</span>' : '') : '<span class="muted">—</span>') + '</td>' +
          '<td>' + h(nombre(v.presentadoPor || v.responsable)) + '</td><td>' + (v.tieneComprobante && (v.comprobanteUrl || puede('DESCARGAR_COMPROBANTES')) ? '<button class="btn chico" data-comp="' + h(v.id) + '" title="Descargar comprobante">' + ico('descargar', 14) + '</button>' : v.tieneComprobante ? ico('check', 14) : '') + '</td></tr>';
      }).join('');
      var cambios = r.cambios.map(function (b) {
        return '<li><i></i><div><b>' + h(b.accion) + '</b> · ' + h(b.usuario === 'sistema' ? 'Sistema' : nombre(b.usuario)) + '<small>' + h(String(b.fecha).replace('T', ' ').slice(0, 16)) + '</small>' + (b.detalle ? '<div class="peq muted">' + h(b.detalle) + '</div>' : '') + '</div></li>';
      }).join('');
      var cuerpo = (el ? '<div class="aviso-demo"><b>Eliminada</b> el ' + h(String(o.eliminadaEn).slice(0, 10)) + ' por ' + h(nombre(o.eliminadaPor)) + '. Motivo: ' + h(o.motivoEliminacion || '—') + '</div>' : '') +
        '<div class="explica mb">' + ico('reloj', 16) + ' <b>' + h(R.explicarObligacion(o)) + '</b><div class="peq">' + h(i.nombre || '') + ' · Responsable: ' + h(nombre(o.responsable)) + (o.suplente ? ' · Suplente: ' + h(nombre(o.suplente)) : '') + '</div></div>' +
        '<div class="rejilla r-4 mb" style="gap:10px">' +
        '<div class="tarjeta kpi verde" style="padding:12px 14px"><div class="etq">A tiempo</div><div class="valor" style="font-size:24px">' + (ind.pctATiempo == null ? '—' : Math.round(ind.pctATiempo) + '%') + '</div><div class="nota">' + ind.aTiempo + ' de ' + ind.total + '</div></div>' +
        '<div class="tarjeta kpi ambar" style="padding:12px 14px"><div class="etq">Tarde</div><div class="valor" style="font-size:24px">' + ind.tarde + '</div></div>' +
        '<div class="tarjeta kpi rojo" style="padding:12px 14px"><div class="etq">Vencidas</div><div class="valor" style="font-size:24px">' + ind.vencidas + '</div></div>' +
        '<div class="tarjeta kpi" style="padding:12px 14px"><div class="etq">Pendientes</div><div class="valor" style="font-size:24px">' + abiertos + '</div></div></div>' +
        '<div class="campo mb"><label>Vencimientos (' + r.vencimientos.length + ')</label>' + (filas ? '<div class="envoltura-tabla" style="max-height:340px;border:1px solid var(--linea);border-radius:12px"><table class="tabla"><thead><tr><th>Periodo</th><th>Vence</th><th>Estado</th><th>Presentada</th><th>Por</th><th></th></tr></thead><tbody>' + filas + '</tbody></table></div>' : '<div class="muted">Sin vencimientos.</div>') + '</div>' +
        '<div class="campo"><label>Cambios registrados</label>' + (cambios ? '<ul class="linea-tiempo">' + cambios + '</ul>' : '<div class="muted peq">Sin cambios registrados (los cambios se registran desde esta versión).</div>') + '</div>';
      var pie = '<button class="btn" id="hexp">' + ico('lista', 16) + 'Exportar CSV</button><span style="flex:1"></span>' +
        (editar && el ? '<button class="btn primario" id="hrest">Restaurar</button>' : '') +
        (editar && !el ? '<button class="btn peligro" id="hdel">Eliminar</button><button class="btn primario" id="hedit">Editar</button>' : '');
      var m = modal('Historial · ' + h((o.formulario ? o.formulario + ' · ' : '') + o.nombre), cuerpo, pie, { lado: true, sub: h(i.sigla || i.nombre || '') });
      $$('[data-comp]', m).forEach(function (b) { b.onclick = function () { bajarComprobante(b.dataset.comp); }; });
      if ($('#hedit', m)) $('#hedit', m).onclick = function () { modalObligacion(id); };
      if ($('#hdel', m)) $('#hdel', m).onclick = function () { eliminarObligacion(id); };
      if ($('#hrest', m)) $('#hrest', m).onclick = function () {
        confirmar('La obligación vuelve a la lista como inactiva. Para que genere fechas otra vez, edítala y márcala como activa.', function () {
          accion('restaurarObligacion', { id: id }, 'Obligación restaurada (inactiva)').then(function () { S.filtros.obEstado = 'INACTIVAS'; pintar(); }).catch(function () {});
        });
      };
      $('#hexp', m).onclick = function () {
        var filasCsv = [['Periodo', 'Vence', 'Estado', 'Presentada el', 'A tiempo', 'Responsable', 'Presentada por', 'Comprobante']].concat(r.vencimientos.map(function (v) {
          var at = R.aTiempo(v);
          return [v.etiqueta, v.fechaVence, R.ESTADOS[R.estadoEfectivo(v, t)], v.presentadoEn || '', at === null ? '' : at ? 'Sí' : 'No', nombre(v.responsable), v.presentadoPor ? nombre(v.presentadoPor) : '', v.tieneComprobante ? 'Sí' : 'No'];
        }));
        descargar('historial-' + (o.formulario || o.nombre).replace(/[^\w-]+/g, '-') + '.csv', filasCsv.map(function (x) { return x.map(csvCelda).join(';'); }).join('\r\n'));
      };
    }).catch(function (e) { toast(e.message, true); });
  }

  function verObligacion(id) {
    var o = ob(id), i = inst(o.institucionId);
    modal(h(o.nombre), '<div class="explica mb">' + ico('reloj', 16) + ' <b>' + h(R.explicarObligacion(o)) + '</b><div class="peq">' + h(R.ejemploRegla(o, R.conjuntoFeriados(S.datos.feriados), hoy())) + '</div></div>' +
      '<dl class="dl"><dt>Formulario</dt><dd>' + h(o.formulario || '—') + '</dd><dt>Institución</dt><dd>' + h(i.nombre || '') + '</dd>' +
      '<dt>Responsable</dt><dd>' + h(nombre(o.responsable)) + '</dd><dt>Suplente</dt><dd>' + h(o.suplente ? nombre(o.suplente) : '—') + '</dd><dt>Notas</dt><dd>' + h(o.notas || '—') + '</dd></dl>');
  }

  var COLUMNAS_AYUDA = [
    ['nombre', 'Sí', 'Cómo se llama la obligación.', 'Declaración y pago de IVA'],
    ['formulario', 'No', 'Número del formulario oficial.', 'F-07'],
    ['institucion', 'Sí', 'Sigla o nombre de la institución. Si no existe, se crea.', 'DGII'],
    ['periodicidad', 'Sí*', 'Cada cuánto se presenta: MENSUAL, BIMESTRAL, TRIMESTRAL, SEMESTRAL o ANUAL. *Para FECHAS y UNICA puede ir vacía.', 'MENSUAL'],
    ['regla', 'Sí', 'Cómo se calcula la fecha límite: HABILES (día hábil N del mes siguiente), DIA_FIJO (día fijo del mes siguiente), ULTIMO_HABIL, FECHAS (fechas fijas del año) o UNICA (una sola vez).', 'HABILES'],
    ['parametro', 'Según regla', 'El dato de la regla: HABILES → número de día hábil; DIA_FIJO → día del mes; FECHAS → día/mes separados por punto y coma; UNICA → fecha día/mes/año; ULTIMO_HABIL → vacío.', '10 · 15 · 30/04 · 31/01;31/07 · 30/06/2027'],
    ['responsable_email', 'Sí', 'Correo de quien la atiende. Debe ser un usuario activo.', 'coordinacion@empresa.com'],
    ['suplente_email', 'No', 'Correo de quien la cubre. Otra persona.', 'sustituto@empresa.com'],
    ['requiere_revision', 'No', 'SI si otra persona debe aprobarla antes de presentarla.', 'NO'],
    ['implica_pago', 'No', 'SI si además de presentarla hay que pagarla.', 'SI'],
    ['exigir_comprobante', 'No', 'SI o NO para hacer una excepción; vacío = lo que diga la institución.', ''],
    ['notas', 'No', 'Instrucciones o comentarios.', '']
  ];
  function tablaColumnas() {
    return '<div class="envoltura-tabla" style="max-height:none"><table class="tabla"><thead><tr><th>Columna</th><th>¿Obligatoria?</th><th>Qué significa</th><th>Ejemplo</th></tr></thead><tbody>' +
      COLUMNAS_AYUDA.map(function (c) { return '<tr><td><code>' + c[0] + '</code></td><td>' + c[1] + '</td><td class="peq">' + c[2] + '</td><td class="peq num">' + h(c[3]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }

  VISTAS_PINTAR.carga = function (c) {
    var anio = +hoy().slice(0, 4);
    c.innerHTML = '<div class="rejilla mb"><div class="tarjeta"><header><h3>1. Descarga la plantilla</h3></header><div class="cuerpo">' +
      '<p>Llénala en Excel o Google Sheets, una fila por obligación o por evento único, y guárdala como <b>CSV</b>.</p>' +
      '<p><button class="btn" id="pl">Descargar plantilla con ejemplos</button> <button class="btn" id="ref">Descargar usuarios e instituciones</button></p>' +
      '<details open><summary class="muted">Qué va en cada columna</summary>' + tablaColumnas() + '<p class="peq muted">Si una obligación ya existe (mismo nombre y formulario) se actualiza en lugar de duplicarse. Las fechas pasadas no se generan.</p></details></div></div>' +
      '<div class="tarjeta"><header><h3>2. Sube el archivo</h3></header><div class="cuerpo"><label class="zona-archivo" id="zona"><input type="file" id="arch" accept=".csv,text/csv" hidden>' +
      '<b>Arrastra el CSV aquí o haz clic para elegirlo</b><div class="muted peq">Primero verás una vista previa; nada se guarda hasta que confirmes.</div></label>' +
      '<div class="form mt"><div class="fila"><input type="hidden" id="anioImp" value="' + anio + '">' +
      '<label class="check" style="align-self:end"><input type="checkbox" id="genImp" checked> Crear sus fechas de los próximos 12 meses al importar</label></div></div></div></div></div><div id="prev"></div>';
    var filas = null;
    $('#pl').onclick = function () {
      var u = ejecutores(), r1 = (u[0] || {}).email || 'responsable@empresa.com', r2 = (u[1] || {}).email || '';
      var ej = [R.COLUMNAS_PLANTILLA,
        ['Informe mensual de operaciones', 'BCR-01', 'BCR', 'MENSUAL', 'HABILES', '5', r1, r2, 'NO', 'NO', '', 'Ejemplo: borrar esta fila'],
        ['Licencia de funcionamiento municipal', '', 'Alcaldía', 'ANUAL', 'FECHAS', '28/02', r1, r2, 'SI', 'SI', 'SI', 'Ejemplo'],
        ['Entrega de estados financieros al banco', '', 'Banco', 'UNICA', 'UNICA', '15/12/' + anio, r1, '', 'NO', 'NO', 'NO', 'Evento único']];
      descargar('plantilla-obligaciones.csv', ej.map(function (r) { return r.map(csvCelda).join(';'); }).join('\r\n'));
    };
    $('#ref').onclick = function () {
      var t = [['tipo', 'valor', 'nombre', 'rol']].concat(ejecutores().map(function (u) { return ['usuario', u.email, u.nombre, (R.ROLES[u.rol] || {}).nombre]; }))
        .concat(S.datos.instituciones.map(function (i) { return ['institucion', i.sigla || i.nombre, i.nombre, '']; }));
      descargar('referencia-usuarios-instituciones.csv', t.map(function (r) { return r.map(csvCelda).join(';'); }).join('\r\n'));
    };
    function leer(file) {
      var rd = new FileReader();
      rd.onload = function () {
        filas = R.leerCSV(rd.result);
        if (!filas.length) return toast('El archivo no tiene filas.', true);
        llamar('importar', { filas: filas, simular: true }).then(vista).catch(function (e) { toast(e.message, true); });
      };
      rd.readAsText(file, 'utf-8');
    }
    function vista(r) {
      $('#prev').innerHTML = '<div class="tarjeta"><header><h3>Vista previa</h3><span class="etiqueta">' + r.validas + ' válidas</span>' + (r.conErrores ? '<span class="etiqueta" style="background:var(--rojo-suave);color:var(--rojo)">' + r.conErrores + ' con errores</span>' : '') +
        '<button class="btn primario mas" id="imp"' + (r.validas ? '' : ' disabled') + '>Importar ' + r.validas + ' fila(s) válida(s)</button></header>' +
        '<div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Fila</th><th>Obligación</th><th>Acción</th><th>Resultado</th></tr></thead><tbody>' +
        r.filas.map(function (f) {
          return '<tr><td class="num">' + f.fila + '</td><td>' + h(f.nombre || '—') + '</td><td>' + (f.errores.length ? '—' : f.accion === 'crear' ? 'Crear' : 'Actualizar') + '</td><td>' +
            (f.errores.length ? '<ul class="err-lista">' + f.errores.map(function (e) { return '<li>' + h(e) + '</li>'; }).join('') + '</ul>' : '<span class="ok">✓ Lista</span>') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
      if ($('#imp')) $('#imp').onclick = function () {
        accion('importar', { filas: filas, anio: $('#anioImp').value, generar: $('#genImp').checked }, function (x) { return 'Importadas ' + x.importadas + ' obligaciones y ' + x.vencimientosCreados + ' vencimientos.'; })
          .then(function () { ir('obligaciones'); }).catch(function () {});
      };
    }
    var zona = $('#zona');
    $('#arch').onchange = function () { if (this.files[0]) leer(this.files[0]); this.value = ''; };
    zona.addEventListener('dragover', function (e) { e.preventDefault(); zona.classList.add('sobre'); });
    zona.addEventListener('dragleave', function () { zona.classList.remove('sobre'); });
    zona.addEventListener('drop', function (e) { e.preventDefault(); zona.classList.remove('sobre'); if (e.dataTransfer.files[0]) leer(e.dataTransfer.files[0]); });
  };

  VISTAS_PINTAR.indicadores = function (c, acc) {
    var area = puede('VER_INDICADORES_AREA'), A = S.anioInd, t = hoy();
    var anios = {}; S.datos.vencimientos.forEach(function (v) { anios[v.fechaVence.slice(0, 4)] = 1; }); anios[A] = 1;
    acc.innerHTML = '<select class="btn" id="anioI">' + Object.keys(anios).sort().map(function (a) { return '<option' + (+a === A ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>';
    var base = S.datos.vencimientos.filter(function (v) { return +v.fechaVence.slice(0, 4) === A; });
    if (!area) base = base.filter(function (v) { return R.mismo(v.responsable, yo()) || R.mismo(v.presentadoPor, yo()); });
    var tot = R.indicadores(base, t);
    var meses = R.MESES.map(function (n, i) { return R.indicadores(base.filter(function (v) { return +v.fechaVence.slice(5, 7) === i + 1; }), t); });
    var max = Math.max.apply(null, meses.map(function (m) { return m.total; }).concat([1]));
    var porResp = R.indicadoresPor(base, t, function (v) { return v.responsable; }).sort(function (a, b) { return (a.pctATiempo || 0) - (b.pctATiempo || 0); });
    var porInst = R.indicadoresPor(base, t, function (v) { return ob(v.obligacionId).institucionId; });
    var porOb = R.indicadoresPor(base, t, function (v) { return v.obligacionId; }).filter(function (r) { return r.tarde + r.vencidas > 0; }).sort(function (a, b) { return (b.tarde + b.vencidas) - (a.tarde + a.vencidas); }).slice(0, 8);
    function filaInd(nombreFila, r) {
      return '<tr><td>' + nombreFila + '</td><td class="num">' + r.total + '</td><td class="num">' + r.aTiempo + '</td><td class="num">' + r.tarde + '</td><td class="num">' + r.vencidas + '</td>' +
        '<td><div style="display:flex;gap:8px;align-items:center"><div class="medidor"><span style="width:' + (r.pctATiempo || 0) + '%"></span></div><b class="num">' + (r.pctATiempo == null ? '—' : r.pctATiempo + '%') + '</b></div></td></tr>';
    }
    var cab = '<thead><tr><th></th><th>Total</th><th>A tiempo</th><th>Tarde</th><th>Vencidas</th><th>% a tiempo</th></tr></thead>';
    c.innerHTML = (area ? '' : '<p class="muted mb">Estos son tus indicadores personales (vencimientos asignados a ti).</p>') +
      '<div class="rejilla r-4 mb"><div class="tarjeta kpi verde"><div class="etq">Presentadas a tiempo</div><div class="valor">' + (tot.pctATiempo == null ? '—' : tot.pctATiempo + '%') + '</div><div class="nota">' + tot.aTiempo + ' de ' + tot.total + ' que ya vencieron</div></div>' +
      '<div class="tarjeta kpi ambar"><div class="etq">Presentadas tarde</div><div class="valor">' + tot.tarde + '</div><div class="nota">después de la fecha límite</div></div>' +
      '<div class="tarjeta kpi rojo"><div class="etq">Vencidas sin presentar</div><div class="valor">' + tot.vencidas + '</div><div class="nota">aún abiertas</div></div>' +
      '<div class="tarjeta kpi"><div class="etq">Anticipación promedio</div><div class="valor">' + (tot.anticipacionPromedio == null ? '—' : tot.anticipacionPromedio) + '</div><div class="nota">días antes del vencimiento</div></div></div>' +
      '<div class="tarjeta mb"><header><h3>Cumplimiento por mes de vencimiento · ' + A + '</h3><div class="leyenda mas"><span><i style="background:var(--verde)"></i>A tiempo</span><span><i style="background:#f0a24a"></i>Tarde</span><span><i style="background:var(--rojo)"></i>Vencida</span></div></header><div class="cuerpo"><div class="barras">' +
      meses.map(function (m, i) {
        var esc = 170 / max;
        return '<div class="barra-mes" title="' + R.MESES[i] + ': ' + m.aTiempo + ' a tiempo, ' + m.tarde + ' tarde, ' + m.vencidas + ' vencidas"><span class="pct">' + (m.pctATiempo == null ? '' : Math.round(m.pctATiempo) + '%') + '</span><div class="pila">' +
          '<span style="height:' + (m.aTiempo * esc) + 'px;background:var(--verde)"></span><span style="height:' + (m.tarde * esc) + 'px;background:#f0a24a"></span><span style="height:' + (m.vencidas * esc) + 'px;background:var(--rojo)"></span></div><span class="mes">' + R.MESES[i].slice(0, 3) + '</span></div>';
      }).join('') + '</div><p class="muted peq">Solo cuentan los vencimientos cuya fecha ya pasó o que ya se presentaron.</p></div></div>' +
      '<div class="rejilla r-2">' + (area ? '<div class="tarjeta"><header><h3>Por responsable</h3></header><table class="tabla">' + cab + '<tbody>' + porResp.map(function (r) { return filaInd(h(nombre(r.clave)), r); }).join('') + '</tbody></table></div>' : '') +
      '<div class="tarjeta"><header><h3>Por institución</h3></header><table class="tabla">' + cab + '<tbody>' + porInst.map(function (r) { var i = inst(r.clave); return filaInd(h(i.sigla || i.nombre || '—'), r); }).join('') + '</tbody></table></div>' +
      '<div class="tarjeta"><header><h3>Obligaciones con más incidencias</h3></header>' + (porOb.length ? '<table class="tabla">' + cab + '<tbody>' + porOb.map(function (r) { var o = ob(r.clave); return filaInd(h((o.formulario ? o.formulario + ' · ' : '') + o.nombre), r); }).join('') + '</tbody></table>' : '<div class="vacio">Sin incidencias.</div>') + '</div></div>';
    $('#anioI').onchange = function () { S.anioInd = +this.value; pintar(); };
  };

  VISTAS_PINTAR.equipo = function (c, acc) {
    var gest = puede('GESTIONAR_USUARIOS');
    acc.innerHTML = (gest ? '<button class="btn primario" id="nu">+ Usuario</button>' : '') + (puede('EJECUTAR') || puede('ASIGNAR') ? '<button class="btn" id="nd">+ Delegación</button>' : '');
    var us = S.datos.usuarios.slice().sort(function (a, b) { return R.nivel(b) - R.nivel(a) || (a.nombre < b.nombre ? -1 : 1); });
    var t = hoy();
    var dels = S.datos.delegaciones.slice().sort(function (a, b) { return a.desde < b.desde ? 1 : -1; });
    var roles = Object.keys(R.ROLES).concat(['ADMIN']);
    c.innerHTML = '<div class="tarjeta mb"><header><h3>Usuarios</h3><span class="muted peq mas">Solo quienes están aquí pueden entrar.</span></header><div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Tareas abiertas</th><th></th></tr></thead><tbody>' +
      us.map(function (u) {
        var n = S.datos.vencimientos.filter(function (v) { return !R.estaCerrado(v) && R.mismo(v.responsable, u.email); }).length;
        return '<tr' + (u.activo === false ? ' style="opacity:.5"' : '') + '><td><b>' + h(u.nombre) + '</b>' + (u.activo === false ? ' <span class="etiqueta">Inactivo</span>' : '') + '</td><td>' + h(u.email) + '</td><td>' + h((R.ROLES[u.rol] || {}).nombre) + (u.adminSistema ? ' <span class="etiqueta">Admin</span>' : '') + '</td><td class="num">' + n + '</td>' +
          '<td>' + (gest ? '<button class="btn chico" data-u="' + h(u.email) + '">Editar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="tarjeta mb"><header><h3>Delegaciones temporales</h3><span class="muted peq mas">Durante el rango, quien cubre recibe los avisos y puede ejecutar las tareas.</span></header>' +
      (dels.length ? '<table class="tabla"><thead><tr><th>Quién se ausenta</th><th>Lo cubre</th><th>Desde</th><th>Hasta</th><th>Motivo</th><th>Estado</th><th></th></tr></thead><tbody>' + dels.map(function (d) {
        var estado = t < d.desde ? 'Programada' : t > d.hasta ? 'Terminada' : 'Activa';
        var borrar = R.mismo(d.de, yo()) || R.mismo(d.creadoPor, yo()) || puede('ASIGNAR');
        return '<tr><td>' + h(nombre(d.de)) + '</td><td>' + h(nombre(d.a)) + '</td><td class="num">' + h(R.formatoCorto(d.desde)) + '</td><td class="num">' + h(R.formatoCorto(d.hasta)) + '</td><td>' + h(d.motivo) + '</td><td>' + estado + '</td><td>' + (borrar ? '<button class="btn chico peligro" data-d="' + h(d.id) + '">Eliminar</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="vacio">No hay delegaciones.</div>') + '</div>' +
      '<div class="tarjeta mb"><header><h3>Roles</h3><span class="muted peq mas">Todos, menos Gerente Administrativo y Auditor, pueden tener tareas. Nadie aprueba su propio trabajo.</span></header><div class="roles-desc">' +
      Object.keys(R.ROLES).map(function (k) { var n = S.datos.usuarios.filter(function (x) { return x.rol === k && x.activo !== false; }).length; return '<div class="rol-card"><b>' + R.ROLES[k].nombre + ' <span class="etiqueta">' + n + '</span></b><span>' + R.ROLES[k].descripcion + '</span></div>'; }).join('') +
      '<div class="rol-card"><b>Administrador del sistema</b><span>Marca adicional para quien mantiene la app (por ejemplo, TI). Siempre puede gestionar usuarios y la configuración.</span></div></div></div>' +
      '<div class="tarjeta"><header><h3>Permisos por rol</h3>' + (gest ? '<span class="muted peq">Marca o desmarca y guarda. Así el área puede crecer sin cambiar la app.</span><span class="mas" style="display:flex;gap:8px"><button class="btn chico" id="prest">Restablecer</button><button class="btn chico primario" id="pguar" disabled>Guardar permisos</button></span>' : '<span class="muted peq mas">Solo lectura.</span>') + '</header><div class="envoltura-tabla"><table class="tabla matriz"><thead><tr><th>Permiso</th>' +
      roles.map(function (r) { return '<th>' + (r === 'ADMIN' ? 'Admin. del sistema' : R.ROLES[r].nombre) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      Object.keys(R.PERMISOS_BASE).map(function (p) {
        return '<tr><td>' + R.PERMISOS_DESC[p] + '</td>' + roles.map(function (r) {
          var tiene = (R.PERMISOS[p] || []).indexOf(r) >= 0;
          var fijo = r === 'ADMIN' && (p === 'GESTIONAR_USUARIOS' || p === 'CONFIGURAR');
          return '<td>' + (gest ? '<input type="checkbox" data-perm="' + p + '" data-rol="' + r + '"' + (tiene ? ' checked' : '') + (fijo ? ' disabled title="El administrador del sistema siempre lo tiene"' : '') + ' aria-label="' + h(R.PERMISOS_DESC[p] + ' · ' + (r === 'ADMIN' ? 'Admin' : R.ROLES[r].nombre)) + '">' : (tiene ? '<span class="ok">✓</span>' : '<span class="no">—</span>')) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></div>';
    if ($('#nu')) $('#nu').onclick = function () { modalUsuario(); };
    if ($('#nd')) $('#nd').onclick = modalDelegacion;
    $$('[data-u]', c).forEach(function (b) { b.onclick = function () { modalUsuario(b.dataset.u); }; });
    if (gest) {
      $$('[data-perm]', c).forEach(function (cb) { cb.onchange = function () { $('#pguar').disabled = false; }; });
      $('#pguar').onclick = function () {
        var mapa = {};
        Object.keys(R.PERMISOS_BASE).forEach(function (p) { mapa[p] = $$('[data-perm="' + p + '"]', c).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.rol; }); });
        accion('guardarPermisos', { mapa: mapa }, 'Permisos guardados').catch(function () {});
      };
      $('#prest').onclick = function () { confirmar('¿Volver a los permisos por omisión?', function () { accion('guardarPermisos', { restablecer: true }, 'Permisos restablecidos').catch(function () {}); }); };
    }
    $$('[data-d]', c).forEach(function (b) { b.onclick = function () { confirmar('¿Eliminar la delegación?', function () { accion('eliminarDelegacion', { id: b.dataset.d }, 'Delegación eliminada').catch(function () {}); }); }; });
  };

  VISTAS_PINTAR.config = function (c) {
    var conf = puede('CONFIGURAR');
    var cfg = {}; S.datos.config.forEach(function (x) { cfg[x.clave] = x; });
    var campos = [['NOMBRE_EMPRESA', 'Nombre de la empresa'], ['URL_APP', 'Dirección de la app (para los correos)'], ['CORREO_REMITENTE', 'Los correos salen desde (alias)'], ['CALENDARIO_MODO', 'Calendario'], ['CORREO_RESPUESTA', 'Las respuestas a los avisos llegan a'], ['URL_MANUAL', 'Enlace a otro manual (opcional)'], ['DIAS_AVISO', 'Días de aviso al responsable'], ['ESCALAMIENTO', 'Escalamiento: coordinador, gerente de finanzas, gerente general'],
      ['GENERACION_AUTOMATICA', 'Crear solas las fechas de los próximos 12 meses'], ['CALENDARIO_DIAS', 'Anticipación de la invitación (solo modo Invitación)'], ['RESUMEN_SEMANAL', 'Resumen semanal los lunes'], ['COMPROBANTE_OBLIGATORIO', 'Exigir comprobante (valor general, para instituciones sin regla propia)']];
    c.innerHTML = (conf ? '<div class="rejilla r-2 mb"><div class="tarjeta"><header><h3>Parámetros</h3></header><div class="cuerpo"><form class="form" id="fc">' +
      campos.map(function (x) {
        var v = cfg[x[0]] ? cfg[x[0]].valor : '', d = cfg[x[0]] ? cfg[x[0]].descripcion : '';
        var input = x[0] === 'GENERACION_AUTOMATICA' ? '<select name="GENERACION_AUTOMATICA"><option' + (v !== 'NO' ? ' selected' : '') + '>SI</option><option' + (v === 'NO' ? ' selected' : '') + '>NO</option></select>' : x[0] === 'CALENDARIO_MODO' ? '<select name="CALENDARIO_MODO"><option value="COMPARTIDO"' + (v !== 'INVITACION' ? ' selected' : '') + '>Compartido: cada persona agrega el calendario “Vencimientos fiscales”</option><option value="INVITACION"' + (v === 'INVITACION' ? ' selected' : '') + '>Invitación al responsable y suplente</option></select>' : (x[0] === 'RESUMEN_SEMANAL' || x[0] === 'COMPROBANTE_OBLIGATORIO') ? '<select name="' + x[0] + '"><option' + (v === 'SI' ? ' selected' : '') + '>SI</option><option' + (v !== 'SI' ? ' selected' : '') + '>NO</option></select>' : '<input name="' + x[0] + '" value="' + h(v) + '">';
        return '<div class="campo"><label>' + x[1] + '</label>' + input + '<span class="ayuda">' + h(d) + '</span></div>';
      }).join('') + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primario">Guardar</button><button type="button" class="btn" id="pc">Enviarme un correo de prueba</button><button type="button" class="btn" id="pcal">' + ico('calendario', 16) + 'Compartir calendario con el equipo</button></div></form></div></div>' +
      '<div class="tarjeta"><header><h3>Feriados y asuetos</h3><button class="btn chico mas" id="nf">+ Agregar</button></header><div class="envoltura-tabla" style="max-height:520px"><table class="tabla"><tbody>' +
      S.datos.feriados.map(function (f) { return '<tr><td class="num" style="white-space:nowrap">' + h(R.formatoCorto(f.fecha)) + '</td><td>' + h(f.motivo) + '</td><td><button class="btn chico peligro" data-f="' + h(f.fecha) + '">Quitar</button></td></tr>'; }).join('') +
      '</tbody></table></div><div class="cuerpo muted peq">Al agregar o quitar un feriado se recalculan las fechas abiertas de ese año.</div></div></div>' : '') +
      (puede('VER_BITACORA') ? '<div class="tarjeta"><header><h3>Bitácora</h3><button class="btn chico mas" id="vb">Cargar</button></header><div id="bit"><div class="vacio">Pulsa “Cargar” para ver los últimos movimientos.</div></div></div>' : '');
    if (conf) {
      $('#fc').onsubmit = function (e) { e.preventDefault(); accion('guardarConfig', { valores: valores(this) }, 'Configuración guardada').catch(function () {}); };
      $('#pcal').onclick = function () {
        llamar('compartirCalendario').then(function (r) {
          var v = modal('Calendario compartido', '<p>Personas nuevas: <b>' + r.nuevos.length + '</b>' + (r.nuevos.length ? ' (' + r.nuevos.map(h).join(', ') + '). Cada una recibió un correo con el botón para agregarlo.' : '.') + '</p><p>Ya lo tenían: <b>' + r.yaTenian + '</b> · Eventos sincronizados ahora: <b>' + r.eventos + '</b></p>' +
            '<p class="muted">Cada persona debe pulsar <b>Agregar</b> una sola vez (en el correo o en el aviso de Inicio). Enlace para compartir:</p><div class="notas" style="user-select:all">' + h(r.enlace) + '</div>', '<button class="btn primario" id="cx">Listo</button>');
          $('#cx', v).onclick = cerrarModal;
        }).catch(function (e) { toast(e.message, true); });
      };
      $('#pc').onclick = function () { llamar('probarCorreo').then(function () { toast('Correo enviado a ' + yo()); }).catch(function (e) { toast(e.message, true); }); };
      $('#nf').onclick = function () {
        var v = modal('Agregar feriado', '<form class="form" id="ff"><div class="campo"><label>Fecha</label><input type="date" name="fecha" required></div><div class="campo"><label>Motivo</label><input name="motivo" placeholder="Asueto"></div></form>', '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Guardar</button>');
        $('#cx', v).onclick = cerrarModal;
        $('#ok', v).onclick = function () { accion('guardarFeriado', valores(v), function (r) { cerrarModal(); return 'Feriado guardado' + (r.recalculados ? ' · ' + r.recalculados + ' fechas recalculadas' : ''); }).catch(function () {}); };
      };
      $$('[data-f]', c).forEach(function (b) { b.onclick = function () { confirmar('¿Quitar el feriado del ' + b.dataset.f + '?', function () { accion('eliminarFeriado', { fecha: b.dataset.f }, function (r) { return 'Feriado quitado' + (r.recalculados ? ' · ' + r.recalculados + ' fechas recalculadas' : ''); }).catch(function () {}); }); }; });
    }
    if ($('#vb')) $('#vb').onclick = function () {
      llamar('bitacora', { limite: 300 }).then(function (l) {
        $('#bit').innerHTML = l.length ? '<div class="envoltura-tabla"><table class="tabla"><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>' + l.map(function (b) {
          return '<tr><td class="num" style="white-space:nowrap">' + h(String(b.fecha).replace('T', ' ').slice(0, 16)) + '</td><td>' + h(b.usuario === 'sistema' ? 'Sistema' : nombre(b.usuario)) + '</td><td>' + h(b.accion) + '</td><td class="peq">' + h(b.detalle) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="vacio">Sin movimientos.</div>';
      }).catch(function (e) { toast(e.message, true); });
    };
  };

  VISTAS_PINTAR.ayuda = function (c) {
    var p = S.datos.parametros || {}, u = S.sesion.usuario, rol = R.ROLES[u.rol] || {};
    var fer = R.conjuntoFeriados(S.datos.feriados), t = hoy();
    var ejemplos = [
      ['HABILES', { regla: 'HABILES', parametro: '10', periodicidad: 'MENSUAL' }, 'IVA (F-07), pago a cuenta (F-14), planilla ISSS/AFP'],
      ['DIA_FIJO', { regla: 'DIA_FIJO', parametro: '15', periodicidad: 'MENSUAL' }, 'Impuestos municipales en algunas alcaldías'],
      ['ULTIMO_HABIL', { regla: 'ULTIMO_HABIL', parametro: '', periodicidad: 'MENSUAL' }, 'Informes internos o bancarios de fin de mes'],
      ['FECHAS', { regla: 'FECHAS', parametro: '04-30', periodicidad: 'ANUAL' }, 'Renta anual (F-11) el 30 de abril'],
      ['UNICA', { regla: 'UNICA', parametro: R.sumarDias(t, 20), periodicidad: 'UNICA' }, 'Responder un requerimiento de la DGII']
    ];
    var esc = String(p.ESCALAMIENTO || '1,0,-1').split(',');
    var misPermisos = Object.keys(R.PERMISOS_BASE).filter(function (k) { return puede(k); });
    var glosario = [
      ['Obligación', 'Algo que la empresa debe presentar de forma periódica ante una institución. Ej.: la declaración de IVA.'],
      ['Vencimiento', 'Cada fecha concreta de una obligación. Ej.: el IVA de enero, que vence el 13 de febrero.'],
      ['Periodo', 'El mes, trimestre o año que se declara. Ej.: “Enero 2026”.'],
      ['Periodicidad', 'Cada cuánto se repite: mensual, bimestral, trimestral, semestral, anual o una sola vez.'],
      ['Cuándo vence (regla)', 'La forma de calcular la fecha límite. Ver la tabla de reglas de esta página.'],
      ['Día hábil', 'De lunes a viernes, sin contar los asuetos cargados en Configuración.'],
      ['Responsable', 'Quien debe hacer la tarea. Recibe los avisos y la invitación de calendario.'],
      ['Suplente', 'Quien la cubre si el responsable no está. También recibe los avisos y puede hacerla.'],
      ['Delegación temporal', 'Rango de fechas en que otra persona cubre todas las tareas de alguien (vacaciones, incapacidad).'],
      ['Requiere revisión', 'Antes de presentarla, otra persona con permiso de aprobar debe revisarla. Nadie aprueba su propio trabajo.'],
      ['Implica pago', 'Además de presentarla hay que pagarla; se agrega el paso “Pagada”.'],
      ['Comprobante', 'La constancia de presentación (PDF o imagen). Se guarda en Drive. Puede ser obligatorio según la institución.'],
      ['Escalamiento', 'Aviso automático a la jefatura cuando una tarea se acerca al vencimiento o vence sin presentarse.'],
      ['Verificar', 'Marca del catálogo inicial: el plazo debe confirmarse con el contador antes de confiar en él.'],
      ['Activa / inactiva', 'Una obligación inactiva deja de crear fechas y se quitan las futuras que aún no se trabajaron; lo presentado se conserva.'],
      ['Eliminada', 'Obligación retirada. Si ya tuvo presentaciones, queda en la pestaña “Eliminadas” con su historial y se puede restaurar.']
    ];
    var pasos = [
      ['Marcar una tarea como presentada', ['Abre la tarea desde Inicio, Mis tareas o el Calendario.', 'Pulsa “Marcar presentada”.', 'Revisa la fecha de presentación y adjunta la constancia (PDF o foto). Si la institución lo exige, no podrás confirmar sin ella.', 'Confirma. Los avisos se detienen y el evento del calendario queda con ✔.']],
      ['Revisar y aprobar el trabajo de otro', ['En Inicio verás “Por revisar y aprobar”.', 'Abre la tarea, revisa los documentos y pulsa “Aprobar revisión”.', 'Si algo falta, usa “Devolver” y escribe el motivo: le llega un correo a quien la preparó.']],
      ['Cubrir vacaciones o ausencias', ['Ve a Equipo y roles → “+ Delegación”.', 'Elige quién te cubre y el rango de fechas.', 'Durante ese rango esa persona recibe tus avisos y puede ejecutar tus tareas. Al terminar, todo vuelve solo.']],
      ['Crear una obligación nueva', ['Ve a Obligaciones → “+ Obligación”.', 'Escribe qué es y ante qué institución.', 'Elige cuándo vence; la app te muestra la frase y la próxima fecha para que confirmes que está bien.', 'Asigna responsable y suplente y guarda. Si marcas “Crear ya sus vencimientos”, aparecen en el calendario.']],
      ['Ver el historial de una obligación', ['Ve a Obligaciones y toca la obligación o su botón “Historial”.', 'Verás su % a tiempo, todos sus vencimientos con quién y cuándo se presentaron, los comprobantes y los cambios (quién la creó y qué se editó).', '“Exportar CSV” descarga ese historial.']],
      ['Eliminar una obligación', ['Abre su historial o “Editar” y pulsa “Eliminar”.', 'La app te muestra qué pasará y pide el motivo: las fechas futuras se borran; si ya tuvo presentaciones se conserva en “Eliminadas” con su historial y se puede restaurar.', 'Para solo pausarla, desmárcala como “Activa”.']],
      ['Exigir comprobante para una institución', ['Ve a Obligaciones → tabla “Instituciones”.', 'Marca “Exige comprobante” en la institución.', 'Si una obligación de esa institución no lo necesita, ábrela y elige “No exigir” en “Comprobante al marcar presentada”.']],
      ['Cargar muchas obligaciones a la vez', ['Ve a Carga masiva y descarga la plantilla.', 'Llénala en Excel (una fila por obligación) y guárdala como CSV.', 'Súbela: verás una vista previa con los errores de cada fila. Solo se importan las filas correctas.']],
      ['Descargar comprobantes para auditoría', ['Ve a Vencimientos y filtra por “Presentadas”, año, mes o institución.', 'Pulsa “Comprobantes (ZIP)”. Se descarga un archivo con las constancias ordenadas por institución (hasta 80 por descarga).', 'Para uno solo, abre la tarea y pulsa “Descargar comprobante”.']]
    ];
    var faq = [
      ['¿Por qué una fecha no coincide con el día que dice la ley?', 'Si el día cae en fin de semana o asueto, la app la corre al siguiente día hábil, igual que Hacienda. Revisa que los asuetos del año estén cargados en Configuración.'],
      ['¿Puedo cambiar una fecha ya generada?', 'Si el cambio es para todos los periodos, edita la obligación. Si es una excepción puntual, crea un vencimiento puntual con “+ Vencimiento” y anula el anterior.'],
      ['Dejé de recibir avisos de una tarea', 'Los avisos se detienen cuando la tarea está presentada o anulada. Si sigue abierta, confirma que eres responsable, suplente o que tienes una delegación activa.'],
      ['¿Quién puede ver los comprobantes?', 'Quienes tienen el permiso “Descargar comprobantes” (por omisión: gerencias, coordinación y auditoría) y las personas asignadas a esa tarea.'],
      ['El equipo creció, ¿qué cambio?', 'Da de alta a las personas en Equipo y roles, asígnales obligaciones y, si hace falta, ajusta la tabla de permisos. No hay que modificar la app.']
    ];
    var secciones = [['funciona', 'Cómo funciona'], ['rol', 'Tu rol'], ['estados', 'Estados'], ['reglas', 'Cómo se calculan las fechas'], ['avisos', 'Avisos y escalamiento'], ['pasos', 'Paso a paso'], ['glosario', 'Glosario de campos'], ['faq', 'Preguntas frecuentes']];
    c.innerHTML = '<div class="ayuda-doc">' +
      '<div class="aviso-info">' + ico('ayuda') + '<span style="flex:1">El <b>manual completo</b> está publicado en la web: se puede abrir sin entrar a la app, compartir con el equipo e imprimir.</span><a class="btn primario chico" href="' + h(p.URL_MANUAL || 'manual.html') + '" target="_blank" rel="noopener">Abrir manual</a></div>' +
      '<div class="indice-ayuda">' + secciones.map(function (x) { return '<button class="pildora" data-sec="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="tarjeta mb" id="s-funciona"><div class="cuerpo"><h2>Cómo funciona</h2><p>La app guarda las <b>obligaciones</b> del área (qué se presenta, ante quién y cuándo vence) y a partir de ellas crea cada <b>vencimiento</b>. Antes de cada fecha avisa por correo y en el calendario a quien le toca; si nadie la presenta, avisa a la jefatura.</p>' +
      '<div class="flujo"><span class="chip e-PENDIENTE">1. Obligación</span><span class="sep">→</span><span class="chip e-PREPARADA">2. Vencimientos del año</span><span class="sep">→</span><span class="chip e-REVISADA">3. Avisos y calendario</span><span class="sep">→</span><span class="chip e-PRESENTADA">4. Presentada con comprobante</span><span class="sep">→</span><span class="chip e-PAGADA">5. Indicadores</span></div></div></div>' +
      '<div class="tarjeta mb" id="s-rol"><div class="cuerpo"><h2>Tu rol: ' + h(rol.nombre || '') + (u.adminSistema ? ' · Administrador del sistema' : '') + '</h2><p>' + h(rol.descripcion || '') + '</p><p class="muted">Con tu usuario puedes:</p><ul>' + misPermisos.map(function (k) { return '<li>' + R.PERMISOS_DESC[k] + '</li>'; }).join('') + '</ul></div></div>' +
      '<div class="tarjeta mb" id="s-estados"><div class="cuerpo"><h2>Estados de una tarea</h2><table class="tabla"><tbody>' +
      [['PENDIENTE', 'Aún no se ha trabajado.'], ['PREPARADA', 'Lista para presentarse. Si requiere revisión, espera el visto bueno.'], ['REVISADA', 'Aprobada por otra persona; ya se puede presentar.'], ['PRESENTADA', 'Se presentó ante la institución. Los avisos se detienen.'], ['PAGADA', 'Presentada y pagada (solo si implica pago).'], ['VENCIDA', 'Pasó la fecha límite y no se ha marcado como presentada. Se calcula sola.'], ['ANULADA', 'No aplica este periodo; no cuenta en los indicadores.']]
        .map(function (x) { return '<tr><td style="width:150px"><span class="chip e-' + x[0] + '">' + R.ESTADOS[x[0]] + '</span></td><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="tarjeta mb" id="s-reglas"><div class="cuerpo"><h2>Cómo se calculan las fechas</h2><p>Cada obligación tiene una forma de vencimiento. Si la fecha cae en sábado, domingo o asueto, se corre al siguiente día hábil.</p></div><div class="envoltura-tabla" style="max-height:none"><table class="tabla"><thead><tr><th>Forma de vencimiento</th><th>Qué significa</th><th>Dato que pide</th><th>Ejemplo real</th></tr></thead><tbody>' +
      ejemplos.map(function (x) { var r = R.REGLAS_VENCIMIENTO[x[0]]; return '<tr><td><b>' + r.nombre + '</b><div class="muted peq">' + x[2] + '</div></td><td class="peq">' + r.explicacion + '</td><td class="peq">' + (r.parametro ? '<b>' + r.parametro + '</b>: ' : '') + r.ayudaParametro + '</td><td class="peq">' + h(R.ejemploRegla(x[1], fer, t)) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="tarjeta mb" id="s-avisos"><div class="cuerpo"><h2>Avisos y escalamiento</h2><ul>' +
      '<li><b>Correo al responsable y al suplente</b> ' + h(String(p.DIAS_AVISO || '5,2,1,0').split(',').map(function (d) { d = +d; return d === 0 ? 'el mismo día' : d === 1 ? '1 día antes' : d + ' días antes'; }).join(', ')) + '.</li>' +
      (enlaceCalendario() ? '<li><b>Calendario “Vencimientos fiscales”</b>: <a href="' + h(enlaceCalendario()) + '" target="_blank" rel="noopener">agrégalo a tu Google Calendar</a> una sola vez. Luego, en Google Calendar → Configuración → “Vencimientos fiscales” → <i>Notificaciones de eventos de todo el día</i>, elige “1 día antes a las 9:00” para recibir la notificación en tu computadora.</li>'
        : '<li><b>Invitación de calendario</b> con recordatorios: aparece como notificación en tu computadora (Google Calendar u Outlook).</li>') +
      '<li><b>Escalamiento</b> si sigue sin presentarse: a Coordinación ' + diaTxt(esc[0]) + ', a Gerencia de Finanzas ' + diaTxt(esc[1]) + ' y a Gerencia General ' + diaTxt(esc[2]) + '.</li>' +
      '<li><b>Resumen semanal</b> cada lunes con lo que vence en la semana.</li></ul></div></div>' +
      '<div class="tarjeta mb" id="s-pasos"><div class="cuerpo"><h2>Paso a paso</h2>' + pasos.map(function (x) { return '<h3>' + x[0] + '</h3><ol>' + x[1].map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol>'; }).join('') + '</div></div>' +
      '<div class="tarjeta mb" id="s-glosario"><div class="cuerpo"><h2>Glosario de campos</h2></div><table class="tabla"><tbody>' + glosario.map(function (x) { return '<tr><td style="width:200px"><b>' + x[0] + '</b></td><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="cuerpo"><h3>Columnas de la plantilla de carga masiva</h3></div>' + tablaColumnas() + '</div>' +
      '<div class="tarjeta" id="s-faq"><div class="cuerpo"><h2>Preguntas frecuentes</h2>' + faq.map(function (x) { return '<h3>' + x[0] + '</h3><p>' + x[1] + '</p>'; }).join('') + '</div></div></div>';
    $$('[data-sec]', c).forEach(function (b) { b.onclick = function () { var el = $('#s-' + b.dataset.sec); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    function diaTxt(x) { x = +x; return x < 0 ? (-x === 1 ? 'al día siguiente de vencer' : (-x) + ' días después de vencer') : x === 0 ? 'el día del vencimiento' : x === 1 ? '1 día antes' : x + ' días antes'; }
  };

  VISTAS_PINTAR.bandeja = function (c) {
    var l = API.bandejaDemo();
    c.innerHTML = '<p class="muted mb">En la versión real estos correos llegan a cada persona. Pulsa “Ejecutar tarea diaria” arriba para simular los avisos de hoy.</p>' +
      (l.length ? l.map(function (m) {
        return '<details class="correo-demo"><summary><b>' + h(m.asunto) + '</b><span>' + h(m.para.join(', ')) + '</span></summary><div class="html">' + m.html + '</div></details>';
      }).join('') : '<div class="tarjeta vacio">Aún no hay correos. Prueba “Ejecutar tarea diaria”, reasignar una tarea o marcar una como preparada.</div>');
  };

  // ---------------------------------------------------------------------------
  // detalle de un vencimiento
  // ---------------------------------------------------------------------------
  function detalle(id, accionDirecta) {
    var v = S.datos.vencimientos.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    var o = ob(v.obligacionId), i = inst(o.institucionId);
    var rev = R.esVerdadero(v.requiereRevision), pago = R.esVerdadero(v.implicaPago);
    var pasos = ['PENDIENTE', 'PREPARADA'].concat(rev ? ['REVISADA'] : []).concat(['PRESENTADA']).concat(pago ? ['PAGADA'] : []);
    var idx = pasos.indexOf(v.estado);
    var me = Object.assign({ activo: true }, usuarioDe(yo()) || S.sesion.usuario);
    var ctx = { delegaciones: S.datos.delegaciones, hoy: hoy(), usuarios: S.datos.usuarios };
    var principal = accionPrincipal(v);
    var botones = R.accionesPosibles(v).filter(function (a) { return !R.motivoNoPuede(me, v, a, ctx); }).sort(function (a, b) { return (a === principal ? 1 : 0) - (b === principal ? 1 : 0); }).map(function (a) {
      var cls = a === principal ? 'primario' : a === 'ANULAR' ? 'peligro' : '';
      return '<button class="btn ' + cls + '" data-a="' + a + '">' + (a === principal ? ico(a === 'PRESENTAR' ? 'check' : 'flecha', 16) : '') + R.NOMBRE_ACCION[a] + '</button>';
    }).join('');
    var u = urgencia(v), d = R.diasRestantes(v, hoy());
    var cab = '<div class="cabecera-det ' + u + '"><div class="grande">' + (R.estaCerrado(v) ? ico('check', 30) : Math.abs(d)) + '</div><div class="txt"><b>' + (R.estaCerrado(v) ? R.ESTADOS[v.estado] + (v.presentadoEn ? ' el ' + h(R.formatoCorto(v.presentadoEn)) + (R.aTiempo(v) ? ', a tiempo' : ', tarde') : '') : (d < 0 ? 'días de atraso' : d === 0 ? 'Vence hoy' : d === 1 ? 'día para el vencimiento' : 'días para el vencimiento')) + '</b><div class="peq">' + h(R.formatoLargo(v.fechaVence)) + '</div></div>' + chip(v) + '</div>';
    var comp = v.tieneComprobante || v.comprobanteUrl
      ? (v.comprobanteUrl || puede('DESCARGAR_COMPROBANTES') ? '<button class="btn chico" id="bajar">' + ico('descargar', 14) + 'Descargar comprobante</button>' + (v.comprobanteUrl && v.comprobanteUrl.indexOf('http') === 0 ? ' <a class="peq" href="' + h(v.comprobanteUrl) + '" target="_blank" rel="noopener">Abrir en Drive</a>' : '') : '<span class="cuenta verde">' + ico('check', 13) + 'Adjunto</span>')
      : (v.requiereComprobante ? '<span class="cuenta ambar">' + ico('alerta', 13) + 'Obligatorio, aún no se adjunta</span>' : '<span class="muted">Sin comprobante (opcional)</span>');
    var hist = [];
    if (v.creadoEn) hist.push(['Creado', String(v.creadoEn).slice(0, 10), v.creadoPor === 'sistema' ? '' : v.creadoPor]);
    if (v.preparadoPor) hist.push(['Preparada', String(v.preparadoEn || '').slice(0, 10), v.preparadoPor]);
    if (v.revisadoPor) hist.push(['Revisión aprobada', String(v.revisadoEn || '').slice(0, 10), v.revisadoPor]);
    if (v.presentadoEn) hist.push(['Presentada', v.presentadoEn, v.presentadoPor]);
    if (v.pagadoEn) hist.push(['Pagada', v.pagadoEn, '']);
    var cuerpo = cab + (v.estado === 'ANULADA' ? '' : '<div class="pasos" aria-label="Avance">' + pasos.map(function (p, k) { return '<div class="paso ' + (k < idx || (k === idx && R.estaCerrado(v)) ? 'hecho' : k === idx ? 'actual' : '') + '">' + R.ESTADOS[p] + '</div>'; }).join('') + '</div>') +
      '<div id="sub"></div>' +
      '<dl class="dl"><dt>Periodo</dt><dd>' + h(v.etiqueta) + (R.esVerdadero(v.manual) ? ' <span class="etiqueta">Manual</span>' : '') + '</dd>' +
      '<dt>Institución</dt><dd>' + h(i.nombre || '—') + (i.portal ? '<br><a href="' + h(i.portal) + '" target="_blank" rel="noopener">Abrir portal ' + ico('flecha', 13) + '</a>' : '') + '</dd>' +
      '<dt>Cómo vence</dt><dd>' + h(R.explicarObligacion(o)) + '<br>' + (rev ? '<span class="etiqueta rev">Requiere revisión</span> ' : '') + (pago ? '<span class="etiqueta pago">Implica pago</span>' : '') + '</dd>' +
      '<dt>Responsable</dt><dd><div class="persona">' + avatar(v.responsable, true) + h(nombre(v.responsable)) + '</div></dd>' +
      '<dt>Suplente</dt><dd>' + (v.suplente ? '<div class="persona">' + avatar(v.suplente, true) + h(nombre(v.suplente)) + '</div>' : '<span class="muted">Sin suplente</span>') + '</dd>' +
      '<dt>Comprobante</dt><dd>' + comp + '</dd></dl>' +
      (hist.length ? '<div class="campo mb"><label>Historial</label><ul class="linea-tiempo">' + hist.map(function (x) { return '<li><i></i><div>' + x[0] + (x[2] ? ' por <b>' + h(nombre(x[2])) + '</b>' : '') + '<small>' + h(x[1] ? R.formatoCorto(x[1]) : '') + '</small></div></li>'; }).join('') + '</ul></div>' : '') +
      (v.notas ? '<div class="campo"><label>Notas</label><div class="notas">' + h(v.notas) + '</div></div>' : '');
    var reasignar = puede('ASIGNAR') && !R.estaCerrado(v) ? '<button class="btn" id="reas">' + ico('equipo', 16) + 'Reasignar</button>' : '';
    var m = modal(h(tituloV(v)), cuerpo, reasignar + '<span style="flex:1"></span>' + (botones || '<span class="muted peq">' + (R.estaCerrado(v) ? 'Tarea cerrada.' : 'No tienes acciones disponibles en esta tarea.') + '</span>'), { lado: true, sub: h(i.sigla || i.nombre || '') + ' · ' + h(v.etiqueta) });
    $$('[data-a]', m).forEach(function (b) { b.onclick = function () { formAccion(v, b.dataset.a, m); }; });
    if ($('#reas', m)) $('#reas', m).onclick = function () {
      $('#sub', m).innerHTML = '<div class="tarjeta mb"><div class="cuerpo form"><b>Reasignar</b><div class="fila"><div class="campo"><label>Responsable</label><select id="rr">' + opcionesUsuarios(v.responsable) + '</select></div>' +
        '<div class="campo"><label>Suplente</label><select id="rs">' + opcionesUsuarios(v.suplente, 'Sin suplente') + '</select></div></div><div><button class="btn primario" id="rok">Guardar y notificar</button></div></div></div>';
      $('#rok', m).onclick = function () {
        accion('reasignar', { id: v.id, responsable: $('#rr', m).value, suplente: $('#rs', m).value }, 'Asignación guardada y notificada').then(function () { detalle(v.id); }).catch(function () {});
      };
    };
    if ($('#bajar', m)) $('#bajar', m).onclick = function () { bajarComprobante(v.id); };
    if (accionDirecta && $('[data-a="' + accionDirecta + '"]', m)) formAccion(v, accionDirecta, m);
  }

  function formAccion(v, a, m) {
    var sub = $('#sub', m), t = hoy();
    var necesitaNota = a === 'RECHAZAR' || a === 'ANULAR';
    var comprobanteObl = !!v.requiereComprobante && !v.tieneComprobante;
    var ayudas = { PREPARAR: R.esVerdadero(v.requiereRevision) ? 'Se avisará a quien debe revisarla.' : 'Indica que ya está lista para presentarse.', REVISAR: 'Confirmas que está correcta y puede presentarse.', RECHAZAR: 'Vuelve a Pendiente y se avisa a quien la preparó.', PRESENTAR: 'Registra la presentación y deja de enviar avisos.', PAGAR: 'Registra el pago.', REABRIR: 'Vuelve a Pendiente.', ANULAR: 'No se presentará; deja de contar en indicadores.' };
    var html = '<div class="tarjeta mb" style="border-color:#bfe5d8;box-shadow:0 0 0 4px var(--marca-suave)"><div class="cuerpo form"><div><b style="font-size:15px">' + R.NOMBRE_ACCION[a] + '</b><div class="muted peq">' + (ayudas[a] || '') + '</div></div>';
    if (a === 'PRESENTAR' || a === 'PAGAR') html += '<div class="campo"><label for="af">Fecha de ' + (a === 'PAGAR' ? 'pago' : 'presentación') + '</label><input type="date" id="af" value="' + t + '" max="' + t + '"></div>';
    if (a === 'PRESENTAR') html += '<div class="campo"><label for="aa">Comprobante o constancia ' + (comprobanteObl ? '(obligatorio)' : '(opcional)') + '</label><label class="zona-archivo" style="padding:16px"><input type="file" id="aa" accept=".pdf,image/*" hidden><span id="aan">' + ico('subir', 18) + ' Elegir PDF o imagen (máx. 10 MB)</span></label></div>';
    html += '<div class="campo"><label for="an">Nota' + (necesitaNota ? ' (motivo, obligatorio)' : ' (opcional)') + '</label><textarea id="an" rows="2"></textarea></div><div style="display:flex;gap:8px"><button class="btn primario" id="aok">' + ico('check', 16) + 'Confirmar</button><button class="btn" id="acx">Cancelar</button></div></div></div>';
    sub.innerHTML = html;
    if ($('#aa', m)) $('#aa', m).onchange = function () { $('#aan', m).textContent = this.files[0] ? '📎 ' + this.files[0].name : 'Elegir PDF o imagen (máx. 10 MB)'; };
    $('#acx', m).onclick = function () { sub.innerHTML = ''; };
    var f = $('#af', m) || $('#an', m); if (f) f.focus();
    sub.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    $('#aok', m).onclick = function () {
      var nota = $('#an', m).value.trim();
      if (necesitaNota && !nota) { $('#an', m).focus(); return toast('Escribe el motivo.', true); }
      var datos = { id: v.id, accion: a, nota: nota, fecha: $('#af', m) ? $('#af', m).value : '' };
      var archivo = $('#aa', m) && $('#aa', m).files[0];
      if (a === 'PRESENTAR' && comprobanteObl && !archivo) return toast('Esta obligación exige comprobante. Adjunta la constancia antes de confirmar.', true);
      this.disabled = true;
      var boton = this;
      function enviar() {
        accion('cambiarEstado', datos, R.NOMBRE_ACCION[a] + ': listo').then(function () { detalle(v.id); }).catch(function () { boton.disabled = false; });
      }
      if (archivo) {
        if (archivo.size > 10 * 1024 * 1024) { boton.disabled = false; return toast('El archivo supera 10 MB.', true); }
        var rd = new FileReader();
        rd.onload = function () { datos.comprobante = { nombre: archivo.name, mime: archivo.type, base64: String(rd.result).split(',')[1] }; enviar(); };
        rd.readAsDataURL(archivo);
      } else enviar();
    };
  }

  // ---------------------------------------------------------------------------
  // buscador (Ctrl+K)
  // ---------------------------------------------------------------------------
  function abrirBuscador() {
    if (!S.sesion) return;
    var v = modal('', '<div class="buscar">' + ico('buscar', 20) + '<input id="bq" placeholder="Buscar obligación, formulario, persona o sección…" aria-label="Buscar" autocomplete="off"><kbd class="etiqueta">Esc</kbd></div><div class="res" id="br" role="listbox"></div>', '', { sinCabecera: true, clase: 'paleta' });
    v.style.placeItems = 'start center';
    $('.cuerpo', v).style.padding = '0';
    var sel = 0, items = [];
    function pintarRes() {
      var q = R.normalizar($('#bq', v).value);
      var secciones = Object.keys(VISTAS).filter(function (k) { return VISTAS[k].visible() && (!q || R.normalizar(VISTAS[k].t).indexOf(q) >= 0); }).map(function (k) { return { tipo: 'Secciones', t: VISTAS[k].t, s: 'Ir a la sección', ico: VISTAS[k].ico, fn: function () { ir(k); } }; });
      var vs = q ? ordenar(S.datos.vencimientos.filter(function (x) {
        var o = ob(x.obligacionId);
        return R.normalizar(o.nombre + ' ' + o.formulario + ' ' + x.etiqueta + ' ' + nombre(x.responsable) + ' ' + (inst(o.institucionId).sigla || '')).indexOf(q) >= 0;
      })) : ordenar(misAbiertas());
      var abiertos = vs.filter(function (x) { return !R.estaCerrado(x); }).concat(vs.filter(R.estaCerrado).reverse()).slice(0, 8).map(function (x) {
        return { tipo: q ? 'Vencimientos' : 'Tus próximas tareas', t: tituloV(x), s: x.etiqueta + ' · ' + R.formatoCorto(x.fechaVence) + ' · ' + nombre(x.responsable), ico: R.estaCerrado(x) ? 'check' : 'reloj', fn: function () { detalle(x.id); } };
      });
      items = abiertos.concat(secciones.slice(0, q ? 5 : 4));
      sel = Math.min(sel, Math.max(0, items.length - 1));
      var g = '';
      $('#br', v).innerHTML = items.length ? items.map(function (it, k) {
        var cab = it.tipo !== g ? '<div class="grupo">' + it.tipo + '</div>' : ''; g = it.tipo;
        return cab + '<button class="item' + (k === sel ? ' sel' : '') + '" data-k="' + k + '" role="option">' + ico(it.ico) + '<span class="t">' + h(it.t) + '<small>' + h(it.s) + '</small></span></button>';
      }).join('') : vacio('Sin resultados', 'Prueba con el formulario (F-07) o el nombre de la persona.', 'buscar');
      $$('.item', v).forEach(function (b) { b.onclick = function () { var it = items[+b.dataset.k]; cerrarModal(); it.fn(); }; });
    }
    $('#bq', v).oninput = function () { sel = 0; pintarRes(); };
    $('#bq', v).onkeydown = function (e) {
      if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); pintarRes(); e.preventDefault(); }
      if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); pintarRes(); e.preventDefault(); }
      if (e.key === 'Enter' && items[sel]) { var it = items[sel]; cerrarModal(); it.fn(); }
    };
    pintarRes();
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirBuscador(); }
  });
  // ---------------------------------------------------------------------------
  // formularios
  // ---------------------------------------------------------------------------
  function modalGenerar() {
    var a = +hoy().slice(0, 4);
    var v = modal('Generar vencimientos', '<p>La app ya crea sola las fechas de los próximos 12 meses de cada obligación activa, todos los días. Usa esto solo para crear un año completo por adelantado. Los que ya existen no se duplican y las fechas pasadas se omiten.</p>' +
      '<div class="campo"><label>Año</label><select id="ga"><option>' + a + '</option><option>' + (a + 1) + '</option><option>' + (a - 1) + '</option></select></div>' +
      '<label class="check mt"><input type="checkbox" id="gp"> Incluir fechas que ya pasaron (solo para registrar historial)</label>' +
      '<p class="muted peq">Antes de generar un año nuevo revisa que los feriados de ese año estén cargados en Configuración.</p>', '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Generar</button>');
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () { accion('generarVencimientos', { anio: $('#ga', v).value, incluirPasados: $('#gp', v).checked }, function (r) { cerrarModal(); return r.creados + ' vencimientos creados.'; }).catch(function () {}); };
  }

  function modalNuevoVencimiento() {
    var obs = S.datos.obligaciones.filter(function (o) { return R.esVerdadero(o.activa); });
    var v = modal('Nuevo vencimiento puntual', '<form class="form"><p class="muted peq">Para una fecha suelta de una obligación existente (por ejemplo, un requerimiento especial). Para algo recurrente crea una obligación.</p>' +
      '<div class="campo"><label>Obligación</label><select name="obligacionId" required>' + obs.map(function (o) { return '<option value="' + h(o.id) + '">' + h((o.formulario ? o.formulario + ' · ' : '') + o.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="fila"><div class="campo"><label>Fecha límite</label><input type="date" name="fechaVence" required min="' + hoy() + '"></div><div class="campo"><label>Periodo o descripción</label><input name="etiqueta" placeholder="Ej. Requerimiento DGII 123"></div></div>' +
      '<div class="fila"><div class="campo"><label>Responsable</label><select name="responsable">' + opcionesUsuarios('', 'El de la obligación') + '</select></div><div class="campo"><label>Suplente</label><select name="suplente">' + opcionesUsuarios('', 'Sin suplente') + '</select></div></div>' +
      '<div class="campo"><label>Nota</label><textarea name="notas" rows="2"></textarea></div></form>', '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Crear</button>');
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () {
      var d = valores(v);
      if (!d.responsable) delete d.responsable;
      if (!d.responsable && !d.suplente) delete d.suplente;
      accion('crearVencimiento', d, function () { cerrarModal(); return 'Vencimiento creado y notificado'; }).catch(function () {});
    };
  }

  function modalObligacion(id) {
    var o = id ? ob(id) : { periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '10', activa: true, comprobante: '' };
    var reg = o.regla || 'HABILES';
    var paramDe = function (r) { return r === reg ? o.parametro : ''; };
    var instSel = inst(o.institucionId);
    var ayudaComp = function (iid) { var i = inst(iid); return R.esVerdadero(i.comprobanteObligatorio) ? 'sí lo exige' : 'no lo exige'; };
    var v = modal(id ? 'Editar obligación' : 'Nueva obligación', '<form class="form" id="fo">' +
      '<div class="pasos-carga"><span class="num-p">1</span><b>¿Qué se presenta y ante quién?</b></div>' +
      '<div class="fila"><div class="campo"><label for="o-n">Nombre</label><input id="o-n" name="nombre" required value="' + h(o.nombre) + '" placeholder="Ej.: Declaración y pago de IVA"><span class="ayuda">Cómo la conoce el equipo. Aparece en correos y en el calendario.</span></div>' +
      '<div class="campo"><label for="o-f">Formulario o código <span class="muted">(opcional)</span></label><input id="o-f" name="formulario" value="' + h(o.formulario) + '" placeholder="Ej.: F-07"><span class="ayuda">El número del formulario oficial, si tiene.</span></div></div>' +
      '<div class="campo"><label for="o-i">Institución</label><select id="o-i" name="institucionId">' + S.datos.instituciones.map(function (i) { return '<option value="' + h(i.id) + '"' + (i.id === o.institucionId ? ' selected' : '') + '>' + h(i.nombre) + '</option>'; }).join('') + '</select></div>' +

      '<div class="pasos-carga mt"><span class="num-p">2</span><b>¿Cuándo vence?</b></div>' +
      '<div class="opciones" role="radiogroup" aria-label="Forma de vencimiento">' + Object.keys(R.REGLAS_VENCIMIENTO).map(function (k) {
        var x = R.REGLAS_VENCIMIENTO[k];
        return '<label class="opcion"><input type="radio" name="regla" value="' + k + '"' + (k === reg ? ' checked' : '') + '><span><b>' + x.nombre + '</b><small>' + x.explicacion + '</small></span></label>';
      }).join('') + '</div>' +
      '<div class="fila">' +
      '<div class="campo" id="c-per"><label for="o-p">¿Cada cuánto se presenta?</label><select id="o-p" name="periodicidad">' + Object.keys(R.PERIODICIDADES).filter(function (k) { return k !== 'UNICA'; }).map(function (k) { return '<option value="' + k + '"' + (k === o.periodicidad ? ' selected' : '') + '>' + R.PERIODICIDADES[k].nombre + '</option>'; }).join('') + '</select><span class="ayuda" id="ay-per"></span></div>' +
      '<div class="campo" data-p="HABILES"><label for="p-h">' + R.REGLAS_VENCIMIENTO.HABILES.parametro + '</label><input id="p-h" type="number" min="1" max="23" value="' + h(paramDe('HABILES') || '10') + '"><span class="ayuda">' + R.REGLAS_VENCIMIENTO.HABILES.ayudaParametro + '</span></div>' +
      '<div class="campo" data-p="DIA_FIJO"><label for="p-d">' + R.REGLAS_VENCIMIENTO.DIA_FIJO.parametro + '</label><input id="p-d" type="number" min="1" max="31" value="' + h(paramDe('DIA_FIJO') || '15') + '"><span class="ayuda">' + R.REGLAS_VENCIMIENTO.DIA_FIJO.ayudaParametro + '</span></div>' +
      '<div class="campo" data-p="FECHAS"><label for="p-f">' + R.REGLAS_VENCIMIENTO.FECHAS.parametro + '</label><input id="p-f" value="' + h(reg === 'FECHAS' ? R.fechasFijasTexto(o.parametro) : '') + '" placeholder="30/04"><span class="ayuda">' + R.REGLAS_VENCIMIENTO.FECHAS.ayudaParametro + '</span></div>' +
      '<div class="campo" data-p="UNICA"><label for="p-u">' + R.REGLAS_VENCIMIENTO.UNICA.parametro + '</label><input id="p-u" type="date" value="' + h(reg === 'UNICA' ? String(o.parametro).slice(0, 10) : '') + '"><span class="ayuda">' + R.REGLAS_VENCIMIENTO.UNICA.ayudaParametro + '</span></div>' +
      '</div>' +
      '<div class="explica"><div id="ex-frase"></div><div id="ex-ej" class="peq"></div><details class="mt"><summary class="peq">Ver las próximas 6 fechas</summary><div class="notas mt" id="prevf"></div></details></div>' +

      '<div class="pasos-carga mt"><span class="num-p">3</span><b>¿Quién la atiende y qué se exige?</b></div>' +
      '<div class="fila"><div class="campo"><label for="o-r">Responsable</label><select id="o-r" name="responsable">' + opcionesUsuarios(o.responsable) + '</select><span class="ayuda">Recibe los avisos y la invitación de calendario.</span></div>' +
      '<div class="campo"><label for="o-s">Suplente</label><select id="o-s" name="suplente">' + opcionesUsuarios(o.suplente, 'Sin suplente') + '</select><span class="ayuda">También recibe los avisos y puede hacer la tarea si el responsable no está.</span></div></div>' +
      '<div class="campo"><label for="o-c">Comprobante al marcar presentada</label><select id="o-c" name="comprobante"><option value=""' + (!o.comprobante ? ' selected' : '') + '>Según la institución</option><option value="SI"' + (o.comprobante === 'SI' ? ' selected' : '') + '>Exigir siempre</option><option value="NO"' + (o.comprobante === 'NO' ? ' selected' : '') + '>No exigir</option></select><span class="ayuda" id="ay-comp"></span></div>' +
      '<label class="check"><input type="checkbox" name="requiereRevision"' + (R.esVerdadero(o.requiereRevision) ? ' checked' : '') + '> Requiere revisión antes de presentar <span class="muted peq">— otra persona con permiso de aprobar debe darle el visto bueno</span></label>' +
      '<label class="check"><input type="checkbox" name="implicaPago"' + (R.esVerdadero(o.implicaPago) ? ' checked' : '') + '> Implica pago <span class="muted peq">— agrega el paso “Pagada” después de presentarla</span></label>' +
      '<label class="check"><input type="checkbox" name="activa"' + (R.esVerdadero(o.activa) ? ' checked' : '') + '> Activa <span class="muted peq">— si la desactivas deja de generar fechas nuevas</span></label>' +
      '<div class="campo"><label for="o-no">Notas <span class="muted">(opcional)</span></label><textarea id="o-no" name="notas" rows="2" placeholder="Instrucciones, enlaces o documentos que se necesitan">' + h(o.notas) + '</textarea></div>' +
      (id ? '<label class="check"><input type="checkbox" name="aplicarPendientes" checked> Aplicar estos cambios a los vencimientos pendientes ya creados</label>'
        : '<label class="check"><input type="checkbox" name="generar" checked> Crear ya sus fechas de los próximos 12 meses</label>') +
      '</form>',
      (id ? '<button class="btn peligro" id="del">Eliminar obligación</button><span style="flex:1"></span>' : '') + '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">' + ico('check', 16) + 'Guardar</button>', { ancho: true });
    var f = $('#fo', v);
    if ($('#del', v)) $('#del', v).onclick = function () { eliminarObligacion(id); };
    function leer() {
      var d = valores(f);
      d.regla = ($('input[name=regla]:checked', f) || {}).value || 'HABILES';
      d.parametro = d.regla === 'HABILES' ? $('#p-h', v).value : d.regla === 'DIA_FIJO' ? $('#p-d', v).value : d.regla === 'FECHAS' ? R.fechasFijas($('#p-f', v).value).join(';') : d.regla === 'UNICA' ? $('#p-u', v).value : '';
      if (d.regla === 'UNICA') d.periodicidad = 'UNICA';
      if (d.regla === 'FECHAS') d.periodicidad = R.fechasFijas(d.parametro).length > 1 ? 'SEMESTRAL' : 'ANUAL';
      return d;
    }
    function actualizar() {
      var d = leer();
      $$('[data-p]', v).forEach(function (el) { el.style.display = el.dataset.p === d.regla ? '' : 'none'; });
      $('#c-per', v).style.display = (d.regla === 'FECHAS' || d.regla === 'UNICA') ? 'none' : '';
      $('#ay-per', v).textContent = (R.PERIODICIDADES[d.periodicidad] || {}).explicacion || '';
      $$('.opcion', v).forEach(function (l) { l.classList.toggle('sel', $('input', l).checked); });
      $('#ay-comp', v).textContent = 'La institución elegida ' + ayudaComp(d.institucionId) + ' comprobante. Puedes hacer una excepción para esta obligación.';
      var fer = R.conjuntoFeriados(S.datos.feriados), a = +hoy().slice(0, 4);
      var valido = d.regla === 'ULTIMO_HABIL' || (d.parametro && (d.regla !== 'UNICA' || R.esFechaValida(d.parametro)));
      $('#ex-frase', v).innerHTML = valido ? ico('reloj', 16) + ' <b>' + h(R.explicarObligacion(d)) + '</b>' : '<span style="color:var(--ambar)">Completa el dato de la fecha para ver cómo queda.</span>';
      $('#ex-ej', v).textContent = valido ? R.ejemploRegla(d, fer, hoy()) : '';
      var l = valido ? R.calcularVencimientos(d, a, fer).concat(R.calcularVencimientos(d, a + 1, fer)).filter(function (x) { return x.fecha >= hoy(); }).slice(0, 6) : [];
      $('#prevf', v).textContent = l.length ? l.map(function (x) { return R.formatoLargo(x.fecha) + '  ·  ' + x.etiqueta; }).join('\n') : 'Sin fechas próximas.';
    }
    f.addEventListener('input', actualizar); f.addEventListener('change', actualizar); actualizar();
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () {
      var d = leer();
      if (d.regla === 'FECHAS') d.parametro = d.parametro.split(';').map(function (md) { var p = md.split('-'); return p[1] + '/' + p[0]; }).join(';');
      if (id) d.id = id;
      accion('guardarObligacion', d, function (r) { cerrarModal(); return 'Obligación guardada' + (r.recalculadas ? ' · fechas futuras recalculadas' : r.creados ? ' · ' + r.creados + ' fechas creadas' : '') + (r.pendientesActualizados ? ' · ' + r.pendientesActualizados + ' pendientes actualizados' : ''); }).catch(function () {});
    };
  }

  function modalInstitucion(idInst) {
    var i = idInst ? inst(idInst) : { activa: true };
    var v = modal(idInst ? 'Editar institución' : 'Nueva institución', '<form class="form"><div class="fila"><div class="campo"><label for="i-n">Nombre</label><input id="i-n" name="nombre" required value="' + h(i.nombre) + '" placeholder="Ej.: Ministerio de Hacienda (DGII)"></div>' +
      '<div class="campo"><label for="i-s">Sigla o nombre corto</label><input id="i-s" name="sigla" value="' + h(i.sigla) + '" placeholder="Ej.: DGII"><span class="ayuda">Se usa en listas, carpetas de Drive y en la plantilla.</span></div></div>' +
      '<div class="campo"><label for="i-p">Portal <span class="muted">(opcional)</span></label><input id="i-p" name="portal" value="' + h(i.portal) + '" placeholder="https://"><span class="ayuda">Aparece como botón “Abrir portal” en cada tarea.</span></div>' +
      '<label class="check"><input type="checkbox" name="comprobanteObligatorio"' + (R.esVerdadero(i.comprobanteObligatorio) ? ' checked' : '') + '> Exigir comprobante al marcar presentada</label><span class="ayuda" style="margin-top:-8px">Aplica a todas sus obligaciones, salvo las que tengan una excepción propia.</span>' +
      '<label class="check"><input type="checkbox" name="activa"' + (i.activa === undefined || R.esVerdadero(i.activa) ? ' checked' : '') + '> Activa</label></form>',
      '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Guardar</button>');
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () { var d = valores(v); if (idInst) d.id = idInst; accion('guardarInstitucion', d, function () { cerrarModal(); return 'Institución guardada'; }).catch(function () {}); };
  }

  function modalUsuario(email) {
    var u = email ? usuarioDe(email) : { rol: 'DELEGADO', activo: true };
    var v = modal(email ? 'Editar usuario' : 'Nuevo usuario', '<form class="form"><div class="fila"><div class="campo"><label>Nombre</label><input name="nombre" required value="' + h(u.nombre) + '"></div>' +
      '<div class="campo"><label>Correo</label><input name="email" type="email" required value="' + h(u.email) + '"' + (email ? ' readonly' : '') + '></div></div>' +
      '<div class="campo"><label>Rol</label><select name="rol">' + Object.keys(R.ROLES).map(function (k) { return '<option value="' + k + '"' + (k === u.rol ? ' selected' : '') + '>' + R.ROLES[k].nombre + '</option>'; }).join('') + '</select></div>' +
      '<label class="check"><input type="checkbox" name="adminSistema"' + (u.adminSistema ? ' checked' : '') + '> Administrador del sistema (usuarios, feriados y configuración)</label>' +
      '<label class="check"><input type="checkbox" name="activo"' + (u.activo !== false ? ' checked' : '') + '> Activo (puede entrar)</label>' +
      (email ? '' : '<p class="muted peq">Recibirá un correo avisándole que ya tiene acceso.</p>') + '</form>', '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Guardar</button>');
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () { accion('guardarUsuario', valores(v), function () { cerrarModal(); return 'Usuario guardado'; }).catch(function () {}); };
  }

  function modalDelegacion() {
    var t = hoy();
    var deSel = puede('ASIGNAR') ? '<div class="campo"><label>Quién se ausenta</label><select name="de">' + opcionesUsuarios(yo()) + '</select></div>' : '<input type="hidden" name="de" value="' + h(yo()) + '">';
    var v = modal('Nueva delegación temporal', '<form class="form">' + deSel + '<div class="campo"><label>Quién lo cubre</label><select name="a">' + opcionesUsuarios('', 'Elige…') + '</select></div>' +
      '<div class="fila"><div class="campo"><label>Desde</label><input type="date" name="desde" value="' + t + '" required></div><div class="campo"><label>Hasta</label><input type="date" name="hasta" required></div></div>' +
      '<div class="campo"><label>Motivo</label><input name="motivo" placeholder="Vacaciones, incapacidad…"></div></form>', '<button class="btn" id="cx">Cancelar</button><button class="btn primario" id="ok">Guardar</button>');
    $('#cx', v).onclick = cerrarModal;
    $('#ok', v).onclick = function () { accion('crearDelegacion', valores(v), function () { cerrarModal(); return 'Delegación registrada y notificada'; }).catch(function () {}); };
  }

  iniciar();
})();
