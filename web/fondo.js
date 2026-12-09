// =============================================================================
// fondo.js
// La ciudad que se ve detrás del mapa.
//
// Se busca una imagen en este orden: fondo-mosaico (se repite como baldosas
// en todos los niveles), fondo-N (la del nivel N), fondo-grupoG (la del grupo
// de 4 niveles) y fondo (una para todos). Si no hay ninguna, se dibuja una ciudad sencilla
// con código: calles, aceras, edificios, parques, plazas, carros y un río.
// =============================================================================

import { crearAzar } from './utilidades.js';
import { direccionImagen } from './imagenes.js';

// Colores de los techos y las paredes de los edificios dibujados.
const TECHOS = ['#f4a99a', '#f9cf8f', '#9fd0ea', '#bfb2f5', '#f5bcd6', '#acdcbc', '#e9dcc4'];
const PAREDES = ['#d98b7d', '#e0ae6a', '#7fb0cc', '#9d8fd6', '#d99ab6', '#8cbd9b', '#c9b99d'];
const COLORES_AUTO = ['#ef6b5b', '#f4c34f', '#5aa4e0', '#ffffff', '#7bc47f'];

// La ciudad dibujada se guarda para no volver a calcularla si nada cambió.
let ciudadGuardada = null;   // { clave, svg }

// Olvida la ciudad guardada (se llama al cambiar de nivel o de tamaño de pantalla).
export function olvidarFondo() {
  ciudadGuardada = null;
}


// Devuelve el SVG del fondo.
//   vista:       rectángulo visible del mapa { x, y, w, h }
//   centro:      punto { x, y } en el centro de las estaciones
//   indiceNivel: 0 para el nivel 1, 1 para el nivel 2, ...
export function dibujarFondo(vista, centro, indiceNivel) {
  // 1. ¿Hay una ilustración para este nivel?
  const numeroNivel = indiceNivel + 1;
  const grupo = Math.floor(indiceNivel / 4) + 1;
  // Si hay un "mosaico" (una imagen cuyos bordes encajan entre sí), se usa en
  // todos los niveles: se repite como baldosas hasta cubrir la pantalla.
  // Así nunca se ve borroso, sin importar el tamaño.
  const mosaico = direccionImagen('fondo-mosaico');
  if (mosaico !== undefined) {
    return dibujarMosaico(vista, mosaico);
  }

  let ilustracion = direccionImagen('fondo-' + numeroNivel);

  if (ilustracion === undefined) {
    ilustracion = direccionImagen('fondo-grupo' + grupo);
  }
  if (ilustracion === undefined) {
    ilustracion = direccionImagen('fondo');
  }

  if (ilustracion !== undefined) {
    // La ilustración es cuadrada. Se centra bajo las estaciones y se hace tan
    // grande como haga falta para cubrir toda la pantalla.
    const izquierda = centro.x - vista.x;
    const derecha = vista.x + vista.w - centro.x;
    const arriba = centro.y - vista.y;
    const abajo = vista.y + vista.h - centro.y;
    const lado = 2 * Math.max(izquierda, derecha, arriba, abajo);

    let svg = '<g class="ciudad ilustrada" aria-hidden="true">';
    svg += '<image href="' + ilustracion + '" x="' + (centro.x - lado / 2) + '" y="' + (centro.y - lado / 2) + '" width="' + lado + '" height="' + lado + '" preserveAspectRatio="xMidYMid slice"/>';
    // Velo blanco muy suave para que el tablero resalte sobre el dibujo.
    svg += '<rect class="velo-ilustracion" x="' + (vista.x - 10) + '" y="' + (vista.y - 10) + '" width="' + (vista.w + 20) + '" height="' + (vista.h + 20) + '"/>';
    svg += '</g>';
    return svg;
  }

  // 2. Sin ilustración: ciudad dibujada con código.
  const clave = indiceNivel + '|' + vista.x.toFixed(1) + '|' + vista.y.toFixed(1) + '|' + vista.w.toFixed(1) + '|' + vista.h.toFixed(1);
  if (ciudadGuardada !== null && ciudadGuardada.clave === clave) {
    return ciudadGuardada.svg;
  }
  const svg = dibujarCiudad(vista, indiceNivel);
  ciudadGuardada = { clave: clave, svg: svg };
  return svg;
}


// Repite la imagen "mosaico" como baldosas sobre todo el rectángulo visible.
// Cada baldosa mide 480 × 480 unidades del mapa (4 manzanas de 120).
function dibujarMosaico(vista, direccion) {
  const lado = 480;
  let svg = '<g class="ciudad ilustrada" aria-hidden="true">';
  svg += '<defs><pattern id="baldosa-ciudad" patternUnits="userSpaceOnUse" x="0" y="0" width="' + lado + '" height="' + lado + '">';
  svg += '<image href="' + direccion + '" x="0" y="0" width="' + lado + '" height="' + lado + '"/>';
  svg += '</pattern></defs>';
  svg += '<rect x="' + (vista.x - 10) + '" y="' + (vista.y - 10) + '" width="' + (vista.w + 20) + '" height="' + (vista.h + 20) + '" fill="url(#baldosa-ciudad)"/>';
  svg += '<rect class="velo-ilustracion" x="' + (vista.x - 10) + '" y="' + (vista.y - 10) + '" width="' + (vista.w + 20) + '" height="' + (vista.h + 20) + '"/>';
  svg += '</g>';
  return svg;
}


// Dibuja la ciudad sencilla. La ciudad se arma en una cuadrícula de manzanas
// de 120 × 120. Cada manzana usa su propia semilla, así la ciudad no cambia
// al mover o redimensionar la pantalla.
function dibujarCiudad(vista, indiceNivel) {
  const paso = 120;    // tamaño de una manzana con su calle
  const calle = 30;    // ancho de la calle

  // Primera y última posición de la cuadrícula (con una manzana de sobra a cada lado).
  const xInicio = Math.floor(vista.x / paso) * paso - paso;
  const yInicio = Math.floor(vista.y / paso) * paso - paso;
  const xFin = vista.x + vista.w + paso;
  const yFin = vista.y + vista.h + paso;

  // El suelo se dibuja primero; los objetos (árboles, edificios, carros)
  // se guardan aparte para dibujarlos encima de todas las manzanas.
  let suelo = '<rect class="suelo" x="' + (vista.x - 60) + '" y="' + (vista.y - 60) + '" width="' + (vista.w + 120) + '" height="' + (vista.h + 120) + '"/>';
  let objetos = '';

  // Líneas punteadas en el centro de cada calle.
  for (let x = xInicio; x < xFin; x += paso) {
    suelo += '<line class="carril" x1="' + x + '" y1="' + yInicio + '" x2="' + x + '" y2="' + yFin + '"/>';
  }
  for (let y = yInicio; y < yFin; y += paso) {
    suelo += '<line class="carril" x1="' + xInicio + '" y1="' + y + '" x2="' + xFin + '" y2="' + y + '"/>';
  }

  for (let x = xInicio; x < xFin; x += paso) {
    for (let y = yInicio; y < yFin; y += paso) {
      const azar = crearAzar(1000 + indiceNivel * 7919 + (x / paso) * 131 + (y / paso) * 977);

      // La manzana (acera) ocupa la celda menos la calle.
      const mx = x + calle / 2;
      const my = y + calle / 2;
      const lado = paso - calle;
      suelo += '<rect class="acera" x="' + mx + '" y="' + my + '" width="' + lado + '" height="' + lado + '" rx="14"/>';

      const tipo = azar();
      if (tipo < 0.2) {
        // 20 %: parque con un sendero y cinco árboles.
        suelo += '<rect class="parque" x="' + (mx + 6) + '" y="' + (my + 6) + '" width="' + (lado - 12) + '" height="' + (lado - 12) + '" rx="10"/>';
        suelo += '<path class="sendero" d="M' + (mx + 10) + ' ' + (my + lado - 18) + ' Q' + (mx + lado / 2) + ' ' + (my + lado / 2) + ' ' + (mx + lado - 10) + ' ' + (my + 18) + '"/>';
        for (let k = 0; k < 5; k++) {
          const ax = mx + 16 + azar() * (lado - 32);
          const ay = my + 16 + azar() * (lado - 32);
          const radio = 6 + azar() * 5;
          objetos += dibujarArbol(ax, ay, radio);
        }
      } else if (tipo < 0.3) {
        // 10 %: plaza con cuatro baldosas de colores y un árbol en el centro.
        suelo += '<rect class="plaza" x="' + (mx + 6) + '" y="' + (my + 6) + '" width="' + (lado - 12) + '" height="' + (lado - 12) + '" rx="10"/>';
        for (let k = 0; k < 4; k++) {
          const columna = k % 2;
          const fila = Math.floor(k / 2);
          const bx = mx + 14 + columna * (lado / 2 - 6);
          const by = my + 14 + fila * (lado / 2 - 6);
          const color = TECHOS[Math.floor(azar() * TECHOS.length)];
          suelo += '<rect x="' + bx + '" y="' + by + '" width="' + (lado / 2 - 22) + '" height="' + (lado / 2 - 22) + '" rx="5" fill="' + color + '" opacity=".55"/>';
        }
        objetos += dibujarArbol(mx + lado / 2, my + lado / 2 - 3, 9);
      } else {
        // 70 %: hasta cuatro edificios, uno en cada cuarto de la manzana.
        objetos += dibujarEdificios(mx, my, lado, azar);
      }

      // A veces, un carro en la calle.
      if (azar() < 0.35) {
        objetos += dibujarCarro(x, y, mx, my, lado, azar);
      }
    }
  }

  let svg = suelo + objetos;

  // En los niveles pares (2, 4, 6...) pasa un río.
  if (indiceNivel % 2 === 1) {
    svg += dibujarRio(vista, indiceNivel);
  }

  // Velo claro encima de todo: la ciudad queda suave y el tablero resalta.
  svg += '<rect class="velo" x="' + (vista.x - 60) + '" y="' + (vista.y - 60) + '" width="' + (vista.w + 120) + '" height="' + (vista.h + 120) + '"/>';

  return '<g class="ciudad" aria-hidden="true">' + svg + '</g>';
}


// Un árbol visto desde arriba: sombra, copa oscura y copa clara.
function dibujarArbol(x, y, radio) {
  let svg = '<ellipse class="sombra" cx="' + (x + 3) + '" cy="' + (y + radio * 0.8) + '" rx="' + radio + '" ry="' + (radio * 0.45) + '"/>';
  svg += '<circle class="arbol-osc" cx="' + x + '" cy="' + y + '" r="' + radio + '"/>';
  svg += '<circle class="arbol" cx="' + (x - radio * 0.25) + '" cy="' + (y - radio * 0.3) + '" r="' + (radio * 0.7) + '"/>';
  return svg;
}


// Hasta cuatro edificios en una manzana, vistos en 3/4:
// techo arriba y, debajo, la fachada con ventanas.
function dibujarEdificios(mx, my, lado, azar) {
  let svg = '';
  const mitad = lado / 2;
  const lotes = [[0, 0], [1, 0], [0, 1], [1, 1]];   // [columna, fila] de cada cuarto

  for (const lote of lotes) {
    if (azar() < 0.22) {
      continue;   // a veces el lote queda vacío
    }
    const columna = lote[0];
    const fila = lote[1];

    const alto = 8 + Math.floor(azar() * 3) * 7;        // altura de la fachada
    const ancho = mitad - 10 - azar() * 6;
    const fondo = mitad - 10 - alto * 0.5;              // profundidad del techo
    const ex = mx + columna * mitad + (mitad - ancho) / 2;
    const ey = my + fila * mitad + 4 + alto;
    const color = Math.floor(azar() * TECHOS.length);

    // Ventanas: una cuadrícula de cuadritos sobre la fachada.
    let ventanas = '';
    for (let vy = ey + fondo - alto + 4; vy < ey + fondo - 3; vy += 7) {
      for (let vx = ex + 4; vx < ex + ancho - 4; vx += 7) {
        ventanas += '<rect x="' + vx + '" y="' + vy + '" width="3.5" height="3.5"/>';
      }
    }

    svg += '<g class="edificio">';
    svg += '<path class="sombra" d="M' + (ex + ancho) + ' ' + (ey + fondo - alto) + ' l' + (alto * 0.55) + ' ' + (alto * 0.35) + ' v' + alto + ' l-' + (alto * 0.55) + ' 0z"/>';
    svg += '<rect x="' + ex + '" y="' + (ey + fondo - alto) + '" width="' + ancho + '" height="' + alto + '" fill="' + PAREDES[color] + '"/>';
    svg += '<g class="ventanas">' + ventanas + '</g>';
    svg += '<rect x="' + ex + '" y="' + (ey - alto) + '" width="' + ancho + '" height="' + fondo + '" rx="2" fill="' + TECHOS[color] + '"/>';
    svg += '<rect class="borde-techo" x="' + (ex + 2) + '" y="' + (ey - alto + 2) + '" width="' + (ancho - 4) + '" height="' + (fondo - 4) + '" rx="1.5"/>';
    svg += '</g>';
  }
  return svg;
}


// Un carro en la calle horizontal o en la vertical de la manzana.
function dibujarCarro(x, y, mx, my, lado, azar) {
  const horizontal = azar() < 0.5;
  const color = COLORES_AUTO[Math.floor(azar() * COLORES_AUTO.length)];

  let cx;
  let cy;
  if (horizontal) {
    cx = mx + azar() * (lado - 20);
    if (azar() < 0.5) {
      cy = y - 5 - 6;
    } else {
      cy = y - 5 + 6;
    }
  } else {
    if (azar() < 0.5) {
      cx = x - 5 - 6;
    } else {
      cx = x - 5 + 6;
    }
    cy = my + azar() * (lado - 20);
  }

  let ancho = 10;
  let alto = 18;
  if (horizontal) {
    ancho = 18;
    alto = 10;
  }
  return '<rect class="auto" x="' + cx + '" y="' + cy + '" width="' + ancho + '" height="' + alto + '" rx="3" fill="' + color + '"/>';
}


// Un río ondulado que cruza la pantalla de lado a lado.
function dibujarRio(vista, indiceNivel) {
  const azar = crearAzar(77 + indiceNivel);
  const yRio = vista.y + vista.h * (0.15 + azar() * 0.2);

  const puntos = [];
  for (let x = vista.x - 80; x <= vista.x + vista.w + 80; x += 60) {
    const y = yRio + Math.sin(x / 70) * 18;
    puntos.push(x + ',' + y.toFixed(1));
  }
  const lista = puntos.join(' ');

  let svg = '<polyline class="rio-orilla" points="' + lista + '"/>';
  svg += '<polyline class="rio" points="' + lista + '"/>';
  svg += '<polyline class="rio-brillo" points="' + lista + '"/>';
  return svg;
}
