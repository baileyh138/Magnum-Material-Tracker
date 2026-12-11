(function () {
  'use strict';

  const LOW_PCT = 0.2;
  const LOG_LIMIT = 300;
  const $ = (s, r) => (r || document).querySelector(s);
  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

  const KIND = {
    issue: { label: 'Issued', cls: 'k-issue' },
    receive: { label: 'Received', cls: 'k-receive' },
    adjust: { label: 'Corrected', cls: 'k-adjust' },
    add: { label: 'Added', cls: 'k-add' },
    remove: { label: 'Removed', cls: 'k-remove' },
    note: { label: 'Note', cls: 'k-note' }
  };

  const S = {
    db: null, user: null, downloads: null, uid: null,
    token: '', me: null, rev: 0, misses: 0, gate: false,
    requests: new Map(), plan: new Map(), lines: new Map(), people: [], catalog: [], users: [], usersSeen: false, usersLoading: false, usersErr: '',
    reqStatus: 'all', reqRange: '14', reqWeek: '', reqConfirm: null, planOpen: new Set(),
    canWrite: false, canWriteKnown: true,
    items: new Map(), itemsSeen: false, itemsLoaded: false, itemsFresh: false, pendingCode: '',
    log: [], logSeen: false,
    site: null, banner: '',
    q: '', type: '', section: '', status: 'all', noCode: false, sort: 'name', dir: 1,
    logQ: '', logKind: '', view: 'inventory'
  };
  const T = { id: null, kind: 'issue' };   // open issue / receive dialog
  const E = { id: null, moveFrom: null, clashId: null, label: null, codeOnly: false, made: false };   // open add / edit dialog (null id = add)
  const Q = { mode: 'lookup', run: 0, code: '', confirmId: null };      // scan dialog
  const CARDS = window.matchMedia('(max-width: 1179px)');
  const TOUCH = window.matchMedia('(pointer: coarse)');
  const MAX_CODE = 300;

  /* ---------- language: English or Spanish ---------- */

  // Spanish for the interface text, keyed by the English. Material names, types and sections stay as they are in the data.
  const ES = {
    'Material inventory': 'Inventario de material',
    'Inventory': 'Inventario',
    'Activity': 'Actividad',
    'Views': 'Vistas',
    'Main': 'Principal',
    'View only': 'Solo lectura',
    'Scan': 'Escanear',
    'Export': 'Exportar',
    'Inventory as CSV': 'Inventario en CSV',
    'Activity as CSV': 'Actividad en CSV',
    'Filter by stock status': 'Filtrar por estado de existencias',
    'Filter by material type': 'Filtrar por tipo de material',
    'All materials': 'Todos los materiales',
    'All': 'Todos',
    'In stock': 'En stock',
    'Running low': 'Por agotarse',
    'Low': 'Bajo',
    'Out of stock': 'Agotado',
    'Out': 'Agotado',
    'Search materials': 'Buscar materiales',
    'Search material, type or section': 'Buscar material, tipo o sección',
    'Add material': 'Agregar material',
    'Add': 'Agregar',
    'Section': 'Sección',
    'All sections': 'Todas las secciones',
    'No section': 'Sin sección',
    'Section {0}': 'Sección {0}',
    'Sort by': 'Ordenar por',
    'Name A to Z': 'Nombre, de la A a la Z',
    'Least remaining first': 'Menos restante primero',
    'Most available first': 'Más disponible primero',
    'Received': 'Recibido',
    'Used': 'Usado',
    'Available': 'Disponible',
    'Remaining': 'Restante',
    'None': 'Ninguna',
    'All types': 'Todos los tipos',
    'No type': 'Sin tipo',
    'No QR code': 'Sin código QR',
    'Has a QR code': 'Tiene código QR',
    'Unnamed material': 'Material sin nombre',
    'Issue': 'Entregar',
    'Receive': 'Recibir',
    'Edit': 'Editar',
    'Loading the inventory': 'Cargando el inventario',
    'Counts appear here in a moment.': 'Las cantidades aparecen aquí en un momento.',
    'No materials yet': 'Todavía no hay materiales',
    'Add the first material to start tracking the yard.': 'Agrega el primer material para empezar a llevar el control del patio.',
    'Nothing has been added to this inventory.': 'No se ha agregado nada a este inventario.',
    'No materials match': 'Ningún material coincide',
    'Try a different search or clear the filters.': 'Prueba otra búsqueda o quita los filtros.',
    'Clear filters': 'Quitar filtros',
    'Showing {0} of {1} materials.': 'Mostrando {0} de {1} materiales.',
    '{0} materials.': '{0} materiales.',
    ' Last change {0}.': ' Último cambio: {0}',
    'Search activity': 'Buscar actividad',
    'Search material, person, ticket or note': 'Buscar material, persona, ticket o nota',
    'Kind of activity': 'Tipo de actividad',
    'All activity': 'Toda la actividad',
    'Issued': 'Entregado',
    'Corrected': 'Corregido',
    'Added': 'Agregado',
    'Removed': 'Eliminado',
    'Note': 'Nota',
    'Unknown material': 'Material desconocido',
    'Undo': 'Deshacer',
    'From {0}': 'De {0}',
    'To {0}': 'Para {0}',
    'Logged by {0}': 'Registrado por {0}',
    'you': 'ti',
    'Loading activity': 'Cargando la actividad',
    'No activity matches': 'Ninguna actividad coincide',
    'No activity yet': 'Todavía no hay actividad',
    'Try a different search.': 'Prueba otra búsqueda.',
    'Issues, deliveries and count corrections show up here.': 'Aquí aparecen las entregas, las recepciones y las correcciones de conteo.',
    'Showing {0} of {1} entries.': 'Mostrando {0} de {1} registros.',
    '{0} entry.': '{0} registro.',
    '{0} entries.': '{0} registros.',
    ' Only the latest {0} are listed.': ' Solo se muestran los {0} más recientes.',
    'Starting counts': 'Conteo inicial',
    'Loaded from the inventory workbook, counts as of 12/09/2026.': 'Cargado desde el libro de inventario, cantidades al 12/09/2026.',
    'Issue material': 'Entregar material',
    'Receive material': 'Recibir material',
    'Quantity': 'Cantidad',
    'Quantity ({0})': 'Cantidad ({0})',
    'One less': 'Uno menos',
    'One more': 'Uno más',
    'Date': 'Fecha',
    'Issued to': 'Entregado a',
    'Supplier': 'Proveedor',
    'Ticket or PO number': 'Número de ticket u orden de compra',
    'Cancel': 'Cancelar',
    'On record now: ': 'En registro ahora: ',
    ' That is {0} more than is on record.': ' Son {0} más de lo que hay en registro.',
    ' After this: ': ' Después de esto: ',
    'This material is no longer in the inventory.': 'Este material ya no está en el inventario.',
    'Enter a quantity greater than zero.': 'Escribe una cantidad mayor que cero.',
    'Pick the date this happened.': 'Elige la fecha en que pasó.',
    'Issued {0} {1} of {2}.': 'Se entregaron {0} {1} de {2}.',
    'Received {0} {1} of {2}.': 'Se recibieron {0} {1} de {2}.',
    'This material was removed from the inventory.': 'Este material fue eliminado del inventario.',
    'Only {0} {1} on record. Receive material or correct the count first.': 'Solo hay {0} {1} en registro. Recibe material o corrige el conteo primero.',
    'The count was saved, but the activity entry could not be written.': 'El conteo se guardó, pero no se pudo escribir el registro de actividad.',
    'This delivery can\'t be undone because some of it has already been issued.': 'Esta recepción no se puede deshacer porque parte ya se entregó.',
    'Undone. {0} is back to its earlier count.': 'Deshecho. {0} volvió a su conteo anterior.',
    'The material': 'El material',
    'the material': 'el material',
    'another material': 'otro material',
    'This material': 'Este material',
    'Edit material': 'Editar material',
    'Type': 'Tipo',
    'Unit or packaging': 'Unidad o empaque',
    'Low stock alert level': 'Nivel de alerta de stock bajo',
    'Automatic at 20%': 'Automático al 20%',
    'Quantity received': 'Cantidad recibida',
    'Quantity on hand now': 'Cantidad disponible ahora',
    'Quantity used': 'Cantidad usada',
    'Reason for a count correction': 'Motivo de la corrección del conteo',
    'QR code': 'Código QR',
    'None assigned': 'Sin asignar',
    'New code': 'Código nuevo',
    'QR label for this material': 'Etiqueta QR de este material',
    'Save label': 'Guardar etiqueta',
    'Move it here': 'Moverlo aquí',
    'Leave it there': 'Dejarlo allá',
    'Delete this material? Its past activity stays in the log.': '¿Eliminar este material? Su actividad anterior se queda en el registro.',
    'Delete material': 'Eliminar material',
    'Keep it': 'Conservarlo',
    'View activity': 'Ver actividad',
    'Delete': 'Eliminar',
    'Save': 'Guardar',
    'Give the material a name.': 'Ponle un nombre al material.',
    'Quantities must be zero or more.': 'Las cantidades deben ser cero o más.',
    'Used can\'t be more than received.': 'Lo usado no puede ser más que lo recibido.',
    'The alert level must be zero or more.': 'El nivel de alerta debe ser cero o más.',
    'That QR code text is too long. Keep it under {0} characters.': 'El texto del código QR es demasiado largo. Usa menos de {0} caracteres.',
    'This QR code is already on {0}. Move it to this material?': 'Este código QR ya está en {0}. ¿Moverlo a este material?',
    'Added {0}.': 'Se agregó {0}.',
    'Saved {0}.': 'Se guardó {0}.',
    'Deleted {0}.': 'Se eliminó {0}.',
    'Received changed from {0} to {1}': 'Recibido cambió de {0} a {1}',
    'Used changed from {0} to {1}': 'Usado cambió de {0} a {1}',
    'QR code saved.': 'Código QR guardado.',
    'Scan a QR code': 'Escanear un código QR',
    'Scan a code for this material': 'Escanear un código para este material',
    'Take photo': 'Tomar foto',
    'Choose a photo': 'Elegir una foto',
    'Or type the code': 'O escribe el código',
    'Look up': 'Buscar',
    'Reading the code': 'Leyendo el código',
    'Code': 'Código',
    'Find the material this code belongs to': 'Busca el material al que pertenece este código',
    'Search for the material': 'Buscar el material',
    'Add a new material with this code': 'Agregar un material nuevo con este código',
    'Scan another': 'Escanear otro',
    'Close': 'Cerrar',
    'That photo could not be opened. Try taking it again.': 'No se pudo abrir esa foto. Intenta tomarla de nuevo.',
    'The code reader did not load. Check the connection, reload the page, or type the code instead.': 'El lector de códigos no cargó. Revisa la conexión, vuelve a cargar la página o escribe el código.',
    'That photo could not be read. Try taking it again.': 'No se pudo leer esa foto. Intenta tomarla de nuevo.',
    'No QR code found in that photo. Move closer so the code fills most of the frame, hold steady, and try again.': 'No se encontró un código QR en esa foto. Acércate para que el código llene casi todo el cuadro, mantén firme el teléfono e intenta de nuevo.',
    'Type the code first.': 'Escribe el código primero.',
    'That code holds more text than a material tag can use.': 'Ese código tiene más texto del que puede usar una etiqueta de material.',
    'That material is no longer in the inventory.': 'Ese material ya no está en el inventario.',
    'Material found': 'Material encontrado',
    '{0} available': '{0} disponibles',
    'This code is not on a material yet.': 'Este código todavía no está en ningún material.',
    'Replace code': 'Reemplazar código',
    '{0} already has a QR code. Replace it with this one?': '{0} ya tiene un código QR. ¿Reemplazarlo con este?',
    'Already has a QR code': 'Ya tiene código QR',
    'No materials match that search.': 'Ningún material coincide con esa búsqueda.',
    'Showing {0} of {1}.': 'Mostrando {0} de {1}.',
    'That code was just put on {0}.': 'Ese código se acaba de poner en {0}.',
    'QR code assigned to {0}.': 'Código QR asignado a {0}.',
    'SECTION {0}': 'SECCIÓN {0}',
    'The label could not be made.': 'No se pudo hacer la etiqueta.',
    'The label could not be saved from this view.': 'No se pudo guardar la etiqueta desde esta vista.',
    'The file could not be saved from this view.': 'No se pudo guardar el archivo desde esta vista.',
    'This was not saved. Your access to this inventory looks like view only. Ask the owner for Contributor access.': 'Esto no se guardó. Parece que tu acceso a este inventario es de solo lectura. Pide al dueño acceso de Colaborador (Contributor).',
    'The inventory database is full. Ask the owner to clear out old activity.': 'La base de datos del inventario está llena. Pide al dueño que borre actividad antigua.',
    'Too many changes at once. Wait a moment and try again.': 'Demasiados cambios a la vez. Espera un momento e intenta de nuevo.',
    'This view lost access to the inventory. Reload the page.': 'Esta vista perdió el acceso al inventario. Vuelve a cargar la página.',
    'Could not reach the inventory. Check the connection and try again.': 'No se pudo conectar con el inventario. Revisa la conexión e intenta de nuevo.',
    'These counts may be out of date. Still trying to reach the inventory.': 'Estas cantidades pueden estar desactualizadas. Seguimos intentando conectar con el inventario.',
    'The inventory can\'t be reached yet. Still trying.': 'Todavía no se puede conectar con el inventario. Seguimos intentando.',
    'The shared inventory is not available in this view. Open the published page to see and change the counts.': 'El inventario compartido no está disponible en esta vista. Abre la página publicada para ver y cambiar las cantidades.',
    'The shared inventory is not available in this view. Sign in to see and change the counts.': 'El inventario compartido no está disponible en esta vista. Inicia sesión para ver y cambiar las cantidades.',
    'Could not reach the inventory. Reload the page to try again.': 'No se pudo conectar con el inventario. Vuelve a cargar la página para intentar de nuevo.',
    'UNITS': 'UNIDADES',
    'BOXES': 'CAJAS',
    'FT': 'PIES'
  };

  /* ---------- Spanish for sign-in, requests and settings ---------- */

  const ES_MORE = {
    'Sign in': 'Iniciar sesión', 'Create the admin account': 'Crear la cuenta de administrador', 'Create account': 'Crear cuenta',
    'Your name': 'Tu nombre', 'Username': 'Usuario', 'Password': 'Contraseña',
    'That username and password don\'t match.': 'El usuario y la contraseña no coinciden.',
    'Too many wrong tries. Wait 15 minutes and try again.': 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.',
    'Usernames are 3 to 30 letters or numbers, with no spaces.': 'El usuario debe tener de 3 a 30 letras o números, sin espacios.',
    'Passwords need at least 8 characters.': 'La contraseña necesita al menos 8 caracteres.',
    'Enter a name.': 'Escribe un nombre.', 'Enter your username.': 'Escribe tu usuario.', 'Enter your password.': 'Escribe tu contraseña.',
    'An admin account already exists. Sign in.': 'Ya existe una cuenta de administrador. Inicia sesión.',
    'The database is not set up yet. Run database-setup.sql in Supabase.': 'La base de datos aún no está configurada. Ejecuta database-setup.sql en Supabase.',
    'The database key in config.js was not accepted.': 'La clave de la base de datos en config.js no fue aceptada.',
    'This app is not connected to its database yet.': 'Esta aplicación aún no está conectada a su base de datos.',
    'Your sign-in ended. Sign in again.': 'Tu sesión terminó. Inicia sesión de nuevo.',
    'You don\'t have permission to do that.': 'No tienes permiso para hacer eso.',
    'This was already removed.': 'Esto ya fue eliminado.',
    'Something in this form was not accepted. Check it and try again.': 'Algo en este formulario no fue aceptado. Revísalo e inténtalo de nuevo.',
    'That QR code was just put on another material.': 'Ese código QR se acaba de poner en otro material.',
    'The database turned this down. Try again, and tell the admin if it keeps happening.': 'La base de datos rechazó esto. Inténtalo de nuevo y avisa al administrador si sigue pasando.',
    'Could not reach the inventory. Check the connection and try again.': 'No se pudo conectar con el inventario. Revisa la conexión e inténtalo de nuevo.',
    'Requests': 'Solicitudes', 'Settings': 'Ajustes', 'Request': 'Solicitar', 'Request material': 'Solicitar material',
    'All requests': 'Todas las solicitudes', 'All': 'Todos', 'Not ordered': 'Sin pedir', 'Ordered': 'Pedido', 'Received': 'Recibido',
    'Filter by request status': 'Filtrar por estado de la solicitud', 'Dates': 'Fechas', 'Next 2 weeks': 'Próximas 2 semanas', 'All dates': 'Todas las fechas',
    'Edit request': 'Editar solicitud', 'Send request': 'Enviar solicitud', 'Needed by': 'Se necesita para el',
    'Where it goes or other notes': 'Dónde va u otras notas',
    'In the yard now: {0} {1}': 'En el patio ahora: {0} {1}', 'In the yard: {0} {1}': 'En el patio: {0} {1}',
    'Requested by {0}': 'Solicitado por {0}', 'Needed {0}': 'Para el {0}', 'PO {0}': 'OC {0}', 'Expected {0}': 'Llega el {0}',
    'Past due': 'Atrasado', 'Today, {0}': 'Hoy, {0}', 'Earlier': 'Anteriores',
    'Mark ordered': 'Marcar como pedido', 'Mark received': 'Marcar como recibido', 'Reopen': 'Reabrir',
    'Cancel request': 'Cancelar solicitud', 'Cancel this request?': '¿Cancelar esta solicitud?', 'Keep it': 'Conservar',
    'PO number': 'Número de orden de compra', 'Expected on site': 'Fecha esperada en obra',
    'Loading requests': 'Cargando solicitudes', 'No requests yet': 'Aún no hay solicitudes', 'No requests match': 'Ninguna solicitud coincide',
    '{0} requests.': '{0} solicitudes.', '{0} request.': '{0} solicitud.', 'Showing {0} of {1} requests.': 'Mostrando {0} de {1} solicitudes.',
    'Request sent.': 'Solicitud enviada.', 'Request saved.': 'Solicitud guardada.', 'Marked ordered.': 'Marcado como pedido.',
    'Marked received.': 'Marcado como recibido.', 'Back to not ordered.': 'De vuelta a sin pedir.', 'Request cancelled.': 'Solicitud cancelada.',
    'Name the material you need.': 'Escribe el material que necesitas.', 'Pick the date you need it by.': 'Elige la fecha para la que lo necesitas.',
    'Account': 'Cuenta', 'Change password': 'Cambiar contraseña', 'Sign out': 'Cerrar sesión', 'Language': 'Idioma',
    'Export': 'Exportar', 'Requests as CSV': 'Solicitudes en CSV', 'Job name': 'Nombre de la obra', 'Save': 'Guardar', 'Saved.': 'Guardado.',
    'Users': 'Usuarios', 'Add user': 'Agregar usuario', 'Edit user': 'Editar usuario', 'Name': 'Nombre', 'Role': 'Rol', 'Permissions': 'Permisos',
    'Can sign in': 'Puede iniciar sesión', 'Admin': 'Administrador', 'Material manager': 'Encargado de material',
    'General foreman': 'Capataz general', 'Foreman': 'Capataz', 'Other': 'Otro',
    'See inventory': 'Ver el inventario', 'Issue, receive and edit materials': 'Entregar, recibir y editar materiales',
    'See activity': 'Ver la actividad', 'See all requests': 'Ver todas las solicitudes',
    'Mark requests ordered and received': 'Marcar solicitudes como pedidas y recibidas',
    'Off': 'Desactivado', 'Locked': 'Bloqueado', 'Edit': 'Editar', 'Cancel': 'Cancelar',
    'New password': 'Contraseña nueva', 'Current password': 'Contraseña actual', 'Password changed.': 'Contraseña cambiada.',
    'That is not your current password.': 'Esa no es tu contraseña actual.',
    'That username is already taken.': 'Ese usuario ya está en uso.',
    'There has to be at least one admin who can sign in.': 'Debe haber al menos un administrador que pueda iniciar sesión.',
    'Loading users': 'Cargando usuarios', 'The file could not be saved from this view.': 'No se pudo guardar el archivo desde esta vista.',
    'Two-week look-ahead': 'Programa de dos semanas', 'Previous week': 'Semana anterior', 'Next week': 'Semana siguiente',
    'Week {0}': 'Semana {0}', 'Week': 'Semana', 'Week saved.': 'Semana guardada.',
    'Work planned / location': 'Trabajo planeado / ubicación', 'Manpower needed': 'Personal necesario',
    'Materials needed': 'Materiales necesarios', 'Equipment needed': 'Equipo necesario',
    'Material': 'Material', 'Equipment': 'Equipo', 'New request': 'Nueva solicitud',
    'Name the equipment you need.': 'Escribe el equipo que necesitas.',
    'Inventory as Excel': 'Inventario en Excel', 'Look-ahead as Excel': 'Programa de dos semanas en Excel',
    'Job': 'Obra', 'Job number': 'Número de obra',
    'Look-ahead': 'Programa', 'Loading the look-ahead': 'Cargando el programa',
    'Short {0}': 'Faltan {0}', '{0} short': '{0} faltantes',
    'Duplicate': 'Duplicado', 'Send anyway': 'Enviar de todos modos', 'Already ordered: {0}.': 'Ya está pedido: {0}.',
    'Already ordered: {0}, asked for by {1}.': 'Ya está pedido: {0}, solicitado por {1}.',
    'Already requested: {0}, by {1}. Not ordered yet.': 'Ya está solicitado: {0}, por {1}. Aún sin pedir.',
    'Yard material': 'Material del patio', 'Pick a yard material from the list.': 'Elige un material del patio de la lista.',
    'New line': 'Línea nueva', 'Edit line': 'Editar línea', 'Save and add another': 'Guardar y agregar otra',
    'Line added.': 'Línea agregada.', 'Line saved.': 'Línea guardada.', 'Line deleted.': 'Línea eliminada.',
    'Add': 'Agregar', 'Delete': 'Eliminar', 'Quantity': 'Cantidad', 'Unit or packaging': 'Unidad o empaque',
    'Request emails': 'Correos de solicitudes', 'Email address': 'Correo electrónico', 'Send from': 'Enviar desde',
    'Send test email': 'Enviar correo de prueba', 'Remove': 'Quitar', 'Drafts': 'Borradores', 'Automatic': 'Automático', 'Email': 'Correo',
    'Last email failed': 'Falló el último correo', 'That is not an email address.': 'Eso no es un correo electrónico.',
    'Email is not set up yet.': 'El correo aún no está configurado.',
    'Too many test emails. Try again in a few minutes.': 'Demasiados correos de prueba. Inténtalo de nuevo en unos minutos.',
    'Test email sent.': 'Correo de prueba enviado.', 'The mail service did not accept it: {0}': 'El servicio de correo no lo aceptó: {0}',
    'No answer from the mail service yet.': 'El servicio de correo aún no responde.',
    'Add an email address first.': 'Primero agrega un correo electrónico.',
    'Enter the address to send from.': 'Escribe la dirección desde la que se envía.'
  };
  for (const k of Object.keys(ES_MORE)) if (!Object.prototype.hasOwnProperty.call(ES, k)) ES[k] = ES_MORE[k];

  let LANG = /^es/i.test(navigator.language || '') ? 'es' : 'en';
  try { const saved = localStorage.getItem('mm-lang'); if (saved === 'es' || saved === 'en') LANG = saved; } catch (e) { /* no saved choice */ }
  function tr(s) { return LANG === 'es' && typeof s === 'string' && Object.prototype.hasOwnProperty.call(ES, s) ? ES[s] : s; }
  function trf(s) { const a = arguments; return String(tr(s)).replace(/\{(\d)\}/g, (m, i) => String(a[Number(i) + 1])); }
  function locale() { return LANG === 'es' ? 'es-US' : 'en-US'; }

  // Text that is written in the page itself is remembered once in English, then shown in the chosen language.
  const STATIC_TEXT = [], STATIC_ATTR = [];
  (function () {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = walker.nextNode())) {
      const p = n.parentElement;
      if (!p || p.closest('script, style, #lang-btn, #gate-lang, #lang-seg')) continue;
      const en = n.nodeValue.trim();
      if (en && Object.prototype.hasOwnProperty.call(ES, en)) STATIC_TEXT.push([n, n.nodeValue, en]);
    }
    for (const node of document.body.querySelectorAll('[placeholder], [aria-label], [alt], [title]')) {
      for (const a of ['placeholder', 'aria-label', 'alt', 'title']) {
        const en = node.getAttribute(a);
        if (en && Object.prototype.hasOwnProperty.call(ES, en)) STATIC_ATTR.push([node, a, en]);
      }
    }
  })();
  function applyLang() {
    document.documentElement.lang = LANG;
    for (const x of STATIC_TEXT) x[0].nodeValue = x[1].replace(x[2], () => tr(x[2]));
    for (const x of STATIC_ATTR) x[0].setAttribute(x[1], tr(x[2]));
    const b = $('#lang-btn'), other = LANG === 'es' ? 'en' : 'es';
    b.lang = other;
    b.replaceChildren(
      el('span', { class: 'lf', text: other === 'es' ? 'Español' : 'English' }),
      el('span', { class: 'ls', text: other.toUpperCase() })
    );
  }
  applyLang();

  /* ---------- QR codes: a code in the page address ---------- */

  // A label's QR holds the code alone. Labels made on 2026-12-10 held this page's address with the code after the #
  // (a phone's camera then opened the Claude app instead of this page, so that was dropped). That form is still read:
  // by the Scan button, and from the address when the page is opened with a code after the #.
  const LINK_CODE = /^[A-Za-z0-9][A-Za-z0-9-]{2,63}$/;
  const NOT_CODES = ['inventory', 'activity', 'requests', 'plan', 'settings', 'sidebar', 'customize', 'upgrade', 'downloads'];
  function linkable(code) { return LINK_CODE.test(code) && NOT_CODES.indexOf(code.toLowerCase()) < 0 && !/^comment-/i.test(code); }
  function codeInHash() {
    let h = '';
    try { h = decodeURIComponent(String(location.hash || '').slice(1)); } catch (e) { return ''; }
    return linkable(h) ? h : '';
  }

  /* ---------- opening splash ---------- */

  const splash = $('#splash');
  const splashAt = Date.now();
  let splashEnding = false;
  function endSplash() {
    if (splashEnding || !splash) return;
    splashEnding = true;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = Math.max(0, (calm ? 500 : 1500) - (Date.now() - splashAt));     // long enough to see the mark light up
    setTimeout(() => { if (splash.isConnected) splash.classList.add('done'); openPending(); }, wait);
  }
  // Opened with a code after the # in the address: show that material.
  function openPending() {
    if (!S.pendingCode || !S.itemsFresh || !S.db) return;
    if (splash && splash.isConnected && !splash.classList.contains('done')) return;
    if (document.querySelector('dialog[open]')) return;
    const code = S.pendingCode;
    S.pendingCode = '';
    try { location.hash = S.view; } catch (e) { /* hash is a convenience */ }
    openScan('lookup', true);
    gotCode(code);
  }
  // Keeps the splash the size of what the phone is showing, so the corner art is never below the edge of the screen.
  // A page saved to an iPhone home screen can be told it is taller than the screen, and a keyboard or a browser bar
  // can cover the bottom of it, so the smallest of the heights the phone reports is the one to trust.
  function fitSplash() {
    const f = splash && splash.querySelector('.splash-frame'), vv = window.visualViewport;
    if (!f || (vv && Math.abs(vv.scale - 1) > 0.01)) return;
    const hs = [vv ? vv.height : 0, window.innerHeight, document.documentElement.clientHeight].filter(h => h > 0);
    if (!hs.length) return;
    f.style.top = (vv ? vv.offsetTop : 0) + 'px';
    f.style.height = Math.min.apply(null, hs) + 'px';
  }
  if (splash) {
    fitSplash();
    window.addEventListener('resize', fitSplash);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitSplash);
    splash.addEventListener('animationend', ev => {
      if (ev.target !== splash || (ev.animationName !== 'splash-out' && ev.animationName !== 'splash-leave')) return;
      splash.remove();
      window.removeEventListener('resize', fitSplash);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', fitSplash);
    });
  }

  /* ---------- small helpers ---------- */

  function el(tag, attrs, kids) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'text') n.textContent = tr(v);
        else if (k === 'title' || k === 'aria-label' || k === 'data-label' || k === 'alt') n.setAttribute(k, String(tr(v)));
        else n.setAttribute(k, v === true ? '' : String(v));
      }
    }
    if (kids != null) {
      for (const c of [].concat(kids)) {
        if (c == null || c === false) continue;
        n.append(c.nodeType ? c : document.createTextNode(String(tr(c))));
      }
    }
    return n;
  }
  function num(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
  function round4(n) { return Math.round(n * 1e4) / 1e4; }
  function fmt(n) { return num(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function avail(it) { return Math.max(round4(num(it.received) - num(it.used)), 0); }
  function pct(it) { const r = num(it.received); return r > 0 ? Math.min(avail(it) / r, 1) : null; }
  function statusOf(it) {
    const a = avail(it);
    if (a <= 0) return 'out';
    const min = num(it.min);
    if (min > 0) return a <= min ? 'low' : 'ok';
    const p = pct(it);
    return p != null && p <= LOW_PCT ? 'low' : 'ok';
  }
  function up(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' ').toUpperCase(); }
  function clean(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' '); }
  function parseQty(s) { const t = String(s).trim(); if (t === '') return NaN; const n = Number(t); return Number.isFinite(n) ? round4(n) : NaN; }
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const opts = { month: 'short', day: 'numeric' };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
    return d.toLocaleDateString(locale(), opts);
  }
  function isoOf(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtTime(ms) { return ms ? new Date(ms).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' }) : ''; }
  function fmtStamp(ms) { return fmtDay(isoOf(ms)) + ', ' + fmtTime(ms); }
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function userErr(m) { const e = new Error(m); e.userMessage = m; return e; }

  function explain(e) {
    if (e && e.userMessage) return e.userMessage;
    const code = e && e.code;
    if (code === 'auth') return 'Your sign-in ended. Sign in again.';
    if (code === 'forbidden') return 'You don\'t have permission to do that.';
    if (code === 'gone') return 'This was already removed.';
    if (code === 'bad_input') return 'Something in this form was not accepted. Check it and try again.';
    if (code === 'code_taken') return 'That QR code was just put on another material.';
    if (code === 'undo_used') return 'This delivery can\'t be undone because some of it has already been issued.';
    if (code === 'bad_login') return 'That username and password don\'t match.';
    if (code === 'locked') return 'Too many wrong tries. Wait 15 minutes and try again.';
    if (code === 'bad_username') return 'Usernames are 3 to 30 letters or numbers, with no spaces.';
    if (code === 'bad_password') return 'Passwords need at least 8 characters.';
    if (code === 'bad_name') return 'Enter a name.';
    if (code === 'username_taken') return 'That username is already taken.';
    if (code === 'last_admin') return 'There has to be at least one admin who can sign in.';
    if (code === 'setup_done') return 'An admin account already exists. Sign in.';
    if (code === 'no_setup') return 'The database is not set up yet. Run database-setup.sql in Supabase.';
    if (code === 'bad_email') return 'That is not an email address.';
    if (code === 'mail_off') return 'Email is not set up yet.';
    if (code === 'slow_down') return 'Too many test emails. Try again in a few minutes.';
    if (code === 'bad_key') return 'The database key in config.js was not accepted.';
    if (code === 'server') return 'The database turned this down. Try again, and tell the admin if it keeps happening.';
    return 'Could not reach the inventory. Check the connection and try again.';
  }

  let toastTimer = 0;
  function toast(msg) {
    const box = $('#toast');
    box.textContent = tr(msg);
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 4500);
  }

  function openDialog(d) {
    if (d.open) return;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }
  function closeDialog(d) {
    if (typeof d.close === 'function') d.close(); else d.removeAttribute('open');
  }
  function showErr(node, msg) { node.textContent = tr(msg); node.hidden = !msg; }
  function busy(form, on) {
    for (const b of form.querySelectorAll('button')) b.disabled = on;
  }

  /* ---------- data: the server ---------- */

  // Every read and write goes through the mm_* database functions (see database-setup.sql).
  // The server checks the session and decides what this person may see and do; hiding a button here is only for tidiness.
  const CFG = window.MM_CONFIG || {};
  const TOKEN_KEY = 'mm-session', ME_KEY = 'mm-me';
  const POLL_MS = 12000;

  let renderQueued = false;
  function schedule() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; render(); });
  }

  function configured() {
    if (typeof CFG.transport === 'function') return true;
    return /^https:\/\/[a-z0-9.-]+$/i.test(String(CFG.url || '').replace(/\/+$/, '')) && typeof CFG.key === 'string' && CFG.key.length > 20;
  }
  function failure(code, message) { const e = new Error(message || code); e.code = code; return e; }
  async function rpcRaw(fn, args) {
    if (typeof CFG.transport === 'function') return CFG.transport(fn, args);
    const base = String(CFG.url).replace(/\/+$/, '');
    // The Data API takes the project key in the apikey header. The older anon key is a signed token and also goes in Authorization.
    const headers = { apikey: CFG.key, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(CFG.key)) headers.Authorization = 'Bearer ' + CFG.key;
    let res, msg = '';
    try {
      res = await fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers, body: JSON.stringify(args), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
    } catch (e) {
      throw failure('unavailable', String(e && e.message || e));
    }
    const status = res.status;
    if (res.ok) return res.json();
    try { msg = String((await res.json()).message || ''); } catch (e) { /* no detail to read */ }
    if (status === 401 || status === 403) throw failure('bad_key', msg);
    if (status === 404) throw failure('no_setup', msg);
    if (status >= 400 && status < 500) throw failure('server', msg);
    throw failure('unavailable', msg);
  }
  async function rpc(fn, args) {
    let out;
    try {
      out = await Promise.race([rpcRaw(fn, args || {}), new Promise((res, rej) => setTimeout(() => rej(failure('unavailable', 'timeout')), 20000))]);
    } catch (e) {
      if (!e || !e.code) throw failure('unavailable', String(e && e.message || e));
      throw e;
    }
    if (out && typeof out === 'object' && typeof out.error === 'string') {
      const e = failure(out.error);
      e.info = out;
      // Only the session that asked is ended: a late answer for an earlier sign-in must not touch the current one.
      if (out.error === 'auth' && S.token && args && args.p_token === S.token) signedOut('Your sign-in ended. Sign in again.');
      throw e;
    }
    return out;
  }
  function call(fn, args) { return rpc(fn, Object.assign({ p_token: S.token }, args || {})); }

  function can(p) { return !!S.me && (S.me.role === 'admin' || (S.me.perms || []).indexOf(p) >= 0); }
  function isAdmin() { return !!S.me && S.me.role === 'admin'; }
  function permSig(me) { return me ? me.role + '|' + (me.perms || []).slice().sort().join(',') : ''; }

  function keep(key, value) {
    try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch (e) { /* lasts for this visit only */ }
  }
  function kept(key) { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } }

  function resetData() {
    S.rev = 0;
    S.items = new Map(); S.log = []; S.requests = new Map(); S.plan = new Map(); S.lines = new Map(); S.people = []; S.catalog = []; S.users = []; S.usersSeen = false;
    S.mail = null; S.mailTo = [];
    S.itemsSeen = false; S.itemsLoaded = false; S.itemsFresh = false; S.logSeen = false;
  }

  // Takes what the server sent: everything on a full load, or only what changed since the last one.
  function applySync(d) {
    const before = permSig(S.me);
    S.me = d.me;
    keep(ME_KEY, JSON.stringify(d.me));
    if (!d.full && before && before !== permSig(d.me)) { resetData(); return true; }   // permissions changed: start over with what is allowed now
    if (d.full) {
      S.items = new Map(); S.log = []; S.requests = new Map(); S.plan = new Map(); S.lines = new Map();
      S.people = Array.isArray(d.people) ? d.people : [];
      S.catalog = Array.isArray(d.catalog) ? d.catalog.filter(c => c && typeof c.name === 'string' && c.name) : [];
    }
    for (const it of d.items || []) { if (it.deleted) S.items.delete(it.id); else S.items.set(it.id, it); }
    if ((d.log || []).length) {
      const m = new Map(S.log.map(e => [e.id, e]));
      for (const e of d.log) {
        if (e.undone) m.delete(e.id); else m.set(e.id, e);
        if (e.by) S.names[e.by] = e.byName || '';
      }
      S.log = Array.from(m.values()).sort((a, b) => num(b.at) - num(a.at)).slice(0, LOG_LIMIT);
    }
    for (const r of d.requests || []) { if (r.status === 'cancelled') S.requests.delete(r.id); else S.requests.set(r.id, r); }
    for (const p of d.plan || []) if (p && /^\d{4}-\d{2}-\d{2}$/.test(p.week || '')) S.plan.set(p.week, p);
    for (const l of d.planLines || []) {
      if (!l || !l.id) continue;
      if (l.deleted || !/^\d{4}-\d{2}-\d{2}$/.test(l.week || '')) S.lines.delete(l.id); else S.lines.set(l.id, l);
    }
    S.site = d.site || null;
    if (d.full) S.mail = d.mail && typeof d.mail === 'object' ? d.mail : null;     // the request-email settings: admins only
    // Who a request is emailed to, when the email is a draft the person sends. It comes on a full load and when it changes.
    if (Array.isArray(d.mailTo)) S.mailTo = d.mailTo.filter(a => typeof a === 'string' && a);
    else if (d.full) S.mailTo = [];
    S.rev = num(d.rev);
    S.canWrite = can('inv_edit');
    S.itemsSeen = true; S.itemsLoaded = true; S.itemsFresh = true; S.logSeen = true;
    S.misses = 0;
    S.banner = '';
    return false;
  }

  let syncing = null, syncAgain = false, pollTimer = 0;
  function syncNow() {
    if (!S.token) return Promise.resolve();
    if (syncing) { syncAgain = true; return syncing; }
    const mine = S.token;
    syncing = (async () => {
      try {
        do {
          syncAgain = false;
          const d = await call('mm_sync', { p_rev: S.rev });
          if (S.token !== mine) return;      // signed out, or someone else signed in, while this was on its way
          if (applySync(d)) syncAgain = true;
          schedule();
        } while (syncAgain && S.token === mine);
      } catch (e) {
        if (e.code === 'auth' || S.token !== mine) return;
        S.misses = (S.misses || 0) + 1;
        if (!S.itemsSeen || S.misses >= 2) {
          S.banner = e.code === 'unavailable'
            ? (S.itemsSeen ? 'These counts may be out of date. Still trying to reach the inventory.' : 'The inventory can\'t be reached yet. Still trying.')
            : explain(e);
          schedule();
        }
      } finally {
        syncing = null;
        if (S.token && S.token !== mine) syncNow();
      }
    })();
    return syncing;
  }
  function poll() {
    clearTimeout(pollTimer);
    pollTimer = setTimeout(() => {
      if (S.token && document.visibilityState !== 'hidden') syncNow();
      poll();
    }, POLL_MS);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', () => { syncNow(); });
  window.addEventListener('focus', () => { syncNow(); });

  /* ---------- data: writes ---------- */

  async function postTxn(id, kind, qty, extra) {
    const it = S.items.get(id);
    try {
      await call('mm_post', { p_item: id, p_kind: kind, p_qty: qty, p_day: extra.date || null, p_who: extra.who || '', p_ref: extra.ref || '', p_note: extra.note || '' });
    } catch (e) {
      if (e.code === 'short') throw userErr(trf('Only {0} {1} on record. Receive material or correct the count first.', fmt(e.info.on), tr(e.info.unit || '')));
      if (e.code === 'gone') throw userErr('This material was removed from the inventory.');
      throw e;
    }
    await syncNow();
    return it || {};
  }

  async function undoEntry(entry) {
    if (entry.kind !== 'issue' && entry.kind !== 'receive') return;
    await call('mm_undo', { p_log: Number(entry.id) });
    await syncNow();
  }

  async function saveItem(id, f) {
    const cur = id == null ? null : S.items.get(id);
    const parts = [];
    if (cur) {
      if (num(cur.received) !== f.received) parts.push(trf('Received changed from {0} to {1}', fmt(cur.received), fmt(f.received)));
      if (num(cur.used) !== f.used) parts.push(trf('Used changed from {0} to {1}', fmt(cur.used), fmt(f.used)));
      if (f.reason) parts.push(f.reason.charAt(0).toUpperCase() + f.reason.slice(1));
    }
    let out;
    try {
      out = await call('mm_item_save', {
        p_id: id,
        p_data: { name: f.name, type: f.type, unit: f.unit, section: f.section, received: f.received, used: id == null ? 0 : f.used, min: f.min, code: f.code },
        p_move_from: f.moveFrom || null,
        p_note: parts.join('. ')
      });
    } catch (e) {
      if (e.code === 'gone') throw userErr('This material was removed from the inventory.');
      throw e;
    }
    await syncNow();
    return out.id;
  }

  // QR codes live on the material as plain text in `code`. One code belongs to one material.
  function noteCode(id, code) {      // show a saved code at once, ahead of the next load
    const it = S.items.get(id);
    if (it) { it.code = code; schedule(); }
  }
  async function clearCode(id) {
    try { await call('mm_code_set', { p_id: id, p_code: '', p_move_from: null }); }
    catch (e) { if (e.code !== 'gone') throw e; }
    noteCode(id, '');
  }
  async function setCode(id, code, moveFrom) {
    try {
      await call('mm_code_set', { p_id: id, p_code: code, p_move_from: moveFrom || null });
    } catch (e) {
      if (e.code === 'gone') throw userErr('This material was removed from the inventory.');
      throw e;
    }
    if (moveFrom) noteCode(moveFrom, '');
    noteCode(id, code);
    syncNow();
  }

  async function deleteItem(id) {
    await call('mm_item_delete', { p_id: id });
    await syncNow();
  }

  /* ---------- render: inventory ---------- */

  function matchesExceptStatus(it, words) {
    if (S.type === '__none') { if ((it.type || '') !== '') return false; }
    else if (S.type && (it.type || '') !== S.type) return false;
    if (S.section === '__none') { if ((it.section || '') !== '') return false; }
    else if (S.section && (it.section || '') !== S.section) return false;
    if (S.noCode && it.code) return false;
    if (words.length) {
      const hay = ((it.name || '') + ' ' + (it.type || '') + ' ' + (it.section || '') + ' ' + (it.code || '')).toLowerCase();
      for (const w of words) if (!hay.includes(w)) return false;
    }
    return true;
  }
  function sortItems(arr) {
    const key = S.sort, dir = S.dir;
    const val = it => key === 'received' ? num(it.received) : key === 'used' ? num(it.used) : key === 'avail' ? avail(it) : pct(it);
    arr.sort((a, b) => {
      let c = 0;
      if (key === 'name') c = collator.compare(a.name || '', b.name || '');
      else if (key === 'section') {
        const x = a.section || '', y = b.section || '';
        if (!x !== !y) return x ? -1 : 1;           // no section sorts last either way
        c = collator.compare(x, y);
      } else {
        const x = val(a), y = val(b);
        if ((x == null) !== (y == null)) return x == null ? 1 : -1;
        c = (x || 0) - (y || 0);
      }
      if (c === 0) return collator.compare(a.name || '', b.name || '');
      return c * dir;
    });
    return arr;
  }

  function rowEl(it) {
    const a = avail(it), p = pct(it), st = statusOf(it);
    const row = el('div', { class: 'row', role: 'listitem', 'data-status': st });
    const name = it.name || 'Unnamed material';
    const nameNode = S.canWrite
      ? el('button', { type: 'button', class: 'name-btn', 'data-act': 'edit', 'data-id': it.id, text: name })
      : el('span', { class: 'name-txt', text: name });
    const fill = el('i');
    fill.style.width = (p == null ? 0 : Math.round(p * 100)) + '%';
    const rem = el('div', { class: 'c-rem' }, [
      el('div', { class: 'bar' }, fill),
      el('span', { class: 'pct num', text: p == null ? '' : Math.round(p * 100) + '%' }),
      st === 'out' ? el('span', { class: 'pill out', text: 'Out of stock' }) : st === 'low' ? el('span', { class: 'pill low', text: 'Low' }) : null
    ]);
    const act = el('div', { class: 'c-act' });
    if (S.canWrite) {
      act.append(
        el('button', { type: 'button', class: 'btn small issue', 'data-act': 'issue', 'data-id': it.id, disabled: a <= 0, text: 'Issue' }),
        el('button', { type: 'button', class: 'btn small', 'data-act': 'receive', 'data-id': it.id, text: 'Receive' })
      );
    } else if (can('req_make')) {
      act.append(el('button', { type: 'button', class: 'btn small issue', 'data-act': 'request', 'data-id': it.id, text: 'Request' }));
    }
    row.append(
      el('div', { class: 'c-name' }, [nameNode, el('span', { class: 'sub' }, [it.type || 'No type', it.code ? el('span', { class: 'qr-tag', title: 'Has a QR code', text: 'QR' }) : null])]),
      el('div', { class: 'c-sec', 'data-label': 'Section', text: it.section || (S.narrow ? 'None' : '') }),
      el('div', { class: 'c-rec num', 'data-label': 'Received', text: fmt(it.received) }),
      el('div', { class: 'c-used num', 'data-label': 'Used', text: fmt(it.used) }),
      el('div', { class: 'c-avail num' }, [el('strong', { text: fmt(a) }), el('span', { class: 'unit', text: it.unit || '' })]),
      rem,
      act
    );
    return row;
  }

  function fillSelect(sel, options, value) {
    const sig = LANG + JSON.stringify(options);
    if (sel.dataset.sig !== sig) {
      sel.replaceChildren(...options.map(o => el('option', { value: o[0], text: o[1] })));
      sel.dataset.sig = sig;
    }
    sel.value = value;
    if (sel.value !== value) sel.value = '';
  }
  function fillDatalist(dl, values) {
    const sig = values.join('\n');
    if (dl.dataset.sig === sig) return;
    dl.replaceChildren(...values.map(v => el('option', { value: v })));
    dl.dataset.sig = sig;
  }

  function renderInventory() {
    const all = Array.from(S.items.values());
    const words = S.q.trim().toLowerCase().split(/\s+/).filter(Boolean);

    // type chips and filter lists come from the data
    const types = new Map(), sections = new Set(), units = new Set();
    let noSection = 0, untagged = 0;
    for (const it of all) {
      const t = it.type || '';
      types.set(t, (types.get(t) || 0) + 1);
      if (it.section) sections.add(it.section); else noSection++;
      if (it.unit) units.add(it.unit);
      if (!it.code) untagged++;
    }
    const typeNames = Array.from(types.keys()).filter(Boolean).sort(collator.compare);
    if (S.type && !types.has(S.type === '__none' ? '' : S.type)) S.type = '';
    const chips = [['', 'All types', all.length]].concat(typeNames.map(t => [t, t, types.get(t)]));
    if (types.has('')) chips.push(['__none', 'No type', types.get('')]);
    const chipSig = LANG + JSON.stringify(chips) + '|' + S.type + '|' + untagged + '|' + S.noCode;
    const chipBox = $('#type-chips');
    if (chipBox.dataset.sig !== chipSig) {
      chipBox.replaceChildren(...chips.map(c => el('button', {
        type: 'button', class: 'chip-btn', 'data-type': c[0], 'aria-pressed': String((S.type || '') === c[0])
      }, [c[1], el('span', { class: 'c', text: String(c[2]) })])));
      // a separate switch, not a type: what still needs a QR code
      chipBox.append(el('button', { type: 'button', class: 'chip-btn tagless', 'data-nocode': '1', 'aria-pressed': String(S.noCode) },
        ['No QR code', el('span', { class: 'c', text: String(untagged) })]));
      chipBox.dataset.sig = chipSig;
    }
    chipBox.hidden = all.length === 0;

    const sectionNames = Array.from(sections).sort(collator.compare);
    const secOpts = [['', 'All sections']].concat(sectionNames.map(s => [s, trf('Section {0}', s)]));
    if (noSection) secOpts.push(['__none', 'No section']);
    fillSelect($('#f-section'), secOpts, S.section);
    S.section = $('#f-section').value;
    fillDatalist($('#type-list'), typeNames);
    fillDatalist($('#unit-list'), Array.from(units).sort(collator.compare));
    fillDatalist($('#section-list'), sectionNames);

    // counts per status over everything but the status filter
    const base = all.filter(it => matchesExceptStatus(it, words));
    const counts = { all: base.length, ok: 0, low: 0, out: 0 };
    for (const it of base) counts[statusOf(it)]++;
    for (const k of ['all', 'ok', 'low', 'out']) $('#n-' + k).textContent = fmt(counts[k]);
    for (const t of document.querySelectorAll('.tile')) t.setAttribute('aria-pressed', String(t.dataset.k === S.status));

    const shown = sortItems(S.status === 'all' ? base.slice() : base.filter(it => statusOf(it) === S.status));
    $('#rows').replaceChildren(...shown.map(rowEl));

    for (const b of document.querySelectorAll('#lhead button')) {
      if (b.dataset.sort === S.sort) b.setAttribute('aria-sort', S.dir === 1 ? 'ascending' : 'descending');
      else b.removeAttribute('aria-sort');
    }
    const sortVal = S.sort + ':' + S.dir;
    const sortSel = $('#f-sort');
    if (Array.from(sortSel.options).some(o => o.value === sortVal)) sortSel.value = sortVal;

    const filtered = S.q.trim() !== '' || S.type !== '' || S.section !== '' || S.status !== 'all' || S.noCode;
    const line = $('#count-line');
    line.replaceChildren();
    const empty = $('#list-empty');
    empty.replaceChildren();
    if (!S.itemsSeen) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'Loading the inventory' }), tr('Counts appear here in a moment.'));
    } else if (all.length === 0) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'No materials yet' }), tr(S.canWrite ? 'Add the first material to start tracking the yard.' : 'Nothing has been added to this inventory.'));
    } else if (shown.length === 0) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'No materials match' }), tr('Try a different search or clear the filters.'));
    } else {
      empty.hidden = true;
    }
    if (all.length) {
      let txt = filtered ? trf('Showing {0} of {1} materials.', fmt(shown.length), fmt(all.length)) : trf('{0} materials.', fmt(all.length));
      const last = lastChange();
      if (last) txt += trf(' Last change {0}.', fmtStamp(last));
      line.append(txt + ' ');
      if (filtered) line.append(el('button', { type: 'button', id: 'clear-filters', text: 'Clear filters' }));
    }
    $('#btn-add').hidden = !S.canWrite || !S.db;
  }

  function lastChange() {
    let m = 0;
    for (const it of S.items.values()) if (num(it.updatedAt) > m) m = num(it.updatedAt);
    if (S.log.length && num(S.log[0].at) > m) m = num(S.log[0].at);
    return m;
  }

  /* ---------- render: activity ---------- */

  function logDetail(e) {
    const parts = [];
    if (e.who) parts.push(e.kind === 'receive' ? trf('From {0}', e.who) : e.kind === 'issue' ? trf('To {0}', e.who) : e.who);
    if (e.ref) parts.push('Ticket ' + e.ref);
    if (e.note) parts.push(tr(e.note));
    return parts.join(' · ');
  }
  function logEl(e) {
    const k = KIND[e.kind] || KIND.note;
    const q = num(e.qty);
    const sign = e.kind === 'issue' || e.kind === 'remove' ? -1 : e.kind === 'adjust' ? (q < 0 ? -1 : 1) : 1;
    const row = el('div', { class: 'lrow', role: 'listitem' });
    const main = el('div', { class: 'l-main' }, el('strong', { text: e.itemName || (e.kind === 'note' ? 'Inventory' : 'Unknown material') }));
    const detail = logDetail(e);
    if (detail) main.append(el('span', { text: detail }));
    if (e.byName) main.append(el('span', { class: 'l-by', text: trf('Logged by {0}', e.byName) }));
    const qty = el('div', { class: 'l-qty num ' + (e.kind === 'note' || q === 0 ? '' : sign < 0 ? 'minus' : 'plus') });
    if (e.kind !== 'note') {
      qty.append((q === 0 ? '' : sign < 0 ? '−' : '+') + fmt(Math.abs(q)), el('span', { class: 'unit', text: e.unit || '' }));
    }
    const undo = el('div', { class: 'l-undo' });
    if (S.canWrite && (e.kind === 'issue' || e.kind === 'receive')) {
      undo.append(el('button', { type: 'button', class: 'btn small quiet', 'data-undo': e.id, text: 'Undo' }));
    }
    row.append(
      el('div', { class: 'l-when' }, [fmtDay(e.date || isoOf(e.at)), el('small', { text: fmtTime(e.at) })]),
      el('div', { class: 'l-kind' }, el('span', { class: 'pill ' + k.cls, text: k.label })),
      main, qty, undo
    );
    return row;
  }
  S.names = {};
  function renderActivity() {
    const words = S.logQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = S.log.filter(e => {
      if (S.logKind && e.kind !== S.logKind) return false;
      if (words.length) {
        const hay = ((e.itemName || '') + ' ' + (e.who || '') + ' ' + (e.ref || '') + ' ' + (e.note || '')).toLowerCase();
        for (const w of words) if (!hay.includes(w)) return false;
      }
      return true;
    });
    const box = $('#log');
    if (!S.logSeen) {
      box.replaceChildren(el('div', { class: 'empty' }, [el('strong', { text: 'Loading activity' })]));
    } else if (!shown.length) {
      box.replaceChildren(el('div', { class: 'empty' }, [
        el('strong', { text: S.log.length ? 'No activity matches' : 'No activity yet' }),
        S.log.length ? 'Try a different search.' : 'Issues, deliveries and count corrections show up here.'
      ]));
    } else {
      box.replaceChildren(...shown.map(logEl));
    }
    const filtered = words.length > 0 || S.logKind !== '';
    let txt = filtered ? trf('Showing {0} of {1} entries.', fmt(shown.length), fmt(S.log.length)) : trf(S.log.length === 1 ? '{0} entry.' : '{0} entries.', fmt(S.log.length));
    if (S.log.length >= LOG_LIMIT) txt += trf(' Only the latest {0} are listed.', LOG_LIMIT);
    $('#log-count').textContent = S.logSeen ? txt : '';
    fillWho();
  }
  // Names offered for "Issued to": the people with accounts, then names typed before.
  function fillWho() {
    fillDatalist($('#who-list'), Array.from(new Set(S.people.concat(S.log.map(e => e.who)).filter(Boolean))).sort(collator.compare).slice(0, 80));
  }

  /* ---------- render: shell ---------- */

  function render() {
    S.narrow = CARDS.matches;
    endSplash();
    const label = S.site && typeof S.site.label === 'string' ? S.site.label : '';
    $('#site-label').textContent = label;
    $('#site-label').hidden = !label;
    $('#banner').textContent = tr(S.banner);
    $('#banner').hidden = !S.banner;
    if (S.me && !canView(S.view)) {
      S.view = firstView();
      try { history.replaceState(null, '', '#' + S.view); } catch (e) { /* the address is a convenience */ }
    }
    // Requests are reached from the Inventory tab. Someone who has no Inventory tab gets Requests as a tab of its own.
    const reqInside = !!S.me && canView('inventory') && canView('requests');
    for (const v of VIEWS) {
      const allowed = !!S.me && canView(v);
      if (!allowed) wipeView(v);
      $('#view-' + v).hidden = S.view !== v || !allowed;
      const here = S.view === v || (v === 'inventory' && S.view === 'requests' && reqInside);
      for (const a of [$('#tab-' + v), $('#bn-' + v)]) {
        a.hidden = !allowed || (v === 'requests' && reqInside);
        if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      }
    }
    const openReqs = reqInside ? Array.from(S.requests.values()).filter(r => r.status === 'open').length : 0;
    $('#btn-requests').hidden = !reqInside;
    $('#req-open-n').textContent = openReqs ? fmt(openReqs) : '';
    $('#req-open-n').hidden = !openReqs;
    $('#req-back').hidden = !reqInside;
    if (S.me && (canView('requests') || canView('plan'))) fillReqLists();
    for (const b of document.querySelectorAll('[data-scan]')) b.hidden = !can('inv');
    if (!isAdmin() && (S.users.length || $('#users').firstChild)) { S.users = []; S.usersSeen = false; $('#users').replaceChildren(); }
    if (S.me) {
      if (S.view === 'inventory') renderInventory();
      else if (S.view === 'activity') renderActivity();
      else if (S.view === 'requests') renderRequests();
      else if (S.view === 'plan') renderPlan();
      else renderSettings();
    }
    if ($('#dlg-txn').open) updateTxnPreview();
    openPending();
  }

  // What each page needs. The server enforces the same thing: a page a person may not see gets no data.
  const VIEWS = ['inventory', 'requests', 'plan', 'activity', 'settings'];
  function canView(v) {
    if (v === 'inventory') return can('inv');
    if (v === 'requests' || v === 'plan') return can('req') || can('req_make');
    if (v === 'activity') return can('log');
    return v === 'settings';
  }
  function firstView() { return VIEWS.find(canView) || 'settings'; }
  // A page this person may not see keeps nothing in it, including what was there before a permission was taken away.
  const VIEW_BOXES = {
    inventory: '#rows, #type-chips, #found-card, #found-actions, #type-list, #unit-list, #section-list, #who-list, #count-line, #list-empty, #tiles .n',
    requests: '#reqs, #req-count, #req-tiles .n, #req-unit-list',
    plan: '#plan-weeks, #week-range',
    activity: '#log, #log-count'
  };
  function wipeView(v) {
    if (!VIEW_BOXES[v]) return;
    for (const box of document.querySelectorAll(VIEW_BOXES[v])) if (box.firstChild) { box.replaceChildren(); delete box.dataset.sig; }
  }
  function setView(v, push) {
    S.view = VIEWS.indexOf(v) >= 0 && (!S.me || canView(v)) ? v : firstView();
    if (push) { try { if (location.hash !== '#' + S.view) location.hash = S.view; } catch (e) { /* hash is a convenience */ } }
    schedule();
  }

  /* ---------- issue / receive dialog ---------- */

  function updateTxnPreview() {
    const it = S.items.get(T.id);
    const box = $('#txn-after');
    box.replaceChildren();
    if (!it) { box.textContent = tr('This material is no longer in the inventory.'); return; }
    const a = avail(it), qty = parseQty($('#txn-qty').value), unit = it.unit ? ' ' + tr(it.unit) : '';
    box.append(tr('On record now: '), el('strong', { text: fmt(a) + unit }), '.');
    if (qty > 0) {
      const next = T.kind === 'issue' ? round4(a - qty) : round4(a + qty);
      if (next < 0) box.append(trf(' That is {0} more than is on record.', fmt(-next) + unit));
      else box.append(tr(' After this: '), el('strong', { text: fmt(next) + unit }), '.');
    }
  }
  function openTxn(id, kind) {
    const it = S.items.get(id);
    if (!it) return;
    T.id = id; T.kind = kind;
    const issue = kind === 'issue';
    $('#txn-heading').textContent = tr(issue ? 'Issue material' : 'Receive material');
    $('#txn-item').textContent = it.name || '';
    $('#txn-qty-label').textContent = it.unit ? trf('Quantity ({0})', tr(it.unit)) : tr('Quantity');
    $('#txn-who-label').textContent = tr(issue ? 'Issued to' : 'Supplier');
    $('#txn-ref-wrap').hidden = issue;
    $('#txn-save').textContent = tr(issue ? 'Issue' : 'Receive');
    $('#txn-qty').value = '';
    $('#txn-date').value = today();
    $('#txn-who').value = '';
    $('#txn-ref').value = '';
    $('#txn-note').value = '';
    showErr($('#txn-err'), '');
    busy($('#txn-form'), false);
    fillWho();
    updateTxnPreview();
    openDialog($('#dlg-txn'));
    $('#txn-qty').focus();
  }
  $('#txn-qty').addEventListener('input', updateTxnPreview);
  function stepQty(by) {
    const box = $('#txn-qty'), cur = parseQty(box.value);
    const next = Math.max(0, round4((Number.isFinite(cur) ? cur : 0) + by));
    box.value = next === 0 ? '' : String(next);
    updateTxnPreview();
  }
  $('#txn-minus').addEventListener('click', () => stepQty(-1));
  $('#txn-plus').addEventListener('click', () => stepQty(1));
  $('#txn-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#txn-err');
    const qty = parseQty($('#txn-qty').value);
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#txn-qty').focus(); return; }
    const date = $('#txn-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { showErr(err, 'Pick the date this happened.'); $('#txn-date').focus(); return; }
    showErr(err, '');
    busy(form, true);
    try {
      const it = await postTxn(T.id, T.kind, qty, {
        date: date, who: clean($('#txn-who').value), ref: clean($('#txn-ref').value), note: clean($('#txn-note').value)
      });
      closeDialog($('#dlg-txn'));
      toast(trf(T.kind === 'issue' ? 'Issued {0} {1} of {2}.' : 'Received {0} {1} of {2}.', fmt(qty), tr(it.unit || ''), it.name || 'material'));
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- add / edit dialog ---------- */

  function openItem(id, preCode) {
    const it = id == null ? null : S.items.get(id);
    if (id != null && !it) return;
    E.id = id; E.moveFrom = null; E.clashId = null; E.codeOnly = false; E.made = false;
    const adding = !it;
    $('#it-code').value = adding ? cleanCode(preCode) : (it.code || '');
    $('#code-confirm').hidden = true;
    $('#item-heading').textContent = tr(adding ? 'Add material' : 'Edit material');
    $('#it-name').value = adding ? '' : (it.name || '');
    $('#it-type').value = adding ? (S.type && S.type !== '__none' ? S.type : '') : (it.type || '');
    $('#it-unit').value = adding ? 'UNITS' : (it.unit || '');
    $('#it-section').value = adding ? '' : (it.section || '');
    $('#it-min').value = adding || !(num(it.min) > 0) ? '' : String(num(it.min));
    $('#it-received-label').textContent = tr(adding ? 'Quantity on hand now' : 'Quantity received');
    $('#it-received').value = adding ? '' : String(num(it.received));
    $('#it-used').value = adding ? '0' : String(num(it.used));
    $('#it-used-wrap').hidden = adding;
    $('#it-reason-wrap').hidden = adding;
    $('#it-reason').value = '';
    $('#item-history').hidden = adding;
    $('#item-delete').hidden = adding;
    $('#item-confirm').hidden = true;
    closePickers();
    showErr($('#item-err'), '');
    busy($('#item-form'), false);
    renderLabel();
    // On a touch screen, opening an existing material should not pop the keyboard.
    const quiet = TOUCH.matches && !adding;
    $('#item-heading').toggleAttribute('autofocus', quiet);
    openDialog($('#dlg-item'));
    if (quiet) $('#item-heading').focus(); else $('#it-name').focus();
  }
  async function submitItem() {
    const form = $('#item-form'), err = $('#item-err');
    const adding = E.id == null;
    const f = {
      name: up($('#it-name').value), type: up($('#it-type').value), unit: up($('#it-unit').value), section: up($('#it-section').value),
      received: $('#it-received').value.trim() === '' ? 0 : parseQty($('#it-received').value),
      used: adding || $('#it-used').value.trim() === '' ? 0 : parseQty($('#it-used').value),
      min: $('#it-min').value.trim() === '' ? null : parseQty($('#it-min').value),
      reason: clean($('#it-reason').value),
      code: cleanCode($('#it-code').value), moveFrom: null
    };
    if (!f.name) { showErr(err, 'Give the material a name.'); $('#it-name').focus(); return; }
    if (!(f.received >= 0) || !(f.used >= 0)) { showErr(err, 'Quantities must be zero or more.'); return; }
    if (f.used > f.received) { showErr(err, 'Used can\'t be more than received.'); $('#it-used').focus(); return; }
    if (f.min != null && !(f.min >= 0)) { showErr(err, 'The alert level must be zero or more.'); $('#it-min').focus(); return; }
    if (f.min === 0) f.min = null;
    if (f.code.length > MAX_CODE) { showErr(err, trf('That QR code text is too long. Keep it under {0} characters.', MAX_CODE)); $('#it-code').focus(); return; }
    const clash = itemByCode(f.code, E.id);
    if (clash && E.moveFrom !== clash.id) {
      showErr(err, '');
      E.clashId = clash.id; E.codeOnly = false;
      $('#code-confirm-text').textContent = trf('This QR code is already on {0}. Move it to this material?', clash.name || tr('another material'));
      $('#code-confirm').hidden = false;
      $('#code-move').focus();
      return;
    }
    if (clash) f.moveFrom = clash.id;
    $('#code-confirm').hidden = true;
    showErr(err, '');
    busy(form, true);
    try {
      const savedId = await saveItem(E.id, f);
      const showLabel = adding && E.made && f.code !== '' && savedId != null;
      closeDialog($('#dlg-item'));
      toast(trf(adding ? 'Added {0}.' : 'Saved {0}.', f.name));
      if (showLabel) openItem(savedId);     // a code made for a new material: show its label now that it is saved
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  }
  $('#item-form').addEventListener('submit', ev => { ev.preventDefault(); submitItem(); });
  $('#code-move').addEventListener('click', () => { E.moveFrom = E.clashId; if (E.codeOnly) saveCodeNow(); else submitItem(); });
  $('#code-keep').addEventListener('click', () => {
    const it = E.id == null ? null : S.items.get(E.id);
    $('#it-code').value = it ? (it.code || '') : '';
    codeFieldChanged();
    $('#it-code').focus();
  });
  $('#item-delete').addEventListener('click', () => { $('#item-confirm').hidden = false; $('#item-delete-no').focus(); });
  $('#item-delete-no').addEventListener('click', () => { $('#item-confirm').hidden = true; });
  $('#item-delete-yes').addEventListener('click', async () => {
    const form = $('#item-form'), it = S.items.get(E.id);
    busy(form, true);
    try {
      await deleteItem(E.id);
      closeDialog($('#dlg-item'));
      toast(trf('Deleted {0}.', it && it.name ? it.name : tr('the material')));
    } catch (e) {
      showErr($('#item-err'), explain(e));
    } finally {
      busy(form, false);
    }
  });
  $('#item-history').addEventListener('click', () => {
    const it = S.items.get(E.id);
    closeDialog($('#dlg-item'));
    S.logQ = it && it.name ? it.name : '';
    S.logKind = '';
    $('#log-q').value = S.logQ;
    $('#log-kind').value = '';
    setView('activity', true);
  });
  for (const b of document.querySelectorAll('[data-close]')) {
    b.addEventListener('click', () => closeDialog(b.closest('dialog')));
  }

  /* ---------- QR codes: read from a photo ---------- */

  // Hosted pages can't open a live camera view, so a scan is a photo: the file input opens the camera on phones and tablets.
  // Some labels hold this page's address with the code after the #: keep only the code.
  function cleanCode(s) {
    const v = String(s == null ? '' : s).trim();
    const m = /^https:\/\/claude\.ai\/artifact\/[^\s#?]+#([A-Za-z0-9-]+)$/i.exec(v);
    return m ? m[1] : v;
  }
  function itemByCode(code, exceptId) {
    if (!code) return null;
    const want = code.toLowerCase();
    for (const it of S.items.values()) if (it.id !== exceptId && String(it.code || '').toLowerCase() === want) return it;
    return null;
  }
  function newCode() {
    const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';   // no 0/O or 1/I, so a code can be read aloud
    const buf = new Uint32Array(6);
    for (let tries = 0; tries < 40; tries++) {
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
      else for (let i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 4294967296);
      let s = 'MAG-';
      for (let i = 0; i < buf.length; i++) s += abc[buf[i] % abc.length];
      if (!itemByCode(s)) return s;
    }
    return 'MAG-' + Date.now().toString(36).toUpperCase();
  }

  async function loadPicture(file) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* try the plain image route */ }
    }
    return await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('picture')); };
      img.src = url;
    });
  }
  function pixelsOf(src, maxSide, crop) {
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    const cw = Math.max(1, Math.round(sw * crop)), ch = Math.max(1, Math.round(sh * crop));
    const k = Math.min(1, maxSide / Math.max(cw, ch));
    const w = Math.max(1, Math.round(cw * k)), h = Math.max(1, Math.round(ch * k));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, Math.round((sw - cw) / 2), Math.round((sh - ch) / 2), cw, ch, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  }
  async function decodeFile(file) {
    let src;
    try { src = await loadPicture(file); }
    catch (e) { throw userErr('That photo could not be opened. Try taking it again.'); }
    try {
      if ('BarcodeDetector' in window) {
        try {
          const found = await new window.BarcodeDetector({ formats: ['qr_code'] }).detect(src);
          const hit = (found || []).find(f => f && f.rawValue);
          if (hit) return hit.rawValue;
        } catch (e) { /* fall through to the script reader */ }
      }
      if (typeof window.jsQR !== 'function') throw userErr('The code reader did not load. Check the connection, reload the page, or type the code instead.');
      // whole photo at a few sizes, then the middle of it: [longest side in px, share of the photo]
      for (const pass of [[1200, 1], [800, 1], [1800, 1], [1400, 0.6], [1000, 0.35], [600, 1], [700, 0.6]]) {
        const px = pixelsOf(src, pass[0], pass[1]);
        const hit = window.jsQR(px.data, px.width, px.height, { inversionAttempts: 'attemptBoth' });
        if (hit && hit.data) return hit.data;
        await sleep(0);
      }
      return null;
    } finally {
      if (src && typeof src.close === 'function') src.close();
    }
  }

  /* ---------- QR codes: scan dialog ---------- */

  function scanShow(which) {
    for (const k of ['start', 'busy', 'found', 'unknown']) $('#scan-' + k).hidden = k !== which;
    $('#scan-again').hidden = which === 'start' || which === 'busy';
    if (which === 'start') resumeLive(); else stopLive();
  }
  function scanReset(msg) {
    Q.run++;
    Q.code = ''; Q.confirmId = null;
    $('#scan-heading').textContent = tr(Q.mode === 'field' ? 'Scan a code for this material' : 'Scan a QR code');
    $('#scan-text').value = '';
    showErr($('#scan-err'), msg || '');
    scanShow('start');
  }
  function openCamera() {
    try { $('#scan-cam').click(); } catch (e) { /* the buttons in the dialog still work */ }
  }
  function openScan(mode, quiet) {
    Q.mode = mode === 'field' ? 'field' : 'lookup';
    Q.quiet = !!quiet;
    scanReset('');
    openDialog($('#dlg-scan'));
    $('#scan-heading').focus();
    if (quiet || !TOUCH.matches) return;
    // On a phone or tablet the camera opens right away and reads the code as soon as it is in view.
    // Where the browser has no live camera for this page, the phone's own camera takes a photo.
    if (liveOK()) resumeLive(); else openCamera();
  }

  /* ---------- QR codes: live camera ---------- */

  const LIVE = { stream: null, starting: false, timer: 0, det: null, canvas: null };
  function liveOK() {
    return window.isSecureContext !== false && !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  }
  function stopLive() {
    clearTimeout(LIVE.timer);
    LIVE.timer = 0;
    if (LIVE.stream) {
      for (const t of LIVE.stream.getTracks()) { try { t.stop(); } catch (e) { /* already stopped */ } }
      LIVE.stream = null;
    }
    const v = $('#scan-video');
    try { v.pause(); } catch (e) { /* not playing */ }
    v.srcObject = null;
    $('#scan-live').hidden = true;
    $('#scan-take').hidden = false;
  }
  function resumeLive() {
    if (!TOUCH.matches || Q.quiet || !liveOK()) return;
    if (!$('#dlg-scan').open || $('#scan-start').hidden || document.visibilityState === 'hidden') return;
    startLive();
  }
  async function startLive() {
    if (LIVE.stream || LIVE.starting) return;
    LIVE.starting = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (!$('#dlg-scan').open || $('#scan-start').hidden) { for (const t of stream.getTracks()) t.stop(); return; }
      LIVE.stream = stream;
      const v = $('#scan-video');
      v.srcObject = stream;
      $('#scan-live').hidden = false;
      $('#scan-take').hidden = true;
      try { await v.play(); } catch (e) { /* plays once it can */ }
      if (!LIVE.det && 'BarcodeDetector' in window) {
        try { LIVE.det = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { LIVE.det = null; }
      }
      tickLive();
    } catch (e) {
      /* no camera, or not allowed: the photo buttons are still there */
    } finally {
      LIVE.starting = false;
    }
  }
  function tickLive() {
    clearTimeout(LIVE.timer);
    LIVE.timer = setTimeout(async () => {
      const v = $('#scan-video'), stream = LIVE.stream;
      if (!stream) return;
      let code = '';
      if (v.readyState >= 2 && v.videoWidth > 0) {
        try {
          if (LIVE.det) {
            const hit = await LIVE.det.detect(v);
            if (hit && hit.length) code = hit[0].rawValue || '';
          }
          if (!code && typeof window.jsQR === 'function') {
            const scale = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight));
            const c = LIVE.canvas || (LIVE.canvas = document.createElement('canvas'));
            c.width = Math.max(1, Math.round(v.videoWidth * scale));
            c.height = Math.max(1, Math.round(v.videoHeight * scale));
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(v, 0, 0, c.width, c.height);
            const px = g.getImageData(0, 0, c.width, c.height);
            const hit = window.jsQR(px.data, px.width, px.height, { inversionAttempts: 'dontInvert' });
            if (hit && hit.data) code = hit.data;
          }
        } catch (e) { /* try the next frame */ }
      }
      if (LIVE.stream !== stream) return;
      if (code && cleanCode(code)) { Q.run++; stopLive(); gotCode(code); return; }
      tickLive();
    }, 140);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stopLive(); else resumeLive(); });
  async function handleScanFile(file) {
    if (!file) return;
    const run = ++Q.run;
    showErr($('#scan-err'), '');
    scanShow('busy');
    let code = null, msg = '';
    try { code = await decodeFile(file); }
    catch (e) { msg = e && e.userMessage ? e.userMessage : 'That photo could not be read. Try taking it again.'; }
    if (run !== Q.run || !$('#dlg-scan').open) return;
    if (!code) {
      showErr($('#scan-err'), msg || 'No QR code found in that photo. Move closer so the code fills most of the frame, hold steady, and try again.');
      scanShow('start');
      return;
    }
    gotCode(code);
  }
  function gotCode(raw) {
    const code = cleanCode(raw);
    if (!code) { showErr($('#scan-err'), 'Type the code first.'); scanShow('start'); return; }
    if (code.length > MAX_CODE) { showErr($('#scan-err'), 'That code holds more text than a material tag can use.'); scanShow('start'); return; }
    if (Q.mode === 'field') {
      closeDialog($('#dlg-scan'));
      $('#it-code').value = code;
      codeFieldChanged();
      if (E.id != null) saveCodeNow();
      return;
    }
    const it = itemByCode(code);
    if (it) showFound(it.id); else showUnknown(code);
  }
  function showFound(id) {
    const it = S.items.get(id);
    if (!it) { scanReset('That material is no longer in the inventory.'); return; }
    const a = avail(it), st = statusOf(it);
    $('#scan-heading').textContent = tr('Material found');
    const card = $('#found-card');
    card.dataset.status = st;
    card.replaceChildren(
      el('p', { class: 'found-name', text: it.name || 'Unnamed material' }),
      el('span', { class: 'sub', text: [it.type || tr('No type'), it.section ? trf('Section {0}', it.section) : ''].filter(Boolean).join(' · ') }),
      el('div', { class: 'found-qty' }, [
        el('strong', { text: fmt(a) }),
        el('span', { class: 'unit', text: trf('{0} available', tr(it.unit || '')).trim() }),
        st === 'out' ? el('span', { class: 'pill out', text: 'Out of stock' }) : st === 'low' ? el('span', { class: 'pill low', text: 'Low' }) : null
      ])
    );
    const acts = $('#found-actions');
    acts.replaceChildren();
    if (S.canWrite && S.db) {
      acts.append(
        el('button', { type: 'button', class: 'btn primary big', 'data-found': 'issue', 'data-id': id, disabled: a <= 0, text: 'Issue' }),
        el('button', { type: 'button', class: 'btn big', 'data-found': 'receive', 'data-id': id, text: 'Receive' }),
        el('button', { type: 'button', class: 'btn big', 'data-found': 'edit', 'data-id': id, text: 'Edit' })
      );
    } else if (can('req_make')) {
      acts.append(el('button', { type: 'button', class: 'btn primary big', 'data-found': 'request', 'data-id': id, text: 'Request' }));
    }
    scanShow('found');
  }
  function showUnknown(code) {
    Q.code = code; Q.confirmId = null;
    const can = S.canWrite && !!S.db;
    $('#scan-heading').textContent = tr('New code');
    $('#unknown-code').textContent = code;
    $('#unknown-hint').textContent = tr('This code is not on a material yet.');
    $('#assign-box').hidden = !can;
    $('#assign-q').value = '';
    showErr($('#assign-err'), '');
    renderAssignList();
    scanShow('unknown');
  }
  function renderAssignList() {
    const words = $('#assign-q').value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let arr = Array.from(S.items.values());
    if (words.length) {
      arr = arr.filter(it => {
        const hay = ((it.name || '') + ' ' + (it.type || '') + ' ' + (it.section || '')).toLowerCase();
        return words.every(w => hay.includes(w));
      });
    }
    // materials that still need a code come first
    arr.sort((a, b) => (a.code ? 1 : 0) - (b.code ? 1 : 0) || collator.compare(a.name || '', b.name || ''));
    const total = arr.length, shown = arr.slice(0, 8);
    const box = $('#assign-list');
    box.replaceChildren(...shown.map(it => {
      if (Q.confirmId === it.id) {
        return el('div', { class: 'confirm' }, [
          el('p', { text: trf('{0} already has a QR code. Replace it with this one?', it.name || tr('This material')) }),
          el('button', { type: 'button', class: 'btn danger', 'data-assign': it.id, 'data-sure': '1', text: 'Replace code' }),
          el('button', { type: 'button', class: 'btn', 'data-assign-cancel': '1', text: 'Keep it' })
        ]);
      }
      return el('button', { type: 'button', class: 'pick-item', 'data-assign': it.id }, [
        el('strong', { text: it.name || 'Unnamed material' }),
        el('span', { text: [it.type || tr('No type'), it.section ? trf('Section {0}', it.section) : '', it.code ? tr('Already has a QR code') : ''].filter(Boolean).join(' · ') })
      ]);
    }));
    if (!total) box.append(el('p', { class: 'pick-note', text: 'No materials match that search.' }));
    else if (total > shown.length) box.append(el('p', { class: 'pick-note', text: trf('Showing {0} of {1}.', shown.length, fmt(total)) }));
  }

  for (const b of document.querySelectorAll('[data-scan]')) b.addEventListener('click', () => openScan('lookup'));
  $('#scan-take').addEventListener('click', openCamera);
  $('#scan-pick').addEventListener('click', () => { try { $('#scan-file').click(); } catch (e) { /* nothing to open */ } });
  for (const id of ['#scan-cam', '#scan-file']) {
    $(id).addEventListener('change', ev => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      handleScanFile(file);
    });
  }
  $('#scan-manual').addEventListener('submit', ev => { ev.preventDefault(); Q.run++; gotCode($('#scan-text').value); });
  $('#scan-again').addEventListener('click', () => { Q.quiet = false; scanReset(''); if (TOUCH.matches && !liveOK()) openCamera(); });
  $('#dlg-scan').addEventListener('close', () => { Q.run++; stopLive(); });
  $('#found-actions').addEventListener('click', ev => {
    const b = ev.target.closest('[data-found]');
    if (!b || b.disabled) return;
    closeDialog($('#dlg-scan'));
    if (b.dataset.found === 'edit') openItem(b.dataset.id);
    else if (b.dataset.found === 'request') openReq(null, S.items.get(b.dataset.id));
    else openTxn(b.dataset.id, b.dataset.found);
  });
  $('#assign-q').addEventListener('input', () => { Q.confirmId = null; renderAssignList(); });
  $('#assign-new').addEventListener('click', () => { const code = Q.code; closeDialog($('#dlg-scan')); openItem(null, code); });
  $('#assign-list').addEventListener('click', async ev => {
    if (ev.target.closest('[data-assign-cancel]')) { Q.confirmId = null; renderAssignList(); return; }
    const b = ev.target.closest('[data-assign]');
    if (!b || b.disabled) return;
    const id = b.dataset.assign, it = S.items.get(id), code = Q.code;
    if (!it || !code) return;
    if (it.code && !b.dataset.sure) { Q.confirmId = id; renderAssignList(); return; }
    const other = itemByCode(code, id);
    if (other) { showErr($('#assign-err'), trf('That code was just put on {0}.', other.name || tr('another material'))); return; }
    showErr($('#assign-err'), '');
    for (const x of $('#assign-list').querySelectorAll('button')) x.disabled = true;
    try {
      await setCode(id, code);
      toast(trf('QR code assigned to {0}.', it.name || tr('the material')));
      if ($('#dlg-scan').open) showFound(id);
    } catch (e) {
      Q.confirmId = null;
      renderAssignList();
      showErr($('#assign-err'), explain(e));
    }
  });

  /* ---------- QR codes: the code field and printable label in the edit dialog ---------- */

  const FONT_LABEL = '"Barlow", "Segoe UI", Arial, sans-serif';
  const FONT_MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
  let labelLogo = null, labelLogoAsked = false, labelTimer = 0;
  function askLabelLogo() {
    if (labelLogoAsked) return;
    labelLogoAsked = true;
    const img = new Image();
    img.onload = () => { labelLogo = img; if ($('#dlg-item').open) renderLabel(); };
    img.src = 'assets/magnum-logo-horizontal-blue.png';
  }
  function qrOf(text) {
    const make = window.qrcode;
    if (typeof make !== 'function') return null;
    try {
      if (make.stringToBytesFuncs && make.stringToBytesFuncs['UTF-8']) make.stringToBytes = make.stringToBytesFuncs['UTF-8'];
      const q = make(0, 'M');
      q.addData(text);
      q.make();
      return q;
    } catch (e) { return null; }
  }
  function wrapLines(ctx, text, maxW) {
    const out = [];
    let line = '';
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
      let w = word;
      while (w.length > 1 && ctx.measureText(w).width > maxW) {     // one word wider than the column
        let n = w.length - 1;
        while (n > 1 && ctx.measureText(w.slice(0, n)).width > maxW) n--;
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      const joined = line ? line + ' ' + w : w;
      if (!line || ctx.measureText(joined).width <= maxW) line = joined;
      else { out.push(line); line = w; }
    }
    if (line) out.push(line);
    return out;
  }
  function fitText(ctx, text, maxW) {
    let t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  // A 3.5 x 2 inch label at 300 dpi: code on the left, Magnum logo, material and code text on the right.
  function drawLabel(code, name, meta) {
    const q = qrOf(code);
    if (!q) return null;
    const W = 1050, H = 600, pad = 40;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#0F1B42';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);

    const n = q.getModuleCount(), box = H - pad * 2;
    const cell = Math.max(1, Math.floor(box / (n + 4)));
    const ox = pad + Math.floor((box - cell * n) / 2), oy = pad + Math.floor((box - cell * n) / 2);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) if (q.isDark(r, col)) ctx.fillRect(ox + col * cell, oy + r * cell, cell, cell);
    }

    const x = pad + box + 36, maxW = W - x - pad;
    ctx.textBaseline = 'top';
    let y = pad;
    if (labelLogo && labelLogo.naturalWidth) {
      const lw = Math.min(310, maxW), lh = Math.round(lw * labelLogo.naturalHeight / labelLogo.naturalWidth);
      ctx.drawImage(labelLogo, x - 6, y - 12, lw, lh);
      y += lh - 4;
    } else {
      ctx.fillStyle = '#1D479C';
      ctx.font = '700 36px ' + FONT_LABEL;
      ctx.fillText('MAGNUM ELECTRIC', x, y);
      y += 62;
    }
    const codeTop = H - pad - 40, metaTop = codeTop - (meta ? 48 : 0);
    const room = metaTop - 14 - y;
    let size = 22, lines = [];
    for (const s of [52, 46, 40, 34, 30, 26, 22]) {
      ctx.font = '700 ' + s + 'px ' + FONT_LABEL;
      size = s; lines = wrapLines(ctx, name, maxW);
      if (lines.length * s * 1.14 <= room) break;
    }
    const fits = Math.max(1, Math.floor(room / (size * 1.14)));
    if (lines.length > fits) { lines = lines.slice(0, fits); lines[fits - 1] = fitText(ctx, lines[fits - 1] + ' …', maxW); }
    ctx.fillStyle = '#0F1B42';
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * size * 1.14));
    if (meta) {
      ctx.fillStyle = '#55607C';
      ctx.font = '600 26px ' + FONT_LABEL;
      ctx.fillText(fitText(ctx, meta, maxW), x, metaTop);
    }
    ctx.fillStyle = '#0F1B42';
    ctx.font = '700 34px ' + FONT_MONO;
    ctx.fillText(fitText(ctx, code, maxW), x, codeTop);
    return c;
  }
  function storedCode() {
    const it = E.id == null ? null : S.items.get(E.id);
    return it ? cleanCode(it.code) : '';
  }
  function renderLabel() {
    const code = cleanCode($('#it-code').value), box = $('#label-box');
    $('#it-code-new').hidden = code !== '';
    E.label = null;
    // The label only shows for a code already saved on this material, so a label on screen always scans.
    if (!code || code !== storedCode()) { box.hidden = true; return; }
    askLabelLogo();
    const section = up($('#it-section').value);
    const c = drawLabel(code, up($('#it-name').value) || 'MATERIAL', [up($('#it-type').value), section ? trf('SECTION {0}', section) : ''].filter(Boolean).join(' · '));
    if (!c) { box.hidden = true; return; }
    E.label = c;
    $('#label-img').src = c.toDataURL('image/png');
    $('#label-save').hidden = !S.downloads;
    box.hidden = false;
  }
  function codeFieldChanged() {
    E.moveFrom = null; E.codeOnly = false;
    $('#code-confirm').hidden = true;
    renderLabel();
  }
  // A code made or scanned for a material already in the inventory is saved on it straight away.
  async function saveCodeNow() {
    const id = E.id, form = $('#item-form'), err = $('#item-err');
    const code = cleanCode($('#it-code').value);
    if (id == null || !code || code === storedCode()) return;
    if (code.length > MAX_CODE) { showErr(err, trf('That QR code text is too long. Keep it under {0} characters.', MAX_CODE)); return; }
    const clash = itemByCode(code, id);
    if (clash && E.moveFrom !== clash.id) {
      showErr(err, '');
      E.clashId = clash.id; E.codeOnly = true;
      $('#code-confirm-text').textContent = trf('This QR code is already on {0}. Move it to this material?', clash.name || tr('another material'));
      $('#code-confirm').hidden = false;
      $('#code-move').focus();
      return;
    }
    $('#code-confirm').hidden = true;
    showErr(err, '');
    busy(form, true);
    try {
      if (clash) await clearCode(clash.id);
      await setCode(id, code);
      toast('QR code saved.');
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
      if (E.id === id && $('#dlg-item').open) { E.moveFrom = null; E.codeOnly = false; renderLabel(); }
    }
  }
  function labelSoon() { clearTimeout(labelTimer); labelTimer = setTimeout(renderLabel, 200); }
  $('#it-code').addEventListener('input', () => { E.moveFrom = null; $('#code-confirm').hidden = true; labelSoon(); });
  // A new material picked from the takeoff names brings its type and unit with it.
  $('#it-name').addEventListener('input', () => {
    const c = E.id == null ? catalogByName($('#it-name').value) : null;
    if (!c) return;
    if (c.type) $('#it-type').value = c.type;
    if (c.unit) $('#it-unit').value = c.unit;
  });
  for (const id of ['#it-name', '#it-type', '#it-section']) $(id).addEventListener('input', labelSoon);
  $('#it-code-scan').addEventListener('click', () => openScan('field'));
  $('#it-code-new').addEventListener('click', () => {
    $('#it-code').value = newCode();
    codeFieldChanged();
    if (E.id == null) E.made = true; else saveCodeNow();
  });
  $('#label-save').addEventListener('click', () => {
    if (!E.label || !S.downloads) return;
    const base = (up($('#it-name').value) || 'material').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'material';
    E.label.toBlob(async blob => {
      if (!blob) { toast('The label could not be made.'); return; }
      try {
        await S.downloads.save({ filename: 'qr-label-' + base + '.png', data: blob });
      } catch (e) {
        if (!e || e.code !== 'declined') toast('The label could not be saved from this view.');
      }
    }, 'image/png');
  });

  /* ---------- export ---------- */

  function csvCell(v) {
    let s = v == null ? '' : String(v);
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function toCsv(rows) { return '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'; }
  // Files are handed to the browser as a download.
  S.downloads = {
    save: async function (o) {
      const blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = o.filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  };
  async function saveFile(name, text) {
    try {
      await S.downloads.save({ filename: name, data: text });
    } catch (e) {
      toast('The file could not be saved from this view.');
    }
  }

  /* ---------- Excel files ---------- */

  // Writes an .xlsx in the page: the parts Excel needs, zipped without compression. Nothing is loaded from anywhere else.
  const XL = (function () {
    const enc = new TextEncoder();
    const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const EMU = 9525;     // one screen pixel, as drawings measure it
    function x(s) {
      return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function colName(c) {
      let s = '';
      for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
      return s;
    }
    function ref(r, c) { return colName(c) + (r + 1); }
    function range(r1, c1, r2, c2) { return ref(r1, c1) + ':' + ref(r2, c2); }
    function fixed(r1, c1, r2, c2) { return '$' + colName(c1) + '$' + (r1 + 1) + ':$' + colName(c2) + '$' + (r2 + 1); }
    // A calendar day as Excel counts days.
    function serial(iso) {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
      return m ? Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 864e5) + 25569 : null;
    }

    const CRC = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      CRC[n] = c >>> 0;
    }
    function crc32(b) {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    }
    function zip(files) {
      const now = new Date(), parts = [], central = [];
      const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
      const date = ((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
      let offset = 0, size = 0;
      for (const f of files) {
        const name = enc.encode(f.name), crc = crc32(f.data), n = f.data.length;
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034B50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
        h.setUint16(10, time, true); h.setUint16(12, date, true);
        h.setUint32(14, crc, true); h.setUint32(18, n, true); h.setUint32(22, n, true); h.setUint16(26, name.length, true);
        parts.push(new Uint8Array(h.buffer), name, f.data);
        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014B50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
        c.setUint16(12, time, true); c.setUint16(14, date, true);
        c.setUint32(16, crc, true); c.setUint32(20, n, true); c.setUint32(24, n, true); c.setUint16(28, name.length, true);
        c.setUint32(42, offset, true);
        central.push(new Uint8Array(c.buffer), name);
        offset += 30 + name.length + n;
        size += 46 + name.length;
      }
      const e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054B50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
      e.setUint32(12, size, true); e.setUint32(16, offset, true);
      return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    // normal: the workbook's plain font, which also sets how wide a column unit is. face: the font the styled cells use.
    function book(normal, face) {
      const fonts = [], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
      const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
      const fmts = [], xfs = [], dxfs = [], seen = new Map(), strings = [], stringAt = new Map(), sheets = [];
      let used = 0;
      const put = (list, xml) => { let i = list.indexOf(xml); if (i < 0) i = list.push(xml) - 1; return i; };
      function fontXml(f, from) {
        return '<font>' + (f.b ? '<b/>' : '') + (f.i ? '<i/>' : '') + '<sz val="' + (f.sz || from.sz) + '"/><color rgb="FF' + (f.color || '000000') +
          '"/><name val="' + x(f.name || from.name) + '"/><family val="2"/></font>';
      }
      function side(tag, on) { return on ? '<' + tag + ' style="thin"><color indexed="64"/></' + tag + '>' : '<' + tag + '/>'; }
      // font { b, i, sz, color, name }, fill, border (any of l r t b), fmt (a format, or a built-in number), h, v, wrap, indent
      function style(o) {
        const key = JSON.stringify(o);
        if (seen.has(key)) return seen.get(key);
        const font = put(fonts, fontXml(o.font || {}, face));
        const fill = o.fill ? put(fills, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.fill + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
        const b = o.border || '';
        const border = b ? put(borders, '<border>' + side('left', b.indexOf('l') >= 0) + side('right', b.indexOf('r') >= 0) +
          side('top', b.indexOf('t') >= 0) + side('bottom', b.indexOf('b') >= 0) + '<diagonal/></border>') : 0;
        const fmt = typeof o.fmt === 'number' ? o.fmt : o.fmt ? 164 + put(fmts, o.fmt) : 0;
        const al = (o.h ? ' horizontal="' + o.h + '"' : '') + (o.v ? ' vertical="' + o.v + '"' : '') + (o.wrap ? ' wrapText="1"' : '') + (o.indent ? ' indent="' + o.indent + '"' : '');
        const id = xfs.push('<xf numFmtId="' + fmt + '" fontId="' + font + '" fillId="' + fill + '" borderId="' + border + '" xfId="0"' +
          (fmt ? ' applyNumberFormat="1"' : '') + ' applyFont="1"' + (fill ? ' applyFill="1"' : '') + (border ? ' applyBorder="1"' : '') +
          (al ? ' applyAlignment="1"><alignment' + al + '/></xf>' : '/>')) - 1;
        seen.set(key, id);
        return id;
      }
      fonts.push(fontXml({}, normal));
      xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
      // What a rule turns a row into: a fill, and a text colour when the fill is dark.
      function dxf(fill, color) {
        return dxfs.push('<dxf>' + (color ? '<font><color rgb="FF' + color + '"/></font>' : '') +
          '<fill><patternFill patternType="solid"><fgColor rgb="FF' + fill + '"/><bgColor rgb="FF' + fill + '"/></patternFill></fill></dxf>') - 1;
      }
      // How a table column dresses a row that is typed in later: font, number format, alignment, thin borders.
      function colDxf(o) {
        const line = t => '<' + t + ' style="thin"><color indexed="64"/></' + t + '>';
        return dxfs.push('<dxf><font>' + (o.b ? '<b/>' : '<b val="0"/>') + '<sz val="' + face.sz + '"/><color rgb="FF000000"/><name val="' + x(face.name) + '"/></font>' +
          (o.fmt ? '<numFmt numFmtId="' + o.fmt[0] + '" formatCode="' + x(o.fmt[1]) + '"/>' : '') +
          '<alignment horizontal="' + o.h + '" vertical="center"' + (o.indent ? ' indent="' + o.indent + '"' : '') + '/>' +
          '<border>' + line('left') + line('right') + line('top') + line('bottom') + '</border></dxf>') - 1;
      }
      function str(s) {
        used++;
        if (!stringAt.has(s)) stringAt.set(s, strings.push(s) - 1);
        return stringAt.get(s);
      }
      function sheet(name) {
        const sh = { name: name, cols: [], rows: new Map(), merges: [], rules: [], breaks: [] };
        sheets.push(sh);
        sh.row = function (r, ht) {
          let row = sh.rows.get(r);
          if (!row) { row = { ht: 0, cells: new Map() }; sh.rows.set(r, row); }
          if (ht) row.ht = ht;
          return row;
        };
        // v: a number, text, or nothing. f: a formula, with v as what it comes to.
        sh.set = function (r, c, v, s, f) { sh.row(r).cells.set(c, { v: v, s: s || 0, f: f || '' }); };
        sh.pad = function (r, c1, c2, s) { for (let c = c1; c <= c2; c++) if (!sh.row(r).cells.has(c)) sh.set(r, c, null, s); };
        sh.merge = function (r1, c1, r2, c2) { sh.merges.push(range(r1, c1, r2, c2)); };
        sh.height = function (r1, r2) { let pts = 0; for (let r = r1; r <= r2; r++) pts += (sh.rows.get(r) || {}).ht || 15; return pts; };
        return sh;
      }
      function cellXml(r, c, cell) {
        const at = ' r="' + ref(r, c) + '"' + (cell.s ? ' s="' + cell.s + '"' : ''), v = cell.v;
        if (cell.f) {
          return typeof v === 'number' && Number.isFinite(v)
            ? '<c' + at + '><f>' + x(cell.f) + '</f><v>' + v + '</v></c>'
            : '<c' + at + ' t="str"><f>' + x(cell.f) + '</f><v>' + x(v) + '</v></c>';
        }
        if (typeof v === 'number' && Number.isFinite(v)) return '<c' + at + '><v>' + v + '</v></c>';
        if (v == null || v === '') return '<c' + at + '/>';
        return '<c' + at + ' t="s"><v>' + str(String(v)) + '</v></c>';
      }
      function sheetXml(sh, n) {
        let data = '', maxR = 0, maxC = 0, prio = 1;
        for (const r of Array.from(sh.rows.keys()).sort((a, b) => a - b)) {
          const row = sh.rows.get(r);
          maxR = Math.max(maxR, r);
          data += '<row r="' + (r + 1) + '"' + (row.ht ? ' ht="' + row.ht + '" customHeight="1"' : '') + '>';
          for (const c of Array.from(row.cells.keys()).sort((a, b) => a - b)) { maxC = Math.max(maxC, c); data += cellXml(r, c, row.cells.get(c)); }
          data += '</row>';
        }
        let out = HEAD + '<worksheet xmlns="' + NS + '" xmlns:r="' + REL + '">';
        if (sh.fitWidth) out += '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>';
        out += '<dimension ref="' + range(0, 0, maxR, maxC) + '"/><sheetViews><sheetView' + (n === 0 ? ' tabSelected="1"' : '') + ' workbookViewId="0">';
        if (sh.freeze) {
          const fr = sh.freeze[0], fc = sh.freeze[1], pane = fr && fc ? 'bottomRight' : fr ? 'bottomLeft' : 'topRight';
          out += '<pane' + (fc ? ' xSplit="' + fc + '"' : '') + (fr ? ' ySplit="' + fr + '"' : '') + ' topLeftCell="' + ref(fr, fc) + '" activePane="' + pane + '" state="frozen"/>' +
            '<selection pane="' + pane + '" activeCell="' + ref(fr, fc) + '" sqref="' + ref(fr, fc) + '"/>';
        }
        out += '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>';
        if (sh.cols.length) out += '<cols>' + sh.cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>';
        out += '<sheetData>' + data + '</sheetData>';
        if (sh.filter) out += '<autoFilter ref="' + range.apply(null, sh.filter) + '"/>';
        if (sh.merges.length) out += '<mergeCells count="' + sh.merges.length + '">' + sh.merges.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>';
        for (const g of sh.rules) {
          out += '<conditionalFormatting sqref="' + range.apply(null, g.at) + '">' + g.rules.map(q => '<cfRule type="expression" dxfId="' + q.dxf + '" priority="' + (prio++) + '"' +
            (q.stop ? ' stopIfTrue="1"' : '') + '><formula>' + x(q.formula) + '</formula></cfRule>').join('') + '</conditionalFormatting>';
        }
        out += '<pageMargins left="0.25" right="0.25" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>' +
          '<pageSetup paperSize="1" orientation="' + (sh.landscape ? 'landscape' : 'portrait') + '"' +
          (sh.fitWidth ? ' fitToWidth="1" fitToHeight="0"' : sh.scale ? ' scale="' + sh.scale + '"' : '') + '/>';
        if (sh.breaks.length) {
          out += '<rowBreaks count="' + sh.breaks.length + '" manualBreakCount="' + sh.breaks.length + '">' +
            sh.breaks.map(r => '<brk id="' + r + '" max="16383" man="1"/>').join('') + '</rowBreaks>';
        }
        if (sh.image) out += '<drawing r:id="rId1"/>';
        if (sh.table) out += '<tableParts count="1"><tablePart r:id="rId' + (sh.image ? 2 : 1) + '"/></tableParts>';
        return out + '</worksheet>';
      }
      // A picture set at a cell: r, c, then pixels in from that cell's corner, and its size in pixels.
      function drawingXml(im) {
        const size = '<a:ext cx="' + Math.round(im.w * EMU) + '" cy="' + Math.round(im.h * EMU) + '"/>';
        return HEAD + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
          '<xdr:oneCellAnchor><xdr:from><xdr:col>' + im.c + '</xdr:col><xdr:colOff>' + Math.round(im.dx * EMU) + '</xdr:colOff><xdr:row>' + im.r + '</xdr:row><xdr:rowOff>' + Math.round(im.dy * EMU) + '</xdr:rowOff></xdr:from>' +
          '<xdr:ext cx="' + Math.round(im.w * EMU) + '" cy="' + Math.round(im.h * EMU) + '"/>' +
          '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="' + x(im.name) + '"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
          '<xdr:blipFill><a:blip xmlns:r="' + REL + '" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
          '<xdr:spPr><a:xfrm><a:off x="0" y="0"/>' + size + '</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>' +
          '<xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';
      }
      // A real Excel table: its header row, its rows, and the columns that work themselves out.
      function tableXml(t, id) {
        const at = range.apply(null, t.at);
        return HEAD + '<table xmlns="' + NS + '" id="' + id + '" name="' + t.name + '" displayName="' + t.name + '" ref="' + at + '" totalsRowShown="0">' +
          '<autoFilter ref="' + at + '"/><tableColumns count="' + t.columns.length + '">' +
          t.columns.map((c, i) => '<tableColumn id="' + (i + 1) + '" name="' + x(c.name) + '"' + (c.dxf != null ? ' dataDxfId="' + c.dxf + '"' : '') +
            (c.formula ? '><calculatedColumnFormula>' + x(c.formula) + '</calculatedColumnFormula></tableColumn>' : '/>')).join('') +
          '</tableColumns><tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/></table>';
      }
      function rels(list) {
        return HEAD + '<Relationships xmlns="' + PKG + '">' + list.map((q, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + q[0] + '" Target="' + q[1] + '"/>').join('') + '</Relationships>';
      }
      function blob() {
        const files = [], add = (name, data) => files.push({ name: name, data: typeof data === 'string' ? enc.encode(data) : data });
        const quoted = sh => "'" + sh.name.replace(/'/g, "''") + "'";
        let types = '', names = '', pics = 0, tables = 0;
        const parts = [];
        sheets.forEach((sh, i) => {
          const mine = [];
          const xml = sheetXml(sh, i);
          if (sh.image) {
            pics++;
            mine.push([REL + '/drawing', '../drawings/drawing' + pics + '.xml']);
            parts.push(['xl/drawings/drawing' + pics + '.xml', drawingXml(sh.image)],
              ['xl/drawings/_rels/drawing' + pics + '.xml.rels', rels([[REL + '/image', '../media/image' + pics + '.png']])],
              ['xl/media/image' + pics + '.png', sh.image.bytes]);
            types += '<Override PartName="/xl/drawings/drawing' + pics + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
          }
          if (sh.table) {
            tables++;
            mine.push([REL + '/table', '../tables/table' + tables + '.xml']);
            parts.push(['xl/tables/table' + tables + '.xml', tableXml(sh.table, tables)]);
            types += '<Override PartName="/xl/tables/table' + tables + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>';
          }
          parts.push(['xl/worksheets/sheet' + (i + 1) + '.xml', xml]);
          if (mine.length) parts.push(['xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', rels(mine)]);
          types += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
          if (sh.filter) names += '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">' + x(quoted(sh)) + '!' + fixed.apply(null, sh.filter) + '</definedName>';
          if (sh.area) names += '<definedName name="_xlnm.Print_Area" localSheetId="' + i + '">' + x(quoted(sh)) + '!' + fixed.apply(null, sh.area) + '</definedName>';
          if (sh.titles) names += '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + x(quoted(sh)) + '!$' + (sh.titles[0] + 1) + ':$' + (sh.titles[1] + 1) + '</definedName>';
        });
        add('[Content_Types].xml', HEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
          (pics ? '<Default Extension="png" ContentType="image/png"/>' : '') +
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
          '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' + types + '</Types>');
        add('_rels/.rels', rels([[REL + '/officeDocument', 'xl/workbook.xml']]));
        add('xl/workbook.xml', HEAD + '<workbook xmlns="' + NS + '" xmlns:r="' + REL + '"><workbookPr/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="15600"/></bookViews><sheets>' +
          sheets.map((sh, i) => '<sheet name="' + x(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' +
          (names ? '<definedNames>' + names + '</definedNames>' : '') + '<calcPr calcId="191029"/></workbook>');
        add('xl/_rels/workbook.xml.rels', rels(sheets.map((sh, i) => [REL + '/worksheet', 'worksheets/sheet' + (i + 1) + '.xml'])
          .concat([[REL + '/styles', 'styles.xml'], [REL + '/sharedStrings', 'sharedStrings.xml']])));
        for (const p of parts) add(p[0], p[1]);
        add('xl/styles.xml', HEAD + '<styleSheet xmlns="' + NS + '">' +
          (fmts.length ? '<numFmts count="' + fmts.length + '">' + fmts.map((f, i) => '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + x(f) + '"/>').join('') + '</numFmts>' : '') +
          '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts><fills count="' + fills.length + '">' + fills.join('') + '</fills>' +
          '<borders count="' + borders.length + '">' + borders.join('') + '</borders>' +
          '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
          '<cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs>' +
          '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
          '<dxfs count="' + dxfs.length + '">' + dxfs.join('') + '</dxfs>' +
          '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>');
        add('xl/sharedStrings.xml', HEAD + '<sst xmlns="' + NS + '" count="' + used + '" uniqueCount="' + strings.length + '">' +
          strings.map(s => '<si><t xml:space="preserve">' + x(s) + '</t></si>').join('') + '</sst>');
        return zip(files);
      }
      return { style: style, dxf: dxf, colDxf: colDxf, sheet: sheet, blob: blob };
    }
    return { book: book, serial: serial };
  })();

  function jobCode() { return S.site && typeof S.site.job === 'string' ? clean(S.site.job).toUpperCase() : ''; }
  function usDay(iso) { return iso.slice(5, 7) + '/' + iso.slice(8, 10) + '/' + iso.slice(0, 4); }
  function fileName(what) { return clean((jobCode() + ' ' + what + ' ' + usDay(today()).replace(/\//g, '-')).replace(/[\\/:*?"<>|]/g, ' ')) + '.xlsx'; }
  function wholeOr2(n, whole, two) { return Number.isInteger(num(n)) ? whole : two; }
  function colPx(w) { return Math.floor(w * 7 + 5); }     // a column's width on screen, at the workbook's plain font

  // The two-week field look-ahead, laid out as the field prepares it: one block a week, then the requests behind it.
  function lookaheadBook(w1, logo) {
    const NAVY = '174478', PALE = 'E8F1FA', MID = 'D4E4F3', INK = '18283B';
    const B = XL.book({ name: 'Calibri', sz: 11 }, { name: 'Arial', sz: 11 });
    const st = {
      title: B.style({ font: { b: 1, sz: 16, color: 'FFFFFF' }, fill: NAVY, h: 'left', v: 'center', indent: 1 }),
      label: B.style({ border: 'lrtb', v: 'center' }),
      monday: B.style({ fill: PALE, border: 'lrtb', fmt: 'mmmm\\ d\\,\\ yyyy', h: 'center', v: 'center' }),
      band: B.style({ font: { b: 1, color: 'FFFFFF' }, fill: NAVY, h: 'left', v: 'center', indent: 1 }),
      day: B.style({ font: { b: 1, color: NAVY }, fill: MID, h: 'center', v: 'center' }),
      date: B.style({ font: { b: 1 }, border: 'lrtb', fmt: 'mmm\\ d', h: 'center', v: 'center' }),
      side: B.style({ font: { b: 1 }, fill: PALE, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      work: B.style({ font: { color: INK }, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      crew: B.style({ font: { b: 1, color: INK }, border: 'lrtb', fmt: '0\\ "people"', h: 'center', v: 'center', wrap: 1 }),
      line: B.style({ border: 'lrtb', fmt: 49, h: 'left', v: 'center', indent: 1 }),
      head: B.style({ font: { b: 1, color: NAVY }, fill: MID, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      text: B.style({ border: 'lrtb', h: 'left', v: 'center' }),
      mid: B.style({ border: 'lrtb', h: 'center', v: 'center' }),
      when: B.style({ border: 'lrtb', fmt: 'mm/dd/yyyy', h: 'center', v: 'center' }),
      whole: B.style({ border: 'lrtb', fmt: 3, h: 'right', v: 'center' }),
      two: B.style({ border: 'lrtb', fmt: 4, h: 'right', v: 'center' })
    };
    const weekList = [w1, addDays(w1, 7)], job = jobCode();
    const all = Array.from(S.requests.values()).sort(byNeeded);
    const by = [];
    for (const w of weekList) { const p = S.plan.get(w); if (p && p.byName && by.indexOf(p.byName) < 0) by.push(p.byName); }
    if (!by.length && S.me && S.me.name) by.push(S.me.name);

    const sh = B.sheet('Two Week Calendar');
    sh.cols = [23, 25, 25, 25, 25, 25, 25];
    sh.row(0, 42); sh.set(0, 0, 'MAGNUM ELECTRIC | ' + (job ? job + ' ' : '') + 'TWO-WEEK FIELD LOOK AHEAD', st.title); sh.pad(0, 1, 6, st.title); sh.merge(0, 0, 0, 6);
    sh.row(1, 21.6); sh.set(1, 0, 'Prepared by:', st.label); sh.set(1, 1, by.join(' - '), st.label); sh.pad(1, 2, 3, st.label); sh.merge(1, 1, 1, 3);
    sh.row(2, 19.2); sh.set(2, 0, 'Week 1 Monday:', st.label); sh.set(2, 1, XL.serial(w1), st.monday); sh.pad(2, 2, 4, st.monday); sh.merge(2, 1, 2, 4);
    sh.row(3, 9);
    let r = 4, tallest = 0;
    weekList.forEach((week, k) => {
      if (k) { sh.breaks.push(r); sh.row(r, 9); r++; }
      const top = r, p = S.plan.get(week), work = p && p.work ? p.work : '';
      sh.row(r, 19.2); sh.set(r, 0, 'WEEK ' + (k + 1), st.band); sh.pad(r, 1, 6, st.band); sh.merge(r, 0, r, 6); r++;
      sh.row(r, 17.55); sh.set(r, 0, null, st.day); DAY_NAMES.forEach((d, i) => sh.set(r, i + 1, d, st.day)); r++;
      sh.row(r, 25.8); sh.set(r, 0, null, st.day);
      DAY_NAMES.forEach((d, i) => sh.set(r, i + 1, XL.serial(week) + i, st.date, 'IF($B$3="","",$B$3+' + (k * 7 + i) + ')')); r++;
      sh.row(r, Math.max(34, Math.ceil(work.length / 115) * 15 + 8)); sh.set(r, 0, 'Work planned / location', st.side);
      sh.set(r, 1, work, st.work); sh.pad(r, 2, 6, st.work); sh.merge(r, 1, r, 6); r++;
      sh.row(r, 24); sh.set(r, 0, 'Manpower needed', st.side);
      crewOf(week).forEach((c, i) => sh.set(r, i + 1, /^\d{1,4}$/.test(c) ? Number(c) : c, st.crew)); r++;
      for (const g of [['Materials needed', 'material'], ['Equipment needed', 'equipment']]) {
        const lines = linesOf(week, g[1]).map(l => (l.name || '') + (l.qty == null ? '' : ' – ' + lineText(l)));
        if (!lines.length) lines.push('');
        lines.forEach((text, i) => {
          sh.row(r + i, 19.95); sh.set(r + i, 0, i ? null : g[0], st.side);
          sh.set(r + i, 1, text, st.line); sh.pad(r + i, 2, 6, st.line); sh.merge(r + i, 1, r + i, 6);
        });
        if (lines.length > 1) sh.merge(r, 0, r + lines.length - 1, 0);
        r += lines.length;
      }
      tallest = Math.max(tallest, sh.height(0, 3) + sh.height(top, r - 1));
    });
    // Each week prints on its own sheet of paper under the title rows, as large as the longer week allows.
    const wide = sh.cols.reduce((a, w) => a + colPx(w), 0) * 0.75;
    sh.landscape = true;
    sh.scale = Math.max(40, Math.min(100, Math.floor(Math.min(756 / wide, 504 / tallest) * 95)));
    sh.titles = [0, 2];
    sh.area = [0, 0, r - 1, 6];
    if (logo) sh.image = { bytes: logo, name: 'Magnum Electric', r: 0, c: 6, w: 110, h: 40, dx: colPx(25) - 122, dy: 8 };

    const rq = B.sheet('Requests');
    const heads = ['NEEDED BY', 'ITEM', 'QUANTITY', 'UNIT', 'TYPE', 'STATUS', 'PO', 'EXPECTED ON SITE', 'REQUESTED BY', 'REQUESTED ON', 'NOTE'];
    rq.cols = [13, 46, 12, 11, 13, 14, 16, 14, 22, 14, 46];
    rq.row(0, 30);
    heads.forEach((h, c) => rq.set(0, c, h, st.head));
    all.forEach((q, i) => {
      const n = i + 1;
      rq.row(n, 18);
      rq.set(n, 0, XL.serial(q.needed), st.when);
      rq.set(n, 1, q.name || '', st.text);
      rq.set(n, 2, num(q.qty), wholeOr2(q.qty, st.whole, st.two));
      rq.set(n, 3, q.unit || '', st.mid);
      rq.set(n, 4, q.kind === 'equipment' ? 'Equipment' : 'Material', st.mid);
      rq.set(n, 5, (RSTAT[q.status] || RSTAT.open).label, st.mid);
      rq.set(n, 6, q.po || '', st.mid);
      rq.set(n, 7, q.eta ? XL.serial(q.eta) : null, st.when);
      rq.set(n, 8, q.byName || '', st.text);
      rq.set(n, 9, q.at ? XL.serial(isoOf(q.at)) : null, st.when);
      rq.set(n, 10, q.note || '', st.text);
    });
    rq.freeze = [1, 0];
    rq.filter = [0, 0, Math.max(all.length, 1), heads.length - 1];
    if (all.length) {
      rq.rules.push({ at: [1, 0, all.length, heads.length - 1], rules: [{ dxf: B.dxf('FFC7CE'), formula: 'AND($A2<>"",$F2<>"Received",$A2<TODAY())' }] });
    }
    rq.landscape = true; rq.fitWidth = true; rq.titles = [0, 0];
    return B;
  }

  // The material count the way the yard's workbook kept it: what is left works itself out, and a row turns
  // yellow at half gone and red at a tenth left or with nothing received.
  function inventoryBook(logo) {
    const NAVY = '002060', GRAY = 'D9D9D9';
    const B = XL.book({ name: 'Calibri', sz: 11 }, { name: 'Arial', sz: 10 });
    const st = {
      band: B.style({ fill: NAVY }),
      title: B.style({ font: { b: 1, sz: 28, color: 'FFFFFF' }, fill: NAVY, h: 'center', v: 'center' }),
      sub: B.style({ font: { sz: 12, color: 'FFFFFF' }, fill: NAVY, h: 'center', v: 'top' }),
      asof: B.style({ font: { b: 1, sz: 12, color: NAVY }, fill: GRAY, h: 'right', v: 'center', indent: 1 }),
      head: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      name: B.style({ font: { b: 1 }, border: 'lrtb', h: 'left', v: 'center', indent: 1 }),
      mid: B.style({ border: 'lrtb', h: 'center', v: 'center' }),
      whole: B.style({ border: 'lrtb', fmt: 3, h: 'center', v: 'center' }),
      two: B.style({ border: 'lrtb', fmt: 4, h: 'center', v: 'center' }),
      leftWhole: B.style({ font: { b: 1 }, border: 'lrtb', fmt: 3, h: 'center', v: 'center' }),
      leftTwo: B.style({ font: { b: 1 }, border: 'lrtb', fmt: 4, h: 'center', v: 'center' }),
      pct: B.style({ font: { b: 1 }, border: 'lrtb', fmt: 9, h: 'center', v: 'center' }),
      section: B.style({ font: { b: 1 }, border: 'lrtb', h: 'center', v: 'center' })
    };
    const T = 'tblInventory', HEADS = ['MATERIAL', 'TYPE OF MATERIAL', 'QUANTITY RECEIVED', 'UNIT / PACKAGING', 'QUANTITY USED', 'QUANTITY AVAILABLE', '% REMAINING', 'SECTION'];
    const GOT = T + '[[#This Row],[QUANTITY RECEIVED]]';
    const F_LEFT = 'MAX(N(' + GOT + ')-N(' + T + '[[#This Row],[QUANTITY USED]]),0)';
    const F_PCT = 'IF(N(' + GOT + ')>0,' + T + '[[#This Row],[QUANTITY AVAILABLE]]/' + GOT + ',"")';
    const items = Array.from(S.items.values()).sort((a, b) => collator.compare(a.name || '', b.name || ''));
    const longest = items.reduce((n, it) => Math.max(n, (it.name || '').length), 0);
    const label = S.site && typeof S.site.label === 'string' ? S.site.label.replace(/\s*·\s*/g, ' - ').toUpperCase() : '';
    const sh = B.sheet('MATERIAL INVENTORY');
    sh.cols = [Math.max(44, Math.min(72, Math.ceil(longest * 1.25) + 4)), 24, 15, 14, 15, 15, 13, 14];
    sh.row(0, 12); sh.pad(0, 0, 7, st.band);
    sh.row(1, 44); sh.set(1, 0, 'MATERIAL INVENTORY', st.title); sh.pad(1, 1, 5, st.title); sh.pad(1, 6, 7, st.band); sh.merge(1, 0, 1, 5);
    sh.row(2, 26); sh.set(2, 0, label, st.sub); sh.pad(2, 1, 5, st.sub); sh.pad(2, 6, 7, st.band); sh.merge(2, 0, 2, 5);
    sh.row(3, 6);
    sh.row(4, 21); sh.set(4, 0, 'CURRENT INVENTORY – ' + usDay(today()), st.asof); sh.pad(4, 1, 7, st.asof); sh.merge(4, 0, 4, 7);
    sh.row(5, 6);
    const H = 6, first = H + 1;
    sh.row(H, 30);
    HEADS.forEach((h, c) => sh.set(H, c, h, st.head));
    const rows = items.length ? items : [null];     // a table keeps one row even when the yard is empty
    rows.forEach((it, i) => {
      const r = first + i;
      sh.row(r, 18);
      if (!it) { sh.pad(r, 0, 0, st.name); sh.pad(r, 1, 4, st.mid); sh.set(r, 5, 0, st.leftWhole, F_LEFT); sh.set(r, 6, '', st.pct, F_PCT); sh.pad(r, 7, 7, st.section); return; }
      const got = num(it.received), gone = num(it.used), left = avail(it), whole = Number.isInteger(got) && Number.isInteger(gone);
      sh.set(r, 0, it.name || '', st.name);
      sh.set(r, 1, it.type || '', st.mid);
      sh.set(r, 2, got, wholeOr2(got, st.whole, st.two));
      sh.set(r, 3, it.unit || '', st.mid);
      sh.set(r, 4, gone, wholeOr2(gone, st.whole, st.two));
      sh.set(r, 5, left, whole ? st.leftWhole : st.leftTwo, F_LEFT);
      sh.set(r, 6, got > 0 ? left / got : '', st.pct, F_PCT);
      sh.set(r, 7, it.section || '', st.section);
    });
    const last = first + rows.length - 1, n = first + 1;     // n: the first material's row as Excel numbers it
    const WHOLE = [3, '#,##0'], mid = B.colDxf({ h: 'center' }), count = B.colDxf({ h: 'center', fmt: WHOLE });
    const dress = [B.colDxf({ b: 1, h: 'left', indent: 1 }), mid, count, mid, count, B.colDxf({ b: 1, h: 'center', fmt: WHOLE }),
      B.colDxf({ b: 1, h: 'center', fmt: [9, '0%'] }), B.colDxf({ b: 1, h: 'center' })];
    sh.table = { name: T, at: [H, 0, last, 7], columns: HEADS.map((h, c) => ({ name: h, dxf: dress[c], formula: c === 5 ? F_LEFT : c === 6 ? F_PCT : '' })) };
    sh.rules.push({ at: [first, 0, last + 250, 7], rules: [
      { dxf: B.dxf('FF4B4B', 'FFFFFF'), formula: 'AND(ISNUMBER($G' + n + '),$G' + n + '<=0.1)', stop: true },
      { dxf: B.dxf('FFEB3B', '000000'), formula: 'AND(ISNUMBER($G' + n + '),$G' + n + '<=0.5)' },
      { dxf: B.dxf('FF4B4B', 'FFFFFF'), formula: 'AND($A' + n + '<>"",N($C' + n + ')=0)' }
    ] });
    sh.freeze = [first, 1];
    sh.fitWidth = true; sh.titles = [H, H];
    if (logo) sh.image = { bytes: logo, name: 'Magnum Electric', r: 1, c: 6, w: 165, h: 60, dx: Math.max(4, Math.round((colPx(13) + colPx(14) - 165) / 2)), dy: 10 };
    return B;
  }

  async function logoPng() {
    try {
      const res = await fetch('assets/magnum-logo-horizontal-white.png');
      return res.ok ? new Uint8Array(await res.arrayBuffer()) : null;
    } catch (e) {
      return null;      // the sheet is still worth having without the logo
    }
  }
  async function exportBook(btn, name, build) {
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const file = build(await logoPng()).blob();
      await S.downloads.save({ filename: name, data: file });
    } catch (e) {
      toast('The file could not be saved from this view.');
    } finally {
      btn.disabled = false;
    }
  }
  function exportLookahead(ev) {
    if (!canView('plan')) return;
    exportBook(ev.currentTarget, fileName('Field Calendar and Requests'), logo => lookaheadBook(weekStart(), logo));
  }
  $('#exp-requests').addEventListener('click', exportLookahead);
  $('#btn-export').addEventListener('click', exportLookahead);
  $('#exp-inventory').addEventListener('click', ev => {
    if (!can('inv')) return;
    exportBook(ev.currentTarget, fileName('Material Inventory'), inventoryBook);
  });
  $('#exp-activity').addEventListener('click', () => {
    const rows = [['DATE', 'ACTIVITY', 'MATERIAL', 'QUANTITY', 'UNIT / PACKAGING', 'ISSUED TO / SUPPLIER', 'TICKET / PO', 'NOTE', 'LOGGED BY', 'LOGGED AT']];
    for (const e of S.log) {
      const q = num(e.qty);
      const signed = e.kind === 'issue' || e.kind === 'remove' ? -Math.abs(q) : q;
      rows.push([e.date || isoOf(e.at), (KIND[e.kind] || KIND.note).label, e.itemName || '', e.kind === 'note' ? '' : signed, e.unit || '', e.who || '', e.ref || '', e.note || '', e.byName || '', e.at ? new Date(e.at).toLocaleString('en-US') : '']);
    }
    saveFile('material-activity-' + today() + '.csv', toCsv(rows));
  });
  /* ---------- sign in ---------- */

  const GATE = { mode: 'wait', msg: '' };
  function showGate(mode, msg) {
    GATE.mode = mode;
    GATE.msg = msg || '';
    S.gate = true;
    const setup = mode === 'setup', form = setup || mode === 'signin';
    $('#gate-heading').textContent = tr(setup ? 'Create the admin account' : 'Sign in');
    $('#gate-heading').hidden = !form;
    $('#gate-name-wrap').hidden = !setup;
    $('#gate-fields').hidden = !form;
    $('#gate-go').hidden = !form;
    $('#gate-go').textContent = tr(setup ? 'Create account' : 'Sign in');
    $('#gate-pass').setAttribute('autocomplete', setup ? 'new-password' : 'current-password');
    showErr($('#gate-err'), GATE.msg);
    $('#gate-form').hidden = !form && !GATE.msg;
    $('#gate').hidden = false;
    document.body.classList.add('gated');
  }
  function hideGate() {
    S.gate = false;
    $('#gate').hidden = true;
    $('#gate-pass').value = '';
    document.body.classList.remove('gated');
  }
  function signedIn(token, me) {
    S.token = token; keep(TOKEN_KEY, token);
    S.me = me; keep(ME_KEY, JSON.stringify(me));
    S.db = true;
    S.canWrite = can('inv_edit');
    resetData();
    hideGate();
    $('#gate-user').value = '';
    $('#gate-name').value = '';
    if (!canView(S.view)) S.view = firstView();
    // Keep the address in step with the tab on screen, or the link to the tab named in the address would do nothing.
    try { if (!S.pendingCode && location.hash !== '#' + S.view) history.replaceState(null, '', '#' + S.view); } catch (e) { /* the address is a convenience */ }
    schedule();
    syncNow();
    poll();
  }
  function signedOut(msg) {
    S.token = ''; keep(TOKEN_KEY, ''); keep(ME_KEY, '');
    S.me = null; S.db = null; S.canWrite = false;
    S.names = {};
    resetData();
    stopLive();
    for (const d of document.querySelectorAll('dialog[open]')) closeDialog(d);
    // Nothing the last person could see stays in the page for the next one on this device.
    for (const box of document.querySelectorAll('#rows, #log, #reqs, #plan-weeks, #users, #type-chips, #found-card, #found-actions, datalist')) { box.replaceChildren(); delete box.dataset.sig; }
    for (const f of document.querySelectorAll('dialog form, #site-form')) f.reset();
    for (const n of document.querySelectorAll('#me-name, #me-role, #count-line, #log-count, #req-count, #txn-item, #txn-after, #order-item, #rq-stock, #site-label, #list-empty, #plan-week, #line-week, #week-range, #req-open-n')) n.textContent = '';
    for (const n of document.querySelectorAll('.tile .n')) n.textContent = '0';
    delete $('#site-input').dataset.sig;
    delete $('#job-input').dataset.sig;
    S.site = null; S.banner = '';
    S.q = ''; S.logQ = ''; S.type = ''; S.section = ''; S.status = 'all'; S.noCode = false; S.logKind = '';
    S.reqStatus = 'all'; S.reqWeek = ''; S.reqConfirm = null; S.planOpen.clear(); S.usersErr = '';
    $('#q').value = ''; $('#log-q').value = '';
    $('#btn-add').hidden = true; $('#btn-request').hidden = true;
    for (const o of Array.from($('#f-section').options).slice(1)) o.remove();
    showGate('signin', msg || '');
    schedule();
  }
  async function start() {
    render();
    if (!configured()) { showGate('config', 'This app is not connected to its database yet.'); return; }
    const t = kept(TOKEN_KEY);
    if (t) {
      S.token = t; S.db = true;
      try { S.me = JSON.parse(kept(ME_KEY) || 'null'); } catch (e) { S.me = null; }
      S.canWrite = can('inv_edit');
      poll();
      schedule();
      await syncNow();
      if (S.token) return;
      // The saved sign-in was turned down. If the database has no accounts at all, this is a first-time setup.
      try {
        const st = await rpc('mm_status', {});
        if (st && st.setup && !S.token) showGate('setup', '');
      } catch (e) { /* the sign-in form is already up */ }
      return;
    }
    showGate('wait', '');
    try {
      const st = await rpc('mm_status', {});
      showGate(st && st.setup ? 'setup' : 'signin', '');
    } catch (e) {
      showGate('signin', explain(e));
    }
    if (!TOUCH.matches) (GATE.mode === 'setup' ? $('#gate-name') : $('#gate-user')).focus();
  }
  $('#gate-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (GATE.mode !== 'signin' && GATE.mode !== 'setup') return;
    const form = ev.currentTarget, err = $('#gate-err'), setup = GATE.mode === 'setup';
    const name = clean($('#gate-name').value), user = $('#gate-user').value.trim(), pass = $('#gate-pass').value;
    if (setup && !name) { showErr(err, 'Enter a name.'); $('#gate-name').focus(); return; }
    if (!user) { showErr(err, 'Enter your username.'); $('#gate-user').focus(); return; }
    if (!pass) { showErr(err, 'Enter your password.'); $('#gate-pass').focus(); return; }
    if (setup && pass.length < 8) { showErr(err, 'Passwords need at least 8 characters.'); $('#gate-pass').focus(); return; }
    showErr(err, '');
    busy(form, true);
    try {
      const out = setup
        ? await rpc('mm_setup', { p_username: user, p_name: name, p_password: pass })
        : await rpc('mm_login', { p_username: user, p_password: pass });
      signedIn(out.token, out.me);
    } catch (e) {
      if (e.code === 'setup_done') showGate('signin', explain(e));
      else { GATE.msg = explain(e); showErr(err, GATE.msg); if (e.code === 'bad_login' || e.code === 'locked') $('#gate-pass').value = ''; }
    } finally {
      busy(form, false);
    }
  });

  /* ---------- requests ---------- */

  const RSTAT = {
    open: { label: 'Not ordered', cls: 's-open' },
    ordered: { label: 'Ordered', cls: 's-ordered' },
    received: { label: 'Received', cls: 's-received' }
  };
  // The open request dialog (null id = new). "again" is set once the person has been told the same thing is already
  // asked for or on order, so the next press of Send goes ahead.
  const R = { id: null, kind: 'material', again: false, dup: null };
  // Two requests are for the same thing when they are tied to the same yard material or carry the same name.
  function sameThing(a, b) {
    if ((a.kind === 'equipment') !== (b.kind === 'equipment')) return false;
    return (!!a.itemId && a.itemId === b.itemId) || (!!up(a.name) && up(a.name) === up(b.name));
  }
  // A request that is waiting while the same thing is already on order, or was asked for earlier and still waits.
  function isRepeat(r) {
    if (r.status !== 'open') return false;
    for (const x of S.requests.values()) {
      if (x.id === r.id || !sameThing(x, r)) continue;
      if (x.status === 'ordered') return true;
      if (x.status === 'open' && (num(x.at) < num(r.at) || (num(x.at) === num(r.at) && num(x.id) < num(r.id)))) return true;
    }
    return false;
  }
  function reqAgain(on) {
    R.again = !!on;
    if (!on) R.dup = null;
    $('#req-save').textContent = tr(R.id != null ? 'Save' : R.again ? 'Send anyway' : 'Send request');
  }

  /* The draft email. With no mail service set up, the page writes the email about a request and the person's own
     mail app sends it: a mailto link addressed to the list. Written in English, like the exports. */
  function draftTo() { return Array.isArray(S.mailTo) ? S.mailTo.filter(a => typeof a === 'string' && a) : []; }
  function plainDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + m[2] + '/' + m[3] + '/' + m[1];
  }
  // The same thing already on order, or asked for earlier and still waiting, as far as this person can see.
  function earlierSame(r) {
    let hit = null;
    for (const x of S.requests.values()) {
      if (x.id === r.id || !sameThing(x, r)) continue;
      if (x.status === 'ordered') return x;
      if (x.status === 'open' && !hit && (r.id == null || num(x.id) < num(r.id))) hit = x;
    }
    return hit;
  }
  function draftLink(r, known) {
    const to = draftTo();
    if (!to.length || !r) return '';
    const amount = q => fmt(q.qty) + (q.unit ? ' ' + q.unit : '');
    const it = r.kind === 'equipment' || !can('inv') ? null : (r.itemId && S.items.get(r.itemId)) || itemByName(r.name);
    const d = known || earlierSame(r);
    const job = S.site && typeof S.site.job === 'string' ? S.site.job : '';
    const lines = [
      (r.name || '') + (r.kind === 'equipment' ? ' (equipment)' : ''),
      'Quantity: ' + amount(r),
      'Needed by: ' + plainDay(r.needed),
      'Requested by: ' + (r.byName || '')
    ];
    if (r.note) lines.push('Notes: ' + r.note);
    if (it) lines.push('In the yard: ' + fmt(avail(it)) + (it.unit ? ' ' + it.unit : ''));
    if (d) {
      lines.push(d.status === 'ordered'
        ? 'Already ordered: ' + amount(d) + (d.po ? ', PO ' + d.po : '')
        : 'Already requested: ' + amount(d) + (d.byName ? ' by ' + d.byName : '') + ', not ordered yet');
    }
    const link = appLink();
    if (link) lines.push('', 'Open requests: ' + link + '#requests');
    const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(r.needed || '');
    const subject = (job ? job + ' ' : '') + 'request: ' + amount(r) + ' ' + (r.name || '') + (m ? ', needed ' + m[1] + '/' + m[2] : '');
    return 'mailto:' + to.map(a => encodeURIComponent(a).replace(/%40/g, '@')).join(',')
      + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
  }
  // Hands the link to the phone or computer, which opens its mail app on a new message.
  function openDraft(href) {
    if (!href) return;
    const a = document.createElement('a');
    a.href = href;
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
  }
  const O = { id: null };     // open "mark ordered" dialog
  function addDays(iso, n) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return isoOf(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n).getTime());
  }
  function fmtLongDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
  }
  const NAMES = { key: '', ids: new Map() };
  function itemByName(name) {
    const n = up(name);
    if (!n) return null;
    const key = S.rev + '|' + S.items.size;
    if (NAMES.key !== key) {
      NAMES.ids = new Map();
      for (const it of S.items.values()) { const k = up(it.name); if (k && !NAMES.ids.has(k)) NAMES.ids.set(k, it.id); }
      NAMES.key = key;
    }
    const it = S.items.get(NAMES.ids.get(n));
    if (it && up(it.name) === n) return it;
    for (const x of S.items.values()) if (up(x.name) === n) return x;   // renamed since the index was built
    return null;
  }
  /* ---------- finding a material by name ----------
     A material box finds names as someone types: the yard's own materials, the takeoff names and the common list
     (catalog.js), best match first. The words can come in any order, and the different words crews use for the
     same thing find the same names. */

  // One spelling for words that mean the same thing.
  const SAME = {
    PIPE: 'CONDUIT', STICK: 'CONDUIT', COND: 'CONDUIT', SCHEDULE: 'SCH', SCHED: 'SCH',
    ELL: 'ELBOW', ELB: 'ELBOW', BEND: 'ELBOW', BND: 'ELBOW', SWEEP: 'ELBOW',
    COUPLER: 'COUPLING', CPLG: 'COUPLING', COUP: 'COUPLING', CONN: 'CONNECTOR', ADAPTOR: 'ADAPTER',
    RIDGID: 'RIGID', RGS: 'RIGID', GRC: 'RIGID', RMC: 'RIGID',
    UNISTRUT: 'STRUT', KINDORF: 'STRUT', CHANNEL: 'STRUT', CHNL: 'STRUT', SLT: 'SLOTTED',
    SEALTITE: 'LIQUIDTIGHT', LFMC: 'LIQUIDTIGHT', GREENFIELD: 'FLEX', FMC: 'FLEX', FLEXIBLE: 'FLEX',
    ROMEX: 'NM', MCM: 'KCMIL', KCM: 'KCMIL', GLUE: 'CEMENT',
    GROUNDING: 'GROUND', GND: 'GROUND', GRD: 'GROUND', GRND: 'GROUND', KO: 'KNOCKOUT', WP: 'WEATHERPROOF',
    ALUM: 'ALUMINUM', AL: 'ALUMINUM', CU: 'COPPER', GALV: 'GALVANIZED', SS: 'STAINLESS',
    RECEPT: 'RECEPTACLE', RECEP: 'RECEPTACLE', OUTLET: 'RECEPTACLE', BRKR: 'BREAKER', DISCO: 'DISCONNECT', XFMR: 'TRANSFORMER',
    SAWZALL: 'RECIPROCATING SAW', TAPCON: 'CONCRETE SCREW', TEK: 'SELF DRILLING', MYERS: 'WATERTIGHT HUB', ERICKSON: '3 PIECE COUPLING',
    POLARIS: 'MULTI TAP', WAGO: 'LEVER WIRE CONNECTOR', QUAZITE: 'HANDHOLE', CADWELD: 'EXOTHERMIC WELD', KEARNEY: 'SPLIT BOLT'
  };
  const SKIP_WORDS = new Set(['X', 'IN', 'W', 'WITH', 'AND', 'OF', 'FOR', 'TO', 'THE', 'A', 'AN', 'TYPE']);
  // Words that say how much, not what: never the word that says what a thing is.
  const MEASURES = new Set(['KCMIL', 'AWG', 'LB', 'TPI', 'GRIT', 'KVA', 'OZ', 'GALLON', 'QUART', 'PINT', 'MIL', 'CAL', 'G']);
  const DECIMALS = { '5': '1/2', '50': '1/2', '25': '1/4', '75': '3/4', '125': '1/8', '375': '3/8', '625': '5/8', '875': '7/8' };
  const COUNT_WORDS = { ONE: '1', TWO: '2', THREE: '3', FOUR: '4' };
  function singular(w) {
    if (w.length < 4 || !/[A-Z]S$/.test(w) || /SS$/.test(w)) return w;
    return /(?:CH|SH|X|SS)ES$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
  }
  // A name or a search, as the words and sizes it is compared by: 4" SCH 40 PVC PIPE gives 4, SCH, 40, PVC, CONDUIT.
  function nameTokens(text) {
    let s = String(text == null ? '' : text).toUpperCase();
    s = s.replace(/[‘’′]/g, "'").replace(/[“”″]|''/g, '"').replace(/[°º]/g, ' ');
    s = s.replace(/(^|[^\d.\/-])(\d*)\.(\d+)(?![\d\/])/g, (m, pre, a, b) => {      // 1.5 is 1-1/2
      const f = DECIMALS[b];
      return f ? pre + (Number(a) > 0 ? a + '-' + f : f) : m;
    });
    s = s.replace(/(^|[^\d\/.-])(\d+) (\d+\/(?:2|4|8|16))(?![\d\/])/g, '$1$2-$3');     // 1 1/4 is 1-1/4
    s = s.replace(/(\d)\s*[X*]\s*(?=\d)/g, '$1 X ');                                   // 12X12X6
    s = s.replace(/(\d)\s*(?:INCH(?:ES)?|IN)(?![A-Z])/g, '$1 ').replace(/(\d)\s*(?:FEET|FOOT|FT)(?![A-Z])/g, '$1 ')
      .replace(/(\d)\s*(?:OUGHT|AUGHT)(?![A-Z])/g, '$1/0')
      .replace(/(\d)\s*DEG(?:REES?)?(?![A-Z])/g, '$1 ').replace(/(\d)D(?![A-Z\d])/g, '$1 ').replace(/(\d)'?S(?![A-Z\d])/g, '$1 ')     // 90D, 90S
      .replace(/(\d)"?\s?R(?:AD(?:IUS)?)?(?![A-Z\d])/g, '$1R ')
      .replace(/(\d)\s*AMPS?(?![A-Z])/g, '$1A ').replace(/(\d)\s*VOLTS?(?![A-Z])/g, '$1V ').replace(/(\d)\s*POLES?(?![A-Z])/g, '$1P ')
      .replace(/(\d)\s*(?:GAUGE|GA)(?![A-Z])/g, '$1G ').replace(/(\d) G(?![A-Z\d])/g, '$1G ')
      .replace(/(\d)\s*CONDUCTORS?(?![A-Z])/g, '$1/C ').replace(/(\d)C(?![A-Z\d])/g, '$1/C ');
    s = s.replace(/\bALL[- ]?THREAD\b/g, 'THREADED ROD')
      .replace(/\b(?:SEAL|LIQUID)[- ]?TI(?:GH)?TE?\b/g, 'LIQUIDTIGHT')
      .replace(/\bLONG[- ]LINE\b|\bL\/LINE\b/g, 'LONGLINE')
      .replace(/\bLOCK[- ]NUT/g, 'LOCKNUT')
      .replace(/\bWIRENUT/g, 'WIRE NUT')
      .replace(/\b(?:ZIP|TIE)[- ]?(?:TIES?|WRAPS?)\b|\bTY[- ]?RAPS?\b/g, 'CABLE TIE')
      .replace(/\bJET ?LINE\b/g, 'PULL STRING')
      .replace(/\b(?:J|PULL)[- ]?BOX(?:ES)?\b/g, 'JUNCTION BOX')
      .replace(/\bTERMINAL ADAPT[EO]RS?\b|\bTA'?S?\b/g, 'MALE ADAPTER')
      .replace(/\bN(?:EMA)? ?(1|3R|4X|4|12)\b/g, 'NEMA $1')
      .replace(/\bSCH(?:EDULE|ED)?\.? ?(40|80)\b/g, 'SCH $1')
      .replace(/\b(ONE|TWO|THREE|FOUR)[- ](HOLE|GANG|PIECE|PORT|WAY|POLE)/g, (m, n, w) => COUNT_WORDS[n] + ' ' + w);
    const out = [];
    for (let w of s.match(/\d+-\d+\/\d+|\d+\/C(?![A-Z])|\d+\/\d+|\d+[A-Z]*|[A-Z]+/g) || []) {
      if (/^\d/.test(w)) { out.push(w.replace(/^0+(?=\d)/, '')); continue; }
      if (hasOwn(SAME, w)) w = SAME[w];
      else { const one = singular(w); w = hasOwn(SAME, one) ? SAME[one] : one; }
      for (const part of w.split(' ')) if (part && !SKIP_WORDS.has(part)) out.push(part);
    }
    return out;
  }
  // A name as a row to search: its words, which of them says what the thing is (the last word before any comma,
  // sizes and measures aside), and the words it also answers to.
  function findRow(name, item, from) {
    const tokens = nameTokens(name);
    let head = -1;
    const cut = name.indexOf(',');
    for (let i = (cut < 0 ? tokens.length : Math.min(nameTokens(name.slice(0, cut)).length, tokens.length)) - 1; i >= 0; i--) {
      if (!/^\d/.test(tokens[i]) && !MEASURES.has(tokens[i])) { head = i; break; }
    }
    const row = { name: name, tokens: tokens, head: head < 0 ? '' : tokens[head], item: item || '', from: from };
    if (tokens.indexOf('BARE') >= 0 && tokens.indexOf('COPPER') >= 0) tokens.push('GROUND', 'WIRE');     // bare copper is asked for as ground wire
    if (tokens.indexOf('VINYL') >= 0 && tokens.indexOf('TAPE') >= 0) tokens.push('PHASE');               // and colored vinyl tape as phase tape
    return row;
  }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // How many letters apart two words are, counting a swapped pair as one. Stops counting past max.
  function lettersApart(a, b, max) {
    const n = a.length, m = b.length;
    if (Math.abs(n - m) > max) return max + 1;
    let before = null, prev = [], cur;
    for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      cur = [i];
      let low = i;
      for (let j = 1; j <= m; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
        if (before && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, before[j - 2] + 1);
        cur[j] = v;
        if (v < low) low = v;
      }
      if (low > max) return max + 1;
      before = prev;
      prev = cur;
    }
    return prev[m];
  }

  // The common list, read once. byName finds an entry by its exact name.
  const FIND = { key: '', rows: [], words: null, near: new Map(), common: null, byName: new Map() };
  function commonNames() {
    if (!FIND.common) {
      const src = Array.isArray(window.MM_COMMON) ? window.MM_COMMON : [];
      FIND.common = [];
      for (const c of src) {
        if (!Array.isArray(c) || typeof c[0] !== 'string' || !c[0]) continue;
        const row = findRow(c[0], '', 2);
        row.type = typeof c[1] === 'string' ? c[1] : '';
        row.unit = typeof c[2] === 'string' ? c[2] : '';
        FIND.common.push(row);
        FIND.byName.set(up(row.name), row);
      }
    }
    return FIND.common;
  }
  // A material name that is not in the yard: from the takeoff names, then from the common list. It carries a type and a unit.
  function catalogByName(name) {
    const n = up(name);
    if (!n) return null;
    for (const c of S.catalog) if (up(c.name) === n) return c;
    commonNames();
    return FIND.byName.get(n) || null;
  }
  // Every name a material box can offer: from 0 is the yard, 1 the takeoff, 2 the common list. A name is listed once.
  function findRows() {
    const key = S.rev + '|' + S.items.size + '|' + S.catalog.length + '|' + can('inv');
    if (FIND.key === key) return FIND.rows;
    const seen = new Set(), rows = [];
    if (can('inv')) {
      for (const it of S.items.values()) {
        const n = up(it.name);
        if (n && !seen.has(n)) { seen.add(n); rows.push(findRow(it.name, it.id, 0)); }
      }
    }
    for (const c of S.catalog) {
      const n = up(c.name);
      if (n && !seen.has(n)) { seen.add(n); rows.push(findRow(c.name, '', 1)); }
    }
    for (const c of commonNames()) {
      const n = up(c.name);
      if (!seen.has(n)) { seen.add(n); rows.push(c); }
    }
    FIND.rows = rows;
    FIND.key = key;
    FIND.words = null;
    FIND.near = new Map();
    return rows;
  }
  // The words a typed word can stand for: itself when the names know it, else the known words it is a slip of the finger from.
  function nearWords(w) {
    if (FIND.near.has(w)) return FIND.near.get(w);
    if (!FIND.words) {
      FIND.words = new Set();
      for (const r of FIND.rows) for (const t of r.tokens) if (!/^\d/.test(t)) FIND.words.add(t);
    }
    let out = [w];
    if (w.length >= 4 && !FIND.words.has(w)) {
      let known = false;
      for (const v of FIND.words) if (v.startsWith(w)) { known = true; break; }
      if (!known) {
        const max = w.length >= 8 ? 2 : 1;
        out = [];
        for (const v of FIND.words) if (lettersApart(w, v, max) <= max) out.push(v);
      }
    }
    FIND.near.set(w, out);
    return out;
  }
  // The names that fit what was typed, best first. which: 'yard' for yard materials only, 'new' for names the yard does not have.
  function findNames(text, which) {
    const typed = nameTokens(text);
    if (!typed.length) return [];
    const rows = findRows();
    const open = /\s$/.test(String(text)) ? '' : typed[typed.length - 1];     // the word still being typed
    // A size counts double: a name of another size is further off than a name that lacks one of the words.
    const terms = [];
    let all = 0;
    for (const t of new Set(typed)) {
      const isNum = /^\d/.test(t);
      const alts = isNum ? [t] : nearWords(t);
      if (!alts.length) continue;
      terms.push({ alts: alts, part: t === open || (!isNum && t.length >= 3), w: isNum ? 2 : 1 });
      all += isNum ? 2 : 1;
    }
    if (!terms.length) return [];
    const hits = [];
    let top = 0;
    for (const r of rows) {
      if (which === 'yard' ? r.from !== 0 : which === 'new' ? r.from === 0 : false) continue;
      // A typed word that says what the thing is puts that thing first: CONDUIT finds 4" PVC CONDUIT ahead of 4" PVC LB CONDUIT BODY.
      // So does the size a name opens with: 1 finds 1" EMT ONE HOLE STRAPS ahead of 1-1/2" EMT ONE HOLE STRAPS.
      let m = 0, q = 0, head = 0;
      for (const term of terms) {
        let best = 0;
        for (const a of term.alts) {
          if (r.head && (r.head === a || (term.part && r.head.startsWith(a)))) head += 2;
          else if (term.w === 2 && r.tokens[0] === a) head += 1;
          for (const t of r.tokens) {
            if (t === a) { best = 2; break; }
            if (!best && term.part && t.length > a.length && t.startsWith(a)) best = 1;
          }
          if (best === 2) break;
        }
        if (best) { m += term.w; q += best; }
      }
      if (m) { hits.push({ r: r, m: m, q: q, head: head }); if (m > top) top = m; }
    }
    // Names with every word come alone. When no name has every word, the closest ones are shown.
    const floor = top === all ? top : Math.max(top - 1, Math.ceil(all / 2), 1);
    return hits.filter(h => h.m >= floor)
      .sort((a, b) => b.m - a.m || b.q - a.q || b.head - a.head || a.r.from - b.r.from || a.r.tokens.length - b.r.tokens.length || collator.compare(a.r.name, b.r.name))
      .slice(0, 40).map(h => h.r);
  }

  /* The list under a material box. opts.which is passed to findNames, opts.on says whether the box offers names
     right now, opts.next is the box to go to once a name is picked. */
  function attachPicker(input, opts) {
    const list = el('div', { class: 'sg', role: 'listbox', id: input.id + '-found', hidden: true });
    input.after(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    let rows = [], at = -1, quiet = false;
    function close() {
      if (list.hidden) return;
      list.hidden = true;
      list.replaceChildren();
      rows = [];
      at = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function mark(i) {
      at = i;
      const kids = list.children;
      for (let k = 0; k < kids.length; k++) kids[k].setAttribute('aria-selected', String(k === at));
      if (at >= 0 && kids[at]) {
        input.setAttribute('aria-activedescendant', kids[at].id);
        const top = kids[at].offsetTop, bottom = top + kids[at].offsetHeight;
        if (top < list.scrollTop) list.scrollTop = top;
        else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }
    function show() {
      rows = !opts.on || opts.on() ? findNames(input.value, opts.which) : [];
      // Nothing to offer, or only the very name that is already in the box.
      if (!rows.length || (rows.length === 1 && up(rows[0].name) === up(input.value))) { close(); return; }
      const label = input.labels && input.labels[0] ? input.labels[0].textContent : '';
      if (label) list.setAttribute('aria-label', label);
      list.replaceChildren(...rows.map((r, i) => {
        const it = r.item ? S.items.get(r.item) : null;
        const row = document.createElement('div');
        row.className = 'sg-row';
        row.id = list.id + '-' + i;
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', 'false');
        row.dataset.i = String(i);
        const name = document.createElement('span');
        name.className = 'sg-n';
        name.textContent = r.name;
        row.append(name);
        if (it) {
          const have = document.createElement('span');
          have.className = 'sg-q num';
          have.textContent = (fmt(avail(it)) + ' ' + tr(it.unit || '')).trim();
          row.append(have);
        }
        return row;
      }));
      list.hidden = false;
      list.scrollTop = 0;
      at = -1;
      input.setAttribute('aria-expanded', 'true');
      input.removeAttribute('aria-activedescendant');
    }
    function choose(i) {
      const r = rows[i];
      if (!r) return;
      quiet = true;
      input.value = r.name;
      input.dispatchEvent(new Event('input', { bubbles: true }));     // the dialog fills in the unit and the rest from the name
      quiet = false;
      close();
      const next = opts.next ? $(opts.next) : null;
      if (next && !next.closest('[hidden]')) next.focus(); else input.focus();
    }
    input.addEventListener('input', () => { if (!quiet) show(); });
    input.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        if (list.hidden) { if (ev.key === 'ArrowDown') show(); if (list.hidden) return; }
        ev.preventDefault();
        const n = rows.length;
        mark(ev.key === 'ArrowDown' ? (at + 1) % n : (at <= 0 ? n : at) - 1);
      } else if (ev.key === 'Enter') {
        if (!list.hidden && at >= 0) { ev.preventDefault(); choose(at); }
        else close();
      } else if (ev.key === 'Escape') {
        if (!list.hidden) { ev.preventDefault(); ev.stopPropagation(); close(); }
      } else if (ev.key === 'Tab') {
        close();
      }
    });
    input.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement !== input) close(); }, 150); });
    list.addEventListener('mousedown', ev => ev.preventDefault());     // picking a name keeps the keyboard up
    list.addEventListener('click', ev => {
      const row = ev.target.closest('.sg-row');
      if (row) choose(Number(row.dataset.i));
    });
    return { close: close };
  }
  const PICKERS = [
    attachPicker($('#rq-name'), { on: () => R.kind !== 'equipment', next: '#rq-qty' }),
    attachPicker($('#ln-name'), { on: () => L.kind !== 'equipment', next: '#ln-qty' }),
    attachPicker($('#ln-item'), { which: 'yard', on: () => can('inv') }),
    attachPicker($('#it-name'), { which: 'new', on: () => E.id == null, next: '#it-type' })
  ];
  function closePickers() { for (const p of PICKERS) p.close(); }

  // The units a request can be counted in: the ones the yard and the takeoff already use.
  const REQ_LISTS = { key: '' };
  function fillReqLists() {
    const key = S.rev + '|' + S.items.size + '|' + S.catalog.length + '|' + can('inv');
    if (REQ_LISTS.key === key && $('#req-unit-list').firstChild) return;
    REQ_LISTS.key = key;
    const units = new Set();
    for (const x of Array.from(S.items.values()).concat(S.catalog)) if (x.unit) units.add(x.unit);
    fillDatalist($('#req-unit-list'), Array.from(units).sort(collator.compare));
  }
  function reqBtn(act, id, text, cls) {
    return el('button', { type: 'button', class: 'btn small' + (cls ? ' ' + cls : ''), 'data-req': act, 'data-id': id, text: text });
  }
  function reqEl(r, dated) {
    const st = RSTAT[r.status] || RSTAT.open;
    // Asked for before it was in the yard list: found by name once it is. Equipment is not counted in the yard.
    const it = r.kind === 'equipment' ? null : (r.itemId && S.items.get(r.itemId)) || itemByName(r.name);
    const row = el('div', { class: 'req', role: 'listitem', 'data-status': r.status });
    const main = el('div', { class: 'req-main' }, el('strong', { text: r.name || '' }));
    const line = [];
    if (dated) line.push(trf('Needed {0}', fmtDay(r.needed)));
    line.push(trf('Requested by {0}', r.byName || ''));
    line.push(fmtDay(isoOf(r.at)));
    main.append(el('span', { text: line.join(' · ') }));
    if (r.note) main.append(el('span', { text: r.note }));
    const ord = [];
    if (r.status !== 'open' && r.po) ord.push(trf('PO {0}', r.po));
    if (r.status === 'ordered' && r.eta) ord.push(trf('Expected {0}', fmtDay(r.eta)));
    if (ord.length) main.append(el('span', { text: ord.join(' · ') }));
    if (it && r.status !== 'received') main.append(el('span', { text: trf('In the yard: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim() }));
    row.append(main, el('div', { class: 'req-side' }, [
      el('div', { class: 'req-qty num' }, [fmt(r.qty), el('span', { class: 'unit', text: r.unit || '' })]),
      el('span', { class: 'pill ' + st.cls, text: st.label }),
      isRepeat(r) ? el('span', { class: 'pill out', text: 'Duplicate' }) : null
    ]));
    if (S.reqConfirm === r.id) {
      row.append(el('div', { class: 'confirm' }, [
        el('p', { text: 'Cancel this request?' }),
        el('button', { type: 'button', class: 'btn danger', 'data-req': 'cancel-yes', 'data-id': r.id, text: 'Cancel request' }),
        el('button', { type: 'button', class: 'btn', 'data-req': 'cancel-no', 'data-id': r.id, text: 'Keep it' })
      ]));
      return row;
    }
    const act = el('div', { class: 'req-act' });
    const manage = can('req_manage'), mine = !!S.me && r.by === S.me.id;
    if (manage) {
      if (r.status === 'open') act.append(reqBtn('order', r.id, 'Mark ordered', 'issue'), reqBtn('received', r.id, 'Mark received'));
      else if (r.status === 'ordered') act.append(reqBtn('received', r.id, 'Mark received', 'issue'), reqBtn('open', r.id, 'Not ordered'));
      else act.append(reqBtn('open', r.id, 'Reopen'));
    }
    if (r.status === 'open' && (manage || (mine && can('req_make')))) {
      act.append(reqBtn('edit', r.id, 'Edit', 'quiet'), reqBtn('cancel', r.id, 'Cancel request', 'quiet'));
    }
    // The person's own waiting request can be emailed to the list again, as a draft in their mail app.
    const draft = r.status === 'open' && mine ? draftLink(r) : '';
    if (draft) act.append(el('a', { class: 'btn small quiet', href: draft, text: 'Email' }));
    row.append(act);
    return row;
  }
  // The look-ahead runs Monday to Saturday, two weeks at a time. From Thursday on it opens on the week ahead.
  const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function dateOf(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function mondayOf(iso) { return addDays(iso, -((dateOf(iso).getDay() + 6) % 7)); }
  function weekStart() {
    if (/^\d{4}-\d{2}-\d{2}$/.test(S.reqWeek)) return S.reqWeek;
    const t = today(), d = (dateOf(t).getDay() + 6) % 7;     // 0 = Monday
    return addDays(mondayOf(t), d >= 3 ? 7 : 0);
  }
  function shortDay(iso) { const d = dateOf(iso); return d.toLocaleDateString(locale(), { weekday: 'short' }) + ' ' + d.getDate(); }
  function canPlan() { return can('req_make') || can('req_manage'); }
  function crewOf(week) {
    const p = S.plan.get(week), c = p && Array.isArray(p.crew) ? p.crew : [];
    return DAY_NAMES.map((n, i) => (typeof c[i] === 'string' ? c[i] : ''));
  }
  function byNeeded(a, b) { return (a.needed || '').localeCompare(b.needed || '') || num(a.at) - num(b.at); }
  function renderRequests() {
    const t = today(), end = addDays(t, 13);
    const all = Array.from(S.requests.values());
    // Next 2 weeks: everything needed from today through 13 days out, plus anything overdue that has not come in.
    const ranged = S.reqRange === 'all' ? all : all.filter(r => r.needed <= end && (r.needed >= t || r.status !== 'received'));
    const counts = { all: ranged.length, open: 0, ordered: 0, received: 0 };
    for (const r of ranged) if (counts[r.status] != null) counts[r.status]++;
    for (const k of Object.keys(counts)) $('#rn-' + k).textContent = fmt(counts[k]);
    for (const b of document.querySelectorAll('#req-tiles .tile')) b.setAttribute('aria-pressed', String(b.dataset.k === S.reqStatus));
    $('#req-range').value = S.reqRange;
    $('#btn-request').hidden = !can('req_make');

    const shown = S.reqStatus === 'all' ? ranged : ranged.filter(r => r.status === S.reqStatus);
    const late = [], upcoming = [], earlier = [];
    for (const r of shown) {
      if (r.needed >= t) upcoming.push(r);
      else if (r.status === 'received') earlier.push(r);
      else late.push(r);
    }
    late.sort(byNeeded); upcoming.sort(byNeeded); earlier.sort((a, b) => byNeeded(b, a));
    const kids = [];
    if (late.length) kids.push(el('h3', { class: 'req-day late', text: 'Past due' }), ...late.map(r => reqEl(r, true)));
    let day = '';
    for (const r of upcoming) {
      if (r.needed !== day) {
        day = r.needed;
        kids.push(el('h3', { class: 'req-day', text: day === t ? trf('Today, {0}', fmtLongDay(day)) : fmtLongDay(day) }));
      }
      kids.push(reqEl(r, false));
    }
    if (earlier.length) kids.push(el('h3', { class: 'req-day', text: 'Earlier' }), ...earlier.map(r => reqEl(r, true)));
    if (!S.itemsSeen) kids.push(el('div', { class: 'empty' }, el('strong', { text: 'Loading requests' })));
    else if (!kids.length) kids.push(el('div', { class: 'empty' }, el('strong', { text: all.length ? 'No requests match' : 'No requests yet' })));
    $('#reqs').replaceChildren(...kids);
    let txt = '';
    if (S.itemsSeen && all.length) {
      txt = shown.length === all.length
        ? trf(all.length === 1 ? '{0} request.' : '{0} requests.', fmt(all.length))
        : trf('Showing {0} of {1} requests.', fmt(shown.length), fmt(all.length));
    }
    $('#req-count').textContent = txt;
  }
  $('#req-tiles').addEventListener('click', ev => {
    const b = ev.target.closest('.tile');
    if (!b) return;
    S.reqStatus = b.dataset.k;
    schedule();
  });
  $('#req-range').addEventListener('change', ev => { S.reqRange = ev.target.value === 'all' ? 'all' : '14'; schedule(); });
  $('#btn-request').addEventListener('click', () => openReq(null, null));
  $('#btn-requests').addEventListener('click', () => setView('requests', true));

  /* ---------- the two-week look-ahead ---------- */

  // What a week needs, in the order it was written down. A line is only the plan until someone requests it.
  function linesOf(week, kind) {
    return Array.from(S.lines.values())
      .filter(l => l.week === week && (l.kind === 'equipment') === (kind === 'equipment'))
      .sort((a, b) => num(a.pos) - num(b.pos) || num(a.id) - num(b.id));
  }
  function lineText(l) { return l.qty == null ? '' : fmt(l.qty) + (l.unit ? ' ' + l.unit : ''); }
  // The yard material a line is tied to. Only for people who may see the yard: nobody else is sent the tie.
  function lineItem(l) { return l.kind === 'equipment' || !l.itemId || !can('inv') ? null : S.items.get(l.itemId) || null; }
  // Two amounts can be compared when they are counted the same way: each, or by the foot.
  const UNIT_KIND = { '': 'each', EA: 'each', EACH: 'each', UNIT: 'each', UNITS: 'each', PC: 'each', PCS: 'each', FT: 'foot', LF: 'foot', FEET: 'foot', FOOT: 'foot' };
  function unitKind(u) { const k = up(u).split(' ')[0]; return UNIT_KIND[k] || k; }
  // How far the yard falls short of a line: 0 when it covers it, null when the two cannot be compared.
  function shortBy(l, it) {
    if (!it) return null;
    if (avail(it) <= 0) return l.qty == null ? 0 : num(l.qty);
    if (l.qty == null || unitKind(l.unit) !== unitKind(it.unit)) return null;
    return Math.max(round4(num(l.qty) - avail(it)), 0);
  }
  function isShort(l) { const it = lineItem(l); return !!it && (avail(it) <= 0 || shortBy(l, it) > 0); }
  // A line: its name and what the week needs. Tied to a yard material, it also says what the yard has.
  // Someone who plans presses the line to change it.
  function lineEl(l) {
    const main = el('span', { class: 'pline-main' }, el('strong', {}, document.createTextNode(l.name || '')));
    const it = lineItem(l);
    let short = false;
    if (it) {
      const have = avail(it), gap = shortBy(l, it);
      short = have <= 0 || gap > 0;
      main.append(el('span', { class: 'pline-sub' }, [
        el('span', { class: 'pline-yard num' }, document.createTextNode(trf('In the yard: {0} {1}', fmt(have), tr(it.unit || '')).trim())),
        have <= 0 ? el('span', { class: 'pill out', text: 'Out of stock' })
          : gap > 0 ? el('span', { class: 'pill out' }, document.createTextNode(trf('Short {0}', fmt(gap) + (l.unit ? ' ' + l.unit : '')))) : null
      ]));
    }
    const kids = [main, el('span', { class: 'pline-qty num' }, document.createTextNode(lineText(l)))];
    const cls = 'pline' + (short ? ' short' : '');
    return el('div', { role: 'listitem' }, canPlan()
      ? el('button', { type: 'button', class: cls, 'data-line': l.id }, kids)
      : el('div', { class: cls }, kids));
  }
  // One week on one card, laid out like the field calendar: work planned, manpower, then the materials and the
  // equipment, each folded under its count until someone opens it.
  function weekEl(week, n) {
    const p = S.plan.get(week), crew = crewOf(week);
    const card = el('section', { class: 'wk' }, [
      el('div', { class: 'wk-head' }, [
        el('h3', { text: trf('Week {0}', n) }),
        el('span', { text: fmtDay(week) + ' – ' + fmtDay(addDays(week, 5)) }),
        canPlan() ? el('button', { type: 'button', class: 'btn small', 'data-plan': week, text: 'Edit' }) : null
      ]),
      el('div', { class: 'wk-part' }, [
        el('h4', { text: 'Work planned / location' }),
        el('p', { class: 'wp-work' }, document.createTextNode(p && p.work ? p.work : ''))
      ]),
      el('div', { class: 'wk-part' }, [
        el('h4', { text: 'Manpower needed' }),
        el('div', { class: 'wp-days' }, crew.map((c, i) => el('div', { class: 'wp-day' }, [
          el('span', {}, document.createTextNode(shortDay(addDays(week, i)))),
          el('strong', {}, document.createTextNode(c))
        ])))
      ])
    ]);
    for (const g of [['material', 'Materials needed'], ['equipment', 'Equipment needed']]) {
      const list = linesOf(week, g[0]), key = week + '|' + g[0];
      const open = list.length > 0 && S.planOpen.has(key), short = list.filter(isShort).length;
      card.append(el('div', { class: 'wk-fold' }, [
        el('button', { type: 'button', class: 'wk-toggle', 'data-fold': key, 'aria-expanded': String(open), disabled: !list.length }, [
          el('span', { class: 'chev', 'aria-hidden': 'true' }),
          el('span', { class: 't', text: g[1] }),
          el('span', { class: 'n num' }, document.createTextNode(fmt(list.length)))
        ]),
        short ? el('span', { class: 'pill out' }, document.createTextNode(trf('{0} short', fmt(short)))) : null,
        canPlan() ? el('button', { type: 'button', class: 'btn small', 'data-line-add': g[0], 'data-week': week, text: 'Add' }) : null
      ]));
      if (open) card.append(el('div', { class: 'plines', role: 'list' }, list.map(lineEl)));
    }
    return card;
  }
  function renderPlan() {
    const w1 = weekStart(), w2 = addDays(w1, 7);
    $('#week-range').textContent = fmtDay(w1) + ' – ' + fmtDay(addDays(w2, 5));
    const kids = S.itemsSeen
      ? [weekEl(w1, 1), weekEl(w2, 2)]
      : [el('div', { class: 'empty' }, el('strong', { text: 'Loading the look-ahead' }))];
    $('#plan-weeks').replaceChildren(...kids);
  }
  $('#week-prev').addEventListener('click', () => { S.reqWeek = addDays(weekStart(), -7); schedule(); });
  $('#week-next').addEventListener('click', () => { S.reqWeek = addDays(weekStart(), 7); schedule(); });

  $('#plan-weeks').addEventListener('click', ev => {
    const hit = sel => ev.target.closest(sel);
    let b = hit('[data-plan]');
    if (b) { openPlan(b.dataset.plan); return; }
    b = hit('[data-line-add]');
    if (b) { openLine(null, b.dataset.week, b.dataset.lineAdd); return; }
    b = hit('[data-fold]');
    if (b) {
      if (S.planOpen.has(b.dataset.fold)) S.planOpen.delete(b.dataset.fold); else S.planOpen.add(b.dataset.fold);
      schedule();
      return;
    }
    b = hit('[data-line]');
    if (b && S.lines.has(b.dataset.line)) openLine(b.dataset.line);
  });

  /* ---------- a line on the look-ahead ---------- */

  // L.auto is the yard material the dialog filled in by itself from the name, so a later name can replace it.
  const L = { id: null, week: '', kind: 'material', auto: '' };     // open line dialog
  function setLineKind(kind) {
    L.kind = kind === 'equipment' ? 'equipment' : 'material';
    for (const b of $('#ln-kind').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === L.kind));
    $('#ln-name-label').textContent = tr(L.kind === 'equipment' ? 'Equipment' : 'Material');
    closePickers();
    $('#ln-item-f').hidden = L.kind === 'equipment' || !can('inv');
  }
  $('#ln-kind').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-kind]');
    if (b) setLineKind(b.dataset.kind);
  });
  function openLine(id, week, kind) {
    if (!canPlan()) return;
    const l = id == null ? null : S.lines.get(id);
    if (id != null && !l) return;
    const w = l ? l.week : week;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(w || '')) return;
    L.id = l ? l.id : null;
    L.week = w;
    $('#line-heading').textContent = tr(l ? 'Edit line' : 'New line');
    $('#line-week').textContent = fmtDay(w) + ' – ' + fmtDay(addDays(w, 5));
    $('#ln-name').value = l ? (l.name || '') : '';
    $('#ln-qty').value = l && l.qty != null ? String(num(l.qty)) : '';
    $('#ln-unit').value = l ? (l.unit || '') : '';
    const tied = l ? lineItem(l) : null;
    $('#ln-item').value = tied ? tied.name : '';
    L.auto = '';
    $('#line-delete').hidden = !l;
    $('#line-more').hidden = !!l;
    fillReqLists();
    setLineKind(l ? l.kind : kind);
    showErr($('#line-err'), '');
    busy($('#line-form'), false);
    openDialog($('#dlg-line'));
    if (l && TOUCH.matches) $('#line-heading').focus(); else $('#ln-name').focus();
  }
  $('#ln-name').addEventListener('input', () => {
    if (L.kind === 'equipment') return;
    const name = $('#ln-name').value;
    const it = can('inv') ? itemByName(name) : null;
    const from = it || catalogByName(name);
    if (from && from.unit) $('#ln-unit').value = from.unit;
    // A name that is in the yard ties the line to that material, unless someone already picked another one.
    const box = $('#ln-item');
    if (can('inv') && (!box.value.trim() || up(box.value) === L.auto)) {
      box.value = it ? it.name : '';
      L.auto = it ? up(it.name) : '';
    }
  });
  $('#ln-item').addEventListener('input', () => {
    const it = itemByName($('#ln-item').value);
    if (it && it.unit && !$('#ln-unit').value.trim()) $('#ln-unit').value = it.unit;
  });
  $('#line-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#line-err'), more = !!ev.submitter && ev.submitter.id === 'line-more';
    const name = up($('#ln-name').value), raw = $('#ln-qty').value.trim(), qty = raw === '' ? null : parseQty(raw);
    if (!name) { showErr(err, L.kind === 'equipment' ? 'Name the equipment you need.' : 'Name the material you need.'); $('#ln-name').focus(); return; }
    if (qty !== null && !(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#ln-qty').focus(); return; }
    const data = { week: L.week, kind: L.kind, name: name, qty: qty, unit: up($('#ln-unit').value) };
    // Only someone who sees the yard says which yard material a line is tied to. For anyone else the server keeps the tie.
    if (can('inv')) {
      const pick = L.kind === 'equipment' ? '' : $('#ln-item').value.trim();
      const it = pick ? itemByName(pick) : null;
      if (pick && !it) { showErr(err, 'Pick a yard material from the list.'); $('#ln-item').focus(); return; }
      data.itemId = it ? it.id : '';
    }
    showErr(err, '');
    busy(form, true);
    let again = false;
    try {
      await call('mm_plan_line_save', { p_id: L.id == null ? null : Number(L.id), p_data: data });
      S.planOpen.add(L.week + '|' + L.kind);     // show the list the line went into
      await syncNow();
      toast(L.id == null ? 'Line added.' : 'Line saved.');
      if (more && L.id == null) {
        again = true;
        $('#ln-name').value = ''; $('#ln-qty').value = ''; $('#ln-unit').value = ''; $('#ln-item').value = ''; L.auto = '';
      } else {
        closeDialog($('#dlg-line'));
      }
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
    if (again) $('#ln-name').focus();
  });
  $('#line-delete').addEventListener('click', async () => {
    if (L.id == null) return;
    const form = $('#line-form');
    showErr($('#line-err'), '');
    busy(form, true);
    try {
      await call('mm_plan_line_delete', { p_id: Number(L.id) });
      await syncNow();
      closeDialog($('#dlg-line'));
      toast('Line deleted.');
    } catch (e) {
      showErr($('#line-err'), explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- the week's work and manpower ---------- */

  const P = { week: '' };     // open week dialog
  function openPlan(week) {
    if (!canPlan() || !/^\d{4}-\d{2}-\d{2}$/.test(week || '')) return;
    P.week = week;
    const p = S.plan.get(week), crew = crewOf(week);
    $('#plan-week').textContent = fmtDay(week) + ' – ' + fmtDay(addDays(week, 5));
    $('#pl-work').value = p && p.work ? p.work : '';
    crew.forEach((c, i) => {
      $('#pl-l' + i).textContent = shortDay(addDays(week, i));
      $('#pl-c' + i).value = c;
    });
    showErr($('#plan-err'), '');
    busy($('#plan-form'), false);
    openDialog($('#dlg-plan'));
    if (TOUCH.matches) $('#plan-heading').focus(); else $('#pl-work').focus();
  }
  $('#plan-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#plan-err');
    showErr(err, '');
    busy(form, true);
    try {
      await call('mm_plan_save', {
        p_week: P.week,
        p_data: { work: clean($('#pl-work').value), crew: DAY_NAMES.map((n, i) => clean($('#pl-c' + i).value)) }
      });
      await syncNow();
      closeDialog($('#dlg-plan'));
      toast('Week saved.');
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  function updateReqStock() {
    const it = R.kind !== 'equipment' && can('inv') ? itemByName($('#rq-name').value) : null;
    const box = $('#rq-stock');
    box.hidden = !it;
    if (it) box.textContent = trf('In the yard now: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim();
    return it;
  }
  // A request is for material or for equipment. Only material is matched to the yard and the takeoff names.
  function setReqKind(kind) {
    R.kind = kind === 'equipment' ? 'equipment' : 'material';
    for (const b of $('#rq-kind').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === R.kind));
    $('#rq-name-label').textContent = tr(R.kind === 'equipment' ? 'Equipment' : 'Material');
    closePickers();
    updateReqStock();
    if (R.again) { reqAgain(false); showErr($('#req-err'), ''); }
  }
  $('#rq-kind').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-kind]');
    if (b) setReqKind(b.dataset.kind);
  });
  function openReq(id, item) {
    const r = id == null ? null : S.requests.get(id);
    if (id != null && !r) return;
    if (!can('req_make')) return;
    R.id = id;
    $('#req-heading').textContent = tr(r ? 'Edit request' : 'New request');
    reqAgain(false);
    $('#rq-name').value = r ? (r.name || '') : item ? (item.name || '') : '';
    $('#rq-qty').value = r ? String(num(r.qty)) : '';
    $('#rq-unit').value = r ? (r.unit || '') : item ? (item.unit || '') : '';
    $('#rq-needed').value = r ? (r.needed || '') : '';
    $('#rq-needed').min = r ? '' : today();
    $('#rq-note').value = r ? (r.note || '') : '';
    fillReqLists();
    setReqKind(r ? r.kind : 'material');
    showErr($('#req-err'), '');
    busy($('#req-form'), false);
    openDialog($('#dlg-req'));
    if (item || r) $('#rq-qty').focus(); else $('#rq-name').focus();
  }
  $('#rq-name').addEventListener('input', () => {
    if (R.again) { reqAgain(false); showErr($('#req-err'), ''); }
    if (R.kind === 'equipment') return;
    const from = updateReqStock() || catalogByName($('#rq-name').value);
    if (from && from.unit) $('#rq-unit').value = from.unit;
  });
  $('#req-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#req-err');
    const name = up($('#rq-name').value), qty = parseQty($('#rq-qty').value), needed = $('#rq-needed').value;
    if (!name) { showErr(err, R.kind === 'equipment' ? 'Name the equipment you need.' : 'Name the material you need.'); $('#rq-name').focus(); return; }
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#rq-qty').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(needed)) { showErr(err, 'Pick the date you need it by.'); $('#rq-needed').focus(); return; }
    const it = R.kind === 'equipment' ? null : itemByName(name);
    showErr(err, '');
    busy(form, true);
    try {
      const fresh = R.id == null, unit = up($('#rq-unit').value), note = clean($('#rq-note').value);
      await call('mm_request_save', {
        p_id: fresh ? null : Number(R.id),
        p_data: {
          kind: R.kind, itemId: it ? it.id : '', name: name, qty: qty, unit: unit, needed: needed, note: note,
          check: fresh && !R.again     // a new request is first checked against what is already asked for or on order
        }
      });
      // With no mail service set up, the email about a new request opens as a draft for the person to send.
      if (fresh) {
        openDraft(draftLink({ id: null, kind: R.kind, itemId: it ? it.id : '', name: name, qty: qty, unit: unit, needed: needed, note: note,
          byName: S.me ? S.me.name : '' }, R.dup));
      }
      await syncNow();
      closeDialog($('#dlg-req'));
      toast(R.id == null ? 'Request sent.' : 'Request saved.');
    } catch (e) {
      if (e && e.code === 'duplicate') {
        const d = e.info || {};
        reqAgain(true);
        R.dup = d;
        showErr(err, trf(d.status === 'ordered' ? 'Already ordered: {0}, asked for by {1}.' : 'Already requested: {0}, by {1}. Not ordered yet.',
          fmt(d.qty) + (d.unit ? ' ' + d.unit : ''), d.byName || ''));
      } else {
        showErr(err, explain(e));
      }
    } finally {
      busy(form, false);
    }
  });

  async function reqStatus(id, status, po, eta) {
    await call('mm_request_status', { p_id: Number(id), p_status: status, p_po: po || '', p_eta: eta || null });
    await syncNow();
  }
  function openOrder(id) {
    const r = S.requests.get(id);
    if (!r) return;
    O.id = id;
    $('#order-item').textContent = [r.name || '', fmt(r.qty) + (r.unit ? ' ' + tr(r.unit) : '')].join(' · ');
    $('#or-po').value = r.po || '';
    $('#or-eta').value = r.eta || '';
    // Before this is ordered: is the same thing already on order?
    const on = Array.from(S.requests.values()).filter(x => x.id !== r.id && x.status === 'ordered' && sameThing(x, r));
    showErr($('#order-err'), on.length ? trf('Already ordered: {0}.', on.map(x => fmt(x.qty) + (x.unit ? ' ' + x.unit : '') + (x.po ? ' (' + trf('PO {0}', x.po) + ')' : '')).join(', ')) : '');
    busy($('#order-form'), false);
    openDialog($('#dlg-order'));
    if (TOUCH.matches) $('#order-heading').focus(); else $('#or-po').focus();
  }
  $('#order-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, eta = $('#or-eta').value;
    busy(form, true);
    try {
      await reqStatus(O.id, 'ordered', clean($('#or-po').value), /^\d{4}-\d{2}-\d{2}$/.test(eta) ? eta : null);
      closeDialog($('#dlg-order'));
      toast('Marked ordered.');
    } catch (e) {
      showErr($('#order-err'), explain(e));
    } finally {
      busy(form, false);
    }
  });
  $('#reqs').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-req]');
    if (!b || b.disabled) return;
    const id = b.dataset.id, act = b.dataset.req;
    if (!S.requests.has(id)) return;
    if (act === 'edit') { openReq(id, null); return; }
    if (act === 'order') { openOrder(id); return; }
    if (act === 'cancel') { S.reqConfirm = id; schedule(); return; }
    if (act === 'cancel-no') { S.reqConfirm = null; schedule(); return; }
    b.disabled = true;
    try {
      if (act === 'cancel-yes') { await reqStatus(id, 'cancelled'); S.reqConfirm = null; toast('Request cancelled.'); }
      else if (act === 'received') { await reqStatus(id, 'received'); toast('Marked received.'); }
      else if (act === 'open') { await reqStatus(id, 'open'); toast('Back to not ordered.'); }
    } catch (e) {
      b.disabled = false;
      toast(explain(e));
    }
  });

  /* ---------- settings: account, language, users ---------- */

  const ROLES = { admin: 'Admin', material: 'Material manager', gf: 'General foreman', foreman: 'Foreman', other: 'Other' };
  const ALL_PERMS = ['inv', 'inv_edit', 'log', 'req', 'req_make', 'req_manage'];
  // What a role starts with when an account is made. The admin can then tick or untick anything.
  const ROLE_PERMS = { admin: ALL_PERMS, material: ALL_PERMS, gf: ['inv', 'req', 'req_make'], foreman: ['inv', 'req', 'req_make'], other: [] };
  const U = { id: null };     // open user dialog (null id = new)

  function renderSettings() {
    $('#me-name').textContent = S.me ? S.me.name : '';
    $('#me-role').textContent = S.me ? [tr(ROLES[S.me.role] || ''), S.me.username].filter(Boolean).join(' · ') : '';
    for (const b of $('#lang-seg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.lang === LANG));
    const exp = { inventory: can('inv'), activity: can('log'), requests: can('req') || can('req_make') };
    for (const k of Object.keys(exp)) $('#exp-' + k).hidden = !exp[k];
    $('#card-export').hidden = !exp.inventory && !exp.activity && !exp.requests;
    const admin = isAdmin();
    $('#card-site').hidden = !admin;
    $('#card-users').hidden = !admin;
    $('#card-mail').hidden = !admin || !S.mail;
    if (admin && S.mail) renderMail();
    if (!admin) {
      S.users = []; S.usersSeen = false;
      if ($('#users').firstChild) $('#users').replaceChildren();
      // nothing of the email settings stays on the page for someone who is not an admin
      $('#mail-list').replaceChildren(); delete $('#mail-list').dataset.sig;
      for (const id of ['#mail-from', '#mail-add']) { $(id).value = ''; delete $(id).dataset.sig; }
      showErr($('#mail-err'), '');
      return;
    }
    const label = S.site && typeof S.site.label === 'string' ? S.site.label : '';
    const box = $('#site-input');
    if (box.dataset.sig !== label) { box.value = label; box.dataset.sig = label; }
    const job = S.site && typeof S.site.job === 'string' ? S.site.job : '', jbox = $('#job-input');
    if (jbox.dataset.sig !== job) { jbox.value = job; jbox.dataset.sig = job; }
    if (!S.usersSeen && !S.usersLoading) loadUsers();
    renderUsers();
  }
  /* Request emails (admins): who gets them, the address they come from, and a test. */
  function mailTo() { return S.mail && Array.isArray(S.mail.to) ? S.mail.to.filter(a => typeof a === 'string' && a) : []; }
  function renderMail() {
    const to = mailTo(), why = S.mail.why || '', last = S.mail.last || null, pill = $('#mail-state');
    // Drafts: the person who asks sends the email from their own mail app. Automatic: a mail service sends it.
    const st = !to.length ? { cls: 's-off', label: 'Off' }
      : why ? { cls: 'k-issue', label: 'Drafts' }
      : last && last.state === 'failed' ? { cls: 'out', label: 'Last email failed' }
      : { cls: 's-received', label: 'Automatic' };
    pill.className = 'pill ' + st.cls;
    pill.textContent = tr(st.label);
    pill.hidden = false;
    // The sender address and the test are for a mail service, so they show once one is there.
    $('#mail-from-form').hidden = !S.mail.service;
    $('#mail-test-row').hidden = !S.mail.service;
    const box = $('#mail-list'), sig = LANG + '\n' + to.join('\n');
    if (box.dataset.sig !== sig) {
      box.dataset.sig = sig;
      box.replaceChildren(...to.map(a => el('div', { class: 'mrow', role: 'listitem' }, [
        el('span', null, a),
        el('button', { type: 'button', class: 'btn small quiet', 'data-mail-del': a, text: 'Remove' })
      ])));
    }
    const from = typeof S.mail.from === 'string' ? S.mail.from : '', fbox = $('#mail-from');
    if (fbox.dataset.sig !== from) { fbox.value = from; fbox.dataset.sig = from; }
  }
  // The app's own address, for the button in the emails. Only a real https address is worth sending.
  function appLink() {
    if (location.protocol !== 'https:') return '';
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }
  async function saveMail(to, from) {
    const out = await call('mm_mail_save', { p_data: { to: to, from: from, link: appLink() } });
    if (out && out.mail) {
      S.mail = out.mail;
      S.mailTo = out.mail.why ? mailTo() : [];     // drafts go to the list while nothing sends by itself
    }
    schedule();
  }
  function mailFrom() { return S.mail && typeof S.mail.from === 'string' ? S.mail.from : ''; }
  $('#mail-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#mail-err'), box = $('#mail-add');
    const a = clean(box.value).toLowerCase();
    showErr(err, '');
    if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(a)) { showErr(err, 'That is not an email address.'); return; }
    if (mailTo().indexOf(a) >= 0) { box.value = ''; return; }
    busy(form, true);
    try {
      await saveMail(mailTo().concat(a), mailFrom());
      box.value = '';
      toast('Saved.');
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });
  $('#mail-list').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-mail-del]');
    if (!b || b.disabled) return;
    b.disabled = true;
    showErr($('#mail-err'), '');
    try {
      await saveMail(mailTo().filter(a => a !== b.dataset.mailDel), mailFrom());
      toast('Saved.');
    } catch (e) {
      b.disabled = false;
      showErr($('#mail-err'), explain(e));
    }
  });
  $('#mail-from-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#mail-err');
    showErr(err, '');
    busy(form, true);
    try {
      await saveMail(mailTo(), clean($('#mail-from').value));
      $('#mail-from').value = $('#mail-from').dataset.sig = mailFrom();
      toast('Saved.');
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });
  // What the mail service said, cut down to its own message.
  function mailDetail(d) {
    const s = String(d || ''), m = /"message"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(s), code = /^\d{3}/.exec(s);
    let msg = s;
    if (m) { try { msg = JSON.parse('"' + m[1] + '"'); } catch (e) { msg = m[1]; } }
    return clean((m && code ? code[0] + ' ' : '') + msg).slice(0, 220);
  }
  $('#mail-test').addEventListener('click', async ev => {
    const b = ev.currentTarget, err = $('#mail-err');
    if (b.disabled) return;
    showErr(err, '');
    b.disabled = true;
    const mine = S.token;
    try {
      const sent = await call('mm_mail_test', { p_id: null });
      let state = 'queued', detail = '';
      for (let i = 0; i < 8 && state === 'queued'; i++) {
        await new Promise(r => setTimeout(r, 2000));
        if (S.token !== mine) return;
        const out = await call('mm_mail_test', { p_id: sent.id });
        state = out.state; detail = out.detail || '';
        if (out.mail) S.mail = out.mail;
      }
      if (state === 'ok') toast('Test email sent.');
      else if (state === 'failed') showErr(err, trf('The mail service did not accept it: {0}', mailDetail(detail)));
      else showErr(err, 'No answer from the mail service yet.');
    } catch (e) {
      const why = e && e.code === 'mail_off' && e.info ? e.info.why : '';
      showErr(err, why === 'no_list' ? 'Add an email address first.' : why === 'no_from' ? 'Enter the address to send from.' : explain(e));
    } finally {
      b.disabled = false;
      schedule();
    }
  });

  async function loadUsers() {
    if (S.usersLoading) return;
    S.usersLoading = true;
    const mine = S.token;
    try {
      const out = await call('mm_users', {});
      if (S.token !== mine) return;
      S.users = Array.isArray(out.users) ? out.users : [];
      S.usersErr = '';
      S.usersSeen = true;
    } catch (e) {
      if (S.token !== mine) return;
      S.usersErr = explain(e);
      S.usersSeen = true;
    } finally {
      S.usersLoading = false;
      schedule();
    }
  }
  function renderUsers() {
    const box = $('#users');
    showErr($('#users-err'), S.usersErr);
    if (!S.usersSeen) { box.replaceChildren(el('div', { class: 'empty' }, el('strong', { text: 'Loading users' }))); return; }
    box.replaceChildren(...S.users.map(u => {
      const tags = el('div', { class: 'u-tags' });
      if (!u.active) tags.append(el('span', { class: 'pill s-off', text: 'Off' }));
      if (u.locked) tags.append(el('span', { class: 'pill s-locked', text: 'Locked' }));
      return el('div', { class: 'urow', role: 'listitem', 'data-off': u.active ? null : '1' }, [
        el('div', { class: 'u-main' }, [el('strong', { text: u.name || '' }), el('span', { text: [u.username, tr(ROLES[u.role] || u.role)].join(' · ') })]),
        tags,
        el('button', { type: 'button', class: 'btn small', 'data-user': u.id, text: 'Edit' })
      ]);
    }));
  }
  function setPermChecks(perms, all) {
    for (const c of $('#us-perms').querySelectorAll('input')) {
      c.checked = all || perms.indexOf(c.value) >= 0;
      c.disabled = !!all;       // an admin always has everything
    }
  }
  function openUser(id) {
    const u = id == null ? null : S.users.find(x => x.id === id);
    if (id != null && !u) return;
    U.id = id;
    const role = u ? u.role : 'foreman';
    $('#user-heading').textContent = tr(u ? 'Edit user' : 'Add user');
    $('#us-name').value = u ? (u.name || '') : '';
    $('#us-user').value = u ? (u.username || '') : '';
    $('#us-pass').value = '';
    $('#us-pass-label').textContent = tr(u ? 'New password' : 'Password');
    $('#us-role').value = role;
    setPermChecks(u ? (u.perms || []) : ROLE_PERMS.foreman, role === 'admin');
    $('#us-active-wrap').hidden = !u;
    $('#us-active').checked = u ? !!u.active : true;
    showErr($('#user-err'), '');
    busy($('#user-form'), false);
    openDialog($('#dlg-user'));
    if (TOUCH.matches && u) $('#user-heading').focus(); else $('#us-name').focus();
  }
  $('#us-role').addEventListener('change', ev => { setPermChecks(ROLE_PERMS[ev.target.value] || [], ev.target.value === 'admin'); });
  $('#btn-user-add').addEventListener('click', () => openUser(null));
  $('#users').addEventListener('click', ev => {
    const b = ev.target.closest('[data-user]');
    if (b) openUser(b.dataset.user);
  });
  $('#user-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#user-err'), adding = U.id == null;
    const name = clean($('#us-name').value), user = $('#us-user').value.trim().toLowerCase(), pass = $('#us-pass').value, role = $('#us-role').value;
    const perms = Array.from($('#us-perms').querySelectorAll('input')).filter(c => c.checked).map(c => c.value);
    if (!name) { showErr(err, 'Enter a name.'); $('#us-name').focus(); return; }
    if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(user)) { showErr(err, 'Usernames are 3 to 30 letters or numbers, with no spaces.'); $('#us-user').focus(); return; }
    if ((adding || pass !== '') && pass.length < 8) { showErr(err, 'Passwords need at least 8 characters.'); $('#us-pass').focus(); return; }
    showErr(err, '');
    busy(form, true);
    try {
      await call('mm_user_save', {
        p_id: U.id, p_username: user, p_name: name, p_role: role, p_perms: role === 'admin' ? [] : perms,
        p_active: adding ? true : $('#us-active').checked, p_password: pass
      });
      closeDialog($('#dlg-user'));
      $('#us-pass').value = '';
      toast(trf(adding ? 'Added {0}.' : 'Saved {0}.', name));
      loadUsers();
      syncNow();
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });
  $('#btn-pass').addEventListener('click', () => {
    $('#pw-old').value = ''; $('#pw-new').value = '';
    showErr($('#pass-err'), '');
    busy($('#pass-form'), false);
    openDialog($('#dlg-pass'));
    $('#pw-old').focus();
  });
  $('#pass-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#pass-err');
    const oldP = $('#pw-old').value, newP = $('#pw-new').value;
    if (!oldP) { showErr(err, 'Enter your password.'); $('#pw-old').focus(); return; }
    if (newP.length < 8) { showErr(err, 'Passwords need at least 8 characters.'); $('#pw-new').focus(); return; }
    showErr(err, '');
    busy(form, true);
    try {
      await call('mm_password', { p_old: oldP, p_new: newP });
      $('#pw-old').value = ''; $('#pw-new').value = '';
      closeDialog($('#dlg-pass'));
      toast('Password changed.');
    } catch (e) {
      showErr(err, e.code === 'bad_login' ? 'That is not your current password.' : explain(e));
    } finally {
      busy(form, false);
    }
  });
  $('#btn-signout').addEventListener('click', async () => {
    const t = S.token;
    signedOut('');
    try { await rpc('mm_logout', { p_token: t }); } catch (e) { /* this device is signed out either way */ }
  });
  $('#site-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget;
    busy(form, true);
    try {
      await call('mm_site', { p_label: clean($('#site-input').value), p_job: up($('#job-input').value) });
      await syncNow();
      toast('Saved.');
    } catch (e) {
      toast(explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- events ---------- */

  $('#q').addEventListener('input', ev => { S.q = ev.target.value; schedule(); });
  $('#f-section').addEventListener('change', ev => { S.section = ev.target.value; schedule(); });
  $('#f-sort').addEventListener('change', ev => {
    const p = ev.target.value.split(':');
    S.sort = p[0]; S.dir = Number(p[1]) || 1;
    schedule();
  });
  $('#lhead').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-sort]');
    if (!b) return;
    if (S.sort === b.dataset.sort) S.dir = -S.dir;
    else { S.sort = b.dataset.sort; S.dir = 1; }
    schedule();
  });
  $('#tiles').addEventListener('click', ev => {
    const t = ev.target.closest('.tile');
    if (!t) return;
    S.status = t.dataset.k;
    schedule();
  });
  $('#type-chips').addEventListener('click', ev => {
    const b = ev.target.closest('.chip-btn');
    if (!b) return;
    if (b.dataset.nocode) S.noCode = !S.noCode; else S.type = b.dataset.type;
    schedule();
  });
  $('#count-line').addEventListener('click', ev => {
    if (!ev.target.closest('#clear-filters')) return;
    S.q = ''; S.type = ''; S.section = ''; S.status = 'all'; S.noCode = false;
    $('#q').value = '';
    schedule();
  });
  $('#rows').addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'edit') openItem(b.dataset.id);
    else if (b.dataset.act === 'request') openReq(null, S.items.get(b.dataset.id));
    else openTxn(b.dataset.id, b.dataset.act);
  });
  $('#btn-add').addEventListener('click', () => openItem(null));
  $('#log-q').addEventListener('input', ev => { S.logQ = ev.target.value; schedule(); });
  $('#log-kind').addEventListener('change', ev => { S.logKind = ev.target.value; schedule(); });
  $('#log').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-undo]');
    if (!b || b.disabled) return;
    const entry = S.log.find(e => e.id === b.dataset.undo);
    if (!entry) return;
    b.disabled = true;
    try {
      await undoEntry(entry);
      toast(trf('Undone. {0} is back to its earlier count.', entry.itemName || tr('The material')));
    } catch (e) {
      b.disabled = false;
      toast(explain(e));
    }
  });
  for (const a of document.querySelectorAll('.tab, .bnav-item')) {
    a.addEventListener('click', ev => {
      ev.preventDefault();
      const next = a.getAttribute('href').slice(1);
      if (next !== S.view) window.scrollTo(0, 0);
      setView(next, true);
    });
  }
  window.addEventListener('hashchange', () => {
    const code = codeInHash();
    if (code) { S.pendingCode = code; openPending(); return; }
    setView(location.hash.slice(1), false);
  });
  CARDS.addEventListener('change', schedule);
  function setLang(next) {
    LANG = next === 'es' ? 'es' : 'en';
    try { localStorage.setItem('mm-lang', LANG); } catch (e) { /* the choice lasts for this visit */ }
    applyLang();
    $('#gate-lang').textContent = LANG === 'es' ? 'English' : 'Español';
    $('#gate-lang').lang = LANG === 'es' ? 'en' : 'es';
    if (S.gate) showGate(GATE.mode, GATE.msg);
    render();
  }
  $('#lang-btn').addEventListener('click', () => setLang(LANG === 'es' ? 'en' : 'es'));
  $('#gate-lang').addEventListener('click', () => setLang(LANG === 'es' ? 'en' : 'es'));
  $('#lang-seg').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-lang]');
    if (b && b.dataset.lang !== LANG) setLang(b.dataset.lang);
  });

  /* ---------- picking up a newer version of this site ---------- */

  // index.html carries a version stamp and version.json on the site carries the newest one. When they differ this page
  // loads itself again, but never while someone is in the middle of something. A phone that keeps the app open in the
  // background would otherwise stay on an old copy until the app is closed.
  const VERSION = (document.querySelector('meta[name="mm-version"]') || {}).content || '';
  const UPDATE = { next: '', checkedAt: 0, activeAt: 0 };
  const UPDATE_TRIED = 'mm-update-tried';
  for (const kind of ['pointerdown', 'touchstart', 'keydown', 'input', 'wheel']) {
    document.addEventListener(kind, () => { UPDATE.activeAt = Date.now(); }, { capture: true, passive: true });
  }
  // Mid-entry: a form is open, a sign-in is half typed, or the screen was touched in the last half minute.
  function midEntry() {
    if (document.querySelector('dialog[open]')) return true;
    if (S.gate && ($('#gate-user').value || $('#gate-pass').value || $('#gate-name').value)) return true;
    return Date.now() - UPDATE.activeAt < 30 * 1000;
  }
  function takeUpdate() {
    if (!UPDATE.next || midEntry()) return;
    // One try per version every ten minutes: if the new page is not being served yet, wait instead of loading in a loop.
    let tried = '';
    try { tried = sessionStorage.getItem(UPDATE_TRIED) || ''; } catch (e) { return; }
    const cut = tried.lastIndexOf('|');
    if (cut > 0 && tried.slice(0, cut) === UPDATE.next && Date.now() - Number(tried.slice(cut + 1)) < 10 * 60 * 1000) return;
    try { sessionStorage.setItem(UPDATE_TRIED, UPDATE.next + '|' + Date.now()); } catch (e) { return; }
    location.replace(location.pathname + '?v=' + encodeURIComponent(UPDATE.next) + location.hash);
  }
  async function checkVersion() {
    if (!VERSION || !/^https?:$/.test(location.protocol)) return;
    if (Date.now() - UPDATE.checkedAt < 60 * 1000) { takeUpdate(); return; }
    UPDATE.checkedAt = Date.now();
    try {
      const res = await fetch('version.json?t=' + Date.now(), { cache: 'no-store', credentials: 'omit' });
      if (!res.ok) return;
      const live = String((await res.json()).v || '');
      UPDATE.next = live && live !== VERSION ? live : '';
    } catch (e) { return; }   // offline, or this copy has no version file
    takeUpdate();
  }
  setTimeout(checkVersion, 4000);
  setInterval(checkVersion, 5 * 60 * 1000);
  setInterval(takeUpdate, 30 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
  window.addEventListener('pageshow', ev => { if (ev.persisted) checkVersion(); });
  // The address that loaded a newer version carries ?v=. Take it off again.
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('v')) {
      q.delete('v');
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
  } catch (e) { /* the address is a convenience */ }

  if (VIEWS.indexOf(location.hash.slice(1)) >= 0) S.view = location.hash.slice(1);
  S.pendingCode = codeInHash();
  $('#gate-lang').textContent = LANG === 'es' ? 'English' : 'Español';
  $('#gate-lang').lang = LANG === 'es' ? 'en' : 'es';
  start();
})();
