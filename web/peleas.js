// =============================================================================
// peleas.js
// Cómo se dibujan las peleas (las aristas del grafo H) en el mapa.
//
//   - Si 4 o más estaciones se pelean todas entre sí (un clique de H), no se
//     dibuja un rayo por cada pareja: cada estación del grupo lleva una
//     insignia con la misma letra (A, B, ...). Si no, el mapa se llena de rayos.
//   - Las demás peleas son rayos en zigzag. Se prueba primero la línea recta y,
//     si pasaría por una estación o por un riel, una curva cada vez más abierta.
// =============================================================================

import { clavePar } from '../motor/modelo.js';
import { distanciaEntre } from './utilidades.js';
import { imagenEnMapa } from './imagenes.js';


// -----------------------------------------------------------------------------
// Grupos de rivales (cliques de 4 o más)
// -----------------------------------------------------------------------------

// Busca los grupos de 4 o más estaciones que se pelean todas entre sí.
// Devuelve:
//   grupos:    lista de grupos (cada grupo es una lista de ids)
//   cubiertas: Set con las peleas (clave "u|v") que ya quedan representadas
//              por algún grupo, para no dibujarlas también como rayo
export function buscarGruposRivales(nivel) {
  // 1. Todos los cliques maximales con 4 o más estaciones (Bron–Kerbosch).
  const maximales = [];

  function extender(actual, candidatos, excluidos) {
    if (candidatos.length === 0 && excluidos.length === 0) {
      if (actual.length >= 4) {
        maximales.push(actual);
      }
      return;
    }
    const porProbar = candidatos.slice();
    for (const v of porProbar) {
      const peleadosDeV = nivel.peleas.get(v);

      const nuevoActual = actual.slice();
      nuevoActual.push(v);
      const nuevosCandidatos = [];
      for (const x of candidatos) {
        if (peleadosDeV.has(x)) {
          nuevosCandidatos.push(x);
        }
      }
      const nuevosExcluidos = [];
      for (const x of excluidos) {
        if (peleadosDeV.has(x)) {
          nuevosExcluidos.push(x);
        }
      }
      extender(nuevoActual, nuevosCandidatos, nuevosExcluidos);

      const restantes = [];
      for (const x of candidatos) {
        if (x !== v) {
          restantes.push(x);
        }
      }
      candidatos = restantes;
      excluidos = excluidos.slice();
      excluidos.push(v);
    }
  }
  extender([], nivel.ids.slice(), []);

  // 2. Primero los grupos más grandes.
  maximales.sort(function (a, b) {
    return b.length - a.length;
  });

  // 3. Se acepta un grupo si aporta al menos 4 peleas que ningún otro grupo cubre.
  const cubiertas = new Set();
  const grupos = [];
  for (const grupo of maximales) {
    const nuevas = [];
    for (let i = 0; i < grupo.length; i++) {
      for (let j = i + 1; j < grupo.length; j++) {
        const clave = clavePar(grupo[i], grupo[j]);
        if (!cubiertas.has(clave)) {
          nuevas.push(clave);
        }
      }
    }
    if (nuevas.length < 4) {
      continue;
    }
    for (const clave of nuevas) {
      cubiertas.add(clave);
    }
    // Las estaciones del grupo, en el mismo orden en que aparecen en el nivel.
    grupo.sort(function (a, b) {
      return nivel.ids.indexOf(a) - nivel.ids.indexOf(b);
    });
    grupos.push(grupo);
  }

  return { grupos: grupos, cubiertas: cubiertas };
}


// -----------------------------------------------------------------------------
// Curvas para las peleas sueltas
// -----------------------------------------------------------------------------

// Punto de una curva de Bézier cuadrática (a → c → b) en el instante t (0 a 1).
function puntoDeCurva(a, c, b, t) {
  const uno = 1 - t;
  return {
    x: uno * uno * a.x + 2 * uno * t * c.x + t * t * b.x,
    y: uno * uno * a.y + 2 * uno * t * c.y + t * t * b.y,
  };
}

// 11 puntos repartidos a lo largo de la curva, para revisar choques.
function muestrasDeCurva(a, c, b) {
  const puntos = [];
  for (let k = 1; k < 12; k++) {
    puntos.push(puntoDeCurva(a, c, b, k / 12));
  }
  return puntos;
}

// Calcula la forma de cada pelea que se dibuja como rayo.
//   posiciones: Map id -> {x, y} de cada estación en pantalla
//   cubiertas:  peleas que ya están representadas por un grupo (no se dibujan)
// Devuelve una lista de curvas { u, v, a, b, c, pico }:
//   a, b: puntos donde empieza y termina el rayo (un poco antes de cada estación)
//   c:    punto de control de la curva (si está en el medio, es una recta)
//   pico: punto donde va el ícono de pelea
export function colocarCurvasDePeleas(nivel, posiciones, cubiertas) {
  // Centro de todas las estaciones: las curvas prefieren abrirse hacia afuera.
  let sumaX = 0;
  let sumaY = 0;
  for (const id of nivel.ids) {
    sumaX = sumaX + posiciones.get(id).x;
    sumaY = sumaY + posiciones.get(id).y;
  }
  const centro = { x: sumaX / nivel.ids.length, y: sumaY / nivel.ids.length };

  // Obstáculos: estaciones (radio 36), puntos a lo largo de cada riel (radio 14)
  // y la pastilla de precio en la mitad del riel (radio 22).
  const obstaculos = [];
  for (const id of nivel.ids) {
    const p = posiciones.get(id);
    obstaculos.push({ x: p.x, y: p.y, r: 36, id: id });
  }
  for (const u of nivel.ids) {
    for (const v of nivel.tramos.get(u).keys()) {
      if (u >= v) {
        continue;   // cada riel una sola vez
      }
      const a = posiciones.get(u);
      const b = posiciones.get(v);
      const largo = distanciaEntre(a, b);
      for (let d = 30; d < largo - 30; d += 18) {
        obstaculos.push({ x: a.x + (b.x - a.x) * d / largo, y: a.y + (b.y - a.y) * d / largo, r: 14 });
      }
      obstaculos.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: 22 });
    }
  }

  // Peleas sueltas, de la más corta a la más larga.
  const peleas = [];
  for (const pelea of nivel.listaPeleas) {
    if (!cubiertas.has(clavePar(pelea[0], pelea[1]))) {
      peleas.push(pelea);
    }
  }
  peleas.sort(function (p, q) {
    const largoP = distanciaEntre(posiciones.get(p[0]), posiciones.get(p[1]));
    const largoQ = distanciaEntre(posiciones.get(q[0]), posiciones.get(q[1]));
    return largoP - largoQ;
  });

  const curvas = [];
  const yaColocadas = [];   // muestras de las curvas ya puestas

  for (const pelea of peleas) {
    const u = pelea[0];
    const v = pelea[1];
    const a = posiciones.get(u);
    const b = posiciones.get(v);

    // Dirección de u a v (unitaria) y su perpendicular.
    const largo = distanciaEntre(a, b);
    const ux = (b.x - a.x) / largo;
    const uy = (b.y - a.y) / largo;
    let nx = -uy;
    let ny = ux;
    const medio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    // La perpendicular debe apuntar hacia afuera (lejos del centro).
    if ((medio.x - centro.x) * nx + (medio.y - centro.y) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }
    const inicio = { x: a.x + ux * 30, y: a.y + uy * 30 };
    const fin = { x: b.x - ux * 30, y: b.y - uy * 30 };

    // Opciones: recta (0), luego 40, -40, 66, -66, ... (abierta hacia afuera o hacia adentro).
    const opciones = [0];
    for (let paso = 0; paso < 8; paso++) {
      opciones.push(40 + paso * 26);
      opciones.push(-(40 + paso * 26));
    }

    // Se queda con la opción de menor castigo.
    let mejor = null;
    for (let i = 0; i < opciones.length; i++) {
      const curva = opciones[i];
      const c = { x: medio.x + nx * curva, y: medio.y + ny * curva };
      const pico = { x: medio.x + nx * curva / 2, y: medio.y + ny * curva / 2 };
      const muestras = muestrasDeCurva(inicio, c, fin);
      muestras.push(pico);

      // Castigo base: preferir curvas poco abiertas y hacia afuera.
      let castigo = Math.ceil(i / 2) * 0.7;
      if (curva < 0) {
        castigo = castigo + 0.3;
      }
      for (const m of muestras) {
        // +1 por cada obstáculo que la curva toca (salvo sus propias estaciones).
        for (const o of obstaculos) {
          if (o.id !== u && o.id !== v && distanciaEntre(m, o) < o.r) {
            castigo = castigo + 1;
          }
        }
        // Cruzarse una vez con otra pelea se lee bien; ir pegada a otra, no.
        let cerca = 0;
        for (const otra of yaColocadas) {
          for (const q of otra) {
            if (distanciaEntre(m, q) < 18) {
              cerca = cerca + 1;
            }
          }
        }
        if (cerca > 1) {
          castigo = castigo + 1.5 * cerca;
        }
      }

      if (mejor === null || castigo < mejor.castigo) {
        mejor = { castigo: castigo, c: c, pico: pico, muestras: muestras };
      }
    }

    yaColocadas.push(mejor.muestras);
    curvas.push({ u: u, v: v, a: inicio, b: fin, c: mejor.c, pico: mejor.pico });
  }

  return curvas;
}


// SVG de un rayo en zigzag a lo largo de una curva, con el ícono de pelea.
// Si las dos estaciones tienen el mismo operador (conflicto), el rayo titila.
export function dibujarRayo(curva, conflicto) {
  const a = curva.a;
  const b = curva.b;
  const c = curva.c;

  const pasos = Math.max(6, Math.round(distanciaEntre(a, b) / 13));
  const puntos = [];
  for (let k = 0; k <= pasos; k++) {
    const t = k / pasos;
    const p = puntoDeCurva(a, c, b, t);

    // Dirección de la curva en ese punto (derivada), para mover el punto
    // un poco hacia un lado y hacia el otro: eso hace el zigzag.
    const tx = 2 * (1 - t) * (c.x - a.x) + 2 * t * (b.x - c.x);
    const ty = 2 * (1 - t) * (c.y - a.y) + 2 * t * (b.y - c.y);
    let largo = Math.sqrt(tx * tx + ty * ty);
    if (largo === 0) {
      largo = 1;
    }
    let desplazamiento = 0;
    if (k !== 0 && k !== pasos) {
      if (k % 2 === 1) {
        desplazamiento = 3.5;
      } else {
        desplazamiento = -3.5;
      }
    }
    const x = p.x - (ty / largo) * desplazamiento;
    const y = p.y + (tx / largo) * desplazamiento;
    puntos.push(x.toFixed(1) + ',' + y.toFixed(1));
  }
  const lista = puntos.join(' ');

  let clase = 'pelea';
  if (conflicto) {
    clase = 'pelea conflicto';
  }
  let svg = '<g class="' + clase + '">';
  svg += '<polyline class="rayo-brillo" points="' + lista + '" filter="url(#brillo)"/>';
  svg += '<polyline class="rayo" points="' + lista + '"/>';
  svg += '<g class="prohibido">' + imagenEnMapa('pelea', curva.pico.x - 23, curva.pico.y - 23, 46, 46) + '</g>';
  svg += '</g>';
  return svg;
}
