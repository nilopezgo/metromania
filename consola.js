// =============================================================================
// consola.js
// Versión de texto del juego, para probar el motor sin la página web.
// Toda la lógica está en motor/; aquí solo se leen comandos y se imprime.
//
// Uso:  node consola.js
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Partida, validarNivel, clavePar } from './motor/index.js';

const carpetaNiveles = path.join(path.dirname(fileURLToPath(import.meta.url)), 'niveles');


// -----------------------------------------------------------------------------
// Cargar los niveles
// -----------------------------------------------------------------------------

// Lee todos los archivos nivelNN.json de la carpeta niveles/.
function cargarNiveles() {
  const archivos = fs.readdirSync(carpetaNiveles);
  const lista = [];
  for (const archivo of archivos) {
    // Solo nivel01.json, nivel02.json, ... (no indice.json).
    if (!/^nivel\d+\.json$/.test(archivo)) {
      continue;
    }
    const texto = fs.readFileSync(path.join(carpetaNiveles, archivo), 'utf8');
    const datos = JSON.parse(texto);
    lista.push({ archivo: archivo, datos: datos, errores: validarNivel(datos) });
  }
  lista.sort(function (a, b) {
    return a.archivo.localeCompare(b.archivo);
  });
  return lista;
}

const niveles = cargarNiveles();
let partida = null;   // la partida que se está jugando


// -----------------------------------------------------------------------------
// Imprimir
// -----------------------------------------------------------------------------

function escribir(texto) {
  console.log(texto);
}

// "Am" o "am" -> el código como está en el nivel.
function buscarEstacion(texto) {
  for (const id of partida.nivel.ids) {
    if (id.toLowerCase() === texto.toLowerCase()) {
      return id;
    }
  }
  return texto;
}

// Rellena con espacios a la derecha hasta el largo dado (para alinear columnas).
function rellenar(texto, largo) {
  let resultado = String(texto);
  while (resultado.length < largo) {
    resultado = resultado + ' ';
  }
  return resultado;
}

// Muestra el nivel completo: estaciones, tramos, peleas y viajes.
function mostrarNivel() {
  const nivel = partida.nivel;
  const estado = partida.estado();

  escribir('\n=== Nivel ' + nivel.id + ': ' + nivel.titulo + ' ===');
  if (nivel.descripcion) {
    escribir(nivel.descripcion);
  }
  escribir('Operador: ' + nivel.costoOperador + ' · Transbordo: ' + nivel.costoTransbordo + ' · Presupuesto: ' + partida.presupuesto);

  escribir('\nEstaciones (costo · operador):');
  for (const id of nivel.ids) {
    const operador = estado.coloracion[id];
    let nombre = nivel.estacion.get(id).nombre;
    if (nombre === undefined) {
      nombre = '';
    }
    let pintura = 'sin pintar';
    if (operador) {
      pintura = 'operador ' + operador;
    }
    escribir('  ' + rellenar(id, 4) + ' ' + rellenar(nombre, 16) + ' costo ' + nivel.costoEstacion.get(id) + '  ·  ' + pintura);
  }

  escribir('\nTramos (costo):');
  const vistos = new Set();
  for (const u of nivel.ids) {
    for (const v of nivel.tramos.get(u).keys()) {
      const clave = clavePar(u, v);
      if (!vistos.has(clave)) {
        vistos.add(clave);
        escribir('  ' + u + '–' + v + ': ' + nivel.tramos.get(u).get(v));
      }
    }
  }

  escribir('\nPeleas (no pueden tener el mismo operador):');
  if (nivel.listaPeleas.length === 0) {
    escribir('  ninguna');
  }
  const enConflicto = new Set();
  for (const pelea of estado.conflictos) {
    enConflicto.add(clavePar(pelea[0], pelea[1]));
  }
  for (const pelea of nivel.listaPeleas) {
    let aviso = '';
    if (enConflicto.has(clavePar(pelea[0], pelea[1]))) {
      aviso = '   <-- ¡mismo operador!';
    }
    escribir('  ' + pelea[0] + '–' + pelea[1] + aviso);
  }

  mostrarViajes();
}

// Muestra cada viaje con su ruta y su costo, y el dinero gastado.
function mostrarViajes() {
  const estado = partida.estado();
  const t = partida.nivel.costoTransbordo;

  escribir('\nViajes:');
  for (let i = 0; i < estado.viajes.length; i++) {
    const viaje = estado.viajes[i];
    let ruta = '(sin ruta)';
    let costo = '';
    if (viaje.ruta.length > 0) {
      ruta = viaje.ruta.join(' → ');
      const c = viaje.costo;
      costo = '  ·  tramos ' + c.tramos + ' + estaciones ' + c.estaciones + ' + transbordos ' + c.transbordos + '×' + t + ' = ' + c.total;
    }
    let aviso = '';
    if (viaje.sinPintar.length > 0) {
      aviso = '  (sin pintar: ' + viaje.sinPintar.join(', ') + ')';
    }
    escribir('  ' + (i + 1) + '. ' + viaje.origen + ' → ' + viaje.destino + ': ' + ruta + costo + aviso);
  }

  escribir('\nOperadores usados: ' + estado.operadores + ' × ' + partida.nivel.costoOperador + ' = ' + estado.costoOperadores);
  escribir('Gastado: ' + estado.gastado + '  ·  Te queda: ' + estado.restante + '  (presupuesto ' + estado.presupuesto + ')');
}

// Muestra lo que devolvió partida.terminar().
function mostrarResultado(resultado) {
  if (!resultado.valido) {
    escribir('\nTodavía no se puede terminar:');
    for (const error of resultado.errores) {
      escribir('  - ' + error);
    }
    return;
  }

  const jugador = resultado.jugador;
  const nivel = partida.nivel;
  escribir('\n=== Resultado ===');
  escribir('Operadores: ' + jugador.operadores + ' × ' + nivel.costoOperador + ' = ' + jugador.costoOperadores);
  for (let i = 0; i < jugador.porViaje.length; i++) {
    const c = jugador.porViaje[i];
    escribir('Viaje ' + (i + 1) + ': tramos ' + c.tramos + ' + estaciones ' + c.estaciones + ' + transbordos ' + c.transbordos + '×' + nivel.costoTransbordo + ' = ' + c.total);
  }
  let veredicto = 'Te pasaste del presupuesto. Intenta de nuevo.';
  if (resultado.superado) {
    veredicto = '¡NIVEL SUPERADO!';
  }
  escribir('TOTAL: ' + jugador.total + '   ·   Presupuesto: ' + resultado.presupuesto + '   ·   ' + veredicto);

  // ★ ganada, ☆ no ganada.
  function marca(ganada) {
    if (ganada) {
      return '★';
    }
    return '☆';
  }
  let fila = '';
  for (let k = 0; k < 3; k++) {
    fila = fila + marca(k < resultado.numeroEstrellas);
  }
  escribir('\nEstrellas: ' + fila);
  escribir('  ' + marca(resultado.estrellas.minimoOperadores) + ' Mínimo de operadores para tu ruta (' + resultado.minimoOperadores + ')');
  escribir('  ' + marca(resultado.estrellas.mejorRutaParaSusColores) + ' Ruta más barata para tus colores');
  escribir('  ' + marca(resultado.estrellas.totalOptimo) + ' Total óptimo (' + resultado.optimo.total + ')');
  for (const comentario of resultado.comentarios) {
    escribir('  · ' + comentario);
  }

  mostrarOptimo(resultado.optimo);
}

// Muestra la solución óptima agrupando las estaciones por operador.
function mostrarOptimo(optimo) {
  escribir('\nSolución óptima:');
  const grupos = {};   // operador -> lista de estaciones
  for (const id in optimo.coloracion) {
    const operador = optimo.coloracion[id];
    if (grupos[operador] === undefined) {
      grupos[operador] = [];
    }
    grupos[operador].push(id);
  }
  for (const operador in grupos) {
    escribir('  Operador ' + operador + ': ' + grupos[operador].join(', '));
  }
  for (let i = 0; i < optimo.rutas.length; i++) {
    escribir('  Viaje ' + (i + 1) + ': ' + optimo.rutas[i].join(' → ') + '  (costo ' + optimo.costosRutas[i] + ')');
  }
  escribir('  Total: ' + optimo.total);
  if (optimo.clique.length > 1) {
    escribir('  Hacen falta al menos ' + optimo.clique.length + ' operadores porque ' + optimo.clique.join(', ') + ' están todas peleadas entre sí.');
  }
}

const AYUDA = `
Comandos (las estaciones se escriben por su código, por ejemplo Am o am):
  niveles                       lista de niveles
  nivel <n>                     cargar el nivel n
  ver                           mostrar el mapa, los colores y las rutas
  pintar <op> <est> [est ...]   asignar el operador <op> (1, 2, 3, ...) a estaciones
  despintar <est> [est ...]     quitar el operador
  ruta <viaje> <est> <est> ...  fijar la ruta completa de un viaje
  paso <viaje> <est>            agregar una estación al final de la ruta
  borrar <viaje>                borrar la ruta de un viaje
  deshacer | reiniciar
  pista                         cuántos operadores usa la mejor solución y una estación de su ruta
  terminar                      validar y ver el resultado
  solucion                      ver la solución óptima sin jugar
  ayuda | salir
Reglas: hay que pintar las estaciones de la ruta (las demás no hace falta); dos
estaciones peleadas pintadas no pueden tener el mismo operador; cada operador
usado cuesta, y cada cambio de operador en una ruta cobra un transbordo.
Se gana con Total ≤ presupuesto.`;


// -----------------------------------------------------------------------------
// Ejecutar un comando
// -----------------------------------------------------------------------------

function ejecutar(linea) {
  // Separar la línea en palabras: la primera es el comando, las demás sus datos.
  const palabras = linea.trim().split(/\s+/);
  const comando = palabras[0].toLowerCase();
  const datos = palabras.slice(1);
  if (comando === '') {
    return;
  }

  // Comandos que funcionan sin nivel cargado.
  if (comando === 'ayuda') {
    escribir(AYUDA);
    return;
  }
  if (comando === 'salir') {
    lector.close();
    return;
  }
  if (comando === 'niveles') {
    for (let i = 0; i < niveles.length; i++) {
      const nv = niveles[i];
      let titulo = nv.datos.titulo;
      if (titulo === undefined) {
        titulo = nv.archivo;
      }
      let aviso = '';
      if (nv.errores.length > 0) {
        aviso = '  (INVÁLIDO: ' + nv.errores.join(' ') + ')';
      }
      escribir('  ' + (i + 1) + '. ' + titulo + aviso);
    }
    return;
  }
  if (comando === 'nivel') {
    const nv = niveles[Number(datos[0]) - 1];
    if (nv === undefined) {
      escribir('Ese nivel no existe. Escribe "niveles" para ver la lista.');
      return;
    }
    if (nv.errores.length > 0) {
      escribir('Ese nivel tiene errores:\n  - ' + nv.errores.join('\n  - '));
      return;
    }
    partida = new Partida(nv.datos);
    mostrarNivel();
    return;
  }

  // Los demás comandos necesitan un nivel cargado.
  if (partida === null) {
    escribir('Primero carga un nivel: "nivel 1".');
    return;
  }

  // Estaciones escritas desde la posición "desde" en adelante.
  function estacionesDesde(desde) {
    const lista = [];
    for (let i = desde; i < datos.length; i++) {
      lista.push(buscarEstacion(datos[i]));
    }
    return lista;
  }
  // El usuario escribe el viaje desde 1; el motor los cuenta desde 0.
  const viaje = Number(datos[0]) - 1;

  if (comando === 'ver') {
    mostrarNivel();
  } else if (comando === 'pintar') {
    if (datos.length < 2) {
      escribir('Uso: pintar <operador> <estación> [estación ...]');
      return;
    }
    escribir(partida.pintar(estacionesDesde(1), Number(datos[0])).mensaje);
    mostrarViajes();
  } else if (comando === 'despintar') {
    escribir(partida.despintar(estacionesDesde(0)).mensaje);
    mostrarViajes();
  } else if (comando === 'ruta') {
    if (datos.length < 3) {
      escribir('Uso: ruta <viaje> <estación> <estación> ...');
      return;
    }
    escribir(partida.fijarRuta(viaje, estacionesDesde(1)).mensaje);
    mostrarViajes();
  } else if (comando === 'paso') {
    if (datos.length !== 2) {
      escribir('Uso: paso <viaje> <estación>');
      return;
    }
    escribir(partida.agregarParada(viaje, buscarEstacion(datos[1])).mensaje);
    mostrarViajes();
  } else if (comando === 'borrar') {
    escribir(partida.borrarRuta(viaje).mensaje);
    mostrarViajes();
  } else if (comando === 'deshacer') {
    escribir(partida.deshacer().mensaje);
    mostrarViajes();
  } else if (comando === 'reiniciar') {
    escribir(partida.reiniciar().mensaje);
    mostrarViajes();
  } else if (comando === 'pista') {
    escribir('Pista: ' + partida.pista().texto);
  } else if (comando === 'terminar') {
    mostrarResultado(partida.terminar());
  } else if (comando === 'solucion') {
    mostrarOptimo(partida.optimo);
  } else {
    escribir('No entiendo "' + palabras[0] + '". Escribe "ayuda".');
  }
}


// -----------------------------------------------------------------------------
// Leer comandos del teclado
// -----------------------------------------------------------------------------

const lector = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: '\n> ' });

escribir('Metro Manía — motor en consola. Escribe "ayuda" para ver los comandos.');
ejecutar('niveles');
lector.prompt();

// Cada vez que el usuario escribe una línea y oprime Enter.
lector.on('line', function (linea) {
  try {
    ejecutar(linea);
  } catch (error) {
    escribir('Error: ' + error.message);
  }
  lector.prompt();
});

lector.on('close', function () {
  escribir('\nChao.');
  process.exit(0);
});
