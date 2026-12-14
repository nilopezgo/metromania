// =============================================================================
// tutorial.js
// Tutorial guiado que se juega sobre el Nivel 1.
//
// El tutorial es una lista de pasos. Cada paso muestra un globo con texto y,
// si tiene "objetivo", ilumina esa parte de la pantalla y oscurece el resto.
// Hay tres tipos de paso:
//   'leer'   solo explica algo; se avanza con el botón "Siguiente".
//   'tocar'  el jugador tiene que tocar la parte iluminada; el paso avanza
//            solo cuando se cumple su condición (función "listo").
//   'libre'  no se oscurece nada: el jugador usa todo el juego y el paso
//            avanza solo cuando se cumple su condición.
//
// Este archivo no cambia la partida: solo mira el estado del juego y dibuja
// el globo. Quién lo llama es interfaz.js (desde dibujar()).
// =============================================================================

import { escaparTexto, nombreEstacion } from './utilidades.js';
import { estacionesSinPintar } from '../motor/modelo.js';

// Nombre con el que se guarda en el navegador que el tutorial ya se vio.
export const CLAVE_TUTORIAL = 'metro-mania-tutorial-visto';


// ¿Hay un camino de estaciones pintadas desde el origen hasta el destino?
// Es un recorrido en anchura (BFS) que solo pasa por estaciones pintadas.
function hayCaminoPintado(nivel, coloracion, origen, destino) {
  if (coloracion[origen] === undefined || coloracion[destino] === undefined) {
    return false;
  }
  const visitadas = new Set([origen]);
  const cola = [origen];
  while (cola.length > 0) {
    const actual = cola.shift();
    if (actual === destino) {
      return true;
    }
    for (const vecina of nivel.tramos.get(actual).keys()) {
      if (!visitadas.has(vecina) && coloracion[vecina] !== undefined) {
        visitadas.add(vecina);
        cola.push(vecina);
      }
    }
  }
  return false;
}

// ¿La ruta del primer viaje ya llegó al destino?
function rutaCompleta(juego) {
  const nivel = juego.partida.nivel;
  const ruta = juego.partida.rutas[0];
  if (ruta === undefined || ruta.length === 0) {
    return false;
  }
  return ruta[ruta.length - 1] === nivel.viajes[0].destino;
}


// Arma la lista de pasos con los datos del nivel (nombres y precios).
export function pasosDelTutorial(juego) {
  const nivel = juego.partida.nivel;
  const origen = nivel.viajes[0].origen;
  const destino = nivel.viajes[0].destino;
  const nombreOrigen = escaparTexto(nombreEstacion(nivel, origen));
  const nombreDestino = escaparTexto(nombreEstacion(nivel, destino));
  const operador = nivel.costoOperador;
  const transbordo = nivel.costoTransbordo;
  const presupuesto = juego.partida.presupuesto;

  return [
    {
      tipo: 'leer',
      titulo: '¡Bienvenido a Metro Manía!',
      texto: 'Tu misión es llevar a los pasajeros de una estación a otra <b>gastando lo menos posible</b>. Te enseño a jugar en un minuto.',
      boton: '¡Empecemos!',
    },
    {
      tipo: 'leer',
      objetivo: '#letrero',
      titulo: 'El viaje',
      texto: 'Este letrero dice de dónde sale el pasajero y a dónde va. Aquí va de <b>' + nombreOrigen + '</b> a <b>' + nombreDestino + '</b>.',
    },
    {
      tipo: 'leer',
      objetivo: '#dinero',
      titulo: 'Tu dinero',
      texto: 'El primer número es lo que llevas gastado y el segundo es el presupuesto: <b>$' + presupuesto + '</b>. Para ganar no te puedes pasar.',
    },
    {
      tipo: 'leer',
      objetivo: '[data-estacion="' + origen + '"]',
      titulo: 'Las estaciones',
      texto: 'Cada estación tiene su nombre y un precio en dorado: lo pagas si tu ruta pasa por ella.',
    },
    {
      tipo: 'leer',
      objetivo: '.costo-tramo',
      titulo: 'Los tramos',
      texto: 'Los rieles unen las estaciones. El número blanco es lo que cuesta recorrer ese tramo.',
    },
    {
      tipo: 'leer',
      objetivo: '#bandeja',
      titulo: 'Los operadores',
      texto: 'Cada gorra es un <b>operador</b>. Una estación solo funciona si le pones una gorra. Cada color que uses cuesta <b>$' + operador + '</b> una sola vez, aunque lo pongas en muchas estaciones.',
    },
    {
      tipo: 'tocar',
      objetivo: '[data-estacion="' + origen + '"]',
      titulo: 'Tu turno',
      texto: 'La gorra azul ya está elegida. <b>Toca ' + nombreOrigen + '</b> para ponerle operador.',
      listo: function (juego) {
        return juego.partida.coloracion[origen] !== undefined;
      },
    },
    {
      tipo: 'libre',
      titulo: 'Pinta tu camino',
      texto: 'Ahora pinta de azul las estaciones por donde quieres pasar hasta <b>' + nombreDestino + '</b>. Si te equivocas, toca otra vez la estación para quitarle la gorra.',
      listo: function (juego) {
        return hayCaminoPintado(nivel, juego.partida.coloracion, origen, destino);
      },
    },
    {
      tipo: 'leer',
      titulo: '⚡ Las peleas',
      texto: 'Aquí nadie pelea, pero en otros niveles verás <b>rayos</b> entre algunas estaciones: esas dos no pueden tener la misma gorra. Si se la pones, el rayo se pone rojo y tendrás que usar otro color, que también se paga.',
    },
    {
      tipo: 'tocar',
      objetivo: '[data-herramienta="ruta"]',
      titulo: 'Trazar la ruta',
      texto: 'Ya tienes operador. Ahora toca el botón <b>Ruta</b> para trazar el recorrido del pasajero.',
      listo: function (juego) {
        return juego.herramienta === 'ruta';
      },
    },
    {
      tipo: 'libre',
      titulo: 'Toca en orden',
      texto: function (juego) {
        let texto = 'Toca las estaciones una por una, desde <b>' + nombreOrigen + '</b> hasta <b>' + nombreDestino + '</b>, siguiendo los rieles. Para quitar la última, tócala otra vez.';
        if (rutaCompleta(juego)) {
          texto = 'Tu ruta pasa por estaciones sin gorra. Ve a <b>Operadores</b> y píntalas, o cambia la ruta.';
        }
        return texto;
      },
      listo: function (juego) {
        if (!rutaCompleta(juego)) {
          return false;
        }
        const sinPintar = estacionesSinPintar(nivel, juego.partida.coloracion, juego.partida.rutas[0]);
        return sinPintar.length === 0;
      },
    },
    {
      tipo: 'leer',
      objetivo: '#dinero',
      titulo: 'La cuenta',
      texto: 'El contador suma los operadores, los tramos y las estaciones de tu ruta. Si la ruta cambia de color en el camino, cada cambio es un <b>transbordo</b> y cuesta <b>$' + transbordo + '</b> más.',
    },
    {
      tipo: 'leer',
      objetivo: '.redondos',
      titulo: 'Si te equivocas',
      texto: 'Puedes <b>deshacer</b> la última jugada o <b>reiniciar</b> el nivel. El bombillo te da una <b>pista</b> o te muestra la solución.',
    },
    {
      tipo: 'tocar',
      objetivo: '[data-accion="terminar"]',
      titulo: '¡A terminar!',
      texto: 'Toca <b>¡Terminar!</b> Ganas si no pasas del presupuesto. Hay tres estrellas: usar los menos operadores posibles, escoger la ruta más barata con tus colores y lograr el mejor total.',
      listo: function (juego) {
        return juego.resultado !== null;
      },
    },
  ];
}


// Si el paso actual es de los que avanzan solos y ya se cumplió, pasa al
// siguiente. Devuelve true cuando el tutorial se terminó.
export function avanzarTutorialSiSePuede(juego) {
  if (juego.tutorial === null) {
    return false;
  }
  const pasos = pasosDelTutorial(juego);
  let paso = pasos[juego.tutorial];
  while (paso !== undefined && paso.listo !== undefined && paso.listo(juego)) {
    juego.tutorial = juego.tutorial + 1;
    paso = pasos[juego.tutorial];
  }
  return juego.tutorial >= pasos.length;
}


// Un rectángulo oscuro que tapa parte de la pantalla (y no deja tocarla).
function cortina(izquierda, arriba, ancho, alto) {
  if (ancho <= 0 || alto <= 0) {
    return '';
  }
  return '<div class="cortina" style="left:' + izquierda + 'px;top:' + arriba + 'px;width:' + ancho + 'px;height:' + alto + 'px"></div>';
}


// Dibuja (o esconde) el tutorial en la capa dada.
export function dibujarTutorial(juego, capa) {
  if (juego.tutorial === null) {
    capa.hidden = true;
    capa.innerHTML = '';
    return;
  }
  const pasos = pasosDelTutorial(juego);
  const paso = pasos[juego.tutorial];
  if (paso === undefined) {
    capa.hidden = true;
    capa.innerHTML = '';
    return;
  }
  capa.hidden = false;

  const anchoPantalla = window.innerWidth;
  const altoPantalla = window.innerHeight;

  // 1. El hueco iluminado: el rectángulo del objetivo con un poco de margen.
  let hueco = null;
  if (paso.objetivo !== undefined) {
    const objetivo = juego.raiz.querySelector(paso.objetivo);
    if (objetivo !== null) {
      const caja = objetivo.getBoundingClientRect();
      // A los objetivos pequeños (una estación) se les deja más margen.
      let margen = 8;
      if (caja.width < 90) {
        margen = 16;
      }
      const izquierda = Math.max(0, caja.left - margen);
      const arriba = Math.max(0, caja.top - margen);
      const derecha = Math.min(anchoPantalla, caja.right + margen);
      const abajo = Math.min(altoPantalla, caja.bottom + margen);
      hueco = { izquierda: izquierda, arriba: arriba, ancho: derecha - izquierda, alto: abajo - arriba };
    }
  }

  // 2. Las cortinas oscuras alrededor del hueco (cuatro rectángulos).
  //    En un paso 'libre' no hay cortinas: se puede tocar todo.
  let html = '';
  if (paso.tipo !== 'libre') {
    if (hueco === null) {
      html += cortina(0, 0, anchoPantalla, altoPantalla);
    } else {
      const abajoHueco = hueco.arriba + hueco.alto;
      const derechaHueco = hueco.izquierda + hueco.ancho;
      html += cortina(0, 0, anchoPantalla, hueco.arriba);
      html += cortina(0, abajoHueco, anchoPantalla, altoPantalla - abajoHueco);
      html += cortina(0, hueco.arriba, hueco.izquierda, hueco.alto);
      html += cortina(derechaHueco, hueco.arriba, anchoPantalla - derechaHueco, hueco.alto);
      // Marco dorado que titila alrededor del hueco.
      html += '<div class="marco-tutorial" style="left:' + hueco.izquierda + 'px;top:' + hueco.arriba + 'px;width:' + hueco.ancho + 'px;height:' + hueco.alto + 'px"></div>';
      // En un paso de 'leer', el hueco también se tapa (transparente) para no tocar el juego.
      if (paso.tipo === 'leer') {
        html += '<div class="cortina transparente" style="left:' + hueco.izquierda + 'px;top:' + hueco.arriba + 'px;width:' + hueco.ancho + 'px;height:' + hueco.alto + 'px"></div>';
      }
    }
  }

  // 3. El globo con el texto.
  let texto = paso.texto;
  if (typeof texto === 'function') {
    texto = texto(juego);
  }
  let clasesGlobo = 'globo-tutorial';
  if (paso.tipo === 'libre') {
    clasesGlobo += ' libre';
  }
  html += '<div class="' + clasesGlobo + '" role="dialog" aria-live="polite" aria-label="Tutorial">';
  html += '<div class="cuenta-tutorial">' + (juego.tutorial + 1) + ' / ' + pasos.length + '</div>';
  html += '<h3>' + paso.titulo + '</h3>';
  html += '<p>' + texto + '</p>';
  html += '<div class="botones-tutorial">';
  html += '<button type="button" class="saltar" data-accion="tutorial-saltar">Saltar tutorial</button>';
  if (paso.listo === undefined) {
    let nombreBoton = 'Siguiente';
    if (paso.boton !== undefined) {
      nombreBoton = paso.boton;
    }
    html += '<button type="button" class="boton-juego verde" data-accion="tutorial-siguiente">' + nombreBoton + ' <span class="flecha">▶</span></button>';
  } else if (paso.tipo === 'tocar') {
    html += '<span class="señal-tocar">👆 Tócalo</span>';
  }
  html += '</div>';
  html += '</div>';
  capa.innerHTML = html;

  // 4. Ubicar el globo: debajo o encima del hueco, donde haya más espacio.
  //    En los pasos 'libre' va arriba, sobre la cabecera, para no tapar el mapa.
  const globo = capa.querySelector('.globo-tutorial');
  const anchoGlobo = globo.offsetWidth;
  const altoGlobo = globo.offsetHeight;
  let izquierdaGlobo = (anchoPantalla - anchoGlobo) / 2;
  let arribaGlobo = (altoPantalla - altoGlobo) / 2;

  if (paso.tipo === 'libre') {
    arribaGlobo = 10;
  } else if (hueco !== null) {
    const centroHueco = hueco.izquierda + hueco.ancho / 2;
    izquierdaGlobo = centroHueco - anchoGlobo / 2;
    const espacioAbajo = altoPantalla - (hueco.arriba + hueco.alto);
    const espacioArriba = hueco.arriba;
    if (espacioAbajo >= altoGlobo + 20 && espacioAbajo >= espacioArriba) {
      arribaGlobo = hueco.arriba + hueco.alto + 14;
    } else if (espacioArriba >= altoGlobo + 20) {
      arribaGlobo = hueco.arriba - altoGlobo - 14;
    } else {
      arribaGlobo = altoPantalla - altoGlobo - 12;
    }
  }

  // Que no se salga de la pantalla por los lados.
  izquierdaGlobo = Math.max(12, Math.min(izquierdaGlobo, anchoPantalla - anchoGlobo - 12));
  arribaGlobo = Math.max(10, arribaGlobo);
  globo.style.left = izquierdaGlobo + 'px';
  globo.style.top = arribaGlobo + 'px';

  const boton = capa.querySelector('[data-accion="tutorial-siguiente"]');
  if (boton) {
    boton.focus();
  }
}
