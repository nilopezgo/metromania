// =============================================================================
// mapa.js
// Dibuja el mapa del nivel dentro del <svg id="mapa">:
//   fondo de la ciudad, rieles con su precio, rutas, transbordos, peleas,
//   estaciones con su base de color, marcadores de salida y llegada,
//   etiquetas con nombre y precio, y el "+$X" que flota al tocar una estación.
//
// Todo se arma como un texto SVG y se pone de una vez en la página.
// Recibe "juego", el objeto con el estado de la pantalla (ver interfaz.js).
// =============================================================================

import { clavePar } from '../motor/modelo.js';
import { colorDeOperador, colorDeViaje, escaparTexto, nombreEstacion } from './utilidades.js';
import { imagenEnMapa, imagenDeEstacion } from './imagenes.js';
import { dibujarFondo } from './fondo.js';
import { buscarGruposRivales, colocarCurvasDePeleas, dibujarRayo } from './peleas.js';


// -----------------------------------------------------------------------------
// Posición de las estaciones en pantalla
// -----------------------------------------------------------------------------

// Lee la posición (x, y) de cada estación del archivo del nivel.
// Si una estación no trae posición, se reparten en un círculo.
function posicionesDelNivel(nivel) {
  const posiciones = new Map();
  for (let i = 0; i < nivel.ids.length; i++) {
    const id = nivel.ids[i];
    const estacion = nivel.estacion.get(id);
    if (Number.isFinite(estacion.x) && Number.isFinite(estacion.y)) {
      posiciones.set(id, { x: estacion.x, y: estacion.y });
    } else {
      const angulo = (2 * Math.PI * i) / nivel.ids.length;
      posiciones.set(id, { x: 300 + 160 * Math.cos(angulo), y: 200 + 150 * Math.sin(angulo) });
    }
  }
  return posiciones;
}

// Ancho y alto que ocupan las estaciones.
function medidasDelMapa(posiciones) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of posiciones.values()) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return { ancho: maxX - minX, alto: maxY - minY };
}

// Gira el mapa: intercambia x e y de cada estación.
function girarPosiciones(posiciones) {
  const giradas = new Map();
  for (const id of posiciones.keys()) {
    const p = posiciones.get(id);
    giradas.set(id, { x: p.y, y: p.x });
  }
  return giradas;
}


// -----------------------------------------------------------------------------
// Dibujo principal
// -----------------------------------------------------------------------------

export function dibujarMapa(juego) {
  const raiz = juego.raiz;
  const nivel = juego.partida.nivel;

  // Si se está viendo la solución, se dibujan los colores y rutas del óptimo.
  let solucion = null;
  let coloracion = juego.partida.coloracion;
  let rutas = juego.partida.rutas;
  if (juego.verSolucion) {
    solucion = juego.partida.optimo;
    coloracion = solucion.coloracion;
    rutas = solucion.rutas;
  }

  // 1. Medir el espacio libre.
  //    El mapa ocupa toda la pantalla; la cabecera (arriba) y la zona de los
  //    botones (abajo) flotan encima. Las estaciones se encuadran en el espacio
  //    que queda entre las dos.
  const svgMapa = raiz.querySelector('#mapa');
  let anchoPantalla = svgMapa.clientWidth;
  if (!anchoPantalla) {
    anchoPantalla = 600;
  }
  let altoPantalla = svgMapa.clientHeight;
  if (!altoPantalla) {
    altoPantalla = 400;
  }
  const app = raiz.querySelector('.app');
  const cajaApp = app.getBoundingClientRect();
  const cajaCabecera = raiz.querySelector('#cabecera').getBoundingClientRect();
  const cajaAbajo = raiz.querySelector('#zona-inf').getBoundingClientRect();
  const aviso = raiz.querySelector('#aviso');

  const hudArriba = Math.max(0, cajaCabecera.bottom - cajaApp.top) + 4;
  const hudAbajo = Math.max(0, cajaApp.bottom - cajaAbajo.top) + 4;
  // Si hay un aviso abierto (pista o solución), también tapa la parte de arriba.
  let tapaArriba = hudArriba;
  if (!aviso.hidden) {
    tapaArriba = Math.max(hudArriba, aviso.getBoundingClientRect().bottom - cajaApp.top + 6);
  }
  // El CSS usa estas medidas para ubicar el aviso y los mensajes.
  app.style.setProperty('--hud-arriba', hudArriba + 'px');
  app.style.setProperty('--hud-abajo', hudAbajo + 'px');

  const margen = 8;
  const anchoLibre = anchoPantalla - 2 * margen;
  const altoLibre = Math.max(140, altoPantalla - tapaArriba - hudAbajo);

  // 2. Posiciones. En pantallas verticales (celular) un mapa muy ancho se gira
  //    para que no quede diminuto. Las conexiones y los costos no cambian.
  //    El giro no depende del aviso, para que el mapa no se voltee al abrir la pista.
  let posiciones = posicionesDelNivel(nivel);
  const medidas = medidasDelMapa(posiciones);
  const pantallaVertical = (altoPantalla - hudArriba - hudAbajo) > anchoLibre * 1.15;
  const mapaAncho = medidas.ancho > medidas.alto * 1.3;
  if (pantallaVertical && mapaAncho) {
    posiciones = girarPosiciones(posiciones);
  }

  // 3. Peleas: grupos de rivales e insignias, o rayos.
  const rivales = buscarGruposRivales(nivel);
  const curvas = colocarCurvasDePeleas(nivel, posiciones, rivales.cubiertas);

  // 4. Encuadre: el rectángulo que debe verse completo (estaciones con su
  //    edificio, sus etiquetas y las curvas de las peleas).
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const id of nivel.ids) {
    const p = posiciones.get(id);
    const mitad = mitadDeEtiqueta(nivel, id);
    x0 = Math.min(x0, p.x - mitad);
    x1 = Math.max(x1, p.x + mitad);
    y0 = Math.min(y0, p.y - 92);
    y1 = Math.max(y1, p.y + 62);
  }
  for (const curva of curvas) {
    x0 = Math.min(x0, curva.pico.x - 20);
    x1 = Math.max(x1, curva.pico.x + 20);
    y0 = Math.min(y0, curva.pico.y - 20);
    y1 = Math.max(y1, curva.pico.y + 20);
  }
  const caja = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };

  // Escala para que la caja quepa en el espacio libre, y rectángulo visible (viewBox).
  const escala = Math.min(anchoLibre / caja.w, altoLibre / caja.h);
  const vista = {
    x: caja.x - (margen + (anchoLibre - caja.w * escala) / 2) / escala,
    y: caja.y - (tapaArriba + (altoLibre - caja.h * escala) / 2) / escala,
    w: anchoPantalla / escala,
    h: altoPantalla / escala,
  };
  svgMapa.setAttribute('viewBox', vista.x + ' ' + vista.y + ' ' + vista.w + ' ' + vista.h);

  // 5. Armar el SVG por capas (lo que se agrega después queda encima).
  const centroEstaciones = { x: caja.x + caja.w / 2, y: caja.y + caja.h / 2 };
  let svg = dibujarFondo(vista, centroEstaciones, juego.indice);
  const rieles = dibujarRieles(nivel, posiciones);
  svg += rieles.vias;
  svg += dibujarRutas(rutas, posiciones);
  svg += rieles.precios;
  svg += dibujarTransbordos(rutas, coloracion, posiciones);
  for (const curva of curvas) {
    const conflicto = coloracion[curva.u] !== undefined && coloracion[curva.u] === coloracion[curva.v];
    svg += dibujarRayo(curva, conflicto);
  }
  const estaciones = dibujarEstaciones(juego, nivel, posiciones, coloracion, rivales.grupos, solucion !== null);
  svg += estaciones.dibujos;
  svg += estaciones.etiquetas;
  svg += dibujarFlotante(juego, posiciones, caja);

  raiz.querySelector('#capa-mapa').innerHTML = svg;
}


// Media anchura aproximada de la etiqueta de una estación (nombre + precio).
function mitadDeEtiqueta(nivel, id) {
  const letrasNombre = nombreEstacion(nivel, id).length;
  const letrasPrecio = String(nivel.costoEstacion.get(id)).length;
  const ancho = 26 + letrasNombre * 7.4 + letrasPrecio * 8;
  return Math.max(45, ancho / 2) + 12;
}


// -----------------------------------------------------------------------------
// Capas del mapa
// -----------------------------------------------------------------------------

// Rieles (cada tramo una vez) y la pastilla con su precio en la mitad.
// Se devuelven por separado porque los precios van encima de las rutas.
function dibujarRieles(nivel, posiciones) {
  const vistos = new Set();
  let vias = '';
  let precios = '';

  for (const u of nivel.ids) {
    for (const v of nivel.tramos.get(u).keys()) {
      const clave = clavePar(u, v);
      if (vistos.has(clave)) {
        continue;
      }
      vistos.add(clave);

      const a = posiciones.get(u);
      const b = posiciones.get(v);
      const costo = nivel.tramos.get(u).get(v);
      const linea = 'x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"';

      // Un riel son cuatro líneas una encima de otra: balasto, traviesas, rieles y el espacio entre rieles.
      vias += '<g class="riel">';
      vias += '<line ' + linea + ' class="balasto"/>';
      vias += '<line ' + linea + ' class="traviesas"/>';
      vias += '<line ' + linea + ' class="rieles"/>';
      vias += '<line ' + linea + ' class="entre-rieles"/>';
      vias += '</g>';

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const ancho = 14 + 9 * String(costo).length;
      precios += '<g class="costo-tramo">';
      precios += '<rect x="' + (mx - ancho / 2) + '" y="' + (my - 12) + '" width="' + ancho + '" height="24" rx="12"/>';
      precios += '<text x="' + mx + '" y="' + (my + 5.5) + '">$' + costo + '</text>';
      precios += '</g>';
    }
  }
  return { vias: vias, precios: precios };
}

// Cuánto se corre la línea del viaje i cuando hay varios viajes (para que no se tapen).
function desfaseDeViaje(i, totalViajes) {
  if (totalViajes <= 1) {
    return 0;
  }
  return (i - (totalViajes - 1) / 2) * 9;
}

// Las rutas trazadas: una línea brillante de color por viaje.
function dibujarRutas(rutas, posiciones) {
  let svg = '';
  for (let i = 0; i < rutas.length; i++) {
    const ruta = rutas[i];
    if (ruta.length < 2) {
      continue;
    }
    const color = colorDeViaje(i);
    const desfase = desfaseDeViaje(i, rutas.length);

    // Camino SVG: M (mover) al primer punto y L (línea) a cada uno de los demás.
    let camino = '';
    for (let j = 0; j < ruta.length; j++) {
      const p = posiciones.get(ruta[j]);
      let letra = 'L';
      if (j === 0) {
        letra = 'M';
      }
      camino += letra + (p.x + desfase) + ' ' + (p.y + desfase) + ' ';
    }

    svg += '<path class="ruta-brillo" d="' + camino + '" stroke="' + color + '" filter="url(#brillo)"/>';
    svg += '<path class="ruta" d="' + camino + '" stroke="' + color + '"/>';
    svg += '<path class="ruta-flujo" d="' + camino + '"/>';
  }
  return svg;
}

// Una "T" en cada tramo donde la ruta cambia de operador (un transbordo).
function dibujarTransbordos(rutas, coloracion, posiciones) {
  let svg = '';
  for (let i = 0; i < rutas.length; i++) {
    const ruta = rutas[i];
    const desfase = desfaseDeViaje(i, rutas.length);
    let corrimiento = 0;
    if (rutas.length > 1) {
      corrimiento = (i - (rutas.length - 1) / 2) * 26;
    }
    for (let j = 1; j < ruta.length; j++) {
      const operadorAntes = coloracion[ruta[j - 1]];
      const operadorDespues = coloracion[ruta[j]];
      if (operadorAntes === undefined || operadorDespues === undefined || operadorAntes === operadorDespues) {
        continue;
      }
      const p = posiciones.get(ruta[j - 1]);
      const q = posiciones.get(ruta[j]);
      const mx = (p.x + q.x) / 2 + desfase + corrimiento;
      const my = (p.y + q.y) / 2 + desfase - 26;
      svg += '<g class="transbordo">';
      svg += '<circle cx="' + mx + '" cy="' + my + '" r="11" stroke="' + colorDeViaje(i) + '"/>';
      svg += '<text x="' + mx + '" y="' + (my + 4.5) + '">T</text>';
      svg += '</g>';
    }
  }
  return svg;
}


// Las estaciones: base de color, edificio, marcadores de viaje, insignias de
// grupo y etiquetas. Las etiquetas se devuelven aparte para ponerlas encima de todo.
function dibujarEstaciones(juego, nivel, posiciones, coloracion, grupos, viendoSolucion) {
  // Qué estaciones son origen (pin) o destino (bandera) de algún viaje.
  const marcadores = new Map();   // id -> lista de { tipo, viaje }
  for (let i = 0; i < nivel.viajes.length; i++) {
    const viaje = nivel.viajes[i];
    if (!marcadores.has(viaje.origen)) {
      marcadores.set(viaje.origen, []);
    }
    marcadores.get(viaje.origen).push({ tipo: 'pin', viaje: i });
    if (!marcadores.has(viaje.destino)) {
      marcadores.set(viaje.destino, []);
    }
    marcadores.get(viaje.destino).push({ tipo: 'bandera', viaje: i });
  }

  // Última estación de la ruta que se está trazando (se marca con un anillo).
  let ultimaDeLaRuta = null;
  if (!viendoSolucion && juego.herramienta === 'ruta') {
    const rutaActual = juego.partida.rutas[juego.viaje];
    if (rutaActual.length > 0) {
      ultimaDeLaRuta = rutaActual[rutaActual.length - 1];
    }
  }

  let dibujos = '';
  let etiquetas = '';
  for (const id of nivel.ids) {
    const p = posiciones.get(id);
    const operador = coloracion[id];
    const color = colorDeOperador(operador);
    const nombre = nombreEstacion(nivel, id);
    const costo = nivel.costoEstacion.get(id);

    // Grupo con la estación (se puede tocar salvo viendo la solución o con la ventana de inicio abierta).
    let clases = 'estacion';
    if (!viendoSolucion && !juego.intro) {
      clases += ' clicable';
    }
    if (id === ultimaDeLaRuta) {
      clases += ' ultima';
    }
    let tabindex = 0;
    if (viendoSolucion) {
      tabindex = -1;
    }
    let descripcion = nombre + ', cuesta ' + costo;
    if (operador) {
      descripcion += ', operador ' + operador;
    } else {
      descripcion += ', sin pintar';
    }

    dibujos += '<g class="' + clases + '" data-estacion="' + escaparTexto(id) + '" tabindex="' + tabindex + '" role="button" aria-label="' + escaparTexto(descripcion) + '">';
    dibujos += '<title>' + escaparTexto(nombre) + '</title>';
    // Zona invisible que facilita tocar la estación con el dedo.
    dibujos += '<ellipse class="zona" cx="' + p.x + '" cy="' + (p.y - 12) + '" rx="40" ry="42"/>';
    if (id === ultimaDeLaRuta) {
      dibujos += '<ellipse class="anillo" cx="' + p.x + '" cy="' + (p.y + 6) + '" rx="42" ry="19"/>';
    }
    if (operador) {
      dibujos += '<ellipse class="halo" cx="' + p.x + '" cy="' + (p.y + 7) + '" rx="44" ry="21" style="--c:' + color + '" filter="url(#brillo)"/>';
    }
    dibujos += dibujarBase(p, color);
    dibujos += imagenEnMapa(imagenDeEstacion(costo, id), p.x - 41, p.y - 52, 82, 64);
    dibujos += '</g>';

    if (marcadores.has(id)) {
      dibujos += dibujarMarcadores(marcadores.get(id), p, nivel.viajes.length > 1);
    }
    dibujos += dibujarInsignias(nivel, id, p, operador, coloracion, grupos);

    etiquetas += dibujarEtiqueta(nivel, id, p, nombre, 'larga');   // nombre completo (computador)
    etiquetas += dibujarEtiqueta(nivel, id, p, id, 'corta');       // código (celular)
  }
  return { dibujos: dibujos, etiquetas: etiquetas };
}

// Base redonda bajo la estación, como un disco con grosor:
// sombra, lado oscuro, cara de arriba, un aro y un brillo.
// Si la estación tiene operador, toma su color; si no, es gris con el aro punteado.
function dibujarBase(p, color) {
  let clase = 'base';
  let estilo = '';
  if (color) {
    estilo = '--c:' + color;
  } else {
    clase = 'base vacia';
  }
  let svg = '<g class="' + clase + '" style="' + estilo + '">';
  svg += '<ellipse class="base-sombra" cx="' + (p.x + 3) + '" cy="' + (p.y + 15) + '" rx="40" ry="16"/>';
  svg += '<ellipse class="base-lado" cx="' + p.x + '" cy="' + (p.y + 11) + '" rx="37" ry="16"/>';
  svg += '<ellipse class="plataforma" cx="' + p.x + '" cy="' + (p.y + 5) + '" rx="37" ry="16"/>';
  svg += '<ellipse class="base-aro" cx="' + p.x + '" cy="' + (p.y + 5) + '" rx="28" ry="11.5"/>';
  svg += '<ellipse class="base-brillo" cx="' + (p.x - 10) + '" cy="' + p.y + '" rx="17" ry="5"/>';
  svg += '</g>';
  return svg;
}

// Pin verde de salida (centrado y brillando) y bandera de llegada (al lado).
// Si el nivel tiene varios viajes, cada marcador lleva el número del viaje.
function dibujarMarcadores(lista, p, variosViajes) {
  let svg = '';
  let cantidadPines = 0;
  for (const m of lista) {
    if (m.tipo === 'pin') {
      cantidadPines = cantidadPines + 1;
    }
  }

  let numeroPin = 0;
  let numeroBandera = 0;
  for (const m of lista) {
    let x;
    let y;
    let tamano;
    let aura = '';
    if (m.tipo === 'pin') {
      x = p.x - 18 + (numeroPin - (cantidadPines - 1) / 2) * 30;
      y = p.y - 98;
      tamano = 36;
      numeroPin = numeroPin + 1;
      aura += '<ellipse class="aura-pin" cx="' + (x + 18) + '" cy="' + (y + 20) + '" rx="20" ry="20" filter="url(#brillo)"/>';
      aura += '<ellipse class="pie-pin" cx="' + (x + 18) + '" cy="' + (y + 40) + '" rx="9" ry="3.5"/>';
    } else {
      x = p.x + 14 + numeroBandera * 18;
      y = p.y - 80;
      tamano = 32;
      numeroBandera = numeroBandera + 1;
    }

    svg += '<g class="marcador ' + m.tipo + '">' + aura;
    svg += '<g class="flota">' + imagenEnMapa(m.tipo, x, y, tamano, tamano) + '</g>';
    if (variosViajes) {
      const cx = x + tamano - 2;
      svg += '<circle cx="' + cx + '" cy="' + (y + 4) + '" r="8" class="num-marca" style="--c:' + colorDeViaje(m.viaje) + '"/>';
      svg += '<text class="num-marca-txt" x="' + cx + '" y="' + (y + 7.5) + '">' + (m.viaje + 1) + '</text>';
    }
    svg += '</g>';
  }
  return svg;
}

// Insignia de grupo de rivales (A, B, ...) y aro punteado rosado.
// Titila si otra estación del grupo tiene el mismo operador.
function dibujarInsignias(nivel, id, p, operador, coloracion, grupos) {
  let svg = '';
  for (let g = 0; g < grupos.length; g++) {
    const grupo = grupos[g];
    if (!grupo.includes(id)) {
      continue;
    }
    const letra = String.fromCharCode(65 + g);   // 65 es la "A"

    let choque = false;
    for (const otra of grupo) {
      if (otra !== id && coloracion[otra] !== undefined && coloracion[otra] === operador) {
        choque = true;
      }
    }
    const nombres = [];
    for (const otra of grupo) {
      nombres.push(escaparTexto(nombreEstacion(nivel, otra)));
    }

    let clase = 'insignia-rival';
    if (choque) {
      clase += ' conflicto';
    }
    const corrimiento = g * 20;
    svg += '<g class="' + clase + '">';
    svg += '<title>Grupo ' + letra + ': ' + nombres.join(', ') + ' se pelean todas entre sí</title>';
    svg += '<ellipse class="aro-rival" cx="' + p.x + '" cy="' + (p.y + 8) + '" rx="47" ry="21"/>';
    svg += imagenEnMapa('pelea', p.x - 78 - corrimiento, p.y - 40, 46, 46);
    svg += '<circle cx="' + (p.x - 40 - corrimiento) + '" cy="' + (p.y - 34) + '" r="11"/>';
    svg += '<text x="' + (p.x - 40 - corrimiento) + '" y="' + (p.y - 29.5) + '">' + letra + '</text>';
    svg += '</g>';
  }
  return svg;
}

// Etiqueta de la estación: pastilla oscura con el nombre y pastilla amarilla con el precio.
// clase "larga" (nombre completo) o "corta" (código); el CSS muestra una u otra según la pantalla.
function dibujarEtiqueta(nivel, id, p, texto, clase) {
  let y = p.y + 34;
  if (nivel.estacion.get(id).etiqueta === 'arriba') {
    y = p.y - 70;
  }
  const precio = '$' + nivel.costoEstacion.get(id);
  const anchoNombre = 16 + texto.length * 7.4;
  const anchoPrecio = 14 + precio.length * 8;
  const x = p.x - (anchoNombre + anchoPrecio - 4) / 2;

  let svg = '<g class="etiqueta ' + clase + '">';
  svg += '<rect class="et-nombre" x="' + x + '" y="' + (y - 11) + '" width="' + anchoNombre + '" height="22" rx="11"/>';
  svg += '<text class="et-nombre-txt" x="' + (x + anchoNombre / 2) + '" y="' + (y + 4.5) + '">' + escaparTexto(texto) + '</text>';
  svg += '<rect class="et-precio" x="' + (x + anchoNombre - 4) + '" y="' + (y - 11) + '" width="' + anchoPrecio + '" height="22" rx="11"/>';
  svg += '<text class="et-precio-txt" x="' + (x + anchoNombre - 4 + anchoPrecio / 2) + '" y="' + (y + 4.5) + '">' + precio + '</text>';
  svg += '</g>';
  return svg;
}

// El texto "+$X" (o "−$X") que sube o baja al tocar una estación.
function dibujarFlotante(juego, posiciones, caja) {
  const flotante = juego.flotante;
  if (flotante === null || !posiciones.has(flotante.id)) {
    return '';
  }
  const p = posiciones.get(flotante.id);
  // Cerca del borde derecho, el texto se pone a la izquierda para que no se salga.
  const aLaIzquierda = p.x > caja.x + caja.w - 110;
  let x = p.x + 30;
  let alineacion = 'start';
  if (aLaIzquierda) {
    x = p.x - 30;
    alineacion = 'end';
  }
  let clase = 'flotante baja';
  if (flotante.sube) {
    clase = 'flotante sube';
  }
  return '<text class="' + clase + '" x="' + x + '" y="' + (p.y - 40) + '" text-anchor="' + alineacion + '">' + flotante.texto + '</text>';
}
