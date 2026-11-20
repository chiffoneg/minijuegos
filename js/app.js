(function () {
  'use strict';

  var root = document.documentElement;
  var CLAVE_JUGADOS = 'minijuegos:jugados';
  var CLAVE_TEMA = 'minijuegos:tema';

  /* ---------- Almacenamiento seguro (puede fallar en modo privado) ---------- */
  function leer(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch (e) {}
  }

  /* ---------- Fecha local (AAAA-MM-DD), para reiniciar a la medianoche ---------- */
  function hoy() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  /* ---------- Fecha en la cabecera ---------- */
  var fechaMostrada = '';
  function pintarFecha() {
    var el = document.getElementById('fecha');
    if (!el) return;
    var texto = new Date().toLocaleDateString('es-AR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    texto = texto.charAt(0).toUpperCase() + texto.slice(1);
    if (texto !== fechaMostrada) {
      el.textContent = texto;
      fechaMostrada = texto;
    }
  }

  /* ---------- Juegos jugados hoy ---------- */
  var juegos = Array.prototype.slice.call(document.querySelectorAll('.juego'));

  function cargarJugados() {
    var datos = null;
    try { datos = JSON.parse(leer(CLAVE_JUGADOS)); } catch (e) {}
    if (!datos || datos.fecha !== hoy() || !Array.isArray(datos.ids)) {
      return { fecha: hoy(), ids: [] };
    }
    return datos;
  }

  var estado = cargarJugados();

  function guardarJugados() {
    guardar(CLAVE_JUGADOS, JSON.stringify(estado));
  }

  function pintarJugados() {
    var cuenta = 0;
    juegos.forEach(function (li) {
      var jugado = estado.ids.indexOf(li.dataset.id) !== -1;
      if (jugado) cuenta++;
      li.classList.toggle('jugado', jugado);
      var boton = li.querySelector('.juego-check');
      if (boton) {
        boton.setAttribute('aria-pressed', jugado ? 'true' : 'false');
        boton.title = jugado ? 'Jugado hoy (tocá para desmarcar)' : 'Marcar como jugado hoy';
      }
    });
    var total = juegos.length;
    document.getElementById('progreso-cuenta').textContent = cuenta;
    document.getElementById('progreso-total').textContent = total;
    document.getElementById('progreso-relleno').style.width = (total ? (cuenta / total) * 100 : 0) + '%';
    document.getElementById('progreso').classList.toggle('completo', total > 0 && cuenta === total);
  }

  function revisarCambioDeDia() {
    if (estado.fecha !== hoy()) {
      estado = { fecha: hoy(), ids: [] };
      guardarJugados();
      pintarJugados();
    }
    pintarFecha();
  }

  function marcar(id, jugado) {
    revisarCambioDeDia();
    var i = estado.ids.indexOf(id);
    if (jugado && i === -1) estado.ids.push(id);
    if (!jugado && i !== -1) estado.ids.splice(i, 1);
    guardarJugados();
    pintarJugados();
  }

  juegos.forEach(function (li) {
    var id = li.dataset.id;
    var link = li.querySelector('.juego-link');
    var boton = li.querySelector('.juego-check');

    // Al abrir un juego (clic normal, Ctrl+clic o clic con la rueda) se marca como jugado.
    link.addEventListener('click', function () { marcar(id, true); });
    link.addEventListener('auxclick', function (e) { if (e.button === 1) marcar(id, true); });

    boton.addEventListener('click', function () {
      marcar(id, estado.ids.indexOf(id) === -1);
    });

    // Si un ícono no carga, se oculta para no dejar un hueco roto.
    var icono = li.querySelector('.juego-icono');
    if (icono) icono.addEventListener('error', function () { icono.style.visibility = 'hidden'; });
  });

  // Sincroniza si hay otra pestaña de la página abierta.
  window.addEventListener('storage', function (e) {
    if (e.key === CLAVE_JUGADOS) { estado = cargarJugados(); pintarJugados(); }
    if (e.key === CLAVE_TEMA) { aplicarTema(leer(CLAVE_TEMA) || 'auto'); }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { estado = cargarJugados(); revisarCambioDeDia(); pintarJugados(); }
  });
  setInterval(revisarCambioDeDia, 60 * 1000);

  /* ---------- Tema claro / oscuro / automático ---------- */
  var TEMAS = ['auto', 'claro', 'oscuro'];
  var ETIQUETAS = { auto: 'Automático', claro: 'Claro', oscuro: 'Oscuro' };
  var ICONOS = { auto: '◐', claro: '☀', oscuro: '☾' };
  var botonTema = document.getElementById('boton-tema');

  function aplicarTema(tema) {
    if (TEMAS.indexOf(tema) === -1) tema = 'auto';
    root.dataset.tema = tema;
    botonTema.querySelector('.boton-tema-texto').textContent = ETIQUETAS[tema];
    botonTema.querySelector('.boton-tema-icono').textContent = ICONOS[tema];
    botonTema.setAttribute('aria-label', 'Tema: ' + ETIQUETAS[tema] + '. Tocá para cambiarlo.');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.body).backgroundColor);
  }

  botonTema.addEventListener('click', function () {
    var actual = TEMAS.indexOf(root.dataset.tema);
    var siguiente = TEMAS[(actual + 1) % TEMAS.length];
    guardar(CLAVE_TEMA, siguiente);
    aplicarTema(siguiente);
  });

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var alCambiar = function () { if (root.dataset.tema === 'auto') aplicarTema('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', alCambiar);
    else if (mq.addListener) mq.addListener(alCambiar);
  }

  /* ---------- Inicio ---------- */
  pintarFecha();
  pintarJugados();
  aplicarTema(root.dataset.tema);
})();
