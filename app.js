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
    requests: new Map(), lists: new Map(), deliveries: new Map(), plan: new Map(), lines: new Map(), toIssue: [], people: [], catalog: [], users: [], usersSeen: false, usersLoading: false, usersErr: '',
    reqStatus: 'all', reqRange: '14', reqGroup: '', reqCap: 150, reqWeek: '', reqConfirm: null, reqDelete: null, planOpen: new Set(),
    actTab: 'log', dvQ: '', dvGroup: '', dvOpen: new Map(), area: '', online: true,
    canWrite: false, canWriteKnown: true,
    items: new Map(), itemsSeen: false, itemsLoaded: false, itemsFresh: false,
    log: [], logSeen: false,
    site: null, banner: '',
    q: '', type: '', section: '', status: 'all', sort: 'name', dir: 1,
    logQ: '', logKind: '', undoAll: '', view: 'inventory', viewSet: false
  };
  const T = { id: null };   // open receive dialog
  // A yard count: what was typed and not saved yet, by material. was: what the record held when each count was
  // typed. again: materials the server left alone because they moved after that, which are counted again. sending: it is on
  // its way, and the window waits for the answer. keep: the phone's copy being written, one change after another. mem: changes
  // to it made here that the phone has not taken yet, by person and material.
  const CT = { section: '', one: '', vals: new Map(), was: new Map(), again: new Set(), opening: false, sending: false, keep: Promise.resolve(), mem: new Map() };
  const E = { id: null, was: null };   // open add / edit dialog (null id = add)
  const Q = { run: 0, quiet: false };      // scan dialog
  const CARDS = window.matchMedia('(max-width: 1179px)');
  const TOUCH = window.matchMedia('(pointer: coarse)');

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
    'Undo': 'Deshacer', 'Undone': 'Deshecho',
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
    ' After this: ': ' Después de esto: ',
    'This material is no longer in the inventory.': 'Este material ya no está en el inventario.',
    'Enter a quantity greater than zero.': 'Escribe una cantidad mayor que cero.',
    'Pick the date this happened.': 'Elige la fecha en que pasó.',
    'Issued {0} {1} of {2}.': 'Se entregaron {0} {1} de {2}.',
    'Received {0} {1} of {2}.': 'Se recibieron {0} {1} de {2}.',
    'This material was removed from the inventory.': 'Este material fue eliminado del inventario.',
    'Only {0} {1} on record. Receive material or correct the count first.': 'Solo hay {0} {1} en registro. Recibe material o corrige el conteo primero.',
    'The count was saved, but the activity entry could not be written.': 'El conteo se guardó, pero no se pudo escribir el registro de actividad.',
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
    'Save label': 'Guardar etiqueta',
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
    'Added {0}.': 'Se agregó {0}.',
    'Saved {0}.': 'Se guardó {0}.',
    'Deleted {0}.': 'Se eliminó {0}.',
    'Received changed from {0} to {1}': 'Recibido cambió de {0} a {1}',
    'Used changed from {0} to {1}': 'Usado cambió de {0} a {1}',
    'Scan a QR code': 'Escanear un código QR',
    'Take photo': 'Tomar foto',
    'Choose a photo': 'Elegir una foto',
    'Reading the code': 'Leyendo el código',
    'Close': 'Cerrar',
    'That photo could not be opened. Try taking it again.': 'No se pudo abrir esa foto. Intenta tomarla de nuevo.',
    'The code reader did not load. Check the connection, reload the page, or type the code instead.': 'El lector de códigos no cargó. Revisa la conexión, vuelve a cargar la página o escribe el código.',
    'That photo could not be read. Try taking it again.': 'No se pudo leer esa foto. Intenta tomarla de nuevo.',
    'No QR code found in that photo. Move closer so the code fills most of the frame, hold steady, and try again.': 'No se encontró un código QR en esa foto. Acércate para que el código llene casi todo el cuadro, mantén firme el teléfono e intenta de nuevo.',
    'Type the section first.': 'Escribe la sección primero.',
    'That is not a section code.': 'Ese no es un código de sección.',
    'Or type the section': 'O escribe la sección',
    'Open': 'Abrir',
    '{0} available': '{0} disponibles',
    'No materials match that search.': 'Ningún material coincide con esa búsqueda.',
    'Showing {0} of {1}.': 'Mostrando {0} de {1}.',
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
    'EA': 'UNIDADES',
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
    'All requests': 'Todas las solicitudes', 'All': 'Todos', 'Not ordered': 'Sin pedir', 'Ordered': 'Pedido', 'Received': 'Recibido', 'Received or issued': 'Recibido o entregado',
    'Filter by request status': 'Filtrar por estado de la solicitud', 'Dates': 'Fechas', 'Next 2 weeks': 'Próximas 2 semanas', 'All dates': 'Todas las fechas',
    'Edit request': 'Editar solicitud', 'Send request': 'Enviar solicitud', 'Needed by': 'Se necesita para el',
    'Where it goes or other notes': 'Dónde va u otras notas',
    'In the yard now: {0} {1}': 'En el patio ahora: {0} {1}', 'In the yard: {0} {1}': 'En el patio: {0} {1}',
    'Requested by {0}': 'Solicitado por {0}', 'Needed {0}': 'Para el {0}', 'PO {0}': 'OC {0}', 'Expected {0}': 'Llega el {0}',
    'Past due': 'Atrasado', 'Today, {0}': 'Hoy, {0}', 'Earlier': 'Anteriores',
    'Mark ordered': 'Marcar como pedido', 'Reopen': 'Reabrir',
    'Cancel request': 'Cancelar solicitud', 'Cancel this request?': '¿Cancelar esta solicitud?', 'Keep it': 'Conservar',
    'PO number': 'Número de orden de compra', 'Expected on site': 'Fecha esperada en obra', 'Pick the date it is expected.': 'Elige la fecha en que se espera.',
    'Loading requests': 'Cargando solicitudes', 'No requests yet': 'Aún no hay solicitudes', 'No requests match': 'Ninguna solicitud coincide',
    '{0} requests.': '{0} solicitudes.', '{0} request.': '{0} solicitud.', 'Showing {0} of {1} requests.': 'Mostrando {0} de {1} solicitudes.',
    'Request sent.': 'Solicitud enviada.', 'Request saved.': 'Solicitud guardada.', 'Marked ordered.': 'Marcado como pedido.',
    'Back to not ordered.': 'De vuelta a sin pedir.', 'Request cancelled.': 'Solicitud cancelada.',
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
    'Inventory as Excel': 'Inventario en Excel', 'Look-ahead as Excel': 'Programa de dos semanas en Excel', 'Requests as Excel': 'Solicitudes en Excel',
    'Nothing is waiting to be ordered for those two weeks.': 'No hay nada pendiente de pedir para esas dos semanas.',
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
    'Delete this line?': '¿Eliminar esta línea?', 'Delete this list?': '¿Eliminar esta lista?', 'Delete list': 'Eliminar lista',
    'Delete this delivery?': '¿Eliminar esta entrega?', 'Delivery deleted.': 'Entrega eliminada.', 'List deleted.': 'Lista eliminada.',
    'View as': 'Ver como', 'Viewing as {0}': 'Viendo como {0}', 'Back to admin': 'Volver a admin',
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

  /* ---------- Spanish for material lists, receiving and working with no service ---------- */

  const ES_LISTS = {
    'Waiting to send.': 'En espera de envío.', 'Waiting to send': 'En espera de envío', 'Not sent': 'No enviado',
    'No service. Showing what this phone last loaded.': 'Sin servicio. Se muestra lo último que cargó este teléfono.',
    '{0} change sent.': 'Se envió {0} cambio.', '{0} changes sent.': 'Se enviaron {0} cambios.',
    '{0} waiting': '{0} en espera', '{0} not sent': '{0} sin enviar',
    'Nothing is waiting': 'No hay nada en espera', 'Throw this change away?': '¿Descartar este cambio?', 'Throw away': 'Descartar',
    'Keep it': 'Conservar', 'Try again': 'Reintentar', 'Send now': 'Enviar ahora', 'Sign out anyway': 'Cerrar sesión de todos modos',
    'Sending.': 'Enviando.', 'No service yet. It sends by itself when there is.': 'Aún no hay servicio. Se envía solo cuando lo haya.',
    'This phone could not save. Try again.': 'Este teléfono no pudo guardar. Inténtalo de nuevo.',
    'This line was already ordered, issued or cut.': 'Esta línea ya fue pedida, entregada o cortada.',
    'This line changed before the order went. Check what is already on order for it.': 'Esta línea cambió antes de que saliera el pedido. Revisa lo que ya está pedido de ella.',
    'This material is not in the yard list.': 'Este material no está en la lista del patio.',
    'This was already asked for.': 'Esto ya se había solicitado.',
    'The picture is no longer on this phone.': 'La foto ya no está en este teléfono.',
    'Issue {0} {1} of {2}': 'Entregar {0} {1} de {2}', 'Receive {0} {1} of {2}': 'Recibir {0} {1} de {2}', 'Undo: {0}': 'Deshacer: {0}',
    'Add {0}': 'Agregar {0}', 'Change {0}': 'Cambiar {0}', 'QR code off {0}': 'Quitar código QR de {0}', 'QR code on {0}': 'Código QR en {0}',
    'Delete {0}': 'Eliminar {0}', 'Picture {0}': 'Foto {0}', 'Look-ahead: {0}': 'Programa: {0}',
    'Material list: {0} line': 'Lista de material: {0} línea', 'Material list: {0} lines': 'Lista de material: {0} líneas',
    'Order {0}': 'Pedir {0}', 'From the yard: {0}': 'Del patio: {0}', 'Cut {0}': 'Cortar {0}', 'Received {0}': 'Recibido {0}',
    'Reopen {0}': 'Reabrir {0}', 'Delivery: {0}': 'Entrega: {0}',
    'In the yard': 'En el patio', 'Cut': 'Cortado', 'On order': 'Ya pedido', 'Also asked': 'Ya solicitado',
    'Already ordered: {0}': 'Ya pedido: {0}', 'Already requested: {0}': 'Ya solicitado: {0}', 'by {0}': 'por {0}',
    '{0} of {1} received': '{0} de {1} recibido', '{0} of {1} in the yard': '{0} de {1} en el patio', 'Asked for {0}': 'Se pidió {0}', 'Cut by {0}': 'Cortado por {0}',
    'Issued by {0}': 'Entregado por {0}', 'Cut this line?': '¿Cortar esta línea?', 'Take this off the list?': '¿Quitar esto de la lista?',
    'Reason': 'Motivo', 'Take off': 'Quitar', 'Order': 'Pedir', 'Change': 'Cambiar', 'Reopen': 'Reabrir',
    'Edit': 'Editar', 'Order all': 'Pedir todo', 'Sent {0}': 'Enviada {0}', '{0} line': '{0} línea', '{0} lines': '{0} líneas',
    'Single requests': 'Solicitudes sueltas',
    'Not ordered: {0} on {1} line': 'Sin pedir: {0} en {1} línea', 'Not ordered: {0} on {1} lines': 'Sin pedir: {0} en {1} líneas',
    'On order: {0}': 'Pedido: {0}', 'Loading requests': 'Cargando solicitudes', 'No requests match': 'Ninguna solicitud coincide',
    'No requests yet': 'Aún no hay solicitudes', '{0} request.': '{0} solicitud.', '{0} requests.': '{0} solicitudes.',
    'Showing {0} of {1} requests.': 'Mostrando {0} de {1} solicitudes.', 'Nothing older.': 'No hay nada más antiguo.',
    'Show more': 'Mostrar más', 'Show older': 'Mostrar anteriores', 'Group by': 'Agrupar por', 'By list': 'Por lista',
    'By material': 'Por material', 'By date needed': 'Por fecha', 'New material list': 'Nueva lista de material', 'New list': 'Nueva lista',
    'Change line': 'Cambiar línea', 'Reason for the change': 'Motivo del cambio', 'Request saved.': 'Solicitud guardada.',
    'Material list': 'Lista de material', 'Add to list': 'Agregar a la lista', 'Send list': 'Enviar lista', 'Send list ({0})': 'Enviar lista ({0})',
    'Send anyway': 'Enviar de todos modos', 'Unit': 'Unidad', 'Close': 'Cerrar', 'Type': 'Tipo',
    'A list holds 200 lines. Send this one and start another.': 'Una lista admite 200 líneas. Envía esta y empieza otra.',
    'Add at least one line.': 'Agrega al menos una línea.', 'List sent.': 'Lista enviada.', 'List saved.': 'Lista guardada.',
    'Name the material you need.': 'Escribe el material que necesitas.', 'Name the equipment you need.': 'Escribe el equipo que necesitas.',
    'Pick the date you need it by.': 'Elige la fecha en que lo necesitas.',
    'Marked ordered.': 'Marcado como pedido.', 'Back to not ordered.': 'De vuelta a sin pedir.',
    'Line cut.': 'Línea cortada.', 'Taken off the list.': 'Quitado de la lista.',
    'What goes out': 'Lo que sale', 'Requested': 'Solicitado', 'Requested ({0})': 'Solicitado ({0})', 'Search what was requested': 'Buscar en lo solicitado',
    'Search material or person': 'Buscar material o persona', 'Nothing requested matches': 'Nada de lo solicitado coincide', 'Came in': 'Ya llegó',
    'Still needed': 'Todavía falta', 'Still to come': 'Falta por llegar', 'Issue ({0})': 'Entregar ({0})', 'Add what goes out.': 'Agrega lo que sale.',
    'Enter how much of {0} goes out.': 'Escribe cuánto sale de {0}.', 'Only {0} {1} on record.': 'Solo hay {0} {1} en registro.',
    'Not enough on record. Receive material or correct the count first.': 'No alcanza lo que hay en registro. Recibe material o corrige el conteo primero.',
    'Issued {0} lines to {1}.': 'Se entregaron {0} líneas a {1}.', 'Issue to {0}: {1} lines': 'Entrega a {0}: {1} líneas',
    'Issued. The count was short and was corrected.': 'Entregado. El conteo no alcanzaba y se corrigió.', 'Short when issued': 'No alcanzaba al entregar',
    'Undo all {0} lines?': '¿Deshacer las {0} líneas?', 'Undone. {0} lines are back in the yard.': 'Deshecho. {0} líneas están de vuelta en el patio.',
    'Issue all': 'Entregar todo', 'Receive all': 'Recibir todo', 'It was already sent.': 'Ya se había enviado.', 'Held for others: {0}': 'Apartado para otros: {0}',
    'Start over': 'Empezar de nuevo', 'Start over?': '¿Empezar de nuevo?', 'No lines yet.': 'Todavía no hay líneas.', 'Keep for later': 'Guardar para después',
    'Save pictures only': 'Guardar solo las fotos', 'Already received': 'Ya recibido', 'Undo all ({0})': 'Deshacer todo ({0})',
    '{0} from this delivery was issued. Undo that in Activity first.': '{0} de esta entrega ya se entregó. Deshaz eso primero en Actividad.',
    'Issue crews\' requests': 'Entregar lo que piden las cuadrillas',
    'Another request for this was added. Check the lines.': 'Se agregó otra solicitud de esto. Revisa las líneas.',
    'Receive delivery': 'Recibir entrega', 'Delivery': 'Entrega', 'Deliveries': 'Entregas', 'Take picture': 'Tomar foto',
    'Add from photos': 'Agregar de fotos', 'Vendor': 'Proveedor', 'What came': 'Lo que llegó', 'Add a line': 'Agregar línea',
    'On order ({0})': 'Ya pedido ({0})', 'New': 'Nuevo', 'Section: {0}': 'Sección: {0}', 'Invoice: {0}': 'Factura: {0}',
    'Search what is on order': 'Buscar en lo pedido',
    'Search material, PO or person': 'Buscar material, OC o persona', 'Save delivery': 'Guardar entrega',
    'Ordered: {0}': 'Pedido: {0}', 'Nothing on order matches': 'Nada de lo pedido coincide',
    '{0} more. Search to find them.': '{0} más. Busca para encontrarlos.', 'A delivery holds 20 pictures.': 'Una entrega admite 20 fotos.',
    'A delivery holds 300 lines.': 'Una entrega admite 300 líneas.',
    'That picture could not be read.': 'No se pudo leer esa foto.', 'Name the material.': 'Escribe el material.', 'Name the equipment.': 'Escribe el equipo.',
    'Enter how much came of {0}.': 'Escribe cuánto llegó de {0}.',
    'Add a picture or add what came.': 'Agrega una foto o lo que llegó.', 'Delivery saved.': 'Entrega guardada.',
    'Activity or deliveries': 'Actividad o entregas', 'Search deliveries': 'Buscar entregas',
    'Search vendor, PO, invoice, person or material': 'Buscar proveedor, OC, factura, persona o material',
    'Read invoice': 'Leer factura', 'Reading': 'Leyendo', 'Invoice number': 'Número de factura', 'Invoice {0}': 'Factura {0}', 'Check': 'Revisar',
    'No lines were found in the pictures.': 'No se encontraron líneas en las fotos.',
    'Invoice reading is not set up.': 'La lectura de facturas no está configurada.',
    'Invoice reading has reached its limit for now. Enter the lines by hand.': 'La lectura de facturas llegó a su límite por ahora. Escribe las líneas a mano.',
    'The reader is busy. Try again in a minute.': 'El lector está ocupado. Intenta de nuevo en un minuto.',
    'The invoice could not be read. Enter the lines by hand.': 'No se pudo leer la factura. Escribe las líneas a mano.',
    'No service. The invoice was not read.': 'Sin servicio. No se leyó la factura.',
    '{0} more': '{0} más', 'Received by {0}': 'Recibió {0}', '{0} picture': '{0} foto', '{0} pictures': '{0} fotos',
    'Loading deliveries': 'Cargando entregas', 'No deliveries match': 'Ninguna entrega coincide', 'No deliveries yet': 'Aún no hay entregas',
    '{0} delivery.': '{0} entrega.', '{0} deliveries.': '{0} entregas.', 'Showing {0} of {1} deliveries.': 'Mostrando {0} de {1} entregas.',
    'Received by': 'Recibió', 'Logged by': 'Registró', 'Picture': 'Foto', 'No service': 'Sin servicio',
    'Deliveries as Excel': 'Entregas en Excel', 'From': 'Desde', 'To': 'Hasta', 'With the pictures': 'Con las fotos', 'Save file': 'Guardar archivo',
    'Pick the first and the last day.': 'Elige el primer y el último día.', 'No deliveries in those dates.': 'No hay entregas en esas fechas.',
    '{0} pictures are too many for one file. Pick fewer days.': '{0} fotos son demasiadas para un archivo. Elige menos días.',
    'Picture {0} of {1}': 'Foto {0} de {1}', 'Backup': 'Respaldo', 'Download backup': 'Descargar respaldo', 'Reading {0}': 'Leyendo {0}',
    'Saved {0}': 'Guardado {0}', 'Send material lists': 'Enviar listas de material', 'Order, issue and cut requests': 'Pedir, entregar y cortar solicitudes',
    'Receive deliveries': 'Recibir entregas', 'By day': 'Por día', 'By vendor': 'Por proveedor', 'By PO': 'Por OC', 'No vendor': 'Sin proveedor',
    'No PO': 'Sin OC', '{0} delivery': '{0} entrega', '{0} deliveries': '{0} entregas', 'Section QR': 'QR de sección', 'Notes': 'Notas', 'Put material here': 'Poner material aquí', 'Put in section {0}': 'Poner en la sección {0}',
    'Put {0} in section {1}': 'Poner {0} en la sección {1}', '{0} is in section {1}.': '{0} está en la sección {1}.', 'The material': 'El material',
    'Section QR code': 'Código QR de sección', 'QR label': 'Etiqueta QR', 'See the look-ahead': 'Ver el programa', 'Change the look-ahead': 'Cambiar el programa', 'My lists': 'Mis listas',
    'Building or area': 'Edificio o área', 'Cost code': 'Código de costo', 'Buildings and areas': 'Edificios y áreas', 'Cost codes': 'Códigos de costo',
    'Enter who took it.': 'Escribe quién se lo llevó.', 'Pick the building or area.': 'Elige el edificio o área.', 'Pick the cost code.': 'Elige el código de costo.',
    'Count': 'Contar', 'Counted': 'Contado', 'Save count': 'Guardar conteo', 'Save count ({0})': 'Guardar conteo ({0})', 'Count section {0}': 'Contar sección {0}',
    'Count: no section': 'Contar: sin sección', 'On record: {0} {1}': 'En registro: {0} {1}', 'Enter a count of zero or more.': 'Escribe un conteo de cero o más.',
    'Type at least one count.': 'Escribe al menos un conteo.', 'Count saved.': 'Conteo guardado.', 'Yard count': 'Conteo del patio',
    'Yard count: {0} material': 'Conteo del patio: {0} material', 'Yard count: {0} materials': 'Conteo del patio: {0} materiales',
    '{0} moved since it was counted. Count it again.': '{0} se movió después de contarlo. Cuéntalo de nuevo.',
    '{0} materials moved since they were counted. Count them again.': '{0} materiales se movieron después de contarlos. Cuéntalos de nuevo.',
    'Usage by cost code': 'Uso por código de costo', 'Nothing was issued in those dates.': 'No se entregó nada en esas fechas.', 'A list holds 400 names.': 'Una lista admite 400 nombres.',
    'Action items': 'Pendientes', 'To order': 'Por pedir', 'Late': 'Con retraso', 'Requested, not ordered': 'Solicitado, sin pedir',
    'Not in the yard list': 'Fuera de la lista del patio', 'Cannot compare': 'No se puede comparar', 'Week of {0}': 'Semana del {0}',
    'Needs {0}': 'Necesita {0}', 'Issued: {0}': 'Entregado: {0}', 'Received: {0}': 'Recibido: {0}',
    'Requested: {0}': 'Solicitado: {0}', 'Not requested': 'Sin solicitar', 'Counted differently': 'Se cuenta distinto',
    'Print all sections': 'Imprimir todas las secciones', 'On list': 'En la lista', 'Add all': 'Agregar todo', 'Material list ({0})': 'Lista de material ({0})',
    'Order up to {0}.': 'Pide hasta {0}.', 'Enter an amount to order.': 'Escribe una cantidad para pedir.',
    'A line changed meanwhile. Check the lines.': 'Una línea cambió mientras tanto. Revisa las líneas.',
    'Changed meanwhile: {0}. Check the lines.': 'Cambió mientras tanto: {0}. Revisa las líneas.',
    'On the line now: {0}.': 'En la línea ahora: {0}.',
    'This line changed before the change went. Check it and save it again.': 'Esta línea cambió antes de que saliera el cambio. Revísala y guárdala de nuevo.'
  };
  for (const k of Object.keys(ES_LISTS)) if (!Object.prototype.hasOwnProperty.call(ES, k)) ES[k] = ES_LISTS[k];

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

  /* ---------- opening splash ---------- */

  const splash = $('#splash');
  const splashAt = Date.now();
  let splashEnding = false;
  function endSplash() {
    if (splashEnding || !splash) return;
    splashEnding = true;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wait = Math.max(0, (calm ? 500 : 1500) - (Date.now() - splashAt));     // long enough to see the mark light up
    setTimeout(() => { if (splash.isConnected) splash.classList.add('done'); }, wait);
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
  // A date someone could mean: a year typed as 26 sits in the box as 0026 and is caught here.
  function dayOk(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v >= '2000-01-01' && v <= '2100-12-31'; }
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
    if (code === 'undo_used') return trf('{0} from this delivery was issued. Undo that in Activity first.', (e.info && e.info.name) || tr('Material'));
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
    if (code === 'server' || code === 'refused') return 'The database turned this down. Try again, and tell the admin if it keeps happening.';
    if (code === 'settled' || code === 'taken') return 'This line was already ordered, issued or cut.';
    if (code === 'changed') return 'This line changed before the order went. Check what is already on order for it.';
    if (code === 'no_item') return 'This material is not in the yard list.';
    if (code === 'short' && !(e.info && e.info.on != null)) return 'Not enough on record. Receive material or correct the count first.';
    if (code === 'short') return trf('Only {0} {1} on record. Receive material or correct the count first.', fmt(e.info && e.info.on), tr((e.info && e.info.unit) || ''));
    if (code === 'duplicate') return 'This was already asked for.';
    if (code === 'lost') return 'The picture is no longer on this phone.';
    if (code === 'read_off') return 'Invoice reading is not set up.';
    if (code === 'read_limit') return 'Invoice reading has reached its limit for now. Enter the lines by hand.';
    if (code === 'read_busy') return 'The reader is busy. Try again in a minute.';
    if (code === 'read_failed') return 'The invoice could not be read. Enter the lines by hand.';
    if (code === 'moved') {
      const s = (e.info && Array.isArray(e.info.skipped) && e.info.skipped) || [];
      return s.length === 1 ? trf('{0} moved since it was counted. Count it again.', (s[0] && s[0].name) || tr('The material'))
        : trf('{0} materials moved since they were counted. Count them again.', fmt(s.length));
    }
    return 'Could not reach the inventory. Check the connection and try again.';
  }

  let toastTimer = 0;
  // queued: the change is saved on the phone and has not reached the server yet.
  function toast(msg, queued) {
    const box = $('#toast');
    box.textContent = tr(msg) + (queued ? ' ' + tr('Waiting to send.') : '');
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
  // A form on its way to the server: nothing typed into it now would go with it, so nothing can be.
  function hold(form, on) { busy(form, on); form.inert = on; }
  // Its window stays until the answer is here. Closed before that, a "no" would have nobody to show the lines to. The browser
  // says a little late that a window was closed, so one with a "no" to show is opened again by whoever shows it.
  function stayWhile(dlg, sending) {
    dlg.addEventListener('cancel', ev => { if (sending()) ev.preventDefault(); });
    dlg.addEventListener('close', () => { if (sending() && S.me) openDialog(dlg); });
  }

  /* ---------- data: the server ---------- */

  // Every read and write goes through the mm_* database functions (see database-setup.sql).
  // The server checks the session and decides what this person may see and do; hiding a button here is only for tidiness.
  const CFG = window.MM_CONFIG || {};
  const TOKEN_KEY = 'mm-session', ME_KEY = 'mm-me';
  // A random key of this phone's own. The server keeps wrong passwords from a phone a person has signed in on apart
  // from everyone else's, so a stranger guessing at a username cannot lock that person out of their own phone. It
  // opens nothing by itself and stays through sign-out. DEVICE_FOR: who this phone was last made known for.
  const DEVICE_KEY = 'mm-device', DEVICE_FOR = 'mm-device-for';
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
    let body = null;
    try { body = await res.json(); } catch (e) { /* no detail to read */ }
    msg = String((body && body.message) || '');
    if (status === 401 || status === 403) throw failure('bad_key', msg);
    if (status === 404) throw failure('no_setup', msg);
    // The database read what was sent and said no, with its own error code. The same thing sent again gets the same
    // answer, so this is a "no" and not "no service": a change that waits must not wait on it for ever.
    if ((status === 400 || status === 409 || status === 422) && body && typeof body.code === 'string' && typeof body.message === 'string') {
      const e = failure('refused', msg);
      e.info = { error: 'refused', detail: (body.code + ' ' + body.message).slice(0, 200) };
      throw e;
    }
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
  // An admin using the app as another role (Settings, View as). The server treats the session as that role for
  // everything, so the page is that role too. This only says the way back should be offered.
  function viewAs() { return S.me && S.me.role !== 'admin' && typeof S.me.viewAs === 'string' ? S.me.viewAs : ''; }
  function permSig(me) { return me ? me.role + '|' + (me.perms || []).slice().sort().join(',') : ''; }

  function keep(key, value) {
    try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch (e) { /* lasts for this visit only */ }
  }
  function kept(key) { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } }
  let deviceMade = '';
  function deviceKey() {
    let k = kept(DEVICE_KEY);
    if (!/^[A-Za-z0-9-]{32,200}$/.test(k)) { k = deviceMade || (deviceMade = uuid() + uuid()); keep(DEVICE_KEY, k); }
    return k;
  }
  // A phone that was already signed in is made known to the server once, so it counts as this person's own.
  function knowDevice() {
    if (!S.token || !S.me || kept(DEVICE_FOR) === S.me.id) return;
    const mine = S.token, uid = S.me.id;
    rpc('mm_device', { p_token: mine, p_device: deviceKey() }).then(() => { if (S.token === mine) keep(DEVICE_FOR, uid); }).catch(() => { /* asked again the next time the app opens */ });
  }

  /* ---------- data: kept on the phone, and changes waiting to be sent ---------- */

  // BASE is what the server last sent. What is on screen (S.items and the rest) is BASE with the changes still
  // waiting to be sent laid over it, so the app reads the same with or without service. BASE is also saved on the
  // phone (outbox.js), which is what the app opens with when there is no service.
  const STORE = window.MMStore && window.MMStore.available() ? window.MMStore : null;
  const MAPS = ['items', 'requests', 'lists', 'plan', 'lines', 'deliveries'];
  // toIssue: what the crews are waiting for that the yard can issue. The server sends it whole, to the people who issue it.
  const BASE = { items: new Map(), log: [], requests: new Map(), lists: new Map(), plan: new Map(), lines: new Map(), deliveries: new Map(), toIssue: [] };
  // Older rows, read a page at a time when someone asks for them. Kept for this visit only.
  const OLDER = { requests: new Map(), lists: new Map(), deliveries: new Map(), log: [], end: {}, edge: {}, got: {} };
  // ops: changes waiting to be sent (or turned down by the server: state "stuck"). sent: changes the server has
  // taken that are not in BASE yet.
  const OUT = { ops: [], sent: [], seq: 0, timer: 0, running: null, loaded: false, cacheBad: false, fullAt: 0, signout: false, confirm: '' };
  const CACHE_V = 1, FULL_EVERY = 20 * 3600 * 1000, OLD_REQ_DAYS = 45, OLD_DELIV_DAYS = 30;

  function uuid() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, v => v.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function newItemId() { return 'm' + uuid().replace(/-/g, ''); }
  function tempId(id) { return String(id).indexOf('p:') === 0; }     // made on this phone, not sent yet
  function sameName(items, name) {
    const n = up(name);
    if (!n) return null;
    for (const it of items.values()) if (up(it.name) === n) return it;
    return null;
  }

  // Whether two amounts are counted the same way: each, or by the foot. A unit left empty says nothing, so it fits any.
  // The database has the same rule (mm.same_unit).
  function sameUnit(a, b) {
    const x = unitName(up(a).split(' ')[0]), y = unitName(up(b).split(' ')[0]);
    return !x || !y || x === y;
  }
  // How much of a line can be issued: all of it while it is not ordered, and what has come in for it once it is
  // (mm.issuable). held: it came in for a crew and is in the yard until they get it.
  function issuable(r) {
    if (r.kind === 'equipment') return 0;
    if (r.status === 'open') return num(r.qty);
    return r.held && (r.status === 'ordered' || r.status === 'received') ? Math.min(num(r.got), num(r.qty)) : 0;
  }
  // A request line the way the server sends a line that is waiting to be issued (mm.issue_json).
  function waitRow(r, it, lists) {
    const l = r.listId ? lists.get(r.listId) : null;
    return { id: r.id, itemId: it.id, name: r.name || '', qty: issuable(r), unit: r.unit || '', needed: r.needed || '', note: r.note || '', by: r.by, byName: r.byName || '',
      list: r.listId || '', where: l ? l.note || '' : '', came: r.status !== 'open' };
  }
  // Keeps the waiting lines in step with a line that was changed here.
  function rewait(V, r) {
    if (!can('inv_edit') || !(can('req_issue') || can('req_manage')) || !r.crew || tempId(r.id)) return;
    const it = r.kind === 'equipment' ? null : (r.itemId && V.items.get(r.itemId)) || sameName(V.items, r.name), i = V.toIssue.findIndex(x => x.id === r.id);
    if (!it || !(issuable(r) > 0)) { if (i >= 0) V.toIssue.splice(i, 1); return; }
    const row = waitRow(r, it, V.lists);
    if (i >= 0) V.toIssue[i] = Object.assign({}, row, { where: row.where || V.toIssue[i].where }); else V.toIssue.push(row);
  }
  // A line on order that has partly come: what came stays on it, received (mm.split_came). Returns the rest as a line of its own,
  // under the id given, or null when there is no rest. now: who did it, and when.
  function partCame(V, r, now, id) {
    const rest = round4(num(r.qty) - num(r.got)), came = Object.assign({}, r, now, { qty: Math.min(num(r.qty), num(r.got)), status: 'received' });
    V.requests.set(r.id, came);
    rewait(V, came);
    return rest > 0 ? Object.assign({}, r, { id: id, qty: rest, got: 0, held: false, asked: null, unitAsked: null, splitFrom: r.splitFrom || r.id }) : null;
  }

  // How each kind of change shows on screen before the server has it. V holds copies: BASE is never changed here.
  const PATCH = {
    mm_post(V, a, o) {
      const it = V.items.get(a.p_item), q = num(a.p_qty);
      if (!it) return;
      V.items.set(it.id, Object.assign({}, it, a.p_kind === 'issue' ? { used: round4(num(it.used) + q) } : { received: round4(num(it.received) + q) }));
      V.log.push({ id: 'p:' + o.id, itemId: it.id, itemName: it.name, unit: it.unit, kind: a.p_kind, qty: q, date: a.p_day || isoOf(o.at),
        who: a.p_who || '', ref: a.p_ref || '', note: a.p_note || '', area: a.p_kind === 'issue' ? a.p_area || '' : '', cost: a.p_kind === 'issue' ? a.p_cost || '' : '',
        at: o.at, by: o.uid, byName: S.me ? S.me.name : '', wait: o.state !== 'sent' });
    },
    // What went out in one go. Each line takes its amount off the count and settles the request it is for, as the server
    // does it (mm.issue_line): all of it, or part of it, with the rest still waiting.
    mm_issue_save(V, a, o) {
      const d = a.p_data || {}, by = S.me ? S.me.name : '', wait = o.state !== 'sent', done = new Set();
      (d.lines || []).forEach((x, i) => {
        const id = 'p:' + o.id + ':' + i, q = num(x.qty), it = V.items.get(x.itemId) || sameName(V.items, x.name), key = String(x.requestId || '');
        let ref = '';
        if (it && key && !done.has(key)) {
          const w = V.toIssue.find(y => y.id === key), r = V.requests.get(key), whole = r || w;
          // put on order while this waited to be sent: the crew has it, so it is settled too
          if (w || (r && mayIssue(r) && (issuable(r) > 0 || (r.status === 'ordered' && !(num(r.got) > 0))))) {
            done.add(key);
            ref = up(whole.byName) === up(d.who) ? 'Request' : 'Request: ' + (whole.byName || '');
            const same = sameUnit(whole.unit, it.unit);
            if (r) {
              const qty = num(r.qty), got = num(r.got), rest = round4(!same ? num(x.left) : r.status === 'received' ? Math.min(got, qty) - q : qty - q);
              const out = { status: 'filled', itemId: it.id, qty: q, got: q, unit: it.unit || r.unit, held: false, statusBy: by, statusAt: o.at, wait: wait };
              if (rest <= 0) {
                V.requests.set(key, Object.assign({}, r, out, same ? { asked: q === qty ? r.asked : r.asked == null ? qty : r.asked }
                  : { asked: r.asked == null ? qty : r.asked, unitAsked: r.unitAsked || r.unit }));
              } else if (rest < qty) {
                const left = same ? Math.max(round4(got - q), 0) : Math.min(got, rest);
                const ask = same && r.unitAsked != null ? round4(num(r.asked) * q / qty) : null;      // asked for in another unit: that is parted along
                V.requests.set(key, Object.assign({}, r, { qty: same ? round4(qty - q) : rest, got: left, held: !!r.held && left > 0, asked: ask == null ? r.asked : round4(num(r.asked) - ask) }));
                V.requests.set(id, Object.assign({}, r, out, { id: id, splitFrom: r.splitFrom || r.id, why: '', asked: same ? ask : round4(qty - rest), unitAsked: !same ? r.unit : ask == null ? null : r.unitAsked }));
              }
              rewait(V, V.requests.get(key));
            } else {
              const rest = same ? round4(num(w.qty) - q) : Math.min(num(w.qty), num(x.left)), n = V.toIssue.indexOf(w);
              if (rest > 0) V.toIssue[n] = Object.assign({}, w, { qty: rest }); else V.toIssue.splice(n, 1);
            }
          }
        }
        if (it) V.items.set(it.id, Object.assign({}, it, { used: round4(num(it.used) + q) }));
        V.log.push({ id: id, itemId: it ? it.id : x.itemId || '', itemName: it ? it.name : x.name || '', unit: it ? it.unit : '', kind: 'issue', qty: q, date: d.day || isoOf(o.at),
          who: d.who || '', ref: ref, note: d.note || '', area: d.area || '', cost: d.cost || '', at: o.at, by: o.uid, byName: by, issue: a.p_id, wait: wait });
      });
    },
    // A yard count: a shortage is counted as used and a surplus as received, as the server does it.
    mm_count(V, a, o) {
      for (const l of (a.p_data && a.p_data.lines) || []) {
        const it = V.items.get(l.id), c = num(l.count);
        if (!it || (o.skip && o.skip.indexOf(l.id) >= 0)) continue;      // the server left that one alone: it had moved
        const raw = round4(num(it.received) - num(it.used)), diff = round4(c - raw), seen = round4(c - Math.max(raw, 0));
        if (!diff) continue;
        V.items.set(it.id, Object.assign({}, it, diff > 0 ? { received: round4(num(it.received) + diff) } : { used: round4(num(it.used) - diff) }));
        if (seen) {
          V.log.push({ id: 'p:' + o.id + ':' + it.id, itemId: it.id, itemName: it.name, unit: it.unit, kind: 'adjust', qty: seen, date: isoOf(o.at),
            who: '', ref: '', note: 'Yard count', at: o.at, by: o.uid, byName: S.me ? S.me.name : '', wait: o.state !== 'sent' });
        }
      }
    },
    mm_undo(V, a) {
      const id = String(a.p_log), i = V.log.findIndex(e => e.id === id);
      if (i < 0) return;
      const e = V.log[i], it = V.items.get(e.itemId);
      V.log.splice(i, 1);
      if (!it) return;
      V.items.set(it.id, Object.assign({}, it, e.kind === 'issue'
        ? { used: Math.max(round4(num(it.used) - num(e.qty)), 0) } : { received: Math.max(round4(num(it.received) - num(e.qty)), 0) }));
    },
    mm_item_save(V, a, o) {
      const d = a.p_data || {}, id = a.p_id || d.newId, cur = id ? V.items.get(id) : null;
      if (!id || (a.p_id && !cur)) return;
      if (a.p_move_from && V.items.has(a.p_move_from)) V.items.set(a.p_move_from, Object.assign({}, V.items.get(a.p_move_from), { code: '' }));
      V.items.set(id, Object.assign({ id: id }, cur || {}, {
        name: d.name, type: d.type || '', unit: d.unit || '', section: d.section || '',
        // a count the form left alone stays what it is now
        received: cur && d.receivedSame ? num(cur.received) : num(d.received), used: !cur ? 0 : d.usedSame ? num(cur.used) : num(d.used),
        min: d.min == null ? null : d.min, code: 'code' in d ? d.code || '' : cur ? cur.code || '' : '', wait: o.state !== 'sent'
      }));
    },
    mm_code_set(V, a) {
      const it = V.items.get(a.p_id);
      if (a.p_move_from && V.items.has(a.p_move_from)) V.items.set(a.p_move_from, Object.assign({}, V.items.get(a.p_move_from), { code: '' }));
      if (it) V.items.set(it.id, Object.assign({}, it, { code: a.p_code || '' }));
    },
    mm_item_delete(V, a) { V.items.delete(a.p_id); },
    mm_item_place(V, a) {
      const it = V.items.get(a.p_id);
      if (it) V.items.set(it.id, Object.assign({}, it, { section: a.p_section || '' }));
    },
    mm_request_save(V, a, o) {
      const id = a.p_id == null ? '' : String(a.p_id), r = V.requests.get(id), d = a.p_data || {};
      if (!r) return;
      const same = up(d.name) === up(r.name) && sameUnit(d.unit, r.unit), now = { statusBy: S.me ? S.me.name : '', statusAt: o.at, wait: o.state !== 'sent' };
      let qty = num(d.qty);
      // some of it was issued since the form was opened: what was added or taken off counts, on what is left
      if (d.qtyFrom != null && num(d.qtyFrom) !== num(r.qty) && same
        && Array.from(V.requests.values()).some(x => x.splitFrom && x.splitFrom === (r.splitFrom || r.id))) qty = round4(num(r.qty) + qty - num(d.qtyFrom));
      if (qty <= 0) {
        // nothing more is wanted: the rest is cut, and what has come in for it is kept
        const rest = r.status === 'ordered' && num(r.got) > 0 ? partCame(V, r, now, 'p:' + o.id) : r;
        if (rest) { const cut = Object.assign({}, rest, now, { status: 'cancelled' }); V.requests.set(cut.id, cut); rewait(V, cut); }
        return;
      }
      const n = Object.assign({}, r, { kind: d.kind === 'equipment' ? 'equipment' : 'material', itemId: d.itemId || '', name: d.name, qty: qty,
        unit: d.unit || '', needed: d.needed, note: d.note || '', wait: now.wait });
      if (same && r.status === 'ordered' && num(r.got) >= qty) { n.status = 'received'; n.statusAt = o.at; }      // all that is wanted of it has come
      if (r.by !== o.uid && qty !== num(r.qty)) { n.asked = r.asked == null ? r.qty : r.asked; n.why = d.why || ''; }
      V.requests.set(id, n);
      rewait(V, n);
    },
    mm_list_send(V, a, o) {
      const d = a.p_data || {}, by = S.me ? S.me.name : '', at = num(d.at) || o.at;
      if (V.lists.has(a.p_id)) return;       // the server's own copy is already here
      V.lists.set(a.p_id, { id: a.p_id, by: o.uid, byName: by, at: at, needed: d.needed, note: d.note || '', wait: o.state !== 'sent' });
      (d.lines || []).forEach((x, i) => {
        const id = 'p:' + a.p_id + ':' + i;
        V.requests.set(id, { id: id, kind: x.kind === 'equipment' ? 'equipment' : 'material', itemId: x.itemId || '', name: x.name, qty: x.qty, unit: x.unit || '',
          needed: d.needed, note: x.note || '', status: 'open', by: o.uid, byName: by, at: at, po: '', eta: null, listId: a.p_id, asked: null, got: 0, why: '',
          wait: o.state !== 'sent' });
      });
    },
    mm_line_act(V, a, o) {
      const d = a.p_data || {}, now = { statusBy: S.me ? S.me.name : '', statusAt: o.at, wait: o.state !== 'sent' };
      let r = V.requests.get(String(a.p_id));
      if (!r) return;
      if ((a.p_act === 'cut' || a.p_act === 'reopen') && r.status === 'ordered' && num(r.got) > 0) {
        r = partCame(V, r, now, 'p:' + o.id);      // what has come stays as it is: this is about the rest
        if (!r) return;
      }
      const n = Object.assign({}, r, now);
      if (a.p_act === 'order') {
        // an amount for a line no longer waiting, or Change for one no longer on order, or one sent from a look at the line before
        // it changed (more than it holds now, another amount on it than the window showed, a name or unit it no longer has, for
        // Change a PO or date it no longer has): the server turns it down
        if ((d.qty != null && (r.status !== 'open' || num(d.qty) > num(r.qty))) || (d.change && r.status !== 'ordered')) return;
        if ((d.lineQty != null && round4(num(d.lineQty)) !== round4(num(r.qty)))
            || (d.name != null && d.name !== (r.name || '')) || (d.unit != null && d.unit !== (r.unit || ''))
            || (d.poWas != null && d.poWas !== (r.po || '')) || (d.etaWas != null && (d.etaWas || null) !== (r.eta || null))) return;
        const q = d.qty == null ? 0 : num(d.qty);
        if (r.status === 'open' && q > 0 && q < num(r.qty)) {
          // Part of it is ordered: that part is a line of its own, beside the rest, as the server does it (mm_line_act).
          const ask = r.unitAsked != null ? round4(num(r.asked) * q / num(r.qty)) : null, part = 'p:' + o.id;
          const rest = Object.assign({}, r, { qty: round4(num(r.qty) - q), asked: r.asked == null ? null : round4(num(r.asked) - (ask || 0)) });
          V.requests.set(r.id, rest);
          rewait(V, rest);
          V.requests.set(part, Object.assign({}, r, now, { id: part, qty: q, status: 'ordered', po: d.po || '', eta: d.eta || null, asked: ask,
            unitAsked: ask == null ? null : r.unitAsked, got: 0, held: false, why: '', splitFrom: r.splitFrom || r.id }));
          return;
        }
        n.status = 'ordered'; n.po = d.po || ''; n.eta = d.eta || null;
      }
      else if (a.p_act === 'cut') { n.status = 'cancelled'; n.why = d.why || ''; }
      else if (a.p_act === 'reopen') {
        n.status = 'open'; n.po = ''; n.eta = null; n.why = ''; n.got = 0; n.held = false;
        if (r.unitAsked != null) { n.qty = r.asked; n.unit = r.unitAsked; n.asked = null; n.unitAsked = null; }      // as it was asked for
      }
      else if (a.p_act === 'received') { n.status = 'received'; n.got = Math.max(num(r.got), num(r.qty)); }
      else if (a.p_act === 'fill') {
        const q = d.qty == null ? num(r.qty) : num(d.qty), it = (r.itemId && V.items.get(r.itemId)) || sameName(V.items, r.name);
        if (it) { V.items.set(it.id, Object.assign({}, it, { used: round4(num(it.used) + q) })); n.itemId = it.id; }
        if (q !== num(r.qty)) n.asked = r.asked == null ? r.qty : r.asked;
        n.status = 'filled'; n.qty = q; n.got = q;
      }
      V.requests.set(n.id, n);
      rewait(V, n);
    },
    mm_delivery_save(V, a, o) {
      const d = a.p_data || {}, by = S.me ? S.me.name : '', cur = V.deliveries.get(a.p_id), hold = d.hold === true;      // see mm_delivery_save
      const head = { at: num(d.at) || o.at, vendor: d.vendor || '', po: d.po || '', invoice: d.invoice || '', signedBy: d.signedBy || '', note: d.note || '' };
      if (cur) { V.deliveries.set(a.p_id, Object.assign({}, cur, head)); return; }      // already counted: only its heading changes
      const lines = [];
      for (const x of d.lines || []) {
        // only a request that is on order is received against: anything else counts as a line of its own, as on the server
        const q = num(x.qty), r0 = x.requestId ? V.requests.get(String(x.requestId)) : null;
        let r = r0 && r0.status === 'ordered' ? r0 : null;
        if (!r && !x.name) continue;
        const kind = r ? r.kind : x.kind === 'equipment' ? 'equipment' : 'material', name = r ? r.name : x.name || '';
        let unit = x.unit || (r ? r.unit : '') || '';
        let item = (r && V.items.has(r.itemId) ? r.itemId : '') || x.itemId || '';
        if (kind === 'material') {
          const it = (item && V.items.get(item)) || sameName(V.items, name);
          // where it was put is kept for a material this adds to the yard, and for one that had no section yet
          if (it) {
            V.items.set(it.id, Object.assign({}, it, { received: round4(num(it.received) + q), section: it.section || x.section || '' }));
            item = it.id;
            if (r && sameUnit(r.unit, it.unit)) unit = r.unit;
          }
          else if (x.newItemId) {
            V.items.set(x.newItemId, { id: x.newItemId, name: name, type: x.type || '', unit: unit, section: x.section || '', received: q, used: 0, min: null, code: '', wait: true });
            item = x.newItemId;
          }
        } else {
          item = '';
        }
        const now = { itemId: item || (r ? r.itemId : ''), po: (r && r.po) || d.po || '', statusBy: by, statusAt: o.at, wait: o.state !== 'sent' };
        let part = 'p:' + a.p_id + ':' + lines.length;      // a line this parts from the order, until the server has named it
        if (r && kind === 'material' && !sameUnit(r.unit, unit)) {
          // Ordered in one unit and counted in another: it covers the whole order, or all but what is still to come (x.left).
          const left = num(x.left), owed = round4(num(r.qty) - num(r.got));
          if (left < owed && num(r.got) > 0) { r = partCame(V, r, {}, part); part += ':1'; }
          if (left >= owed) r = null;      // none of the order is covered by this
          else {
            const came = { status: 'received', qty: q, got: q, unit: unit, held: hold && !!r.crew };
            if (left > 0) {
              V.requests.set(r.id, Object.assign({}, r, { qty: left, po: now.po }));
              r = Object.assign({}, r, now, came, { id: part, asked: round4(num(r.qty) - left), unitAsked: r.unit, splitFrom: r.splitFrom || r.id });
            } else {
              r = Object.assign({}, r, now, came, { asked: r.asked == null ? num(r.qty) : r.asked, unitAsked: r.unitAsked || r.unit });
            }
            V.requests.set(r.id, r);
            rewait(V, r);
          }
        } else if (r) {
          const got = round4(num(r.got) + q);
          r = Object.assign({}, r, now, { got: got, status: got >= num(r.qty) || x.done ? 'received' : r.status, held: !!r.held || (hold && !!r.crew && kind === 'material') });
          V.requests.set(r.id, r);
          rewait(V, r);
        }
        lines.push({ requestId: r ? r.id : '', itemId: item, kind: kind, name: name, qty: q, unit: unit });
      }
      V.deliveries.set(a.p_id, Object.assign({ id: a.p_id, by: o.uid, byName: by, savedAt: o.at, photoCount: num(d.photos), lines: lines, photos: [], wait: o.state !== 'sent' }, head));
    },
    mm_plan_save(V, a) {
      const d = a.p_data || {};
      V.plan.set(a.p_week, Object.assign({ week: a.p_week }, V.plan.get(a.p_week) || {}, { work: d.work || '', crew: Array.isArray(d.crew) ? d.crew : [], byName: S.me ? S.me.name : '' }));
    },
    mm_plan_line_save(V, a, o) {
      const d = a.p_data || {}, id = a.p_id == null ? 'p:' + o.id : String(a.p_id), cur = V.lines.get(id);
      if (a.p_id != null && !cur) return;
      const n = Object.assign({ id: id, pos: 1e9, deleted: false, byName: S.me ? S.me.name : '', itemId: null }, cur || {},
        { week: d.week, kind: d.kind, name: d.name, qty: d.qty, unit: d.unit || '' });
      if (Object.prototype.hasOwnProperty.call(d, 'itemId')) n.itemId = d.itemId || null;
      V.lines.set(id, n);
    },
    mm_plan_line_delete(V, a) { V.lines.delete(String(a.p_id)); }
  };

  function rebuild() {
    const V = { log: BASE.log, toIssue: BASE.toIssue };
    for (const k of MAPS) V[k] = BASE[k];
    for (const k of ['requests', 'lists', 'deliveries']) {
      if (!OLDER[k].size) continue;
      V[k] = new Map(OLDER[k]);
      for (const [id, v] of BASE[k]) V[k].set(id, v);
    }
    if (OLDER.log.length) {
      const have = new Set(BASE.log.map(e => e.id));
      V.log = BASE.log.concat(OLDER.log.filter(e => !have.has(e.id)));
    }
    const pend = OUT.sent.concat(OUT.ops.filter(o => o.state === 'wait' && PATCH[o.fn])).sort((a, b) => num(a.seq) - num(b.seq));
    if (pend.length) {
      for (const k of MAPS) if (V[k] === BASE[k]) V[k] = new Map(BASE[k]);
      V.log = V.log.slice();
      V.toIssue = V.toIssue.slice();
      for (const o of pend) {
        try { PATCH[o.fn](V, o.args || {}, o); } catch (e) { /* a change that no longer fits what is there shows once it is sent */ }
      }
      V.log.sort((a, b) => num(b.at) - num(a.at));
    }
    for (const k of MAPS) S[k] = V[k];
    S.log = V.log;
    S.toIssue = V.toIssue;
    S.gen = (S.gen || 0) + 1;
  }

  function metaNow() {
    return { v: CACHE_V, rev: S.rev, sig: permSig(S.me), site: S.site, people: S.people, catalog: S.catalog, mail: S.mail || null, mailTo: S.mailTo || [], toIssue: BASE.toIssue, fullAt: OUT.fullAt };
  }
  function everything() {
    const puts = [];
    for (const k of MAPS) for (const [id, v] of BASE[k]) puts.push([k, id, v]);
    for (const e of BASE.log) puts.push(['log', e.id, e]);
    return puts;
  }
  // Saves on the phone what the server just sent. If a save fails, the next one writes everything again.
  function persist(full, puts, dels) {
    if (!STORE || !S.me) return;
    const all = full || OUT.cacheBad;
    OUT.cacheBad = false;
    STORE.recWrite(S.me.id, all ? everything() : puts, all ? [] : dels, all, metaNow()).catch(() => { OUT.cacheBad = true; });
  }
  // Opens with what the phone kept from last time. True when there was something to open with.
  async function loadCache() {
    if (!STORE || !S.me) return false;
    const uid = S.me.id;
    let meta, rows;
    try {
      meta = await STORE.get('meta|' + uid);
      await refreshOut();
      if (!meta || meta.v !== CACHE_V || meta.sig !== permSig(S.me) || !(num(meta.rev) > 0)) return false;
      rows = await STORE.recAll(uid);
    } catch (e) {
      return false;
    }
    if (!S.me || S.me.id !== uid || S.rev > 0) return false;      // a load from the server got here first
    const cutReq = Date.now() - (OLD_REQ_DAYS + 1) * 864e5, cutDeliv = Date.now() - (OLD_DELIV_DAYS + 1) * 864e5, dels = [];
    for (const row of rows) {
      const k = row.c, v = row.v;
      if (!v) continue;
      if (k === 'log') { BASE.log.push(v); continue; }
      if (MAPS.indexOf(k) < 0) continue;
      const id = k === 'plan' ? v.week : v.id;
      // what was settled long ago is dropped from the phone; it is still on the server and can be read from there
      if (k === 'requests' && v.status !== 'open' && v.status !== 'ordered' && !v.held && num(v.statusAt || v.at) < cutReq) { dels.push([k, id]); continue; }
      if (k === 'deliveries' && num(v.at) < cutDeliv) { dels.push([k, id]); continue; }
      BASE[k].set(id, v);
    }
    BASE.log.sort((a, b) => num(b.at) - num(a.at));
    for (const e of BASE.log.splice(LOG_LIMIT)) dels.push(['log', e.id]);
    const used = new Set(Array.from(BASE.requests.values(), r => r.listId));
    for (const [id, l] of BASE.lists) if (!used.has(id) && num(l.at) < cutReq) { BASE.lists.delete(id); dels.push(['lists', id]); }
    for (const e of BASE.log) if (e.by) S.names[e.by] = e.byName || '';
    S.rev = num(meta.rev);
    S.site = meta.site || null;
    S.people = Array.isArray(meta.people) ? meta.people : [];
    S.catalog = Array.isArray(meta.catalog) ? meta.catalog : [];
    S.mail = meta.mail || null;
    S.mailTo = Array.isArray(meta.mailTo) ? meta.mailTo : [];
    BASE.toIssue = Array.isArray(meta.toIssue) ? meta.toIssue : [];
    OUT.fullAt = Array.isArray(meta.toIssue) ? num(meta.fullAt) : 0;      // kept by the app from before it knew these lines: everything is loaded again
    S.canWrite = can('inv_edit');
    S.itemsSeen = true; S.itemsLoaded = true; S.logSeen = true;
    rebuild();
    if (dels.length) STORE.recWrite(uid, [], dels, false, null).catch(() => {});
    return true;
  }
  // Reads the waiting changes back from the phone: at the start, and after another tab or the background sender ran.
  async function refreshOut() {
    if (!STORE || !S.me) return;
    const uid = S.me.id;
    let all;
    try { all = await STORE.outAll(); } catch (e) { return; }
    if (!S.me || S.me.id !== uid) return;
    OUT.loaded = true;
    for (const o of all) OUT.seq = Math.max(OUT.seq, num(o.seq));
    const mine = all.filter(o => o.uid === uid), left = new Set(mine.map(o => o.id));
    const gone = OUT.ops.some(o => o.state === 'wait' && !left.has(o.id));
    OUT.ops = mine;
    rebuild();
    schedule();
    if (gone) syncNow();      // something was sent from elsewhere: load what it changed
    kick(true);
  }
  // One change goes out at a time, whichever tab sends it, or the background sender. wait: how long to stand in line for that,
  // in ms. After it the work is left undone.
  function locked(work, wait) {
    if (!navigator.locks || !navigator.locks.request) return work();
    if (!wait || typeof AbortController !== 'function') return navigator.locks.request('mm-outbox', work);
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), wait);
    return navigator.locks.request('mm-outbox', { signal: stop.signal }, () => { clearTimeout(t); return work(); })
      .catch(e => { if (!e || e.name !== 'AbortError') throw e; });
  }
  function opGone(id) {
    const i = OUT.ops.findIndex(o => o.id === id);
    return i < 0 ? null : OUT.ops.splice(i, 1)[0];
  }
  // The server took it. It stays laid over BASE until a load brings it back from the server.
  function opSent(id, out) {
    const op = opGone(id);
    if (op && PATCH[op.fn] && !(out && out.again)) {      // again: the server had it already, and did nothing
      OUT.sent.push(Object.assign({}, op, { state: 'sent', rev: num(out && out.rev),
        skip: out && Array.isArray(out.skipped) ? out.skipped.map(s => s && s.id) : null }));
    }
  }
  // Asks the server to make one change. Only the database turning it down counts as "no": anything else (no
  // signal, a timeout, a network that answers with its own page) is "no service", and the change waits.
  async function askDo(op, now) {
    try {
      return await call('mm_do', { p_op: op.id, p_fn: op.fn, p_args: atOnce(op.args, now) });
    } catch (e) {
      if (e && (e.info || e.code === 'auth')) throw e;
      throw failure('unavailable');
    }
  }
  // now: what only holds while the person is still looking at the form. It goes with the first try and is never kept.
  function atOnce(args, now) { return now ? Object.assign({}, args, { p_data: Object.assign({}, args.p_data, now) }) : args; }
  // Text the database cannot keep (half of an emoji left by a cut, a null character from a scanned code) is taken
  // out before a change is saved, so one odd character cannot hold up everything waiting behind it.
  function scrub(v) {
    if (typeof v === 'string') return v.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]|\u0000/g, m => (m.length === 2 ? m : ''));
    if (Array.isArray(v)) return v.map(scrub);
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      const o = {};
      for (const k of Object.keys(v)) o[k] = scrub(v[k]);
      return o;
    }
    return v;
  }
  /* A change that can wait for service. It is written to the phone first, then sent. The answer is the server's, or
     { queued: true } when there is no service: the change then shows on screen and goes out by itself later.
     label: how the change reads in the waiting list, as [text, value, value]. more: pictures that go with it. now: see atOnce.
     onKept: called once the change is kept on the phone to go out, whatever the answer. One turned down after that is taken
     off the phone again, and what is thrown says so (dropped). opId: the id of an earlier try of the very same change whose
     answer never came, so the server answers with what it did then instead of doing it twice. */
  async function send(fn, args, label, more, now, onKept, opId) {
    if (!S.me || !S.token) throw failure('auth');
    args = scrub(args);
    const base = Math.max(OUT.seq + 1, Date.now());
    const op = { id: opId || uuid(), seq: base, uid: S.me.id, fn: fn, args: args, at: Date.now(), label: scrub(label || [fn]), state: 'wait' };
    const pics = (more || []).map((p, i) => ({
      id: uuid(), seq: base + 1 + i, uid: op.uid, kind: 'photo', fn: 'mm_photo_put', pix: p.id, at: op.at, state: 'wait', label: ['Picture {0}', String(i + 1)],
      args: { p_id: p.id, p_delivery: p.delivery, p_pos: i, p_w: p.w, p_h: p.h }
    }));
    OUT.seq = base + pics.length;
    let kept = false;
    if (STORE) {
      try {
        await STORE.outAdd([op].concat(pics), (more || []).map(p => ({ id: p.id, buf: p.buf, w: p.w, h: p.h })));
        kept = true;
      } catch (e) { /* the phone would not keep it: it can still go out now, if there is service */ }
    }
    if (kept && onKept) { try { onKept(); } catch (e) { /* it goes out all the same */ } }
    if (!kept) {
      let out;
      // the phone kept nothing of it: what is thrown says so (direct), as no answer then may mean it went
      try { out = await call('mm_do', { p_op: op.id, p_fn: fn, p_args: atOnce(args, now) }); } catch (e) { if (e && typeof e === 'object') { e.direct = true; e.opId = op.id; } throw e; }
      for (const p of pics) {
        const src = more[p.args.p_pos];
        await call('mm_photo_put', Object.assign({}, p.args, { p_b64: window.MMStore ? window.MMStore.b64(src.buf) : '' }));
      }
      syncNow();
      return out;
    }
    // Changes go out in the order they were made. Pictures only follow their delivery, and nothing stands behind them.
    const behind = OUT.ops.some(o => o.state === 'wait' && o.kind !== 'photo');
    OUT.ops.push(op, ...pics);
    if (!behind) {
      let out = null, refused = null;
      await locked(async () => {
        let cur = null;
        try { cur = (await STORE.outAll()).find(o => o.id === op.id) || null; } catch (e) { return; }
        if (!cur) { opSent(op.id, null); out = { ok: true }; return; }       // another tab or the background sender got to it first
        try {
          if (cur.state !== 'stuck') out = await askDo(op, now);
          else refused = Object.assign(failure(cur.why || 'server'), { info: cur.info || null });
        } catch (e) {
          if (e.code === 'unavailable' || e.code === 'auth') { if (e.code === 'auth') refused = e; return; }
          refused = e;
        }
        if (refused && refused.code !== 'auth') {
          // turned down: nothing of it stays behind, and the form says why
          for (const x of [op].concat(pics)) { try { await STORE.outDel(x.id, x.pix || null); } catch (e) { /* cleared on the next pass */ } opGone(x.id); }
          refused.dropped = true;
          return;
        }
        if (out) { try { await STORE.outDel(op.id, null); } catch (e) { /* sending it again changes nothing */ } opSent(op.id, out); }
      }, 22000);      // at most one change ahead of it, a picture going up: that ends within the 20 s an answer may take
      if (refused) { rebuild(); schedule(); throw refused; }
      if (out) {
        rebuild(); schedule();
        syncNow();
        kick(true);        // its pictures follow
        return out;
      }
    }
    rebuild();
    schedule();
    kick(true);
    backgroundSend();
    return { queued: true };
  }
  function kick(soon) {
    clearTimeout(OUT.timer);
    if (!S.token || !STORE || !OUT.ops.some(o => o.state === 'wait')) return;
    OUT.timer = setTimeout(flush, soon ? 80 : 15000);
  }
  // Sends what is waiting, oldest first. Runs when service comes back, when the app is looked at again, and on a timer
  // while anything waits.
  function flush() {
    if (!S.token || !S.me || !STORE) return Promise.resolve();
    if (OUT.running) return OUT.running;
    const mine = S.token, uid = S.me.id;
    let n = 0, said = 0, fixed = false;      // said: what went out besides pictures, which only follow their delivery
    OUT.running = (async () => {
      let res = null;
      try {
        res = await STORE.flush({
          uid: uid,
          send: async (fn, args) => {
            try { return await rpc(fn, Object.assign({ p_token: mine }, args)); }
            catch (e) { if (e && (e.info || e.code === 'auth')) throw e; throw failure('unavailable'); }
          },
          onSent: (op, out) => {
            n++;
            if (op.kind !== 'photo') said++;
            if (op.fn === 'mm_issue_save' && out && Array.isArray(out.short) && out.short.length) fixed = true;
            if (S.token === mine) { opSent(op.id, out); rebuild(); schedule(); }
          },
          onStuck: op => {
            if (S.token !== mine) return;
            const cur = OUT.ops.find(o => o.id === op.id);
            if (cur) { cur.state = 'stuck'; cur.why = op.why; cur.info = op.info; cur.args = op.args; cur.label = op.label; }
            rebuild(); schedule();
            if (op.why === 'moved') syncNow();      // the rest of that count was taken: load it
          }
        });
      } catch (e) { /* the phone's storage was busy: the timer tries again */ }
      OUT.running = null;
      if (S.token !== mine) return;
      if (res && !res.offline) S.online = true;
      if (said) toast(fixed ? 'Issued. The count was short and was corrected.' : trf(n === 1 ? '{0} change sent.' : '{0} changes sent.', fmt(n)));
      if (n) syncNow();
      await refreshOut();
      kick();
    })();
    return OUT.running;
  }
  // Where the phone allows it (Android), ask for what is waiting to be sent even if the app is closed by then.
  function backgroundSend() {
    try {
      if (!('serviceWorker' in navigator)) return;
      navigator.serviceWorker.ready.then(reg => { if (reg.sync && reg.sync.register) return reg.sync.register('mm-out'); }).catch(() => {});
    } catch (e) { /* the app sends when it is next open */ }
  }
  function opLabel(o) { return Array.isArray(o.label) && o.label.length ? trf.apply(null, o.label) : ''; }

  function resetData() {
    S.rev = 0;
    for (const k of MAPS) BASE[k] = new Map();
    BASE.log = []; BASE.toIssue = [];
    for (const k of ['requests', 'lists', 'deliveries']) OLDER[k] = new Map();
    OLDER.log = []; OLDER.end = {}; OLDER.edge = {}; OLDER.got = {};
    OUT.sent = []; OUT.fullAt = 0;
    S.people = []; S.catalog = []; S.users = []; S.usersSeen = false;
    S.mail = null; S.mailTo = [];
    S.itemsSeen = false; S.itemsLoaded = false; S.itemsFresh = false; S.logSeen = false;
    S.reqCap = 150;
    rebuild();
  }

  // Takes what the server sent: everything on a full load, or only what changed since the last one.
  function applySync(d) {
    const before = permSig(S.me);
    S.me = d.me;
    keep(ME_KEY, JSON.stringify(d.me));
    if (!d.full && before && before !== permSig(d.me)) { resetData(); return true; }   // permissions changed: start over with what is allowed now
    const puts = [], dels = [];
    const take = (k, id, v, gone) => { if (gone) { BASE[k].delete(id); dels.push([k, id]); } else { BASE[k].set(id, v); puts.push([k, id, v]); } };
    if (d.full) {
      for (const k of MAPS) BASE[k] = new Map();
      BASE.log = [];
      S.people = Array.isArray(d.people) ? d.people : [];
      S.catalog = Array.isArray(d.catalog) ? d.catalog.filter(c => c && typeof c.name === 'string' && c.name) : [];
      OUT.fullAt = Date.now();
    }
    for (const it of d.items || []) take('items', it.id, it, it.deleted);
    if ((d.log || []).length) {
      const m = new Map(BASE.log.map(e => [e.id, e]));
      for (const e of d.log) {
        if (e.undone) { m.delete(e.id); dels.push(['log', e.id]); } else { m.set(e.id, e); puts.push(['log', e.id, e]); }
        if (e.by) S.names[e.by] = e.byName || '';
      }
      BASE.log = Array.from(m.values()).sort((a, b) => num(b.at) - num(a.at)).slice(0, OLDER.log.length ? 5000 : LOG_LIMIT);
    }
    // A single request that was cancelled is gone. A line cut from a list stays, so the person who asked sees it was cut.
    // A line an admin deleted is gone for everyone, including from the older ones read earlier.
    for (const r of d.requests || []) {
      if (r.deleted) OLDER.requests.delete(r.id);
      take('requests', r.id, r, !!r.deleted || (r.status === 'cancelled' && !r.listId));
    }
    for (const l of d.lists || []) if (l && l.id) take('lists', l.id, l, false);
    for (const p of d.plan || []) if (p && /^\d{4}-\d{2}-\d{2}$/.test(p.week || '')) take('plan', p.week, p, false);
    for (const l of d.planLines || []) {
      if (l && l.id) take('lines', l.id, l, l.deleted || !/^\d{4}-\d{2}-\d{2}$/.test(l.week || ''));
    }
    for (const v of d.deliveries || []) {
      if (!v || !v.id) continue;
      if (v.deleted) OLDER.deliveries.delete(v.id);
      take('deliveries', v.id, v, !!v.deleted);
    }
    // It comes whole whenever a request or a count has changed. A person who does not issue these is never sent it.
    if (Array.isArray(d.toIssue)) BASE.toIssue = d.toIssue.filter(r => r && r.id && r.itemId);
    else if (d.full) BASE.toIssue = [];
    S.site = d.site || null;
    if (d.full) S.mail = d.mail && typeof d.mail === 'object' ? d.mail : null;     // the request-email settings: admins only
    // Who a request is emailed to, when the email is a draft the person sends. It comes on a full load and when it changes.
    if (Array.isArray(d.mailTo)) S.mailTo = d.mailTo.filter(a => typeof a === 'string' && a);
    else if (d.full) S.mailTo = [];
    S.rev = num(d.rev);
    S.canWrite = can('inv_edit');
    S.itemsSeen = true; S.itemsLoaded = true; S.itemsFresh = true; S.logSeen = true;
    S.misses = 0;
    S.online = true;
    S.banner = '';
    OUT.sent = OUT.sent.filter(o => num(o.rev) > S.rev);      // what the server took is now in what it sent back
    rebuild();
    persist(!!d.full, puts, dels);
    if (!OUT.loaded) refreshOut();
    return false;
  }
  // Now and then everything is loaded again instead of only what changed, so the copy on the phone cannot drift.
  function fullDue() { return S.rev > 0 && Date.now() - OUT.fullAt > FULL_EVERY; }

  let syncing = null, syncAgain = false, pollTimer = 0;
  function syncNow() {
    if (!S.token) return Promise.resolve();
    if (syncing) { syncAgain = true; return syncing; }
    const mine = S.token;
    syncing = (async () => {
      try {
        do {
          syncAgain = false;
          const d = await call('mm_sync', { p_rev: fullDue() ? 0 : S.rev });
          if (S.token !== mine) return;      // signed out, or someone else signed in, while this was on its way
          if (applySync(d)) syncAgain = true;
          schedule();
          kick(true);      // service is here: send what was waiting
        } while (syncAgain && S.token === mine);
      } catch (e) {
        if (e.code === 'auth' || S.token !== mine) return;
        S.misses = (S.misses || 0) + 1;
        if (e.code === 'unavailable') S.online = false;
        if (!S.itemsSeen || S.misses >= 2) {
          S.banner = e.code === 'unavailable'
            ? (S.itemsSeen ? 'No service. Showing what this phone last loaded.' : 'The inventory can\'t be reached yet. Still trying.')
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { syncNow(); refreshOut(); } });
  window.addEventListener('online', () => { syncNow(); kick(true); });
  window.addEventListener('focus', () => { syncNow(); kick(true); });
  window.addEventListener('pageshow', () => { kick(true); });

  /* ---------- data: writes ---------- */

  // One material that came in, without a delivery: for someone who keeps the counts and does not receive deliveries.
  async function postTxn(id, qty, extra) {
    const it = S.items.get(id);
    if (!it) throw userErr('This material was removed from the inventory.');
    let out;
    try {
      out = await send('mm_post', { p_item: id, p_kind: 'receive', p_qty: qty, p_day: extra.date || null, p_who: extra.who || '', p_ref: extra.ref || '', p_note: extra.note || '', p_area: '', p_cost: '' },
        ['Receive {0} {1} of {2}', fmt(qty), it.unit || '', it.name || '']);
    } catch (e) {
      if (e.code === 'gone') throw userErr('This material was removed from the inventory.');
      throw e;
    }
    return Object.assign({}, it, { queued: !!out.queued });
  }

  // What this person can take back: an issue, and what came in. A material a delivery brought for the first time was added by it.
  // What a delivery brought is part of an order too, so that takes someone who receives or who orders.
  function canUndo(e) {
    if (!S.canWrite) return false;
    if (e.note === 'Delivery' && (e.kind === 'receive' || e.kind === 'add')) return can('recv') || can('req_manage');
    return e.kind === 'issue' || e.kind === 'receive';
  }
  async function undoEntry(entry) {
    if (!canUndo(entry)) return {};
    return send('mm_undo', { p_log: Number(entry.id) }, ['Undo: {0}', entry.itemName || '']);
  }

  async function saveItem(id, f) {
    const cur = id == null ? null : S.items.get(id);
    const parts = [];
    // was: the counts the form opened with. One the person did not touch is sent as "the same", and the server then
    // leaves it as it is now: an issue or a delivery made since the form opened is not undone by saving it.
    const was = cur && f.was ? f.was : null;
    const sameR = !!was && was.received === f.received, sameU = !!was && was.used === f.used;
    if (cur) {
      if (!sameR && num(cur.received) !== f.received) parts.push(trf('Received changed from {0} to {1}', fmt(cur.received), fmt(f.received)));
      if (!sameU && num(cur.used) !== f.used) parts.push(trf('Used changed from {0} to {1}', fmt(cur.used), fmt(f.used)));
      if (f.reason) parts.push(f.reason.charAt(0).toUpperCase() + f.reason.slice(1));
    }
    const data = { name: f.name, type: f.type, unit: f.unit, section: f.section, received: f.received, used: id == null ? 0 : f.used, min: f.min };
    if (sameR) data.receivedSame = true;
    if (sameU) data.usedSame = true;
    if (id == null) data.newId = newItemId();      // named here, so it can be shown and used before the server has it
    let out;
    try {
      out = await send('mm_item_save', { p_id: id, p_data: data, p_move_from: null, p_note: parts.join('. ') },
        [id == null ? 'Add {0}' : 'Change {0}', f.name]);
    } catch (e) {
      if (e.code === 'gone') throw userErr('This material was removed from the inventory.');
      throw e;
    }
    S.lastQueued = !!out.queued;
    return out.id || id || data.newId;
  }

  function nameOf(id) { const it = S.items.get(id); return it ? it.name || '' : ''; }

  async function deleteItem(id) {
    return send('mm_item_delete', { p_id: id }, ['Delete {0}', nameOf(id)]);
  }

  /* ---------- render: inventory ---------- */

  function matchesExceptStatus(it) {
    if (S.type === '__none') { if ((it.type || '') !== '') return false; }
    else if (S.type && (it.type || '') !== S.type) return false;
    if (S.section === '__none') { if ((it.section || '') !== '') return false; }
    else if (S.section && (it.section || '') !== S.section) return false;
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

  // The rows on the screen, by material. A row is built again only when what it shows has changed, and a long list is
  // built a part at a time as its end comes near, so the page does not stutter while it is scrolled.
  const ROW_STEP = 'IntersectionObserver' in window ? 60 : Infinity;
  const ROWS = { made: new Map(), cap: ROW_STEP, key: '', watch: null };
  if (ROW_STEP !== Infinity) {
    ROWS.watch = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { ROWS.cap += ROW_STEP; schedule(); }
    }, { rootMargin: '1200px 0px' });
  }
  function rowSig(it) {
    return [LANG, S.canWrite ? 1 : 0, can('req_make') ? 1 : 0, S.narrow ? 1 : 0, it.name, it.type, it.section, it.unit, it.received, it.used, it.min].join('\u0001');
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
    const amount = [el('strong', { text: fmt(a) }), el('span', { class: 'unit', text: it.unit || '' })];
    const act = el('div', { class: 'c-act' });
    if (S.canWrite) {
      act.append(
        el('button', { type: 'button', class: 'btn small issue', 'data-act': 'issue', 'data-id': it.id, disabled: a <= 0, text: 'Issue' }),
        el('button', { type: 'button', class: 'btn small', 'data-act': 'receive', 'data-id': it.id, text: 'Receive' })
      );
      // Someone who keeps the stock and also orders: the material they are looking at can go straight onto a list.
      if (can('req_make')) act.append(el('button', { type: 'button', class: 'btn small', 'data-act': 'request', 'data-id': it.id, text: 'Add to list' }));
    } else if (can('req_make')) {
      act.append(el('button', { type: 'button', class: 'btn small issue', 'data-act': 'request', 'data-id': it.id, text: 'Add to list' }));
    }
    row.append(
      el('div', { class: 'c-name' }, [nameNode, el('span', { class: 'sub', text: it.type || 'No type' })]),
      el('div', { class: 'c-sec', 'data-label': 'Section', text: it.section || (S.narrow ? 'None' : '') }),
      el('div', { class: 'c-rec num', 'data-label': 'Received', text: fmt(it.received) }),
      el('div', { class: 'c-used num', 'data-label': 'Used', text: fmt(it.used) }),
      // Whoever keeps the stock presses the amount to put in what is really there.
      el('div', { class: 'c-avail num' }, S.canWrite ? el('button', { type: 'button', class: 'amt-btn', 'data-act': 'count', 'data-id': it.id }, amount) : amount),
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

  // Material is counted each (EA) or by the foot (FT). Conduit, wire and cable are by the foot. Everything else,
  // their fittings included, is each.
  const UNIT_PICKS = ['EA', 'FT'];
  const UNIT_SAME = { UNIT: 'EA', UNITS: 'EA', EACH: 'EA', PC: 'EA', PCS: 'EA', LF: 'FT', FEET: 'FT', FOOT: 'FT' };
  const FT_NAME = /(^|[^A-Z])(CONDUIT|INNERDUCT|WIRE|CABLE|CORD|THHN|THWN|XHHW|BARE COPPER|EMT|IMC|GRC|RMC|FLEX|SEALTITE|LIQUIDTIGHT|DUCT)($|[^A-Z])/;
  const EA_NAME = new RegExp('(^|[^A-Z])(' + ['ADAPTER', 'ANCHOR', 'BAG', 'BELL', 'BEND', 'BENDER', 'BLADE', 'BODY', 'BODIES', 'BOX', 'BOXES', 'BRACKET', 'BRUSH', 'BUSHING',
    'CADDY', 'CAP', 'CART', 'CEMENT', 'CLAMP', 'CLEAT', 'CLIP', 'COIL', 'CONNECTOR', 'COUPLING', 'COVER', 'CUTTER', 'DISPENSER', 'ELBOW', 'ELL', 'EXTENSION',
    'FERRULE', 'FITTING', 'GFCI', 'GLAND', 'GLUE', 'GRIP', 'HANGER', 'HUB', 'JACK', 'KIT', 'LABEL', 'LEVEL', 'LOCKNUT', 'LUBE', 'LUBRICANT', 'LUG', 'MANDREL', 'MARKER', 'MOLD', 'NIPPLE', 'NUT',
    'PATHWAY', 'PISTON', 'PLATE', 'PLUG', 'PRIMER', 'PULLER', 'RACK', 'REAMER', 'REDUCER', 'REEL', 'ROLLER', 'ROPE', 'SEAL', 'SEALANT', 'SHEAVE', 'SLEEVE', 'SOCK', 'SPACER',
    'SPLICE', 'SPLITTER', 'STAND', 'STAPLE', 'STRAP', 'STRIPPER', 'SUPPORT', 'SWEEP', 'TAG', 'TAPE', 'TERMINATION', 'TESTER', 'TIE', 'TOOL', 'TUGGER', 'TYING', 'WASHER',
    'WEDGE', 'WHEEL', 'WRAP'].join('|') + ')S?($|[^A-Z])');
  function unitName(u) { const k = up(u); return UNIT_SAME[k] || k; }
  function unitFor(name) {
    const n = up(name).replace(/AIRCRAFT CABLE|POWER CORD|CABLE TRAY|WIRE BASKET|WIRE MESH|WIREWAY|WIRE DUCT|BELL(ED)? ENDS?|(W\/|WITH) ?COUPLINGS?/g, ' ');
    return FT_NAME.test(n) && !EA_NAME.test(n) ? 'FT' : 'EA';
  }
  // A unit box offers EA and FT. A line that already carries another unit keeps it while it is being changed.
  function setUnit(sel, unit) {
    const u = unitName(unit) || 'EA';
    fillSelect(sel, (UNIT_PICKS.indexOf(u) < 0 ? UNIT_PICKS.concat([u]) : UNIT_PICKS).map(x => [x, x]), u);
  }
  function unitReset(sel, unit, name, kind) {
    delete sel.dataset.hand;
    setUnit(sel, unit || (kind === 'equipment' ? 'EA' : unitFor(name)));
  }
  // The unit follows the name. A yard or takeoff material brings its own. Once someone picks a unit, typing leaves it alone.
  function unitAuto(sel, name, from, kind) {
    if (from && from.unit) { delete sel.dataset.hand; setUnit(sel, from.unit); }
    else if (!sel.dataset.hand) setUnit(sel, kind === 'equipment' ? 'EA' : unitFor(name));
  }
  for (const id of ['#it-unit', '#rq-unit', '#ln-unit', '#ls-unit', '#rv-unit']) {
    $(id).addEventListener('change', ev => { ev.currentTarget.dataset.hand = '1'; });
  }

  // The types a material is sorted into, in the order the yard thinks of them. They are offered when a material is
  // added or edited, and any other type can still be typed. CON-SUPPLIES is the yard's own name for general supplies.
  const TYPES = ['WIRE & CABLE', 'CONDUIT & FITTINGS', 'PVC', 'CABLE TRAY', 'STRUT & SUPPORTS', 'BOXES & COVERS', 'DEVICES', 'LIGHTING',
    'GEAR & BREAKERS', 'LUGS & TERMINATIONS', 'GROUNDING', 'HARDWARE', 'TOOLS & BLADES', 'TAPE & LABELS', 'SITE MATERIALS',
    'OILS & FLUIDS', 'SAFETY', 'CON-SUPPLIES'];
  function renderInventory() {
    const all = Array.from(S.items.values());
    const found = seekItems(all, S.q);      // null when nothing is typed

    // the type and section filters hold what the data holds
    const types = new Map(), sections = new Set();
    let noSection = 0;
    for (const it of all) {
      const t = it.type || '';
      types.set(t, (types.get(t) || 0) + 1);
      if (it.section) sections.add(it.section); else noSection++;
    }
    const typeAt = t => { const i = TYPES.indexOf(t); return i < 0 ? TYPES.length : i; };
    const typeNames = Array.from(types.keys()).filter(Boolean).sort((a, b) => (typeAt(a) - typeAt(b)) || collator.compare(a, b));
    if (S.type && !types.has(S.type === '__none' ? '' : S.type)) S.type = '';
    const typeOpts = [['', 'All types']].concat(typeNames.map(t => [t, t + ' (' + fmt(types.get(t)) + ')']));
    if (types.has('')) typeOpts.push(['__none', tr('No type') + ' (' + fmt(types.get('')) + ')']);
    fillSelect($('#f-type'), typeOpts, S.type);
    S.type = $('#f-type').value;

    if (S.area && S.section === S.area) sections.add(S.area);
    const sectionNames = Array.from(sections).sort(collator.compare);
    const secOpts = [['', 'All sections']].concat(sectionNames.map(s => [s, trf('Section {0}', s)]));
    if (noSection) secOpts.push(['__none', 'No section']);
    fillSelect($('#f-section'), secOpts, S.section);
    S.section = $('#f-section').value;
    $('#btn-place').hidden = !(S.canWrite && S.section && S.section !== '__none');
    $('#btn-count').hidden = !(S.canWrite && S.section && all.some(it => S.section === '__none' ? !it.section : it.section === S.section));
    fillDatalist($('#type-list'), TYPES.concat(typeNames.filter(t => TYPES.indexOf(t) < 0)));
    fillDatalist($('#section-list'), sectionNames);

    // counts per status over everything but the status filter
    const base = all.filter(it => matchesExceptStatus(it) && (!found || found.has(it.id)));
    const counts = { all: base.length, ok: 0, low: 0, out: 0 };
    for (const it of base) counts[statusOf(it)]++;
    for (const k of ['all', 'ok', 'low', 'out']) $('#n-' + k).textContent = fmt(counts[k]);
    for (const t of document.querySelectorAll('.tile')) t.setAttribute('aria-pressed', String(t.dataset.k === S.status));

    const shown = sortItems(S.status === 'all' ? base.slice() : base.filter(it => statusOf(it) === S.status));
    if (found) shown.sort((a, b) => found.get(b.id) - found.get(a.id));      // the best fit first, the chosen order among equals
    $('#rows').parentNode.classList.toggle('act3', S.canWrite && can('req_make'));     // three buttons to a material
    // A new search, filter or order starts the list from its first part again.
    const listKey = [S.q, S.type, S.section, S.status, S.sort, S.dir].join('\u0001');
    if (ROWS.key !== listKey) { ROWS.key = listKey; ROWS.cap = ROW_STEP; }
    const box = $('#rows'), keep = new Set();
    let at = box.firstChild;
    for (const it of shown.slice(0, ROWS.cap)) {
      const sig = rowSig(it), old = ROWS.made.get(it.id);
      let m = old;
      if (!m || m.sig !== sig) {
        m = { sig: sig, node: rowEl(it) };
        ROWS.made.set(it.id, m);
        if (old && old.node.parentNode === box) { if (at === old.node) at = m.node; old.node.replaceWith(m.node); }
      }
      keep.add(it.id);
      if (m.node === at) at = at.nextSibling; else box.insertBefore(m.node, at);
    }
    while (at) { const next = at.nextSibling; at.remove(); at = next; }
    for (const id of Array.from(ROWS.made.keys())) if (!keep.has(id)) ROWS.made.delete(id);
    const more = $('#rows-more');
    more.hidden = shown.length <= ROWS.cap;
    if (ROWS.watch && !more.hidden) { ROWS.watch.unobserve(more); ROWS.watch.observe(more); }      // asks again whether the end is in sight

    for (const b of document.querySelectorAll('#lhead button')) {
      if (b.dataset.sort === S.sort) b.setAttribute('aria-sort', S.dir === 1 ? 'ascending' : 'descending');
      else b.removeAttribute('aria-sort');
    }
    const sortVal = S.sort + ':' + S.dir;
    const sortSel = $('#f-sort');
    if (Array.from(sortSel.options).some(o => o.value === sortVal)) sortSel.value = sortVal;

    const filtered = S.q.trim() !== '' || S.type !== '' || S.section !== '' || S.status !== 'all';
    const line = $('#count-line');
    line.replaceChildren();
    const empty = $('#list-empty');
    empty.replaceChildren();
    if (!S.itemsSeen) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'Loading the inventory' }));
    } else if (all.length === 0) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'No materials yet' }));
    } else if (shown.length === 0) {
      empty.hidden = false;
      empty.append(el('strong', { text: 'No materials match' }));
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
    if (e.area) parts.push(e.area);
    if (e.cost) parts.push(e.cost);
    // an issue that was asked for says so: "Request" when the person who took it had asked, "Request: name" when someone else had
    const asked = e.kind === 'issue' ? /^Request(?:: (.+))?$/.exec(e.ref || '') : null;
    if (asked) parts.push(asked[1] ? trf('Requested by {0}', asked[1]) : tr('Requested'));
    else if (e.ref) parts.push('Ticket ' + e.ref);
    if (e.note) parts.push(tr(e.note));
    return parts.join(' · ');
  }
  // all: how many entries the issue this one starts still has, when there are more than one and this person can undo them together.
  function logEl(e, all) {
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
    if (tempId(e.id)) undo.append(el('span', { class: 'pill s-wait', text: 'Waiting to send' }));
    else if (canUndo(e)) {
      undo.append(el('button', { type: 'button', class: 'btn small quiet', 'data-undo': e.id, text: 'Undo' }));
    }
    row.append(
      el('div', { class: 'l-when' }, [fmtDay(e.date || isoOf(e.at)), el('small', { text: fmtTime(e.at) })]),
      el('div', { class: 'l-kind' }, el('span', { class: 'pill ' + k.cls, text: k.label })),
      main, qty, undo
    );
    if (all > 1 && S.undoAll === e.issue) {
      row.append(el('div', { class: 'confirm' }, [
        el('p', {}, document.createTextNode(trf('Undo all {0} lines?', fmt(all)))),
        el('button', { type: 'button', class: 'btn danger', 'data-undo-yes': e.issue, text: 'Undo' }),
        el('button', { type: 'button', class: 'btn', 'data-undo-no': e.issue, text: 'Keep it' })
      ]));
    } else if (all > 1) {
      row.append(el('div', { class: 'l-all' }, el('button', { type: 'button', class: 'btn small quiet', 'data-undo-all': e.issue }, document.createTextNode(trf('Undo all ({0})', fmt(all))))));
    }
    return row;
  }
  // The entries of one issue that still stand.
  function issueEntries(id) { return S.log.filter(e => e.kind === 'issue' && e.issue === id && !tempId(e.id)); }
  S.names = {};
  function renderActivity() {
    const words = S.logQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = S.log.filter(e => {
      if (S.logKind && e.kind !== S.logKind) return false;
      if (words.length) {
        const hay = ((e.itemName || '') + ' ' + (e.who || '') + ' ' + (e.ref || '') + ' ' + (e.note || '') + ' ' + (e.area || '') + ' ' + (e.cost || '')).toLowerCase();
        for (const w of words) if (!hay.includes(w)) return false;
      }
      return true;
    });
    const box = $('#log');
    if (!S.logSeen) {
      box.replaceChildren(el('div', { class: 'empty' }, [el('strong', { text: 'Loading activity' })]));
    } else if (!shown.length) {
      box.replaceChildren(el('div', { class: 'empty' }, [
        el('strong', { text: S.log.length ? 'No activity matches' : 'No activity yet' })
      ]));
    } else {
      const left = new Map(), first = new Set();
      for (const e of S.log) if (e.kind === 'issue' && e.issue && !tempId(e.id)) left.set(e.issue, (left.get(e.issue) || 0) + 1);
      box.replaceChildren(...shown.map(e => {
        if (!S.canWrite || e.kind !== 'issue' || !e.issue || tempId(e.id) || first.has(e.issue)) return logEl(e, 0);
        first.add(e.issue);
        return logEl(e, left.get(e.issue));
      }));
    }
    const filtered = words.length > 0 || S.logKind !== '';
    let txt = filtered ? trf('Showing {0} of {1} entries.', fmt(shown.length), fmt(S.log.length)) : trf(S.log.length === 1 ? '{0} entry.' : '{0} entries.', fmt(S.log.length));
    $('#log-count').textContent = S.logSeen ? txt : '';
    $('#log-older').hidden = !S.logSeen || !!OLDER.end.log || S.log.length < LOG_LIMIT;
    fillWho();
  }
  // Names offered for "Issued to": the people who are waiting for something, then the people with accounts and the names typed before.
  function fillWho() {
    const names = list => Array.from(new Set(list.filter(Boolean))).sort(collator.compare);
    fillDatalist($('#who-list'), Array.from(new Set(names(S.toIssue.map(r => r.byName))
      .concat(names(S.people.concat(S.log.filter(e => e.kind === 'issue').map(e => e.who)))))).slice(0, 80));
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
    countLive();
    const as = viewAs();
    $('#as-bar').hidden = !as;
    $('#as-text').textContent = as ? trf('Viewing as {0}', tr(ROLES[as] || as)) : '';
    if (S.me && (!S.viewSet || !canView(S.view))) {
      // Nobody has picked a page yet, or this one is no longer theirs: open on this person's own work.
      S.view = homeView(); S.viewSet = true;
      try { history.replaceState(null, '', '#' + S.view); } catch (e) { /* the address is a convenience */ }
    }
    // Requests have a tab of their own while the bar has room for it. Someone with every page reaches them from Inventory.
    const reqInside = !!S.me && canView('inventory') && canView('requests') && VIEWS.filter(canView).length > 4;
    const reqLabel = tr(!S.me || can('req') ? 'Requests' : 'My lists');     // someone who sees only their own lists
    for (const n of [$('#tab-requests'), $('#bn-requests span'), $('#btn-requests')]) if (n.firstChild.nodeValue !== reqLabel) n.firstChild.nodeValue = reqLabel;
    if (S.me) orderTabs(reqInside);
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
    const openReqs = reqInside ? reqsSeen().filter(r => r.status === 'open').length : 0;
    $('#btn-requests').hidden = !reqInside;
    $('#req-open-n').textContent = openReqs ? fmt(openReqs) : '';
    $('#req-open-n').hidden = !openReqs;
    const acts = S.me ? actionCount() : 0;
    for (const n of [$('#plan-n'), $('#plan-n-b')]) { n.textContent = acts ? fmt(acts) : ''; n.hidden = !acts; }
    $('#req-back').hidden = !reqInside;
    $('#btn-recv').hidden = !can('recv');
    $('#btn-issue').hidden = !S.canWrite;
    const ready = S.canWrite ? S.toIssue.filter(r => waitFree(r) > 0).length : 0;
    $('#issue-n').textContent = ready ? fmt(ready) : '';
    $('#issue-n').hidden = !ready;
    $('#btn-area').hidden = !S.canWrite;
    renderOut();
    for (const b of document.querySelectorAll('[data-scan]')) b.hidden = !can('inv');
    if (!isAdmin() && (S.users.length || $('#users').firstChild)) { S.users = []; S.usersSeen = false; $('#users').replaceChildren(); }
    if (S.me) {
      if (S.view === 'inventory') renderInventory();
      else if (S.view === 'activity') {
        // The Activity tab holds the log, and the deliveries with their paperwork, each for the people allowed to see it.
        const tab = !can('log') ? 'deliv' : !can('recv') ? 'log' : S.actTab;
        $('#act-seg').hidden = !(can('log') && can('recv'));
        for (const b of $('#act-seg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.tab === tab));
        $('#act-log').hidden = tab !== 'log';
        $('#act-deliv').hidden = tab !== 'deliv';
        if (tab === 'log') renderActivity(); else renderDeliveries();
      }
      else if (S.view === 'requests') renderRequests();
      else if (S.view === 'plan') renderPlan();
      else renderSettings();
    }
    if ($('#dlg-txn').open) updateTxnPreview();
    if ($('#dlg-issue').open) issueLive();
  }

  // What each page needs. The server enforces the same thing: a page a person may not see gets no data.
  const VIEWS = ['inventory', 'requests', 'plan', 'activity', 'settings'];
  function canView(v) {
    if (v === 'inventory') return can('inv');
    if (v === 'requests') return can('req') || can('req_make');
    if (v === 'plan') return can('plan');
    if (v === 'activity') return can('log') || can('recv');
    return v === 'settings';
  }
  // Where this person's work is, so the app opens there: the yard for whoever keeps it, the look-ahead for whoever
  // plans it, their own material lists for whoever sends them. Anyone else opens on the first page they have.
  function homeView() {
    if (can('inv') && (can('inv_edit') || can('recv'))) return 'inventory';
    if (can('plan_edit')) return 'plan';
    if (canView('requests')) return 'requests';
    return VIEWS.find(canView) || 'settings';
  }
  // The tabs run in the order of that work: the page they open on, then the rest, Settings last. On a phone the Scan
  // button stays in the middle of the bar.
  function orderTabs(reqInside) {
    const home = homeView();
    const order = [home].concat(['requests', 'inventory', 'plan', 'activity'].filter(v => v !== home), home === 'settings' ? [] : ['settings']);
    const shown = order.filter(v => canView(v) && !(v === 'requests' && reqInside));
    const top = $('nav.tabs'), bar = $('nav.bnav'), sig = shown.join();
    if (bar.dataset.sig === sig) return;
    bar.dataset.sig = sig;
    const rest = VIEWS.filter(v => shown.indexOf(v) < 0), half = Math.ceil(shown.length / 2);
    top.append(...shown.concat(rest).map(v => $('#tab-' + v)));
    bar.append(...shown.slice(0, half).map(v => $('#bn-' + v)), bar.querySelector('.bnav-scan'), ...shown.slice(half).concat(rest).map(v => $('#bn-' + v)));
  }
  // A page this person may not see keeps nothing in it, including what was there before a permission was taken away.
  const VIEW_BOXES = {
    inventory: '#rows, #f-type, #f-section, #type-list, #section-list, #who-list, #count-line, #list-empty, #tiles .n',
    requests: '#reqs, #req-count, #req-tiles .n',
    plan: '#plan-weeks, #week-range',
    activity: '#log, #log-count, #delivs, #deliv-count'
  };
  function wipeView(v) {
    if (!VIEW_BOXES[v]) return;
    for (const box of document.querySelectorAll(VIEW_BOXES[v])) if (box.firstChild) { box.replaceChildren(); delete box.dataset.sig; }
    if (v === 'inventory') { ROWS.made.clear(); ROWS.key = ''; }      // the rows kept for reuse go with the page
  }
  function setView(v, push) {
    S.view = VIEWS.indexOf(v) >= 0 && (!S.me || canView(v)) ? v : homeView();
    S.viewSet = true;
    if (push) { try { if (location.hash !== '#' + S.view) location.hash = S.view; } catch (e) { /* hash is a convenience */ } }
    schedule();
  }

  /* ---------- one material that came in, for someone who does not receive deliveries ---------- */

  function updateTxnPreview() {
    const it = S.items.get(T.id);
    const box = $('#txn-after');
    box.replaceChildren();
    if (!it) { box.textContent = tr('This material is no longer in the inventory.'); return; }
    const a = avail(it), qty = parseQty($('#txn-qty').value), unit = it.unit ? ' ' + tr(it.unit) : '';
    box.append(tr('On record now: '), el('strong', { text: fmt(a) + unit }), '.');
    if (qty > 0) box.append(tr(' After this: '), el('strong', { text: fmt(round4(a + qty)) + unit }), '.');
  }
  function openTxn(id) {
    const it = S.items.get(id);
    if (!it || !can('inv_edit')) return;
    T.id = id;
    $('#txn-item').textContent = it.name || '';
    $('#txn-qty-label').textContent = it.unit ? trf('Quantity ({0})', tr(it.unit)) : tr('Quantity');
    $('#txn-qty').value = '';
    $('#txn-date').value = today();
    $('#txn-who').value = '';
    $('#txn-ref').value = '';
    $('#txn-note').value = '';
    showErr($('#txn-err'), '');
    busy($('#txn-form'), false);
    fillVendors();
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
    if (!dayOk(date)) { showErr(err, 'Pick the date this happened.'); $('#txn-date').focus(); return; }
    showErr(err, '');
    busy(form, true);
    try {
      const it = await postTxn(T.id, qty, { date: date, who: clean($('#txn-who').value), ref: clean($('#txn-ref').value), note: clean($('#txn-note').value) });
      closeDialog($('#dlg-txn'));
      toast(trf('Received {0} {1} of {2}.', fmt(qty), tr(it.unit || ''), it.name || 'material'), it.queued);
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  // The buildings or areas ('areas') and the cost codes ('costs') an issue picks from. Sent only to people who issue or read the activity.
  function siteList(k) { return S.site && Array.isArray(S.site[k]) ? S.site[k].filter(x => typeof x === 'string' && x) : []; }

  /* ---------- yard count: what is really on the shelf, a section at a time ---------- */

  // A whole section, or the one material whose amount was pressed.
  function countItems() {
    if (CT.one) { const it = S.items.get(CT.one); return it ? [it] : []; }
    return Array.from(S.items.values()).filter(it => CT.section === '__none' ? !it.section : it.section === CT.section)
      .sort((a, b) => collator.compare(a.name || '', b.name || ''));
  }
  function countBtn() {
    $('#count-save').textContent = CT.vals.size ? trf('Save count ({0})', fmt(CT.vals.size)) : tr('Save count');
    $('#count-over').hidden = !CT.vals.size;
    if (!CT.vals.size) $('#count-clear').hidden = true;
  }
  function countRecText(it) { return trf('On record: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim(); }
  function countRows() {
    const list = countItems().filter(it => !CT.again.size || CT.again.has(it.id));
    $('#count-rows').replaceChildren(...list.map(it => el('div', { class: 'ct-row', role: 'listitem' }, [
      el('div', { class: 'req-main' }, [
        el('strong', { text: it.name || 'Unnamed material' }),
        el('span', { 'data-rec': it.id }, countRecText(it))
      ]),
      el('input', { type: 'number', class: 'num rv-qty ct-qty', inputmode: 'decimal', min: '0', step: 'any', value: CT.vals.has(it.id) ? CT.vals.get(it.id) : '', 'data-id': it.id, 'aria-label': 'Counted' }),
      el('span', { class: 'unit', text: it.unit || '' })
    ])));
    countBtn();
  }
  // While a count is open, each line shows what the record holds now.
  function countLive() {
    if (!$('#dlg-count').open) return;
    for (const n of $('#count-rows').querySelectorAll('[data-rec]')) {
      const it = S.items.get(n.dataset.rec), t = it ? countRecText(it) : '';
      if (it && n.textContent !== t) n.textContent = t;
    }
  }
  // What is typed in a count is kept on the phone, one number for each material (count|<user id>), until it is saved or Start
  // over is pressed: a call, a closed app or another section's count does not lose it, and a material moved to another section
  // takes its number along. A change writes only the materials it is about, after reading what the phone holds, so a second
  // copy of the app, a material that came into the section meanwhile, or a read that failed, never has its number written
  // over. A change waits here (CT.mem) until the phone has taken it, and comes first while it waits: where the phone's storage
  // cannot be written for a while (full), what was typed stays on screen, and it is written again when the count window closes,
  // when the app goes to the background, and every 15 seconds, until the phone takes it.
  function countKey(uid) { return 'count|' + uid; }
  async function keptCounts(uid) {
    if (!STORE) return {};
    let d;
    try { d = await STORE.get(countKey(uid)); } catch (e) { d = await STORE.get(countKey(uid)); }      // once more: a dead connection is opened again
    return d && d.items && typeof d.items === 'object' ? d.items : {};
  }
  // changes: for each material, its number as it is now ({ val, was }), or null when it has none any more. Each write takes
  // everything still waiting for the person, so one the phone could not take is written with the next.
  function keepCounts(uid, changes) {
    if (!uid) return;
    const mem = CT.mem.get(uid) || new Map();
    CT.mem.set(uid, mem);
    for (const [id, c] of changes) mem.set(id, c ? { val: String(c.val).slice(0, 30), was: c.was == null ? null : c.was } : { gone: true });
    if (!STORE) return;
    CT.keep = CT.keep.then(async () => {
      if (!mem.size) return;
      let items;
      try { items = await keptCounts(uid); } catch (e) { return; }      // not read: nothing is written over, and all of it waits
      const batch = Array.from(mem.entries());
      for (const [id, c] of batch) {
        if (c.gone) delete items[id];
        else items[id] = { val: c.val, was: c.was };
      }
      await (Object.keys(items).length ? STORE.set(countKey(uid), { items: items }) : STORE.del(countKey(uid)));
      for (const [id, c] of batch) if (mem.get(id) === c) mem.delete(id);      // taken, unless it changed again meanwhile
    }).catch(() => {});
  }
  // A material's kept number: one still waiting here comes first, then the phone's.
  function keptCount(kept, mem, id) {
    const c = (mem && mem.get(id)) || kept[id];
    return c && !c.gone && typeof c.val === 'string' && c.val.trim() ? c : null;
  }
  // One material's number in the open window, as it is now.
  function keepOne(id) {
    if (S.me) keepCounts(S.me.id, new Map([[id, CT.vals.has(id) ? { val: CT.vals.get(id), was: CT.was.has(id) ? CT.was.get(id) : null } : null]]));
  }
  // What still waits to be written, for each person who has some, is tried again.
  function flushCounts() { for (const [uid, mem] of CT.mem) if (mem.size) keepCounts(uid, new Map()); }
  $('#dlg-count').addEventListener('close', flushCounts);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushCounts(); });
  window.addEventListener('pagehide', flushCounts);
  setInterval(() => { if (STORE && CT.mem.size) flushCounts(); }, 15000);
  async function openCount(id) {
    if (!S.canWrite || CT.opening || CT.sending || $('#dlg-count').open) return;
    const one = typeof id === 'string' && S.items.has(id) ? id : '';
    if (!one && !S.section) return;
    const key = one ? 'one:' + one : S.section, uid = S.me ? S.me.id : '';
    CT.opening = true;
    let kept = {};
    keepCounts(uid, new Map());      // what still waits to be written is tried again first
    try { await CT.keep; kept = await keptCounts(uid); } catch (e) { kept = {}; } finally { CT.opening = false; }
    if (!S.me || S.me.id !== uid || $('#dlg-count').open) return;
    CT.section = key; CT.one = one; CT.again = new Set(); CT.vals = new Map(); CT.was = new Map();
    const mem = CT.mem.get(uid);
    for (const it of countItems()) {
      const k = keptCount(kept, mem, it.id);
      if (!k) continue;
      CT.vals.set(it.id, k.val.slice(0, 30));
      if (k.was != null && Number.isFinite(Number(k.was))) CT.was.set(it.id, round4(Number(k.was)));
    }
    $('#count-heading').textContent = one ? tr('Count') : CT.section === '__none' ? tr('Count: no section') : trf('Count section {0}', CT.section);
    $('#count-clear').hidden = true;
    countRows();
    showErr($('#count-err'), '');
    busy($('#count-form'), false);
    openDialog($('#dlg-count'));
    const box = one ? $('#count-rows').querySelector('.ct-qty') : null;
    // a number kept from before is chosen, so what is typed takes its place
    if (box) { box.focus(); box.select(); } else $('#count-heading').focus();
  }
  $('#btn-count').addEventListener('click', openCount);
  $('#count-rows').addEventListener('input', ev => {
    const b = ev.target.closest('.ct-qty');
    if (!b) return;
    const id = b.dataset.id, it = S.items.get(id);
    if (b.value.trim() === '') { CT.vals.delete(id); CT.was.delete(id); }
    else {
      CT.vals.set(id, b.value);
      if (it) CT.was.set(id, round4(num(it.received) - num(it.used)));      // what the record held as this was counted
    }
    keepOne(id);
    countBtn();
  });
  $('#count-over').addEventListener('click', () => { $('#count-clear').hidden = false; $('#count-clear-no').focus(); });
  $('#count-clear-no').addEventListener('click', () => { $('#count-clear').hidden = true; });
  $('#count-clear-yes').addEventListener('click', () => {
    // the numbers in this window are taken off, and no others
    const ids = Array.from(CT.vals.keys());
    CT.vals.clear(); CT.was.clear(); CT.again = new Set();
    if (S.me) keepCounts(S.me.id, new Map(ids.map(id => [id, null])));
    showErr($('#count-err'), '');
    countRows();
    const first = $('#count-rows').querySelector('.ct-qty');
    if (first) first.focus(); else $('#count-heading').focus();
  });
  // Enter goes on to the next material. It saves only where one material is being counted.
  $('#count-rows').addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || !ev.target.closest('.ct-qty')) return;
    ev.preventDefault();
    const all = Array.from($('#count-rows').querySelectorAll('.ct-qty')), next = all[all.indexOf(ev.target) + 1];
    if (next) next.focus();
    else if (CT.one) $('#count-form').requestSubmit();
  });
  stayWhile($('#dlg-count'), () => CT.sending);
  $('#count-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (CT.sending) return;
    const form = ev.currentTarget, err = $('#count-err'), lines = [], key = CT.section, uid = S.me ? S.me.id : '';
    for (const [id, v] of CT.vals) {
      const c = parseQty(v);
      if (!(c >= 0)) {
        showErr(err, 'Enter a count of zero or more.');
        const box = Array.from($('#count-rows').querySelectorAll('.ct-qty')).find(b => b.dataset.id === id);
        if (box) box.focus();
        return;
      }
      const it = S.items.get(id);
      if (it) lines.push({ id: id, count: c, was: CT.was.has(id) ? CT.was.get(id) : round4(num(it.received) - num(it.used)) });
    }
    if (!lines.length) { showErr(err, 'Type at least one count.'); return; }
    showErr(err, '');
    // The answer is for this window only while the same count is on it, for the same person.
    const back = () => { CT.sending = false; hold(form, false); return CT.section === key && !!S.me && S.me.id === uid; };
    // What is sent leaves the phone's copy as soon as it is kept to go out, whichever count it was typed in, so a closed app or
    // an ended sign-in never brings back a count that was saved. Turned down, it is kept again as it was sent. What is counted
    // again from here is kept as it is typed.
    const sent = new Map(lines.map(l => [l.id, { val: CT.vals.get(l.id), was: l.was }])), gone = new Map(lines.map(l => [l.id, null]));
    let inOut = false;
    CT.sending = true;
    hold(form, true);
    try {
      const out = await send('mm_count', { p_data: { lines: lines } }, [lines.length === 1 ? 'Yard count: {0} material' : 'Yard count: {0} materials', String(lines.length)],
        undefined, undefined, () => { inOut = true; keepCounts(uid, gone); });
      if (!inOut) keepCounts(uid, gone);
      if (!back()) return;
      for (const l of lines) { CT.vals.delete(l.id); CT.was.delete(l.id); }
      const again = (Array.isArray(out.skipped) ? out.skipped : []).filter(s => s && S.items.has(s.id));
      if (again.length) {
        // Something was issued or received after these were counted. They were left alone, and stay here to be counted again.
        CT.again = new Set(again.map(s => s.id));
        countRows();
        showErr(err, explain({ code: 'moved', info: { skipped: again } }));
        const first = $('#count-rows').querySelector('.ct-qty');
        if (first) first.focus();
        return;
      }
      closeDialog($('#dlg-count'));
      toast('Count saved.', out.queued);
    } catch (e) {
      if (inOut && e && e.dropped) keepCounts(uid, sent);
      if (!back()) return;
      showErr(err, explain(e));
    }
  });

  /* ---------- add / edit dialog ---------- */

  function openItem(id) {
    const it = id == null ? null : S.items.get(id);
    if (id != null && !it) return;
    E.id = id;
    E.was = it ? { received: num(it.received), used: num(it.used) } : null;
    const adding = !it;
    $('#item-heading').textContent = tr(adding ? 'Add material' : 'Edit material');
    $('#it-name').value = adding ? '' : (it.name || '');
    $('#it-type').value = adding ? (S.type && S.type !== '__none' ? S.type : '') : (it.type || '');
    unitReset($('#it-unit'), adding ? '' : it.unit, adding ? '' : it.name);
    $('#it-section').value = adding ? (S.section && S.section !== '__none' ? S.section : '') : (it.section || '');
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
      reason: clean($('#it-reason').value), was: adding ? null : E.was
    };
    if (!f.name) { showErr(err, 'Give the material a name.'); $('#it-name').focus(); return; }
    if (!(f.received >= 0) || !(f.used >= 0)) { showErr(err, 'Quantities must be zero or more.'); return; }
    // Only a count the person changed is checked: one left alone stays whatever the yard has now.
    const touched = adding || !E.was || E.was.received !== f.received || E.was.used !== f.used;
    if (touched && f.used > f.received) { showErr(err, 'Used can\'t be more than received.'); $('#it-used').focus(); return; }
    if (f.min != null && !(f.min >= 0)) { showErr(err, 'The alert level must be zero or more.'); $('#it-min').focus(); return; }
    if (f.min === 0) f.min = null;
    showErr(err, '');
    busy(form, true);
    try {
      await saveItem(E.id, f);
      closeDialog($('#dlg-item'));
      toast(trf(adding ? 'Added {0}.' : 'Saved {0}.', f.name), S.lastQueued);
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  }
  $('#item-form').addEventListener('submit', ev => { ev.preventDefault(); submitItem(); });
  $('#item-delete').addEventListener('click', () => { $('#item-confirm').hidden = false; $('#item-delete-no').focus(); });
  $('#item-delete-no').addEventListener('click', () => { $('#item-confirm').hidden = true; });
  $('#item-delete-yes').addEventListener('click', async () => {
    const form = $('#item-form'), it = S.items.get(E.id);
    busy(form, true);
    try {
      const out = await deleteItem(E.id);
      closeDialog($('#dlg-item'));
      toast(trf('Deleted {0}.', it && it.name ? it.name : tr('the material')), out.queued);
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
    for (const k of ['start', 'busy']) $('#scan-' + k).hidden = k !== which;
    if (which === 'start') resumeLive(); else stopLive();
  }
  function scanReset(msg) {
    Q.run++;
    $('#scan-text').value = '';
    showErr($('#scan-err'), msg || '');
    scanShow('start');
  }
  function openCamera() {
    try { $('#scan-cam').click(); } catch (e) { /* the buttons in the dialog still work */ }
  }
  function openScan() {
    scanReset('');
    openDialog($('#dlg-scan'));
    $('#scan-heading').focus();
    if (!TOUCH.matches) return;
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
    if (!TOUCH.matches || !liveOK()) return;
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
      if (code && areaOf(code)) { Q.run++; stopLive(); gotCode(code); return; }
      // Any other code in view is named once and the camera keeps looking.
      if (code && code.trim() && $('#scan-err').hidden) showErr($('#scan-err'), 'That is not a section code.');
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
    const code = String(raw == null ? '' : raw).trim();
    if (!code) { showErr($('#scan-err'), 'Type the section first.'); scanShow('start'); return; }
    const area = areaOf(code);
    if (area) { openArea(area); return; }
    showErr($('#scan-err'), 'That is not a section code.');
    scanShow('start');
  }

  /* ---------- QR codes: one for a section of the yard ----------
     A section's label holds AREA: and the section's name. Scanning it opens the inventory on that section, where
     what is there is counted, issued, received and added. Materials carry no code of their own.
     A section's name typed as it stands opens it too. */
  function areaOf(code) {
    const v = String(code == null ? '' : code).trim(), m = /^AREA:\s*(\S.*)$/i.exec(v);
    if (m) return up(m[1]);
    const want = up(v);
    if (want) for (const it of S.items.values()) if (up(it.section) === want) return want;
    return '';
  }
  function openArea(name) {
    const want = up(name);
    let sec = want;
    for (const it of S.items.values()) if (up(it.section) === want) { sec = it.section; break; }
    closeDialog($('#dlg-scan'));
    S.q = ''; $('#q').value = ''; S.type = ''; S.status = 'all';
    S.section = sec; S.area = sec;
    window.scrollTo(0, 0);
    setView('inventory', true);
  }
  const AR = { label: null };
  function renderAreaLabel() {
    const name = up($('#ar-name').value), box = $('#ar-box');
    AR.label = null;
    if (!name) { box.hidden = true; return; }
    askLabelLogo();
    const site = S.site && typeof S.site.label === 'string' ? S.site.label.toUpperCase() : '';
    const c = drawLabel('AREA:' + name, trf('SECTION {0}', name), site);
    if (!c) { box.hidden = true; return; }
    AR.label = c;
    $('#ar-img').src = c.toDataURL('image/png');
    box.hidden = false;
  }
  // Every section that holds material, by name.
  function sectionNames() {
    return Array.from(new Set(Array.from(S.items.values()).map(it => up(it.section)).filter(Boolean))).sort(collator.compare);
  }
  // Every section's label on paper, each the size of the single label. The sheet is only ever seen by the printer.
  const SHEET = { done: false };
  function clearSheet() {
    SHEET.done = false;
    document.body.classList.remove('print-sheet');
    $('#print-sheet').replaceChildren();
  }
  async function printAreaLabels() {
    if (!S.canWrite || typeof window.print !== 'function') return;
    const names = sectionNames(), btn = $('#area-all');
    if (!names.length) return;
    btn.disabled = true;
    try {
      await askLabelLogo();
      const site = S.site && typeof S.site.label === 'string' ? S.site.label.toUpperCase() : '';
      const imgs = [];
      for (const name of names) {
        const c = drawLabel('AREA:' + name, trf('SECTION {0}', name), site);
        if (c) imgs.push(el('img', { src: c.toDataURL('image/png') }));
      }
      if (!imgs.length) { toast('The label could not be made.'); return; }
      $('#print-sheet').replaceChildren(...imgs);
      await Promise.all(imgs.map(i => typeof i.decode === 'function' ? i.decode().catch(() => {}) : null));
      SHEET.done = false;
      document.body.classList.add('print-sheet');
      window.print();
    } finally {
      btn.disabled = false;
    }
  }
  // A phone hands the page to its own print screen and comes straight back, so the sheet stays until the page is used again.
  window.addEventListener('afterprint', () => { SHEET.done = true; });
  for (const name of ['pointerdown', 'keydown']) window.addEventListener(name, () => { if (SHEET.done) clearSheet(); }, true);
  function openAreaLabel() {
    if (!S.canWrite) return;
    $('#ar-name').value = S.section && S.section !== '__none' ? S.section : '';
    $('#area-all').hidden = typeof window.print !== 'function' || !sectionNames().length;
    renderAreaLabel();
    openDialog($('#dlg-area'));
    if ($('#ar-name').value) $('#area-heading').focus(); else $('#ar-name').focus();
  }
  // Putting material that is already in the inventory into the section that is open. Only its section changes.
  const PL = { section: '' };
  function renderPlaceList() {
    const here = up(PL.section);
    let arr = Array.from(S.items.values()).filter(it => up(it.section) !== here);
    const found = seekItems(arr, $('#pl-q').value);
    if (found) arr = arr.filter(it => found.has(it.id));
    // what has no section yet comes first
    arr.sort((a, b) => (a.section ? 1 : 0) - (b.section ? 1 : 0) || collator.compare(a.name || '', b.name || ''));
    if (found) arr.sort((a, b) => found.get(b.id) - found.get(a.id));
    const total = arr.length, shown = arr.slice(0, 12), box = $('#pl-list');
    box.replaceChildren(...shown.map(it => el('button', { type: 'button', class: 'pick-item', 'data-place': it.id }, [
      el('strong', { text: it.name || 'Unnamed material' }),
      el('span', { text: [it.type || tr('No type'), it.section ? trf('Section {0}', it.section) : tr('No section'), (fmt(avail(it)) + ' ' + tr(it.unit || '')).trim()].join(' · ') })
    ])));
    if (!total) box.append(el('p', { class: 'pick-note', text: 'No materials match that search.' }));
    else if (total > shown.length) box.append(el('p', { class: 'pick-note', text: trf('Showing {0} of {1}.', shown.length, fmt(total)) }));
  }
  function openPlace() {
    if (!S.canWrite || !S.section || S.section === '__none') return;
    PL.section = S.section;
    $('#place-heading').textContent = trf('Put in section {0}', PL.section);
    $('#pl-q').value = '';
    showErr($('#pl-err'), '');
    renderPlaceList();
    openDialog($('#dlg-place'));
    $('#place-heading').focus();
  }
  $('#btn-place').addEventListener('click', openPlace);
  $('#pl-q').addEventListener('input', renderPlaceList);
  $('#pl-list').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-place]');
    if (!b || b.disabled) return;
    const it = S.items.get(b.dataset.place);
    if (!it) return;
    showErr($('#pl-err'), '');
    for (const x of $('#pl-list').querySelectorAll('button')) x.disabled = true;
    try {
      const out = await send('mm_item_place', { p_id: it.id, p_section: PL.section }, ['Put {0} in section {1}', it.name || '', PL.section]);
      toast(trf('{0} is in section {1}.', it.name || tr('The material'), PL.section), out.queued);
    } catch (e) {
      showErr($('#pl-err'), e.code === 'gone' ? tr('This material was removed from the inventory.') : explain(e));
    }
    renderPlaceList();
  });
  $('#btn-area').addEventListener('click', openAreaLabel);
  $('#area-all').addEventListener('click', printAreaLabels);
  $('#ar-name').addEventListener('input', renderAreaLabel);
  $('#arl-form').addEventListener('submit', ev => {
    ev.preventDefault();
    if (!AR.label || !S.downloads) return;
    const base = up($('#ar-name').value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'section';
    AR.label.toBlob(async blob => {
      if (!blob) { toast('The label could not be made.'); return; }
      try { await S.downloads.save({ filename: 'qr-section-' + base + '.png', data: blob }); }
      catch (e) { toast('The label could not be saved from this view.'); }
    }, 'image/png');
  });

  for (const b of document.querySelectorAll('[data-scan]')) b.addEventListener('click', () => openScan());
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
  $('#dlg-scan').addEventListener('close', () => { Q.run++; stopLive(); });

  /* ---------- QR codes: the printable section label ---------- */

  const FONT_LABEL = '"Barlow", "Segoe UI", Arial, sans-serif';
  const FONT_MONO = 'ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';
  let labelLogo = null, labelLogoAsked = null;
  // Asked for once. What it returns settles when the logo is in, or cannot be had.
  function askLabelLogo() {
    if (!labelLogoAsked) {
      labelLogoAsked = new Promise(done => {
        const img = new Image();
        img.onload = () => { labelLogo = img; if ($('#dlg-area').open) renderAreaLabel(); done(); };
        img.onerror = () => done();
        img.src = 'assets/magnum-logo-horizontal-blue.png';
      });
    }
    return labelLogoAsked;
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
  // A new material picked from the takeoff names brings its type and unit with it. Any other new name gets its unit from what it is.
  $('#it-name').addEventListener('input', () => {
    if (E.id != null) return;
    const c = catalogByName($('#it-name').value);
    if (c && c.type) $('#it-type').value = c.type;
    unitAuto($('#it-unit'), $('#it-name').value, c);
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
    function zip(files, type) {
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
      return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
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
        if (picsOf(sh).length) out += '<drawing r:id="rId1"/>';
        if (sh.table) out += '<tableParts count="1"><tablePart r:id="rId' + (picsOf(sh).length ? 2 : 1) + '"/></tableParts>';
        return out + '</worksheet>';
      }
      // A picture set at a cell: r, c, then pixels in from that cell's corner, and its size in pixels.
      // A sheet's pictures: the one set as sh.image, and any in sh.images. Each has bytes, and jpeg: true when it is not a PNG.
      function picsOf(sh) { return (sh.image ? [sh.image] : []).concat(sh.images || []); }
      function drawingXml(list) {
        return HEAD + '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
          list.map((im, i) => {
            const size = '<a:ext cx="' + Math.round(im.w * EMU) + '" cy="' + Math.round(im.h * EMU) + '"/>';
            return '<xdr:oneCellAnchor><xdr:from><xdr:col>' + im.c + '</xdr:col><xdr:colOff>' + Math.round((im.dx || 0) * EMU) + '</xdr:colOff><xdr:row>' + im.r + '</xdr:row><xdr:rowOff>' + Math.round((im.dy || 0) * EMU) + '</xdr:rowOff></xdr:from>' +
              '<xdr:ext cx="' + Math.round(im.w * EMU) + '" cy="' + Math.round(im.h * EMU) + '"/>' +
              '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' + (i + 2) + '" name="' + x(im.name) + '"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>' +
              '<xdr:blipFill><a:blip xmlns:r="' + REL + '" r:embed="rId' + (i + 1) + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
              '<xdr:spPr><a:xfrm><a:off x="0" y="0"/>' + size + '</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>' +
              '<xdr:clientData/></xdr:oneCellAnchor>';
          }).join('') + '</xdr:wsDr>';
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
        let types = '', names = '', pics = 0, draws = 0, tables = 0, png = false, jpeg = false;
        const parts = [];
        sheets.forEach((sh, i) => {
          const mine = [];
          const xml = sheetXml(sh, i);
          const list = picsOf(sh);
          if (list.length) {
            draws++;
            const files = list.map(im => {
              pics++;
              if (im.jpeg) jpeg = true; else png = true;
              const file = 'image' + pics + (im.jpeg ? '.jpeg' : '.png');
              parts.push(['xl/media/' + file, im.bytes]);
              return [REL + '/image', '../media/' + file];
            });
            mine.push([REL + '/drawing', '../drawings/drawing' + draws + '.xml']);
            parts.push(['xl/drawings/drawing' + draws + '.xml', drawingXml(list)],
              ['xl/drawings/_rels/drawing' + draws + '.xml.rels', rels(files)]);
            types += '<Override PartName="/xl/drawings/drawing' + draws + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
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
          (png ? '<Default Extension="png" ContentType="image/png"/>' : '') + (jpeg ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '') +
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
    return { book: book, serial: serial, zip: zip, text: s => enc.encode(s) };
  })();

  function jobCode() { return S.site && typeof S.site.job === 'string' ? clean(S.site.job).toUpperCase() : ''; }
  function usDay(iso) { return iso.slice(5, 7) + '/' + iso.slice(8, 10) + '/' + iso.slice(0, 4); }
  function fileName(what) { return clean((jobCode() + ' ' + what + ' ' + usDay(today()).replace(/\//g, '-')).replace(/[\\/:*?"<>|]/g, ' ')) + '.xlsx'; }
  function wholeOr2(n, whole, two) { return Number.isInteger(num(n)) ? whole : two; }
  function colPx(w) { return Math.floor(w * 7 + 5); }     // a column's width on screen, at the workbook's plain font

  // The two-week field look-ahead, laid out as the field prepares it: one block a week.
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
      line: B.style({ border: 'lrtb', fmt: 49, h: 'left', v: 'center', indent: 1 })
    };
    const weekList = [w1, addDays(w1, 7)], job = jobCode();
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
    exportBook(ev.currentTarget, fileName('Two Week Look Ahead'), logo => lookaheadBook(weekStart(), logo));
  }
  $('#exp-requests').addEventListener('click', exportLookahead);
  $('#btn-export').addEventListener('click', exportLookahead);

  // What still has to be ordered for the two weeks of the look-ahead, with anything needed sooner that is still waiting.
  // A line that was cut, handed out from the yard, ordered or received is not on it: the sheet is what the buyer sends.
  function toOrder(w1) {
    const last = addDays(w1, 13);
    return reqsSeen().filter(q => q.status === 'open' && (q.needed || '') <= last).sort(byNeeded);
  }
  function requestsBook(list, w1) {
    const GRAY = 'D9D9D9';
    const B = XL.book({ name: 'Calibri', sz: 11 }, { name: 'Calibri', sz: 11 });
    const st = {
      title: B.style({ font: { b: 1, sz: 14 } }),
      head: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      text: B.style({ border: 'lrtb', v: 'center' }),
      mid: B.style({ border: 'lrtb', h: 'center', v: 'center' }),
      when: B.style({ border: 'lrtb', fmt: 'mm/dd/yyyy', h: 'center', v: 'center' }),
      whole: B.style({ border: 'lrtb', fmt: 3, h: 'right', v: 'center' }),
      two: B.style({ border: 'lrtb', fmt: 4, h: 'right', v: 'center' })
    };
    const heads = ['ITEM', 'QUANTITY', 'UNIT', 'NEEDED BY', 'TYPE', 'REQUESTED BY', 'WHERE IT GOES', 'NOTE'];
    const job = jobCode(), sh = B.sheet('Material Requests');
    const longest = list.reduce((n, q) => Math.max(n, (q.name || '').length), 0);
    sh.cols = [Math.max(36, Math.min(64, Math.ceil(longest * 1.15) + 3)), 12, 8, 13, 12, 24, 32, 40];
    sh.row(0, 21); sh.set(0, 0, (job ? job + ' ' : '') + 'Material Requests ' + usDay(w1) + ' to ' + usDay(addDays(w1, 13)), st.title);
    const H = 2;
    sh.row(H, 30);
    heads.forEach((h, c) => sh.set(H, c, h, st.head));
    let r = H + 1;
    for (const q of list) {
      sh.row(r, 18);
      sh.set(r, 0, q.name || '', st.text);
      sh.set(r, 1, num(q.qty), wholeOr2(q.qty, st.whole, st.two));
      sh.set(r, 2, q.unit || '', st.mid);
      sh.set(r, 3, q.needed ? XL.serial(q.needed) : null, st.when);
      sh.set(r, 4, q.kind === 'equipment' ? 'Equipment' : 'Material', st.mid);
      sh.set(r, 5, q.byName || '', st.text);
      // the list it came on: where it goes, or what else its note says
      sh.set(r, 6, ((q.listId && (S.lists.get(q.listId) || OLDER.lists.get(q.listId))) || {}).note || '', st.text);
      sh.set(r, 7, q.note || '', st.text);
      r++;
    }
    sh.filter = [H, 0, r - 1, heads.length - 1];
    sh.freeze = [H + 1, 1];
    // a line whose date has already passed stands out
    sh.rules.push({ at: [H + 1, 0, r - 1, heads.length - 1], rules: [{ dxf: B.dxf('FFC7CE'), formula: 'AND($D' + (H + 2) + '<>"",$D' + (H + 2) + '<TODAY())' }] });
    sh.landscape = true; sh.fitWidth = true; sh.titles = [H, H];
    return B;
  }
  function exportRequests(ev) {
    if (!can('req')) return;
    const w1 = weekStart(), list = toOrder(w1);
    if (!list.length) { toast('Nothing is waiting to be ordered for those two weeks.'); return; }
    exportBook(ev.currentTarget, fileName('Material Requests'), () => requestsBook(list, w1));
  }
  $('#exp-reqs').addEventListener('click', exportRequests);
  $('#req-export').addEventListener('click', exportRequests);
  $('#exp-inventory').addEventListener('click', ev => {
    if (!can('inv')) return;
    exportBook(ev.currentTarget, fileName('Material Inventory'), inventoryBook);
  });
  $('#exp-activity').addEventListener('click', () => {
    const rows = [['DATE', 'ACTIVITY', 'MATERIAL', 'QUANTITY', 'UNIT / PACKAGING', 'ISSUED TO / SUPPLIER', 'BUILDING / AREA', 'COST CODE', 'TICKET / PO', 'NOTE', 'LOGGED BY', 'LOGGED AT']];
    for (const e of S.log) {
      const q = num(e.qty);
      const signed = e.kind === 'issue' || e.kind === 'remove' ? -Math.abs(q) : q;
      rows.push([e.date || isoOf(e.at), (KIND[e.kind] || KIND.note).label, e.itemName || '', e.kind === 'note' ? '' : signed, e.unit || '', e.who || '', e.area || '', e.cost || '', e.ref || '', e.note || '', e.byName || '', e.at ? new Date(e.at).toLocaleString('en-US') : '']);
    }
    saveFile('material-activity-' + today() + '.csv', toCsv(rows));
  });
  /* ---------- deliveries as an Excel file, with the pictures ---------- */

  const PIC_CAP = 250;      // pictures in one file: more than this is too much for a phone to put together
  function dayStart(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : NaN;
  }
  // A picture's bytes and size: from this phone if it is still waiting here, or from the server.
  async function photoBytes(id) {
    if (STORE) {
      try { const p = await STORE.pixGet(id); if (p) return { bytes: new Uint8Array(p.buf), w: num(p.w), h: num(p.h) }; } catch (e) { /* read from the server */ }
    }
    const out = await call('mm_photo_get', { p_id: id });
    return { bytes: bytesOf(out.b64), w: num(out.w), h: num(out.h) };
  }
  // Every delivery received from one day through another: the server's, with what is still waiting on this phone.
  async function deliveriesBetween(from, to) {
    const a = dayStart(from), b = dayStart(addDays(to, 1)), by = new Map();
    try {
      for (let off = 0; off < 20000;) {
        const out = await call('mm_range', { p_what: 'deliveries', p_before: b, p_from: a, p_limit: 200, p_offset: off });
        const rows = Array.isArray(out.rows) ? out.rows : [];
        for (const d of rows) by.set(d.id, d);
        off += rows.length;
        if (!out.more || !rows.length) break;
      }
    } catch (e) {
      // With no service the file is made from what the phone holds, when the dates are inside that.
      if (e.code !== 'unavailable' || a < Date.now() - (OLD_DELIV_DAYS - 1) * 864e5) throw e;
    }
    for (const d of S.deliveries.values()) if (num(d.at) >= a && num(d.at) < b) by.set(d.id, d);
    return Array.from(by.values()).sort((x, y) => num(x.at) - num(y.at));
  }
  // pics: for each delivery id, its pictures as { bytes, w, h }.
  function deliveriesBook(list, pics, from, to) {
    const GRAY = 'D9D9D9';
    const B = XL.book({ name: 'Calibri', sz: 11 }, { name: 'Calibri', sz: 11 });
    const st = {
      title: B.style({ font: { b: 1, sz: 14 } }),
      head: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      text: B.style({ border: 'lrtb', v: 'center' }),
      wrap: B.style({ border: 'lrtb', v: 'center', wrap: 1 }),
      when: B.style({ border: 'lrtb', fmt: 'mm/dd/yyyy h:mm AM/PM', h: 'center', v: 'center' }),
      whole: B.style({ border: 'lrtb', fmt: 3, h: 'right', v: 'center' }),
      two: B.style({ border: 'lrtb', fmt: 4, h: 'right', v: 'center' }),
      cap: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', v: 'center' }),
      capWhen: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', fmt: 'mm/dd/yyyy h:mm AM/PM', h: 'left', v: 'center' })
    };
    const stamp = ms => { const d = new Date(ms); return XL.serial(isoOf(ms)) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400; };
    const job = jobCode();
    const HEADS = ['RECEIVED', 'VENDOR', 'PO', 'INVOICE', 'RECEIVED BY', 'MATERIAL', 'QUANTITY', 'UNIT', 'REQUESTED BY', 'NOTES', 'PICTURES'];
    const sh = B.sheet('Deliveries');
    sh.cols = [21, 24, 14, 14, 20, 44, 11, 10, 20, 36, 10];
    sh.row(0, 21); sh.set(0, 0, (job ? job + ' ' : '') + 'Deliveries ' + usDay(from) + ' to ' + usDay(to), st.title);
    const H = 2;
    sh.row(H, 30);
    HEADS.forEach((h, c) => sh.set(H, c, h, st.head));
    let r = H + 1;
    for (const d of list) {
      const came = (d.lines || []).filter(l => !l.undone);      // a line that was undone never came
      for (const l of came.length ? came : [null]) {
        const q = l && l.requestId ? S.requests.get(l.requestId) : null;
        sh.set(r, 0, stamp(d.at), st.when);
        sh.set(r, 1, d.vendor || '', st.text);
        sh.set(r, 2, d.po || '', st.text);
        sh.set(r, 3, d.invoice || '', st.text);
        sh.set(r, 4, d.signedBy || d.byName || '', st.text);
        sh.set(r, 5, l ? l.name || '' : '', st.text);
        sh.set(r, 6, l ? num(l.qty) : null, l ? wholeOr2(l.qty, st.whole, st.two) : st.whole);
        sh.set(r, 7, l ? l.unit || '' : '', st.text);
        sh.set(r, 8, q ? q.byName || '' : '', st.text);
        sh.set(r, 9, d.note || '', st.wrap);
        sh.set(r, 10, (pics.get(d.id) || []).length || null, st.whole);
        r++;
      }
    }
    sh.filter = [H, 0, r - 1, 10];
    sh.freeze = [H + 1, 1];
    sh.landscape = true; sh.fitWidth = true; sh.titles = [H, H];

    if (Array.from(pics.values()).some(a => a.length)) {
      const ps = B.sheet('Pictures');
      ps.cols = [21, 24, 14, 20, 12];
      ps.row(0, 22);
      ['RECEIVED', 'VENDOR', 'PO', 'RECEIVED BY', 'PICTURE'].forEach((h, c) => ps.set(0, c, h, st.head));
      ps.images = [];
      const ROW = 20;      // a plain row on screen
      let p = 1;
      for (const d of list) {
        const mine = pics.get(d.id) || [];
        mine.forEach((im, i) => {
          if (p > 1) ps.breaks.push(p);
          ps.row(p, 18);
          ps.set(p, 0, stamp(d.at), st.capWhen); ps.set(p, 1, d.vendor || '', st.cap); ps.set(p, 2, d.po || '', st.cap); ps.set(p, 3, d.signedBy || d.byName || '', st.cap);
          ps.set(p, 4, (i + 1) + ' / ' + mine.length, st.cap);
          const k = Math.min(1, 620 / Math.max(im.w, 1), 800 / Math.max(im.h, 1)), w = Math.max(1, Math.round(im.w * k)), h = Math.max(1, Math.round(im.h * k));
          ps.images.push({ bytes: im.bytes, jpeg: true, name: 'Picture ' + (ps.images.length + 1), r: p + 1, c: 0, w: w, h: h, dx: 2, dy: 4 });
          p += 2 + Math.ceil((h + 8) / ROW);
        });
      }
      ps.freeze = [1, 0];
      ps.fitWidth = true; ps.titles = [0, 0];
    }
    return B;
  }
  function openDelivExport() {
    if (!can('recv')) return;
    $('#dx-from').value = addDays(today(), -29);
    $('#dx-to').value = today();
    $('#dx-pics').checked = true;
    $('#dx-state').textContent = '';
    showErr($('#dx-err'), '');
    busy($('#dx-form'), false);
    openDialog($('#dlg-dx'));
    $('#dx-heading').focus();
  }
  $('#exp-deliveries').addEventListener('click', openDelivExport);
  $('#deliv-export').addEventListener('click', openDelivExport);
  $('#dx-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#dx-err'), state = $('#dx-state');
    const from = $('#dx-from').value, to = $('#dx-to').value, day = /^\d{4}-\d{2}-\d{2}$/;
    if (!day.test(from) || !day.test(to) || from > to) { showErr(err, 'Pick the first and the last day.'); return; }
    showErr(err, '');
    busy(form, true);
    const mine = S.token;
    try {
      const list = await deliveriesBetween(from, to);
      if (S.token !== mine) return;
      if (!list.length) { showErr(err, 'No deliveries in those dates.'); return; }
      const pics = new Map();
      if ($('#dx-pics').checked) {
        const want = [];
        for (const d of list) for (const pid of picsOfDeliv(d)) want.push([d.id, pid]);
        if (want.length > PIC_CAP) { showErr(err, trf('{0} pictures are too many for one file. Pick fewer days.', fmt(want.length))); return; }
        let n = 0;
        for (const w of want) {
          state.textContent = trf('Picture {0} of {1}', fmt(++n), fmt(want.length));
          const im = await photoBytes(w[1]);
          if (S.token !== mine) return;
          if (!(im.w > 0 && im.h > 0)) continue;
          if (pics.has(w[0])) pics.get(w[0]).push(im); else pics.set(w[0], [im]);
        }
      }
      await S.downloads.save({ filename: fileName('Deliveries'), data: deliveriesBook(list, pics, from, to).blob() });
      closeDialog($('#dlg-dx'));
    } catch (e) {
      showErr(err, e && e.code ? explain(e) : 'The file could not be saved from this view.');
    } finally {
      state.textContent = '';
      busy(form, false);
    }
  });

  /* ---------- backup (admin): everything the app holds, as files on this computer ---------- */

  const BACKUP_TABLES = ['state', 'members', 'items', 'log', 'lists', 'requests', 'deliveries', 'delivery_lines', 'photos', 'plan', 'plan_lines', 'catalog'];
  $('#btn-backup').addEventListener('click', async ev => {
    const btn = ev.currentTarget, state = $('#backup-state');
    if (btn.disabled || !isAdmin()) return;
    btn.disabled = true;
    const mine = S.token;
    const base = clean((jobCode() + ' Material Backup ' + usDay(today()).replace(/\//g, '-')).replace(/[\\/:*?"<>|]/g, ' '));
    try {
      const files = [];
      let photos = [];
      for (const t of BACKUP_TABLES) {
        const rows = [];
        for (let off = 0; off < 2e6;) {
          state.textContent = trf('Reading {0}', t + (off ? ' ' + fmt(off) : ''));
          const out = await call('mm_backup', { p_table: t, p_offset: off });
          if (S.token !== mine) return;
          const got = Array.isArray(out.rows) ? out.rows : [];
          for (const row of got) rows.push(row);
          off += got.length;
          if (!out.more || !got.length) break;
        }
        files.push({ name: 'data/' + t + '.json', data: XL.text(JSON.stringify(rows)) });
        if (t === 'photos') photos = rows;
      }
      await S.downloads.save({ filename: base + '.zip', data: XL.zip(files, 'application/zip') });
      // The pictures follow, in files of about 100 MB.
      let part = [], size = 0, n = 0, k = 1;
      const savePart = async () => {
        if (!part.length) return;
        await S.downloads.save({ filename: base + ' pictures ' + k + '.zip', data: XL.zip(part, 'application/zip') });
        k++; part = []; size = 0;
      };
      for (const p of photos) {
        state.textContent = trf('Picture {0} of {1}', fmt(++n), fmt(photos.length));
        const out = await call('mm_photo_get', { p_id: p.id });
        if (S.token !== mine) return;
        const bytes = bytesOf(out.b64);
        part.push({ name: 'pictures/' + p.delivery_id + '/' + String(num(p.pos) + 1).padStart(2, '0') + '-' + p.id + '.jpg', data: bytes });
        size += bytes.length;
        if (size > 100e6) await savePart();
      }
      await savePart();
      state.textContent = trf('Saved {0}', fmtStamp(Date.now()));
    } catch (e) {
      state.textContent = tr(e && e.code ? explain(e) : 'The file could not be saved from this view.');
    } finally {
      btn.disabled = false;
    }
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
    OUT.ops = []; OUT.loaded = false;
    keepSession();
    refreshOut();
    hideGate();
    $('#gate-user').value = '';
    $('#gate-name').value = '';
    S.view = homeView(); S.viewSet = true;     // whoever signs in opens on their own work, not where the last person was
    // Keep the address in step with the tab on screen, or the link to the tab named in the address would do nothing.
    try { if (location.hash !== '#' + S.view) history.replaceState(null, '', '#' + S.view); } catch (e) { /* the address is a convenience */ }
    schedule();
    syncNow();
    poll();
  }
  // The sign-in is also kept where the background sender can read it, and the phone is asked not to clear the app's storage.
  function keepSession() {
    if (!STORE) return;
    if (S.token && S.me) STORE.set('session', { token: S.token, uid: S.me.id }).catch(() => {});
    else STORE.del('session').catch(() => {});
    try { if (S.token && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* the phone decides */ }
  }
  function signedOut(msg) {
    S.token = ''; keep(TOKEN_KEY, ''); keep(ME_KEY, ''); keep(DEVICE_FOR, '');
    S.me = null; S.db = null; S.canWrite = false; S.viewSet = false;
    S.names = {};
    // What the server sent is wiped from the phone. Changes still waiting to be sent stay, and go out when this person signs in again.
    clearTimeout(OUT.timer);
    OUT.ops = []; OUT.loaded = false; OUT.signout = false; OUT.confirm = '';
    if (STORE) { STORE.del('session').catch(() => {}); STORE.recClearAll().catch(() => {}); }
    resetData();
    stopLive();
    for (const d of document.querySelectorAll('dialog[open]')) closeDialog(d);
    forgetPhotos();
    for (const p of RV.pics) URL.revokeObjectURL(p.url);
    RV.pics = []; RV.lines = []; RV.id = ''; RV.form = ''; RV.went = false; RV.panel = ''; LM.lines = []; LM.id = ''; DRAFT.who = null; DRAFT.d = null; DV.id = ''; DV.run++;
    IS.id = ''; IS.lines = []; IS.panel = ''; IS.whoAuto = false; IS.last = null; IS.gen = -1; IS.sending = false; RV.sending = false;
    $('#photo-img').removeAttribute('src');
    // Nothing the last person could see stays in the page for the next one on this device.
    for (const box of document.querySelectorAll('#rows, #log, #reqs, #delivs, #plan-weeks, #users, #f-type, #f-section, #ls-lines, #rv-lines, #rv-came, #rv-pics, #rv-dup, #is-out, #is-lines, #or-lines, #dv-body, #out-list, datalist')) { box.replaceChildren(); delete box.dataset.sig; }
    for (const f of document.querySelectorAll('dialog form, #site-form')) f.reset();
    for (const n of document.querySelectorAll('#me-name, #me-role, #count-line, #log-count, #req-count, #txn-item, #txn-after, #order-item, #rq-stock, #site-label, #list-empty, #plan-week, #line-week, #week-range, #req-open-n, #issue-n, #deliv-count, #ls-stock, #dx-state, #backup-state, #deliv-heading')) n.textContent = '';
    for (const n of document.querySelectorAll('.tile .n')) n.textContent = '0';
    delete $('#site-input').dataset.sig;
    delete $('#job-input').dataset.sig;
    S.site = null; S.banner = '';
    T.id = null; CT.section = ''; CT.one = ''; CT.vals = new Map(); CT.was = new Map(); CT.again = new Set(); CT.sending = false; O.sending = false; O.tries.clear();
    for (const id of ['#is-area', '#is-cost', '#area-list', '#cost-list', '#count-rows']) { $(id).replaceChildren(); delete $(id).dataset.sig; }
    for (const id of ['#it-unit', '#rq-unit', '#ln-unit', '#ls-unit', '#rv-unit']) unitReset($(id), '', '');     // a unit of the last person's own does not stay in the box
    S.q = ''; S.logQ = ''; S.type = ''; S.section = ''; S.status = 'all'; S.logKind = '';
    S.reqStatus = 'all'; S.reqWeek = ''; S.reqConfirm = null; S.planOpen.clear(); S.usersErr = '';
    S.actTab = 'log'; S.dvQ = ''; S.area = ''; S.dvOpen.clear(); S.undoAll = '';
    clearSheet(); ACT.key = ''; ACT.by = new Map(); ACT.shown = [];
    $('#q').value = ''; $('#log-q').value = ''; $('#dv-q').value = '';
    $('#btn-add').hidden = true; $('#btn-request').hidden = true; $('#req-export').hidden = true; $('#btn-recv').hidden = true; $('#btn-issue').hidden = true; $('#out-chip').hidden = true;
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
      keepSession();
      // What the phone kept from last time shows at once. The load from the server then brings only what changed.
      try { await loadCache(); } catch (e) { /* a full load follows */ }
      poll();
      schedule();
      await syncNow();
      if (S.token) { knowDevice(); return; }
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
        : await rpc('mm_login', { p_username: user, p_password: pass, p_device: deviceKey() });
      signedIn(out.token, out.me);
      if (setup) knowDevice(); else keep(DEVICE_FOR, out.me.id);      // signing in made this phone known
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
    received: { label: 'Received', cls: 's-received' },
    filled: { label: 'Issued', cls: 's-received' },
    cancelled: { label: 'Cut', cls: 's-off' }
  };
  const R = { id: null, kind: 'material' };      // the open "edit line" dialog
  function isLive(r) { return r.status === 'open' || r.status === 'ordered'; }
  // It came in for the crew, and it is in the yard until they get it.
  function inYard(r) { const it = r.held && issuable(r) > 0 ? yardItem(r) : null; return !!it && avail(it) > 0; }
  // Somebody still has something to do about it: ask for it, wait for it, or hand it over.
  function isDue(r) { return isLive(r) || inYard(r); }
  // The requests this person has in front of them: everyone's, or only their own. Someone who receives deliveries
  // also holds the lines that are on order, whoever asked. Those are for the delivery form and show nowhere else.
  function reqsSeen() {
    const all = Array.from(S.requests.values());
    return can('req') || !S.me ? all : all.filter(r => r.by === S.me.id);
  }
  function amount(q) { return fmt(q.qty) + (q.unit ? ' ' + q.unit : ''); }
  // Two requests are for the same thing when they are tied to the same yard material or carry the same name.
  function sameThing(a, b) {
    if ((a.kind === 'equipment') !== (b.kind === 'equipment')) return false;
    return (!!a.itemId && a.itemId === b.itemId) || (!!up(a.name) && up(a.name) === up(b.name));
  }
  // What a line is found under: its yard material, and its name.
  function thingKeys(r) {
    const eq = r.kind === 'equipment', keys = [], n = up(r.name);
    if (!eq && r.itemId) keys.push('i|' + r.itemId);
    if (n) keys.push((eq ? 'e|' : 'n|') + n);
    return keys;
  }
  // Every line still waiting or on order that this person can see, by what it is for. Built once for each change of the data.
  const TWINS = { gen: -1, by: new Map() };
  // Parts of one line: what was issued, ordered or received of it apart from the rest. They are not a second ask for the thing.
  function kin(a, b) { return String(a.splitFrom || a.id) === String(b.splitFrom || b.id); }
  function sameLive(x, exceptId) {
    if (TWINS.gen !== S.gen) {
      const by = new Map();
      for (const r of reqsSeen()) {
        if (!isLive(r)) continue;
        for (const k of thingKeys(r)) { const a = by.get(k); if (a) a.push(r); else by.set(k, [r]); }
      }
      TWINS.gen = S.gen; TWINS.by = by;
    }
    const out = new Map();
    for (const k of thingKeys(x)) for (const r of TWINS.by.get(k) || []) if (r.id !== exceptId) out.set(r.id, r);
    return Array.from(out.values());
  }
  // In words: what is already waiting or on order for the same thing.
  function sameText(list) {
    const on = list.filter(x => x.status === 'ordered'), ask = list.filter(x => x.status === 'open'), parts = [];
    if (on.length) parts.push(trf('Already ordered: {0}', on.map(x => amount(x) + (x.po ? ' (' + trf('PO {0}', x.po) + ')' : '')).join(', ')));
    if (ask.length) parts.push(trf('Already requested: {0}', ask.map(x => amount(x) + (x.byName ? ' ' + trf('by {0}', x.byName) : '')).join(', ')));
    return parts.join(' · ');
  }

  /* The draft email. With no mail service set up, the page writes the email about a material list and the person's
     own mail app sends it: a mailto link addressed to the list. Written in English, like the exports. */
  function draftTo() { return Array.isArray(S.mailTo) ? S.mailTo.filter(a => typeof a === 'string' && a) : []; }
  function plainDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + m[2] + '/' + m[3] + '/' + m[1];
  }
  // list: { needed, note, byName }, lines: [{ kind, name, qty, unit, itemId, id }]
  function draftLink(list, lines) {
    const to = draftTo();
    if (!to.length || !list || !lines.length) return '';
    const job = S.site && typeof S.site.job === 'string' ? S.site.job : '';
    const head = ['Needed by: ' + plainDay(list.needed), 'Requested by: ' + (list.byName || '')];
    if (list.note) head.push('Notes: ' + list.note);
    head.push('');
    const body = [];
    let left = 1500, more = 0;      // a mail link only carries so much: a long list ends with how many more there are
    for (const r of lines) {
      const it = r.kind === 'equipment' || !can('inv') ? null : (r.itemId && S.items.get(r.itemId)) || itemByName(r.name);
      const same = sameLive(r, r.id || null).filter(x => (!tempId(x.id) || x.listId !== list.id) && !kin(x, r));
      const on = same.filter(x => x.status === 'ordered'), ask = same.filter(x => x.status === 'open');
      let s = '- ' + amount(r) + '  ' + (r.name || '') + (r.kind === 'equipment' ? ' (equipment)' : '');
      const extra = [];
      if (it) extra.push('in the yard: ' + fmt(avail(it)) + (it.unit ? ' ' + it.unit : ''));
      if (on.length) extra.push('already ordered: ' + on.map(amount).join(', '));
      if (ask.length) extra.push('already requested: ' + ask.map(x => amount(x) + (x.byName ? ' by ' + x.byName : '')).join(', '));
      if (extra.length) s += '  [' + extra.join('; ') + ']';
      if (left - s.length < 0) { more++; continue; }
      left -= s.length;
      body.push(s);
    }
    if (more) body.push('... and ' + more + ' more');
    const link = appLink();
    if (link) body.push('', 'Open requests: ' + link + '#requests');
    const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(list.needed || '');
    const what = lines.length === 1 ? amount(lines[0]) + ' ' + (lines[0].name || '') : lines.length + ' lines';
    const subject = (job ? job + ' ' : '') + 'material request: ' + what + (m ? ', needed ' + m[1] + '/' + m[2] : '');
    return 'mailto:' + to.map(a => encodeURIComponent(a).replace(/%40/g, '@')).join(',')
      + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(head.concat(body).join('\r\n'));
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
  // The open "mark ordered" dialog. change: one line on order already, whose PO and date are changed. was: each line as the
  // window showed it. sending: it is on its way, and the window waits for the answer.
  // tries: for an order the phone could not keep whose answer never came, by line: who sent it, what was typed, what was sent
  // and the id it went under. They last while the window is open.
  const O = { ids: [], change: false, was: new Map(), sending: false, po0: '', eta0: '', quiet: 0, tries: new Map() };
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
    const key = S.gen + '|' + S.items.size;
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
    const key = S.gen + '|' + S.items.size + '|' + S.catalog.length + '|' + can('inv');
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

  // What a yard material is found by: the words and sizes of its name as the name finder reads them, then its type and section.
  const SEEK = new Map();
  function flatWord(t) { return t.replace(/[^A-Z0-9]/g, ''); }
  function seekRow(it) {
    const key = (it.name || '') + '\n' + (it.type || '') + '\n' + (it.section || '') + '\n' + (it.code || '');
    let h = SEEK.get(key);
    if (!h) {
      if (SEEK.size > 5000) SEEK.clear();
      const row = findRow(it.name || '', '', 0);
      h = { text: key.toLowerCase(), tokens: row.tokens, flat: row.tokens.map(flatWord), head: row.head, extra: nameTokens((it.type || '') + ' ' + (it.section || '')) };
      SEEK.set(key, h);
    }
    return h;
  }
  // The yard materials that fit what was typed, each with how well it fits, or null when nothing was typed.
  // A size is read with or without its marks: 114 and 1 1/4 both find 1-1/4". A size typed in full finds that size only,
  // so 1 PVC does not bring up every 1-1/4" and 1-1/2" fitting, and 4/0 does not bring up schedule 40. The word still being
  // typed may be the start of a word.
  function seekItems(items, text) {
    const raw = String(text || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!raw.length) return null;
    const typed = nameTokens(text);
    findRows();                                                               // the known words, for a slip of the finger
    const open = /\s$/.test(String(text)) || !typed.length ? '' : typed[typed.length - 1];
    const terms = [];
    for (const t of new Set(typed)) {
      const isNum = /^\d/.test(t);
      terms.push({ t: t, flat: flatWord(t), num: isNum, bare: isNum && t === flatWord(t), alts: isNum ? [t] : nearWords(t), part: t === open || (!isNum && t.length >= 3) });
    }
    const out = new Map(), plain = new Map();
    for (const it of items) {
      const h = seekRow(it);
      let score = 0, all = terms.length > 0;
      for (const term of terms) {
        let best = 0;
        for (let i = 0; i < h.tokens.length && best < 4; i++) {
          const n = h.tokens[i];
          if (term.alts.indexOf(n) >= 0) best = 4;
          else if (term.bare && h.flat[i] === term.flat) best = Math.max(best, 3);
          else if (term.part && n.length > term.t.length && (n.startsWith(term.t) || (term.bare && h.flat[i].startsWith(term.flat)))) best = Math.max(best, 2);
        }
        if (!best) for (const n of h.extra) if (term.alts.indexOf(n) >= 0 || (term.part && n.startsWith(term.t))) { best = 1; break; }
        if (!best) { all = false; break; }
        score += best;
        if (best === 4 && h.head && term.alts.indexOf(h.head) >= 0) score += 2;                                  // the word that says what the thing is
        if (best >= 3 && term.num && (h.tokens[0] === term.t || (term.bare && h.flat[0] === term.flat))) score += 1;            // the size the name opens with
      }
      if (all) out.set(it.id, score);
      else if (raw.every(w => h.text.includes(w))) plain.set(it.id, 0);
    }
    // Names that fit word for word come alone. Only when there are none does a match on the letters count: part of a word, a QR code.
    return out.size ? out : plain;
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
    attachPicker($('#ls-name'), { on: () => LM.kind !== 'equipment', next: '#ls-qty' }),
    attachPicker($('#rv-name'), { on: () => RV.kind !== 'equipment', next: '#rv-qty' }),
    attachPicker($('#is-name'), { which: 'yard', next: '#is-qty' }),
    attachPicker($('#ln-name'), { on: () => L.kind !== 'equipment', next: '#ln-qty' }),
    attachPicker($('#ln-item'), { which: 'yard', on: () => can('inv') }),
    attachPicker($('#it-name'), { which: 'new', on: () => E.id == null, next: '#it-type' })
  ];
  function closePickers() { for (const p of PICKERS) p.close(); }

  function reqBtn(act, id, text, cls) {
    return el('button', { type: 'button', class: 'btn small' + (cls ? ' ' + cls : ''), 'data-req': act, 'data-id': id, text: text });
  }
  // One line. o.dated: say when it is needed. o.by: say who asked (a list's heading already does).
  function reqEl(r, o) {
    // Asked for before it was in the yard list: found by name once it is. Equipment is not counted in the yard.
    const it = yardItem(r), here = inYard(r);
    const st = here && r.status === 'received' ? { label: 'In the yard', cls: 's-received' } : RSTAT[r.status] || RSTAT.open;
    const row = el('div', { class: 'req', role: 'listitem', 'data-status': r.status });
    const main = el('div', { class: 'req-main' }, el('strong', { text: r.name || '' }));
    const line = [];
    if (o.dated) line.push(trf('Needed {0}', fmtDay(r.needed)));
    // Someone who sees only their own lists is not told on every line that it is theirs.
    if (o.by && can('req')) { line.push(trf('Requested by {0}', r.byName || '')); line.push(fmtDay(isoOf(r.at))); }
    else if (o.by) line.push(trf('Sent {0}', fmtDay(isoOf(r.at))));
    if (line.length) main.append(el('span', { text: line.join(' · ') }));
    if (r.note) main.append(el('span', { text: r.note }));
    const ord = [];
    if ((r.status === 'ordered' || r.status === 'received') && r.po) ord.push(trf('PO {0}', r.po));
    if (r.status === 'ordered' && r.eta) ord.push(trf('Expected {0}', fmtDay(r.eta)));
    if (r.status === 'ordered' && num(r.got) > 0) ord.push(trf(here ? '{0} of {1} in the yard' : '{0} of {1} received', fmt(r.got), fmt(r.qty)));
    if (ord.length) main.append(el('span', { text: ord.join(' · ') }));
    const askedIn = r.unitAsked || r.unit || '';      // it can have been asked for in another unit than it was counted in
    if (r.asked != null && (num(r.asked) !== num(r.qty) || !sameUnit(askedIn, r.unit))) {
      main.append(el('span', { text: [trf('Asked for {0}', actAmount(r.asked, askedIn)), r.status !== 'cancelled' ? r.why : ''].filter(Boolean).join(' · ') }));
    }
    if (r.status === 'cancelled') main.append(el('span', { text: [r.statusBy ? trf('Cut by {0}', r.statusBy) : '', r.why].filter(Boolean).join(' · ') }));
    if (r.status === 'filled' && r.statusBy) main.append(el('span', { text: trf('Issued by {0}', r.statusBy) }));
    if (it && isLive(r) && !here) main.append(el('span', { text: dots([haveText(it), heldText(it, r.byName)]) }));
    // What else is waiting or on order for the same thing, as far as this person can see.
    const same = r.status === 'open' ? sameLive(r, r.id).filter(x => !kin(x, r)) : [];
    if (same.length) main.append(el('span', { class: 'req-same', text: sameText(same) }));
    row.append(main, el('div', { class: 'req-side' }, [
      el('div', { class: 'req-qty num' }, [fmt(r.qty), el('span', { class: 'unit', text: r.unit || '' })]),
      el('span', { class: 'pill ' + st.cls, text: st.label }),
      same.some(x => x.status === 'ordered') ? el('span', { class: 'pill out', text: 'On order' }) : same.length ? el('span', { class: 'pill out', text: 'Also asked' }) : null,
      r.wait ? el('span', { class: 'pill s-wait', text: 'Waiting to send' }) : null
    ]));
    if (tempId(r.id)) return row;       // nothing can be done to it until the server has it
    const manage = can('req_manage'), mine = !!S.me && r.by === S.me.id;
    if (S.reqDelete === r.id && isAdmin()) {
      row.append(el('div', { class: 'confirm' }, [
        el('p', { text: 'Delete this line?' }),
        el('button', { type: 'button', class: 'btn danger', 'data-req': 'del-yes', 'data-id': r.id, text: 'Delete' }),
        el('button', { type: 'button', class: 'btn', 'data-req': 'del-no', 'data-id': r.id, text: 'Keep it' })
      ]));
      return row;
    }
    if (S.reqConfirm === r.id) {
      const box = el('div', { class: 'confirm' }, [el('p', { text: manage ? 'Cut this line?' : 'Take this off the list?' })]);
      if (manage) box.append(el('input', { type: 'text', class: 'cut-why', maxlength: '200', 'aria-label': 'Reason', placeholder: tr('Reason'), autocomplete: 'off' }));
      box.append(
        el('button', { type: 'button', class: 'btn danger', 'data-req': 'cut-yes', 'data-id': r.id, text: manage ? 'Cut' : 'Take off' }),
        el('button', { type: 'button', class: 'btn', 'data-req': 'cut-no', 'data-id': r.id, text: 'Keep it' }));
      row.append(box);
      return row;
    }
    const act = el('div', { class: 'req-act' });
    if (manage && r.status === 'open') act.append(reqBtn('order', r.id, 'Order', 'issue'));
    if (canReceive(r)) act.append(reqBtn('receive', r.id, 'Receive', 'issue'));
    if (canIssue(r)) act.append(reqBtn('issue', r.id, 'Issue', 'issue'));
    if (manage) {
      if (r.status === 'open') {
        act.append(reqBtn('edit', r.id, 'Change', 'quiet'), reqBtn('cut', r.id, 'Cut', 'quiet'));
      } else if (r.status === 'ordered') {
        act.append(reqBtn('order', r.id, 'Change', 'quiet'), reqBtn('reopen', r.id, 'Not ordered', 'quiet'), reqBtn('cut', r.id, 'Cut', 'quiet'));
      } else if (r.status !== 'filled') {
        act.append(reqBtn('reopen', r.id, 'Reopen', 'quiet'));
      }
    } else if (mine && can('req_make') && r.status === 'open') {
      act.append(reqBtn('edit', r.id, 'Edit', 'quiet'), reqBtn('cut', r.id, 'Take off', 'quiet'));
    }
    // An admin can take any line out, whatever became of it, for when it was entered by mistake.
    if (isAdmin()) act.append(reqBtn('del', r.id, 'Delete', 'quiet'));
    row.append(act);
    return row;
  }
  // Lines in the order they were sent. What was parted from a line, because some of it was issued or came in, stays beside it.
  function byLine(a, b) { return collator.compare(a.splitFrom || a.id, b.splitFrom || b.id) || collator.compare(a.id, b.id); }
  function byNeeded(a, b) { return (a.needed || '').localeCompare(b.needed || '') || num(a.at) - num(b.at) || byLine(a, b); }
  // How the lines are grouped: by list (as they were sent), by material (what to buy), or by the date they are needed.
  function reqGroup() {
    if (S.reqGroup) return S.reqGroup;
    const k = kept('mm-req-group');
    return k === 'date' || k === 'material' ? k : 'list';
  }
  // The amounts in a set of lines, added up unit by unit.
  function sumOf(lines) {
    const by = new Map();
    for (const r of lines) by.set(r.unit || '', round4((by.get(r.unit || '') || 0) + num(r.qty)));
    return Array.from(by, e => fmt(e[1]) + (e[0] ? ' ' + tr(e[0]) : '')).join(' + ');
  }
  function listHead(l, rows) {
    const mine = !!S.me && l.by === S.me.id, open = rows.filter(r => r.status === 'open');
    const bits = [trf('Needed {0}', fmtLongDay(l.needed)), trf('Sent {0}', fmtStamp(l.at)), trf(rows.length === 1 ? '{0} line' : '{0} lines', fmt(rows.length))];
    const head = el('div', { class: 'req-list', role: 'listitem' }, [
      el('div', { class: 'req-main' }, [el('strong', { text: l.byName || '' }), el('span', { text: bits.join(' · ') }), l.note ? el('span', { text: l.note }) : null])
    ]);
    const side = el('div', { class: 'req-act' });
    if (l.wait) side.append(el('span', { class: 'pill s-wait', text: 'Waiting to send' }));
    // The person's own list can be emailed again while lines still wait, as a draft in their mail app.
    const draft = mine && open.length ? draftLink(l, open) : '';
    if (draft) side.append(el('a', { class: 'btn small quiet', href: draft, text: 'Email' }));
    const sent = !l.wait && !tempId(l.id) && rows.some(r => !tempId(r.id));
    // whoever orders puts its waiting lines on order together, with one PO and date
    const waiting = can('req_manage') ? open.filter(r => !tempId(r.id)) : [];
    if (waiting.length > 1) side.append(el('button', { type: 'button', class: 'btn small issue', 'data-req': 'order-all', 'data-ids': waiting.map(r => r.id).join(','), text: 'Order all' }));
    // everything on it that came, or that the yard can give, goes on the one window
    for (const [go, text, some] of [['list-recv', 'Receive all', rows.filter(canReceive)], ['list-issue', 'Issue all', rows.filter(canIssue)]]) {
      if (some.length > 1) side.append(el('button', { type: 'button', class: 'btn small issue', 'data-req': go, 'data-ids': some.map(r => r.id).join(','), text: text }));
    }
    if (isAdmin() && sent && S.reqDelete !== 'list:' + l.id) {
      side.append(el('button', { type: 'button', class: 'btn small quiet', 'data-req': 'list-del', 'data-list': l.id, text: 'Delete list' }));
    }
    head.append(side);
    if (isAdmin() && sent && S.reqDelete === 'list:' + l.id) {
      head.append(el('div', { class: 'confirm' }, [
        el('p', { text: 'Delete this list?' }),
        el('button', { type: 'button', class: 'btn danger', 'data-req': 'list-del-yes', 'data-list': l.id, text: 'Delete' }),
        el('button', { type: 'button', class: 'btn', 'data-req': 'list-del-no', 'data-list': l.id, text: 'Keep it' })
      ]));
    }
    return head;
  }
  function renderRequests() {
    const t = today(), end = addDays(t, 13), group = reqGroup();
    const all = reqsSeen();
    // Next 2 weeks: everything needed from today through 13 days out, plus anything overdue that is still waiting, on order, or
    // in the yard for the crew.
    const ranged = S.reqRange === 'all' ? all : all.filter(r => r.needed <= end && (r.needed >= t || isDue(r)));
    const counts = { all: 0, open: 0, ordered: 0, received: 0 };
    for (const r of ranged) {
      if (r.status === 'cancelled') continue;
      counts.all++;
      if (isLive(r)) counts[r.status]++; else counts.received++;
    }
    for (const k of Object.keys(counts)) $('#rn-' + k).textContent = fmt(counts[k]);
    for (const b of document.querySelectorAll('#req-tiles .tile')) b.setAttribute('aria-pressed', String(b.dataset.k === S.reqStatus));
    $('#req-range').value = S.reqRange;
    $('#req-group').value = group;
    $('#btn-request').hidden = !can('req_make');
    $('#req-export').hidden = !can('req');
    // Someone is typing why a line is cut: the list is left alone until they are done.
    if (document.activeElement && document.activeElement.classList.contains('cut-why') && $('#reqs').contains(document.activeElement)) return;

    const shown = S.reqStatus === 'all' ? ranged
      : S.reqStatus === 'received' ? ranged.filter(r => r.status === 'received' || r.status === 'filled')
        : ranged.filter(r => r.status === S.reqStatus);
    const kids = [];
    let left = S.reqCap, over = 0;       // a long screen is built a part at a time
    const put = (r, o) => { if (left > 0) { left--; kids.push(reqEl(r, o)); } else over++; };
    if (group === 'list') {
      const by = new Map();
      for (const r of shown) { const k = r.listId || ''; if (by.has(k)) by.get(k).push(r); else by.set(k, [r]); }
      const lists = [];
      for (const [id, rows] of by) {
        if (!id) continue;
        const r0 = rows[0];
        lists.push({ l: S.lists.get(id) || { id: id, by: r0.by, byName: r0.byName, at: r0.at, needed: r0.needed, note: '' }, rows: rows, live: rows.some(isDue) });
      }
      // lists with something still to do first, soonest needed on top; finished ones after, newest first
      lists.sort((a, b) => (Number(b.live) - Number(a.live)) ||
        (a.live ? (a.l.needed || '').localeCompare(b.l.needed || '') || num(a.l.at) - num(b.l.at) : num(b.l.at) - num(a.l.at)));
      for (const g of lists) {
        if (left <= 0) { over += g.rows.length; continue; }
        kids.push(listHead(g.l, g.rows));
        g.rows.sort(byLine);
        for (const r of g.rows) put(r, {});
      }
      const single = (by.get('') || []).sort(byNeeded);
      if (single.length && left > 0 && lists.length) kids.push(el('h3', { class: 'req-day', text: 'Single requests' }));
      for (const r of single) put(r, { dated: true, by: true });
    } else if (group === 'material') {
      const by = new Map();
      for (const r of shown) {
        const k = thingKeys(r)[0] || r.id;
        if (by.has(k)) by.get(k).push(r); else by.set(k, [r]);
      }
      const groups = Array.from(by.values(), rows => ({ rows: rows, live: rows.some(isDue) }));
      groups.sort((a, b) => (Number(b.live) - Number(a.live)) || collator.compare(a.rows[0].name || '', b.rows[0].name || ''));
      for (const g of groups) {
        if (left <= 0) { over += g.rows.length; continue; }
        const open = g.rows.filter(r => r.status === 'open'), on = g.rows.filter(r => r.status === 'ordered'), r0 = g.rows[0];
        const it = r0.kind === 'equipment' ? null : (r0.itemId && S.items.get(r0.itemId)) || itemByName(r0.name);
        const bits = [];
        if (open.length) bits.push(trf(open.length === 1 ? 'Not ordered: {0} on {1} line' : 'Not ordered: {0} on {1} lines', sumOf(open), fmt(open.length)));
        if (on.length) bits.push(trf('On order: {0}', sumOf(on)));
        if (it) bits.push(haveText(it));
        const head = el('div', { class: 'req-list', role: 'listitem' }, [
          el('div', { class: 'req-main' }, [el('strong', { text: r0.name || '' }), bits.length ? el('span', { text: bits.join(' · ') }) : null])
        ]);
        const ids = open.filter(r => !tempId(r.id)).map(r => r.id);
        if (can('req_manage') && ids.length > 1) {
          head.append(el('div', { class: 'req-act' }, el('button', { type: 'button', class: 'btn small issue', 'data-req': 'order-all', 'data-ids': ids.join(','), text: 'Order all' })));
        }
        kids.push(head);
        g.rows.sort(byNeeded);
        for (const r of g.rows) put(r, { dated: true, by: true });
      }
    } else {
      const late = [], upcoming = [], earlier = [];
      for (const r of shown) {
        if (r.needed >= t) upcoming.push(r);
        else if (isDue(r)) late.push(r);
        else earlier.push(r);
      }
      late.sort(byNeeded); upcoming.sort(byNeeded); earlier.sort((a, b) => byNeeded(b, a));
      if (late.length) kids.push(el('h3', { class: 'req-day late', text: 'Past due' }));
      for (const r of late) put(r, { dated: true, by: true });
      let day = '';
      for (const r of upcoming) {
        if (r.needed !== day && left > 0) {
          day = r.needed;
          kids.push(el('h3', { class: 'req-day', text: day === t ? trf('Today, {0}', fmtLongDay(day)) : fmtLongDay(day) }));
        }
        put(r, { by: true });
      }
      if (earlier.length && left > 0) kids.push(el('h3', { class: 'req-day', text: 'Earlier' }));
      for (const r of earlier) put(r, { dated: true, by: true });
    }
    if (!S.itemsSeen) kids.push(el('div', { class: 'empty' }, el('strong', { text: 'Loading requests' })));
    else if (!kids.length) kids.push(el('div', { class: 'empty' }, el('strong', { text: all.length ? 'No requests match' : 'No requests yet' })));
    $('#reqs').replaceChildren(...kids);
    $('#req-more').hidden = !over;
    // Older ones stay on the server. They are offered when all dates are on screen.
    $('#req-older').hidden = !S.itemsSeen || S.reqRange !== 'all' || over > 0 || !!OLDER.end.requests;
    const total = all.filter(r => r.status !== 'cancelled').length, seen = shown.filter(r => r.status !== 'cancelled').length;
    let txt = '';
    if (S.itemsSeen && total) {
      txt = seen === total
        ? trf(total === 1 ? '{0} request.' : '{0} requests.', fmt(total))
        : trf('Showing {0} of {1} requests.', fmt(seen), fmt(total));
    }
    $('#req-count').textContent = txt;
  }
  // Reads a page of older rows from the server: lines settled long ago, deliveries, or activity.
  async function loadOlder(what, btn) {
    if (btn.disabled) return;
    const mine = S.token;
    btn.disabled = true;
    try {
      if (!OLDER.edge) OLDER.edge = {};
      if (OLDER.edge[what] == null) {
        OLDER.edge[what] = what === 'log' ? (BASE.log.length ? num(BASE.log[BASE.log.length - 1].at) + 1 : Date.now())
          : Date.now() - (what === 'requests' ? OLD_REQ_DAYS : OLD_DELIV_DAYS) * 864e5;
        OLDER.got = OLDER.got || {};
        OLDER.got[what] = 0;
      }
      const out = await call('mm_range', { p_what: what, p_before: OLDER.edge[what], p_from: null, p_limit: 200, p_offset: OLDER.got[what] });
      if (S.token !== mine) return;
      const rows = Array.isArray(out.rows) ? out.rows : [];
      OLDER.got[what] += rows.length;
      if (what === 'log') { const have = new Set(OLDER.log.map(e => e.id)); OLDER.log = OLDER.log.concat(rows.filter(e => !have.has(e.id))); }
      else for (const r of rows) OLDER[what].set(r.id, r);
      for (const l of out.lists || []) OLDER.lists.set(l.id, l);
      if (!out.more) OLDER.end[what] = true;
      if (what === 'requests') S.reqCap += rows.length;
      rebuild();
      schedule();
      if (!rows.length) toast('Nothing older.');
    } catch (e) {
      toast(explain(e));
    } finally {
      btn.disabled = false;
    }
  }
  $('#req-tiles').addEventListener('click', ev => {
    const b = ev.target.closest('.tile');
    if (!b) return;
    S.reqStatus = b.dataset.k;
    S.reqCap = 150;
    schedule();
  });
  $('#req-range').addEventListener('change', ev => { S.reqRange = ev.target.value === 'all' ? 'all' : '14'; S.reqCap = 150; schedule(); });
  $('#req-group').addEventListener('change', ev => {
    const v = ev.target.value;
    S.reqGroup = v === 'date' || v === 'material' ? v : 'list';
    keep('mm-req-group', S.reqGroup);
    S.reqCap = 150;
    schedule();
  });
  $('#req-more').addEventListener('click', () => { S.reqCap += 300; schedule(); });
  $('#req-older').addEventListener('click', ev => loadOlder('requests', ev.currentTarget));
  $('#btn-request').addEventListener('click', () => openList(null));
  $('#btn-requests').addEventListener('click', () => setView('requests', true));

  /* ---------- the two-week look-ahead ---------- */

  // The look-ahead runs Monday to Saturday, two weeks at a time. From Thursday on it opens on the week ahead.
  const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function dateOf(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function mondayOf(iso) { return addDays(iso, -((dateOf(iso).getDay() + 6) % 7)); }
  function usualWeek() {
    const t = today(), d = (dateOf(t).getDay() + 6) % 7;     // 0 = Monday
    return addDays(mondayOf(t), d >= 3 ? 7 : 0);
  }
  function weekStart() { return /^\d{4}-\d{2}-\d{2}$/.test(S.reqWeek) ? S.reqWeek : usualWeek(); }
  // The week the crews are in, Monday to Saturday. On a Sunday that is the week ahead.
  function thisWeek() {
    const t = today();
    return addDays(mondayOf(t), dateOf(t).getDay() === 0 ? 7 : 0);
  }
  function shortDay(iso) { const d = dateOf(iso); return d.toLocaleDateString(locale(), { weekday: 'short' }) + ' ' + d.getDate(); }
  // The server asks for the same permission before it changes the look-ahead.
  function canPlan() { return can('plan_edit'); }
  function crewOf(week) {
    const p = S.plan.get(week), c = p && Array.isArray(p.crew) ? p.crew : [];
    return DAY_NAMES.map((n, i) => (typeof c[i] === 'string' ? c[i] : ''));
  }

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
  // What the yard issued on a request that was needed in a line's own week: it is with the crew, so it counts
  // toward the line. Known only to someone who sees every request.
  const HANDED = { gen: -1, by: new Map() };
  function handedFor(l, it) {
    if (!it || !can('req')) return 0;
    if (HANDED.gen !== S.gen) {
      const by = new Map();
      for (const r of S.requests.values()) {
        if (r.status !== 'filled' || !r.itemId) continue;
        const a = by.get(r.itemId);
        if (a) a.push(r); else by.set(r.itemId, [r]);
      }
      HANDED.gen = S.gen; HANDED.by = by;
    }
    const end = addDays(l.week, 6), uk = unitKind(it.unit);
    let n = 0;
    for (const r of HANDED.by.get(it.id) || []) if ((r.needed || '') >= l.week && (r.needed || '') <= end && unitKind(r.unit) === uk) n += num(r.qty);
    return round4(n);
  }
  // How far the yard, with what it already issued for the week, falls short of a line: 0 when it covers it,
  // null when the two cannot be compared.
  function shortBy(l, it) {
    if (!it) return null;
    const have = round4(avail(it) + handedFor(l, it));
    if (have <= 0) return l.qty == null ? 0 : num(l.qty);
    if (l.qty == null || unitKind(l.unit) !== unitKind(it.unit)) return null;
    return Math.max(round4(num(l.qty) - have), 0);
  }
  function isShort(l) { const it = lineItem(l); return !!it && (round4(avail(it) + handedFor(l, it)) <= 0 || shortBy(l, it) > 0); }
  // What is on order and what is asked for, for the thing a line names. Only for someone who sees every request.
  function lineOrders(l, it) {
    if (!can('req')) return null;
    const uk = unitKind(it ? it.unit : l.unit);
    let on = 0, asked = 0;
    for (const r of sameLive({ kind: l.kind, itemId: it ? it.id : '', name: it ? it.name : l.name }, null)) {
      if (unitKind(r.unit) !== uk) continue;
      if (r.status === 'ordered') on += Math.max(num(r.qty) - num(r.got), 0); else asked += num(r.qty);
    }
    return { on: round4(on), asked: round4(asked) };
  }
  // A line: its name and what the week needs. Tied to a yard material, it also says what the yard has.
  // Someone who plans presses the line to change it.
  function lineEl(l) {
    const main = el('span', { class: 'pline-main' }, el('strong', {}, document.createTextNode(l.name || '')));
    const it = lineItem(l), o = lineOrders(l, it), unit = it ? it.unit : l.unit, sub = [];
    const note = s => sub.push(el('span', { class: 'pline-yard num' }, document.createTextNode(s)));
    let short = false;
    if (it) {
      const handed = handedFor(l, it), have = round4(avail(it) + handed), gap = shortBy(l, it);
      note(trf('In the yard: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim());
      if (handed > 0) note(trf('Issued: {0}', actAmount(handed, unit)));
      short = have <= 0 || gap > 0;
    }
    if (o && o.on > 0) note(trf('On order: {0}', actAmount(o.on, unit)));
    if (o && o.asked > 0) note(trf('Requested: {0}', actAmount(o.asked, unit)));
    if (it && short) {
      const gap = shortBy(l, it);
      sub.push(gap > 0 && round4(avail(it) + handedFor(l, it)) > 0
        ? el('span', { class: 'pill out' }, document.createTextNode(trf('Short {0}', fmt(gap) + (l.unit ? ' ' + l.unit : ''))))
        : el('span', { class: 'pill out', text: 'Out of stock' }));
    }
    if (sub.length) main.append(el('span', { class: 'pline-sub' }, sub));
    const kids = [main, el('span', { class: 'pline-qty num' }, document.createTextNode(lineText(l)))];
    const cls = 'pline' + (short ? ' short' : '');
    return el('div', { role: 'listitem' }, canPlan() && !tempId(l.id)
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
  /* ---------- the look-ahead against the yard and the orders: what somebody has to do ----------
     For the weeks on the look-ahead, each thing is added up across its lines and set against what the yard has and
     what is requested or on order. Only for someone who sees the look-ahead, the yard and every request: with one of
     those missing the list would be wrong. */
  function canActions() { return can('plan') && can('inv') && can('req'); }
  // The groups in the order they are shown: what each is called, and whether it starts open.
  const ACT_GROUPS = [['order', 'To order', true], ['late', 'Late', true], ['wait', 'Requested, not ordered', true], ['loose', 'Not in the yard list', false], ['check', 'Cannot compare', false]];
  const ACT = { key: '', by: new Map(), shown: [] };
  function planActions(from, to) {
    if (!canActions()) { ACT.key = ''; ACT.by = new Map(); ACT.shown = []; return []; }
    const t = today();
    const key = [S.gen, t, S.me.id, S.me.role, (S.me.perms || []).join(',')].join('|');
    if (ACT.key !== key) { ACT.key = key; ACT.by = new Map(); }
    const slot = from + '|' + to, held = ACT.by.get(slot);
    if (held) return held;
    const end = addDays(to, 6);
    // what the weeks need, by thing: a yard material, or a name
    const groups = new Map();
    for (const l of S.lines.values()) {
      if (!l.week || l.week < from || l.week > to) continue;
      const eq = l.kind === 'equipment', name = up(l.name);
      const it = eq ? null : (l.itemId && S.items.get(l.itemId)) || itemByName(l.name);
      if (!it && !name) continue;
      const k = it ? 'i|' + it.id : (eq ? 'e|' : 'n|') + name;
      let g = groups.get(k);
      if (!g) { g = { key: k, eq: eq, it: it, name: it ? it.name || name : name, lines: [] }; groups.set(k, g); }
      g.lines.push(l);
    }
    // every request that was not cut, by what it is for
    const reqs = new Map();
    for (const r of reqsSeen()) {
      if (r.status === 'cancelled') continue;
      for (const k of thingKeys(r)) { const a = reqs.get(k); if (a) a.push(r); else reqs.set(k, [r]); }
    }
    const out = [];
    for (const g of groups.values()) {
      const unit = g.it ? g.it.unit || '' : (g.lines.find(l => l.unit) || {}).unit || '';
      const uk = unitKind(unit), weeks = new Map();
      let need = 0, blank = false, odd = false, first = '';
      for (const l of g.lines) {
        if (!first || l.week < first) first = l.week;
        if (l.qty == null) { blank = true; continue; }
        if (unitKind(l.unit) !== uk) { odd = true; continue; }
        need += num(l.qty);
        weeks.set(l.week, round4((weeks.get(l.week) || 0) + num(l.qty)));
      }
      need = round4(need);
      const seen = new Map();
      for (const k of g.it ? ['i|' + g.it.id, 'n|' + up(g.it.name)] : [g.key]) for (const r of reqs.get(k) || []) seen.set(r.id, r);
      // on order, asked for, and already with the crew: issued from the yard, or (for a thing the yard does not
      // keep) received, on a request that was needed in these weeks
      let on = 0, asked = 0, done = 0, live = 0, ordered = 0;
      const orders = [];
      for (const r of seen.values()) {
        const same = unitKind(r.unit) === uk, here = (r.needed || '') >= from && (r.needed || '') <= end;
        if (r.status === 'ordered') {
          const got = Math.min(num(r.got), num(r.qty)), left = round4(num(r.qty) - got);
          if (!g.it && same && here) done += got;
          if (left <= 0) continue;
          live++; ordered++;
          orders.push({ eta: r.eta || '', left: same ? left : 0 });
          if (same) on += left;
        } else if (r.status === 'open') {
          live++;
          if (same) asked += num(r.qty);
        } else if (same && here && (r.status === 'filled' || !g.it)) {
          done += r.status === 'received' && num(r.got) > 0 ? num(r.got) : num(r.qty);
        }
      }
      on = round4(on); asked = round4(asked); done = round4(done);
      const have = g.it ? avail(g.it) : 0, base = round4(have + done);
      const a = { key: g.key, eq: g.eq, tied: !!g.it, itemId: g.it ? g.it.id : '', name: g.name, unit: unit, week: first, need: need, have: g.it ? have : null, done: done, on: on, asked: asked, gap: 0, eta: '', state: '' };
      // an order is late when its day has passed, or it comes after the week that needs it has started
      const lateFor = w => orders.filter(o => o.eta && (o.eta < t || o.eta > w)).sort((x, y) => x.eta.localeCompare(y.eta))[0] || null;
      if (need > 0) {
        const short = round4(need - base);
        if (short > 0) {
          const ws = Array.from(weeks.keys()).sort();
          let cum = 0;
          for (const w of ws) { cum = round4(cum + weeks.get(w)); if (cum > base) { a.week = w; break; } }    // the week it runs out
          if (round4(short - on - asked) > 0) { a.state = g.it || live || done > 0 ? 'order' : 'loose'; a.gap = round4(short - on - asked); }
          else if (round4(short - on) > 0) { a.state = 'wait'; a.gap = round4(short - on); }
          else {
            // what is on order covers it: is it here in time?
            cum = 0;
            for (const w of ws) {
              cum = round4(cum + weeks.get(w));
              const lack = round4(cum - base);
              if (lack <= 0) continue;
              let timely = 0;
              for (const o of orders) if (!o.eta || (o.eta >= t && o.eta <= w)) timely += o.left;
              const bad = lateFor(w);
              if (bad && round4(lack - timely) > 0) { a.state = 'late'; a.eta = bad.eta; a.week = w; break; }
            }
          }
        }
      } else if (blank && base <= 0) {
        // no amount on the line: all that can be said is whether any is here, asked for or coming
        const bad = lateFor(first);
        if (!live) a.state = g.it ? 'order' : 'loose';
        else if (!ordered) a.state = 'wait';
        else if (bad) { a.state = 'late'; a.eta = bad.eta; }
      }
      if (!a.state && odd) a.state = 'check';
      if (a.state) out.push(a);
    }
    const rank = {};
    ACT_GROUPS.forEach((g, i) => { rank[g[0]] = i; });
    out.sort((x, y) => rank[x.state] - rank[y.state] || x.week.localeCompare(y.week) || collator.compare(x.name, y.name));
    ACT.by.set(slot, out);
    return out;
  }
  // How many of them are somebody's move. Counted on the look-ahead's own two weeks, whatever weeks are on screen, and on the
  // week the crews are in while it lasts (from Thursday on the look-ahead opens on the week ahead).
  function actionCount() {
    if (!canActions() || !S.itemsSeen) return 0;
    const w = usualWeek();
    return planActions(thisWeek(), addDays(w, 7)).filter(a => a.state === 'order' || a.state === 'late' || a.state === 'wait').length;
  }
  function actAmount(q, unit) { return fmt(q) + (unit ? ' ' + tr(unit) : ''); }
  // The line an action item puts on the list being built: the thing, and what is still short.
  function actLine(a) {
    return { kind: a.eq ? 'equipment' : 'material', name: a.name, qty: a.gap, unit: unitName(a.unit) || (a.eq ? 'EA' : unitFor(a.name)), itemId: a.itemId || '' };
  }
  function actOnList(a, lines) { const x = actLine(a); return lines.some(l => sameThing(l, x)); }
  // lines: what is on the list being built
  function actionEl(a, lines) {
    const bits = [trf('Week of {0}', fmtDay(a.week))];
    if (a.need > 0) bits.push(trf('Needs {0}', actAmount(a.need, a.unit)));
    if (a.have != null) bits.push(trf('In the yard: {0} {1}', fmt(a.have), tr(a.unit || '')).trim());
    if (a.done > 0) bits.push(trf(a.tied ? 'Issued: {0}' : 'Received: {0}', actAmount(a.done, a.unit)));
    if (a.on > 0) bits.push(trf('On order: {0}', actAmount(a.on, a.unit)));
    if (a.asked > 0) bits.push(trf('Requested: {0}', actAmount(a.asked, a.unit)));
    if (a.eta) bits.push(trf('Expected {0}', fmtDay(a.eta)));
    let pill, go = null;
    if (a.state === 'order') pill = a.gap > 0 ? el('span', { class: 'pill out' }, document.createTextNode(trf('Short {0}', actAmount(a.gap, a.unit)))) : el('span', { class: 'pill out', text: 'Out of stock' });
    else if (a.state === 'loose') pill = el('span', { class: 'pill s-open', text: 'Not requested' });
    else if (a.state === 'wait') pill = el('span', { class: 'pill s-open', text: 'Not ordered' });
    else if (a.state === 'late') pill = el('span', { class: 'pill out', text: a.eta < today() ? 'Past due' : 'Late' });
    else pill = el('span', { class: 'pill k-note', text: 'Counted differently' });
    if ((a.state === 'order' || a.state === 'loose') && can('req_make')) {
      // onto the one list, and off it again with the same button
      go = actOnList(a, lines)
        ? el('button', { type: 'button', class: 'btn small on', 'data-act-off': a.key, text: 'On list' })
        : el('button', { type: 'button', class: 'btn small', 'data-act-add': a.key, text: 'Add to list' });
    } else if (a.state === 'wait' || a.state === 'late') go = el('button', { type: 'button', class: 'btn small', 'data-act-open': a.state, text: 'Open' });
    const hot = a.state === 'order' || a.state === 'late' || a.state === 'wait';
    return el('div', { role: 'listitem' }, el('div', { class: 'pline' + (hot ? ' short' : '') }, [
      el('span', { class: 'pline-main' }, [
        el('strong', {}, document.createTextNode(a.name)),
        el('span', { class: 'pline-sub' }, [el('span', { class: 'pline-yard num' }, document.createTextNode(bits.join(' · '))), pill])
      ]),
      go ? el('span', { class: 'act-go' }, go) : null
    ]));
  }
  // The card above the weeks. Nothing is drawn when there is nothing to do.
  function actionsEl(list) {
    if (!list.length) return null;
    const hot = list.filter(a => a.state === 'order' || a.state === 'late' || a.state === 'wait').length;
    const mine = can('req_make'), lines = mine ? draftLines() : [];
    const card = el('section', { class: 'wk acts', id: 'plan-actions' }, el('div', { class: 'wk-head' }, [
      el('h3', { text: 'Action items' }),
      hot ? el('span', { class: 'badge bad num' }, document.createTextNode(fmt(hot))) : null,
      el('span', { class: 'spacer' }),
      // the list everything goes onto: opened once, to set the date and send
      lines.length ? el('button', { type: 'button', class: 'btn small', 'data-act-list': '1' }, document.createTextNode(trf('Material list ({0})', fmt(lines.length)))) : null
    ]));
    for (const g of ACT_GROUPS) {
      const rows = list.filter(a => a.state === g[0]);
      if (!rows.length) continue;
      const key = 'act|' + g[0], open = S.planOpen.has(key) !== g[2];      // pressing flips it from how it starts
      card.append(el('div', { class: 'wk-fold' }, [
        el('button', { type: 'button', class: 'wk-toggle', 'data-fold': key, 'aria-expanded': String(open) }, [
          el('span', { class: 'chev', 'aria-hidden': 'true' }),
          el('span', { class: 't', text: g[1] }),
          el('span', { class: 'n num' }, document.createTextNode(fmt(rows.length)))
        ]),
        mine && g[0] === 'order' && rows.some(a => a.gap > 0 && !actOnList(a, lines)) ? el('button', { type: 'button', class: 'btn small', 'data-act-all': '1', text: 'Add all' }) : null
      ]));
      if (open) card.append(el('div', { class: 'plines', role: 'list' }, rows.map(a => actionEl(a, lines))));
    }
    return card;
  }
  // Action items go straight onto the list being built, with what is still short. The list takes the earliest day
  // any of them is needed.
  function addActions(list) {
    if (!can('req_make') || !list.length) return;
    draftChange(d => {
      for (const a of list) {
        const x = actLine(a);
        if (!(x.qty > 0) || d.lines.some(l => sameThing(l, x))) continue;
        if (d.lines.length >= 200) { toast('A list holds 200 lines. Send this one and start another.'); break; }
        d.lines.push(x);
        const day = a.week > today() ? a.week : today();
        if (!d.needed || day < d.needed) d.needed = day;
      }
    });
  }
  function dropAction(a) {
    const x = actLine(a);
    draftChange(d => { d.lines = d.lines.filter(l => !sameThing(l, x)); });
  }
  // One with no amount on its look-ahead line: the list opens with it filled in, for the amount to be typed.
  function askAction(a) {
    if (!can('req_make')) return;
    openList({ name: a.name, unit: a.unit }).then(() => {
      if (!$('#dlg-list').open) return;
      if (a.eq) { setListKind('equipment'); unitReset($('#ls-unit'), a.unit, a.name, 'equipment'); }
      if (!$('#ls-needed').value) { $('#ls-needed').value = a.week > today() ? a.week : today(); keepDraft(); }
    });
  }
  function renderPlan() {
    const w1 = weekStart(), w2 = addDays(w1, 7);
    $('#week-range').textContent = fmtDay(w1) + ' – ' + fmtDay(addDays(w2, 5));
    // when the look-ahead opens on the week ahead, its action items still cover the rest of this week
    ACT.shown = S.itemsSeen ? planActions(w1 === usualWeek() && thisWeek() < w1 ? thisWeek() : w1, w2) : [];
    const kids = S.itemsSeen
      ? [actionsEl(ACT.shown), weekEl(w1, 1), weekEl(w2, 2)].filter(Boolean)
      : [el('div', { class: 'empty' }, el('strong', { text: 'Loading the look-ahead' }))];
    $('#plan-weeks').replaceChildren(...kids);
  }
  $('#week-prev').addEventListener('click', () => { S.reqWeek = addDays(weekStart(), -7); schedule(); });
  $('#week-next').addEventListener('click', () => { S.reqWeek = addDays(weekStart(), 7); schedule(); });

  $('#plan-weeks').addEventListener('click', ev => {
    const hit = sel => ev.target.closest(sel);
    let b = hit('[data-plan]');
    if (b) { openPlan(b.dataset.plan); return; }
    const actOf = key => ACT.shown.find(x => x.key === key);
    b = hit('[data-act-add]');
    if (b) { const a = actOf(b.dataset.actAdd); if (a) { if (a.gap > 0) addActions([a]); else askAction(a); } return; }
    b = hit('[data-act-off]');
    if (b) { const a = actOf(b.dataset.actOff); if (a) dropAction(a); return; }
    b = hit('[data-act-all]');
    if (b) { addActions(ACT.shown.filter(a => a.state === 'order')); return; }
    b = hit('[data-act-list]');
    if (b) { openList(null); return; }
    b = hit('[data-act-open]');
    if (b) {
      // to the lines themselves: the ones waiting to be ordered, or the ones on order
      S.reqStatus = b.dataset.actOpen === 'late' ? 'ordered' : 'open';
      S.reqRange = 'all'; S.reqGroup = 'material'; S.reqCap = 150;
      setView('requests', true);
      return;
    }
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
    if (b) { setLineKind(b.dataset.kind); lineUnit(); }
  });
  function openLine(id, week, kind) {
    if (!canPlan()) return;
    const l = id == null ? null : S.lines.get(id);
    if (id != null && (!l || tempId(id))) return;
    const w = l ? l.week : week;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(w || '')) return;
    L.id = l ? l.id : null;
    L.week = w;
    $('#line-heading').textContent = tr(l ? 'Edit line' : 'New line');
    $('#line-week').textContent = fmtDay(w) + ' – ' + fmtDay(addDays(w, 5));
    $('#ln-name').value = l ? (l.name || '') : '';
    $('#ln-qty').value = l && l.qty != null ? String(num(l.qty)) : '';
    unitReset($('#ln-unit'), l ? l.unit : '', l ? l.name : '', l ? l.kind : kind);
    const tied = l ? lineItem(l) : null;
    $('#ln-item').value = tied ? tied.name : '';
    L.auto = '';
    $('#line-delete').hidden = !l;
    $('#line-more').hidden = !!l;
    setLineKind(l ? l.kind : kind);
    showErr($('#line-err'), '');
    busy($('#line-form'), false);
    openDialog($('#dlg-line'));
    if (l && TOUCH.matches) $('#line-heading').focus(); else $('#ln-name').focus();
  }
  function lineUnit() {
    const name = $('#ln-name').value, it = L.kind !== 'equipment' && can('inv') ? itemByName(name) : null;
    unitAuto($('#ln-unit'), name, L.kind === 'equipment' ? null : it || catalogByName(name), L.kind);
    return it;
  }
  $('#ln-name').addEventListener('input', () => {
    const it = lineUnit();
    if (L.kind === 'equipment') return;
    // A name that is in the yard ties the line to that material, unless someone already picked another one.
    const box = $('#ln-item');
    if (can('inv') && (!box.value.trim() || up(box.value) === L.auto)) {
      box.value = it ? it.name : '';
      L.auto = it ? up(it.name) : '';
    }
  });
  $('#ln-item').addEventListener('input', () => {
    const it = itemByName($('#ln-item').value);
    if (it && it.unit && !$('#ln-unit').dataset.hand) setUnit($('#ln-unit'), it.unit);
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
      const out = await send('mm_plan_line_save', { p_id: L.id == null ? null : Number(L.id), p_data: data }, ['Look-ahead: {0}', name]);
      S.planOpen.add(L.week + '|' + L.kind);     // show the list the line went into
      toast(L.id == null ? 'Line added.' : 'Line saved.', out.queued);
      if (more && L.id == null) {
        again = true;
        $('#ln-name').value = ''; $('#ln-qty').value = ''; unitReset($('#ln-unit'), '', '', L.kind); $('#ln-item').value = ''; L.auto = '';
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
      const out = await send('mm_plan_line_delete', { p_id: Number(L.id) }, ['Look-ahead: {0}', tr('Line deleted.')]);
      closeDialog($('#dlg-line'));
      toast('Line deleted.', out.queued);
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
      const out = await send('mm_plan_save', {
        p_week: P.week,
        p_data: { work: clean($('#pl-work').value), crew: DAY_NAMES.map((n, i) => clean($('#pl-c' + i).value)) }
      }, ['Look-ahead: {0}', fmtDay(P.week)]);
      closeDialog($('#dlg-plan'));
      toast('Week saved.', out.queued);
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- changing one line ---------- */

  function updateReqStock() {
    const it = R.kind !== 'equipment' && can('inv') ? itemByName($('#rq-name').value) : null;
    const box = $('#rq-stock');
    box.hidden = !it;
    if (it) box.textContent = trf('In the yard now: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim();
    return it;
  }
  // A line is for material or for equipment. Only material is matched to the yard and the takeoff names.
  function setReqKind(kind) {
    R.kind = kind === 'equipment' ? 'equipment' : 'material';
    for (const b of $('#rq-kind').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === R.kind));
    $('#rq-name-label').textContent = tr(R.kind === 'equipment' ? 'Equipment' : 'Material');
    closePickers();
    updateReqStock();
  }
  $('#rq-kind').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-kind]');
    if (b) { setReqKind(b.dataset.kind); reqUnit(); }
  });
  // The person who asked may change their own waiting line. Someone who orders may change anyone's, and says why.
  function openReq(id) {
    const r = S.requests.get(id);
    if (!r || tempId(id) || r.status !== 'open') return;
    const mine = !!S.me && r.by === S.me.id;
    if (!(can('req_manage') || (mine && can('req_make')))) return;
    R.id = id; R.from = num(r.qty);
    $('#rq-name').value = r.name || '';
    $('#rq-qty').value = String(num(r.qty));
    unitReset($('#rq-unit'), r.unit, r.name, r.kind);
    $('#rq-needed').value = r.needed || '';
    $('#rq-note').value = r.note || '';
    $('#rq-why').value = '';
    $('#rq-why-wrap').hidden = mine;
    setReqKind(r.kind);
    showErr($('#req-err'), '');
    busy($('#req-form'), false);
    openDialog($('#dlg-req'));
    $('#rq-qty').focus();
  }
  function reqUnit() {
    const name = $('#rq-name').value, it = updateReqStock();
    unitAuto($('#rq-unit'), name, R.kind === 'equipment' ? null : it || catalogByName(name), R.kind);
  }
  $('#rq-name').addEventListener('input', reqUnit);
  $('#req-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#req-err');
    const name = up($('#rq-name').value), qty = parseQty($('#rq-qty').value), needed = $('#rq-needed').value;
    if (R.id == null) return;
    if (!name) { showErr(err, R.kind === 'equipment' ? 'Name the equipment you need.' : 'Name the material you need.'); $('#rq-name').focus(); return; }
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#rq-qty').focus(); return; }
    if (!dayOk(needed)) { showErr(err, 'Pick the date you need it by.'); $('#rq-needed').focus(); return; }
    const it = R.kind === 'equipment' ? null : itemByName(name);
    // qtyFrom: the amount the box started with. When some of it was issued meanwhile, what was added or taken off is what counts.
    const data = { kind: R.kind, itemId: it ? it.id : '', name: name, qty: qty, qtyFrom: R.from, unit: up($('#rq-unit').value), needed: needed, note: clean($('#rq-note').value) };
    if (!$('#rq-why-wrap').hidden) data.why = clean($('#rq-why').value);
    showErr(err, '');
    busy(form, true);
    try {
      const out = await send('mm_request_save', { p_id: Number(R.id), p_data: data }, ['Change {0}', name]);
      closeDialog($('#dlg-req'));
      toast('Request saved.', out.queued);
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- a material list: several lines, sent together ---------- */

  // The list being written. It is kept on the phone as it is typed, so closing the app does not lose it.
  const LM = { id: '', lines: [], kind: 'material' };
  function draftKey() { return 'draft|' + (S.me ? S.me.id : ''); }
  // It is also held here, so a page can show what is on it and add to it without opening its window.
  const DRAFT = { who: null, d: null, wait: null, busy: null };
  function noDraft() { return { id: '', needed: '', note: '', lines: [] }; }
  function cleanDraft(d) {
    if (!d || (d.id && S.lists.has(d.id))) return noDraft();       // nothing kept, or that one was sent
    const lines = Array.isArray(d.lines) ? d.lines.filter(x => x && typeof x.name === 'string' && num(x.qty) >= 0) : [];      // 0: its amount was cleared, the line stays
    return {
      id: typeof d.id === 'string' && d.id && lines.length ? d.id : '',
      needed: typeof d.needed === 'string' && d.needed >= today() ? d.needed : '',
      note: typeof d.note === 'string' ? d.note : '',
      lines: lines.map(x => ({ kind: x.kind === 'equipment' ? 'equipment' : 'material', name: up(x.name), qty: num(x.qty), unit: unitName(x.unit), itemId: x.itemId || '' }))
    };
  }
  async function getDraft() {
    const who = S.me ? S.me.id : '';
    if (DRAFT.who !== who || !DRAFT.d) {
      let d = null;
      try { d = STORE && who ? await STORE.get(draftKey()) : null; } catch (e) { d = null; }
      if ((S.me ? S.me.id : '') !== who) return noDraft();           // someone else signed in meanwhile
      DRAFT.who = who; DRAFT.d = cleanDraft(d);
    } else if (DRAFT.d.id && S.lists.has(DRAFT.d.id)) {
      DRAFT.d = noDraft();
    }
    return DRAFT.d;
  }
  function putDraft(d) {
    if (!S.me) return;
    DRAFT.who = S.me.id; DRAFT.d = d;
    if (STORE) (d.lines.length || d.note ? STORE.set(draftKey(), d) : STORE.del(draftKey())).catch(() => {});
    if (S.view === 'plan') schedule();
  }
  // What is on it now. The first look for a person reads it from the phone, then draws again.
  function draftLines() {
    const who = S.me ? S.me.id : '';
    if (!who) return [];
    if (DRAFT.who !== who || !DRAFT.d) {
      if (!DRAFT.wait) DRAFT.wait = getDraft().then(() => { DRAFT.wait = null; schedule(); }, () => { DRAFT.wait = null; });
      return [];
    }
    if (DRAFT.d.id && S.lists.has(DRAFT.d.id)) DRAFT.d = noDraft();
    return DRAFT.d.lines;
  }
  // A change made from outside its window, one at a time.
  function draftChange(fn) {
    const who = S.me ? S.me.id : '';
    DRAFT.busy = (DRAFT.busy || Promise.resolve()).then(async () => {
      const d = await getDraft();
      if (!who || !S.me || S.me.id !== who) return;
      const next = { id: d.id || uuid(), needed: d.needed, note: d.note, lines: d.lines.map(x => Object.assign({}, x)) };
      fn(next);
      putDraft(next);
    }).catch(() => {});
    return DRAFT.busy;
  }
  function keepDraft() {
    putDraft({ id: LM.id, needed: $('#ls-needed').value, note: $('#ls-note').value, lines: LM.lines.map(x => Object.assign({}, x)) });
  }
  function listStock() {
    const it = LM.kind !== 'equipment' && can('inv') ? itemByName($('#ls-name').value) : null;
    const box = $('#ls-stock');
    box.hidden = !it;
    if (it) box.textContent = trf('In the yard now: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim();
    return it;
  }
  function setListKind(kind) {
    LM.kind = kind === 'equipment' ? 'equipment' : 'material';
    for (const b of $('#ls-kind').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === LM.kind));
    $('#ls-name-label').textContent = tr(LM.kind === 'equipment' ? 'Equipment' : 'Material');
    closePickers();
    listStock();
  }
  function listBtn() { $('#list-save').textContent = LM.lines.length ? trf('Send list ({0})', fmt(LM.lines.length)) : tr('Send list'); }
  function renderList() {
    $('#ls-lines').replaceChildren(...LM.lines.map((x, i) => {
      const it = x.kind === 'equipment' || !can('inv') ? null : (x.itemId && S.items.get(x.itemId)) || itemByName(x.name);
      const same = sameLive(x, null);
      const main = el('div', { class: 'req-main' }, [el('strong', { text: x.name })]);
      if (x.kind === 'equipment') main.append(el('span', { text: 'Equipment' }));
      if (it) main.append(el('span', { text: trf('In the yard: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim() }));
      if (same.length) main.append(el('span', { class: 'req-same', text: sameText(same) }));
      return el('div', { class: 'ls-row', role: 'listitem' }, [
        main,
        el('input', { type: 'number', class: 'num ls-qty', inputmode: 'decimal', min: '0', step: 'any', value: x.qty > 0 ? String(x.qty) : '', 'data-i': i, 'aria-label': 'Quantity' }),
        el('span', { class: 'unit', text: x.unit || '' }),
        el('button', { type: 'button', class: 'btn small quiet x', 'data-del': i, 'aria-label': 'Remove', text: '×' })
      ]);
    }));
    listBtn();
  }
  function addListLine() {
    const err = $('#list-err');
    const name = up($('#ls-name').value), qty = parseQty($('#ls-qty').value), unit = up($('#ls-unit').value);
    if (!name) { showErr(err, LM.kind === 'equipment' ? 'Name the equipment you need.' : 'Name the material you need.'); $('#ls-name').focus(); return false; }
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#ls-qty').focus(); return false; }
    if (LM.lines.length >= 200) { showErr(err, 'A list holds 200 lines. Send this one and start another.'); return false; }
    const it = LM.kind === 'equipment' ? null : itemByName(name);
    const x = { kind: LM.kind, name: name, qty: qty, unit: unit, itemId: it ? it.id : '' };
    const twin = LM.lines.find(l => sameThing(l, x) && (l.unit || '') === unit);
    if (twin) twin.qty = round4(num(twin.qty) + qty); else LM.lines.push(x);
    showErr(err, '');
    $('#ls-name').value = ''; $('#ls-qty').value = ''; unitReset($('#ls-unit'), '', '', LM.kind);
    closePickers();
    listStock();
    renderList();
    keepDraft();
    $('#ls-name').focus();
    return true;
  }
  async function openList(item) {
    if (!can('req_make')) return;
    if (DRAFT.busy) await DRAFT.busy;           // a line on its way onto the list is on it before the window opens
    const d = await getDraft();
    LM.id = d.id || uuid();
    LM.lines = d.lines.map(x => Object.assign({}, x));
    $('#ls-needed').min = today();
    $('#ls-needed').value = d.needed >= today() ? d.needed : '';
    $('#ls-note').value = d.note;
    $('#ls-name').value = item ? (item.name || '') : '';
    $('#ls-qty').value = '';
    unitReset($('#ls-unit'), item ? item.unit : '', item ? item.name : '');
    setListKind('material');
    renderList();
    showErr($('#list-err'), '');
    busy($('#list-form'), false);
    openDialog($('#dlg-list'));
    if (item) $('#ls-qty').focus(); else if (TOUCH.matches && LM.lines.length) $('#list-heading').focus(); else $('#ls-name').focus();
  }
  $('#ls-kind').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-kind]');
    if (b) { setListKind(b.dataset.kind); listUnit(); }
  });
  function listUnit() {
    const name = $('#ls-name').value, it = listStock();
    unitAuto($('#ls-unit'), name, LM.kind === 'equipment' ? null : it || catalogByName(name), LM.kind);
  }
  $('#ls-name').addEventListener('input', listUnit);
  $('#ls-add').addEventListener('click', addListLine);
  // Enter in the entry boxes adds the line. It does not send the list.
  for (const id of ['#ls-name', '#ls-qty', '#ls-unit']) {
    $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.defaultPrevented) { ev.preventDefault(); addListLine(); } });
  }
  $('#ls-lines').addEventListener('input', ev => {
    const b = ev.target.closest('.ls-qty');
    if (!b) return;
    const x = LM.lines[Number(b.dataset.i)], q = parseQty(b.value);
    if (!x) return;
    x.qty = q > 0 ? q : 0;      // an emptied box or a 0 is not sent with the amount that was there before: Send list asks for it
    keepDraft();
  });
  $('#ls-lines').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.closest('.ls-qty')) ev.preventDefault(); });
  $('#ls-lines').addEventListener('click', ev => {
    const b = ev.target.closest('[data-del]');
    if (!b) return;
    LM.lines.splice(Number(b.dataset.del), 1);
    showErr($('#list-err'), '');
    renderList();
    keepDraft();
  });
  $('#ls-needed').addEventListener('change', keepDraft);
  $('#ls-note').addEventListener('input', keepDraft);
  $('#list-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#list-err');
    // something typed but not added yet goes on the list too
    if (up($('#ls-name').value) && !addListLine()) return;
    const needed = $('#ls-needed').value, note = clean($('#ls-note').value);
    if (!LM.lines.length) { showErr(err, 'Add at least one line.'); $('#ls-name').focus(); return; }
    const none = LM.lines.findIndex(x => !(num(x.qty) > 0));
    if (none >= 0) { showErr(err, 'Enter a quantity greater than zero.'); const box = $('#ls-lines .ls-qty[data-i="' + none + '"]'); if (box) box.focus(); return; }
    if (!dayOk(needed)) { showErr(err, 'Pick the date you need it by.'); $('#ls-needed').focus(); return; }
    // A line that is already asked for or on order still goes: it carries a note, and whoever orders decides about the double.
    showErr(err, '');
    busy(form, true);
    try {
      const lines = LM.lines.map(x => ({ kind: x.kind, name: x.name, qty: x.qty, unit: x.unit || '', itemId: x.itemId || '' }));
      // The email is written before the list is on the screen, so the list is not counted against itself.
      const href = draftLink({ id: LM.id, needed: needed, note: note, byName: S.me ? S.me.name : '' }, lines);
      const out = await send('mm_list_send', { p_id: LM.id, p_data: { needed: needed, note: note, at: Date.now(), lines: lines } },
        [lines.length === 1 ? 'Material list: {0} line' : 'Material list: {0} lines', String(lines.length)]);
      LM.lines = []; LM.id = '';
      putDraft(noDraft());
      closeDialog($('#dlg-list'));
      toast(out.queued ? 'List saved.' : 'List sent.', out.queued);
      openDraft(href);
    } catch (e) {
      showErr(err, explain(e));
    } finally {
      busy(form, false);
    }
  });

  /* ---------- what the people who order do with a line ---------- */

  function act(r, what, data, label, opId) {
    return send('mm_line_act', { p_id: Number(r.id), p_act: what, p_data: data || {} }, [label, r.name || ''], undefined, undefined, undefined, opId);
  }
  // What the window is for, in a line. What its lines share is said here once: the material, who asked, when it is needed.
  function orderSummary(rows) {
    const r = rows[0];
    if (rows.length === 1) return dots([r.name || '', amount(r), r.needed ? trf('Needed {0}', fmtDay(r.needed)) : '']);
    const bits = [];
    if (rows.every(x => sameThing(x, r))) bits.push(r.name || '', sumOf(rows));
    if (rows.every(x => x.by === r.by)) bits.push(r.byName || '');
    if (rows.every(x => x.needed === r.needed)) bits.push(trf('Needed {0}', fmtDay(r.needed)));
    bits.push(trf('{0} lines', fmt(rows.length)));
    return dots(bits);
  }
  // One line in the window, with how much of it goes on order now. Before it is ordered: is the same thing on order already,
  // a part of this very line included?
  // mixed: what differs between the lines, said on each (when it is needed, who asked); what they share is said above them.
  function orderRow(r, mixed) {
    const on = sameLive(r, null).filter(x => x.status === 'ordered' && O.ids.indexOf(x.id) < 0);
    const sub = dots([mixed.needed ? trf('Needed {0}', fmtDay(r.needed)) : '', mixed.by && can('req') ? trf('Requested by {0}', r.byName || '') : '']);
    return el('div', { class: 'ct-row', role: 'listitem' }, [
      el('div', { class: 'req-main' }, [
        el('strong', {}, document.createTextNode(r.name || '')),
        sub ? el('span', {}, document.createTextNode(sub)) : null,
        on.length ? el('span', { class: 'req-same' }, document.createTextNode(trf('Already ordered: {0}', on.map(x => amount(x) + (x.po ? ' (' + trf('PO {0}', x.po) + ')' : '')).join(', ')))) : null
      ]),
      el('input', { type: 'number', class: 'num rv-qty ct-qty or-qty', inputmode: 'decimal', min: '0', step: 'any', value: String(num(r.qty)), 'data-id': r.id, 'aria-label': 'Quantity' }),
      el('span', { class: 'unit', text: r.unit || '' })
    ]);
  }
  // What the window showed of a line, to tell later whether it changed: what goes on order, when it is needed, its PO and date.
  function orderLook(r) {
    return { status: r.status, qty: num(r.qty), name: r.name || '', unit: r.unit || '', needed: r.needed || '', po: r.po || '', eta: r.eta || '' };
  }
  function orderMoved(id) {
    const r = S.requests.get(id), w = O.was.get(id);
    if (!r || !w) return true;
    const n = orderLook(r);
    return Object.keys(w).some(k => n[k] !== w[k]);
  }
  // Lines not ordered yet are ordered, all of each or part of it. One line on order already has its PO and date changed.
  // again: the same window shown anew, on its lines as they are now (reorder). Otherwise it is a new window, and a try kept
  // from an earlier one is not sent: the same change made again is a new one.
  function openOrder(ids, again) {
    if (!again) O.tries.clear();
    const rows = ids.map(id => S.requests.get(id)).filter(r => r && !tempId(r.id) && isLive(r));
    if (!rows.length || !can('req_manage')) return;
    const change = rows.length === 1 && rows[0].status === 'ordered', list = change ? rows : rows.filter(r => r.status === 'open');
    if (!list.length) return;
    O.ids = list.map(r => r.id); O.change = change;
    O.was = new Map(list.map(x => [x.id, orderLook(x)]));
    const r = list[0], one = list.length === 1;
    $('#order-heading').textContent = tr(change ? 'On order' : 'Mark ordered');
    $('#order-save').textContent = tr(change ? 'Save' : 'Mark ordered');
    $('#order-item').textContent = orderSummary(list);
    $('#or-po').value = one ? r.po || '' : '';
    $('#or-eta').value = one ? r.eta || '' : '';
    O.po0 = $('#or-po').value; O.eta0 = $('#or-eta').value;
    const mixed = { needed: new Set(list.map(x => x.needed)).size > 1, by: new Set(list.map(x => x.by)).size > 1 };
    $('#or-lines').replaceChildren(...(change ? [] : list.map(x => orderRow(x, mixed))));
    showErr($('#order-err'), '');
    busy($('#order-form'), false);
    openDialog($('#dlg-order'));
    if (TOUCH.matches) $('#order-heading').focus(); else $('#or-po').focus();
  }
  // A line that went out leaves the window, so pressing again never sends it twice.
  function orderSent(id) {
    O.ids = O.ids.filter(x => x !== id);
    const box = $('#or-lines').querySelector('.or-qty[data-id="' + id + '"]'), row = box && box.closest('.ct-row');
    if (row) row.remove();
  }
  // The window again, on its lines as they are now: one dealt with since leaves it. Every box keeps what was typed in it,
  // emptied or not; one left at its line's whole amount shows the line's whole amount as it is now (an amount now over what its
  // line holds is stopped when it is sent). The PO and date keep what was typed; untouched, they show the line's as it is now.
  // The lines that changed are named, the first of them still in the window is chosen, and a press right away waits a moment,
  // so they are seen before anything goes. msg: what to say first. skip: the line it names, if any.
  function reorder(msg, skip) {
    const typed = new Map(Array.from($('#or-lines').querySelectorAll('.or-qty')).map(b => [b.dataset.id, b.value])), was = O.was;
    const moved = O.ids.filter(id => id !== skip && orderMoved(id));
    const names = moved.map(id => { const r = S.requests.get(id), w = was.get(id); return (r && r.name) || (w && w.name) || ''; }).filter(Boolean);
    if (moved.length) msg = (msg ? msg + ' ' : '') + (names.length ? trf('Changed meanwhile: {0}. Check the lines.', names.join(', ')) : tr('A line changed meanwhile. Check the lines.'));
    const po = $('#or-po').value, eta = $('#or-eta').value, po0 = O.po0, eta0 = O.eta0;
    const left = O.ids.filter(id => { const r = S.requests.get(id); return r && !tempId(r.id) && r.status === (O.change ? 'ordered' : 'open'); });
    if (!left.length) { closeDialog($('#dlg-order')); toast(msg); return; }
    openOrder(left, true);
    for (const b of $('#or-lines').querySelectorAll('.or-qty')) {
      const id = b.dataset.id, w = was.get(id);
      if (typed.has(id) && !(w && typed.get(id) === String(w.qty))) b.value = typed.get(id);
    }
    // a PO or date typed is kept over one the line was given meanwhile; that one is said, so it is not saved over unseen
    const po1 = O.po0, eta1 = O.eta0;
    if (po !== po0) $('#or-po').value = po;
    if (eta !== eta0) $('#or-eta').value = eta;
    const onLine = dots([po !== po0 && po1 !== po0 && po1 ? trf('PO {0}', po1) : '', eta !== eta0 && eta1 !== eta0 && eta1 ? trf('Expected {0}', fmtDay(eta1)) : '']);
    if (onLine) msg = (msg ? msg + ' ' : '') + trf('On the line now: {0}.', onLine);
    showErr($('#order-err'), msg);
    O.quiet = Date.now() + 800;
    const first = [skip].concat(moved).map(id => id && $('#or-lines').querySelector('.or-qty[data-id="' + id + '"]')).find(Boolean);
    if (first) { first.focus(); first.select(); }
  }
  stayWhile($('#dlg-order'), () => O.sending);
  $('#order-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (O.sending || Date.now() < O.quiet) return;
    const form = ev.currentTarget, err = $('#order-err'), eta = $('#or-eta').value, po = clean($('#or-po').value);
    // a date typed only in part reads as none: it is stopped, not taken for no date
    if (($('#or-eta').validity && $('#or-eta').validity.badInput) || (eta && !dayOk(eta))) { showErr(err, 'Pick the date it is expected.'); $('#or-eta').focus(); return; }
    // an amount that cannot be read stops it first, so it is never taken for a box that was emptied
    for (const box of $('#or-lines').querySelectorAll('.or-qty')) {
      const v = box.value.trim();
      if ((box.validity && box.validity.badInput) || (v !== '' && !(parseQty(v) >= 0))) { showErr(err, 'Enter an amount to order.'); box.focus(); return; }
    }
    // What goes for a line: what the window showed goes along too (the line's amount, name and unit, or for Change its PO and
    // date), so a line changed meanwhile is turned down, not ordered as it is now, and so is an order sent again under another
    // id after the first did go.
    const dataOf = (r, q) => O.change ? { po: po, eta: eta || null, change: true, poWas: O.po0, etaWas: O.eta0 }
      : { po: po, eta: eta || null, qty: q, name: r.name || '', unit: r.unit || '', lineQty: (O.was.get(r.id) || orderLook(r)).qty };
    const me = S.me ? S.me.id : '', typedOf = q => JSON.stringify(O.change ? [po, eta || null] : [po, eta || null, q]);
    const boxOf = id => $('#or-lines').querySelector('.or-qty[data-id="' + id + '"]');
    // the try of a line whose answer never came, if what is typed for it now is what was typed then
    const triedOf = (id, q) => { const t = O.tries.get(id); return t && t.who === me && t.typed === typedOf(q) ? t : null; };
    // The very change sent before with no answer goes again just as it was sent, under the same id, whatever the window shows
    // of its line now: the server answers with what it did then, or does it now after its own checks. So it never goes twice,
    // and a part of a line that did go is not stopped as more than the line now holds.
    const again = new Set(O.ids.filter(id => {
      const v = O.change ? '' : (boxOf(id) ? boxOf(id).value.trim() : '');
      return !!S.requests.get(id) && (O.change || v !== '') && !!triedOf(id, O.change ? null : parseQty(v));
    }));
    // dealt with, or changed, since the window showed it: nothing goes until the lines as they are now are seen
    if (O.ids.some(id => !again.has(id) && orderMoved(id))) { reorder(''); return; }
    // how much of each line goes on order now: an emptied box or a 0 leaves that line as it is
    const plan = [];
    for (const id of O.ids) {
      const r = S.requests.get(id);
      if (O.change) { plan.push([r, null]); continue; }
      const box = boxOf(id), v = box ? box.value.trim() : String(num(r.qty));
      if (box && box.validity && box.validity.badInput) { showErr(err, 'Enter an amount to order.'); box.focus(); return; }
      if (v === '') continue;
      const q = parseQty(v);
      if (!(q >= 0)) { showErr(err, 'Enter an amount to order.'); if (box) box.focus(); return; }
      if (q > num(r.qty) && !again.has(id)) { showErr(err, trf('Order up to {0}.', amount(r))); if (box) box.focus(); return; }
      if (q > 0) plan.push([r, q]);
    }
    if (!plan.length) { showErr(err, 'Enter an amount to order.'); const b = $('#or-lines').querySelector('.or-qty'); if (b) b.focus(); return; }
    showErr(err, '');
    O.sending = true;
    hold(form, true);
    let queued = false, done = 0;
    try {
      // The amount as the window showed it always goes along: the line may have changed by the time this reaches the server.
      for (const [r, q] of plan) {
        const t = again.has(r.id) ? triedOf(r.id, q) : null, data = t ? t.data : dataOf(r, q);
        let out;
        try {
          out = await act(r, 'order', data, O.change ? 'Change {0}' : 'Order {0}', t ? t.op : undefined);
        } catch (e) {
          // The phone could keep nothing of it and no answer came: it may have gone. Sent again just as it was, it goes under the
          // same id, so the server answers with what it did then and nothing is ordered twice. Any other answer is the server's,
          // which did nothing: the same change sent again is a new one.
          if (e && e.code === 'unavailable' && e.direct && e.opId) { O.tries.set(r.id, { who: me, typed: typedOf(q), data: data, op: e.opId }); syncNow(); }
          else O.tries.delete(r.id);
          throw e;
        }
        O.tries.delete(r.id);
        queued = queued || !!out.queued;
        orderSent(r.id);
        done++;
      }
      O.sending = false; hold(form, false);
      closeDialog($('#dlg-order'));
      toast(O.change ? 'Saved.' : 'Marked ordered.', queued);
    } catch (e) {
      // What went out before the line turned down has left the window. The lines are looked up again first (a few seconds at
      // most), so the window shows them as they are now: the line turned down, still there and changed, is shown again with
      // the others that changed; otherwise it is named, with why.
      if (e && e.code !== 'unavailable' && e.code !== 'auth') await Promise.race([syncNow(), new Promise(res => setTimeout(res, 4000))]);
      O.sending = false; hold(form, false);
      const r = plan[done] && plan[done][0], cur = r && S.requests.get(r.id);
      if (cur && cur.status === (O.change ? 'ordered' : 'open') && orderMoved(r.id)) reorder('');
      else reorder((r && r.name ? r.name + ': ' : '') + tr(O.change && e && e.code === 'changed' ? 'This line changed before the change went. Check it and save it again.' : explain(e)), r && r.id);
    }
  });
  // Enter in an amount goes on to the next line's. On the last one it marks them ordered.
  $('#or-lines').addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || !ev.target.closest('.or-qty')) return;
    ev.preventDefault();
    const all = Array.from($('#or-lines').querySelectorAll('.or-qty')), next = all[all.indexOf(ev.target) + 1];
    if (next) next.focus(); else if (!O.sending) $('#order-form').requestSubmit();
  });

  /* ---------- issuing: what goes out of the yard, to one person, as one list ---------- */

  // lines: what goes out, in the order it was added. A line may be for a request (req), which it then settles. auto: the app
  // put the request on it, because the person in "Issued to" is waiting for that material. A line that was picked from what was
  // requested keeps its request whoever is in "Issued to". ask: the request as it was when the line was added. left: where the
  // request counts in another unit, how much of it is still needed after this. bad: why the line was not taken.
  // whoAuto: the app filled in "Issued to". last: what the last issue said, for the next one to the same crew.
  // sending: it is on its way, and the window waits for the answer.
  const IS = { id: '', lines: [], panel: '', whoAuto: false, opening: false, sending: false, last: null, gen: -1, went: false };

  // The yard material a request is for.
  function yardItem(r) { return r.kind === 'equipment' ? null : (r.itemId && S.items.get(r.itemId)) || itemByName(r.name) || null; }
  // What came in for the crews and is still here, by material. It is theirs: the rest of the count is free for anyone.
  // Known from the waiting lines and from the requests this person sees.
  const HELD = { gen: -1, by: new Map() };
  function heldRows(id) {
    if (HELD.gen !== S.gen) {
      const by = new Map(), seen = new Set();
      const put = (r, item, qty) => {
        if (!(qty > 0) || seen.has(r.id)) return;
        seen.add(r.id);
        const row = { id: r.id, who: up(r.byName), unit: r.unit || '', qty: qty }, a = by.get(item);
        if (a) a.push(row); else by.set(item, [row]);
      };
      for (const r of S.toIssue) if (r.came) put(r, r.itemId, num(r.qty));
      for (const r of S.requests.values()) { const it = r.held ? yardItem(r) : null; if (it) put(r, it.id, issuable(r)); }
      HELD.gen = S.gen; HELD.by = by;
    }
    return HELD.by.get(id) || [];
  }
  // What the yard has that is not kept for someone else.
  function freeFor(it, who) {
    let n = avail(it);
    const me = up(who);
    for (const h of heldRows(it.id)) if (h.who !== me && sameUnit(h.unit, it.unit)) n -= h.qty;
    return Math.max(round4(n), 0);
  }
  // How much of the count came in for people other than this one, in words. but: requests that are not counted in it.
  function heldText(it, who, but) {
    const me = up(who);
    let n = 0;
    for (const h of heldRows(it.id)) if (h.who !== me && !(but && but.has(h.id)) && sameUnit(h.unit, it.unit)) n += h.qty;
    n = Math.min(round4(n), avail(it));
    return n > 0 ? trf('Held for others: {0}', actAmount(n, it.unit)) : '';
  }
  // How much the yard can give toward a waiting line. What came in for it is its own. 0 when there is none to give.
  function waitFree(r) {
    const it = S.items.get(r.itemId);
    return !it ? 0 : r.came ? avail(it) : freeFor(it, r.byName);
  }
  function mayIssue(r) { return can('inv_edit') && (can('req_manage') || (!!r.crew && can('req_issue'))); }
  // Whether a line on the Requests page can be received now: it is on order, and not all of it has come.
  function canReceive(r) { return can('recv') && r.status === 'ordered' && !tempId(r.id) && leftOf(r) > 0; }
  // Whether a line on the Requests page can be issued now: it is waiting, or it came in, and the yard has some for it.
  function canIssue(r) {
    if (tempId(r.id) || !mayIssue(r) || !(issuable(r) > 0)) return false;
    const it = yardItem(r);
    return !!it && waitFree({ itemId: it.id, came: r.status !== 'open', byName: r.byName }) > 0;
  }
  // A waiting line by its id: from what the crews are waiting for or, for whoever orders, from all the requests.
  function waiting(id) {
    const w = S.toIssue.find(r => r.id === id);
    if (w) return S.items.has(w.itemId) ? w : null;
    const r = S.requests.get(id);
    if (!r || tempId(id) || !mayIssue(r) || !(issuable(r) > 0)) return null;
    const it = yardItem(r);
    return it ? waitRow(r, it, S.lists) : null;
  }
  // Whether the request a line is for was ordered, issued or cut since. A crew's line is sent here only while the yard has some
  // of the material, so one that was not sent says nothing when the yard had none as far as the server knew. What this phone
  // counted in that the server does not have yet (a delivery still on its way) is not what the server went by.
  function askGone(l) {
    if (waiting(l.req)) return false;
    const r = S.requests.get(l.req);
    if (r && mayIssue(r)) return !(issuable(r) > 0);
    const it = BASE.items.get(l.itemId) || S.items.get(l.itemId);
    return !it || avail(it) > 0;
  }
  function bySoonest(a, b) { return (a.needed || '').localeCompare(b.needed || '') || num(a.id) - num(b.id); }

  function issueLine(it) { return { req: '', itemId: it.id, name: it.name || '', unit: it.unit || '', qty: null, left: null, auto: false, bad: '', ask: null }; }
  function setAsk(l, r, auto) {
    l.req = r.id; l.auto = !!auto; l.bad = '';
    l.ask = { qty: num(r.qty), unit: r.unit || '', byName: r.byName || '', needed: r.needed || '', came: !!r.came };
  }
  function dropAsk(l) { l.req = ''; l.auto = false; l.ask = null; l.left = null; }
  // What is still there for one more line: the count, less what the other lines take and what is kept for others. skip: the line itself.
  function roomFor(it, r, who, skip) {
    const here = new Set(IS.lines.map(l => l.req).filter(Boolean)), me = up(r ? r.byName : who);
    let n = avail(it);
    for (const l of IS.lines) if (l !== skip && l.itemId === it.id) n -= num(l.qty);
    if (!r || !r.came) for (const h of heldRows(it.id)) if (h.who !== me && !here.has(h.id) && sameUnit(h.unit, it.unit)) n -= h.qty;
    return Math.max(round4(n), 0);
  }
  // Counts the lines added by hand against what the person in "Issued to" is waiting for: what is needed first before the
  // rest, a line for each. Only the last takes more than was asked. Lines that were tied this way before start over, so a
  // change of name or amount is followed.
  function tieLines() {
    const who = up($('#is-who').value), once = [], plain = new Map(), out = [];
    const left = new Map(IS.lines.filter(l => l.auto && l.left != null).map(l => [l.req, l.left]));      // what was typed as still needed stays with its request
    for (const l of IS.lines) {
      if (l.auto) dropAsk(l);
      const twin = l.req ? null : plain.get(l.itemId);
      if (twin) { if (l.qty != null) twin.qty = round4(num(twin.qty) + l.qty); continue; }
      if (!l.req) plain.set(l.itemId, l);
      once.push(l);
    }
    const here = new Set(once.map(l => l.req).filter(Boolean));
    for (const l of once) {
      out.push(l);
      const it = l.req || !who ? null : S.items.get(l.itemId);
      const mine = it ? S.toIssue.filter(r => r.itemId === it.id && up(r.byName) === who && !here.has(r.id)).sort(bySoonest) : [];
      if (!mine.length) continue;
      const alike = mine.filter(r => sameUnit(r.unit, it.unit)), use = alike.length ? alike : mine.slice(0, 1);
      let cur = l, rest = l.qty;
      for (let i = 0; i < use.length; i++) {
        const r = use[i];
        setAsk(cur, r, true);
        if (left.has(r.id)) cur.left = left.get(r.id);
        here.add(r.id);
        if (rest == null || i === use.length - 1 || rest <= num(r.qty)) { cur.qty = rest; break; }
        cur.qty = num(r.qty);
        rest = round4(rest - num(r.qty));
        cur = issueLine(it);
        out.push(cur);
      }
    }
    IS.lines = out;
  }
  // Puts requested lines on the list, each with what the yard has for it. The first one fills in who it goes to.
  function addAsked(rows) {
    for (const r of rows) {
      const it = S.items.get(r.itemId);
      if (!it || IS.lines.some(l => l.req === r.id) || IS.lines.length >= 200) continue;
      const room = roomFor(it, r, '', null), same = sameUnit(r.unit, it.unit);
      if (rows.length > 1 && same && !(room > 0)) continue;      // the lines before it take all the yard has
      const box = $('#is-who');
      if ((!box.value.trim() || IS.whoAuto) && !IS.lines.some(l => l.req && !l.auto)) { box.value = r.byName || ''; IS.whoAuto = true; }
      const l = issueLine(it);
      setAsk(l, r, false);
      l.qty = same && room > 0 ? Math.min(num(r.qty), room) : null;
      IS.lines.push(l);
    }
    tieLines();
  }
  // A material added by hand goes onto the line it already has, unless that line is for somebody else.
  function handLine(it) {
    const who = up($('#is-who').value);
    return IS.lines.find(l => l.itemId === it.id && (!l.req || up(l.ask && l.ask.byName) === who)) || null;
  }

  function issuePanel() {
    $('#is-entry').hidden = IS.panel !== 'add';
    $('#is-asked').hidden = IS.panel !== 'asked';
    $('#is-open-add').setAttribute('aria-expanded', String(IS.panel === 'add'));
    $('#is-open-asked').setAttribute('aria-expanded', String(IS.panel === 'asked'));
  }
  function haveText(it) { return trf('In the yard: {0} {1}', fmt(avail(it)), tr(it.unit || '')).trim(); }
  function dots(bits) { return bits.filter(Boolean).join(' · '); }
  function renderIssue() {
    $('#is-out').replaceChildren(...IS.lines.map((l, i) => {
      const it = S.items.get(l.itemId), r = l.req ? waiting(l.req) : null;
      if (it) { l.name = it.name || ''; l.unit = it.unit || ''; }
      // ordered, issued or cut while it was on this list: the line stands by itself
      if (l.req && !r && askGone(l)) { dropAsk(l); l.bad = 'This line was already ordered, issued or cut.'; }
      if (r) setAskNow(l, r);
      const a = l.ask, odd = !!a && !sameUnit(a.unit, l.unit);
      return el('div', { class: 'ls-row', role: 'listitem' }, [
        el('strong', { class: 'rv-name' }, document.createTextNode(l.name)),
        el('input', { type: 'number', class: 'num rv-qty', inputmode: 'decimal', min: '0', step: 'any', value: l.qty == null ? '' : String(l.qty), 'data-i': i, 'aria-label': 'Quantity' }),
        el('span', { class: 'unit', text: l.unit }),
        el('button', { type: 'button', class: 'btn small quiet x', 'data-del': i, 'aria-label': 'Remove', text: '×' }),
        el('div', { class: 'req-main rv-more' }, [
          a ? el('span', {}, [el('span', { class: 'pill ' + (a.came ? 's-received' : 's-open') + ' rv-tag', text: a.came ? 'Came in' : 'Requested' }),
            document.createTextNode(dots([actAmount(a.qty, a.unit), a.byName, a.needed ? trf('Needed {0}', fmtDay(a.needed)) : '']))]) : null,
          it ? el('span', { 'data-rec': i }, document.createTextNode(whereText(it, l))) : null,
          odd ? el('label', { class: 'rv-left' }, [document.createTextNode(tr('Still needed')),
            el('input', { type: 'number', class: 'num rv-qty', inputmode: 'decimal', min: '0', step: 'any', value: l.left == null ? '' : String(l.left), 'data-left': i }),
            el('span', { class: 'unit', text: a.unit })]) : null,
          l.bad ? el('span', { class: 'rv-bad', text: l.bad }) : null])
      ]);
    }));
    renderAsked();
    issuePanel();
    issueFoot();
    IS.gen = S.gen;
  }
  // What the yard has for a line: the count, how much of it came in for other people, and where it is.
  function whereText(it, l) {
    const here = new Set(IS.lines.map(x => x.req).filter(Boolean));
    return dots([haveText(it), heldText(it, l.ask ? l.ask.byName : $('#is-who').value, here), it.section ? trf('Section: {0}', it.section) : '']);
  }
  function setAskNow(l, r) { const auto = l.auto, bad = l.bad; setAsk(l, r, auto); l.bad = bad; }
  // Something is on it: it can be started over, and Issue says how many lines go out.
  function issueFoot() {
    $('#is-save').textContent = IS.lines.length ? trf('Issue ({0})', fmt(IS.lines.length)) : tr('Issue');
    $('#is-over').hidden = !(IS.lines.length || $('#is-note').value.trim() || ($('#is-who').value.trim() && !IS.whoAuto));
    if ($('#is-over').hidden) $('#is-clear').hidden = true;
  }
  // What was requested and the yard can give, that is not on the list yet: by person and list, whoever is in "Issued to" first.
  function askedRows() {
    const words = $('#is-find').value.trim().toLowerCase().split(/\s+/).filter(Boolean), here = new Set(IS.lines.map(l => l.req).filter(Boolean)), who = up($('#is-who').value);
    const all = [];
    for (const r of S.toIssue) {
      const it = here.has(r.id) ? null : S.items.get(r.itemId);
      const room = it ? roomFor(it, r, '', null) : 0;
      if (room > 0) all.push({ r: r, it: it, room: room });
    }
    const rows = words.length ? all.filter(x => { const t = ((x.r.name || '') + ' ' + (x.r.byName || '') + ' ' + (x.r.where || '')).toLowerCase(); return words.every(w => t.includes(w)); }) : all;
    const groups = new Map();
    for (const x of rows) {
      const k = x.r.by + '|' + (x.r.list || x.r.needed);
      let g = groups.get(k);
      if (!g) { g = { key: k, byName: x.r.byName || '', needed: x.r.needed || '', where: x.r.where || '', rows: [] }; groups.set(k, g); }
      g.rows.push(x);
    }
    const first = g => Number(!!who && up(g.byName) === who);
    const out = Array.from(groups.values()).sort((a, b) => first(b) - first(a) || a.needed.localeCompare(b.needed) || collator.compare(a.byName, b.byName));
    for (const g of out) g.rows.sort((a, b) => num(a.r.id) - num(b.r.id));
    return { all: all.length, n: rows.length, groups: out };
  }
  const ASK_MAX = 80;
  function renderAsked() {
    const found = askedRows(), open = $('#is-open-asked'), kids = [];
    let left = ASK_MAX;
    for (const g of found.groups) {
      if (left <= 0) break;
      const rows = g.rows.slice(0, left);
      left -= rows.length;
      kids.push(el('div', { class: 'is-head', role: 'listitem' }, [
        el('div', { class: 'req-main' }, [el('strong', {}, document.createTextNode(g.byName)), el('span', {}, document.createTextNode(dots([g.needed ? trf('Needed {0}', fmtLongDay(g.needed)) : '', g.where])))]),
        g.rows.length > 1 ? el('button', { type: 'button', class: 'btn small', 'data-all': g.rows.map(x => x.r.id).join(','), text: 'Add all' }) : null
      ]));
      for (const x of rows) {
        kids.push(el('div', { class: 'rv-pick', role: 'listitem' }, [
          el('div', { class: 'req-main' }, [el('strong', {}, document.createTextNode(x.r.name || '')),
            el('span', {}, [x.r.came ? el('span', { class: 'pill s-received rv-tag', text: 'Came in' }) : null,
              document.createTextNode(dots([actAmount(num(x.r.qty), x.r.unit), x.r.came ? '' : haveText(x.it), x.r.note]))])]),
          el('button', { type: 'button', class: 'btn small', 'data-add': x.r.id, text: 'Add' })
        ]));
      }
    }
    $('#is-lines').replaceChildren(...kids);
    $('#is-none').hidden = kids.length > 0;
    $('#is-none').textContent = tr('Nothing requested matches');
    $('#is-more').hidden = found.n <= ASK_MAX;
    $('#is-more').textContent = trf('{0} more', fmt(found.n - ASK_MAX));
    open.hidden = found.all === 0;
    open.textContent = trf('Requested ({0})', fmt(found.all));
    if (open.hidden && IS.panel === 'asked') IS.panel = '';
  }
  // While it is open, the counts and what was requested follow what the server sends. The boxes someone may be typing in are left alone.
  function issueLive() {
    if (IS.gen === S.gen) return;
    IS.gen = S.gen;
    for (const n of $('#is-out').querySelectorAll('[data-rec]')) {
      const l = IS.lines[Number(n.dataset.rec)], it = l ? S.items.get(l.itemId) : null, t = it ? whereText(it, l) : '';
      if (it && n.textContent !== t) n.textContent = t;
    }
    renderAsked();
    issuePanel();
  }
  // A line that goes onto the list moves everything below it down. The window is moved along, so the next one is where the finger is.
  function holdStill(node, work) {
    const box = node.closest('dialog'), at = node.getBoundingClientRect().top;
    work();
    if (box && !node.hidden) box.scrollTop += node.getBoundingClientRect().top - at;
  }

  // The issue being written is kept on the phone, so closing the window does not lose it.
  function issueKey() { return 'issue|' + (S.me ? S.me.id : ''); }
  function keepIssue() {
    if (!STORE || !S.me || !IS.id) return;
    const day = $('#is-day').value;
    const d = { id: IS.id, who: IS.whoAuto && !IS.lines.length ? '' : $('#is-who').value, whoAuto: IS.whoAuto, day: day === today() ? '' : day, at: today(), area: $('#is-area').value, cost: $('#is-cost').value,
      note: $('#is-note').value, lines: IS.lines, went: IS.went };
    (d.lines.length || d.who.trim() || d.note.trim() ? STORE.set(issueKey(), d) : STORE.del(issueKey())).catch(() => {});
  }
  function keptIssue(d) {
    const str = (v, n) => (typeof v === 'string' ? v : '').slice(0, n), amt = v => (v == null || !(num(v) > 0) ? null : round4(num(v)));
    return (Array.isArray(d.lines) ? d.lines.slice(0, 200) : []).filter(x => x && typeof x.itemId === 'string' && x.itemId).map(x => ({
      req: str(x.req, 30), itemId: x.itemId, name: str(x.name, 140), unit: str(x.unit, 20), qty: amt(x.qty), left: amt(x.left), auto: x.auto === true, bad: '',
      ask: x.req && x.ask ? { qty: num(x.ask.qty), unit: str(x.ask.unit, 20), byName: str(x.ask.byName, 80), needed: str(x.ask.needed, 10), came: x.ask.came === true } : null
    }));
  }
  function issueNow() { return IS.last && Date.now() - IS.last.at < 10 * 60000 ? IS.last : null; }
  // Starts empty, but for who, where and what it is charged to when something was issued a moment ago.
  function freshIssue() {
    const again = issueNow();
    IS.id = uuid(); IS.lines = []; IS.panel = ''; IS.whoAuto = !!again; IS.went = false;
    $('#is-who').value = again ? again.who : '';
    $('#is-day').value = today();
    $('#is-note').value = ''; $('#is-find').value = '';
    $('#is-area').value = again ? again.area : ''; $('#is-cost').value = again ? again.cost : '';
    if ($('#is-area').selectedIndex < 0) $('#is-area').value = '';
    if ($('#is-cost').selectedIndex < 0) $('#is-cost').value = '';
    clearIssueEntry();
  }
  function clearIssueEntry() { $('#is-name').value = ''; $('#is-qty').value = ''; issueUnit(); closePickers(); }
  function issueUnit() {
    const it = itemByName($('#is-name').value);
    $('#is-qty-label').textContent = it && it.unit ? trf('Quantity ({0})', tr(it.unit)) : tr('Quantity');
  }
  // Whether an issue or a delivery with this number went out, or waits to. The window it was written in can be open again
  // after that: it keeps the number and can not be sent again (went), so nothing is recorded twice. Start over begins a new one.
  function wentOut(id) {
    return S.log.some(e => e.issue === id) || S.deliveries.has(id)
      || OUT.ops.concat(OUT.sent).some(o => (o.fn === 'mm_issue_save' || o.fn === 'mm_delivery_save') && o.args && o.args.p_id === id);
  }
  function issueAgain() {
    IS.went = true;
    renderIssue();
    keepIssue();
    showErr($('#issue-err'), 'It was already sent.');
  }

  // add: { item } puts that material on it, { reqs } those requested lines. Anything else just opens it.
  async function openIssue(add) {
    if (!can('inv_edit') || IS.opening || $('#dlg-issue').open) return;
    IS.opening = true;
    const uid = S.me.id;
    let d = null;
    try { d = STORE ? await STORE.get(issueKey()) : null; } catch (e) { d = null; }
    IS.opening = false;
    if (!S.me || S.me.id !== uid) return;
    if (d && (typeof d.id !== 'string' || !d.id || (wentOut(d.id) && d.went !== true))) d = null;
    // what went out already is not where something new goes: a material or a request brought along starts a new one
    if (d && d.went === true && add && (add.item || Array.isArray(add.reqs))) d = null;
    const areas = siteList('areas'), costs = siteList('costs');
    $('#is-area-wrap').hidden = !areas.length;
    $('#is-cost-wrap').hidden = !costs.length;
    fillSelect($('#is-area'), [['', '']].concat(areas.map(a => [a, a])), '');
    fillSelect($('#is-cost'), [['', '']].concat(costs.map(a => [a, a])), '');
    freshIssue();
    if (d) {
      const str = v => (typeof v === 'string' ? v : '');
      IS.id = d.id; IS.lines = keptIssue(d); IS.went = d.went === true;
      if (str(d.who)) { $('#is-who').value = d.who; IS.whoAuto = d.whoAuto === true; }
      if (dayOk(d.day)) $('#is-day').value = d.day;
      $('#is-note').value = str(d.note);
      if (areas.indexOf(d.area) >= 0) $('#is-area').value = d.area;
      if (costs.indexOf(d.cost) >= 0) $('#is-cost').value = d.cost;
    }
    let at = null;
    const it = add && add.item ? S.items.get(add.item) : null;
    if (it) {
      at = handLine(it);
      if (!at) { at = issueLine(it); IS.lines.push(at); }
    } else if (add && Array.isArray(add.reqs)) {
      addAsked(add.reqs.map(waiting).filter(Boolean).sort(bySoonest));
    }
    tieLines();
    showErr($('#issue-err'), IS.went ? 'It was already sent.' : '');
    hold($('#issue-form'), false);
    fillWho();
    renderIssue();
    if (add) keepIssue();
    openDialog($('#dlg-issue'));
    const box = it ? amountBox(it.id) : null;
    if (box) { box.focus(); box.select(); } else $('#issue-heading').focus();
  }
  // The amount box of a material's line, the one still empty first.
  function amountBox(itemId) {
    const at = IS.lines.map((l, i) => i).filter(i => IS.lines[i].itemId === itemId);
    const i = at.find(k => IS.lines[k].qty == null);
    return at.length ? $('#is-out .rv-qty[data-i="' + (i == null ? at[0] : i) + '"]') : null;
  }
  // A line added by hand: only what the yard keeps can go out of it.
  function addIssueLine() {
    const err = $('#issue-err'), name = up($('#is-name').value), qty = parseQty($('#is-qty').value), it = itemByName(name);
    if (!name) { showErr(err, 'Name the material.'); $('#is-name').focus(); return false; }
    if (!it) { showErr(err, 'This material is not in the yard list.'); $('#is-name').focus(); return false; }
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#is-qty').focus(); return false; }
    const cur = handLine(it);
    if (cur) { cur.qty = round4(num(cur.qty) + qty); cur.bad = ''; }
    else { const l = issueLine(it); l.qty = qty; IS.lines.push(l); }
    tieLines();
    showErr(err, '');
    clearIssueEntry();
    holdStill($('#is-entry'), renderIssue);
    keepIssue();
    return true;
  }
  $('#btn-issue').addEventListener('click', () => openIssue());
  $('#is-open-add').addEventListener('click', () => {
    IS.panel = IS.panel === 'add' ? '' : 'add';
    issuePanel();
    if (IS.panel === 'add') $('#is-name').focus();
  });
  $('#is-open-asked').addEventListener('click', () => { IS.panel = IS.panel === 'asked' ? '' : 'asked'; issuePanel(); });
  $('#is-find').addEventListener('input', () => { renderAsked(); issuePanel(); });
  $('#is-name').addEventListener('input', issueUnit);
  $('#is-add').addEventListener('click', () => { if (addIssueLine()) $('#is-name').focus(); });
  for (const id of ['#is-name', '#is-qty']) {
    $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.defaultPrevented) { ev.preventDefault(); if (addIssueLine()) $('#is-name').focus(); } });
  }
  for (const id of ['#is-who', '#is-find', '#is-note', '#is-day', '#is-out']) $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault(); });
  $('#is-who').addEventListener('input', () => { IS.whoAuto = false; tieLines(); renderIssue(); keepIssue(); });
  for (const id of ['#is-day', '#is-note', '#is-area', '#is-cost']) $(id).addEventListener('input', () => { issueFoot(); keepIssue(); });
  $('#is-lines').addEventListener('click', ev => {
    const b = ev.target.closest('[data-add], [data-all]');
    if (!b) return;
    const ids = b.dataset.add ? [b.dataset.add] : b.dataset.all.split(',');
    addAsked(ids.map(waiting).filter(Boolean));
    showErr($('#issue-err'), '');
    holdStill($('#is-asked'), renderIssue);
    keepIssue();
  });
  $('#is-out').addEventListener('click', ev => {
    const b = ev.target.closest('[data-del]');
    if (!b) return;
    IS.lines.splice(Number(b.dataset.del), 1);
    if (!IS.lines.length && IS.whoAuto && !issueNow()) { $('#is-who').value = ''; IS.whoAuto = false; }
    renderIssue();
    keepIssue();
  });
  // Nothing is drawn again while an amount is typed. What was wrong with the line goes once it is changed.
  $('#is-out').addEventListener('input', ev => {
    const b = ev.target.closest('.rv-qty'), l = b ? IS.lines[Number(b.dataset.i == null ? b.dataset.left : b.dataset.i)] : null;
    if (!l) return;
    const q = parseQty(b.value), bad = b.closest('.ls-row').querySelector('.rv-bad');
    if (b.dataset.i == null) l.left = q > 0 ? q : null; else l.qty = q > 0 ? q : null;
    l.bad = '';
    if (bad) bad.remove();
    keepIssue();
  });
  $('#is-over').addEventListener('click', () => { $('#is-clear').hidden = false; $('#is-clear-no').focus(); });
  $('#is-clear-no').addEventListener('click', () => { $('#is-clear').hidden = true; });
  $('#is-clear-yes').addEventListener('click', () => {
    IS.last = null;
    freshIssue();
    $('#is-clear').hidden = true;
    showErr($('#issue-err'), '');
    renderIssue();
    keepIssue();
    $('#issue-heading').focus();
  });
  // Says what is wrong under the lines it is about, and goes to the first of them.
  function issueBad(msg) {
    renderIssue();
    showErr($('#issue-err'), msg);
    const i = IS.lines.findIndex(l => l.bad), box = i < 0 ? null : $('#is-out .rv-qty[data-i="' + i + '"]');
    if (box) box.focus();
  }
  function onRecord(n, unit) { return trf('Only {0} {1} on record.', fmt(n), tr(unit || '')); }
  stayWhile($('#dlg-issue'), () => IS.sending);
  $('#issue-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#issue-err');
    if (IS.sending) return;
    if (IS.went || (IS.id && wentOut(IS.id))) { issueAgain(); return; }      // it went out already: nothing goes twice
    if (IS.panel === 'add' && up($('#is-name').value) && !addIssueLine()) return;      // something typed and not added yet goes too
    const who = clean($('#is-who').value), day = $('#is-day').value;
    const area = $('#is-area-wrap').hidden ? '' : $('#is-area').value, cost = $('#is-cost-wrap').hidden ? '' : $('#is-cost').value;
    if (!who) { showErr(err, 'Enter who took it.'); $('#is-who').focus(); return; }
    if (!IS.lines.length) { showErr(err, 'Add what goes out.'); $('#is-open-add').focus(); return; }
    const none = IS.lines.findIndex(l => !(num(l.qty) > 0));
    if (none >= 0) { showErr(err, trf('Enter how much of {0} goes out.', IS.lines[none].name)); const box = $('#is-out .rv-qty[data-i="' + none + '"]'); if (box) box.focus(); return; }
    // dealt with since it was put here, taken off the yard's list, or more than the count: the line says so and nothing goes out
    const sum = new Map();
    let msg = '';
    for (const l of IS.lines) { l.bad = ''; sum.set(l.itemId, round4((sum.get(l.itemId) || 0) + num(l.qty))); }
    for (const l of IS.lines) {
      const it = S.items.get(l.itemId);
      if (!it) { l.bad = 'This material was removed from the inventory.'; msg = msg || l.bad; }
      else if (sum.get(l.itemId) > avail(it)) { l.bad = onRecord(avail(it), it.unit); msg = 'Not enough on record. Receive material or correct the count first.'; }
      else if (l.req && askGone(l)) { dropAsk(l); l.bad = 'This line was already ordered, issued or cut.'; msg = msg || l.bad; }
    }
    if (msg) { issueBad(msg); keepIssue(); return; }
    if (!dayOk(day)) { showErr(err, 'Pick the date this happened.'); $('#is-day').focus(); return; }
    if (!$('#is-area-wrap').hidden && !area) { showErr(err, 'Pick the building or area.'); $('#is-area').focus(); return; }
    if (!$('#is-cost-wrap').hidden && !cost) { showErr(err, 'Pick the cost code.'); $('#is-cost').focus(); return; }
    const seen = new Set(IS.lines.map(l => l.req).filter(Boolean));
    tieLines();      // with the amounts as they are now
    // a request that nobody has seen on this list yet is not settled by it: it is shown first
    const more = IS.lines.findIndex(l => l.req && !seen.has(l.req));
    if (more >= 0) {
      renderIssue();
      keepIssue();
      showErr(err, 'Another request for this was added. Check the lines.');
      $('#is-out').children[more].scrollIntoView({ block: 'center' });
      return;
    }
    if (IS.lines.length > 200) { renderIssue(); showErr(err, 'A list holds 200 lines. Send this one and start another.'); return; }
    const lines = IS.lines.map(l => {
      const x = { itemId: l.itemId, name: l.name, qty: l.qty };
      if (l.req) { x.requestId = l.req; if (l.ask && !sameUnit(l.ask.unit, l.unit)) x.left = num(l.left); }
      return x;
    });
    const id = IS.id, one = IS.lines.length === 1 ? IS.lines[0] : null, n = String(lines.length);
    const label = one ? ['Issue {0} {1} of {2}', fmt(one.qty), one.unit, one.name] : ['Issue to {0}: {1} lines', who, n];
    const said = one ? trf('Issued {0} {1} of {2}.', fmt(one.qty), tr(one.unit), one.name) : trf('Issued {0} lines to {1}.', n, who);
    // The answer is for this window only while the same issue is on it: the person may have been signed out meanwhile.
    const back = () => { if (IS.id !== id) return false; IS.sending = false; hold(form, false); return true; };
    showErr(err, '');
    IS.sending = true;
    hold(form, true);
    try {
      // at: when it was issued, which the server goes by if this waits on the phone for service
      const out = await send('mm_issue_save', { p_id: id, p_data: { day: day, who: who, area: area, cost: cost, note: clean($('#is-note').value), lines: lines, at: Date.now() } }, label, null, { live: true });
      if (!back()) return;
      if (out.again) { openDialog($('#dlg-issue')); issueAgain(); return; }
      IS.last = { who: who, area: area, cost: cost, at: Date.now() };
      IS.id = ''; IS.lines = []; IS.panel = '';
      if (STORE) STORE.del(issueKey()).catch(() => {});
      closeDialog($('#dlg-issue'));
      toast(said, out.queued);
    } catch (e) {
      if (!back()) return;
      openDialog($('#dlg-issue'));
      const info = e.info || {};
      if (e.code === 'short' || e.code === 'taken' || e.code === 'gone') {
        for (const s of Array.isArray(info.short) ? info.short : []) for (const l of IS.lines) if (l.itemId === s.itemId) l.bad = onRecord(num(s.on), s.unit);
        for (const id of Array.isArray(info.taken) ? info.taken : []) for (const l of IS.lines) if (l.req === String(id)) { dropAsk(l); l.bad = 'This line was already ordered, issued or cut.'; }
        for (const i of Array.isArray(info.gone) ? info.gone : []) if (IS.lines[i]) IS.lines[i].bad = 'This material was removed from the inventory.';
        issueBad(e.code === 'gone' ? 'This material was removed from the inventory.' : explain({ code: e.code }));
        keepIssue();
        syncNow();
      } else showErr(err, explain(e));
    }
  });

  // Admin: takes out a request line, a whole list or a delivery that was entered by mistake. The server keeps the
  // rows, marked. It needs service: a delete is not something to leave waiting on a phone.
  async function adminDelete(what, id) {
    await call('mm_delete', { p_what: what, p_id: String(id) });
    if (what === 'delivery') OLDER.deliveries.delete(id);
    else if (what === 'request') OLDER.requests.delete(id);
    else for (const [k, r] of Array.from(OLDER.requests)) if (r.listId === id) OLDER.requests.delete(k);
    rebuild();
    await syncNow();
  }
  $('#reqs').addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || !ev.target.classList.contains('cut-why')) return;
    ev.preventDefault();
    const b = ev.target.closest('.confirm').querySelector('[data-req="cut-yes"]');
    if (b) b.click();
  });
  $('#reqs').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-req]');
    if (!b || b.disabled) return;
    const what = b.dataset.req;
    const ids = String(b.dataset.ids || '').split(',');
    if (what === 'order-all') { openOrder(ids); return; }
    if (what === 'list-issue') { openIssue({ reqs: ids }); return; }
    if (what === 'list-recv') { openRecv({ reqs: ids }); return; }
    if (what === 'list-del') { S.reqDelete = 'list:' + b.dataset.list; S.reqConfirm = null; schedule(); return; }
    if (what === 'list-del-no') { S.reqDelete = null; schedule(); return; }
    if (what === 'list-del-yes') {
      b.disabled = true;
      try {
        await adminDelete('list', b.dataset.list);
        S.reqDelete = null;
        toast('List deleted.');
      } catch (e) {
        b.disabled = false;
        toast(explain(e));
      }
      schedule();
      return;
    }
    const id = b.dataset.id, r = S.requests.get(id);
    if (!r) return;
    if (what === 'del') { S.reqDelete = id; S.reqConfirm = null; schedule(); return; }
    if (what === 'del-no') { S.reqDelete = null; schedule(); return; }
    if (what === 'edit') { openReq(id); return; }
    if (what === 'order') { openOrder([id]); return; }
    if (what === 'issue') { openIssue({ reqs: [id] }); return; }
    if (what === 'receive') { openRecv({ reqs: [id] }); return; }
    const why = b.closest('.req').querySelector('.cut-why');
    if (what === 'cut') { S.reqConfirm = id; S.reqDelete = null; schedule(); return; }
    if (what === 'cut-no') { if (why) why.blur(); S.reqConfirm = null; schedule(); return; }
    b.disabled = true;
    try {
      if (what === 'cut-yes') {
        const out = await act(r, 'cut', { why: why ? clean(why.value) : '' }, 'Cut {0}');
        if (why) why.blur();
        S.reqConfirm = null;
        toast(can('req_manage') ? 'Line cut.' : 'Taken off the list.', out.queued);
      } else if (what === 'reopen') {
        toast('Back to not ordered.', (await act(r, 'reopen', {}, 'Reopen {0}')).queued);
      } else if (what === 'del-yes') {
        await adminDelete('request', id);
        S.reqDelete = null;
        toast('Line deleted.');
      }
      schedule();
    } catch (e) {
      b.disabled = false;
      toast(explain(e));
    }
  });

  /* ---------- receiving a delivery: the paperwork and what came ---------- */

  // lines: what came, in the order it was added. A line counts against an ordered request (req) or stands alone.
  // qty is in the yard's unit, and null until it is typed. left: where the request counts in another unit, how much of it
  // is still to come after this.
  // printed is the line as the paperwork shows it, and read marks a line the reader put there, which the next
  // reading may change. auto: the amount is what is still owed on the order, which the app filled in: what the paperwork
  // says comes in its place. A line a person adds or changes is theirs, and the reader leaves it alone.
  // panel: which of the two ways to add a line is open, 'add' or 'order'. poAuto: the app filled in the PO.
  // picsOnly: the person said the pictures are saved without lines. sending: it is on its way, and the window waits for
  // the answer. shrinking: how many pickings of pictures are still being made ready.
  // form: the delivery form on screen, which keeps this while its number (id) changes after "It was already sent." (went).
  const RV = { id: '', form: '', pics: [], lines: [], kind: 'material', panel: '', poAuto: false, picsOnly: false, sending: false, shrinking: 0, went: false };
  // The reader is a small server piece beside the database (functions/mm-read-invoice). It is off until its key is
  // set there, so the app asks. What it said last is remembered, so the button is there at once the next time.
  const READ = { on: kept('mm-read') === '1', asked: 0, busy: false, id: '' };      // id: the delivery being read
  function b64Of(buf) {
    const u = new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function readerUrl() { return String(CFG.url || '').replace(/\/+$/, '') + '/functions/v1/mm-read-invoice'; }
  function showRead() {
    const b = $('#rv-read');
    b.hidden = !(READ.on && RV.pics.length > 0);
    b.disabled = READ.busy || RV.shrinking > 0;
    b.textContent = tr(READ.busy ? 'Reading' : 'Read invoice');
    // one filled button at a time on the way down the form: the picture, then the reading, then Save
    b.classList.toggle('primary', !RV.lines.some(l => l.printed));
    $('#rv-shoot').classList.toggle('primary', !RV.pics.length);
    // a delivery is not saved half read, or without a picture that is still being made ready
    const now = READ.busy && READ.id === RV.form;
    if (!RV.sending) $('#rv-save').disabled = now || RV.shrinking > 0;
    $('#rv-save').textContent = tr(now ? 'Reading' : 'Save delivery');
  }
  async function askReader() {
    if (typeof CFG.reader === 'function') { READ.on = true; return; }
    if (!CFG.url || typeof CFG.transport === 'function' || Date.now() - READ.asked < 10 * 60 * 1000) return;
    READ.asked = Date.now();
    try {
      const res = await fetch(readerUrl(), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
      const out = res.ok ? await res.json() : null;
      if (!res.ok && res.status !== 404) return;      // no answer worth keeping: what was known stands
      READ.on = !!(out && out.ready === true);
      keep('mm-read', READ.on ? '1' : '');
    } catch (e) {
      READ.asked = 0;
    }
  }
  // A section box on a line: shown for material that the yard does not hold yet, or holds with no section.
  function needsSection(kind, name, itemId) {
    if (kind === 'equipment') return false;
    const it = (itemId && S.items.get(itemId)) || itemByName(name || '');
    return !(it && it.section);
  }
  function secInput(key, value, hidden) {
    return el('input', { type: 'text', class: 'rv-sec', list: 'section-list', maxlength: '30', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
      'aria-label': 'Section', placeholder: tr('Section'), 'data-sec': key, value: value || '', hidden: !!hidden });
  }
  const PHOTOS = new Map();       // a picture's address in this page, by its id, for this visit
  function bytesOf(b64) {
    const s = atob(b64), u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  function forgetPhotos() {
    for (const u of PHOTOS.values()) URL.revokeObjectURL(u);
    PHOTOS.clear();
  }
  // A picture, from this phone if it is still waiting here, or from the server.
  async function photoUrl(id) {
    if (PHOTOS.has(id)) return PHOTOS.get(id);
    let blob = null;
    if (STORE) {
      try { const p = await STORE.pixGet(id); if (p) blob = new Blob([p.buf], { type: 'image/jpeg' }); } catch (e) { blob = null; }
    }
    if (!blob) blob = new Blob([bytesOf((await call('mm_photo_get', { p_id: id })).b64)], { type: 'image/jpeg' });
    if (PHOTOS.size > 80) forgetPhotos();
    const u = URL.createObjectURL(blob);
    PHOTOS.set(id, u);
    return u;
  }
  // A phone's picture is far bigger than paperwork needs. It is made smaller here, before it is kept or sent.
  async function shrink(file) {
    const src = await loadPicture(file);
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    let side = 1600, q = 0.72, blob = null, w = 0, h = 0;
    for (let i = 0; i < 4; i++) {
      const k = Math.min(1, side / Math.max(sw, sh));
      w = Math.max(1, Math.round(sw * k)); h = Math.max(1, Math.round(sh * k));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(src, 0, 0, w, h);
      blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
      c.width = 0; c.height = 0;
      if (blob && blob.size <= 700000) break;
      side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.08);
    }
    if (typeof src.close === 'function') src.close();
    if (!blob || blob.size > 950000) throw new Error('picture');
    return { id: uuid(), buf: await blob.arrayBuffer(), w: w, h: h, url: URL.createObjectURL(blob) };
  }
  function leftOf(r) { return Math.max(round4(num(r.qty) - num(r.got)), 0); }
  // What a line on order says about itself. Beside an On order tag the amount stands alone.
  function orderText(r, tagged) {
    const sub = [tagged ? amount(r) : trf('Ordered: {0}', amount(r)), r.po ? trf('PO {0}', r.po) : '', r.byName || ''];
    if (num(r.got) > 0) sub.push(trf('{0} of {1} received', fmt(r.got), fmt(r.qty)));
    return sub.filter(Boolean).join(' · ');
  }
  // The lines on order that are not on this delivery yet. The search narrows them, and the lines on this PO come first.
  function recvRows() {
    const q = $('#rv-find').value.trim().toLowerCase(), po = clean($('#rv-po').value).toLowerCase();
    const here = new Set(RV.lines.map(l => l.req).filter(Boolean));
    const all = Array.from(S.requests.values()).filter(r => r.status === 'ordered' && !tempId(r.id) && !here.has(r.id));
    const rows = q ? all.filter(r => ((r.name || '') + ' ' + (r.po || '') + ' ' + (r.byName || '')).toLowerCase().includes(q)) : all;
    const onPo = r => Number(!!po && (r.po || '').toLowerCase() === po);
    rows.sort((a, b) => (onPo(b) - onPo(a)) || collator.compare(a.name || '', b.name || ''));
    return { rows: rows, all: all.length };
  }
  // A line of what came. A material the yard does not list yet is added to it when the delivery is saved, and is named
  // here so it can be used at once. What the yard does list is counted in the yard's unit.
  function cameLine(req, kind, name, qty, unit, it) {
    const fresh = !it && kind !== 'equipment', cat = fresh ? catalogByName(name) : null;
    return { req: req, kind: kind, name: name, unit: (it && it.unit) || unit || '', itemId: it ? it.id : '', newItemId: fresh ? newItemId() : '',
      type: cat && cat.type ? cat.type : '', qty: qty, left: null, section: '', printed: '', check: false, read: false, auto: false };
  }
  // One that counts against an ordered request. The request's name goes with it, so what came is still counted if the
  // request is cut or issued before the delivery is saved. it: the yard material, for a request that names none.
  function orderLine(r, qty, it) { return cameLine(r.id, r.kind === 'equipment' ? 'equipment' : 'material', r.name || '', qty, r.unit, yardItem(r) || (r.kind === 'equipment' ? null : it)); }
  // One that stands alone.
  function looseLine(kind, name, qty, unit, it) { return cameLine('', kind, it ? it.name : name, qty, unit, it); }
  function onOrder(id) { const r = id && !tempId(id) ? S.requests.get(id) : null; return r && r.status === 'ordered' ? r : null; }
  // A line as it stands now. One on order shows the request as it is; once that is cut or issued, the line stands alone.
  // odd: ordered in one unit and counted in another, so the two amounts cannot be added up.
  function lineNow(l) {
    const r = onOrder(l.req), eq = (r || l).kind === 'equipment', name = r ? r.name || '' : l.name;
    const it = eq ? null : (r && r.itemId && S.items.get(r.itemId)) || (l.itemId && S.items.get(l.itemId)) || itemByName(name) || null;
    const unit = (it && it.unit) || (r ? r.unit : l.unit) || '';
    return { r: r, kind: eq ? 'equipment' : 'material', it: it, name: name, unit: unit, odd: !!r && !eq && !sameUnit(r.unit, unit) };
  }
  function thingOf(kind, it, name) { return kind + '|' + (it ? it.id : up(name)); }
  function lineThing(l) { const x = lineNow(l); return thingOf(x.kind, x.it, x.name); }
  // What is on order for a thing and not on the form yet, the soonest needed first: the lines on this PO when there are
  // any, otherwise all of them. One that counts in another unit comes up only when no other does.
  function ordersFor(kind, it, name, unit) {
    const n = up(name), po = up($('#rv-po').value), here = new Set(RV.lines.map(l => l.req).filter(Boolean));
    const all = Array.from(S.requests.values()).filter(r => r.status === 'ordered' && !tempId(r.id) && !here.has(r.id)
      && (r.kind === 'equipment') === (kind === 'equipment') && ((!!it && r.itemId === it.id) || up(r.name) === n));
    const on = po ? all.filter(r => up(r.po) === po) : [], found = on.length ? on : all, alike = found.filter(r => sameUnit(r.unit, unit));
    return (alike.length ? alike : found).sort(bySoonest);
  }
  // What came of one thing, as lines. It is counted against what is on order for it, a line for each order, and what is over
  // stands alone. A thing on one order only counts against that one whole. first: the orders it was read as.
  function cameLines(kind, it, name, unit, qty, first) {
    const orders = (first || []).concat(ordersFor(kind, it, name, unit).filter(r => !(first || []).includes(r)));
    if (!orders.length) return [looseLine(kind, name, qty, unit, it)];
    if (orders.length === 1 || !sameUnit(orders[0].unit, unit)) return [orderLine(orders[0], qty, it)];
    const out = [];
    let rest = qty;
    for (const r of orders) {
      const n = Math.min(rest, leftOf(r) || num(r.qty));
      out.push(orderLine(r, n, it));
      rest = round4(rest - n);
      if (rest <= 0) return out;
    }
    out.push(looseLine(kind, name, rest, unit, it));
    return out;
  }
  // A line from On order starts with what is still owed, unless it has to be counted in another unit.
  function owedLine(r) {
    const l = orderLine(r, leftOf(r) || num(r.qty), null);
    if (lineNow(l).odd) l.qty = null;
    l.auto = true;
    return l;
  }
  // Counted by now in another unit than the one its amount was typed in (the yard lists the material since): the amount is
  // emptied, to be counted again. Returns whether it was.
  function unitMoved(l) {
    const unit = lineNow(l).unit;
    if (!l.unit || !unit || sameUnit(l.unit, unit)) return false;
    l.unit = unit; l.qty = null; l.left = null;
    return true;
  }
  // A person put the amount there: it is theirs from now on.
  function byHand(l) { l.read = false; l.auto = false; l.check = false; }
  // What was typed, or asked for from a material: more of a thing that is on the form already goes onto the lines it has.
  function addCame(kind, it, name, unit, qty) {
    const key = thingOf(kind, it, name), same = RV.lines.filter(l => lineThing(l) === key);
    const blank = same.find(l => l.qty == null);
    if (blank) { blank.qty = qty; byHand(blank); return; }
    let rest = qty;
    const put = (l, n) => { if (!(n > 0)) return; l.qty = round4(l.qty + n); byHand(l); rest = round4(rest - n); };
    for (const l of same) { const x = lineNow(l); if (x.r && !x.odd) put(l, Math.min(rest, Math.max(round4(leftOf(x.r) - l.qty), 0))); }
    if (!(rest > 0)) return;
    const more = ordersFor(kind, it, name, unit);
    if (same.length && !more.length) { put(same.find(l => !lineNow(l).r) || same[same.length - 1], rest); return; }
    RV.lines.push(...cameLines(kind, it, name, unit, rest));
  }
  // Before it is saved: what stands alone and is on order by now counts against the orders. Returns whether any did.
  function settleLines() {
    let any = false;
    for (let i = 0; i < RV.lines.length; i++) {
      const l = RV.lines[i], x = lineNow(l);
      if (x.r || l.req) continue;
      const out = cameLines(x.kind, x.it, x.name, x.unit, l.qty);
      if (!out[0].req || lineNow(out[0]).odd) continue;
      out[0].section = l.section; out[0].printed = l.printed;
      const over = out[out.length - 1];
      if (!over.req) { over.section = l.section; over.newItemId = l.newItemId; }
      RV.lines.splice(i, 1, ...out);
      i += out.length - 1;
      any = true;
    }
    return any;
  }
  // The PO fills in by itself when everything that counts against an order is on the same one.
  function fillPo() {
    const box = $('#rv-po');
    if (box.value.trim() && !RV.poAuto) return;
    const pos = new Set(RV.lines.map(l => onOrder(l.req)).filter(Boolean).map(r => clean(r.po)).filter(Boolean));
    box.value = pos.size === 1 ? Array.from(pos)[0] : '';
    RV.poAuto = pos.size === 1;
  }
  // A delivery that was saved already: the same invoice number from the same vendor, or on the same PO.
  function showTwin() {
    const flat = s => flatWord(up(s)), inv = flat($('#rv-invoice').value), vendor = flat($('#rv-vendor').value), po = flat($('#rv-po').value);
    const d = !inv ? null : Array.from(S.deliveries.values()).filter(x => x.id !== RV.id && flat(x.invoice) === inv
      && ((!vendor && !po) || (!!vendor && flat(x.vendor) === vendor) || (!!po && flat(x.po) === po))).sort((a, b) => num(b.at) - num(a.at))[0] || null;
    const box = $('#rv-dup');
    box.hidden = !d;
    if (d) {
      box.replaceChildren(el('span', { class: 'pill out', text: 'Already received' }), el('span', {}, document.createTextNode(dots([fmtStamp(d.at), d.signedBy || d.byName || '']))));
    } else box.replaceChildren();
  }
  // Something is on it: it can be started over.
  function recvFoot() {
    const any = RV.lines.length || RV.pics.length || (!RV.poAuto && $('#rv-po').value.trim()) || ['#rv-vendor', '#rv-invoice', '#rv-note'].some(id => $(id).value.trim());
    $('#rv-over').hidden = !any;
    if (!any) $('#rv-clear').hidden = true;
    if (RV.lines.length || !RV.pics.length) $('#rv-ask').hidden = true;
  }
  // The lines changed: what follows from them is brought up to date, and all of it is kept.
  function recvChanged() { fillPo(); renderRecv(); keepRecv(); }
  function showPanel() {
    $('#rv-entry').hidden = RV.panel !== 'add';
    $('#rv-order').hidden = RV.panel !== 'order';
    $('#rv-open-add').setAttribute('aria-expanded', String(RV.panel === 'add'));
    $('#rv-open-order').setAttribute('aria-expanded', String(RV.panel === 'order'));
  }
  function renderRecv() {
    $('#rv-came').replaceChildren(...RV.lines.map((l, i) => {
      const x = lineNow(l), r = x.r;
      // what the line is: on order, new to the yard, to be checked, and where it goes
      const what = [r ? el('span', { class: 'pill s-ordered rv-tag', text: 'On order' }) : null,
        x.kind !== 'equipment' && !x.it ? el('span', { class: 'pill k-add rv-tag', text: 'New' }) : null,
        l.check ? el('span', { class: 'pill low rv-tag rv-check', text: 'Check' }) : null,
        dots([r ? orderText(r, true) : x.kind === 'equipment' ? tr('Equipment') : '', x.it && x.it.section ? trf('Section: {0}', x.it.section) : ''])
      ].filter(Boolean).map(k => (typeof k === 'string' ? document.createTextNode(k) : k));
      return el('div', { class: 'ls-row', role: 'listitem' }, [
        el('strong', { class: 'rv-name' }, document.createTextNode(x.name)),
        el('input', { type: 'number', class: 'num rv-qty', inputmode: 'decimal', min: '0', step: 'any', value: l.qty == null ? '' : String(l.qty), 'data-i': i, 'aria-label': 'Quantity' }),
        el('span', { class: 'unit', text: x.unit }),
        el('button', { type: 'button', class: 'btn small quiet x', 'data-del': i, 'aria-label': 'Remove', text: '×' }),
        el('div', { class: 'req-main rv-more' }, [
          what.length ? el('span', {}, what) : null,
          l.printed ? el('span', {}, document.createTextNode(trf('Invoice: {0}', l.printed))) : null,
          x.odd ? el('label', { class: 'rv-left' }, [document.createTextNode(tr('Still to come')),
            el('input', { type: 'number', class: 'num rv-qty', inputmode: 'decimal', min: '0', step: 'any', value: l.left == null ? '' : String(l.left), 'data-left': i }),
            el('span', { class: 'unit', text: r.unit })]) : null,
          needsSection(x.kind, x.name, x.it ? x.it.id : '') ? secInput(String(i), l.section, false) : null])
      ]);
    }));
    const found = recvRows(), shown = found.rows.slice(0, 60), open = $('#rv-open-order');
    $('#rv-lines').replaceChildren(...shown.map(r => el('div', { class: 'rv-pick', role: 'listitem' }, [
      el('div', { class: 'req-main' }, [el('strong', {}, document.createTextNode(r.name || '')), el('span', {}, document.createTextNode(orderText(r)))]),
      el('button', { type: 'button', class: 'btn small', 'data-add': r.id, text: 'Add' })
    ])));
    $('#rv-none').hidden = shown.length > 0;
    $('#rv-none').textContent = tr('Nothing on order matches');
    $('#rv-more').hidden = found.rows.length <= shown.length;
    $('#rv-more').textContent = trf('{0} more', fmt(found.rows.length - shown.length));
    open.hidden = found.all === 0;
    open.textContent = trf('On order ({0})', fmt(found.all));
    if (open.hidden && RV.panel === 'order') RV.panel = '';
    showPanel();
    $('#rv-pics').replaceChildren(...RV.pics.map((p, i) => el('div', { class: 'pic' }, [
      el('img', { src: p.url, alt: trf('Picture {0}', String(i + 1)) }),
      el('button', { type: 'button', class: 'btn small', 'data-pic': i, 'aria-label': 'Remove', text: '×' })
    ])));
    showTwin();
    recvFoot();
    showRead();
  }
  // What the reader made of the pictures goes onto the form for the person to check: the vendor, PO and invoice
  // number where those are still empty, and a line for each thing that came, counted against the order it belongs
  // to. It replaces what an earlier reading put there, and the amounts the app had filled in, and leaves alone every line a
  // person added or changed. What was put here from On order and is not on the paperwork stays, to be checked.
  function applyRead(out) {
    const theirs = l => !l.read && !l.auto && l.qty != null, before = new Map(), owed = new Set(RV.lines.filter(l => l.auto).map(l => l.req));
    for (const l of RV.lines) if (!theirs(l) && !before.has(lineThing(l))) before.set(lineThing(l), l);
    const mine = new Set(RV.lines.filter(theirs).map(lineThing));      // what the person put here
    for (const [id, key] of [['#rv-vendor', 'vendor'], ['#rv-po', 'po'], ['#rv-invoice', 'invoice']]) {
      const v = clean(out[key]), auto = id === '#rv-po' && RV.poAuto;
      if (!v || ($(id).value.trim() && !auto)) continue;
      $(id).value = v.slice(0, Number($(id).maxLength) > 0 ? Number($(id).maxLength) : 80);
      if (auto) RV.poAuto = false;
    }
    const found = new Map();      // by thing: the same one printed twice is one amount, for a person to check
    for (const x of Array.isArray(out.lines) ? out.lines.slice(0, 150) : []) {
      const qty = x ? parseQty(x.qty) : NaN, name = x ? up(x.name).slice(0, 140) : '';
      if (!(qty > 0) || !name) continue;
      const r = onOrder(String(x.requestId || '')), kind = (r || x).kind === 'equipment' ? 'equipment' : 'material';
      const it = kind === 'equipment' ? null : (r && yardItem(r)) || (x.itemId && S.items.get(String(x.itemId))) || itemByName(name) || null;
      const key = thingOf(kind, it, r ? r.name : name), printed = clean(x.printed).slice(0, 160);
      if (mine.has(key)) continue;      // already here by hand: the person's line stands
      // read in the unit it was ordered in, where the yard counts another: how much that is has to be counted
      const odd = !!it && !sameUnit(x.unit, it.unit), g = found.get(key);
      if (g) {
        g.qty = round4(g.qty + qty);
        g.check = true;
        g.odd = g.odd || odd;
        if (r && !g.orders.includes(r)) g.orders.push(r);
        if (printed && !g.printed.includes(printed)) g.printed.push(printed);
      } else {
        found.set(key, { kind: kind, it: it, name: r ? r.name || name : name, unit: unitName(it ? it.unit : x.unit) || (r && r.unit) || 'EA', qty: qty, orders: r ? [r] : [],
          odd: odd, check: x.check === true, printed: printed ? [printed] : [] });
      }
    }
    RV.lines = RV.lines.map(l => {
      if (theirs(l)) return l;
      if (found.has(lineThing(l)) || (l.read && !l.auto)) return null;
      if (!l.auto || !found.size) return l;
      const r = l.read ? onOrder(l.req) : null, keep = r ? Object.assign(owedLine(r), { section: l.section, newItemId: l.newItemId }) : l;
      keep.check = true;
      return keep;
    }).filter(Boolean);
    for (const [key, g] of found) {
      const lines = cameLines(g.kind, g.it, g.name, g.unit, g.qty, g.orders), old = before.get(key);
      const left = lines.reduce((n, l) => n + (l.req ? leftOf(S.requests.get(l.req)) : 0), 0);
      if (g.odd) {
        const r = onOrder(lines[0].req);
        lines.length = 1;
        lines[0].qty = null;
        if (r && lineNow(lines[0]).odd && leftOf(r) > g.qty) lines[0].left = round4(leftOf(r) - g.qty);
      }
      for (const l of lines) {
        l.read = true;
        l.auto = !!l.req && owed.has(l.req);
        l.check = g.check || g.odd || (left > 0 && g.qty > left);      // more than was ordered is looked at too
        if (old) { l.section = old.section || ''; if (old.newItemId && l.newItemId) l.newItemId = old.newItemId; }
      }
      lines[0].printed = g.printed.join(' + ').slice(0, 300);
      RV.lines.push(...lines);
    }
    $('#rv-find').value = '';
    recvChanged();
  }
  async function readInvoice() {
    if (READ.busy || !RV.pics.length || !can('recv')) return;
    const err = $('#recv-err'), form = RV.form, mine = S.token;
    READ.busy = true; READ.id = form;
    $('#rv-ask').hidden = true;
    showRead();
    showErr(err, '');
    try {
      const body = { token: mine, pages: RV.pics.slice(0, 8).map(p => b64Of(p.buf)) };
      let out;
      if (typeof CFG.reader === 'function') out = await CFG.reader(body);
      else {
        let res;
        try {
          res = await Promise.race([
            fetch(readerUrl(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }),
            new Promise((ok, no) => setTimeout(() => no(failure('unavailable', 'timeout')), 120000))]);
        } catch (e) {
          throw failure('unavailable', String(e && e.message || e));
        }
        if (!res.ok) throw failure(res.status === 404 ? 'read_off' : 'unavailable');
        out = await res.json();
      }
      if (out && typeof out.error === 'string') {
        if (out.error === 'auth' && S.token === mine) signedOut('Your sign-in ended. Sign in again.');
        throw failure(out.error);
      }
      if (S.token !== mine || RV.form !== form) return;      // saved, or started over, while it was read
      applyRead(out || {});
      if (!out || !Array.isArray(out.lines) || !out.lines.length) showErr(err, 'No lines were found in the pictures.');
    } catch (e) {
      if (e && e.code === 'read_off') { READ.on = false; keep('mm-read', ''); }
      if (S.token === mine && RV.form === form) showErr(err, e && e.code === 'unavailable' ? 'No service. The invoice was not read.' : explain(e));
    } finally {
      READ.busy = false;
      showRead();
    }
  }
  function setRecvKind(kind) {
    RV.kind = kind === 'equipment' ? 'equipment' : 'material';
    for (const b of $('#rv-kind').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === RV.kind));
    $('#rv-name-label').textContent = tr(RV.kind === 'equipment' ? 'Equipment' : 'Material');
    closePickers();
  }
  // The delivery being written is kept on the phone as it is entered, pictures included, so closing the form, or the
  // phone reloading the app behind the camera, does not lose it.
  function recvKey() { return 'recv|' + (S.me ? S.me.id : ''); }
  function keepRecv() {
    if (!STORE || !S.me || !RV.id) return;
    // A line on an order counted in another unit keeps its amount where the app before this one does not look: should that one
    // come back, it leaves the line off instead of reading the amount in the order's unit.
    const d = { id: RV.id, lines: RV.lines.map(l => (lineNow(l).odd ? Object.assign({}, l, { qty: null, oddQty: l.qty }) : l)), pics: RV.pics.map(p => ({ id: p.id, w: p.w, h: p.h })),
      invoice: $('#rv-invoice').value, vendor: $('#rv-vendor').value, po: $('#rv-po').value, poAuto: RV.poAuto, note: $('#rv-note').value, went: RV.went };
    const any = d.lines.length || d.pics.length || d.vendor.trim() || d.po.trim() || d.invoice.trim() || d.note.trim();
    (any ? STORE.set(recvKey(), d) : STORE.del(recvKey())).catch(() => {});
  }
  function keepPic(p) { if (STORE) STORE.pixPut({ id: p.id, buf: p.buf, w: p.w, h: p.h }).catch(() => {}); }
  // The lines of a kept delivery, whichever version of the app kept it: this one keeps them as one list, the one
  // before kept the ordered lines ticked (got, sec, flag, readGot) apart from the rest (extra).
  function keptLines(d) {
    const out = [], str = (v, n) => (typeof v === 'string' ? v : '').slice(0, n), amt = v => (num(v) > 0 ? round4(num(v)) : null);
    const loose = x => ({ req: '', kind: x.kind === 'equipment' ? 'equipment' : 'material', name: up(x.name).slice(0, 140), unit: str(x.unit, 20), itemId: str(x.itemId, 80),
      newItemId: str(x.newItemId, 40), type: str(x.type, 40), qty: amt(x.qty == null ? x.oddQty : x.qty), left: amt(x.left), section: up(str(x.section, 30)), printed: clean(str(x.printed, 300)),
      check: x.check === true, read: x.read === true && x.hand !== true, auto: x.auto === true });
    const whole = x => !!x && typeof x.name === 'string' && !!up(x.name);      // an amount that was cleared, or is still to be typed, stays empty
    if (Array.isArray(d.lines)) {
      for (const x of d.lines.slice(0, 300)) if (whole(x)) { const l = Object.assign(loose(x), { req: str(x.req, 30) }); unitMoved(l); out.push(l); }
      return out;
    }
    const pairs = v => new Map((Array.isArray(v) ? v : []).filter(p => Array.isArray(p)).map(p => [String(p[0]), p[1]]));
    const sec = pairs(d.sec), flag = pairs(d.flag), read = new Set((Array.isArray(d.readGot) ? d.readGot : []).map(String));
    for (const [id, qty] of pairs(d.got)) {
      const r = S.requests.get(id), f = flag.get(id) || {};
      if (!r || r.status !== 'ordered' || !(num(qty) > 0)) continue;
      const l = Object.assign(orderLine(r, round4(num(qty)), null), { section: up(str(sec.get(id), 30)), printed: clean(str(f.printed, 160)), check: f.check === true, read: read.has(id) });
      if (lineNow(l).odd) l.qty = null;      // that version counted it in the order's unit
      out.push(l);
    }
    for (const x of Array.isArray(d.extra) ? d.extra.slice(0, 300) : []) if (whole(x)) { const l = loose(x); unitMoved(l); out.push(l); }
    return out;
  }
  // Vendors offered: the ones on earlier deliveries and receipts.
  function fillVendors() {
    const names = Array.from(S.deliveries.values(), d => d.vendor).concat(S.log.filter(e => e.kind === 'receive').map(e => e.who));
    fillDatalist($('#vendor-list'), Array.from(new Set(names.filter(Boolean))).sort(collator.compare).slice(0, 80));
  }
  // Puts a yard material on the form, for its amount to be typed. Returns its line.
  function recvItem(it) {
    const key = thingOf('material', it, it.name), same = RV.lines.filter(l => lineThing(l) === key);
    if (same.length) return same.find(l => l.qty == null) || same[0];
    // On one order it is counted against that one. On several, the amount says which, when the delivery is saved.
    const on = ordersFor('material', it, it.name, it.unit), one = on.length === 1 || (on.length > 1 && !sameUnit(on[0].unit, it.unit));
    const l = one ? orderLine(on[0], null, it) : looseLine('material', it.name, null, it.unit, it);
    RV.lines.push(l);
    return l;
  }
  // This delivery was saved already (wentOut): the form keeps its number and can not be saved again, so nothing is recorded
  // twice. Start over begins a new one.
  function recvAgain() {
    RV.went = true;
    renderRecv();
    keepRecv();
    showErr($('#recv-err'), 'It was already sent.');
  }
  // add: { item } puts that material on it, { reqs } those lines on order. Anything else just opens it.
  async function openRecv(add) {
    if (!can('recv') || RV.opening || $('#dlg-recv').open) return;
    RV.opening = true;
    const uid = S.me ? S.me.id : '';
    let d = null;
    const pics = [];
    try {
      d = STORE && uid ? await STORE.get(recvKey()) : null;
      if (d && (typeof d.id !== 'string' || !d.id || (wentOut(d.id) && d.went !== true))) d = null;
      // what went out already is not where something new goes: a material or an order brought along starts a new one
      if (d && d.went === true && add && ((add.item && S.items.get(add.item)) || (add.reqs && add.reqs.length))) d = null;
      for (const p of d && Array.isArray(d.pics) ? d.pics.slice(0, 20) : []) {
        const k = await STORE.pixGet(p.id);
        if (k && k.buf) pics.push({ id: p.id, buf: k.buf, w: p.w, h: p.h, url: URL.createObjectURL(new Blob([k.buf], { type: 'image/jpeg' })) });
      }
    } catch (e) {
      d = null;
    }
    RV.opening = false;
    if (!S.me || S.me.id !== uid) { for (const p of pics) URL.revokeObjectURL(p.url); return; }
    for (const p of RV.pics) URL.revokeObjectURL(p.url);
    // a picture still being made ready belongs to the form as it was left, even when nothing else was on it
    const id = d ? d.id : (RV.shrinking && RV.id) || uuid();
    if (!RV.form || id !== RV.id) RV.form = uuid();
    RV.id = id; RV.pics = d ? pics : []; RV.lines = d ? keptLines(d) : []; RV.panel = ''; RV.went = !!d && d.went === true;
    const txt = v => (d && typeof v === 'string' ? v : '');
    $('#rv-vendor').value = txt(d && d.vendor); $('#rv-po').value = txt(d && d.po); $('#rv-note').value = txt(d && d.note); $('#rv-find').value = '';
    $('#rv-invoice').value = txt(d && d.invoice);
    RV.poAuto = !!d && d.poAuto === true; RV.picsOnly = false;
    $('#rv-ask').hidden = true; $('#rv-clear').hidden = true;
    clearRecvEntry();
    fillVendors();
    setRecvKind('material');
    const it = add && add.item ? S.items.get(add.item) : null, at = it ? recvItem(it) : null;
    for (const r of (add && add.reqs || []).map(onOrder)) if (r && !RV.lines.some(l => l.req === r.id)) RV.lines.push(owedLine(r));
    if (at || (add && add.reqs)) recvChanged(); else renderRecv();
    showErr($('#recv-err'), RV.went ? 'It was already sent.' : '');
    hold($('#recv-form'), false);
    showRead();
    openDialog($('#dlg-recv'));
    const box = at ? cameBox(at) : null;
    if (box) { box.focus(); box.select(); } else $('#recv-heading').focus();
    askReader().then(showRead);
  }
  function cameBox(l) { return $('#rv-came .rv-qty[data-i="' + RV.lines.indexOf(l) + '"]'); }
  function clearRecvEntry() { $('#rv-name').value = ''; $('#rv-qty').value = ''; unitReset($('#rv-unit'), '', '', RV.kind); $('#rv-unit').disabled = false; closePickers(); }
  async function addPics(input) {
    const files = Array.from(input.files || []);
    input.value = '';
    const form = RV.form;
    RV.shrinking++;
    showRead();
    for (const f of files) {
      if (RV.pics.length >= 20) { showErr($('#recv-err'), 'A delivery holds 20 pictures.'); break; }
      let p = null;
      try { p = await shrink(f); } catch (e) { p = null; }
      if (RV.form !== form) { if (p) URL.revokeObjectURL(p.url); break; }      // started over meanwhile: it is not for this one
      if (p) { RV.pics.push(p); keepPic(p); }
      showErr($('#recv-err'), p ? '' : 'That picture could not be read.');
      renderRecv();
      keepRecv();
    }
    RV.shrinking--;
    showRead();
  }
  // A line typed by hand. Like a line the reader finds, it counts against the request on order for the same thing.
  function addRecvExtra() {
    const err = $('#recv-err');
    const name = up($('#rv-name').value), qty = parseQty($('#rv-qty').value), unit = up($('#rv-unit').value);
    if (!name) { showErr(err, RV.kind === 'equipment' ? 'Name the equipment.' : 'Name the material.'); $('#rv-name').focus(); return false; }
    if (!(qty > 0)) { showErr(err, 'Enter a quantity greater than zero.'); $('#rv-qty').focus(); return false; }
    const it = RV.kind === 'equipment' ? null : itemByName(name);
    addCame(RV.kind, it, name, (it && it.unit) || unit, qty);
    showErr(err, '');
    clearRecvEntry();
    holdStill($('#rv-entry'), recvChanged);
    return true;
  }
  $('#rv-shoot').addEventListener('click', () => $('#rv-cam').click());
  $('#rv-pick').addEventListener('click', () => $('#rv-file').click());
  $('#rv-read').addEventListener('click', readInvoice);
  $('#rv-open-add').addEventListener('click', () => {
    RV.panel = RV.panel === 'add' ? '' : 'add';
    showPanel();
    if (RV.panel === 'add') $('#rv-name').focus();
  });
  $('#rv-open-order').addEventListener('click', () => {
    RV.panel = RV.panel === 'order' ? '' : 'order';
    showPanel();
  });
  $('#rv-cam').addEventListener('change', ev => addPics(ev.target));
  $('#rv-file').addEventListener('change', ev => addPics(ev.target));
  $('#rv-pics').addEventListener('click', ev => {
    const b = ev.target.closest('[data-pic]');
    if (!b) return;
    const p = RV.pics.splice(Number(b.dataset.pic), 1)[0];
    if (p) { URL.revokeObjectURL(p.url); if (STORE && !RV.went) STORE.pixDel(p.id).catch(() => {}); }
    renderRecv();
    keepRecv();
  });
  $('#rv-kind').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-kind]');
    if (b) { setRecvKind(b.dataset.kind); recvUnit(); }
  });
  // What the yard keeps is counted in the yard's unit. Anything else can be told which.
  function recvUnit() {
    const name = $('#rv-name').value, it = RV.kind === 'equipment' ? null : itemByName(name);
    unitAuto($('#rv-unit'), name, RV.kind === 'equipment' ? null : it || catalogByName(name), RV.kind);
    $('#rv-unit').disabled = !!(it && it.unit);
  }
  $('#rv-name').addEventListener('input', recvUnit);
  $('#rv-add').addEventListener('click', addRecvExtra);
  for (const id of ['#rv-name', '#rv-qty', '#rv-unit']) {
    $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.defaultPrevented) { ev.preventDefault(); addRecvExtra(); } });
  }
  for (const id of ['#rv-find', '#rv-vendor', '#rv-po', '#rv-invoice', '#rv-note']) {
    $(id).addEventListener('keydown', ev => { if (ev.key === 'Enter') ev.preventDefault(); });
    if (id !== '#rv-find') { $(id).addEventListener('input', () => { if (id === '#rv-po') RV.poAuto = false; showTwin(); recvFoot(); keepRecv(); }); $(id).addEventListener('change', keepRecv); }
  }
  $('#rv-find').addEventListener('input', renderRecv);
  $('#rv-po').addEventListener('change', renderRecv);
  $('#rv-over').addEventListener('click', () => { $('#rv-clear').hidden = false; $('#rv-clear-no').focus(); });
  $('#rv-clear-no').addEventListener('click', () => { $('#rv-clear').hidden = true; });
  // An empty form under a number of its own: what is being read for the old one no longer counts.
  $('#rv-clear-yes').addEventListener('click', () => {
    // the pictures of a delivery that went out are the waiting list's to send: it lets go of them once they are sent
    for (const p of RV.pics) { URL.revokeObjectURL(p.url); if (STORE && !RV.went) STORE.pixDel(p.id).catch(() => {}); }
    RV.pics = []; RV.lines = []; RV.panel = ''; RV.poAuto = false; RV.picsOnly = false; RV.went = false;
    for (const id of ['#rv-vendor', '#rv-po', '#rv-invoice', '#rv-note', '#rv-find']) $(id).value = '';
    clearRecvEntry();
    keepRecv();
    RV.id = uuid(); RV.form = uuid();
    $('#rv-clear').hidden = true;
    showErr($('#recv-err'), '');
    renderRecv();
    $('#recv-heading').focus();
  });
  // Pictures with no lines: the yard's count does not move, so that is asked once.
  function askLines() {
    const b = $('#rv-ask-read');
    b.textContent = tr(READ.on ? 'Read invoice' : 'Add a line');
    $('#rv-ask').hidden = false;
    b.focus();
  }
  $('#rv-ask-read').addEventListener('click', () => {
    $('#rv-ask').hidden = true;
    if (READ.on) { readInvoice(); return; }
    RV.panel = 'add';
    showPanel();
    $('#rv-name').focus();
  });
  $('#rv-ask-later').addEventListener('click', () => closeDialog($('#dlg-recv')));
  $('#rv-ask-pics').addEventListener('click', () => { RV.picsOnly = true; $('#rv-ask').hidden = true; $('#recv-form').requestSubmit(); });
  $('#rv-lines').addEventListener('click', ev => {
    const b = ev.target.closest('[data-add]'), r = b ? S.requests.get(b.dataset.add) : null;
    if (!r || r.status !== 'ordered' || RV.lines.some(l => l.req === r.id)) return;
    RV.lines.push(owedLine(r));
    holdStill($('#rv-order'), recvChanged);
  });
  $('#rv-came').addEventListener('click', ev => {
    const b = ev.target.closest('[data-del]');
    if (!b) return;
    RV.lines.splice(Number(b.dataset.del), 1);
    recvChanged();
  });
  // The boxes are on the line itself, so nothing is drawn again while typing. An amount changed by hand makes the
  // line the person's: the reader's mark comes off it, and a later reading leaves it alone.
  $('#rv-came').addEventListener('input', ev => {
    const b = ev.target.closest('.rv-qty, .rv-sec'), l = b ? RV.lines[Number(b.dataset.i || b.dataset.left || b.dataset.sec)] : null;
    if (!l) return;
    if (b.classList.contains('rv-sec')) l.section = up(b.value).slice(0, 30);
    else {
      const q = parseQty(b.value), mark = b.closest('.ls-row').querySelector('.rv-check');
      if (b.dataset.left) l.left = q > 0 ? q : null; else l.qty = q > 0 ? q : null;
      byHand(l);
      if (mark) mark.remove();
    }
    keepRecv();
  });
  $('#rv-came').addEventListener('keydown', ev => { if (ev.key === 'Enter') ev.preventDefault(); });
  stayWhile($('#dlg-recv'), () => RV.sending);
  $('#recv-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#recv-err');
    if (RV.sending || RV.shrinking || (READ.busy && READ.id === RV.form)) return;
    if (RV.went || (RV.id && wentOut(RV.id))) { recvAgain(); return; }      // it was saved already: nothing is recorded twice
    if (RV.panel === 'add' && up($('#rv-name').value) && !addRecvExtra()) return;
    if (RV.lines.filter(unitMoved).length) recvChanged();
    const none = RV.lines.find(l => !(num(l.qty) > 0));
    if (none) { showErr(err, trf('Enter how much came of {0}.', lineNow(none).name)); cameBox(none).focus(); return; }
    if (!RV.lines.length && !RV.pics.length) { showErr(err, 'Add a picture or add what came.'); return; }
    if (!RV.lines.length && !RV.picsOnly) { showErr(err, ''); askLines(); return; }
    if (settleLines()) recvChanged();
    if (RV.lines.length > 300) { showErr(err, 'A delivery holds 300 lines.'); return; }
    const id = RV.id, vendor = clean($('#rv-vendor').value), po = clean($('#rv-po').value);
    const lines = RV.lines.map(l => {
      const x = lineNow(l), line = { kind: x.kind, name: x.name, qty: l.qty, unit: x.unit, itemId: x.it ? x.it.id : l.itemId, section: x.kind === 'equipment' ? '' : up(l.section || '').slice(0, 30) };
      if (x.kind !== 'equipment' && !x.it) { line.newItemId = l.newItemId; line.type = l.type; }
      if (l.req) line.requestId = Number(l.req);
      if (x.odd) line.left = num(l.left);
      return line;
    });
    const at = Date.now();
    // The answer is for this window only while the same delivery is on it: the person may have been signed out meanwhile.
    const back = () => { if (RV.id !== id) return false; RV.sending = false; hold(form, false); showRead(); return true; };
    showErr(err, '');
    RV.sending = true;
    hold(form, true);
    try {
      // whoever is signed in received it, at the moment it is saved
      // hold: what comes for a crew is kept for them, which this page can issue against
      const data = { at: at, day: isoOf(at), vendor: vendor, po: po, invoice: clean($('#rv-invoice').value), signedBy: S.me ? S.me.name || '' : '', note: clean($('#rv-note').value),
        photos: RV.pics.length, lines: lines, hold: true };
      const more = RV.pics.map(p => ({ id: p.id, delivery: id, buf: p.buf, w: p.w, h: p.h }));
      const out = await send('mm_delivery_save', { p_id: id, p_data: data }, ['Delivery: {0}', vendor || po || fmtStamp(at)], more);
      if (!back()) return;
      if (out.again) { openDialog($('#dlg-recv')); recvAgain(); return; }
      for (const p of RV.pics) PHOTOS.set(p.id, p.url);      // already here: no need to read them back
      RV.pics = []; RV.lines = []; RV.id = ''; RV.form = ''; RV.panel = ''; RV.poAuto = false; RV.went = false;
      if (STORE) STORE.del(recvKey()).catch(() => {});
      closeDialog($('#dlg-recv'));
      toast('Delivery saved.', out.queued);
    } catch (e) {
      if (!back()) return;
      openDialog($('#dlg-recv'));
      for (const p of RV.pics) keepPic(p);      // turned down: the form stays open, and so do its pictures on the phone
      showErr(err, explain(e));
    }
  });
  $('#btn-recv').addEventListener('click', () => openRecv());
  $('#btn-recv2').addEventListener('click', () => openRecv());

  /* ---------- deliveries: the list, and one delivery with its pictures ---------- */

  function picsOfDeliv(d) {
    const ids = (d.photos || []).map(p => p.id);
    for (const o of OUT.ops) if (o.kind === 'photo' && o.args && o.args.p_delivery === d.id && ids.indexOf(o.args.p_id) < 0) ids.push(o.args.p_id);
    return ids;
  }
  function delivEl(d) {
    const lines = (d.lines || []).filter(l => !l.undone), n = Math.max(num(d.photoCount), picsOfDeliv(d).length);
    const names = lines.slice(0, 2).map(l => fmt(l.qty) + (l.unit ? ' ' + l.unit : '') + ' ' + l.name);
    if (lines.length > 2) names.push(trf('{0} more', fmt(lines.length - 2)));
    return el('button', { type: 'button', class: 'req dv', 'data-deliv': d.id }, [
      el('span', { class: 'req-main' }, [
        el('strong', { text: d.vendor || (d.po ? trf('PO {0}', d.po) : 'Delivery') }),
        el('span', { text: [fmtStamp(d.at), d.vendor && d.po ? trf('PO {0}', d.po) : '', d.invoice ? trf('Invoice {0}', d.invoice) : '',
          d.signedBy || d.byName ? trf('Received by {0}', d.signedBy || d.byName) : ''].filter(Boolean).join(' · ') }),
        names.length ? el('span', { text: names.join(' · ') }) : null
      ]),
      el('span', { class: 'req-side' }, [
        n ? el('span', { class: 'pill s-ordered', text: trf(n === 1 ? '{0} picture' : '{0} pictures', fmt(n)) }) : null,
        d.wait ? el('span', { class: 'pill s-wait', text: 'Waiting to send' }) : null
      ])
    ]);
  }
  // Deliveries are shown in folded groups, by day, by vendor or by PO, so the screen stays short however many there
  // are. The newest group starts open, and a search opens every group it finds something in.
  function dvGroup() {
    if (S.dvGroup) return S.dvGroup;
    const k = kept('mm-dv-group');
    return k === 'vendor' || k === 'po' ? k : 'day';
  }
  function renderDeliveries() {
    const words = S.dvQ.trim().toLowerCase().split(/\s+/).filter(Boolean), g = dvGroup(), t = today();
    const all = Array.from(S.deliveries.values()).sort((a, b) => num(b.at) - num(a.at));
    const shown = !words.length ? all : all.filter(d => {
      const hay = ((d.vendor || '') + ' ' + (d.po || '') + ' ' + (d.invoice || '') + ' ' + (d.signedBy || '') + ' ' + (d.byName || '') + ' ' + (d.note || '') + ' '
        + (d.lines || []).map(l => l.name).join(' ')).toLowerCase();
      return words.every(w => hay.includes(w));
    });
    $('#dv-group').value = g;
    const groups = new Map();
    for (const d of shown) {
      const day = isoOf(d.at);
      const key = g === 'vendor' ? clean(d.vendor).toLowerCase() : g === 'po' ? clean(d.po).toLowerCase() : day;
      let x = groups.get(key);
      if (!x) {
        x = { key: key, rows: [], pics: 0,
          label: g === 'vendor' ? (clean(d.vendor) || tr('No vendor')) : g === 'po' ? (clean(d.po) ? trf('PO {0}', clean(d.po)) : tr('No PO'))
            : day === t ? trf('Today, {0}', fmtLongDay(day)) : fmtLongDay(day) + (day.slice(0, 4) !== t.slice(0, 4) ? ' ' + day.slice(0, 4) : '') };
        groups.set(key, x);
      }
      x.rows.push(d);
      x.pics += Math.max(num(d.photoCount), picsOfDeliv(d).length);
    }
    const list = Array.from(groups.values());      // by day and by PO: newest first, the order they were met in
    if (g === 'vendor') list.sort((a, b) => (Number(!a.key) - Number(!b.key)) || collator.compare(a.label, b.label));
    const kids = [];
    list.forEach((x, i) => {
      const id = g + '|' + x.key, set = S.dvOpen.get(id);
      const open = words.length > 0 || (set == null ? i === 0 : set);
      kids.push(el('button', { type: 'button', class: 'dv-group', 'aria-expanded': String(open), 'data-group': id }, [
        el('span', { class: 'dv-name' }, document.createTextNode(x.label)),
        el('span', { class: 'dv-n' }, document.createTextNode([trf(x.rows.length === 1 ? '{0} delivery' : '{0} deliveries', fmt(x.rows.length)),
          x.pics ? trf(x.pics === 1 ? '{0} picture' : '{0} pictures', fmt(x.pics)) : ''].filter(Boolean).join(' · ')))
      ]));
      if (open) for (const d of x.rows.slice(0, 200)) kids.push(delivEl(d));
    });
    const box = $('#delivs');
    if (!S.itemsSeen) box.replaceChildren(el('div', { class: 'empty' }, el('strong', { text: 'Loading deliveries' })));
    else if (!shown.length) box.replaceChildren(el('div', { class: 'empty' }, el('strong', { text: all.length ? 'No deliveries match' : 'No deliveries yet' })));
    else box.replaceChildren(...kids);
    $('#deliv-count').textContent = !S.itemsSeen || !all.length ? ''
      : shown.length === all.length ? trf(all.length === 1 ? '{0} delivery.' : '{0} deliveries.', fmt(all.length))
        : trf('Showing {0} of {1} deliveries.', fmt(shown.length), fmt(all.length));
    $('#deliv-older').hidden = !S.itemsSeen || !!OLDER.end.deliveries;
  }
  const DV = { id: '', run: 0 };
  function openDeliv(id) {
    const d = S.deliveries.get(id);
    if (!d || !can('recv')) return;
    DV.id = id;
    const run = ++DV.run;
    $('#deliv-heading').textContent = d.vendor || tr('Delivery');
    // A delivery is received by whoever saves it. An older one may name someone else who signed for it.
    const meta = [
      [tr('Received'), fmtStamp(d.at)], [tr('PO number'), d.po], [tr('Invoice number'), d.invoice], [tr('Received by'), d.signedBy || d.byName],
      [tr('Logged by'), d.signedBy && d.signedBy !== d.byName ? d.byName : ''], [tr('Notes'), d.note]
    ].filter(m => m[1]);
    const body = [el('dl', { class: 'dv-meta' }, meta.map(m => [el('dt', {}, document.createTextNode(m[0])), el('dd', {}, document.createTextNode(m[1]))]).reduce((a, b) => a.concat(b), []))];
    if (d.wait) body.push(el('span', { class: 'pill s-wait', text: 'Waiting to send' }));
    if ((d.lines || []).length) {
      body.push(el('div', { class: 'dv-lines', role: 'list' }, d.lines.map(l => {
        const r = l.requestId ? S.requests.get(l.requestId) : null;
        return el('div', { class: 'ls-row', role: 'listitem' }, [
          el('div', { class: 'req-main' }, [el('strong', { text: l.name || '' }), l.undone || (r && r.byName) ? el('span', {}, [
            l.undone ? el('span', { class: 'pill s-off rv-tag', text: 'Undone' }) : null, document.createTextNode(r && r.byName ? trf('Requested by {0}', r.byName) : '')]) : null]),
          el('span', { class: 'num rv-amt', text: fmt(l.qty) }),
          el('span', { class: 'unit', text: l.unit || '' })
        ]);
      })));
    }
    const ids = picsOfDeliv(d), grid = el('div', { class: 'pics' });
    for (const pid of ids) {
      const cell = el('button', { type: 'button', class: 'pic', 'data-photo': pid, 'aria-label': 'Picture' });
      grid.append(cell);
      photoUrl(pid).then(u => { if (DV.run === run) cell.replaceChildren(el('img', { src: u, alt: '' })); })
        .catch(() => { if (DV.run === run) cell.replaceChildren(el('span', { text: 'No service' })); });
    }
    if (ids.length) body.push(grid);
    $('#dv-body').replaceChildren(...body);
    // An admin can take a delivery out. One still waiting on this phone is thrown away from the waiting list instead.
    $('#dv-delete').hidden = !isAdmin() || !!d.wait;
    $('#dv-confirm').hidden = true;
    $('#dv-delete-yes').disabled = false;
    showErr($('#dv-err'), '');
    openDialog($('#dlg-deliv'));
    $('#deliv-heading').focus();
  }
  $('#dv-delete').addEventListener('click', () => { showErr($('#dv-err'), ''); $('#dv-confirm').hidden = false; $('#dv-delete-no').focus(); });
  $('#dv-delete-no').addEventListener('click', () => { $('#dv-confirm').hidden = true; });
  $('#dv-delete-yes').addEventListener('click', async ev => {
    const b = ev.currentTarget, id = DV.id;
    if (b.disabled || !isAdmin() || !S.deliveries.has(id)) return;
    b.disabled = true;
    try {
      await adminDelete('delivery', id);
      closeDialog($('#dlg-deliv'));
      toast('Delivery deleted.');
    } catch (e) {
      $('#dv-confirm').hidden = true;
      showErr($('#dv-err'), explain(e));
    } finally {
      b.disabled = false;
    }
  });
  $('#delivs').addEventListener('click', ev => {
    const g = ev.target.closest('[data-group]');
    if (g) { S.dvOpen.set(g.dataset.group, g.getAttribute('aria-expanded') !== 'true'); schedule(); return; }
    const b = ev.target.closest('[data-deliv]');
    if (b) openDeliv(b.dataset.deliv);
  });
  $('#dv-group').addEventListener('change', ev => {
    const v = ev.target.value;
    S.dvGroup = v === 'vendor' || v === 'po' ? v : 'day';
    keep('mm-dv-group', S.dvGroup);
    schedule();
  });
  $('#dv-body').addEventListener('click', ev => {
    const b = ev.target.closest('[data-photo]');
    if (!b || !PHOTOS.has(b.dataset.photo)) return;
    $('#photo-img').src = PHOTOS.get(b.dataset.photo);
    openDialog($('#dlg-photo'));
  });
  $('#dlg-photo').addEventListener('click', ev => { if (!ev.target.closest('a')) closeDialog($('#dlg-photo')); });
  // What is typed is also looked for on the server, so a delivery of any age turns up, not only the last month's.
  const DVFIND = { timer: 0, run: 0 };
  function findDeliveries() {
    clearTimeout(DVFIND.timer);
    const q = S.dvQ.trim(), run = ++DVFIND.run;
    if (q.length < 2 || !can('recv')) return;
    DVFIND.timer = setTimeout(async () => {
      const mine = S.token;
      try {
        const out = await call('mm_delivery_find', { p_q: q });
        if (S.token !== mine || run !== DVFIND.run) return;
        let n = 0;
        for (const r of Array.isArray(out.rows) ? out.rows : []) {
          if (r && r.id && !r.deleted && !BASE.deliveries.has(r.id)) { OLDER.deliveries.set(r.id, r); n++; }
        }
        if (n) { rebuild(); schedule(); }
      } catch (e) { /* no service: what is on the phone is still searched */ }
    }, 450);
  }
  $('#dv-q').addEventListener('input', ev => { S.dvQ = ev.target.value; schedule(); findDeliveries(); });
  $('#deliv-older').addEventListener('click', ev => loadOlder('deliveries', ev.currentTarget));
  $('#log-older').addEventListener('click', ev => loadOlder('log', ev.currentTarget));
  $('#act-seg').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-tab]');
    if (!b) return;
    S.actTab = b.dataset.tab === 'deliv' ? 'deliv' : 'log';
    schedule();
  });

  /* ---------- what is waiting to be sent ---------- */

  function renderOut() {
    const chip = $('#out-chip');
    const wait = OUT.ops.filter(o => o.state === 'wait').length, stuck = OUT.ops.length - wait;
    chip.hidden = !S.me || !(wait + stuck);
    chip.textContent = stuck ? trf('{0} not sent', fmt(stuck)) : trf('{0} waiting', fmt(wait));
    chip.classList.toggle('bad', stuck > 0);
    if ($('#dlg-out').open) renderOutList();
  }
  function renderOutList() {
    const rows = OUT.ops.slice().sort((a, b) => num(a.seq) - num(b.seq));
    const kids = rows.map(o => {
      const stuck = o.state === 'stuck';
      const row = el('div', { class: 'orow', role: 'listitem' }, [
        el('div', { class: 'u-main' }, [
          el('strong', {}, document.createTextNode(opLabel(o))),
          el('span', {}, document.createTextNode([fmtStamp(o.at), stuck ? tr(o.why === 'changed' && o.args && o.args.p_data && o.args.p_data.change
            ? 'This line changed before the change went. Check it and save it again.' : explain({ code: o.why, info: o.info })) : ''].filter(Boolean).join(' · ')))
        ]),
        el('span', { class: 'pill ' + (stuck ? 's-locked' : 's-wait'), text: stuck ? 'Not sent' : 'Waiting to send' })
      ]);
      // A change the server turned down can be thrown away. So can an issue that has not gone out yet: with no service
      // there is nothing to undo, so that is how one entered by mistake is taken back.
      if ((stuck || o.fn === 'mm_issue_save') && OUT.confirm === o.id) {
        row.append(el('div', { class: 'confirm' }, [
          el('p', { text: 'Throw this change away?' }),
          el('button', { type: 'button', class: 'btn danger', 'data-out': 'drop-yes', 'data-id': o.id, text: 'Throw away' }),
          el('button', { type: 'button', class: 'btn', 'data-out': 'drop-no', 'data-id': o.id, text: 'Keep it' })
        ]));
      } else if (stuck) {
        // a count that moved is counted again: sending the old one again would be left alone the same way
        row.append(el('div', { class: 'req-act' }, [
          o.why === 'moved' || o.why === 'changed' ? null : el('button', { type: 'button', class: 'btn small issue', 'data-out': 'retry', 'data-id': o.id, text: 'Try again' }),
          el('button', { type: 'button', class: 'btn small quiet', 'data-out': 'drop', 'data-id': o.id, text: 'Throw away' })
        ].filter(Boolean)));
      } else if (o.fn === 'mm_issue_save') {
        row.append(el('div', { class: 'req-act' }, el('button', { type: 'button', class: 'btn small quiet', 'data-out': 'drop', 'data-id': o.id, text: 'Throw away' })));
      }
      return row;
    });
    if (!kids.length) kids.push(el('div', { class: 'empty' }, el('strong', { text: 'Nothing is waiting' })));
    $('#out-list').replaceChildren(...kids);
    $('#out-send').hidden = !OUT.ops.some(o => o.state === 'wait');
    $('#out-signout').hidden = !OUT.signout;
  }
  $('#out-chip').addEventListener('click', () => { OUT.signout = false; OUT.confirm = ''; renderOutList(); openDialog($('#dlg-out')); });
  $('#out-send').addEventListener('click', () => { kick(true); syncNow(); toast(S.online ? 'Sending.' : 'No service yet. It sends by itself when there is.'); });
  $('#out-list').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-out]');
    if (!b || b.disabled || !STORE) return;
    const o = OUT.ops.find(x => x.id === b.dataset.id), what = b.dataset.out;
    if (!o) return;
    if (what === 'drop') { OUT.confirm = o.id; renderOutList(); return; }
    if (what === 'drop-no') { OUT.confirm = ''; renderOutList(); return; }
    b.disabled = true;
    try {
      if (what === 'retry') {
        // a delivery that is tried again takes along its pictures, which were turned down only because it was
        const also = o.fn === 'mm_delivery_save' ? OUT.ops.filter(x => x.kind === 'photo' && x.state === 'stuck' && x.args && x.args.p_delivery === o.args.p_id) : [];
        for (const x of [o].concat(also)) {
          x.state = 'wait'; delete x.why; delete x.info;
          await STORE.outPut(x);
        }
        kick(true);
      } else if (what === 'drop-yes') {
        // a delivery that is thrown away takes its pictures with it
        const also = o.fn === 'mm_delivery_save' ? OUT.ops.filter(x => x.kind === 'photo' && x.args && x.args.p_delivery === o.args.p_id) : [];
        // while nothing is being sent: one that just went out cannot be taken back here
        const gone = await locked(async () => {
          if (!(await STORE.outAll()).some(x => x.id === o.id)) return true;
          for (const x of [o].concat(also)) { await STORE.outDel(x.id, x.pix || null); opGone(x.id); }
          return false;
        });
        OUT.confirm = '';
        if (gone) toast('It was already sent.');
      }
    } catch (e) {
      toast('This phone could not save. Try again.');
    }
    rebuild();
    schedule();
    renderOutList();
  });

  /* ---------- settings: account, language, users ---------- */

  const ROLES = { admin: 'Admin', material: 'Material manager', gf: 'General foreman', foreman: 'Foreman', other: 'Other' };
  const ALL_PERMS = ['inv', 'inv_edit', 'log', 'req', 'req_make', 'req_manage', 'req_issue', 'plan', 'plan_edit', 'recv'];
  // What a role starts with when an account is made. The admin can then tick or untick anything. The database holds
  // the same sets for View as (mm.role_perms in database-setup.sql): change both together.
  // A foreman sends material lists and sees their own. A general foreman also plans the look-ahead.
  // The material manager keeps the yard: issues what the crews ask for, receives deliveries with their paperwork, edits
  // materials, and sends lists for what the yard itself needs. They see what a crew is waiting for once the yard has it,
  // not the rest of the requests, and they do not order.
  const ROLE_PERMS = { admin: ALL_PERMS, material: ['inv', 'inv_edit', 'log', 'req_make', 'req_issue', 'recv'], gf: ['inv', 'req', 'req_make', 'plan', 'plan_edit'], foreman: ['inv', 'req_make'], other: [] };
  const U = { id: null };     // open user dialog (null id = new)
  const VIEW_ROLES = ['admin', 'material', 'gf', 'foreman', 'other'];
  // Admin: use this phone as another role, with the permissions that role starts with. The server changes what this
  // session is, and holds what the role starts with (mm.role_perms), so everything seen and everything refused is what
  // that role really gets. The page then opens where that person would. Needs service.
  async function setViewAs(role) {
    const pick = $('#view-as'), back = $('#as-exit');
    if (pick.disabled) return;
    pick.disabled = true; back.disabled = true;
    try {
      await call('mm_view_as', { p_role: role === 'admin' ? '' : role, p_perms: [] });
      S.reqDelete = null; S.reqConfirm = null;
      await syncNow();        // the answer carries the new role, and the page starts over with what it may see
      if (viewAs() === (role === 'admin' ? '' : role)) {
        setView(role === 'admin' ? 'settings' : homeView(), true);     // back to admin returns to this picker
        window.scrollTo(0, 0);
      }
    } catch (e) {
      toast(explain(e));
    } finally {
      pick.disabled = false; back.disabled = false;
      delete pick.dataset.sig;
      schedule();
    }
  }
  $('#view-as').addEventListener('change', ev => { if (VIEW_ROLES.indexOf(ev.target.value) >= 0) setViewAs(ev.target.value); });
  $('#as-exit').addEventListener('click', () => setViewAs('admin'));

  function renderSettings() {
    $('#me-name').textContent = S.me ? S.me.name : '';
    $('#me-role').textContent = S.me ? [tr(ROLES[S.me.role] || ''), S.me.username].filter(Boolean).join(' · ') : '';
    for (const b of $('#lang-seg').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.lang === LANG));
    const exp = { inventory: can('inv'), activity: can('log'), requests: can('plan'), reqs: can('req'), deliveries: can('recv'), usage: can('log') };
    for (const k of Object.keys(exp)) $('#exp-' + k).hidden = !exp[k];
    $('#card-export').hidden = !Object.keys(exp).some(k => exp[k]);
    const admin = isAdmin();
    // View as: for admins, and for an admin who is in another role's view right now
    const as = viewAs(), pick = $('#view-as'), sig = LANG + '|' + (as || 'admin');
    $('#card-view').hidden = !admin && !as;
    if ((admin || as) && pick.dataset.sig !== sig) {
      pick.replaceChildren(...VIEW_ROLES.map(k => el('option', { value: k, text: ROLES[k] })));
      pick.value = as || 'admin';
      pick.dataset.sig = sig;
    }
    $('#card-backup').hidden = !admin;
    if (!admin) $('#backup-state').textContent = '';
    $('#card-site').hidden = !admin;
    $('#card-users').hidden = !admin;
    $('#card-mail').hidden = !admin || !S.mail;
    if (admin && S.mail) renderMail();
    $('#card-areas').hidden = !admin;
    $('#card-costs').hidden = !admin;
    if (admin) renderIssueLists();
    if (!admin) {
      for (const id of ['#area-list', '#cost-list']) { $(id).replaceChildren(); delete $(id).dataset.sig; }
      for (const id of ['#area-add', '#cost-add']) $(id).value = '';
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
  /* Buildings or areas and cost codes (admins): the two lists the Issue form picks from. */
  const PICKS = { areas: { box: '#area-list', form: '#area-form', add: '#area-add', err: '#area-err' }, costs: { box: '#cost-list', form: '#cost-form', add: '#cost-add', err: '#cost-err' } };
  function renderIssueLists() {
    for (const k of Object.keys(PICKS)) {
      const box = $(PICKS[k].box), list = siteList(k), sig = LANG + '\n' + list.join('\n');
      if (box.dataset.sig === sig) continue;
      box.dataset.sig = sig;
      box.replaceChildren(...list.map(a => el('div', { class: 'mrow', role: 'listitem' }, [
        el('span', null, a),
        el('button', { type: 'button', class: 'btn small quiet', 'data-pick-del': a, text: 'Remove' })
      ])));
    }
  }
  // Saves both lists whole, with one of them changed. Each list is kept in order, a name once.
  async function saveIssueList(k, list) {
    const seen = new Set(), tidy = [];
    for (const a of list) { const v = up(a).slice(0, 60); if (v && !seen.has(v)) { seen.add(v); tidy.push(v); } }
    tidy.sort(collator.compare);
    const data = { areas: siteList('areas'), costs: siteList('costs') };
    data[k] = tidy;
    const out = await call('mm_issue_lists', { p_data: data });
    S.site = Object.assign({}, S.site || {}, { areas: Array.isArray(out.areas) ? out.areas : data.areas, costs: Array.isArray(out.costs) ? out.costs : data.costs });
    schedule();
  }
  for (const k of Object.keys(PICKS)) {
    const P = PICKS[k], form = $(P.form), box = $(P.add), err = $(P.err);
    const add = async names => {
      const fresh = names.map(up).filter(Boolean);
      showErr(err, '');
      if (!fresh.length) return;
      if (siteList(k).length + fresh.length > 400) { showErr(err, 'A list holds 400 names.'); return; }
      busy(form, true);
      try {
        await saveIssueList(k, siteList(k).concat(fresh));
        box.value = '';
      } catch (e) {
        showErr(err, explain(e));
      } finally {
        busy(form, false);
        box.focus();
      }
    };
    form.addEventListener('submit', ev => { ev.preventDefault(); add([box.value]); });
    // Several lines pasted at once are several names.
    box.addEventListener('paste', ev => {
      const t = ev.clipboardData ? ev.clipboardData.getData('text') : '';
      if (!/[\r\n]/.test(t.trim())) return;
      ev.preventDefault();
      add(t.split(/[\r\n]+/));
    });
    $(P.box).addEventListener('click', async ev => {
      const b = ev.target.closest('[data-pick-del]');
      if (!b || b.disabled) return;
      b.disabled = true;
      showErr(err, '');
      try {
        await saveIssueList(k, siteList(k).filter(a => a !== b.dataset.pickDel));
      } catch (e) {
        b.disabled = false;
        showErr(err, explain(e));
      }
    });
  }

  /* ---------- what was issued against each cost code, as an Excel file ---------- */

  // Every issue with its day from one day through another: the server's, with what is still waiting on this phone.
  async function issuesBetween(from, to) {
    const a = dayStart(from), by = new Map();
    try {
      for (let off = 0; off < 200000;) {
        const out = await call('mm_range', { p_what: 'log', p_before: null, p_from: a, p_limit: 500, p_offset: off });
        const rows = Array.isArray(out.rows) ? out.rows : [];
        for (const e of rows) by.set(e.id, e);
        off += rows.length;
        if (!out.more || !rows.length) break;
      }
    } catch (e) {
      if (e.code !== 'unavailable') throw e;      // with no service the file is made from what the phone holds
    }
    for (const e of S.log) by.set(e.id, e);
    return Array.from(by.values()).filter(e => e.kind === 'issue' && !e.undone && (e.date || isoOf(e.at)) >= from && (e.date || isoOf(e.at)) <= to);
  }
  function usageBook(list, from, to) {
    const GRAY = 'D9D9D9';
    const B = XL.book({ name: 'Calibri', sz: 11 }, { name: 'Calibri', sz: 11 });
    const st = {
      title: B.style({ font: { b: 1, sz: 14 } }),
      head: B.style({ font: { b: 1 }, fill: GRAY, border: 'lrtb', h: 'center', v: 'center', wrap: 1 }),
      text: B.style({ border: 'lrtb', v: 'center' }),
      whole: B.style({ border: 'lrtb', fmt: 3, h: 'right', v: 'center' }),
      two: B.style({ border: 'lrtb', fmt: 4, h: 'right', v: 'center' })
    };
    const sums = new Map();
    for (const e of list) {
      const key = (e.cost || '') + '\u0001' + (e.itemName || '') + '\u0001' + (e.unit || '');
      const s = sums.get(key);
      if (s) s.qty = round4(s.qty + num(e.qty)); else sums.set(key, { cost: e.cost || '', name: e.itemName || '', unit: e.unit || '', qty: num(e.qty) });
    }
    // issues that carry no cost code come last
    const rows = Array.from(sums.values()).sort((x, y) => (x.cost ? 0 : 1) - (y.cost ? 0 : 1) || collator.compare(x.cost, y.cost) || collator.compare(x.name, y.name));
    const job = jobCode(), sh = B.sheet('Usage');
    sh.cols = [34, 52, 12, 12];
    sh.row(0, 21); sh.set(0, 0, (job ? job + ' ' : '') + 'Usage by Cost Code ' + usDay(from) + ' to ' + usDay(to), st.title);
    const H = 2;
    sh.row(H, 30);
    ['COST CODE', 'MATERIAL', 'QUANTITY', 'UNIT'].forEach((h, c) => sh.set(H, c, h, st.head));
    let r = H + 1;
    for (const x of rows) {
      sh.set(r, 0, x.cost, st.text);
      sh.set(r, 1, x.name, st.text);
      sh.set(r, 2, x.qty, wholeOr2(x.qty, st.whole, st.two));
      sh.set(r, 3, x.unit, st.text);
      r++;
    }
    sh.filter = [H, 0, r - 1, 3];
    sh.freeze = [H + 1, 1];
    sh.fitWidth = true; sh.titles = [H, H];
    return B;
  }
  $('#exp-usage').addEventListener('click', () => {
    if (!can('log')) return;
    $('#ux-from').value = addDays(today(), -29);
    $('#ux-to').value = today();
    showErr($('#ux-err'), '');
    busy($('#ux-form'), false);
    openDialog($('#dlg-ux'));
    $('#ux-heading').focus();
  });
  $('#ux-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const form = ev.currentTarget, err = $('#ux-err');
    const from = $('#ux-from').value, to = $('#ux-to').value, day = /^\d{4}-\d{2}-\d{2}$/;
    if (!day.test(from) || !day.test(to) || from > to) { showErr(err, 'Pick the first and the last day.'); return; }
    showErr(err, '');
    busy(form, true);
    const mine = S.token;
    try {
      const list = await issuesBetween(from, to);
      if (S.token !== mine) return;
      if (!list.length) { showErr(err, 'Nothing was issued in those dates.'); return; }
      await S.downloads.save({ filename: fileName('Usage by Cost Code'), data: usageBook(list, from, to).blob() });
      closeDialog($('#dlg-ux'));
    } catch (e) {
      showErr(err, e && e.code ? explain(e) : 'The file could not be saved from this view.');
    } finally {
      busy(form, false);
    }
  });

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
  // Being able to change something includes seeing it, and issuing what was requested includes issuing, so the boxes move
  // together. The server does the same.
  const PERM_NEEDS = { inv_edit: 'inv', req_issue: 'inv_edit', req_manage: 'req', plan_edit: 'plan' };
  $('#us-perms').addEventListener('change', ev => {
    const c = ev.target, box = v => $('#us-perms').querySelector('input[value="' + v + '"]');
    if (!c || c.type !== 'checkbox') return;
    const off = v => { for (const k of Object.keys(PERM_NEEDS)) if (PERM_NEEDS[k] === v) { box(k).checked = false; off(k); } };
    if (c.checked) for (let k = PERM_NEEDS[c.value]; k; k = PERM_NEEDS[k]) box(k).checked = true;
    else off(c.value);
  });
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
        // req_issue_box: this form has the "Issue crews' requests" box (mm_user_save keeps it for a page that does not)
        p_id: U.id, p_username: user, p_name: name, p_role: role, p_perms: (role === 'admin' ? [] : perms).concat('req_issue_box'),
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
  async function signOutNow() {
    const t = S.token;
    signedOut('');
    try { await rpc('mm_logout', { p_token: t }); } catch (e) { /* this device is signed out either way */ }
  }
  $('#btn-signout').addEventListener('click', () => {
    // Changes still waiting stay on this phone and go out when the same person signs in again. They are shown first.
    if (OUT.ops.length) { OUT.signout = true; OUT.confirm = ''; renderOutList(); openDialog($('#dlg-out')); return; }
    signOutNow();
  });
  $('#out-signout').addEventListener('click', signOutNow);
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
  $('#f-section').addEventListener('change', ev => { S.section = ev.target.value; S.area = ''; schedule(); });
  $('#f-type').addEventListener('change', ev => { S.type = ev.target.value; schedule(); });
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
  $('#count-line').addEventListener('click', ev => {
    if (!ev.target.closest('#clear-filters')) return;
    S.q = ''; S.type = ''; S.section = ''; S.status = 'all';
    $('#q').value = '';
    schedule();
  });
  $('#rows').addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]');
    if (!b || b.disabled) return;
    if (b.dataset.act === 'edit') openItem(b.dataset.id);
    else if (b.dataset.act === 'request') openList(S.items.get(b.dataset.id));
    else if (b.dataset.act === 'count') openCount(b.dataset.id);
    else if (b.dataset.act === 'issue') openIssue({ item: b.dataset.id });
    else if (can('recv')) openRecv({ item: b.dataset.id });
    else openTxn(b.dataset.id);
  });
  $('#btn-add').addEventListener('click', () => openItem(null));
  $('#log-q').addEventListener('input', ev => { S.logQ = ev.target.value; schedule(); });
  $('#log-kind').addEventListener('change', ev => { S.logKind = ev.target.value; schedule(); });
  $('#log').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-undo], [data-undo-all], [data-undo-yes], [data-undo-no]');
    if (!b || b.disabled || !S.canWrite) return;
    if (b.dataset.undoAll) { S.undoAll = b.dataset.undoAll; schedule(); return; }
    if (b.dataset.undoNo) { S.undoAll = ''; schedule(); return; }
    if (b.dataset.undoYes) {
      const list = issueEntries(b.dataset.undoYes);
      busy(b.closest('.confirm'), true);
      let n = 0, queued = false;
      try {
        for (const e of list) { const out = await undoEntry(e); n++; queued = queued || !!(out && out.queued); }
        toast(trf('Undone. {0} lines are back in the yard.', fmt(n)), queued);
      } catch (e) {
        toast(explain(e));
      }
      S.undoAll = '';
      schedule();
      return;
    }
    const entry = S.log.find(e => e.id === b.dataset.undo);
    if (!entry) return;
    b.disabled = true;
    try {
      const out = await undoEntry(entry);
      toast(trf('Undone. {0} is back to its earlier count.', entry.itemName || tr('The material')), out && out.queued);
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
  window.addEventListener('hashchange', () => { setView(location.hash.slice(1), false); });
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
  // Something typed into a box on the page itself and not saved yet. A box that shows a saved value counts once it
  // differs from it. The search boxes do not count: they hold nothing to lose.
  function typedOnPage() {
    for (const n of document.querySelectorAll('input, textarea')) {
      if (/^(search|hidden|checkbox|radio|file|button|submit)$/.test(n.type) || n.closest('dialog, #gate')) continue;
      if (n.dataset.sig !== undefined ? n.value !== n.dataset.sig : n.value.trim() !== '') return true;
    }
    return false;
  }
  // Mid-entry: a form is open, something is typed and not saved, a sign-in is half typed, or the screen was touched in
  // the last half minute.
  function midEntry() {
    if (document.querySelector('dialog[open]')) return true;
    if (S.gate && ($('#gate-user').value || $('#gate-pass').value || $('#gate-name').value)) return true;
    if (!S.gate && typedOnPage()) return true;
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

  /* ---------- opening with no service: the app's own files are kept on the phone (sw.js) ---------- */

  function keepShell() {
    if (!('serviceWorker' in navigator) || !VERSION || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    // The background sender found the app open: the app sends, so nothing goes twice.
    navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.type === 'flush') { kick(true); syncNow(); } });
    // Once the page has loaded everything it uses, the worker is told what to keep.
    const tell = () => {
      // must: the page and its own scripts. extra: everything else it used, kept when it can be.
      const must = new Set(['index.html']);
      for (const n of document.querySelectorAll('script[src]')) if (n.src.indexOf(location.origin + '/') === 0) must.add(n.src);
      const extra = new Set(['./', 'manifest.json', 'assets/magnum-logo-horizontal-blue.png', 'assets/magnum-logo-horizontal-white.png',
        'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png']);
      for (const n of document.querySelectorAll('script[src], link[rel~="stylesheet"][href], link[rel~="icon"][href], link[rel~="manifest"][href], img[src]')) extra.add(n.src || n.href);
      try { for (const e of performance.getEntriesByType('resource')) if (e.initiatorType !== 'fetch' && e.initiatorType !== 'xmlhttprequest') extra.add(e.name); } catch (e) { /* the list above is enough to open */ }
      const keepable = u => u && !/supabase\.co|version\.json|sw\.js|^data:|^blob:/.test(u);
      navigator.serviceWorker.ready.then(reg => {
        if (reg.active) reg.active.postMessage({ type: 'shell', version: VERSION, urls: Array.from(must).filter(keepable), extra: Array.from(extra).filter(keepable) });
      }).catch(() => {});
    };
    if (document.readyState === 'complete') setTimeout(tell, 3000); else window.addEventListener('load', () => setTimeout(tell, 3000));
  }
  keepShell();

  if (VIEWS.indexOf(location.hash.slice(1)) >= 0) { S.view = location.hash.slice(1); S.viewSet = true; }
  $('#gate-lang').textContent = LANG === 'es' ? 'English' : 'Español';
  $('#gate-lang').lang = LANG === 'es' ? 'en' : 'es';
  start();
})();
