"""Convierte docs/manual.md en web/manual.html (página pública del manual).

Uso:  python3 tools/construir-manual.py      (o  npm run manual)
Requiere:  pip install markdown
"""
import html
import pathlib
import re

import markdown

RAIZ = pathlib.Path(__file__).resolve().parent.parent
FUENTE = RAIZ / 'docs' / 'manual.md'
DESTINO = RAIZ / 'web' / 'manual.html'

DIAGRAMA = """<figure class="diagrama" aria-label="Estados de una tarea">
<svg viewBox="0 0 760 330" role="img" aria-label="Una tarea se cierra al marcarla presentada" font-family="inherit" font-size="13">
<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#85948f"/></marker></defs>
<text x="24" y="30" font-size="15" font-weight="700" fill="#14221f">Una tarea se cierra al marcarla presentada</text>
<text x="24" y="50" font-size="11.5" fill="#4b5d59">Los pasos con borde punteado solo aparecen si la obligación los pide</text>
<g fill="none" stroke="#85948f" stroke-width="1.25">
<path d="M144 128H172" marker-end="url(#fl)"/><path d="M292 128H320" marker-end="url(#fl)"/><path d="M440 128H468" marker-end="url(#fl)"/><path d="M588 128H616" marker-end="url(#fl)"/>
<path d="M232 104V80H528V104" marker-end="url(#fl)"/><path d="M424 152V196H84V152" marker-end="url(#fl)"/><path d="M232 152V196"/></g>
<g font-weight="600" fill="#14221f" text-anchor="middle">
<rect x="24" y="104" width="120" height="48" rx="8" fill="#eef2f1" stroke="#85948f"/><text x="84" y="132">Pendiente</text>
<rect x="172" y="104" width="120" height="48" rx="8" fill="#e9f0ff" stroke="#2563eb"/><text x="232" y="132">Preparada</text>
<rect x="320" y="104" width="120" height="48" rx="8" fill="#f1ebff" stroke="#6d28d9" stroke-dasharray="5 4"/><text x="380" y="132">Revisada</text>
<rect x="468" y="104" width="120" height="48" rx="8" fill="#e3f5ee" stroke="#0e8f6f" stroke-width="2"/><text x="528" y="132">Presentada</text>
<rect x="616" y="104" width="120" height="48" rx="8" fill="#e3f5ee" stroke="#0e8f6f" stroke-dasharray="5 4"/><text x="676" y="132">Pagada</text></g>
<g font-size="11.5" fill="#4b5d59">
<text x="380" y="72" text-anchor="middle">sin revisión: se presenta directo</text>
<text x="414" y="170" text-anchor="end">otra persona aprueba</text>
<text x="528" y="170" text-anchor="middle">con comprobante</text>
<text x="676" y="170" text-anchor="middle">si implica pago</text>
<text x="306" y="214" text-anchor="middle">Devolver con motivo (avisa a quien la preparó)</text></g>
<rect x="24" y="246" width="340" height="60" rx="8" fill="#fdeceb" stroke="#d9443a"/>
<text x="40" y="270" font-weight="600" fill="#14221f">Vencida</text><text x="40" y="290" font-size="11.5" fill="#4b5d59">Pasó la fecha sin presentarse. Se calcula sola.</text>
<rect x="396" y="246" width="340" height="60" rx="8" fill="#f4f4f4" stroke="#85948f"/>
<text x="412" y="270" font-weight="600" fill="#14221f">Anulada</text><text x="412" y="290" font-size="11.5" fill="#4b5d59">No aplica este periodo. No cuenta en indicadores.</text>
</svg></figure>"""

PLANTILLA = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manual de uso · Vencimientos fiscales</title>
<meta name="description" content="Manual de uso de la app de vencimientos fiscales del área financiera">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%230b3b33'/%3E%3Cpath d='M9 11h14M9 16h14M9 21h8' stroke='white' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--marca:#0b3b33;--accion:#0e8f6f;--suave:#e5f4ef;--tinta:#14221f;--tinta2:#4b5d59;--linea:#e2e8e6;--fondo:#f3f6f5}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:84px}
body{margin:0;font:16px/1.6 "Inter","Segoe UI",system-ui,sans-serif;color:var(--tinta);background:var(--fondo);-webkit-font-smoothing:antialiased}
a{color:var(--accion)}
.cab{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:14px;padding:12px max(4vw,16px);background:var(--marca);color:#fff}
.cab .logo{display:flex;align-items:center;gap:10px;font-weight:700}
.cab .logo span{width:34px;height:34px;border-radius:10px;background:linear-gradient(140deg,#14a07f,#0b5e4e);display:grid;place-items:center}
.cab small{display:block;font-weight:500;color:#9cc7bb;font-size:12px}
.cab .acc{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.cab a,.cab button{all:unset;cursor:pointer;padding:8px 14px;border-radius:9px;font-weight:600;font-size:14px;background:rgba(255,255,255,.1);color:#fff}
.cab a.prim{background:#3fd1a8;color:#06302a}
.cab a:hover,.cab button:hover{background:rgba(255,255,255,.2)}.cab a.prim:hover{background:#5fe0bb}
.cab :focus-visible{outline:3px solid #7fd8bf}
.marco{display:grid;grid-template-columns:260px minmax(0,1fr);gap:32px;max-width:1240px;margin:0 auto;padding:28px max(4vw,16px) 64px}
nav.indice{position:sticky;top:84px;align-self:start;max-height:calc(100vh - 100px);overflow:auto;font-size:14px}
nav.indice b{display:block;font-size:12px;color:var(--tinta2);margin:0 0 8px 10px}
nav.indice a{display:block;padding:7px 10px;border-radius:8px;color:var(--tinta2);text-decoration:none;border-left:3px solid transparent}
nav.indice a:hover{background:#fff;color:var(--tinta)}
nav.indice a.activo{background:#fff;color:var(--marca);font-weight:600;border-left-color:var(--accion)}
main{background:#fff;border:1px solid var(--linea);border-radius:18px;padding:clamp(20px,4vw,48px);box-shadow:0 2px 10px rgba(16,34,30,.05)}
h1{font-size:clamp(30px,4vw,42px);line-height:1.08;letter-spacing:-.02em;margin:0 0 8px}
h1+p{font-size:18px;color:var(--tinta2);margin-top:0}
h2{font-size:24px;letter-spacing:-.01em;margin:48px 0 10px;padding-top:24px;border-top:1px solid var(--linea)}
h3{font-size:18px;margin:28px 0 8px}
p,li{max-width:76ch}
li{margin-bottom:6px}
table{width:100%;border-collapse:collapse;margin:14px 0 18px;font-size:14.5px}
th{text-align:left;font-size:12.5px;color:var(--tinta2);font-weight:600;background:#fafcfb;border-bottom:1px solid var(--linea);padding:9px 12px}
td{border-bottom:1px solid #edf1f0;padding:10px 12px;vertical-align:top}
td:first-child{font-weight:600}
code{background:#eef2f1;border-radius:5px;padding:1px 6px;font-size:13.5px}
.tabla{overflow-x:auto}
figure.diagrama{margin:18px 0;padding:16px;border:1px solid var(--linea);border-radius:14px;background:#fbfdfc}
figure.diagrama svg{width:100%;height:auto;display:block}
.pie{color:var(--tinta2);font-size:13px;margin-top:40px}
@media(max-width:900px){.marco{grid-template-columns:1fr}nav.indice{position:static;max-height:none;display:flex;flex-wrap:wrap;gap:6px}nav.indice b{width:100%}nav.indice a{border:1px solid var(--linea);background:#fff;border-radius:99px;padding:6px 12px}}
@media(max-width:600px){.cab .acc a:not(.prim){display:none}table{font-size:13px}td,th{padding:8px}}
@media print{.cab,nav.indice{display:none}.marco{display:block;padding:0}main{border:0;box-shadow:none;padding:0}h2{break-before:auto;break-after:avoid}table,figure{break-inside:avoid}a{color:inherit;text-decoration:none}}
.sello{display:flex;justify-content:center;padding:22px 16px 28px}
.sello-in{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:14px;padding:10px 16px 10px 12px;border-radius:14px;color:#dce6ee;max-width:100%;
 background:linear-gradient(rgb(197 247 12/.07) 1px,transparent 1px) 0 0/12px 12px,linear-gradient(90deg,rgb(197 247 12/.07) 1px,transparent 1px) 0 0/12px 12px,linear-gradient(135deg,#043754,#06283d);
 border:1px solid #0d4a6e;box-shadow:inset 0 0 0 1px rgb(255 255 255/.04),0 6px 18px rgb(4 55 84/.18);transition:transform .2s,box-shadow .2s}
.sello-in:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px rgb(255 255 255/.05),0 10px 24px rgb(4 55 84/.28)}
.sello-in:focus-visible{outline:3px solid #c5f70c;outline-offset:3px}
.engr{flex:none;overflow:visible}.engr .g1{fill:#c5f70c}.engr .g2{fill:#8ec5ef}
.engr .g1,.engr .g2{transform-box:fill-box;transform-origin:center}
.sello-in:hover .g1{animation:girar 6s linear infinite}.sello-in:hover .g2{animation:girar 4.2s linear infinite reverse}
.sello-in.rapido .g1{animation:girar .7s linear infinite}.sello-in.rapido .g2{animation:girar .49s linear infinite reverse}
@keyframes girar{to{transform:rotate(360deg)}}
.sello-txt{display:flex;flex-direction:column;line-height:1.2;min-width:0}.sello-k{font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:#8ec5ef}
.sello-txt b{font-size:15px;color:#fff;letter-spacing:.01em}.sello-m{font-size:11.5px;color:#b7c6d3;margin-top:2px}.sello-m i{font-style:normal;color:#c5f70c;font-weight:700}
.sello-rev{display:flex;flex-direction:column;align-items:flex-start;gap:1px;margin-left:6px;padding-left:14px;border-left:1px dashed rgb(197 247 12/.45);font:10px/1.25 ui-monospace,Consolas,monospace;color:#8ec5ef;letter-spacing:.06em}
.sello-rev b{color:#fff;font-size:10.5px}
@media(prefers-reduced-motion:reduce){.sello-in:hover .g1,.sello-in:hover .g2,.sello-in.rapido .g1,.sello-in.rapido .g2{animation:none}.sello-in:hover{transform:none}}
@media(max-width:600px){.sello{padding-bottom:24px}.sello-rev{display:none}.sello-in{gap:10px}.engr{width:46px;height:36px}}

</style>
</head>
<body>
<header class="cab"><div class="logo"><span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/></svg></span><div>Manual de uso<small>Vencimientos fiscales · Área financiera</small></div></div>
<div class="acc"><button type="button" onclick="window.print()">Imprimir o guardar PDF</button><a class="prim" href="./">Abrir la app</a></div></header>
<div class="marco">
<nav class="indice" aria-label="Contenido"><b>Contenido</b>{indice}</nav>
<main>{cuerpo}<p class="pie">Última actualización: {fecha}. Si algo no coincide con lo que ves en la app, avisa a la coordinación.</p></main>
</div>
<footer class="sello" aria-label="Créditos"><button type="button" class="sello-in" title="Departamento de Ingeniería · MCL Logística">
 <svg class="engr" viewBox="0 0 60 50" width="58" height="46" aria-hidden="true"><g transform="translate(0 9)"><path class="g1" fill-rule="evenodd" d="M34.78 17.42 L38.89 17.92 L38.89 22.08 L34.78 22.58 L33.47 26.60 L36.50 29.41 L34.05 32.79 L30.44 30.77 L27.02 33.26 L27.82 37.32 L23.85 38.61 L22.11 34.85 L17.89 34.85 L16.15 38.61 L12.18 37.32 L12.98 33.26 L9.56 30.77 L5.95 32.79 L3.50 29.41 L6.53 26.60 L5.22 22.58 L1.11 22.08 L1.11 17.92 L5.22 17.42 L6.53 13.40 L3.50 10.59 L5.95 7.21 L9.56 9.23 L12.98 6.74 L12.18 2.68 L16.15 1.39 L17.89 5.15 L22.11 5.15 L23.85 1.39 L27.82 2.68 L27.02 6.74 L30.44 9.23 L34.05 7.21 L36.50 10.59 L33.47 13.40 Z M26.00 20.00 A6 6 0 1 0 14.00 20.00 A6 6 0 1 0 26.00 20.00 Z"/></g><g transform="translate(30 1.5)"><path class="g2" fill-rule="evenodd" d="M22.21 10.68 L25.35 11.04 L25.35 14.96 L22.21 15.32 L20.56 18.76 L22.23 21.43 L19.17 23.87 L16.93 21.65 L13.21 22.50 L12.16 25.47 L8.35 24.60 L8.69 21.46 L5.71 19.09 L2.72 20.12 L1.03 16.59 L3.69 14.91 L3.69 11.09 L1.03 9.41 L2.72 5.88 L5.71 6.91 L8.69 4.54 L8.35 1.40 L12.16 0.53 L13.21 3.50 L16.93 4.35 L19.17 2.13 L22.23 4.57 L20.56 7.24 Z M16.60 13.00 A3.6 3.6 0 1 0 9.40 13.00 A3.6 3.6 0 1 0 16.60 13.00 Z"/></g></svg>
 <span class="sello-txt"><span class="sello-k">Hecho en casa por</span><b>Departamento de Ingeniería</b><span class="sello-m">MCL Logística · <i>Integra · Optimiza · Crece</i></span></span>
 <span class="sello-rev" aria-hidden="true"><span>PROYECTO</span><b>VENCIMIENTOS FISCALES</b><span>REV 1.3 · 2026</span></span>
</button></footer>
<script>
{
  const enlaces = [...document.querySelectorAll('nav.indice a')];
  const secciones = enlaces.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const marcar = () => {
    let actual = secciones[0];
    for (const s of secciones) if (s.getBoundingClientRect().top < 120) actual = s;
    enlaces.forEach(a => a.classList.toggle('activo', actual && a.hash === '#' + actual.id));
  };
  addEventListener('scroll', marcar, { passive: true });
  marcar();
}
</script>
</body>
</html>
"""


def slug(texto):
    import unicodedata
    t = unicodedata.normalize('NFD', texto.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def construir():
    import datetime
    md = FUENTE.read_text(encoding='utf-8')
    cuerpo = markdown.markdown(md.replace('{{DIAGRAMA_ESTADOS}}', '<div>DIAGRAMA</div>'), extensions=['tables', 'sane_lists'])
    cuerpo = cuerpo.replace('<div>DIAGRAMA</div>', DIAGRAMA)
    cuerpo = cuerpo.replace('<table>', '<div class="tabla"><table>').replace('</table>', '</table></div>')
    indice = []

    def poner_id(m):
        titulo = re.sub('<[^>]+>', '', m.group(1))
        s = slug(titulo)
        indice.append(f'<a href="#{s}">{html.escape(titulo)}</a>')
        return f'<h2 id="{s}">{m.group(1)}</h2>'

    cuerpo = re.sub(r'<h2>(.*?)</h2>', poner_id, cuerpo)
    cuerpo = re.sub(r'<h3>(.*?)</h3>', lambda m: f'<h3 id="{slug(re.sub("<[^>]+>", "", m.group(1)))}">{m.group(1)}</h3>', cuerpo)
    hoy = datetime.date.today()
    meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    pagina = (PLANTILLA.replace('{indice}', ''.join(indice)).replace('{cuerpo}', cuerpo)
              .replace('{fecha}', f'{hoy.day} de {meses[hoy.month - 1]} de {hoy.year}'))
    DESTINO.write_text(pagina, encoding='utf-8')
    print('Manual generado:', DESTINO.relative_to(RAIZ), f'({len(indice)} secciones)')


if __name__ == '__main__':
    construir()
