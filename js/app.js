(function () {
  'use strict';

  var root = document.documentElement;
  var CLAVE_JUGADOS = 'minijuegos:jugados';
  var CLAVE_TEMA = 'minijuegos:tema';
  var CLAVE_VISITAS = 'minijuegos:visitas';
  var DIAS_RANKING = 30;
  var MAX_RANKING = 8;

  /* ---------- Almacenamiento seguro (puede fallar en modo privado) ---------- */
  function leer(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch (e) {}
  }

  /* ---------- Fecha local (AAAA-MM-DD), para reiniciar a la medianoche ---------- */
  function hoy() { return fechaTexto(new Date()); }
  function fechaTexto(d) {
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
  var copias = {}; // id -> tarjeta repetida en "Más jugados" (no suma en el contador)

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
    var cuenta = juegos.filter(function (li) { return estado.ids.indexOf(li.dataset.id) !== -1; }).length;
    juegos.concat(Object.keys(copias).map(function (id) { return copias[id]; })).forEach(function (li) {
      var jugado = estado.ids.indexOf(li.dataset.id) !== -1;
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

  /* Pendientes primero: los jugados pasan al final de su sección.
     Se reordena al cargar y al volver a la página (no en el momento del clic,
     para que la tarjeta no se mueva debajo del dedo). */
  juegos.forEach(function (li, i) { li.dataset.orden = i; });

  function ordenarJugados() {
    document.querySelectorAll('.juegos').forEach(function (ul) {
      if (ul === listaRanking) return; // "Más jugados" mantiene el orden del ranking
      var items = Array.prototype.slice.call(ul.children);
      var ordenados = items.slice().sort(function (a, b) {
        var ja = estado.ids.indexOf(a.dataset.id) !== -1 ? 1 : 0;
        var jb = estado.ids.indexOf(b.dataset.id) !== -1 ? 1 : 0;
        return (ja - jb) || (a.dataset.orden - b.dataset.orden);
      });
      var cambio = ordenados.some(function (li, i) { return li !== items[i]; });
      if (cambio) ordenados.forEach(function (li) { ul.appendChild(li); });
    });
  }

  /* ---------- Más jugados: cuántas veces se abrió cada juego en los últimos 30 días ----------
     Se guarda por día: { "AAAA-MM-DD": { "id-del-juego": veces } } */
  var listaRanking = document.getElementById('mas-jugados-lista');
  var notaRanking = document.getElementById('mas-jugados-nota');
  var notaVacia = notaRanking.textContent;

  function cargarVisitas() {
    var datos = null;
    try { datos = JSON.parse(leer(CLAVE_VISITAS)); } catch (e) {}
    var d = new Date();
    var desde = fechaTexto(new Date(d.getFullYear(), d.getMonth(), d.getDate() - DIAS_RANKING + 1));
    var vigentes = {};
    Object.keys(datos || {}).forEach(function (fecha) {
      if (fecha >= desde && datos[fecha] && typeof datos[fecha] === 'object') vigentes[fecha] = datos[fecha];
    });
    return vigentes;
  }

  function sumarVisita(id) {
    var visitas = cargarVisitas();
    var dia = visitas[hoy()] || (visitas[hoy()] = {});
    dia[id] = (dia[id] || 0) + 1;
    guardar(CLAVE_VISITAS, JSON.stringify(visitas));
  }

  // Igual que el orden de las secciones, se actualiza al cargar y al volver a la página.
  function pintarRanking() {
    var visitas = cargarVisitas();
    var ranking = juegos.map(function (li) {
      var r = { li: li, id: li.dataset.id, veces: 0, ultima: '' };
      Object.keys(visitas).forEach(function (fecha) {
        var n = Number(visitas[fecha][r.id]) || 0;
        r.veces += n;
        if (n && fecha > r.ultima) r.ultima = fecha;
      });
      return r;
    }).filter(function (r) { return r.veces > 0; }).sort(function (a, b) {
      // Si empatan, primero el que se jugó más recientemente.
      return (b.veces - a.veces) || (a.ultima < b.ultima ? 1 : a.ultima > b.ultima ? -1 : 0) || (a.li.dataset.orden - b.li.dataset.orden);
    }).slice(0, MAX_RANKING);

    var tarjetas = ranking.map(function (r) {
      var li = copias[r.id];
      if (!li) {
        li = copias[r.id] = r.li.cloneNode(true);
        var nuevo = document.createElement('span');
        nuevo.className = 'juego-veces';
        li.querySelector('.juego-texto').appendChild(nuevo);
        conectar(li);
      }
      li.querySelector('.juego-veces').textContent = r.veces === 1 ? '1 vez' : r.veces + ' veces';
      return li;
    });

    var actuales = Array.prototype.slice.call(listaRanking.children);
    var cambio = actuales.length !== tarjetas.length || tarjetas.some(function (li, i) { return li !== actuales[i]; });
    if (cambio) {
      listaRanking.textContent = '';
      tarjetas.forEach(function (li) { listaRanking.appendChild(li); });
    }
    notaRanking.textContent = tarjetas.length ? 'Los que más abriste en los últimos ' + DIAS_RANKING + ' días.' : notaVacia;
    pintarJugados();
  }

  function revisarCambioDeDia() {
    if (estado.fecha !== hoy()) {
      estado = { fecha: hoy(), ids: [] };
      guardarJugados();
      pintarRanking();
      ordenarJugados();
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

  function conectar(li) {
    var id = li.dataset.id;
    var link = li.querySelector('.juego-link');
    var boton = li.querySelector('.juego-check');

    // Al abrir un juego (clic normal, Ctrl+clic o clic con la rueda) se marca como jugado
    // y suma una visita para "Más jugados". El círculo solo marca: no suma visitas.
    function abrir() { sumarVisita(id); marcar(id, true); }
    link.addEventListener('click', abrir);
    link.addEventListener('auxclick', function (e) { if (e.button === 1) abrir(); });

    boton.addEventListener('click', function () {
      marcar(id, estado.ids.indexOf(id) === -1);
    });

    // Si un ícono no carga, se oculta para no dejar un hueco roto.
    var icono = li.querySelector('.juego-icono');
    if (icono) icono.addEventListener('error', function () { icono.style.visibility = 'hidden'; });
  }
  juegos.forEach(conectar);

  // Sincroniza si hay otra pestaña de la página abierta.
  window.addEventListener('storage', function (e) {
    if (e.key === CLAVE_JUGADOS) { estado = cargarJugados(); pintarJugados(); if (document.hidden) ordenarJugados(); }
    if (e.key === CLAVE_VISITAS && document.hidden) pintarRanking();
    if (e.key === CLAVE_TEMA) { aplicarTema(leer(CLAVE_TEMA) || 'auto'); }
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { estado = cargarJugados(); revisarCambioDeDia(); pintarRanking(); ordenarJugados(); marcarCategoriaActiva(); }
  });
  setInterval(revisarCambioDeDia, 60 * 1000);

  /* ---------- Categoría activa en la barra fija ---------- */
  var barra = document.querySelector('.barra-fija');
  var indice = document.querySelector('.indice');
  var enlacesIndice = Array.prototype.slice.call(document.querySelectorAll('.indice a'));
  var secciones = enlacesIndice.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var activa = null;

  function marcarCategoriaActiva() {
    var limite = barra.getBoundingClientRect().bottom + 24;
    var nueva = null;
    secciones.forEach(function (s, i) {
      if (s && s.getBoundingClientRect().top <= limite) nueva = i;
    });
    // Al llegar al final de la página, la última sección queda activa.
    var alFinal = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (alFinal && window.scrollY > 0) nueva = secciones.length - 1;
    if (nueva === activa) return;
    activa = nueva;
    enlacesIndice.forEach(function (a, i) {
      if (i === nueva) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    // En pantallas chicas, desliza la barra para que se vea la categoría activa.
    if (nueva !== null) {
      var a = enlacesIndice[nueva];
      var izq = a.offsetLeft - indice.offsetLeft;
      if (izq < indice.scrollLeft || izq + a.offsetWidth > indice.scrollLeft + indice.clientWidth - 24) {
        indice.scrollLeft = Math.max(0, izq - 8);
      }
    }
  }

  window.addEventListener('scroll', marcarCategoriaActiva, { passive: true });
  window.addEventListener('resize', marcarCategoriaActiva);

  /* ---------- App instalable (funciona también sin conexión) ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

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
  pintarRanking();
  ordenarJugados();
  marcarCategoriaActiva();
  aplicarTema(root.dataset.tema);
})();
