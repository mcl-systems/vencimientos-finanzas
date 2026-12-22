/**
 * Efectos con servicios de Google: correo, calendario y Drive.
 */
function crearEfectosGoogle_() {
  function cfg(k) { return nucleo_().config()[k]; }
  function fechaLocal(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function calendario() {
    var id = cfg('CALENDARIO_ID');
    var cal = id ? CalendarApp.getCalendarById(id) : null;
    if (!cal) throw new ErrorApp('No se encontró el calendario de vencimientos. Ejecuta "Instalar / reparar" en la hoja.');
    return cal;
  }

  return {
    hoy: function () { return Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd'); },
    ahora: function () { return Utilities.formatDate(new Date(), ZONA, "yyyy-MM-dd'T'HH:mm:ss"); },
    nuevoId: function (p) { return (p ? p + '-' : '') + Utilities.getUuid().replace(/-/g, '').slice(0, 10); },

    correo: function (m) {
      var opciones = {
        to: m.para.join(','),
        subject: m.asunto,
        htmlBody: m.html,
        name: 'Vencimientos · ' + cfg('NOMBRE_EMPRESA')
      };
      var responder = String(cfg('CORREO_RESPUESTA') || '').trim();
      if (responder) opciones.replyTo = responder; // las respuestas llegan a la coordinación, no a la cuenta dueña
      var alias = String(cfg('CORREO_REMITENTE') || '').trim().toLowerCase();
      if (alias) {
        // GmailApp permite enviar desde un alias configurado en "Enviar como" de la cuenta dueña
        var disponibles = GmailApp.getAliases().map(function (a) { return String(a).toLowerCase(); });
        if (disponibles.indexOf(alias) < 0) throw new ErrorApp('El alias ' + alias + ' no está agregado en Gmail de la cuenta dueña (Configuración → Cuentas → Enviar como).');
        GmailApp.sendEmail(opciones.to, opciones.subject, 'Abre este correo en un cliente que muestre HTML.', { htmlBody: opciones.htmlBody, name: opciones.name, from: alias, replyTo: opciones.replyTo });
        return;
      }
      MailApp.sendEmail(opciones);
    },

    calendario: {
      guardar: function (e) {
        var cal = calendario(), ev = null;
        if (e.eventoId) { try { ev = cal.getEventById(e.eventoId); } catch (err) { ev = null; } }
        if (e.ref) {
          // busca eventos de ese día creados para el mismo vencimiento: reutiliza uno y borra los repetidos
          var marca = 'Ref: ' + e.ref, mismos = [];
          try {
            var dias = [fechaLocal(e.fecha)];
            if (ev) { var ini = ev.getAllDayStartDate && ev.getAllDayStartDate(); if (ini) dias.push(ini); }
            dias.forEach(function (d) {
              cal.getEventsForDay(d).forEach(function (x) {
                if (String(x.getDescription() || '').indexOf(marca) >= 0 && !mismos.some(function (y) { return y.getId() === x.getId(); })) mismos.push(x);
              });
            });
          } catch (err) { mismos = []; }
          if (!ev && mismos.length) ev = mismos[0];
          mismos.forEach(function (x) { if (ev && x.getId() !== ev.getId()) { try { x.deleteEvent(); } catch (err) { /* ya no existe */ } } });
        }
        if (!ev) {
          ev = cal.createAllDayEvent(e.titulo, fechaLocal(e.fecha), {
            description: e.descripcion, guests: e.invitados.join(','), sendInvites: true
          });
        } else {
          ev.setTitle(e.titulo);
          ev.setDescription(e.descripcion);
          ev.setAllDayDate(fechaLocal(e.fecha));
          var actuales = ev.getGuestList().map(function (g) { return g.getEmail().toLowerCase(); });
          e.invitados.forEach(function (g) { if (actuales.indexOf(g.toLowerCase()) < 0) ev.addGuest(g); });
          actuales.forEach(function (g) { if (!e.invitados.some(function (x) { return x.toLowerCase() === g; })) ev.removeGuest(g); });
        }
        // un solo recordatorio en pantalla (9:00 a. m. del día anterior); los correos los manda la app,
        // así no llegan avisos dobles por correo y por calendario
        ev.removeAllReminders();
        ev.addPopupReminder(15 * 60);
        ev.setGuestsCanSeeGuests(true);
        return ev.getId();
      },
      eliminar: function (id) {
        var ev = calendario().getEventById(id);
        if (ev) ev.deleteEvent();
      },
      /** Eventos del calendario de vencimientos entre dos fechas (aaaa-mm-dd). */
      listar: function (desde, hasta) {
        return calendario().getEvents(fechaLocal(desde), fechaLocal(hasta)).map(function (x) {
          return { id: x.getId(), titulo: x.getTitle(), borrar: function () { x.deleteEvent(); } };
        });
      },
      /** Comparte el calendario en modo lectura con los usuarios activos, sin enviar correo de aviso. */
      compartir: function (emails) {
        var id = cfg('CALENDARIO_ID');
        if (!id) return { compartidos: 0 };
        var actuales = {};
        (Calendar.Acl.list(id).items || []).forEach(function (r) { if (r.scope && r.scope.type === 'user') actuales[String(r.scope.value).toLowerCase()] = r; });
        var nuevos = [], ya = 0, yo = Session.getEffectiveUser().getEmail().toLowerCase();
        emails.forEach(function (e) {
          e = String(e).toLowerCase();
          if (e === yo) return;
          if (actuales[e]) { ya++; return; }
          Calendar.Acl.insert({ role: 'reader', scope: { type: 'user', value: e } }, id, { sendNotifications: false });
          nuevos.push(e);
        });
        // quita el acceso a quien ya no es usuario activo
        Object.keys(actuales).forEach(function (e) {
          if (e !== yo && actuales[e].role === 'reader' && emails.map(function (x) { return String(x).toLowerCase(); }).indexOf(e) < 0) Calendar.Acl.remove(id, actuales[e].id);
        });
        return { compartidos: nuevos.length, nuevos: nuevos, yaTenian: ya };
      }
    },

    drive: {
      guardar: function (archivo, ruta) {
        var bytes = Utilities.base64Decode(archivo.base64);
        if (bytes.length > 10 * 1024 * 1024) throw new ErrorApp('El comprobante supera 10 MB.');
        var raiz = cfg('CARPETA_ID') ? DriveApp.getFolderById(cfg('CARPETA_ID')) : null;
        if (!raiz) throw new ErrorApp('No se encontró la carpeta de comprobantes. Ejecuta "Instalar / reparar".');
        var carpeta = raiz;
        ruta.forEach(function (nombre) {
          var it = carpeta.getFoldersByName(nombre);
          carpeta = it.hasNext() ? it.next() : carpeta.createFolder(nombre);
        });
        var f = carpeta.createFile(Utilities.newBlob(bytes, archivo.mime || 'application/octet-stream', archivo.nombre));
        return { url: f.getUrl(), id: f.getId() };
      },
      leer: function (ref) {
        var f = DriveApp.getFileById(idDeArchivo_(ref));
        var b = f.getBlob();
        if (b.getBytes().length > 20 * 1024 * 1024) throw new ErrorApp('El archivo es demasiado grande para descargarlo desde la app; ábrelo desde Drive.');
        return { nombre: f.getName(), mime: b.getContentType(), base64: Utilities.base64Encode(b.getBytes()) };
      },
      zip: function (lista, nombreZip) {
        var usados = {}, total = 0;
        var blobs = lista.map(function (x) {
          var f = DriveApp.getFileById(idDeArchivo_(x.ref)), b = f.getBlob();
          total += b.getBytes().length;
          if (total > 40 * 1024 * 1024) throw new ErrorApp('La selección supera 40 MB. Filtra por mes o institución y descarga por partes.');
          var n = x.carpeta + '/' + f.getName(), k = 1;
          while (usados[n]) n = x.carpeta + '/' + (k++) + '-' + f.getName();
          usados[n] = true;
          return b.setName(n);
        });
        return { nombre: nombreZip, base64: Utilities.base64Encode(Utilities.zip(blobs, nombreZip).getBytes()) };
      }
    }
  };
}

/** Acepta un ID de Drive o una URL de archivo de Drive. */
function idDeArchivo_(ref) {
  var m = /\/d\/([\w-]{20,})/.exec(String(ref)) || /[?&]id=([\w-]{20,})/.exec(String(ref));
  return m ? m[1] : String(ref);
}
