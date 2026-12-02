/**
 * Reglas de negocio compartidas: fechas, días hábiles, vencimientos, roles,
 * validación de la plantilla e indicadores.
 *
 * Este archivo se usa SIN CAMBIOS en tres lugares:
 *   - el navegador  (web/js/reglas.js)
 *   - Apps Script   (apps-script/Reglas.gs)
 *   - Node          (tests/)
 * Si lo modificas, ejecuta `npm run sync` (o copia el contenido a apps-script/Reglas.gs).
 * La prueba "archivos sincronizados" falla si quedan distintos.
 */
var Reglas = (function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Catálogos
  // ---------------------------------------------------------------------------
  var ROLES = {
    GERENTE_GENERAL: { nombre: 'Gerente General', nivel: 4, descripcion: 'Ve todo el tablero ejecutivo, recibe el último nivel de escalamiento y puede ejecutar o aprobar tareas.' },
    GERENTE_FINANZAS: { nombre: 'Gerente de Finanzas', nivel: 3, descripcion: 'Supervisa el área. Normalmente consulta el tablero y aprueba; puede hacer todo lo demás si lo necesita.' },
    GERENTE_ADMINISTRATIVO: { nombre: 'Gerente Administrativo', nivel: 3, descripcion: 'Consulta el avance y los indicadores y descarga comprobantes. No ejecuta tareas.' },
    COORDINADOR: { nombre: 'Coordinador(a)', nivel: 2, descripcion: 'Administra el día a día: configura obligaciones y parámetros, gestiona usuarios, asigna, ejecuta y aprueba.' },
    DELEGADO: { nombre: 'Delegado / Sustituto', nivel: 1, descripcion: 'Ejecuta las tareas que se le asignan o que cubre como suplente.' },
    CONSULTA: { nombre: 'Auditor / Consulta', nivel: 0, descripcion: 'Solo lectura: ve vencimientos, indicadores y bitácora, y descarga comprobantes.' }
  };

  // Permisos por omisión: permiso → roles. ADMIN = marca "Administrador del sistema".
  // Se pueden cambiar desde la app (Equipo y roles → Permisos); se guardan en la hoja Config.
  var PERMISOS_BASE = {
    EJECUTAR: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'COORDINADOR', 'DELEGADO'],
    VER_TODO: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'GERENTE_ADMINISTRATIVO', 'COORDINADOR', 'CONSULTA'],
    EDITAR_OBLIGACIONES: ['GERENTE_FINANZAS', 'COORDINADOR', 'ADMIN'],
    CARGA_MASIVA: ['GERENTE_FINANZAS', 'COORDINADOR', 'ADMIN'],
    ASIGNAR: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'COORDINADOR'],
    APROBAR: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'COORDINADOR'],
    DESCARGAR_COMPROBANTES: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'GERENTE_ADMINISTRATIVO', 'COORDINADOR', 'CONSULTA'],
    GESTIONAR_USUARIOS: ['GERENTE_FINANZAS', 'COORDINADOR', 'ADMIN'],
    CONFIGURAR: ['GERENTE_FINANZAS', 'COORDINADOR', 'ADMIN'],
    VER_INDICADORES_AREA: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'GERENTE_ADMINISTRATIVO', 'COORDINADOR', 'CONSULTA'],
    VER_BITACORA: ['GERENTE_GENERAL', 'GERENTE_FINANZAS', 'GERENTE_ADMINISTRATIVO', 'COORDINADOR', 'CONSULTA', 'ADMIN']
  };
  var PERMISOS_DESC = {
    EJECUTAR: 'Recibir tareas, marcarlas preparadas o presentadas y subir comprobantes',
    VER_TODO: 'Ver todas las obligaciones y vencimientos (no solo los propios)',
    EDITAR_OBLIGACIONES: 'Crear y editar obligaciones e instituciones; generar el año',
    CARGA_MASIVA: 'Cargar obligaciones desde la plantilla',
    ASIGNAR: 'Asignar y reasignar responsables; anular o reabrir tareas',
    APROBAR: 'Revisar y aprobar el trabajo de otros',
    DESCARGAR_COMPROBANTES: 'Descargar los comprobantes de presentación',
    GESTIONAR_USUARIOS: 'Dar de alta usuarios, cambiar roles y permisos',
    CONFIGURAR: 'Parámetros generales, avisos y feriados',
    VER_INDICADORES_AREA: 'Ver los indicadores de toda el área',
    VER_BITACORA: 'Ver la bitácora de cambios'
  };
  // copia de trabajo; establecerPermisos la reemplaza con lo guardado en Config
  var PERMISOS = {};
  function establecerPermisos(mapa) {
    var m = mapa;
    if (typeof m === 'string') { try { m = JSON.parse(m); } catch (e) { m = null; } }
    Object.keys(PERMISOS_BASE).forEach(function (p) {
      var lista = (m && Array.isArray(m[p])) ? m[p] : PERMISOS_BASE[p];
      lista = lista.filter(function (r) { return ROLES[r] || r === 'ADMIN'; });
      // el Administrador del sistema nunca pierde estos permisos (evita quedar sin acceso)
      if ((p === 'GESTIONAR_USUARIOS' || p === 'CONFIGURAR') && lista.indexOf('ADMIN') < 0) lista = lista.concat(['ADMIN']);
      PERMISOS[p] = lista.slice();
    });
    Object.keys(PERMISOS).forEach(function (p) { if (!PERMISOS_BASE[p]) delete PERMISOS[p]; });
    return PERMISOS;
  }
  establecerPermisos(null);

  var PERIODICIDADES = {
    MENSUAL: { nombre: 'Mensual', meses: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], explicacion: 'Se presenta una vez por cada mes calendario (enero, febrero…).' },
    BIMESTRAL: { nombre: 'Bimestral', meses: [2, 4, 6, 8, 10, 12], explicacion: 'Una vez cada dos meses (ene–feb, mar–abr…).' },
    TRIMESTRAL: { nombre: 'Trimestral', meses: [3, 6, 9, 12], explicacion: 'Una vez por trimestre (ene–mar, abr–jun, jul–sep, oct–dic).' },
    SEMESTRAL: { nombre: 'Semestral', meses: [6, 12], explicacion: 'Una vez por semestre (ene–jun y jul–dic).' },
    ANUAL: { nombre: 'Anual', meses: [12], explicacion: 'Una vez por año (el ejercicio de enero a diciembre).' },
    UNICA: { nombre: 'Una sola vez', meses: [], explicacion: 'No se repite.' }
  };

  var REGLAS_VENCIMIENTO = {
    HABILES: {
      nombre: 'El día hábil número N del mes siguiente',
      corto: 'Días hábiles del mes siguiente',
      parametro: 'Día hábil número',
      ayudaParametro: 'Cuántos días hábiles se cuentan desde el 1 del mes siguiente. Ej.: 10 para el IVA (F-07).',
      explicacion: 'Se cuentan los días hábiles (lunes a viernes, sin asuetos) del mes que sigue al periodo. Es la regla de la mayoría de declaraciones mensuales de Hacienda.'
    },
    DIA_FIJO: {
      nombre: 'Un día fijo del mes siguiente',
      corto: 'Día fijo del mes siguiente',
      parametro: 'Día del mes',
      ayudaParametro: 'Número del 1 al 31. Si ese día es sábado, domingo o asueto, se corre al siguiente día hábil.',
      explicacion: 'Vence siempre el mismo día del mes que sigue al periodo, por ejemplo el día 15.'
    },
    ULTIMO_HABIL: {
      nombre: 'El último día hábil del mes siguiente',
      corto: 'Último día hábil del mes siguiente',
      parametro: '',
      ayudaParametro: 'No necesita dato adicional.',
      explicacion: 'Vence el último día laborable del mes que sigue al periodo.'
    },
    FECHAS: {
      nombre: 'En fechas fijas del año',
      corto: 'Fechas fijas del año',
      parametro: 'Fechas (día/mes)',
      ayudaParametro: 'Una o varias fechas en formato día/mes separadas por punto y coma. Ej.: 30/04 para la renta, o 31/01; 31/07 para un informe semestral.',
      explicacion: 'Vence cada año en las mismas fechas del calendario. Si caen en día inhábil, se corren al siguiente día hábil.'
    },
    UNICA: {
      nombre: 'Una sola vez, en una fecha',
      corto: 'Fecha única',
      parametro: 'Fecha',
      ayudaParametro: 'La fecha límite. No se repite.',
      explicacion: 'Para algo puntual, como un requerimiento o un trámite que ocurre una sola vez.'
    }
  };

  var ESTADOS = {
    PENDIENTE: 'Pendiente',
    PREPARADA: 'Preparada',
    REVISADA: 'Revisada',
    PRESENTADA: 'Presentada',
    PAGADA: 'Pagada',
    ANULADA: 'Anulada',
    VENCIDA: 'Vencida' // solo calculado, nunca se guarda
  };
  var CERRADOS = { PRESENTADA: 1, PAGADA: 1, ANULADA: 1 };

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  // ---------------------------------------------------------------------------
  // Fechas (siempre texto AAAA-MM-DD, aritmética en UTC para evitar husos)
  // ---------------------------------------------------------------------------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(a, m, d) { return a + '-' + pad(m) + '-' + pad(d); }
  function aUTC(f) { var p = f.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function deUTC(ms) { var d = new Date(ms); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function esFechaValida(f) {
    if (typeof f !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    return deUTC(aUTC(f)) === f;
  }
  function sumarDias(f, n) { return deUTC(aUTC(f) + n * 864e5); }
  function diasEntre(a, b) { return Math.round((aUTC(b) - aUTC(a)) / 864e5); }
  function diaSemana(f) { return new Date(aUTC(f)).getUTCDay(); }
  function diasDelMes(a, m) { return new Date(Date.UTC(a, m, 0)).getUTCDate(); }
  function mesSiguiente(a, m) { return m === 12 ? { a: a + 1, m: 1 } : { a: a, m: m + 1 }; }

  /** Convierte una lista de feriados ([{fecha}] o ['AAAA-MM-DD']) en un conjunto. */
  function conjuntoFeriados(lista) {
    var s = {};
    (lista || []).forEach(function (x) {
      var f = typeof x === 'string' ? x : (x && x.fecha);
      if (f) s[String(f).slice(0, 10)] = true;
    });
    return s;
  }
  function esHabil(f, fer) { var d = diaSemana(f); return d !== 0 && d !== 6 && !(fer && fer[f]); }
  function siguienteHabil(f, fer) { var x = f, g = 0; while (!esHabil(x, fer) && g++ < 60) x = sumarDias(x, 1); return x; }
  function nEsimoHabil(a, m, n, fer) {
    var x = iso(a, m, 1), c = 0, g = 0;
    while (g++ < 400) {
      if (esHabil(x, fer)) { c++; if (c === n) return x; }
      x = sumarDias(x, 1);
    }
    return null;
  }
  function ultimoHabil(a, m, fer) {
    var x = iso(a, m, diasDelMes(a, m)), g = 0;
    while (!esHabil(x, fer) && g++ < 31) x = sumarDias(x, -1);
    return x;
  }
  function formatoLargo(f) {
    if (!esFechaValida(f)) return f || '';
    var p = f.split('-');
    return DIAS[diaSemana(f)] + ' ' + (+p[2]) + ' de ' + MESES[+p[1] - 1] + ' de ' + p[0];
  }
  function formatoCorto(f) {
    if (!esFechaValida(f)) return f || '';
    var p = f.split('-');
    return (+p[2]) + ' ' + MESES[+p[1] - 1].slice(0, 3) + ' ' + p[0];
  }

  // ---------------------------------------------------------------------------
  // Vencimientos
  // ---------------------------------------------------------------------------
  function etiquetaPeriodo(periodicidad, a, m) {
    var mes = MESES[m - 1];
    switch (periodicidad) {
      case 'MENSUAL': return mes.charAt(0).toUpperCase() + mes.slice(1) + ' ' + a;
      case 'BIMESTRAL': return 'Bimestre ' + (m / 2) + ' ' + a;
      case 'TRIMESTRAL': return 'Trimestre ' + (m / 3) + ' ' + a;
      case 'SEMESTRAL': return 'Semestre ' + (m / 6) + ' ' + a;
      case 'ANUAL': return 'Ejercicio ' + a;
      default: return a + '-' + pad(m);
    }
  }

  /**
   * Fecha de vencimiento de un periodo que termina en (a, m) según la regla.
   * Para HABILES / DIA_FIJO / ULTIMO_HABIL el vencimiento cae en el mes siguiente.
   */
  function fechaParaPeriodo(regla, parametro, a, m, fer) {
    var s = mesSiguiente(a, m);
    if (regla === 'HABILES') return nEsimoHabil(s.a, s.m, Math.max(1, parseInt(parametro, 10) || 10), fer);
    if (regla === 'DIA_FIJO') {
      var d = Math.min(Math.max(1, parseInt(parametro, 10) || 1), diasDelMes(s.a, s.m));
      return siguienteHabil(iso(s.a, s.m, d), fer);
    }
    if (regla === 'ULTIMO_HABIL') return ultimoHabil(s.a, s.m, fer);
    return null;
  }

  /** Lista de fechas "MM-DD" de una regla FECHAS. */
  function fechasFijas(parametro) {
    return String(parametro || '').split(/[;,\s]+/).filter(Boolean).map(function (x) {
      if (x.indexOf('/') >= 0) { var q = x.split('/'); return q.length === 2 ? pad(+q[1]) + '-' + pad(+q[0]) : null; } // día/mes
      var p = x.split('-');
      return p.length === 2 ? pad(+p[0]) + '-' + pad(+p[1]) : null; // mes-día (formato interno)
    }).filter(Boolean);
  }
  /** "01-31;07-31" → "31/01; 31/07" (para mostrar y editar) */
  function fechasFijasTexto(parametro) {
    return fechasFijas(parametro).map(function (md) { var p = md.split('-'); return p[1] + '/' + p[0]; }).join('; ');
  }

  /**
   * Calcula los vencimientos de una obligación cuya FECHA DE VENCIMIENTO cae en `anio`.
   * Devuelve [{periodo, etiqueta, fecha}] ordenado por fecha. `periodo` es la llave única.
   */
  function calcularVencimientos(ob, anio, fer) {
    var res = [];
    var regla = ob.regla, per = ob.periodicidad;
    if (regla === 'UNICA') {
      var f = String(ob.parametro || '').slice(0, 10);
      if (esFechaValida(f) && +f.slice(0, 4) === anio) {
        res.push({ periodo: f, etiqueta: 'Única', fecha: siguienteHabil(f, fer) });
      }
      return res;
    }
    if (regla === 'FECHAS') {
      fechasFijas(ob.parametro).forEach(function (md) {
        var base = anio + '-' + md;
        if (!esFechaValida(base)) return;
        res.push({ periodo: base, etiqueta: formatoCorto(base), fecha: siguienteHabil(base, fer) });
      });
    } else if (REGLAS_VENCIMIENTO[regla] && PERIODICIDADES[per]) {
      // periodos desde diciembre del año anterior hasta diciembre del año
      [[anio - 1, 12]].concat(PERIODICIDADES[per].meses.map(function (m) { return [anio, m]; }))
        .forEach(function (pm) {
          if (PERIODICIDADES[per].meses.indexOf(pm[1]) < 0) return;
          var fecha = fechaParaPeriodo(regla, ob.parametro, pm[0], pm[1], fer);
          if (fecha && +fecha.slice(0, 4) === anio) {
            res.push({ periodo: pm[0] + '-' + pad(pm[1]), etiqueta: etiquetaPeriodo(per, pm[0], pm[1]), fecha: fecha });
          }
        });
    }
    res.sort(function (x, y) { return x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0; });
    return res;
  }

  function ordinal(n) { return n + '.º'; }
  function describirRegla(ob) {
    switch (ob.regla) {
      case 'HABILES': return ordinal(parseInt(ob.parametro, 10) || 10) + ' día hábil del mes siguiente';
      case 'DIA_FIJO': return 'Día ' + (parseInt(ob.parametro, 10) || 1) + ' del mes siguiente';
      case 'ULTIMO_HABIL': return 'Último día hábil del mes siguiente';
      case 'FECHAS': return 'Cada año el ' + fechasFijas(ob.parametro).map(function (md) {
        var p = md.split('-'); return (+p[1]) + ' de ' + MESES[+p[0] - 1];
      }).join(' y el ');
      case 'UNICA': return 'Una sola vez: ' + formatoCorto(String(ob.parametro || '').slice(0, 10));
      default: return '';
    }
  }

  /** Frase completa en lenguaje sencillo: qué se presenta, cada cuánto y cuándo vence. */
  function explicarObligacion(ob) {
    var per = PERIODICIDADES[ob.periodicidad] || {};
    if (ob.regla === 'UNICA') return 'Se presenta una sola vez y vence el ' + formatoLargo(String(ob.parametro || '').slice(0, 10)) + '.';
    if (ob.regla === 'FECHAS') return 'Se presenta ' + describirRegla(ob).charAt(0).toLowerCase() + describirRegla(ob).slice(1) + '. Si la fecha cae en día inhábil, vence el siguiente día hábil.';
    var cada = { MENSUAL: 'Cada mes', BIMESTRAL: 'Cada dos meses', TRIMESTRAL: 'Cada trimestre', SEMESTRAL: 'Cada semestre', ANUAL: 'Cada año' }[ob.periodicidad] || (per.nombre || '');
    var cuando = ob.regla === 'HABILES' ? 'vence el ' + ordinal(parseInt(ob.parametro, 10) || 10) + ' día hábil del mes siguiente (se cuentan lunes a viernes sin asuetos)'
      : ob.regla === 'DIA_FIJO' ? 'vence el día ' + (parseInt(ob.parametro, 10) || 1) + ' del mes siguiente; si es inhábil, el siguiente día hábil'
      : 'vence el último día hábil del mes siguiente';
    return cada + ' se declara el periodo que terminó y ' + cuando + '.';
  }

  /** Ejemplo concreto con la próxima fecha: "El periodo Enero 2027 vence el viernes 12 de febrero de 2027." */
  function ejemploRegla(ob, fer, hoy) {
    var a = +String(hoy).slice(0, 4);
    var l = calcularVencimientos(ob, a, fer).concat(calcularVencimientos(ob, a + 1, fer)).filter(function (x) { return x.fecha >= hoy; });
    if (!l.length) return '';
    var x = l[0];
    return (ob.regla === 'UNICA' ? 'Vence el ' : ob.regla === 'FECHAS' ? 'La próxima vence el ' : 'Ejemplo: el periodo ' + x.etiqueta + ' vence el ') + formatoLargo(x.fecha) + '.';
  }

  function estaCerrado(v) { return !!CERRADOS[v.estado]; }

  /** Estado que se muestra: VENCIDA si pasó la fecha sin presentarse. */
  function estadoEfectivo(v, hoy) {
    if (!estaCerrado(v) && v.fechaVence && hoy && v.fechaVence < hoy) return 'VENCIDA';
    return v.estado || 'PENDIENTE';
  }

  /** Días calendario que faltan (negativo = atrasado). */
  function diasRestantes(v, hoy) { return diasEntre(hoy, v.fechaVence); }

  /** ¿Se presentó a tiempo? null si aún no se presenta. */
  function aTiempo(v) {
    if (v.estado !== 'PRESENTADA' && v.estado !== 'PAGADA') return null;
    var p = String(v.presentadoEn || '').slice(0, 10);
    if (!p) return null;
    return p <= v.fechaVence;
  }

  /**
   * Siguiente acción válida según el estado y si requiere revisión.
   * Devuelve la lista de acciones posibles (sin considerar permisos).
   */
  function accionesPosibles(v) {
    var r = String(v.requiereRevision) === 'true' || v.requiereRevision === true;
    switch (v.estado) {
      case 'PENDIENTE': return r ? ['PREPARAR', 'ANULAR'] : ['PREPARAR', 'PRESENTAR', 'ANULAR'];
      case 'PREPARADA': return r ? ['REVISAR', 'RECHAZAR', 'ANULAR'] : ['PRESENTAR', 'REABRIR', 'ANULAR'];
      case 'REVISADA': return ['PRESENTAR', 'RECHAZAR'];
      case 'PRESENTADA': return String(v.implicaPago) === 'true' || v.implicaPago === true ? ['PAGAR', 'REABRIR'] : ['REABRIR'];
      case 'PAGADA': return ['REABRIR'];
      case 'ANULADA': return ['REABRIR'];
      default: return [];
    }
  }
  var NUEVO_ESTADO = {
    PREPARAR: 'PREPARADA', REVISAR: 'REVISADA', RECHAZAR: 'PENDIENTE', PRESENTAR: 'PRESENTADA',
    PAGAR: 'PAGADA', REABRIR: 'PENDIENTE', ANULAR: 'ANULADA'
  };
  var NOMBRE_ACCION = {
    PREPARAR: 'Marcar preparada', REVISAR: 'Aprobar revisión', RECHAZAR: 'Devolver',
    PRESENTAR: 'Marcar presentada', PAGAR: 'Marcar pagada', REABRIR: 'Reabrir', ANULAR: 'Anular'
  };

  // ---------------------------------------------------------------------------
  // Roles y permisos
  // ---------------------------------------------------------------------------
  function esVerdadero(x) { return x === true || String(x).toLowerCase() === 'true' || String(x).toUpperCase() === 'SI' || String(x).toUpperCase() === 'SÍ'; }
  function nivel(u) { return (u && ROLES[u.rol]) ? ROLES[u.rol].nivel : -1; }
  function puede(u, permiso) {
    if (!u || !esVerdadero(u.activo === undefined ? true : u.activo)) return false;
    var lista = PERMISOS[permiso] || [];
    if (lista.indexOf(u.rol) >= 0) return true;
    return esVerdadero(u.adminSistema) && lista.indexOf('ADMIN') >= 0;
  }
  function permisosDe(u) {
    var r = {};
    Object.keys(PERMISOS).forEach(function (p) { r[p] = puede(u, p); });
    return r;
  }

  /**
   * Segregación de funciones: nadie aprueba su propio trabajo; el coordinador aprueba
   * trabajo de delegados; lo que prepara un gerente lo aprueba otro de igual o mayor nivel.
   */
  function puedeAprobar(aprobador, preparador) {
    if (!puede(aprobador, 'APROBAR')) return false;
    if (!preparador) return true;
    if (String(aprobador.email).toLowerCase() === String(preparador.email).toLowerCase()) return false;
    var na = nivel(aprobador), np = nivel(preparador);
    return na > np || (na === np && na >= 3);
  }

  function mismo(a, b) { return !!a && !!b && String(a).toLowerCase().trim() === String(b).toLowerCase().trim(); }

  /** Delegaciones activas hoy de una persona: [{a, desde, hasta}] */
  function delegacionesActivas(delegaciones, email, hoy) {
    return (delegaciones || []).filter(function (d) {
      return mismo(d.de, email) && String(d.desde) <= hoy && hoy <= String(d.hasta);
    });
  }

  /** Personas que hoy deben atender un vencimiento (responsable, suplente y quien los cubra). */
  function atiendenHoy(v, delegaciones, hoy) {
    var lista = [];
    function add(e) { if (e && lista.every(function (x) { return !mismo(x, e); })) lista.push(String(e).toLowerCase().trim()); }
    [v.responsable, v.suplente].forEach(function (e) {
      add(e);
      delegacionesActivas(delegaciones, e, hoy).forEach(function (d) { add(d.a); });
    });
    return lista;
  }

  function puedeVer(u, v, delegaciones, hoy) {
    if (puede(u, 'VER_TODO')) return true;
    return atiendenHoy(v, delegaciones, hoy).some(function (e) { return mismo(e, u.email); });
  }

  /** ¿Puede el usuario ejecutar `accion` sobre el vencimiento? Devuelve '' o el motivo. */
  function motivoNoPuede(u, v, accion, ctx) {
    ctx = ctx || {};
    if (accionesPosibles(v).indexOf(accion) < 0) return 'La acción no es válida en el estado actual.';
    var atiende = atiendenHoy(v, ctx.delegaciones, ctx.hoy).some(function (e) { return mismo(e, u.email); });
    var supervisa = puede(u, 'ASIGNAR');
    if (accion === 'REVISAR' || accion === 'RECHAZAR') {
      var prep = ctx.usuarios ? (ctx.usuarios.filter(function (x) { return mismo(x.email, v.preparadoPor); })[0] || { email: v.preparadoPor, rol: 'DELEGADO' }) : null;
      if (!puedeAprobar(u, prep)) return 'No puedes aprobar ni devolver este trabajo (segregación de funciones).';
      return '';
    }
    if (accion === 'ANULAR' || accion === 'REABRIR') return supervisa ? '' : 'Solo gerentes y coordinador pueden anular o reabrir.';
    if (!puede(u, 'EJECUTAR')) return 'Tu rol es de consulta.';
    if (!atiende && !supervisa) return 'Esta tarea no está asignada a ti.';
    return '';
  }

  // ---------------------------------------------------------------------------
  // Plantilla de carga masiva
  // ---------------------------------------------------------------------------
  var COLUMNAS_PLANTILLA = ['nombre', 'formulario', 'institucion', 'periodicidad', 'regla', 'parametro',
    'responsable_email', 'suplente_email', 'requiere_revision', 'implica_pago', 'exigir_comprobante', 'notas'];

  function normalizar(s) {
    return String(s == null ? '' : s).trim().toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_');
  }

  /**
   * Valida una fila de la plantilla.
   * ctx: {usuarios:[{email,activo}], instituciones:[{id,nombre,sigla}]}
   * Devuelve {errores:[...], obligacion:{...}} (institucionNueva si hay que crearla).
   */
  function validarFila(fila, ctx) {
    var f = {};
    Object.keys(fila || {}).forEach(function (k) { f[normalizar(k)] = fila[k] == null ? '' : String(fila[k]).trim(); });
    var e = [];
    var ob = {
      nombre: f.nombre || '',
      formulario: f.formulario || '',
      periodicidad: String(f.periodicidad || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
      regla: String(f.regla || '').toUpperCase().replace(/\s+/g, '_'),
      parametro: f.parametro || '',
      responsable: String(f.responsable_email || '').toLowerCase(),
      suplente: String(f.suplente_email || '').toLowerCase(),
      requiereRevision: esVerdadero(f.requiere_revision),
      implicaPago: esVerdadero(f.implica_pago),
      comprobante: /^(si|sí|s)$/i.test(f.exigir_comprobante || '') ? 'SI' : /^(no|n)$/i.test(f.exigir_comprobante || '') ? 'NO' : '',
      notas: f.notas || '',
      activa: true
    };
    if (!ob.nombre) e.push('Falta el nombre.');
    var alias = { 'UNA SOLA VEZ': 'UNICA', 'UNA_SOLA_VEZ': 'UNICA', 'UNICA_VEZ': 'UNICA', 'ANUALES': 'ANUAL', 'MENSUALES': 'MENSUAL' };
    if (alias[ob.periodicidad]) ob.periodicidad = alias[ob.periodicidad];
    var dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(ob.parametro);
    if (ob.regla === 'UNICA' && dmy) ob.parametro = dmy[3] + '-' + pad(+dmy[2]) + '-' + pad(+dmy[1]);
    if (ob.regla === 'UNICA' || ob.regla === 'FECHAS') ob.periodicidad = ob.regla === 'UNICA' ? 'UNICA' : (ob.periodicidad || 'ANUAL');
    if (!PERIODICIDADES[ob.periodicidad]) e.push('Periodicidad no válida (' + (f.periodicidad || 'vacía') + '). Use: ' + Object.keys(PERIODICIDADES).join(', ') + '.');
    if (!REGLAS_VENCIMIENTO[ob.regla]) e.push('Regla no válida (' + (f.regla || 'vacía') + '). Use: ' + Object.keys(REGLAS_VENCIMIENTO).join(', ') + '.');
    if (ob.regla === 'HABILES' && !(+ob.parametro >= 1 && +ob.parametro <= 23)) e.push('Para HABILES el parámetro debe ser un número de 1 a 23.');
    if (ob.regla === 'DIA_FIJO' && !(+ob.parametro >= 1 && +ob.parametro <= 31)) e.push('Para DIA_FIJO el parámetro debe ser un día de 1 a 31.');
    if (ob.regla === 'FECHAS') {
      var ff = fechasFijas(ob.parametro);
      if (!ff.length || ff.some(function (md) { return !esFechaValida('2024-' + md); })) e.push('Para FECHAS escribe día/mes, por ejemplo 31/01; 31/07.');
      else ob.parametro = ff.join(';');
    }
    if (ob.regla === 'UNICA' && !esFechaValida(ob.parametro)) e.push('Para UNICA el parámetro debe ser una fecha, por ejemplo 30/06/2027.');
    if (ob.regla === 'HABILES' || ob.regla === 'DIA_FIJO' || ob.regla === 'ULTIMO_HABIL') {
      if (ob.periodicidad === 'UNICA') e.push('Esa regla necesita una periodicidad (MENSUAL, TRIMESTRAL...).');
    }
    var usuarios = (ctx && ctx.usuarios) || [];
    function existe(em) { return usuarios.some(function (u) { return mismo(u.email, em) && esVerdadero(u.activo === undefined ? true : u.activo); }); }
    if (!ob.responsable) e.push('Falta el correo del responsable.');
    else if (!existe(ob.responsable)) e.push('El responsable ' + ob.responsable + ' no es un usuario activo.');
    if (ob.suplente && !existe(ob.suplente)) e.push('El suplente ' + ob.suplente + ' no es un usuario activo.');
    if (ob.suplente && mismo(ob.suplente, ob.responsable)) e.push('El suplente debe ser otra persona.');
    var inst = String(f.institucion || '').trim();
    if (!inst) e.push('Falta la institución.');
    else {
      var hit = ((ctx && ctx.instituciones) || []).filter(function (i) {
        return normalizar(i.nombre) === normalizar(inst) || (i.sigla && normalizar(i.sigla) === normalizar(inst));
      })[0];
      if (hit) ob.institucionId = hit.id; else ob.institucionNueva = inst;
    }
    return { errores: e, obligacion: ob };
  }

  /** Lee CSV (coma o punto y coma, comillas). Devuelve arreglo de objetos por encabezado. */
  function leerCSV(texto) {
    texto = String(texto || '').replace(/^﻿/, '');
    var primera = texto.split(/\r?\n/)[0] || '';
    var sep = (primera.split(';').length > primera.split(',').length) ? ';' : ',';
    var filas = [], fila = [], campo = '', comillas = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (comillas) {
        if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === sep) { fila.push(campo); campo = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        fila.push(campo); campo = '';
        if (fila.some(function (x) { return x.trim() !== ''; })) filas.push(fila);
        fila = [];
      } else campo += c;
    }
    fila.push(campo);
    if (fila.some(function (x) { return x.trim() !== ''; })) filas.push(fila);
    if (!filas.length) return [];
    var enc = filas[0].map(normalizar);
    return filas.slice(1).map(function (r) {
      var o = {};
      enc.forEach(function (h, j) { o[h] = (r[j] || '').trim(); });
      return o;
    });
  }

  // ---------------------------------------------------------------------------
  // Indicadores de cumplimiento
  // ---------------------------------------------------------------------------
  /**
   * vencs: vencimientos (con fechaVence, estado, presentadoEn, responsable, institucion)
   * Cuenta solo los que ya vencieron (fecha < hoy) o ya se presentaron.
   */
  function indicadores(vencs, hoy) {
    var base = (vencs || []).filter(function (v) {
      return v.estado !== 'ANULADA' && (v.fechaVence < hoy || aTiempo(v) !== null);
    });
    var t = { total: base.length, aTiempo: 0, tarde: 0, vencidas: 0, anticipacion: 0, nAnt: 0 };
    base.forEach(function (v) {
      var at = aTiempo(v);
      if (at === true) {
        t.aTiempo++;
        t.anticipacion += diasEntre(String(v.presentadoEn).slice(0, 10), v.fechaVence); t.nAnt++;
      } else if (at === false) t.tarde++;
      else t.vencidas++;
    });
    t.pctATiempo = t.total ? Math.round(1000 * t.aTiempo / t.total) / 10 : null;
    t.anticipacionPromedio = t.nAnt ? Math.round(10 * t.anticipacion / t.nAnt) / 10 : null;
    delete t.anticipacion; delete t.nAnt;
    return t;
  }

  /** Agrupa indicadores por una clave (función v → texto). */
  function indicadoresPor(vencs, hoy, clave) {
    var g = {};
    (vencs || []).forEach(function (v) { var k = clave(v) || '—'; (g[k] = g[k] || []).push(v); });
    return Object.keys(g).map(function (k) { var r = indicadores(g[k], hoy); r.clave = k; return r; })
      .filter(function (r) { return r.total > 0; });
  }

  return {
    ROLES: ROLES, PERMISOS: PERMISOS, PERMISOS_BASE: PERMISOS_BASE, PERMISOS_DESC: PERMISOS_DESC, establecerPermisos: establecerPermisos,
    explicarObligacion: explicarObligacion, ejemploRegla: ejemploRegla, fechasFijasTexto: fechasFijasTexto, PERIODICIDADES: PERIODICIDADES, REGLAS_VENCIMIENTO: REGLAS_VENCIMIENTO,
    ESTADOS: ESTADOS, MESES: MESES, COLUMNAS_PLANTILLA: COLUMNAS_PLANTILLA, NUEVO_ESTADO: NUEVO_ESTADO, NOMBRE_ACCION: NOMBRE_ACCION,
    iso: iso, pad: pad, esFechaValida: esFechaValida, sumarDias: sumarDias, diasEntre: diasEntre, diaSemana: diaSemana,
    conjuntoFeriados: conjuntoFeriados, esHabil: esHabil, siguienteHabil: siguienteHabil, nEsimoHabil: nEsimoHabil,
    ultimoHabil: ultimoHabil, formatoLargo: formatoLargo, formatoCorto: formatoCorto,
    calcularVencimientos: calcularVencimientos, describirRegla: describirRegla, fechasFijas: fechasFijas,
    estaCerrado: estaCerrado, estadoEfectivo: estadoEfectivo, diasRestantes: diasRestantes, aTiempo: aTiempo,
    accionesPosibles: accionesPosibles, motivoNoPuede: motivoNoPuede,
    esVerdadero: esVerdadero, nivel: nivel, puede: puede, permisosDe: permisosDe, puedeAprobar: puedeAprobar, mismo: mismo,
    delegacionesActivas: delegacionesActivas, atiendenHoy: atiendenHoy, puedeVer: puedeVer,
    normalizar: normalizar, validarFila: validarFila, leerCSV: leerCSV,
    indicadores: indicadores, indicadoresPor: indicadoresPor
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Reglas;
