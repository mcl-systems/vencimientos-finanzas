/**
 * Almacenamiento en Google Sheets: una hoja por tabla, encabezados en la fila 1.
 * Las celdas usan formato de texto para que las fechas no se conviertan.
 */
function libro_() {
  var id = prop_('LIBRO_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function hoja_(tabla) {
  var lib = libro_(), h = lib.getSheetByName(tabla);
  if (!h) {
    h = lib.insertSheet(tabla);
    var cols = TABLAS[tabla].columnas;
    h.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#0f5c4d').setFontColor('#ffffff');
    h.setFrozenRows(1);
    h.getRange(1, 1, h.getMaxRows(), cols.length).setNumberFormat('@');
  }
  return h;
}

function valorCelda_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, ZONA, 'yyyy-MM-dd');
  if (typeof v === 'string' && v.charAt(0) === "'") return v.slice(1);
  return v;
}

function aCelda_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'object') return JSON.stringify(v);
  var s = String(v);
  // evita que un texto se interprete como fórmula
  if (/^[=+\-@]/.test(s) && !/^-?\d/.test(s)) return "'" + s;
  return s;
}

function crearStoreSheets_() {
  var cache = {};

  function cargar(tabla) {
    if (cache[tabla]) return cache[tabla];
    var h = hoja_(tabla);
    var valores = h.getDataRange().getValues();
    var enc = valores.shift() || [];
    // agrega columnas nuevas si la tabla creció en una versión posterior
    var cols = TABLAS[tabla].columnas;
    var faltan = cols.filter(function (c) { return enc.indexOf(c) < 0; });
    if (faltan.length) {
      h.getRange(1, enc.length + 1, 1, faltan.length).setValues([faltan]).setFontWeight('bold').setBackground('#0f5c4d').setFontColor('#ffffff');
      h.getRange(1, enc.length + 1, h.getMaxRows(), faltan.length).setNumberFormat('@');
      enc = enc.concat(faltan);
    }
    // se conservan todas las filas (aunque estén vacías) para que el índice coincida con la hoja
    var filas = valores.map(function (r) {
      var o = {};
      enc.forEach(function (c, i) { if (c) o[c] = valorCelda_(r[i] === undefined ? '' : r[i]); });
      return o;
    });
    cache[tabla] = { hoja: h, enc: enc, filas: filas };
    return cache[tabla];
  }
  function clave(tabla) { return TABLAS[tabla].clave; }
  function indice(t, tabla, id) {
    var k = clave(tabla);
    for (var i = 0; i < t.filas.length; i++) if (String(t.filas[i][k]) !== '' && String(t.filas[i][k]).toLowerCase() === String(id).toLowerCase()) return i;
    return -1;
  }
  function fila(t, o) { return t.enc.map(function (c) { return aCelda_(o[c]); }); }

  return {
    todos: function (tabla) {
      var k0 = clave(tabla);
      return cargar(tabla).filas.filter(function (x) { return String(x[k0] || '') !== ''; })
        .map(function (x) { var c = {}; for (var k in x) c[k] = x[k]; return c; });
    },
    insertar: function (tabla, obj) {
      var t = cargar(tabla), o = {};
      t.enc.forEach(function (c) { o[c] = obj[c] === undefined ? '' : obj[c]; });
      // se escribe como texto para que Sheets no convierta periodos como 2026-11 en fechas
      var n = t.filas.length + 2;
      if (n > t.hoja.getMaxRows()) t.hoja.insertRowsAfter(t.hoja.getMaxRows(), 200);
      t.hoja.getRange(n, 1, 1, t.enc.length).setNumberFormat('@').setValues([fila(t, o)]);
      var r = {}; t.enc.forEach(function (c) { r[c] = aCelda_(o[c]).replace(/^'/, ''); });
      t.filas.push(r);
    },
    actualizar: function (tabla, id, cambios) {
      var t = cargar(tabla), i = indice(t, tabla, id);
      if (i < 0) throw new ErrorApp('No se encontró el registro ' + id + ' en ' + tabla + '.');
      for (var k in cambios) if (t.enc.indexOf(k) >= 0) t.filas[i][k] = aCelda_(cambios[k]).replace(/^'/, '');
      t.hoja.getRange(i + 2, 1, 1, t.enc.length).setValues([fila(t, t.filas[i])]);
    },
    eliminar: function (tabla, id) {
      var t = cargar(tabla), i = indice(t, tabla, id);
      if (i < 0) return;
      t.hoja.deleteRow(i + 2);
      t.filas.splice(i, 1);
    }
  };
}
