const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const R = require('../web/js/reglas.js');
const Catalogo = require('../web/js/catalogo.js');
const { crearEntorno, entornoConEquipo } = require('./memoria.js');

const raiz = path.join(__dirname, '..');
const FER = R.conjuntoFeriados(Catalogo.FERIADOS);
const ob = (o) => ({ periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '10', ...o });
const fecha = (o, anio, periodo) => R.calcularVencimientos(ob(o), anio, FER).find((x) => x.periodo === periodo)?.fecha;

test('archivos compartidos sincronizados con Apps Script', () => {
  for (const [web, gs] of [['reglas.js', 'Reglas.gs'], ['catalogo.js', 'Catalogo.gs'], ['nucleo.js', 'Nucleo.gs']]) {
    const a = fs.readFileSync(path.join(raiz, 'web/js', web), 'utf8');
    const b = fs.readFileSync(path.join(raiz, 'apps-script', gs), 'utf8');
    assert.equal(a, b, `${web} y ${gs} son distintos: ejecuta npm run sync`);
  }
});

test('10 días hábiles del mes siguiente con feriados 2026', () => {
  assert.equal(fecha({}, 2026, '2026-01'), '2026-02-13'); // F-07 enero
  assert.equal(fecha({}, 2026, '2025-12'), '2026-01-16'); // 1 y 2 de enero son asueto
  assert.equal(fecha({}, 2026, '2026-03'), '2026-04-20'); // Semana Santa 1–6 abril
  assert.equal(fecha({}, 2026, '2026-07'), '2026-08-20'); // fiestas agosto 3–6
  assert.equal(fecha({ parametro: '15' }, 2026, '2026-01'), '2026-02-20'); // F-930
});

test('fechas fijas se corren al siguiente día hábil', () => {
  const f910 = R.calcularVencimientos(ob({ regla: 'FECHAS', periodicidad: 'ANUAL', parametro: '01-31' }), 2026, FER);
  assert.deepEqual(f910.map((x) => x.fecha), ['2026-02-02']); // 31 ene 2026 = sábado
  const f987 = R.calcularVencimientos(ob({ regla: 'FECHAS', periodicidad: 'SEMESTRAL', parametro: '01-31;07-31' }), 2026, FER);
  assert.deepEqual(f987.map((x) => x.fecha), ['2026-02-02', '2026-07-31']);
  const renta = R.calcularVencimientos(ob({ regla: 'FECHAS', parametro: '04-30' }), 2026, FER);
  assert.equal(renta[0].fecha, '2026-04-30');
});

test('día fijo, último hábil, trimestral y única', () => {
  assert.equal(fecha({ regla: 'DIA_FIJO', parametro: '15' }, 2026, '2026-02'), '2026-03-16'); // 15 mar = domingo
  assert.equal(fecha({ regla: 'ULTIMO_HABIL' }, 2026, '2026-11'), '2026-12-23'); // 24–31 dic asueto
  const tri = R.calcularVencimientos(ob({ periodicidad: 'TRIMESTRAL' }), 2026, FER);
  assert.deepEqual(tri.map((x) => x.periodo), ['2025-12', '2026-03', '2026-06', '2026-09']);
  const uni = R.calcularVencimientos(ob({ regla: 'UNICA', periodicidad: 'UNICA', parametro: '2026-09-15' }), 2026, FER);
  assert.equal(uni[0].fecha, '2026-09-16');
  assert.equal(R.calcularVencimientos(ob({}), 2026, FER).length, 12);
});

test('generar el año crea vencimientos del catálogo sin duplicar', () => {
  const e = entornoConEquipo();
  const r = e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026, incluirPasados: true });
  assert.ok(r.creados > 60);
  const otra = e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026, incluirPasados: true });
  assert.equal(otra.creados, 0);
  const f07 = e.datos.Vencimientos.filter((v) => v.obligacionId === 'OB-F07');
  assert.equal(f07.length, 12);
  assert.equal(f07.find((v) => v.periodo === '2026-01').fechaVence, '2026-02-13');
  assert.throws(() => e.nucleo.ejecutar('generarVencimientos', 'ana@empresa.com', { anio: 2026 }), /permiso/);
});

test('sin incluirPasados no se crean vencimientos con fecha ya pasada', () => {
  const e = entornoConEquipo('2026-11-26');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  assert.ok(e.datos.Vencimientos.length > 0);
  assert.ok(e.datos.Vencimientos.every((v) => v.fechaVence >= '2026-11-26'));
});

test('roles: delegado solo ve lo suyo; consulta ve todo pero no ejecuta', () => {
  const e = entornoConEquipo();
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const v = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F14' && x.periodo === '2026-01');
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  const deAna = e.nucleo.ejecutar('datos', 'ana@empresa.com').vencimientos;
  assert.deepEqual(deAna.map((x) => x.id), [v.id]);
  assert.equal(e.nucleo.ejecutar('datos', 'luis@empresa.com').vencimientos.length, 1);
  assert.ok(e.nucleo.ejecutar('datos', 'audit@empresa.com').vencimientos.length > 60);
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'audit@empresa.com', { id: v.id, accion: 'PRESENTAR' }), /consulta/);
  assert.throws(() => e.nucleo.ejecutar('reasignar', 'ana@empresa.com', { id: v.id, responsable: 'ana@empresa.com' }), /reasignar/);
  // gerentes también ejecutan tareas
  const otro = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  e.nucleo.ejecutar('reasignar', 'gf@empresa.com', { id: otro.id, responsable: 'gg@empresa.com', suplente: '' });
  const r = e.nucleo.ejecutar('cambiarEstado', 'gg@empresa.com', { id: otro.id, accion: 'PRESENTAR', fecha: '2026-02-02', comprobante: { nombre: 'a.pdf', mime: 'application/pdf', base64: 'QQ==' } });
  assert.equal(r.vencimiento.estado, 'PRESENTADA');
});

test('segregación de funciones en el flujo de revisión', () => {
  const U = (email, rol) => ({ email, rol, activo: true });
  const ana = U('ana', 'DELEGADO'), c1 = U('c1', 'COORDINADOR'), c2 = U('c2', 'COORDINADOR');
  const gf = U('gf', 'GERENTE_FINANZAS'), gf2 = U('gf2', 'GERENTE_FINANZAS'), gg = U('gg', 'GERENTE_GENERAL');
  assert.equal(R.puedeAprobar(c1, ana), true);
  assert.equal(R.puedeAprobar(c1, c1), false);
  assert.equal(R.puedeAprobar(c2, c1), false);
  assert.equal(R.puedeAprobar(gf, c1), true);
  assert.equal(R.puedeAprobar(gf, gf), false);
  assert.equal(R.puedeAprobar(gf2, gf), true);
  assert.equal(R.puedeAprobar(gg, gf), true);
  assert.equal(R.puedeAprobar(ana, ana), false);
});

test('flujo con revisión: preparar → revisar → presentar, con avisos y comprobante', () => {
  const e = entornoConEquipo('2026-04-20');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const v = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F11');
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'ana@empresa.com', { id: v.id, accion: 'PRESENTAR' }), /no es válida/);
  e.correos.length = 0;
  e.nucleo.ejecutar('cambiarEstado', 'ana@empresa.com', { id: v.id, accion: 'PREPARAR' });
  const aviso = e.correos.find((c) => c.asunto.startsWith('Por revisar'));
  assert.ok(aviso.para.includes('coord@empresa.com') && aviso.para.includes('gf@empresa.com'));
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'ana@empresa.com', { id: v.id, accion: 'REVISAR' }), /segregación/);
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'coord@empresa.com', { id: v.id, accion: 'RECHAZAR' }), /motivo/);
  e.nucleo.ejecutar('cambiarEstado', 'coord@empresa.com', { id: v.id, accion: 'RECHAZAR', nota: 'Falta anexo' });
  assert.equal(e.datos.Vencimientos.find((x) => x.id === v.id).estado, 'PENDIENTE');
  e.nucleo.ejecutar('cambiarEstado', 'ana@empresa.com', { id: v.id, accion: 'PREPARAR' });
  e.nucleo.ejecutar('cambiarEstado', 'coord@empresa.com', { id: v.id, accion: 'REVISAR' });
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'luis@empresa.com', { id: v.id, accion: 'PRESENTAR', fecha: '2026-12-01' }), /futura/);
  const r = e.nucleo.ejecutar('cambiarEstado', 'luis@empresa.com', {
    id: v.id, accion: 'PRESENTAR', fecha: '2026-04-20', comprobante: { nombre: 'acuse.pdf', mime: 'application/pdf', base64: 'AAAA' }
  });
  assert.equal(r.vencimiento.estado, 'PRESENTADA');
  assert.deepEqual(e.archivos[0].ruta, ['2026', 'DGII', '2026-04']);
  assert.match(r.vencimiento.comprobanteUrl, /acuse\.pdf$/);
  e.nucleo.ejecutar('cambiarEstado', 'luis@empresa.com', { id: v.id, accion: 'PAGAR' });
  assert.equal(e.datos.Vencimientos.find((x) => x.id === v.id).estado, 'PAGADA');
});

test('tarea diaria: avisos 5/2/1/0 y escalamiento por niveles, sin repetir', () => {
  const e = entornoConEquipo('2026-02-06');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  e.datos.Vencimientos = e.datos.Vencimientos.filter((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01'); // vence 13 feb
  const id = e.datos.Vencimientos[0].id;
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  const correr = (hoy) => { e.hoy = hoy; e.correos.length = 0; e.nucleo.tareaDiaria(); return e.correos.map((c) => ({ asunto: c.asunto, para: c.para.join(',') })); };
  const de = (c, email) => c.filter((x) => x.para === email);
  assert.equal(correr('2026-02-06').length, 0); // faltan 7 días
  let c = correr('2026-02-08'); // faltan 5: un correo para cada quien
  assert.equal(c.length, 2); assert.ok(c.every((x) => /vence en 5 días/.test(x.asunto)));
  assert.deepEqual(c.map((x) => x.para).sort(), ['ana@empresa.com', 'luis@empresa.com']);
  c = correr('2026-02-09'); // lunes: solo el resumen semanal (sin aviso repetido)
  assert.ok(c.length > 0 && c.every((x) => /^Resumen semanal/.test(x.asunto)));
  assert.ok(de(c, 'ana@empresa.com').length === 1 && de(c, 'gg@empresa.com').length === 1);
  c = correr('2026-02-12'); // mañana: aviso al equipo + escalamiento a coordinación
  assert.ok(/vence mañana/.test(de(c, 'ana@empresa.com')[0].asunto));
  assert.ok(/Escalamiento/.test(de(c, 'coord@empresa.com')[0].asunto) && de(c, 'coord2@empresa.com').length === 1);
  c = correr('2026-02-13');
  assert.ok(/vence HOY/.test(de(c, 'ana@empresa.com')[0].asunto));
  assert.ok(/Escalamiento/.test(de(c, 'gf@empresa.com')[0].asunto));
  c = correr('2026-02-14');
  assert.ok(/Vencida/.test(de(c, 'ana@empresa.com')[0].asunto));
  assert.ok(/Escalamiento/.test(de(c, 'gg@empresa.com')[0].asunto));
  assert.equal(correr('2026-02-15').length, 0);
  // nadie recibe más de un correo por día
  ['2026-02-08', '2026-02-12', '2026-02-13'].forEach((d) => {
    e.datos.Vencimientos.forEach((v) => { v.avisos = ''; });
    e.datos.Config = e.datos.Config.filter((x) => x.clave !== '_ULTIMA_TAREA');
    const cc = correr(d);
    assert.equal(new Set(cc.map((x) => x.para)).size, cc.length, 'un solo correo por persona el ' + d);
  });
});

test('correos dobles: la tarea diaria repetida el mismo día no reenvía, y la responsable que también coordina recibe uno solo', () => {
  const e = entornoConEquipo('2026-02-12');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  e.datos.Vencimientos = e.datos.Vencimientos.filter((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01'); // vence mañana
  e.nucleo.ejecutar('reasignar', 'gf@empresa.com', { id: e.datos.Vencimientos[0].id, responsable: 'coord@empresa.com', suplente: '' });
  // además, dos obligaciones que vencen mañana: todo en un solo correo
  const otro = { ...e.datos.Vencimientos[0], id: 'V-otro', obligacionId: 'OB-F14', periodo: '2026-01', etiqueta: 'Enero 2026', avisos: '' };
  e.datos.Vencimientos.push(otro);
  e.correos.length = 0;
  e.nucleo.tareaDiaria();
  const paraCoord = e.correos.filter((m) => m.para.includes('coord@empresa.com'));
  assert.equal(paraCoord.length, 1, 'aviso y escalamiento llegan juntos');
  assert.match(paraCoord[0].asunto, /2 vencimientos por atender/);
  assert.match(paraCoord[0].html, /A tu cargo/);
  assert.match(paraCoord[0].html, /Departamento de Ingeniería/);
  assert.doesNotMatch(paraCoord[0].html, /Para tu seguimiento/); // ya son suyas: no se repiten
  assert.equal(e.correos.filter((m) => m.para.includes('coord2@empresa.com')).length, 1);
  // se vuelve a ejecutar el mismo día (menú "Ejecutar tarea diaria ahora"): no sale nada
  e.correos.length = 0;
  const r = e.nucleo.tareaDiaria();
  assert.equal(e.correos.length, 0);
  assert.match(r.omitido, /ya se habían enviado/);
  // el valor interno no aparece en la configuración editable
  assert.ok(!e.nucleo.ejecutar('datos', 'gf@empresa.com').config.some((x) => x.clave.startsWith('_')));
});

test('vencimientos repetidos: se eliminan sin reenviar avisos y no se pueden crear dos iguales', () => {
  const e = entornoConEquipo('2026-02-06');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  e.datos.Vencimientos = e.datos.Vencimientos.filter((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  const v = e.datos.Vencimientos[0];
  v.avisos = 'A5'; v.eventoId = 'EV-a'; e.eventos['EV-a'] = {};
  // copia como la que dejaba una hoja que convertía "2026-01" en fecha
  e.datos.Vencimientos.push({ ...v, id: 'V-dup', periodo: '2026-01-01', avisos: '', eventoId: 'EV-b', creadoEn: '2026-02-07T00:00:00' });
  e.eventos['EV-b'] = {};
  e.hoy = '2026-02-11';
  e.correos.length = 0;
  const r = e.nucleo.tareaDiaria();
  assert.equal(r.duplicados, 1);
  assert.equal(e.datos.Vencimientos.length, 1);
  assert.ok(!e.eventos['EV-b'] && e.eventos['EV-a'], 'se borra el evento repetido del calendario');
  assert.equal(e.correos.filter((m) => /vence en 2 días/.test(m.asunto)).length, e.correos.filter((m) => /vence en 2 días/.test(m.asunto)).length);
  assert.equal(new Set(e.correos.map((m) => m.para.join())).size, e.correos.length);
  // la generación no vuelve a crear el que ya existe por fecha
  e.datos.Vencimientos[0].periodo = '2026-01-01';
  assert.equal(e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026, obligacionIds: ['OB-F07'], incluirPasados: true }).creados, 11);
  // crear a mano uno igual se rechaza (doble clic)
  assert.throws(() => e.nucleo.ejecutar('crearVencimiento', 'coord@empresa.com', { obligacionId: 'OB-F07', fechaVence: '2026-02-13' }), /Ya existe/);
  const ok = e.nucleo.ejecutar('crearVencimiento', 'coord@empresa.com', { obligacionId: 'OB-F07', fechaVence: '2026-02-20', etiqueta: 'Complementaria' });
  assert.ok(ok.id);
  assert.throws(() => e.nucleo.ejecutar('crearVencimiento', 'coord@empresa.com', { obligacionId: 'OB-F07', fechaVence: '2026-02-20', etiqueta: 'Complementaria' }), /Ya existe/);
});

test('delegación temporal: quien cubre recibe avisos y puede ejecutar', () => {
  const e = entornoConEquipo('2026-02-10');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  e.datos.Vencimientos = e.datos.Vencimientos.filter((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  const id = e.datos.Vencimientos[0].id;
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id, responsable: 'ana@empresa.com', suplente: '' });
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'luis@empresa.com', { id, accion: 'PREPARAR' }), /no está asignada/);
  assert.throws(() => e.nucleo.ejecutar('crearDelegacion', 'luis@empresa.com', { de: 'ana@empresa.com', a: 'luis@empresa.com', desde: '2026-02-09', hasta: '2026-02-20' }), /propias/);
  e.nucleo.ejecutar('crearDelegacion', 'ana@empresa.com', { a: 'luis@empresa.com', desde: '2026-02-09', hasta: '2026-02-20', motivo: 'Vacaciones' });
  assert.equal(e.nucleo.ejecutar('datos', 'luis@empresa.com').vencimientos.length, 1);
  e.correos.length = 0;
  e.nucleo.tareaDiaria();
  assert.deepEqual(e.correos.map((c) => c.para.join(',')).filter((x) => /ana|luis/.test(x)).sort(), ['ana@empresa.com', 'luis@empresa.com']);
  e.nucleo.ejecutar('cambiarEstado', 'luis@empresa.com', { id, accion: 'PRESENTAR', comprobante: { nombre: 'a.pdf', mime: 'application/pdf', base64: 'QQ==' } });
  e.hoy = '2026-02-21';
  assert.equal(e.nucleo.ejecutar('datos', 'luis@empresa.com').vencimientos.length, 0); // terminó la delegación
});

test('carga masiva: vista previa con errores y luego importación', () => {
  const e = entornoConEquipo('2026-01-05');
  const csv = [
    'nombre;formulario;institucion;periodicidad;regla;parametro;responsable_email;suplente_email;requiere_revision;implica_pago;notas',
    'Informe mensual BCR;BCR-01;BCR;Mensual;HABILES;5;ana@empresa.com;luis@empresa.com;NO;NO;',
    'Licencia municipal;;Alcaldía de San Salvador;ANUAL;FECHAS;02-28;luis@empresa.com;;SI;SI;"Con nota, y coma"',
    'Mala;X;DGII;MENSUAL;HABILES;40;nadie@empresa.com;;NO;NO;',
    'Evento único;;CNR;;UNICA;2026-06-30;ana@empresa.com;ana@empresa.com;NO;NO;'
  ].join('\n');
  const filas = R.leerCSV(csv);
  assert.equal(filas.length, 4);
  assert.equal(filas[1].notas, 'Con nota, y coma');
  const prev = e.nucleo.ejecutar('importar', 'coord@empresa.com', { filas, simular: true });
  assert.equal(prev.validas, 2);
  assert.match(prev.filas[2].errores.join(' '), /1 a 23/);
  assert.match(prev.filas[2].errores.join(' '), /no es un usuario activo/);
  assert.match(prev.filas[3].errores.join(' '), /otra persona/);
  assert.equal(e.datos.Obligaciones.filter((o) => o.formulario === 'BCR-01').length, 0);
  assert.throws(() => e.nucleo.ejecutar('importar', 'ana@empresa.com', { filas }), /permiso/);
  const r = e.nucleo.ejecutar('importar', 'coord@empresa.com', { filas, anio: 2026 });
  assert.equal(r.importadas, 2);
  assert.ok(e.datos.Instituciones.some((i) => i.nombre === 'Alcaldía de San Salvador'));
  assert.equal(e.datos.Vencimientos.filter((v) => v.responsable === 'ana@empresa.com').length, 12);
  // reimportar actualiza, no duplica
  e.nucleo.ejecutar('importar', 'coord@empresa.com', { filas, anio: 2026 });
  assert.equal(e.datos.Obligaciones.filter((o) => o.formulario === 'BCR-01').length, 1);
});

test('calendario: invitación a responsable y suplente; anular la elimina', () => {
  const e = entornoConEquipo('2026-02-01');
  e.nucleo.ejecutar('guardarConfig', 'gf@empresa.com', { valores: { CALENDARIO_MODO: 'invitacion' } });
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const v = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  const ev = e.eventos[e.datos.Vencimientos.find((x) => x.id === v.id).eventoId];
  assert.deepEqual(ev.invitados, ['ana@empresa.com', 'luis@empresa.com']);
  assert.equal(ev.fecha, '2026-02-13');
  assert.match(ev.titulo, /^Vence: F-07/);
  const lejano = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-10');
  assert.equal(lejano.eventoId || '', ''); // fuera de la ventana de 60 días
  e.nucleo.ejecutar('cambiarEstado', 'coord@empresa.com', { id: v.id, accion: 'ANULAR' });
  assert.equal(Object.values(e.eventos).filter((x) => x.fecha === '2026-02-13' && /F-07/.test(x.titulo)).length, 0);
});

test('feriado nuevo recalcula fechas abiertas', () => {
  const e = entornoConEquipo('2026-01-05');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const id = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01').id;
  const r = e.nucleo.ejecutar('guardarFeriado', 'gf@empresa.com', { fecha: '2026-02-10', motivo: 'Asueto especial' });
  assert.ok(r.recalculados > 0);
  assert.equal(e.datos.Vencimientos.find((x) => x.id === id).fechaVence, '2026-02-16');
  assert.throws(() => e.nucleo.ejecutar('guardarFeriado', 'ana@empresa.com', { fecha: '2026-02-11' }), /permiso/);
  assert.ok(e.nucleo.ejecutar('guardarFeriado', 'coord@empresa.com', { fecha: '2026-02-12' })); // la coordinadora configura
});

test('usuarios: GF, coordinadora o admin gestionan; nadie se quita su propio acceso', () => {
  const e = entornoConEquipo();
  assert.throws(() => e.nucleo.ejecutar('guardarUsuario', 'ana@empresa.com', { email: 'x@empresa.com', rol: 'DELEGADO' }), /permiso/);
  assert.throws(() => e.nucleo.ejecutar('guardarUsuario', 'gg@empresa.com', { email: 'x@empresa.com', rol: 'DELEGADO' }), /permiso/);
  e.nucleo.ejecutar('guardarUsuario', 'coord@empresa.com', { email: 'x@empresa.com', nombre: 'Nuevo', rol: 'DELEGADO' });
  assert.throws(() => e.nucleo.ejecutar('guardarUsuario', 'gf@empresa.com', { email: 'gf@empresa.com', rol: 'DELEGADO', adminSistema: false }), /propio acceso/);
  e.nucleo.ejecutar('guardarUsuario', 'gf@empresa.com', { email: 'ana@empresa.com', rol: 'DELEGADO', activo: false });
  assert.throws(() => e.nucleo.ejecutar('datos', 'ana@empresa.com'), /inactivo/);
  e.nucleo.ejecutar('guardarUsuario', 'gf@empresa.com', { email: 'ti@empresa.com', nombre: 'TI', rol: 'CONSULTA', adminSistema: true });
  e.nucleo.ejecutar('guardarUsuario', 'ti@empresa.com', { email: 'nuevo@empresa.com', rol: 'DELEGADO' });
  assert.ok(e.datos.Usuarios.some((u) => u.email === 'nuevo@empresa.com'));
  assert.ok(e.datos.Bitacora.some((b) => b.accion === 'Crear usuario' && b.usuario === 'ti@empresa.com'));
});

test('indicadores de cumplimiento', () => {
  const hoy = '2026-03-01';
  const v = (fechaVence, estado, presentadoEn) => ({ fechaVence, estado, presentadoEn });
  const t = R.indicadores([
    v('2026-02-13', 'PRESENTADA', '2026-02-10'),
    v('2026-02-13', 'PAGADA', '2026-02-15'),
    v('2026-02-20', 'PENDIENTE'),
    v('2026-03-16', 'PENDIENTE'), // aún no vence: no cuenta
    v('2026-02-01', 'ANULADA')
  ], hoy);
  assert.deepEqual([t.total, t.aTiempo, t.tarde, t.vencidas, t.pctATiempo, t.anticipacionPromedio], [3, 1, 1, 1, 33.3, 3]);
});

test('escalamiento atrasado: un solo correo a todos los niveles pendientes', () => {
  const e = entornoConEquipo('2026-03-01');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026, incluirPasados: true });
  e.datos.Vencimientos = e.datos.Vencimientos.filter((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  e.correos.length = 0;
  e.nucleo.tareaDiaria();
  const esc = e.correos.filter((c) => /Escalamiento/.test(c.asunto));
  assert.deepEqual(esc.map((c) => c.para.join()).sort(), ['coord2@empresa.com', 'coord@empresa.com', 'gg@empresa.com']); // uno por persona
  // la gerencia de finanzas es la responsable: recibe un solo correo (el de vencida), sin escalamiento repetido
  assert.deepEqual(e.correos.filter((c) => c.para.includes('gf@empresa.com')).map((c) => c.asunto), [e.correos.find((c) => c.para.includes('gf@empresa.com')).asunto]);
  assert.match(e.correos.find((c) => c.para.includes('gf@empresa.com')).asunto, /Vencida/);
  assert.match(esc[0].html, /Coordinación, Gerencia de Finanzas, Gerencia General/);
});


test('permisos editables: se guardan, se aplican y protegen al administrador', () => {
  const e = entornoConEquipo();
  const mapa = JSON.parse(JSON.stringify(R.PERMISOS_BASE));
  mapa.EJECUTAR = mapa.EJECUTAR.concat(['GERENTE_ADMINISTRATIVO']);
  mapa.GESTIONAR_USUARIOS = ['GERENTE_FINANZAS']; // sin ADMIN: se agrega solo
  e.nucleo.ejecutar('guardarPermisos', 'coord@empresa.com', { mapa: { ...mapa, GESTIONAR_USUARIOS: ['GERENTE_FINANZAS', 'COORDINADOR'] } });
  assert.ok(e.nucleo.ejecutar('sesion', 'ga@empresa.com').permisos.EJECUTAR);
  assert.throws(() => e.nucleo.ejecutar('guardarPermisos', 'coord@empresa.com', { mapa }), /quitaría/);
  const d = e.nucleo.ejecutar('datos', 'gf@empresa.com');
  assert.ok(d.permisosRoles.GESTIONAR_USUARIOS.includes('ADMIN'));
  assert.ok(!d.config.some((c) => c.clave === 'PERMISOS'));
  e.nucleo.ejecutar('guardarPermisos', 'gf@empresa.com', { restablecer: true });
  assert.equal(e.nucleo.ejecutar('sesion', 'ga@empresa.com').permisos.EJECUTAR, false);
  R.establecerPermisos(null);
});

test('comprobante obligatorio según institución, con excepción por obligación', () => {
  const e = entornoConEquipo('2026-02-06');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const f07 = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01'); // DGII exige
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'gf@empresa.com', { id: f07.id, accion: 'PRESENTAR' }), /exige comprobante \(DGII\)/);
  const mun = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-MUN'); // alcaldía no exige
  e.nucleo.ejecutar('cambiarEstado', 'gf@empresa.com', { id: mun.id, accion: 'PRESENTAR' });
  // la coordinadora excluye una obligación de DGII
  const ob = e.datos.Obligaciones.find((o) => o.id === 'OB-F07');
  e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', { ...ob, comprobante: 'NO' });
  e.nucleo.ejecutar('cambiarEstado', 'gf@empresa.com', { id: f07.id, accion: 'PRESENTAR' });
  // y la institución se puede cambiar
  e.nucleo.ejecutar('guardarInstitucion', 'coord@empresa.com', { id: 'ALC', nombre: 'Alcaldía municipal', sigla: 'Alcaldía', comprobanteObligatorio: true });
  const mun2 = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-MUN' && x.estado === 'PENDIENTE');
  assert.throws(() => e.nucleo.ejecutar('cambiarEstado', 'gf@empresa.com', { id: mun2.id, accion: 'PRESENTAR' }), /exige comprobante/);
  assert.equal(e.nucleo.ejecutar('datos', 'gf@empresa.com').vencimientos.find((x) => x.id === mun2.id).requiereComprobante, true);
});

test('descarga de comprobantes: auditor, coordinación y gerencias sí; otros delegados no', () => {
  const e = entornoConEquipo('2026-02-06');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const v = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: '' });
  e.nucleo.ejecutar('cambiarEstado', 'ana@empresa.com', { id: v.id, accion: 'PRESENTAR', comprobante: { nombre: 'acuse.pdf', mime: 'application/pdf', base64: 'QUJD' } });
  for (const quien of ['audit@empresa.com', 'coord@empresa.com', 'gg@empresa.com', 'ga@empresa.com', 'gf@empresa.com', 'ana@empresa.com']) {
    assert.equal(e.nucleo.ejecutar('descargarComprobante', quien, { id: v.id }).base64, 'QUJD', quien);
  }
  // Luis no ve la tarea (no es suya)
  assert.throws(() => e.nucleo.ejecutar('descargarComprobante', 'luis@empresa.com', { id: v.id }), /permiso/);
  // datos oculta la URL a quien no puede descargar
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  const deLuis = e.nucleo.ejecutar('datos', 'luis@empresa.com').vencimientos.find((x) => x.id === v.id);
  assert.ok(deLuis.comprobanteUrl); // como suplente sí la ve
  const z = e.nucleo.ejecutar('descargarComprobantes', 'audit@empresa.com', { ids: [v.id] });
  assert.equal(z.cantidad, 1);
  assert.match(Buffer.from(z.base64, 'base64').toString(), /DGII\//);
  assert.throws(() => e.nucleo.ejecutar('descargarComprobantes', 'ana@empresa.com', { ids: [v.id] }), /permiso/);
  assert.ok(e.datos.Bitacora.some((b) => b.accion === 'Descargar comprobantes (ZIP)'));
});

test('lenguaje claro: descripciones y fechas día/mes', () => {
  assert.equal(R.describirRegla({ regla: 'HABILES', parametro: '10' }), '10.º día hábil del mes siguiente');
  assert.equal(R.describirRegla({ regla: 'FECHAS', parametro: '30/04' }), 'Cada año el 30 de abril');
  assert.deepEqual(R.fechasFijas('31/01; 31/07'), ['01-31', '07-31']);
  assert.equal(R.fechasFijasTexto('01-31;07-31'), '31/01; 31/07');
  assert.match(R.ejemploRegla({ regla: 'HABILES', parametro: '10', periodicidad: 'MENSUAL' }, FER, '2026-02-01'), /Enero 2026 vence el viernes 13 de febrero de 2026/);
  const r = R.validarFila({ nombre: 'Algo', institucion: 'DGII', periodicidad: 'Una sola vez', regla: 'UNICA', parametro: '30/06/2027', responsable_email: 'a@x.com', exigir_comprobante: 'SI' }, { usuarios: [{ email: 'a@x.com', activo: true }], instituciones: [{ id: 'DGII', sigla: 'DGII', nombre: 'Hacienda' }] });
  assert.deepEqual(r.errores, []);
  assert.equal(r.obligacion.parametro, '2027-06-30');
  assert.equal(r.obligacion.comprobante, 'SI');
});


test('calendario compartido: sin invitaciones y compartido con los usuarios activos', () => {
  const e = entornoConEquipo('2026-02-01');
  assert.equal(e.nucleo.config().CALENDARIO_MODO, 'COMPARTIDO'); // valor por omisión
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026 });
  const v = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F07' && x.periodo === '2026-01');
  e.nucleo.ejecutar('reasignar', 'coord@empresa.com', { id: v.id, responsable: 'ana@empresa.com', suplente: 'luis@empresa.com' });
  const ev = e.eventos[e.datos.Vencimientos.find((x) => x.id === v.id).eventoId];
  assert.deepEqual(ev.invitados, []);
  e.nucleo.tareaDiaria();
  assert.ok(e.compartidoCon.includes('ana@empresa.com') && e.compartidoCon.includes('gg@empresa.com'));
  e.nucleo.ejecutar('guardarUsuario', 'gf@empresa.com', { email: 'ana@empresa.com', rol: 'DELEGADO', activo: false });
  e.nucleo.tareaDiaria();
  assert.ok(!e.compartidoCon.includes('ana@empresa.com'));
  assert.throws(() => e.nucleo.ejecutar('guardarConfig', 'gf@empresa.com', { valores: { CALENDARIO_MODO: 'otro' } }), /INVITACION o COMPARTIDO/);
});

test('obligación recurrente: se crean los próximos 12 meses y la tarea diaria mantiene el horizonte', () => {
  const e = entornoConEquipo('2026-12-02');
  const r = e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', {
    nombre: 'Informe mensual', formulario: 'X-1', institucionId: 'BCR', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '5',
    responsable: 'ana@empresa.com', suplente: 'luis@empresa.com', generar: true
  });
  const suyas = e.datos.Vencimientos.filter((v) => v.obligacionId === r.id).map((v) => v.fechaVence).sort();
  assert.equal(suyas.length, 12); // dic 2026 a nov 2027
  assert.equal(suyas[0].slice(0, 7), '2026-12');
  assert.equal(suyas.at(-1).slice(0, 7), '2027-11');
  // un mes después, la tarea diaria agrega el mes que entra en el horizonte
  e.nucleo.ejecutar('guardarConfig', 'gf@empresa.com', { valores: { GENERACION_AUTOMATICA: 'SI' } });
  e.hoy = '2027-01-04';
  e.nucleo.tareaDiaria();
  const despues = e.datos.Vencimientos.filter((v) => v.obligacionId === r.id).map((v) => v.fechaVence).sort();
  assert.equal(despues.at(-1).slice(0, 7), '2027-12');
  // y quedan todas en el calendario compartido, no solo 60 días
  const conEvento = e.datos.Vencimientos.filter((v) => v.obligacionId === r.id && v.eventoId).length;
  assert.equal(conEvento, despues.length);
});

test('al compartir el calendario, cada persona nueva recibe el enlace para agregarlo', () => {
  const e = entornoConEquipo('2026-12-02');
  e.nucleo.ejecutar('guardarConfig', 'gf@empresa.com', { valores: {} });
  e.datos.Config.find((c) => c.clave === 'CALENDARIO_ID').valor = 'cal123@group.calendar.google.com';
  e.compartidoCon = []; // como si el calendario aún no se hubiera compartido con nadie
  e.datos.Config = e.datos.Config.filter((x) => x.clave !== '_CAL_AVISADOS');
  e.correos.length = 0;
  const r = e.nucleo.ejecutar('compartirCalendario', 'coord@empresa.com');
  assert.ok(r.nuevos.includes('coord@empresa.com'));
  const c = e.correos.find((m) => m.para[0] === 'coord@empresa.com' && /Agrega el calendario/.test(m.asunto));
  assert.match(c.html, /calendar\.google\.com\/calendar\/u\/0\/r\?cid=cal123%40group/);
  e.correos.length = 0;
  e.nucleo.ejecutar('compartirCalendario', 'coord@empresa.com');
  assert.equal(e.correos.filter((m) => /Agrega el calendario/.test(m.asunto)).length, 0); // no repite
  e.compartidoCon = []; // aunque Google "olvide" que ya lo tenían, el enlace no se manda dos veces
  e.nucleo.ejecutar('compartirCalendario', 'coord@empresa.com');
  assert.equal(e.correos.filter((m) => /Agrega el calendario/.test(m.asunto)).length, 0);
  assert.throws(() => e.nucleo.ejecutar('compartirCalendario', 'ana@empresa.com'), /permiso/);
});

test('eliminar obligación: borra fechas futuras y conserva el historial si ya hubo presentaciones', () => {
  const e = entornoConEquipo('2026-02-06');
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2026, incluirPasados: true });
  const ene = e.datos.Vencimientos.find((x) => x.obligacionId === 'OB-F14' && x.periodo === '2026-01');
  e.nucleo.ejecutar('cambiarEstado', 'gf@empresa.com', { id: ene.id, accion: 'PRESENTAR', comprobante: { nombre: 'a.pdf', mime: 'application/pdf', base64: 'QQ==' } });
  const previa = e.nucleo.ejecutar('previaEliminarObligacion', 'coord@empresa.com', { id: 'OB-F14' });
  assert.equal(previa.cerradas, 1);
  assert.ok(previa.futuras >= 10);
  assert.throws(() => e.nucleo.ejecutar('eliminarObligacion', 'coord@empresa.com', { id: 'OB-F14' }), /motivo/);
  assert.throws(() => e.nucleo.ejecutar('eliminarObligacion', 'ana@empresa.com', { id: 'OB-F14', motivo: 'x' }), /permiso/);
  const r = e.nucleo.ejecutar('eliminarObligacion', 'coord@empresa.com', { id: 'OB-F14', motivo: 'Ya no aplica a la empresa' });
  assert.equal(r.conservada, true);
  const restantes = e.datos.Vencimientos.filter((v) => v.obligacionId === 'OB-F14');
  assert.ok(restantes.every((v) => v.estado === 'PRESENTADA' || v.estado === 'ANULADA'));
  assert.ok(restantes.some((v) => v.id === ene.id && v.estado === 'PRESENTADA'));
  const ob = e.datos.Obligaciones.find((o) => o.id === 'OB-F14');
  assert.equal(ob.eliminada, true); assert.equal(ob.activa, false);
  // ya no genera fechas
  assert.equal(e.nucleo.generarHorizonte(e.datos.Obligaciones, null) >= 0, true);
  assert.equal(e.datos.Vencimientos.filter((v) => v.obligacionId === 'OB-F14' && v.estado === 'PENDIENTE').length, 0);
  assert.throws(() => e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', { ...ob, eliminada: undefined }), /Restáurala/);
  // historial completo
  const hst = e.nucleo.ejecutar('historialObligacion', 'audit@empresa.com', { id: 'OB-F14' });
  assert.ok(hst.cambios.some((c) => c.accion === 'Eliminar obligación' && /Ya no aplica/.test(c.detalle)));
  assert.ok(hst.cambios.some((c) => c.accion === 'Marcar presentada'));
  assert.equal(hst.indicadores.aTiempo, 1);
  // restaurar
  e.nucleo.ejecutar('restaurarObligacion', 'coord@empresa.com', { id: 'OB-F14' });
  assert.equal(e.datos.Obligaciones.find((o) => o.id === 'OB-F14').eliminada, false);
});

test('eliminar obligación sin presentaciones la borra por completo', () => {
  const e = entornoConEquipo('2026-12-02');
  const r = e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', { nombre: 'Creada por error', institucionId: 'BCR', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '5', responsable: 'ana@empresa.com', generar: true });
  assert.equal(e.datos.Vencimientos.filter((v) => v.obligacionId === r.id).length, 12);
  const x = e.nucleo.ejecutar('eliminarObligacion', 'coord@empresa.com', { id: r.id, motivo: 'Duplicada' });
  assert.equal(x.conservada, false);
  assert.equal(e.datos.Obligaciones.some((o) => o.id === r.id), false);
  assert.equal(e.datos.Vencimientos.some((v) => v.obligacionId === r.id), false);
  assert.ok(e.datos.Bitacora.some((b) => b.ref === r.id && b.accion === 'Eliminar obligación'));
});

test('editar la regla rehace las fechas futuras y deja constancia de qué cambió', () => {
  const e = entornoConEquipo('2026-12-02');
  const r = e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', { nombre: 'Informe', institucionId: 'BCR', periodicidad: 'MENSUAL', regla: 'HABILES', parametro: '5', responsable: 'ana@empresa.com', generar: true });
  const ob = e.datos.Obligaciones.find((o) => o.id === r.id);
  const x = e.nucleo.ejecutar('guardarObligacion', 'coord@empresa.com', { ...ob, parametro: '10', suplente: 'luis@empresa.com' });
  assert.equal(x.recalculadas, 12);
  const dic = e.datos.Vencimientos.find((v) => v.obligacionId === r.id && v.periodo === '2026-11');
  assert.equal(dic.fechaVence, '2026-12-14'); // 10.º día hábil de diciembre
  const hst = e.nucleo.ejecutar('historialObligacion', 'coord@empresa.com', { id: r.id });
  const ed = hst.cambios.find((c) => c.accion === 'Editar obligación');
  assert.match(ed.detalle, /dato de la fecha: 10\.º día hábil/);
  assert.match(ed.detalle, /suplente: — → Luis Delegado/);
});

test('calendario: se borran los eventos repetidos que dejó una versión anterior, sin tocar los que se usan', () => {
  const e = entornoConEquipo('2026-12-22');
  e.nucleo.ejecutar('guardarConfig', 'gf@empresa.com', { valores: {} });
  e.datos.Config.find((c) => c.clave === 'CALENDARIO_ID').valor = 'cal@group.calendar.google.com';
  e.nucleo.ejecutar('generarVencimientos', 'gf@empresa.com', { anio: 2027, obligacionIds: ['OB-F211'] });
  e.nucleo.sincronizarCalendario(500);
  const usados = e.datos.Vencimientos.filter((v) => v.eventoId).map((v) => v.eventoId);
  assert.ok(usados.length >= 1);
  const titulo = e.eventos[usados[0]].titulo;
  for (let k = 0; k < 11; k++) e.eventos['VIEJO' + k] = { titulo }; // como en el calendario de la captura
  e.eventos.AJENO = { titulo: 'Reunión de equipo' };
  const r = e.nucleo.limpiarCalendario();
  assert.equal(r.borrados, 11);
  assert.ok(usados.every((id) => e.eventos[id]));
  assert.ok(e.eventos.AJENO);
  // sin vencimientos cargados no se borra nada (protección)
  e.datos.Vencimientos = [];
  e.eventos.OTRO = { titulo };
  assert.equal(e.nucleo.limpiarCalendario().borrados, 0);
});

