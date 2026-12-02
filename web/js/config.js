/**
 * Lo único que hay que editar para conectar la página con el backend.
 *
 * API_URL: URL de la aplicación web de Apps Script (termina en /exec).
 *          Si se deja vacía, la página funciona en MODO DEMOSTRACIÓN con datos de ejemplo
 *          guardados solo en este navegador.
 * GOOGLE_CLIENT_ID: opcional, para el botón "Entrar con Google". Si se deja vacío,
 *          se entra con un código enviado al correo.
 */
window.CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxb_1CrFkjSaSp-QROiUxHevn1L6M2tjbjmHceOh8sm1n6sQDcJZViMhBR2tpFaL9ww/exec',
  GOOGLE_CLIENT_ID: ''
};
