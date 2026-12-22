/**
 * API de la app de vencimientos (Aplicación web de Apps Script).
 *
 * El sitio (GitHub Pages) envía POST con cuerpo JSON en texto plano:
 *   { accion: 'datos', token: '...', datos: {...} }
 * y recibe { ok: true, resultado } o { ok: false, error }.
 *
 * Implementar como: Ejecutar como "Yo" · Quién tiene acceso: "Cualquier usuario".
 * El acceso real lo controla la app: lista blanca de usuarios + código por correo
 * o cuenta de Google, con token firmado.
 */
var ZONA = 'America/El_Salvador';
var HORAS_SESION = 12;

function doGet() {
  return json_({ ok: true, app: 'Vencimientos', version: VERSION_APP, mensaje: 'API activa. Usa la página web de la app.' });
}

function doPost(e) {
  var req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'Solicitud no válida.' });
  }
  try {
    return json_({ ok: true, resultado: atender_(req) });
  } catch (err) {
    if (err && err.name === 'ErrorApp') return json_({ ok: false, error: err.message });
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'Error interno. Intenta de nuevo; si persiste avisa al administrador.' });
  }
}

var PUBLICAS_ = {
  configPublica: function () {
    var c = nucleo_().config();
    return { empresa: c.NOMBRE_EMPRESA, googleClientId: prop_('GOOGLE_CLIENT_ID') || '', version: VERSION_APP };
  },
  solicitarCodigo: function (d) { return solicitarCodigo_(d.email); },
  verificarCodigo: function (d) { return verificarCodigo_(d.email, d.codigo); },
  loginGoogle: function (d) { return loginGoogle_(d.credential); }
};

var SOLO_LECTURA_ = { sesion: 1, datos: 1, bitacora: 1 };

function atender_(req) {
  var accion = String(req.accion || '');
  if (PUBLICAS_[accion]) return PUBLICAS_[accion](req.datos || {});
  var email = validarToken_(req.token);
  if (SOLO_LECTURA_[accion]) return nucleo_().ejecutar(accion, email, req.datos || {});
  var datos = req.datos || {};
  // cada acción llega con un identificador único: si la misma solicitud llega dos veces
  // (doble clic, red lenta), se devuelve el resultado anterior y no se repiten correos ni registros
  var sol = String(datos._sol || '');
  delete datos._sol;
  var cache = CacheService.getScriptCache(), claveSol = sol ? 'sol:' + email + ':' + sol : '';
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new ErrorApp('La app está ocupada, intenta en unos segundos.');
  try {
    if (claveSol) {
      var previo = cache.get(claveSol);
      if (previo) return JSON.parse(previo).r;
    }
    var r = nucleo_().ejecutar(accion, email, datos);
    SpreadsheetApp.flush();
    if (claveSol) { try { var txt = JSON.stringify({ r: r === undefined ? null : r }); if (txt.length < 90000) cache.put(claveSol, txt, 900); } catch (e) { /* resultado grande: no se guarda */ } }
    return r;
  } finally {
    lock.releaseLock();
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }

// ---------------------------------------------------------------------------
// Autenticación
// ---------------------------------------------------------------------------
function secreto_() {
  var s = prop_('SECRETO');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('SECRETO', s);
  }
  return s;
}

function b64url_(bytesOrString) {
  return Utilities.base64EncodeWebSafe(bytesOrString).replace(/=+$/, '');
}

function emitirToken_(email) {
  var u = nucleo_().usuario(email);
  if (!u || !Reglas.esVerdadero(u.activo)) throw new ErrorApp('Tu correo no está registrado o está inactivo. Pide acceso al administrador.');
  var payload = b64url_(JSON.stringify({ e: String(u.email).toLowerCase(), x: Date.now() + HORAS_SESION * 3600e3 }));
  var firma = b64url_(Utilities.computeHmacSha256Signature(payload, secreto_()));
  return { token: payload + '.' + firma, email: u.email, expira: HORAS_SESION };
}

function validarToken_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 2) throw new ErrorApp('SESION: Inicia sesión.');
  var firma = b64url_(Utilities.computeHmacSha256Signature(p[0], secreto_()));
  if (firma !== p[1]) throw new ErrorApp('SESION: Sesión no válida, vuelve a entrar.');
  var datos = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0] + '==='.slice((p[0].length + 3) % 4))).getDataAsString());
  if (!datos.x || datos.x < Date.now()) throw new ErrorApp('SESION: Tu sesión expiró, vuelve a entrar.');
  return datos.e;
}

function hash_(texto) {
  return b64url_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto + secreto_()));
}

function solicitarCodigo_(email) {
  email = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorApp('Escribe un correo válido.');
  var cache = CacheService.getScriptCache();
  var intentos = +(cache.get('rl:' + email) || 0);
  if (intentos >= 5) throw new ErrorApp('Demasiadas solicitudes. Espera 15 minutos.');
  cache.put('rl:' + email, String(intentos + 1), 900);
  var u = nucleo_().usuario(email);
  if (u && Reglas.esVerdadero(u.activo)) {
    var codigo = String(Math.floor(100000 + Math.random() * 900000));
    cache.put('cod:' + email, hash_(codigo), 600);
    cache.remove('fail:' + email);
    var empresa = nucleo_().config().NOMBRE_EMPRESA;
    MailApp.sendEmail({
      to: email,
      subject: 'Tu código de acceso: ' + codigo,
      name: 'Vencimientos · ' + empresa,
      htmlBody: '<div style="font-family:Segoe UI,Arial,sans-serif"><p>Tu código para entrar a la app de vencimientos es:</p>' +
        '<p style="font-size:28px;font-weight:700;letter-spacing:6px">' + codigo + '</p><p style="color:#666">Vence en 10 minutos. Si no lo pediste, ignora este correo.</p></div>'
    });
  }
  // misma respuesta exista o no el usuario
  return { ok: true, mensaje: 'Si tu correo está registrado, recibirás un código en un minuto.' };
}

function verificarCodigo_(email, codigo) {
  email = String(email || '').trim().toLowerCase();
  var cache = CacheService.getScriptCache();
  var fallos = +(cache.get('fail:' + email) || 0);
  if (fallos >= 5) throw new ErrorApp('Demasiados intentos. Pide un código nuevo.');
  var guardado = cache.get('cod:' + email);
  if (!guardado || guardado !== hash_(String(codigo || '').trim())) {
    cache.put('fail:' + email, String(fallos + 1), 600);
    if (fallos + 1 >= 5) cache.remove('cod:' + email);
    throw new ErrorApp('Código incorrecto o vencido.');
  }
  cache.remove('cod:' + email);
  return emitirToken_(email);
}

function loginGoogle_(credential) {
  var clientId = prop_('GOOGLE_CLIENT_ID');
  if (!clientId) throw new ErrorApp('El inicio con Google no está configurado.');
  var r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new ErrorApp('No se pudo verificar tu cuenta de Google.');
  var info = JSON.parse(r.getContentText());
  if (info.aud !== clientId || String(info.email_verified) !== 'true') throw new ErrorApp('Cuenta de Google no válida para esta app.');
  return emitirToken_(info.email);
}

// ---------------------------------------------------------------------------
// Núcleo con Sheets + servicios de Google
// ---------------------------------------------------------------------------
var NUCLEO_ = null;
function nucleo_() {
  if (!NUCLEO_) NUCLEO_ = crearNucleo(crearStoreSheets_(), crearEfectosGoogle_());
  return NUCLEO_;
}
