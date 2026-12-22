// Almacenamiento y efectos en memoria para las pruebas.
const { crearNucleo, TABLAS } = require('../web/js/nucleo.js');

function crearEntorno(hoy = '2026-02-02') {
  const datos = {};
  Object.keys(TABLAS).forEach((t) => { datos[t] = []; });
  const clave = (t) => TABLAS[t].clave;
  const store = {
    todos: (t) => datos[t].map((x) => ({ ...x })),
    insertar: (t, o) => { datos[t].push({ ...o }); },
    actualizar: (t, id, c) => {
      const x = datos[t].find((r) => String(r[clave(t)]) === String(id));
      if (!x) throw new Error('No existe ' + t + ' ' + id);
      Object.assign(x, c);
    },
    eliminar: (t, id) => { datos[t] = datos[t].filter((r) => String(r[clave(t)]) !== String(id)); }
  };
  let n = 0;
  const correos = [], eventos = {}, archivos = [];
  const ent = {
    hoy,
    datos, correos, eventos, archivos,
    efectos: {
      hoy: () => ent.hoy,
      ahora: () => ent.hoy + 'T12:00:00',
      nuevoId: (p) => p + '-' + (++n).toString().padStart(5, '0'),
      correo: (m) => correos.push(m),
      calendario: {
        guardar: (e) => { const id = e.eventoId || 'EV' + (++n); eventos[id] = e; return id; },
        eliminar: (id) => { delete eventos[id]; },
        listar: () => Object.keys(eventos).map((id) => ({ id, titulo: eventos[id].titulo, borrar: () => { delete eventos[id]; } })),
        compartir: (emails) => { const antes = ent.compartidoCon || []; ent.compartidoCon = emails.slice(); const nuevos = emails.filter((x) => !antes.includes(x)); return { compartidos: nuevos.length, nuevos }; }
      },
      drive: {
        guardar: (a, ruta) => { archivos.push({ a, ruta }); return { url: 'https://drive/' + ruta.join('/') + '/' + a.nombre, id: 'F' + archivos.length }; },
        leer: (id) => { const x = archivos[+String(id).slice(1) - 1]; return { nombre: x.a.nombre, mime: x.a.mime, base64: x.a.base64 }; },
        zip: (lista, nombre) => ({ nombre, base64: Buffer.from(JSON.stringify(lista.map((l) => l.carpeta + '/' + l.nombre))).toString('base64') })
      }
    }
  };
  ent.nucleo = crearNucleo(store, ent.efectos);
  return ent;
}

/** Entorno con el catálogo instalado y un equipo completo. */
function entornoConEquipo(hoy) {
  const e = crearEntorno(hoy);
  e.nucleo.instalar('gf@empresa.com', 'Gerente Finanzas');
  const gf = 'gf@empresa.com';
  [
    ['gg@empresa.com', 'Gerente General', 'GERENTE_GENERAL'],
    ['coord@empresa.com', 'Coordinadora', 'COORDINADOR'],
    ['coord2@empresa.com', 'Coordinador 2', 'COORDINADOR'],
    ['ana@empresa.com', 'Ana Delegada', 'DELEGADO'],
    ['luis@empresa.com', 'Luis Delegado', 'DELEGADO'],
    ['audit@empresa.com', 'Auditoría', 'CONSULTA'],
    ['ga@empresa.com', 'Gerente Administrativo', 'GERENTE_ADMINISTRATIVO']
  ].forEach(([email, nombre, rol]) => e.nucleo.ejecutar('guardarUsuario', gf, { email, nombre, rol }));
  e.nucleo.ejecutar('guardarConfig', gf, { valores: { GENERACION_AUTOMATICA: 'NO' } }); // las pruebas controlan qué se genera
  e.correos.length = 0;
  return e;
}

module.exports = { crearEntorno, entornoConEquipo };
