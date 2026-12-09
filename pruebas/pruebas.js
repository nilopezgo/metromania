// =============================================================================
// pruebas.js
// Pruebas automáticas del motor.  Uso:  node pruebas/pruebas.js
//
// Hay de tres tipos:
//   1. Casos calculados a mano (por ejemplo, el costo de una ruta del nivel 5).
//   2. Reglas del juego (rutas inválidas, deshacer, dinero gastado...).
//   3. Comparación con métodos de fuerza bruta escritos aparte, que prueban
//      TODAS las posibilidades. Si el motor y la fuerza bruta dan lo mismo en
//      los 12 niveles, el motor está calculando bien el óptimo.
// =============================================================================

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validarNivel,
  prepararNivel,
  esColoracionPropia,
  peleasEnConflicto,
  operadoresUsados,
  revisarRuta,
  contarTransbordos,
  costoRuta,
  costoTotal,
  rutaMasBarata,
  estacionesSinPintar,
  numeroCromatico,
  coloracionVoraz,
  gradoMaximo,
  calcularOptimo,
  Partida,
} from '../motor/index.js';


// -----------------------------------------------------------------------------
// Ayudas
// -----------------------------------------------------------------------------

const carpeta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'niveles');

// Archivos nivel01.json ... nivel12.json, en orden.
const archivosNivel = [];
for (const archivo of fs.readdirSync(carpeta)) {
  if (/^nivel\d+\.json$/.test(archivo)) {
    archivosNivel.push(archivo);
  }
}
archivosNivel.sort();

// Lee el JSON de un nivel.
function leer(archivo) {
  return JSON.parse(fs.readFileSync(path.join(carpeta, archivo), 'utf8'));
}

// Corre una prueba: si la función lanza un error, la prueba falla.
let pasadas = 0;
function prueba(nombre, funcion) {
  try {
    funcion();
    pasadas = pasadas + 1;
    console.log('  ok   ' + nombre);
  } catch (error) {
    console.log('  FALLA ' + nombre + '\n        ' + error.message);
    process.exitCode = 1;
  }
}

// Copia una coloración y le cambia (o agrega) una estación.
function conCambio(coloracion, id, operador) {
  const copia = Object.assign({}, coloracion);
  copia[id] = operador;
  return copia;
}


// -----------------------------------------------------------------------------
// Nivel 5: el triángulo Am–Te–Ch
// -----------------------------------------------------------------------------

console.log('\nNivel 5: el triángulo Am–Te–Ch');
const datos5 = leer('nivel05.json');
const n5 = prepararNivel(datos5);
const rutaTriangulo = ['Am', 'Ke', 'Te', 'Ch'];
const fTriangulo = { Am: 1, Ke: 1, Te: 2, Ch: 3 };

prueba('pintura parcial: solo las estaciones de la ruta, y es propia', function () {
  assert.ok(esColoracionPropia(n5, fTriangulo));
  assert.deepEqual(estacionesSinPintar(n5, fTriangulo, rutaTriangulo), []);
  assert.equal(estacionesSinPintar(n5, fTriangulo).length, 3);   // Re, Ga, Sa quedan sin pintar
});

prueba('peleadas pintadas iguales violan la coloración; las sin pintar no cuentan', function () {
  assert.deepEqual(peleasEnConflicto(n5, conCambio(fTriangulo, 'Ch', 1)), [['Am', 'Ch']]);
  assert.ok(esColoracionPropia(n5, { Am: 1 }));   // Te y Ch sin pintar
});

prueba('operadores usados = colores distintos (1, 2 y 5 cuentan como 3)', function () {
  assert.equal(operadoresUsados({ a: 1, b: 5, c: 2, d: 5 }), 3);
});

prueba('costo de la ruta del triángulo: 12 + 2 transbordos × 3 = 18; total 33', function () {
  assert.deepEqual(costoRuta(n5, rutaTriangulo, fTriangulo), { tramos: 8, estaciones: 4, transbordos: 2, costoTransbordos: 6, total: 18 });
  assert.equal(costoTotal(n5, fTriangulo, [rutaTriangulo]).total, 33);
});

prueba('el óptimo es 33: pasa por el triángulo con 3 operadores', function () {
  const optimo = calcularOptimo(n5);
  assert.equal(optimo.total, 33);
  assert.equal(optimo.operadores, 3);
  assert.deepEqual(optimo.rutas[0], rutaTriangulo);
  assert.equal(optimo.numeroCromatico, 3);
  assert.deepEqual(optimo.clique.slice().sort(), ['Am', 'Ch', 'Te']);
});

prueba('esquivar el triángulo por Santa Fe cuesta 34 (2 operadores)', function () {
  const f = { Am: 1, Re: 1, Sa: 1, Ch: 2 };
  assert.equal(costoTotal(n5, f, [['Am', 'Re', 'Sa', 'Ch']]).total, 34);
});

prueba('Dijkstra solo pasa por estaciones pintadas', function () {
  assert.deepEqual(rutaMasBarata(n5, fTriangulo, 'Am', 'Ch', { soloPintadas: true }), { ruta: rutaTriangulo, costo: 18 });
  assert.equal(rutaMasBarata(n5, { Am: 1 }, 'Am', 'Ch', { soloPintadas: true }).costo, Infinity);
});

prueba('χ de un subconjunto de estaciones', function () {
  assert.equal(numeroCromatico(n5, ['Am', 'Re', 'Sa', 'Ch']), 2);
  assert.equal(numeroCromatico(n5, rutaTriangulo), 3);
  assert.equal(numeroCromatico(n5, []), 0);
});

prueba('la coloración voraz es propia y usa a lo sumo Δ + 1 colores (Prop. 2)', function () {
  for (const archivo of archivosNivel) {
    const nivel = prepararNivel(leer(archivo));
    const f = coloracionVoraz(nivel);
    assert.ok(esColoracionPropia(nivel, f), archivo);
    assert.ok(operadoresUsados(f) <= gradoMaximo(nivel) + 1, archivo);
  }
});


// -----------------------------------------------------------------------------
// Otros niveles
// -----------------------------------------------------------------------------

console.log('\nOtros niveles');

prueba('nivel 3: esquivar la pelea (14) sale más barato que la ruta corta (21)', function () {
  const nivel = prepararNivel(leer('nivel03.json'));
  assert.equal(calcularOptimo(nivel).total, 14);
  assert.equal(costoTotal(nivel, { Am: 1, Ke: 1, Ce: 2 }, [['Am', 'Ke', 'Ce']]).total, 21);
});

prueba('nivel 4: óptimo 25; la ruta de menos tramos obliga a 3 transbordos (32)', function () {
  const nivel = prepararNivel(leer('nivel04.json'));
  const optimo = calcularOptimo(nivel);
  assert.equal(optimo.total, 25);
  assert.deepEqual(optimo.rutas[0], ['Su', 'Ni', 'Te', 'Ch']);
  const f = { Su: 1, Ni: 2, Ba: 1, Ch: 2 };
  assert.ok(esColoracionPropia(nivel, f));
  assert.equal(costoTotal(nivel, f, [['Su', 'Ni', 'Ba', 'Ch']]).total, 32);
});


// -----------------------------------------------------------------------------
// Rutas (Definición 5)
// -----------------------------------------------------------------------------

console.log('\nRutas (Def. 5)');
const viaje5 = n5.viajes[0];

prueba('rechaza rutas que no empiezan en el origen', function () {
  assert.ok(!revisarRuta(n5, viaje5, ['Ke', 'Te', 'Ch']).ok);
});
prueba('rechaza rutas que no terminan en el destino', function () {
  assert.ok(!revisarRuta(n5, viaje5, ['Am', 'Ke', 'Te']).ok);
});
prueba('rechaza saltos sin tramo', function () {
  assert.ok(!revisarRuta(n5, viaje5, ['Am', 'Te', 'Ch']).ok);
});
prueba('rechaza estaciones repetidas', function () {
  assert.ok(!revisarRuta(n5, viaje5, ['Am', 'Ke', 'Te', 'Re', 'Am', 'Ch']).ok);
});
prueba('rechaza estaciones que no existen', function () {
  assert.ok(!revisarRuta(n5, viaje5, ['Am', 'Xx', 'Ch']).ok);
});
prueba('cuenta transbordos solo entre estaciones pintadas', function () {
  assert.equal(contarTransbordos(rutaTriangulo, fTriangulo), 2);
  assert.equal(contarTransbordos(rutaTriangulo, { Am: 1, Te: 2 }), 0);
});


// -----------------------------------------------------------------------------
// Validación de niveles
// -----------------------------------------------------------------------------

console.log('\nValidación de niveles');

prueba('todos los niveles de la carpeta son válidos', function () {
  for (const archivo of archivosNivel) {
    assert.deepEqual(validarNivel(leer(archivo)), [], archivo);
  }
});

prueba('detecta costos negativos y peleas inventadas', function () {
  const malo = {
    costoOperador: 5,
    costoTransbordo: 1,
    viajes: [{ origen: 'A', destino: 'C' }],
    estaciones: [{ id: 'A', costo: 1 }, { id: 'B', costo: -2 }, { id: 'C', costo: 1 }],
    tramos: [{ u: 'A', v: 'B', costo: 1 }],
    peleas: [['A', 'Z']],
  };
  const errores = validarNivel(malo).join(' ');
  assert.match(errores, /B debe tener un costo/);
  assert.match(errores, /pelea A–Z/);
});

prueba('detecta un destino sin camino', function () {
  const sinCamino = {
    costoOperador: 5,
    costoTransbordo: 1,
    viajes: [{ origen: 'A', destino: 'C' }],
    estaciones: [{ id: 'A', costo: 1 }, { id: 'B', costo: 1 }, { id: 'C', costo: 1 }],
    tramos: [{ u: 'A', v: 'B', costo: 1 }],
    peleas: [],
  };
  assert.match(validarNivel(sinCamino).join(' '), /No hay ningún camino de A a C/);
});

prueba('los presupuestos alcanzan para el óptimo', function () {
  for (const archivo of archivosNivel) {
    const datos = leer(archivo);
    assert.ok(datos.presupuesto >= calcularOptimo(prepararNivel(datos)).total, archivo);
  }
});


// -----------------------------------------------------------------------------
// Comparación con fuerza bruta (métodos escritos aparte del motor)
// -----------------------------------------------------------------------------

console.log('\nComparación con fuerza bruta independiente');

// Todas las rutas simples (sin repetir estaciones) de origen a destino.
// Se recorre el grafo en profundidad probando cada vecino no visitado.
function rutasSimples(nivel, origen, destino) {
  const todas = [];
  const ruta = [origen];

  function avanzar() {
    const actual = ruta[ruta.length - 1];
    if (actual === destino) {
      todas.push(ruta.slice());
      return;
    }
    for (const vecino of nivel.tramos.get(actual).keys()) {
      if (!ruta.includes(vecino)) {
        ruta.push(vecino);
        avanzar();
        ruta.pop();
      }
    }
  }

  avanzar();
  return todas;
}

// Todas las formas de dar a cada estación "sin pintar" o un color de 1 a kMax,
// quedándose solo con las propias. Sin trucos: cuenta en base (kMax + 1).
function coloracionesParcialesIngenuas(nivel, kMax) {
  const lista = [];
  const base = kMax + 1;
  const total = Math.pow(base, nivel.ids.length);
  for (let codigo = 0; codigo < total; codigo++) {
    const f = {};
    let resto = codigo;
    for (const id of nivel.ids) {
      const color = resto % base;   // 0 = sin pintar
      if (color > 0) {
        f[id] = color;
      }
      resto = Math.floor(resto / base);
    }
    if (esColoracionPropia(nivel, f)) {
      lista.push(f);
    }
  }
  return lista;
}

// El menor costo entre las rutas cuyas estaciones están todas pintadas.
function minimoEntreRutasPintadas(nivel, rutas, f) {
  let minimo = Infinity;
  for (const ruta of rutas) {
    if (estacionesSinPintar(nivel, f, ruta).length === 0) {
      const costo = costoRuta(nivel, ruta, f).total;
      if (costo < minimo) {
        minimo = costo;
      }
    }
  }
  return minimo;
}

prueba('Dijkstra = mínimo sobre las rutas simples por estaciones pintadas (Prop. 3)', function () {
  for (const archivo of ['nivel03.json', 'nivel04.json', 'nivel05.json']) {
    const nivel = prepararNivel(leer(archivo));
    const origen = nivel.viajes[0].origen;
    const destino = nivel.viajes[0].destino;
    const rutas = rutasSimples(nivel, origen, destino);
    for (const f of coloracionesParcialesIngenuas(nivel, 3)) {
      const esperado = minimoEntreRutasPintadas(nivel, rutas, f);
      assert.equal(rutaMasBarata(nivel, f, origen, destino, { soloPintadas: true }).costo, esperado, archivo);
    }
  }
});

// Segundo método exacto, distinto al del motor: probar todas las combinaciones
// de rutas simples (una por viaje) y, para cada una, todas las coloraciones
// propias de solo sus estaciones. Pintar estaciones fuera de las rutas nunca
// ayuda, así que esto da el óptimo verdadero.
function optimoPorRutas(nivel) {
  const rutasPorViaje = [];
  for (const viaje of nivel.viajes) {
    rutasPorViaje.push(rutasSimples(nivel, viaje.origen, viaje.destino));
  }

  let mejor = Infinity;
  const elegidas = [];

  // Prueba todas las coloraciones propias de las estaciones S para las rutas elegidas.
  function probarColores(S) {
    const f = {};
    function pintar(j) {
      if (j === S.length) {
        let total = nivel.costoOperador * operadoresUsados(f);
        for (const ruta of elegidas) {
          total = total + costoRuta(nivel, ruta, f).total;
        }
        if (total < mejor) {
          mejor = total;
        }
        return;
      }
      const usados = new Set(Object.values(f)).size;
      const tope = Math.min(usados + 1, 4);
      for (let color = 1; color <= tope; color++) {
        let choca = false;
        for (const peleado of nivel.peleas.get(S[j])) {
          if (f[peleado] === color) {
            choca = true;
          }
        }
        if (choca) {
          continue;
        }
        f[S[j]] = color;
        pintar(j + 1);
        delete f[S[j]];
      }
    }
    pintar(0);
  }

  // Elige una ruta para cada viaje, una combinación a la vez.
  function combinar(i) {
    if (i === rutasPorViaje.length) {
      // Costo sin operadores ni transbordos: si ni así mejora, no vale la pena.
      let base = 0;
      const S = new Set();
      for (const ruta of elegidas) {
        const c = costoRuta(nivel, ruta, {});
        base = base + c.tramos + c.estaciones;
        for (const id of ruta) {
          S.add(id);
        }
      }
      if (base + nivel.costoOperador >= mejor) {
        return;
      }
      probarColores(Array.from(S).sort());
      return;
    }
    for (const ruta of rutasPorViaje[i]) {
      elegidas.push(ruta);
      combinar(i + 1);
      elegidas.pop();
    }
  }

  combinar(0);
  return mejor;
}

prueba('calcularOptimo = método independiente por rutas, en los 12 niveles', function () {
  for (const archivo of archivosNivel) {
    const nivel = prepararNivel(leer(archivo));
    assert.equal(calcularOptimo(nivel).total, optimoPorRutas(nivel), archivo);
  }
});

prueba('calcularOptimo = fuerza bruta de coloraciones parciales (niveles de hasta 7 estaciones)', function () {
  for (const archivo of archivosNivel) {
    const nivel = prepararNivel(leer(archivo));
    if (nivel.ids.length > 7) {
      continue;
    }
    const rutasPorViaje = [];
    for (const viaje of nivel.viajes) {
      rutasPorViaje.push(rutasSimples(nivel, viaje.origen, viaje.destino));
    }
    let mejor = Infinity;
    for (const f of coloracionesParcialesIngenuas(nivel, 3)) {
      let total = nivel.costoOperador * operadoresUsados(f);
      for (const rutas of rutasPorViaje) {
        total = total + minimoEntreRutasPintadas(nivel, rutas, f);
      }
      if (total < mejor) {
        mejor = total;
      }
    }
    assert.equal(calcularOptimo(nivel).total, mejor, archivo);
  }
});


// -----------------------------------------------------------------------------
// Partida completa
// -----------------------------------------------------------------------------

console.log('\nPartida completa');

prueba('jugar el nivel 5 de forma óptima: superado y 3 estrellas', function () {
  const partida = new Partida(datos5);
  partida.pintar(['Am', 'Ke'], 1);
  partida.pintar(['Te'], 2);
  partida.pintar(['Ch'], 3);
  assert.ok(partida.fijarRuta(0, rutaTriangulo).ok);
  const resultado = partida.terminar();
  assert.ok(resultado.valido && resultado.superado);
  assert.equal(resultado.jugador.total, 33);
  assert.equal(resultado.numeroEstrellas, 3);
});

prueba('el dinero gastado se actualiza con cada jugada', function () {
  const partida = new Partida(datos5);
  assert.equal(partida.estado().gastado, 0);
  partida.pintar(['Am'], 1);
  assert.equal(partida.estado().gastado, 5);    // un operador
  partida.agregarParada(0, 'Am');
  assert.equal(partida.estado().gastado, 6);    // + estación Am
  partida.agregarParada(0, 'Ke');
  assert.equal(partida.estado().gastado, 9);    // + tramo 2 + estación 1 (Ke sin pintar: sin transbordo)
  partida.pintar(['Ke'], 2);
  assert.equal(partida.estado().gastado, 17);   // + operador 5 + transbordo 3
  assert.equal(partida.estado().restante, 33 - 17);
});

prueba('pintar una estación fuera de la ruta con un operador nuevo también se paga', function () {
  const partida = new Partida(datos5);
  partida.pintar(['Am', 'Ke'], 1);
  partida.pintar(['Te'], 2);
  partida.pintar(['Ch'], 3);
  partida.pintar(['Sa'], 4);
  partida.fijarRuta(0, rutaTriangulo);
  const resultado = partida.terminar();
  assert.equal(resultado.jugador.total, 38);
  assert.ok(!resultado.estrellas.minimoOperadores);
  let mencionaSa = false;
  for (const comentario of resultado.comentarios) {
    if (comentario.includes('Sa')) {
      mencionaSa = true;
    }
  }
  assert.ok(mencionaSa);
});

prueba('no deja terminar con peleas o rutas sin pintar o incompletas', function () {
  const partida = new Partida(datos5);
  partida.pintar(['Am', 'Ch'], 1);
  assert.equal(partida.terminar().errores.length, 2);   // pelea Am–Ch y ruta sin trazar
  partida.pintar(['Ch'], 2);
  partida.fijarRuta(0, rutaTriangulo);
  const resultado = partida.terminar();
  assert.ok(!resultado.valido);
  assert.match(resultado.errores[0], /pinta las estaciones de la ruta: Ke, Te/);
});

prueba('armar la ruta paso a paso valida tramos y origen', function () {
  const partida = new Partida(datos5);
  assert.ok(!partida.agregarParada(0, 'Ke').ok);   // no es el origen
  assert.ok(partida.agregarParada(0, 'Am').ok);
  assert.ok(!partida.agregarParada(0, 'Te').ok);   // no hay tramo Am–Te
  assert.ok(partida.agregarParada(0, 'Ke').ok);
  assert.ok(partida.agregarParada(0, 'Te').ok);
  assert.ok(partida.agregarParada(0, 'Ch').ok);
  assert.ok(!partida.agregarParada(0, 'Ga').ok);   // ya llegó al destino
});

prueba('quitar la última parada', function () {
  const partida = new Partida(datos5);
  partida.agregarParada(0, 'Am');
  partida.agregarParada(0, 'Ke');
  assert.ok(partida.quitarUltimaParada(0).ok);
  assert.deepEqual(partida.rutas[0], ['Am']);
  partida.quitarUltimaParada(0);
  assert.ok(!partida.quitarUltimaParada(0).ok);   // ya está vacía
});

prueba('deshacer revierte el último cambio', function () {
  const partida = new Partida(datos5);
  partida.pintar(['Am'], 1);
  partida.pintar(['Am'], 2);
  partida.deshacer();
  assert.equal(partida.coloracion.Am, 1);
});

prueba('la pista dice cuántos operadores usa la solución y una estación de su ruta', function () {
  const pista = new Partida(datos5).pista();
  assert.equal(pista.operadores, 3);
  assert.ok(pista.estacion === 'Ke' || pista.estacion === 'Te');
});

prueba('niveles 7 a 12: óptimos esperados', function () {
  // archivo -> [total óptimo, operadores]
  const esperados = {
    'nivel07.json': [25, 1],
    'nivel08.json': [43, 2],
    'nivel09.json': [42, 4],
    'nivel10.json': [50, 2],
    'nivel11.json': [43, 2],
    'nivel12.json': [99, 3],
  };
  for (const archivo in esperados) {
    const optimo = calcularOptimo(prepararNivel(leer(archivo)));
    assert.deepEqual([optimo.total, optimo.operadores], esperados[archivo], archivo);
  }
});

prueba('nivel 6 (dos viajes): óptimo 50; jugar el primer viaje como si estuviera solo deja al menos 53', function () {
  const partida = new Partida(leer('nivel06.json'));
  assert.equal(partida.optimo.total, 50);
  partida.pintar(['Am'], 1);
  partida.pintar(['Re', 'Sa', 'Ch'], 2);
  partida.fijarRuta(0, ['Am', 'Re', 'Sa', 'Ch']);
  partida.fijarRuta(1, ['Re', 'Sa', 'Ch']);
  assert.equal(partida.terminar().jugador.total, 53);
});


// -----------------------------------------------------------------------------
let final = '\n' + pasadas + ' pruebas pasadas';
if (process.exitCode) {
  final = final + ', con fallas';
}
console.log(final + '.');
