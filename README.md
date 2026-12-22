# Vencimientos fiscales · Área financiera

App interna que avisa los vencimientos de declaraciones e informes ante el Ministerio de Hacienda y otras instituciones, los agenda en el calendario de cada responsable y registra quién presentó, cuándo y con qué comprobante.

**Stack:** Google Sheets (datos) + Apps Script (backend, correos, Calendar, Drive) + página web en GitHub Pages. No usa AppSheet ni servidores de pago.

## Qué hace

- **Acceso solo para el equipo registrado.** Se entra con un código de un solo uso enviado al correo (funciona con Gmail, Outlook o cualquier proveedor) o, si se configura, con la cuenta de Google.
- **Roles:**
  - Gerente General, Gerente de Finanzas, Gerente Administrativo, Coordinador(a), Delegado / Sustituto y Auditor / Consulta.
  - Una marca aparte de **Administrador del sistema**.
  - La Coordinadora configura obligaciones, parámetros, feriados y usuarios; el Gerente de Finanzas puede hacerlo pero normalmente consulta.
  - **Permisos editables** por rol desde *Equipo y roles*, para crecer sin tocar el código.
  - Nadie aprueba su propio trabajo.
- **Obligaciones con reglas de vencimiento:**
  - N días hábiles del mes siguiente.
  - Día fijo.
  - Último día hábil.
  - Fechas fijas al año.
  - Fecha única.

  Las fechas se corren solas por fines de semana y por los asuetos del calendario tributario.
- **Catálogo base precargado** (F-07, F-14, F-930, SPU, F-910, F-915, F-987, F-211, F-11, F-455, auditor fiscal, municipales, CNR) y feriados 2026 del Ministerio de Hacienda.
- **Alta individual y carga masiva** con plantilla CSV. La carga muestra una vista previa con errores por fila antes de guardar.
- **Avisos por correo** 5, 2 y 1 día antes y el mismo día (configurable) al responsable, al suplente y a quien los cubra.
- **Invitación de calendario** con recordatorios emergentes: aparecen como notificación en la laptop con Google Calendar u Outlook.
- **Escalamiento automático:** al Coordinador 1 día antes, al Gerente de Finanzas el día del vencimiento y al Gerente General si ya venció.
- **Flujo de revisión opcional** por obligación: Preparada → Revisada → Presentada → Pagada.
- **Delegación temporal** por vacaciones o ausencias.
- **Comprobantes en Drive,** ordenados por año, institución y mes.
  - **Obligatorios por institución** (por omisión DGII y Planilla Única), con excepción por obligación.
  - **Descarga** individual o en ZIP para gerencias, coordinación y auditoría; queda en la bitácora.
- **Lenguaje claro:** cada obligación se explica en una frase con la próxima fecha calculada.
- **Ayuda y manual** dentro de la app, y un manual para compartir (enlace configurable en *Configuración*).
- **Indicadores de cumplimiento:**
  - Porcentaje a tiempo, tarde y vencidas.
  - Anticipación promedio.
  - Desglose por mes, responsable e institución.
- **Bitácora** de todos los cambios. Exportación a CSV.
- **Resumen semanal** cada lunes.

## Manual de uso

El manual está publicado junto con la app en `manual.html` (por ejemplo `https://<usuario>.github.io/<repo>/manual.html`). Se abre sin iniciar sesión, se puede compartir e imprimir o guardar como PDF. Está enlazado desde la pantalla de entrada y desde **Ayuda y manual**.

Para editarlo, cambia `docs/manual.md` y ejecuta `npm run manual` (requiere `pip install markdown`).

## Probarla sin instalar nada

Abre `web/index.html` (o la página publicada) sin configurar `API_URL`: arranca en **modo demostración** con datos de ejemplo en tu navegador. Puedes entrar con cada rol y ver los correos que se enviarían.

## Instalación (unos 25 minutos)

### 0. Que no aparezca el nombre de una persona

Los correos y el calendario usan la cuenta que instala y publica el script (la *cuenta dueña*). Para que el equipo no vea el nombre de esa persona:

- **Correos desde un alias:** pide a TI un alias gratuito (por ejemplo `vencimientos@tuempresa.com`) para la cuenta dueña y agrégalo en Gmail → ⚙️ Configuración → *Cuentas* → *Enviar como*. Luego escríbelo en **Configuración → Los correos salen desde (alias)**. El nombre que se muestra es "Vencimientos · Empresa".
- **Calendario compartido (por omisión):** las fechas van en el calendario **Vencimientos fiscales**. La app lo comparte en modo lectura con cada usuario activo, sin enviar correo, y cada persona lo agrega desde el aviso que ve en *Inicio*. No se envían invitaciones a nombre de nadie.
- **Respuestas:** escribe el correo de la coordinación en **Las respuestas a los avisos llegan a**.

Toda la instalación, la implementación y el menú **📅 Vencimientos** se usan con la cuenta dueña. La primera cuenta que instala queda registrada y la app no deja que otra reinstale ni ejecute la tarea diaria, para evitar avisos duplicados.

### 1. La hoja y el backend

1. Crea una hoja en [sheets.new](https://sheets.new). Ponle de nombre **Vencimientos fiscales**.
2. Abre **Extensiones → Apps Script**.
3. Abre **Configuración del proyecto** (⚙️) y activa **«Mostrar el archivo de manifiesto appsscript.json»**.
4. En **Editor**, crea un archivo por cada `.gs` de la carpeta `apps-script/`, con el mismo nombre: `Reglas`, `Catalogo`, `Nucleo`, `Code`, `Datos`, `Efectos` y `Setup`. Pega el contenido de cada uno.
5. Reemplaza el contenido de `appsscript.json` con el del repositorio y guarda.
6. Recarga la hoja. Aparece el menú **📅 Vencimientos**.
7. Ejecuta **📅 Vencimientos → 1. Instalar / reparar** y acepta los permisos. Esto crea:
   - las hojas de la base de datos;
   - el catálogo base y los feriados;
   - el calendario **"Vencimientos fiscales"** y la carpeta **"Comprobantes"** en Drive;
   - la tarea diaria de las 6:00 a. m.

   Tú quedas como Gerente de Finanzas y Administrador.

### 2. Publicar la API

1. En Apps Script: **Implementar → Nueva implementación → Aplicación web**.
2. Elige **Ejecutar como: Yo** y **Quién tiene acceso: Cualquier usuario**. La app controla el acceso con su lista de usuarios y el código por correo.
3. Copia la URL que termina en `/exec`.

### 3. Publicar la página en GitHub Pages

1. Crea un repositorio y sube esta carpeta.
2. Edita `web/js/config.js` y pega la URL en `API_URL`.
3. En GitHub: **Settings → Pages → Source: GitHub Actions**. Cada `push` a `main` corre las pruebas y publica `web/`.
4. En la hoja **Config**, pon la dirección de la página en `URL_APP` y, si la cuenta dueña no es la de quien administra, el correo de la coordinación en `CORREO_RESPUESTA`. Se usa para el botón "Abrir la app" de los correos.

### 4. Arranque

1. En la app, entra a **Equipo y roles** y da de alta a cada persona con su rol.
2. En **Obligaciones**:
   - revisa el catálogo;
   - confirma las marcadas **Verificar** con el contador o el auditor fiscal;
   - desactiva las que no apliquen;
   - asigna responsable y suplente a cada una.
3. Pulsa **Generar año** para crear los vencimientos. Las fechas ya pasadas se omiten.
4. Agrega lo propio con **Carga masiva**: la plantilla está en `plantillas/` y también se descarga desde la app.

### Inicio con Google (opcional)

Crea un ID de cliente OAuth de tipo *Aplicación web* en Google Cloud, con la dirección de tu página como origen autorizado. Pégalo en el menú **📅 Vencimientos → Configurar inicio con Google** y en `GOOGLE_CLIENT_ID` de `web/js/config.js`.

## Cómo encaja

```
web/                    ← página (GitHub Pages)
  js/config.js          ← lo único que editas: URL de la API
  js/reglas.js          ← fechas, días hábiles, roles, plantilla, indicadores   ┐ archivos compartidos:
  js/catalogo.js        ← catálogo base y feriados                              │ los mismos en el navegador,
  js/nucleo.js          ← todas las acciones, alertas y escalamiento            ┘ en Apps Script y en las pruebas
  js/api.js             ← conexión con Apps Script (o modo demostración)
  js/app.js             ← interfaz
apps-script/            ← backend: Code (API y acceso), Datos (Sheets), Efectos (Gmail, Calendar, Drive), Setup (menú e instalación)
tests/                  ← pruebas de reglas, roles, flujo, alertas y un simulador de Apps Script
plantillas/             ← plantilla CSV de carga masiva
```

Si cambias `reglas.js`, `catalogo.js` o `nucleo.js`, ejecuta `npm run sync` para copiarlos a `apps-script/`. Luego corre `npm test`: la prueba "archivos sincronizados" avisa si quedaron distintos.

## Límites a tener en cuenta

- Una cuenta Gmail gratuita envía hasta unos **100 destinatarios al día**; Workspace, unos 1,500. Para un área de finanzas alcanza de sobra.
- Los eventos de calendario se crean con **60 días de anticipación** (configurable) para no saturar los calendarios.
- Los plazos marcados **Verificar** y los feriados de 2027 son provisionales. Confírmalos cuando Hacienda publique el Calendario Tributario 2027.
- Las fechas del catálogo base salen del [Calendario Tributario 2026 del Ministerio de Hacienda](https://www.mh.gob.sv/wp-content/uploads/2025/12/Calendario-Tributario-2026.pdf). Pueden cambiar si la Asamblea Legislativa modifica los plazos.

---
Desarrollado por el **Departamento de Ingeniería** · MCL Logística · *Integra · Optimiza · Crece*
