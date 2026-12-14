// =============================================================================
// ventanas.js
// El HTML de las dos ventanas emergentes:
//   - la ventana de inicio de cada nivel (título, viaje, peleas, costos)
//   - la ventana de resultado al terminar (estrellas, cifras, comentarios)
// Estas funciones solo arman texto HTML. Quién las muestra es interfaz.js.
// =============================================================================

import { clavePar } from '../motor/modelo.js';
import { colorDeViaje, escaparTexto, nombreEstacion } from './utilidades.js';
import { imagen, gorra, dibujoProvisional } from './imagenes.js';
import { buscarGruposRivales } from './peleas.js';


// Marco común: cinta con "NIVEL N", botón de cerrar y la tarjeta con el título.
// extra: algo que va detrás de la tarjeta (por ejemplo el confeti).
function marcoVentana(numeroNivel, titulo, contenido, extra) {
  let html = '<div class="ventana" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana">';
  html += extra;
  html += '<div class="cinta">' + imagen('cinta', 'cinta-img') + '<span>NIVEL ' + numeroNivel + '</span></div>';
  html += '<button type="button" class="cerrar-modal" data-accion="cerrar-modal" aria-label="Cerrar">' + imagen('cerrar') + '</button>';
  html += '<div class="tarjeta">';
  html += '<h2 id="titulo-ventana" class="titulo-grande">' + titulo + '</h2>';
  html += contenido;
  html += '</div>';
  html += '</div>';
  return html;
}


// -----------------------------------------------------------------------------
// Ventana de inicio
// -----------------------------------------------------------------------------

export function htmlVentanaInicio(juego) {
  const nivel = juego.partida.nivel;

  let contenido = letreroDeViajes(nivel);
  contenido += recuadroDePeleas(nivel);

  contenido += '<div class="datos-intro">';
  contenido += '<div>' + imagen('operador', 'icono-dato') + '<small>Operador</small><b>$' + nivel.costoOperador + '</b></div>';
  contenido += '<div>' + imagen('transbordo', 'icono-dato') + '<small>Transbordo</small><b>$' + nivel.costoTransbordo + '</b></div>';
  contenido += '<div>' + imagen('ticket', 'icono-dato') + '<small>Presupuesto</small><b>$' + juego.partida.presupuesto + '</b></div>';
  contenido += '</div>';

  let consejo = nivel.descripcion;
  if (!consejo) {
    consejo = '¡Conecta la ruta sin pasarte del presupuesto!';
  }
  contenido += '<p class="nota">' + escaparTexto(consejo) + '</p>';
  contenido += '<button type="button" class="boton-juego verde grande" data-accion="jugar">¡A jugar! <span class="flecha">▶</span></button>';
  contenido += '<button type="button" class="enlace-tutorial" data-accion="tutorial">¿Cómo se juega? Ver el tutorial</button>';

  return marcoVentana(juego.indice + 1, escaparTexto(nivel.titulo), contenido, '');
}

// Letrero azul con el tren y los viajes del nivel ("AMÉRICAS → CENTRO").
function letreroDeViajes(nivel) {
  let filas = '';
  for (let i = 0; i < nivel.viajes.length; i++) {
    const viaje = nivel.viajes[i];
    filas += '<span class="fila-viaje">';
    if (nivel.viajes.length > 1) {
      filas += '<i class="num-viaje" style="--c:' + colorDeViaje(i) + '">' + (i + 1) + '</i>';
    }
    filas += escaparTexto(nombreEstacion(nivel, viaje.origen));
    filas += '<b>→</b>';
    filas += escaparTexto(nombreEstacion(nivel, viaje.destino));
    filas += '</span>';
  }
  return '<div class="letrero-ventana">' + imagen('tren', 'tren-ventana') + '<div class="filas-viaje">' + filas + '</div></div>';
}

// Una estación dibujada con su nombre debajo. Si girada es true, se voltea.
function estacionConNombre(nivel, id, girada) {
  let clase = 'img';
  if (girada) {
    clase = 'img girada';
  }
  return '<div class="estacion-ventana">' + imagen('estacion-letrero', clase) + '<span>' + escaparTexto(nombreEstacion(nivel, id)) + '</span></div>';
}

// Recuadro del medio de la ventana de inicio. Hay tres casos:
//   - nivel sin peleas: recuadro verde, "aquí nadie pelea"
//   - nivel con un grupo de rivales: explica que se pelean todas entre sí
//   - si no: muestra la primera pelea y cuántas más hay
function recuadroDePeleas(nivel) {
  // Caso 1: sin peleas.
  if (nivel.listaPeleas.length === 0) {
    const viaje = nivel.viajes[0];
    let html = '<div class="recuadro-intro paz">';
    html += '<div class="duelo">' + estacionConNombre(nivel, viaje.origen, false);
    html += '<div class="centro-duelo">' + imagen('check', 'icono-duelo') + '</div>';
    html += estacionConNombre(nivel, viaje.destino, true) + '</div>';
    html += '<p>Aquí nadie pelea: un solo operador te alcanza.</p>';
    html += '</div>';
    return html;
  }

  // Caso 2: hay un grupo de rivales (4 o más que pelean todas entre sí).
  const rivales = buscarGruposRivales(nivel);
  if (rivales.grupos.length > 0) {
    const grupo = rivales.grupos[0];

    // Peleas que no son parte de ningún grupo.
    let sueltas = 0;
    for (const pelea of nivel.listaPeleas) {
      if (!rivales.cubiertas.has(clavePar(pelea[0], pelea[1]))) {
        sueltas = sueltas + 1;
      }
    }

    // "A, B, C y D"
    let nombres = '';
    for (let i = 0; i < grupo.length; i++) {
      if (i > 0 && i < grupo.length - 1) {
        nombres += ', ';
      } else if (i === grupo.length - 1) {
        nombres += ' y ';
      }
      nombres += '<b>' + escaparTexto(nombreEstacion(nivel, grupo[i])) + '</b>';
    }

    let html = '<div class="recuadro-intro">';
    html += '<div class="duelo">' + estacionConNombre(nivel, grupo[0], false);
    html += '<div class="centro-duelo">' + imagen('rayo', 'rayo-duelo') + imagen('pelea', 'icono-duelo') + '<span class="letra-grupo">A</span></div>';
    html += estacionConNombre(nivel, grupo[grupo.length - 1], true) + '</div>';
    html += '<p>' + nombres + ' se pelean <b>todas entre sí</b>: en el mapa llevan la insignia <b>A</b>.';
    if (rivales.grupos.length > 1 || sueltas > 0) {
      html += '<small>Hay más peleas marcadas en el mapa.</small>';
    }
    html += '</p></div>';
    return html;
  }

  // Caso 3: se muestra la primera pelea.
  const a = nivel.listaPeleas[0][0];
  const b = nivel.listaPeleas[0][1];
  const resto = nivel.listaPeleas.length - 1;

  let html = '<div class="recuadro-intro">';
  html += '<div class="duelo">' + estacionConNombre(nivel, a, false);
  html += '<div class="centro-duelo">' + imagen('rayo', 'rayo-duelo') + imagen('pelea', 'icono-duelo') + '</div>';
  html += estacionConNombre(nivel, b, true) + '</div>';
  html += '<p><b>' + escaparTexto(nombreEstacion(nivel, a)) + '</b> y <b>' + escaparTexto(nombreEstacion(nivel, b)) + '</b> no pueden tener el mismo operador';
  if (resto === 1) {
    html += '<small>y 1 pelea más en el mapa</small>';
  } else if (resto > 1) {
    html += '<small>y ' + resto + ' peleas más en el mapa</small>';
  }
  html += '</p></div>';
  return html;
}


// -----------------------------------------------------------------------------
// Ventana de resultado
// -----------------------------------------------------------------------------

// juego.resultado es lo que devuelve partida.terminar().
export function htmlVentanaResultado(juego, totalNiveles) {
  const nivel = juego.partida.nivel;
  const r = juego.resultado;
  const jugador = r.jugador;
  const costoRutas = jugador.total - jugador.costoOperadores;

  // Título y mensaje según si pasó o no.
  let titulo = '¡Te pasaste!';
  let contenido = '';
  if (r.superado) {
    titulo = '¡Nivel superado!';
  } else {
    contenido += '<p class="subtitulo">Gastaste $' + (jugador.total - r.presupuesto) + ' más de lo que tenías.</p>';
  }

  // Estrellas: llenas las ganadas, vacías las demás. Si ganó alguna, destello y brillos.
  let estrellas = '';
  for (let k = 0; k < 3; k++) {
    let nombre = 'estrella-vacia';
    if (k < r.numeroEstrellas) {
      nombre = 'estrella';
    }
    estrellas += imagen(nombre, 'estrella-grande e' + k);
  }
  contenido += '<div class="zona-estrellas">';
  if (r.numeroEstrellas > 0) {
    contenido += imagen('destello', 'destello');
    for (let k = 0; k < 5; k++) {
      contenido += imagen('brillito', 'brillito b' + k);
    }
  }
  contenido += '<div class="fila-estrellas">' + estrellas + '</div>';
  contenido += '</div>';

  // Panel oscuro con las cifras. La corona aparece si logró el óptimo.
  let clasePanel = 'panel-cifras';
  if (r.estrellas.totalOptimo) {
    clasePanel += ' con-corona';
  }
  let claseTotal = '';
  if (!r.superado) {
    claseTotal = 'mal';
  }
  let palabraRuta = 'Ruta';
  if (nivel.viajes.length > 1) {
    palabraRuta = 'Rutas';
  }
  contenido += '<div class="' + clasePanel + '">';
  if (r.estrellas.totalOptimo) {
    contenido += imagen('corona', 'corona');
  }
  contenido += '<div class="cifra-total">' + imagen('ticket', 'icono-cifra');
  contenido += '<div><b class="' + claseTotal + '">$' + jugador.total + '</b><small>Tu total</small></div>';
  contenido += '<div class="presu"><b>/ $' + r.presupuesto + '</b><small>Presupuesto</small></div>';
  contenido += '</div>';
  contenido += '<div class="cifra-optimo"><small>Óptimo</small><b>$' + r.optimo.total + '</b></div>';
  contenido += '<div class="cifra-partes">';
  contenido += '<span>' + gorra(1) + '<b>$' + jugador.costoOperadores + '</b> Operadores</span>';
  contenido += '<span>' + imagen('rieles', 'img') + '<b>$' + costoRutas + '</b> ' + palabraRuta + '</span>';
  contenido += '</div>';
  contenido += '</div>';

  // Los tres requisitos de las estrellas, cada uno con chulito o equis.
  contenido += '<ul class="lista-estrellas">';
  contenido += lineaDeEstrella(r.estrellas.minimoOperadores, 'Mínimo de operadores (' + r.minimoOperadores + ')');
  contenido += lineaDeEstrella(r.estrellas.mejorRutaParaSusColores, 'Ruta más barata con tus colores');
  contenido += lineaDeEstrella(r.estrellas.totalOptimo, 'Total óptimo del nivel');
  contenido += '</ul>';

  // Comentarios del motor (qué se pudo mejorar).
  if (r.comentarios.length > 0) {
    contenido += '<ul class="comentarios">';
    for (const comentario of r.comentarios) {
      contenido += '<li>' + escaparTexto(comentario) + '</li>';
    }
    contenido += '</ul>';
  }

  // Botones. El grande dice Siguiente si pasó y hay otro nivel; si no, Reintentar.
  const hayOtroNivel = juego.indice + 1 < totalNiveles;
  let accionGrande = 'reintentar';
  let textoGrande = 'Reintentar';
  if (r.superado && hayOtroNivel) {
    accionGrande = 'siguiente';
    textoGrande = 'Siguiente';
  } else if (r.superado) {
    textoGrande = '¡Lo completaste!';
  }

  contenido += '<div class="botones-modal">';
  contenido += '<button type="button" class="boton-juego azul icono" data-accion="solucion" aria-label="Ver solución" title="Ver solución">' + imagen('solucion', 'img') + '</button>';
  if (accionGrande === 'siguiente') {
    contenido += '<button type="button" class="boton-juego naranja icono" data-accion="reintentar" aria-label="Reintentar" title="Reintentar"><span class="img" aria-hidden="true">' + dibujoProvisional('reiniciar') + '</span></button>';
  }
  contenido += '<button type="button" class="boton-juego verde grande" data-accion="' + accionGrande + '">' + textoGrande;
  if (accionGrande === 'siguiente') {
    contenido += ' <span class="flecha"><svg viewBox="0 0 26 22"><path d="M3 11h16M12 3l9 8-9 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  }
  contenido += '</button>';
  contenido += '</div>';

  let confeti = '';
  if (r.superado) {
    confeti = htmlConfeti();
  }
  return marcoVentana(juego.indice + 1, titulo, contenido, confeti);
}

// Una línea de la lista de estrellas: estrella, texto y chulito o equis.
function lineaDeEstrella(cumplida, texto) {
  let clase = 'no';
  let estrella = 'estrella-vacia';
  let marca = 'equis';
  if (cumplida) {
    clase = 'si';
    estrella = 'estrella';
    marca = 'check';
  }
  return '<li class="' + clase + '">' + imagen(estrella, 'mini') + '<span>' + texto + '</span>' + imagen(marca, 'marca') + '</li>';
}

// 26 papelitos de colores que caen (la animación la hace el CSS).
function htmlConfeti() {
  const colores = ['#f2c14e', '#3b82f6', '#ec4899', '#22c55e', '#a855f7', '#f97316'];
  let html = '<div class="confeti" aria-hidden="true">';
  for (let k = 0; k < 26; k++) {
    const izquierda = (k * 37) % 100;           // posición horizontal en %
    const espera = ((k * 0.13) % 1.6).toFixed(2); // segundos antes de caer
    const giro = (k * 53) % 360;                 // grados de giro inicial
    const color = colores[k % colores.length];
    html += '<i style="left:' + izquierda + '%;--d:' + espera + 's;--r:' + giro + 'deg;background:' + color + '"></i>';
  }
  html += '</div>';
  return html;
}
