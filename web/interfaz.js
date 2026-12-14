// =============================================================================
// interfaz.js
// La pantalla del juego: arma la página, escucha los clics y vuelve a dibujar.
//
// Esta parte no calcula reglas ni costos: todo eso lo hace el motor (la clase
// Partida). Aquí solo se muestra lo que el motor responde.
//
// Distribución de la pantalla:
//   arriba   [NV 3] [letrero con la ruta] [$19 / $22]
//            (deshacer) (reiniciar) (pista)
//   centro   el mapa (ver mapa.js)
//   abajo    gorras de operador, o los controles de la ruta
//            [Operadores] [Ruta] [¡TERMINAR!]
//
// Todo lo que cambia en pantalla está guardado en el objeto "juego".
// Cada vez que el jugador hace algo, se cambia "juego" y se llama a dibujar().
// =============================================================================

import { COLORES_OPERADOR, CLAVE_PROGRESO, colorDeViaje, escaparTexto, nombreEstacion } from './utilidades.js';
import { configurarImagenes, imagen, gorra, claseConImagen } from './imagenes.js';
import { olvidarFondo } from './fondo.js';
import { dibujarMapa } from './mapa.js';
import { htmlVentanaInicio, htmlVentanaResultado } from './ventanas.js';
import { CLAVE_TUTORIAL, avanzarTutorialSiSePuede, dibujarTutorial } from './tutorial.js';


// Arranca el juego.
//   opciones.Partida   la clase Partida del motor
//   opciones.niveles   lista con el JSON de cada nivel
//   opciones.raiz      el elemento de la página donde se dibuja todo
//   opciones.dibujos   dibujos provisionales (dibujos.js)
//   opciones.recursos  imágenes disponibles: nombre -> dirección
export function iniciarInterfaz(opciones) {
  const Partida = opciones.Partida;
  const niveles = opciones.niveles;
  const raiz = opciones.raiz;
  let recursos = opciones.recursos;
  if (recursos === undefined) {
    recursos = {};
  }
  configurarImagenes(recursos, opciones.dibujos);


  // ---------------------------------------------------------------------------
  // Estado de la pantalla
  // ---------------------------------------------------------------------------

  const juego = {
    raiz: raiz,
    indice: 0,               // nivel actual (0 = nivel 1)
    partida: null,           // la Partida del nivel actual
    herramienta: 'operador', // 'operador' (pintar) o 'ruta' (trazar)
    operador: 1,             // gorra elegida (0 = borrador)
    viaje: 0,                // viaje que se está trazando
    menu: null,              // menú abierto: null, 'niveles' o 'pista'
    intro: false,            // ventana de inicio abierta
    aviso: null,             // texto de la pista, si está abierta
    mensaje: null,           // mensaje corto abajo: { texto, tipo }
    resultado: null,         // lo que devolvió partida.terminar()
    verSolucion: false,      // mostrando la solución óptima
    superados: leerProgreso(),
    flotante: null,          // el "+$X" que flota: { id, texto, sube }
    tutorial: null,          // paso del tutorial (null = no hay tutorial)
  };
  let temporizadorMensaje = null;


  // ---------------------------------------------------------------------------
  // Estructura fija de la página
  // ---------------------------------------------------------------------------

  let html = '<div class="app">';

  // Cabecera.
  html += '<header class="cabecera" id="cabecera">';
  html += '<div class="grupo-nivel">';
  html += '<button type="button" class="placa nivel" data-accion="menu-niveles" aria-haspopup="true" aria-label="Elegir nivel"></button>';
  html += '<div class="menu menu-niveles" id="menu-niveles" hidden></div>';
  html += '</div>';
  html += '<button type="button" class="placa letrero" id="letrero" data-accion="intro" aria-label="Ver la información del nivel"></button>';
  html += '<div class="redondos">';
  html += '<button type="button" class="redondo' + claseConImagen('deshacer') + '" style="--c:#2f80ed" data-accion="deshacer" aria-label="Deshacer" title="Deshacer">' + imagen('deshacer') + '</button>';
  html += '<button type="button" class="redondo' + claseConImagen('reiniciar') + '" style="--c:#14b8a6" data-accion="reiniciar" aria-label="Reiniciar" title="Reiniciar">' + imagen('reiniciar') + '</button>';
  html += '<div class="grupo-pista">';
  html += '<button type="button" class="redondo' + claseConImagen('pista') + '" style="--c:#f5b301" data-accion="menu-pista" aria-label="Pista" title="Pista" aria-haspopup="true">' + imagen('pista') + '</button>';
  html += '<div class="menu menu-pista" id="menu-pista" hidden>';
  html += '<button type="button" data-accion="pista">' + imagen('pista', 'mini') + ' Pista</button>';
  html += '<button type="button" data-accion="solucion">' + imagen('solucion', 'mini') + ' Ver solución</button>';
  html += '<button type="button" data-accion="tutorial"><span class="icono-ayuda">?</span> ¿Cómo se juega?</button>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '<div class="placa dinero" id="dinero" aria-live="polite"></div>';
  html += '</header>';

  // Mapa.
  html += '<main class="escenario">';
  html += '<div class="aviso-mapa" id="aviso" hidden></div>';
  html += '<svg id="mapa" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa del nivel">';
  html += '<defs><filter id="brillo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>';
  html += '<g id="capa-mapa"></g>';
  html += '</svg>';
  html += '<div class="toast" id="toast" role="status" hidden></div>';
  html += '</main>';

  // Zona de abajo: bandeja y barra de herramientas.
  html += '<div class="zona-inf" id="zona-inf">';
  html += '<div class="bandeja" id="bandeja"></div>';
  html += '<footer class="barra-inf">';
  html += '<button type="button" class="herramienta" data-herramienta="operador" aria-label="Operadores">' + imagen('operador') + '<span>Operadores</span></button>';
  html += '<button type="button" class="herramienta" data-herramienta="ruta" aria-label="Trazar ruta">' + imagen('ruta') + '<span>Ruta</span></button>';
  html += '<button type="button" class="terminar" data-accion="terminar"><span>¡Terminar!</span>' + imagen('bandera') + '</button>';
  html += '</footer>';
  html += '</div>';

  html += '</div>';
  html += '<div class="capa-tutorial" id="tutorial" hidden></div>';
  html += '<div class="fondo-modal" id="modal" hidden></div>';
  raiz.innerHTML = html;

  // Busca un elemento de la página por su id.
  function elemento(id) {
    return raiz.querySelector('#' + id);
  }


  // ---------------------------------------------------------------------------
  // Progreso guardado en el navegador (qué niveles se han superado)
  // ---------------------------------------------------------------------------

  function leerProgreso() {
    try {
      const texto = localStorage.getItem(CLAVE_PROGRESO);
      if (texto === null) {
        return new Set();
      }
      return new Set(JSON.parse(texto));
    } catch (error) {
      return new Set();   // el navegador no deja guardar datos
    }
  }

  function guardarProgreso() {
    try {
      localStorage.setItem(CLAVE_PROGRESO, JSON.stringify(Array.from(juego.superados)));
    } catch (error) {
      // el navegador no deja guardar datos: no pasa nada
    }
  }

  // ¿El jugador ya vio (o saltó) el tutorial alguna vez?
  function tutorialVisto() {
    try {
      return localStorage.getItem(CLAVE_TUTORIAL) === 'si';
    } catch (error) {
      return false;
    }
  }

  function marcarTutorialVisto() {
    try {
      localStorage.setItem(CLAVE_TUTORIAL, 'si');
    } catch (error) {
      // el navegador no deja guardar datos: no pasa nada
    }
  }

  // Un nivel se puede jugar si es el primero, si se superó el anterior o si ya se superó él mismo.
  function estaDesbloqueado(i) {
    return i === 0 || juego.superados.has(i - 1) || juego.superados.has(i);
  }


  // ---------------------------------------------------------------------------
  // Acciones
  // ---------------------------------------------------------------------------

  // Empieza el nivel número indice desde cero.
  function cargarNivel(indice) {
    juego.indice = indice;
    juego.partida = new Partida(niveles[indice]);
    juego.herramienta = 'operador';
    juego.operador = 1;
    juego.viaje = 0;
    juego.menu = null;
    juego.intro = true;
    juego.aviso = null;
    juego.resultado = null;
    juego.verSolucion = false;
    juego.flotante = null;
    juego.tutorial = null;
    olvidarFondo();
    mostrarMensaje('', '');
    dibujar();

    // El óptimo se calcula un momento después, mientras el jugador lee la
    // ventana de inicio. Así, al terminar, la respuesta es inmediata.
    const partida = juego.partida;
    setTimeout(function () {
      const calculado = partida.optimo;
    }, 60);
  }

  // Muestra un mensaje corto abajo. tipo: 'error', 'alerta' u 'ok'.
  // Con texto vacío, se oculta.
  function mostrarMensaje(texto, tipo) {
    clearTimeout(temporizadorMensaje);
    if (!texto) {
      juego.mensaje = null;
      return;
    }
    juego.mensaje = { texto: texto, tipo: tipo };
    let duracion = 2600;
    if (tipo === 'error') {
      duracion = 4500;
    }
    temporizadorMensaje = setTimeout(function () {
      juego.mensaje = null;
      dibujarMensaje();
    }, duracion);
  }

  // Muestra la respuesta del motor: error, alerta de conflicto o nada.
  function informar(respuesta) {
    if (!respuesta.ok) {
      mostrarMensaje(respuesta.mensaje, 'error');
    } else if (respuesta.conflictos !== undefined && respuesta.conflictos.length > 0) {
      mostrarMensaje(respuesta.mensaje, 'alerta');
    } else {
      mostrarMensaje('', '');
    }
  }

  // El jugador tocó una estación.
  function tocarEstacion(id) {
    if (juego.verSolucion || juego.intro) {
      return;
    }
    const partida = juego.partida;
    const gastadoAntes = partida.estado().gastado;
    juego.menu = null;

    if (juego.herramienta === 'operador') {
      // Con el borrador, o tocando con el mismo color que ya tiene, se despinta.
      if (juego.operador === 0 || partida.coloracion[id] === juego.operador) {
        informar(partida.despintar([id]));
      } else {
        informar(partida.pintar([id], juego.operador));
      }
    } else {
      // Tocar la última estación de la ruta la quita; tocar otra la agrega.
      const ruta = partida.rutas[juego.viaje];
      let respuesta;
      if (ruta.length > 0 && ruta[ruta.length - 1] === id) {
        respuesta = partida.quitarUltimaParada(juego.viaje);
      } else {
        respuesta = partida.agregarParada(juego.viaje, id);
      }
      if (respuesta.ok && respuesta.mensaje === 'Llegaste al destino.') {
        mostrarMensaje('¡Llegaste al destino!', 'ok');
      } else {
        informar(respuesta);
      }
    }

    // Cuánto cambió el dinero gastado: se muestra flotando junto a la estación.
    const diferencia = partida.estado().gastado - gastadoAntes;
    if (diferencia > 0) {
      juego.flotante = { id: id, texto: '+$' + diferencia, sube: true };
    } else if (diferencia < 0) {
      juego.flotante = { id: id, texto: '−$' + (-diferencia), sube: false };
    } else {
      juego.flotante = null;
    }
    dibujar();
  }

  // El jugador oprimió un botón con data-accion="nombre".
  function hacerAccion(nombre) {
    const partida = juego.partida;
    juego.flotante = null;

    if (nombre === 'menu-niveles') {
      if (juego.menu === 'niveles') {
        juego.menu = null;
      } else {
        juego.menu = 'niveles';
      }
    } else if (nombre === 'menu-pista') {
      if (juego.menu === 'pista') {
        juego.menu = null;
      } else {
        juego.menu = 'pista';
      }
    } else if (nombre === 'intro') {
      juego.menu = null;
      juego.intro = true;
    } else if (nombre === 'jugar') {
      juego.intro = false;
      // La primera vez que se juega el nivel 1, arranca el tutorial.
      if (juego.indice === 0 && !tutorialVisto()) {
        juego.tutorial = 0;
      }
    } else if (nombre === 'tutorial') {
      // El tutorial siempre se juega en el nivel 1, empezando de cero.
      cargarNivel(0);
      juego.intro = false;
      juego.tutorial = 0;
    } else if (nombre === 'tutorial-siguiente') {
      juego.tutorial = juego.tutorial + 1;
    } else if (nombre === 'tutorial-saltar') {
      juego.tutorial = null;
      marcarTutorialVisto();
    } else if (nombre === 'deshacer') {
      juego.menu = null;
      juego.verSolucion = false;
      informar(partida.deshacer());
    } else if (nombre === 'reiniciar') {
      juego.menu = null;
      juego.verSolucion = false;
      juego.aviso = null;
      informar(partida.reiniciar());
    } else if (nombre === 'pista') {
      juego.menu = null;
      juego.verSolucion = false;
      juego.aviso = partida.pista().texto;
    } else if (nombre === 'solucion') {
      juego.menu = null;
      juego.resultado = null;
      juego.verSolucion = true;
      juego.aviso = null;
    } else if (nombre === 'ocultar-solucion') {
      juego.verSolucion = false;
    } else if (nombre === 'cerrar-aviso') {
      juego.aviso = null;
    } else if (nombre === 'quitar-ultima') {
      informar(partida.quitarUltimaParada(juego.viaje));
    } else if (nombre === 'borrar-ruta') {
      informar(partida.borrarRuta(juego.viaje));
    } else if (nombre === 'terminar') {
      juego.menu = null;
      juego.verSolucion = false;
      const resultado = partida.terminar();
      if (!resultado.valido) {
        mostrarMensaje(resultado.errores.join(' '), 'error');
      } else {
        juego.resultado = resultado;
        mostrarMensaje('', '');
        if (resultado.superado) {
          juego.superados.add(juego.indice);
          guardarProgreso();
        }
      }
    } else if (nombre === 'cerrar-modal') {
      juego.resultado = null;
      juego.intro = false;
    } else if (nombre === 'reintentar') {
      cargarNivel(juego.indice);
      return;
    } else if (nombre === 'siguiente') {
      if (juego.indice + 1 < niveles.length) {
        cargarNivel(juego.indice + 1);
        return;
      }
    }

    dibujar();
  }


  // ---------------------------------------------------------------------------
  // Clics y teclado
  // ---------------------------------------------------------------------------

  // Un solo escuchador para toda la página: se mira qué se tocó.
  raiz.addEventListener('click', function (evento) {
    // ¿Una estación del mapa?
    const estacion = evento.target.closest('[data-estacion]');
    if (estacion) {
      tocarEstacion(estacion.dataset.estacion);
      return;
    }

    const boton = evento.target.closest('button');
    if (!boton) {
      // Clic en el fondo oscuro de una ventana: se cierra.
      if (evento.target.id === 'modal') {
        juego.resultado = null;
        juego.intro = false;
        dibujar();
        return;
      }
      // Clic fuera de un menú abierto: se cierra.
      if (juego.menu !== null && !evento.target.closest('.menu')) {
        juego.menu = null;
        dibujar();
      }
      return;
    }

    if (boton.dataset.nivel !== undefined) {
      const i = Number(boton.dataset.nivel);
      if (estaDesbloqueado(i)) {
        cargarNivel(i);
      }
      return;
    }
    if (boton.dataset.herramienta !== undefined) {
      juego.herramienta = boton.dataset.herramienta;
      juego.menu = null;
      juego.verSolucion = false;
      juego.flotante = null;
      dibujar();
      return;
    }
    if (boton.dataset.operador !== undefined) {
      juego.operador = Number(boton.dataset.operador);
      juego.herramienta = 'operador';
      juego.flotante = null;
      dibujar();
      return;
    }
    if (boton.dataset.viaje !== undefined) {
      juego.viaje = Number(boton.dataset.viaje);
      juego.flotante = null;
      dibujar();
      return;
    }
    if (boton.dataset.accion !== undefined) {
      hacerAccion(boton.dataset.accion);
    }
  });

  // Teclado: Escape cierra menús y ventanas; Enter o espacio sobre una estación la toca.
  raiz.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape') {
      juego.menu = null;
      juego.resultado = null;
      juego.intro = false;
      dibujar();
      return;
    }
    if (evento.key === 'Enter' || evento.key === ' ') {
      const estacion = evento.target.closest('[data-estacion]');
      if (estacion) {
        evento.preventDefault();
        tocarEstacion(estacion.dataset.estacion);
      }
    }
  });

  // Si cambia el tamaño de la ventana, se vuelve a encuadrar el mapa
  // (con una pequeña espera para no redibujar decenas de veces seguidas).
  let temporizadorTamano = null;
  window.addEventListener('resize', function () {
    clearTimeout(temporizadorTamano);
    temporizadorTamano = setTimeout(function () {
      olvidarFondo();
      dibujarMapa(juego);
      dibujarTutorial(juego, elemento('tutorial'));
    }, 150);
  });


  // ---------------------------------------------------------------------------
  // Dibujo
  // ---------------------------------------------------------------------------

  // Vuelve a dibujar todo. El orden importa: el aviso y la bandeja van antes
  // del mapa, porque el mapa mide cuánto espacio le dejan.
  function dibujar() {
    // Si el paso del tutorial ya se cumplió, pasar al siguiente.
    if (avanzarTutorialSiSePuede(juego)) {
      juego.tutorial = null;
      marcarTutorialVisto();
    }
    dibujarCabecera();
    dibujarMenus();
    dibujarDinero();
    dibujarAviso();
    dibujarBandeja();
    dibujarMapa(juego);
    dibujarMensaje();
    dibujarVentana();
    // El tutorial va de último: necesita que todo lo demás ya esté en su sitio.
    dibujarTutorial(juego, elemento('tutorial'));
  }

  // Placa "NV n" y letrero con el viaje.
  function dibujarCabecera() {
    const nivel = juego.partida.nivel;

    const placa = raiz.querySelector('.nivel');
    placa.innerHTML = '<span>NV</span><b>' + (juego.indice + 1) + '</b>';
    placa.setAttribute('aria-expanded', String(juego.menu === 'niveles'));

    // Una línea por viaje: nombre largo (computador) y código corto (celular).
    let lineas = '';
    for (let i = 0; i < nivel.viajes.length; i++) {
      const viaje = nivel.viajes[i];
      lineas += '<span class="linea-ruta">';
      if (nivel.viajes.length > 1) {
        lineas += '<i class="num-viaje" style="--c:' + colorDeViaje(i) + '">' + (i + 1) + '</i>';
      }
      lineas += '<span class="nom-largo">' + escaparTexto(nombreEstacion(nivel, viaje.origen)) + '</span>';
      lineas += '<span class="nom-corto">' + escaparTexto(viaje.origen) + '</span>';
      lineas += '<b class="flecha">➜</b>';
      lineas += '<span class="nom-largo">' + escaparTexto(nombreEstacion(nivel, viaje.destino)) + '</span>';
      lineas += '<span class="nom-corto">' + escaparTexto(viaje.destino) + '</span>';
      lineas += '</span>';
    }
    let claseLineas = 'lineas';
    if (nivel.viajes.length > 1) {
      claseLineas = 'lineas varias';
    }
    elemento('letrero').innerHTML = imagen('tren', 'icono-letrero') + '<span class="' + claseLineas + '">' + lineas + '</span>';
  }

  // Menú de niveles y menú de pista.
  function dibujarMenus() {
    const menuNiveles = elemento('menu-niveles');
    menuNiveles.hidden = juego.menu !== 'niveles';
    if (!menuNiveles.hidden) {
      let lista = '';
      for (let i = 0; i < niveles.length; i++) {
        // Cada nivel: actual, hecho (superado), libre o bloqueado.
        let estado = 'bloqueado';
        let marca = imagen('candado', 'mini');
        if (i === juego.indice) {
          estado = 'actual';
          marca = '';
        } else if (juego.superados.has(i)) {
          estado = 'hecho';
          marca = imagen('estrella', 'mini');
        } else if (estaDesbloqueado(i)) {
          estado = 'libre';
          marca = '';
        }
        let bloqueo = '';
        if (estado === 'bloqueado') {
          bloqueo = ' aria-disabled="true"';
        }
        lista += '<button type="button" class="item-nivel ' + estado + '" data-nivel="' + i + '"' + bloqueo + '>';
        lista += '<span class="num">' + (i + 1) + '</span><span class="nom">' + escaparTexto(niveles[i].titulo) + '</span>' + marca;
        lista += '</button>';
      }
      menuNiveles.innerHTML = lista;
    }
    elemento('menu-pista').hidden = juego.menu !== 'pista';
  }

  // Placa del dinero: "$gastado / $presupuesto" y "QUEDAN $x" o "TE PASASTE $x".
  function dibujarDinero() {
    const estado = juego.partida.estado();
    const pasado = estado.restante < 0;
    let claseRojo = '';
    let texto = 'quedan $' + estado.restante;
    if (pasado) {
      claseRojo = 'rojo';
      texto = 'te pasaste $' + (-estado.restante);
    }
    let html = imagen('ticket', 'icono-dinero');
    html += '<span class="cifras"><b class="' + claseRojo + '">$' + estado.gastado + '</b><span class="sep">/</span><b>$' + estado.presupuesto + '</b></span>';
    html += '<small class="' + claseRojo + '">' + texto + '</small>';
    elemento('dinero').innerHTML = html;
  }

  // Aviso sobre el mapa: la pista o "Solución óptima".
  function dibujarAviso() {
    const caja = elemento('aviso');
    if (juego.verSolucion) {
      caja.hidden = false;
      caja.className = 'aviso-mapa solucion';
      caja.innerHTML = imagen('solucion', 'mini') + '<span>Solución óptima · total <b>$' + juego.partida.optimo.total + '</b></span><button type="button" data-accion="ocultar-solucion">Volver</button>';
    } else if (juego.aviso !== null) {
      caja.hidden = false;
      caja.className = 'aviso-mapa pista';
      caja.innerHTML = imagen('pista', 'mini') + '<span>' + escaparTexto(juego.aviso) + '</span><button type="button" class="cerrar" data-accion="cerrar-aviso" aria-label="Cerrar pista">✕</button>';
    } else {
      caja.hidden = true;
      caja.innerHTML = '';
    }
  }

  // Bandeja de abajo: gorras (para pintar) o controles de la ruta (para trazar).
  function dibujarBandeja() {
    // Marcar cuál herramienta está activa.
    const botones = raiz.querySelectorAll('[data-herramienta]');
    for (const boton of botones) {
      const activo = boton.dataset.herramienta === juego.herramienta;
      boton.classList.toggle('activo', activo);
      boton.setAttribute('aria-pressed', String(activo));
    }

    const nivel = juego.partida.nivel;
    const bandeja = elemento('bandeja');
    bandeja.classList.toggle('apagada', juego.verSolucion);
    bandeja.classList.toggle('varios-viajes', nivel.viajes.length > 1);

    let html = '';
    if (juego.herramienta === 'operador') {
      // Una gorra por operador, con su precio, y el borrador.
      html += '<div class="fila-gorras">';
      for (let i = 0; i < COLORES_OPERADOR.length; i++) {
        const numero = i + 1;
        const elegido = juego.operador === numero;
        let clase = 'gorra-btn';
        if (elegido) {
          clase += ' activo';
        }
        html += '<button type="button" class="' + clase + '" data-operador="' + numero + '" style="--c:' + COLORES_OPERADOR[i] + '" aria-label="Operador ' + numero + ', cuesta ' + nivel.costoOperador + '" aria-pressed="' + elegido + '">';
        html += '<span class="burbuja">' + gorra(numero) + '</span><span class="precio">$' + nivel.costoOperador + '</span>';
        html += '</button>';
      }
      const borradorElegido = juego.operador === 0;
      let claseBorrador = 'gorra-btn borrador';
      if (borradorElegido) {
        claseBorrador += ' activo';
      }
      html += '<button type="button" class="' + claseBorrador + '" data-operador="0" aria-label="Borrador" aria-pressed="' + borradorElegido + '">';
      html += '<span class="burbuja">' + imagen('borrador') + '</span><span class="precio">quitar</span>';
      html += '</button>';
      html += '</div>';
    } else {
      // Si hay varios viajes, botones para elegir cuál se traza.
      if (nivel.viajes.length > 1) {
        html += '<div class="viajes">';
        for (let i = 0; i < nivel.viajes.length; i++) {
          const viaje = nivel.viajes[i];
          let clase = 'chip-viaje';
          if (juego.viaje === i) {
            clase += ' activo';
          }
          const etiqueta = 'Viaje ' + (i + 1) + ': ' + nombreEstacion(nivel, viaje.origen) + ' a ' + nombreEstacion(nivel, viaje.destino);
          html += '<button type="button" class="' + clase + '" data-viaje="' + i + '" style="--c:' + colorDeViaje(i) + '" aria-label="' + escaparTexto(etiqueta) + '">';
          html += '<i>' + (i + 1) + '</i>' + escaparTexto(viaje.origen) + '<b>→</b>' + escaparTexto(viaje.destino);
          html += '</button>';
        }
        html += '</div>';
      }
      html += '<div class="pastilla-ruta">';
      html += '<button type="button" class="redondo pequeno' + claseConImagen('deshacer') + '" style="--c:#2f80ed" data-accion="quitar-ultima" aria-label="Quitar la última estación" title="Quitar la última estación">' + imagen('deshacer') + '</button>';
      html += '<button type="button" class="redondo pequeno blanco" style="--c:#f1f5f9" data-accion="borrar-ruta" aria-label="Borrar la ruta" title="Borrar la ruta">' + imagen('borrar-ruta') + '</button>';
      html += '<p class="nota-ruta">Toca en orden · Transbordo <b>$' + nivel.costoTransbordo + '</b></p>';
      html += '</div>';
    }
    bandeja.innerHTML = html;
  }

  // Mensaje corto que aparece abajo y se va solo.
  function dibujarMensaje() {
    const caja = elemento('toast');
    if (juego.mensaje === null) {
      caja.hidden = true;
      return;
    }
    caja.hidden = false;
    caja.textContent = juego.mensaje.texto;
    caja.className = 'toast ' + juego.mensaje.tipo;
  }

  // Ventana emergente: la de inicio o la de resultado (o ninguna).
  function dibujarVentana() {
    const caja = elemento('modal');
    if (juego.intro && juego.resultado === null) {
      caja.hidden = false;
      caja.innerHTML = htmlVentanaInicio(juego);
      const boton = caja.querySelector('.boton-juego');
      if (boton) {
        boton.focus();
      }
      return;
    }
    if (juego.resultado === null) {
      caja.hidden = true;
      caja.innerHTML = '';
      return;
    }
    caja.hidden = false;
    caja.innerHTML = htmlVentanaResultado(juego, niveles.length);
    const botonGrande = caja.querySelector('.boton-juego.grande');
    if (botonGrande) {
      botonGrande.focus();
    }
  }


  // Empezar por el nivel 1.
  cargarNivel(0);
}
