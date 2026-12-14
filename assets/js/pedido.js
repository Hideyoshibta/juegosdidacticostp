(function () {
  // Enlace CSV de la pestaña "Rastreo" publicada desde Google Sheets
  // (Archivo > Compartir > Publicar en la Web > Rastreo > .csv). Vacío = solo funciona el pedido de prueba.
  var FUENTE = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQUFlebrWbrJx86i0IyCja_qr1iVNz4JrdnxtoNCKbgznO_EfYrgcBSUOGRN6BtRcNhNGJXLSD9g1uI/pub?gid=1962026167&single=true&output=csv';

  var PRUEBA = [{ codigo: 'TP-0000-DEMO', estado: 'En camino', combo: 'Trío completo', actualizado: '14/12/2026', nota: 'Llega hoy entre 2 y 6 p. m.' }];

  var PASOS = [
    { estado: 'Confirmado', titulo: 'Pedido confirmado', cubi: '¡Recibí tu pedido! Ya lo tengo anotado.' },
    { estado: 'Pago recibido', titulo: 'Pago recibido', cubi: '¡Gracias! Tu pago llegó y ya preparo todo.' },
    { estado: 'Empacando', titulo: 'Empacando tus cubos', cubi: 'Estoy revisando cada cubo a mano para que lleguen perfectos.' },
    { estado: 'En camino', titulo: 'En camino', cubi: '¡Tus cubos van en camino! Ya casi llegan.' },
    { estado: 'Entregado', titulo: 'Entregado', cubi: '¡Llegaron! Que tu peque aprenda jugando.' }
  ];

  function limpiar(texto) {
    var t = String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (/^TP\d{4}[A-Z0-9]{4}$/.test(t)) return 'TP-' + t.slice(2, 6) + '-' + t.slice(6);
    return String(texto || '').trim().toUpperCase();
  }

  function leerCSV(texto) {
    var filas = [], fila = [], campo = '', comillas = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (comillas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') comillas = false;
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === ',') { fila.push(campo); campo = ''; }
      else if (c === '\n') { fila.push(campo); filas.push(fila); fila = []; campo = ''; }
      else if (c !== '\r') campo += c;
    }
    if (campo || fila.length) { fila.push(campo); filas.push(fila); }
    var cab = (filas.shift() || []).map(function (h) { return h.trim().toLowerCase(); });
    return filas.map(function (f) {
      var o = {};
      cab.forEach(function (h, j) { o[h] = (f[j] || '').trim(); });
      return o;
    }).filter(function (o) { return o.codigo; });
  }

  function cargarPedidos() {
    if (!FUENTE) return Promise.resolve(PRUEBA);
    var url = FUENTE + (FUENTE.indexOf('?') > -1 ? '&' : '?') + 'v=' + Date.now();
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) { return leerCSV(t).concat(PRUEBA); });
  }

  function el(etiqueta, clase, texto) {
    var n = document.createElement(etiqueta);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  function mostrarMensaje(caja, titulo, texto) {
    caja.innerHTML = '';
    var tarjeta = el('div', 'rastreo-tarjeta rastreo-aviso');
    tarjeta.appendChild(el('h2', null, titulo));
    tarjeta.appendChild(el('p', null, texto));
    caja.appendChild(tarjeta);
  }

  function mostrarPedido(caja, p) {
    var indice = -1;
    PASOS.forEach(function (paso, i) { if (paso.estado.toLowerCase() === (p.estado || '').toLowerCase()) indice = i; });
    caja.innerHTML = '';
    var tarjeta = el('article', 'rastreo-tarjeta');

    var cabeza = el('div', 'rastreo-cabeza');
    var datos = el('div');
    datos.appendChild(el('p', 'rastreo-codigo', p.codigo));
    datos.appendChild(el('h2', null, indice > -1 ? PASOS[indice].titulo : (p.estado || 'En proceso')));
    if (p.combo) datos.appendChild(el('p', 'rastreo-combo', p.combo));
    if (p.actualizado) datos.appendChild(el('p', 'rastreo-fecha', 'Actualizado el ' + p.actualizado));
    cabeza.appendChild(datos);
    var cubi = el('figure', 'rastreo-cubi');
    var img = document.createElement('img');
    img.src = 'assets/img/cubi/cubi-hero-480.webp';
    img.width = 480; img.height = 721; img.alt = '';
    cubi.appendChild(img);
    cabeza.appendChild(cubi);
    tarjeta.appendChild(cabeza);

    if (indice > -1) tarjeta.appendChild(el('p', 'rastreo-burbuja', PASOS[indice].cubi));
    if (p.nota) tarjeta.appendChild(el('p', 'rastreo-nota', p.nota));

    var lista = el('ol', 'rastreo-pasos');
    lista.setAttribute('aria-label', 'Estados del pedido');
    PASOS.forEach(function (paso, i) {
      var clase = i < indice ? 'hecho' : (i === indice ? 'actual' : 'pendiente');
      var li = el('li', clase);
      li.appendChild(el('span', 'rastreo-punto', i < indice ? '✓' : String(i + 1)));
      li.appendChild(el('span', 'rastreo-paso', paso.titulo));
      if (i === indice) li.setAttribute('aria-current', 'step');
      lista.appendChild(li);
    });
    tarjeta.appendChild(lista);
    caja.appendChild(tarjeta);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('formRastreo');
    var campo = document.getElementById('codigo');
    var caja = document.getElementById('resultado');
    var boton = form.querySelector('button');

    function buscar(codigo) {
      codigo = limpiar(codigo);
      if (!codigo) {
        mostrarMensaje(caja, 'Escribe tu código', 'Lo encuentras en el mensaje de WhatsApp de tu pedido.');
        campo.focus();
        return;
      }
      campo.value = codigo;
      try { history.replaceState(null, '', '?codigo=' + encodeURIComponent(codigo)); } catch (e) {}
      boton.disabled = true;
      mostrarMensaje(caja, 'Buscando tu pedido…', 'Un momento, Cubi está revisando.');
      cargarPedidos().then(function (pedidos) {
        var p = null;
        pedidos.forEach(function (x) { if (limpiar(x.codigo) === codigo) p = x; });
        if (p) mostrarPedido(caja, p);
        else mostrarMensaje(caja, 'No encontramos ese código', 'Revisa que esté igual al que te enviamos por WhatsApp. Si lo acabamos de crear, puede tardar unos minutos en aparecer.');
      }).catch(function () {
        mostrarMensaje(caja, 'No pudimos consultar el pedido', 'Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.');
      }).then(function () { boton.disabled = false; });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      buscar(campo.value);
    });

    var inicial = new URLSearchParams(location.search).get('codigo');
    if (inicial) buscar(inicial);
  });
})();
