// =============================================================================
// optimo.js
// La mejor solución posible de un nivel: las rutas P1, ..., Pm y la coloración
// propia f de sus estaciones que hacen mínimo
//
//     Total = L · k + C_f(P1) + ... + C_f(Pm)
//
// Método exacto (revisa todas las posibilidades que importan):
//   1. Se recorren las coloraciones propias parciales: cada estación queda
//      pintada con algún operador o sin pintar. Origen y destino de cada viaje
//      siempre quedan pintados. No se repiten coloraciones que solo cambian
//      el nombre de los colores.
//   2. Para cada coloración se busca con Dijkstra la ruta más barata de cada
//      viaje, pasando solo por estaciones pintadas.
//   3. Se guarda la combinación más barata.
//
// Poda (ahorra tiempo sin cambiar el resultado):
//   Sin transbordos y pudiendo pasar por cualquier estación, cada viaje cuesta
//   al menos su ruta más barata. A la suma de esas rutas la llamamos base.
//   Entonces cualquier solución con k operadores cuesta al menos L · k + base.
//   Si eso ya supera la mejor solución conocida, no vale la pena revisarla.
// =============================================================================

import { recorrerColoraciones, cliqueMaximo, numeroCromatico, coloracionVoraz } from './coloracion.js';
import { rutaMasBarata } from './dijkstra.js';
import { operadoresUsados } from './modelo.js';


// Para una coloración fija, busca la ruta más barata de cada viaje.
// Devuelve una lista con un { ruta, costo } por viaje.
// Por defecto solo pasa por estaciones pintadas.
export function rutasOptimasPara(nivel, coloracion, opciones) {
  if (opciones === undefined) {
    opciones = { soloPintadas: true };
  }
  const resultado = [];
  for (const viaje of nivel.viajes) {
    resultado.push(rutaMasBarata(nivel, coloracion, viaje.origen, viaje.destino, opciones));
  }
  return resultado;
}


// Junta las estaciones de varias rutas, sin repetir.
export function estacionesDeRutas(rutas) {
  const vistas = new Set();
  const lista = [];
  for (const ruta of rutas) {
    for (const id of ruta) {
      if (!vistas.has(id)) {
        vistas.add(id);
        lista.push(id);
      }
    }
  }
  return lista;
}


// Suma una lista de números.
function sumar(numeros) {
  let suma = 0;
  for (const n of numeros) {
    suma = suma + n;
  }
  return suma;
}


// Calcula cuánto cuesta una coloración con sus mejores rutas.
// Si algún viaje no tiene ruta (no hay camino por estaciones pintadas), devuelve null.
function evaluar(nivel, coloracion) {
  const k = operadoresUsados(coloracion);
  const resultados = rutasOptimasPara(nivel, coloracion);

  const rutas = [];
  const costosRutas = [];
  for (const r of resultados) {
    if (r.ruta === null) {
      return null;
    }
    rutas.push(r.ruta);
    costosRutas.push(r.costo);
  }

  return {
    total: nivel.costoOperador * k + sumar(costosRutas),
    operadores: k,
    pintadas: Object.keys(coloracion).length,
    coloracion: Object.assign({}, coloracion),   // copia, porque el original se reutiliza
    rutas: rutas,
    costosRutas: costosRutas,
  };
}


// Decide si la solución a es mejor que la b.
// Primero gana el menor total; si empatan, la de menos operadores;
// si siguen empatadas, la que pinta menos estaciones.
function esMejor(a, b) {
  if (b === null) {
    return true;
  }
  if (a.total !== b.total) {
    return a.total < b.total;
  }
  if (a.operadores !== b.operadores) {
    return a.operadores < b.operadores;
  }
  return a.pintadas < b.pintadas;
}


// Calcula la solución óptima del nivel.
export function calcularOptimo(nivel) {
  // 1. Cota inferior "base": rutas más baratas sin transbordos y sin exigir pintura.
  const nivelSinTransbordos = Object.assign({}, nivel);
  nivelSinTransbordos.costoTransbordo = 0;
  const rutasBase = rutasOptimasPara(nivelSinTransbordos, {}, { soloPintadas: false });
  const listaRutasBase = [];
  const costosBase = [];
  for (const r of rutasBase) {
    listaRutasBase.push(r.ruta);
    costosBase.push(r.costo);
  }
  const base = sumar(costosBase);

  // 2. Primera solución conocida: esas mismas rutas, con sus estaciones
  //    pintadas por la coloración voraz. Sirve de punto de partida para podar.
  const coloracionInicial = coloracionVoraz(nivel, estacionesDeRutas(listaRutasBase));
  let mejor = evaluar(nivel, coloracionInicial);

  // 3. Máximo de operadores que vale la pena probar:
  //    L · k + base ≤ mejor.total  →  k ≤ (mejor.total − base) / L
  let kMax = Math.floor((mejor.total - base) / nivel.costoOperador);
  if (kMax < 1) {
    kMax = 1;
  }

  // Origen y destino de cada viaje siempre van pintados.
  const obligatorias = new Set();
  for (const viaje of nivel.viajes) {
    obligatorias.add(viaje.origen);
    obligatorias.add(viaje.destino);
  }

  // 4. Recorrer las coloraciones y quedarse con la mejor.
  let revisadas = 0;
  recorrerColoraciones(nivel, function (coloracion, k) {
    revisadas = revisadas + 1;

    // Poda: si ni en el mejor caso puede ganarle a la mejor conocida, se salta.
    const cota = nivel.costoOperador * k + base;
    if (cota > mejor.total) {
      return;
    }
    if (cota === mejor.total && k >= mejor.operadores) {
      return;
    }

    const candidato = evaluar(nivel, coloracion);
    if (candidato !== null && esMejor(candidato, mejor)) {
      mejor = candidato;
    }
  }, { kMax: kMax, parcial: true, obligatorias: obligatorias });

  // 5. La respuesta solo necesita pintar las estaciones de sus rutas.
  const usadas = estacionesDeRutas(mejor.rutas);
  const coloracion = {};
  for (const id of usadas) {
    coloracion[id] = mejor.coloracion[id];
  }
  const operadores = operadoresUsados(coloracion);

  return {
    total: nivel.costoOperador * operadores + sumar(mejor.costosRutas),
    operadores: operadores,
    coloracion: coloracion,
    rutas: mejor.rutas,
    costosRutas: mejor.costosRutas,
    numeroCromatico: numeroCromatico(nivel, usadas),   // operadores mínimos para esas estaciones
    clique: cliqueMaximo(nivel, usadas),
    coloracionesRevisadas: revisadas,
  };
}
