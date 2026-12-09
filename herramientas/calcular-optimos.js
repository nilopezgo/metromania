// =============================================================================
// calcular-optimos.js
// Herramienta para quien diseña niveles. Revisa cada archivo de niveles/ y
// muestra: su óptimo, χ (operadores mínimos), el clique que lo justifica,
// si el presupuesto alcanza y cuánto tardó el cálculo.
//
// Uso:  node herramientas/calcular-optimos.js
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarNivel, prepararNivel, calcularOptimo } from '../motor/index.js';

const carpeta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'niveles');

// Archivos nivel01.json, nivel02.json, ... en orden.
const archivos = [];
for (const archivo of fs.readdirSync(carpeta)) {
  if (/^nivel\d+\.json$/.test(archivo)) {
    archivos.push(archivo);
  }
}
archivos.sort();

for (const archivo of archivos) {
  const datos = JSON.parse(fs.readFileSync(path.join(carpeta, archivo), 'utf8'));

  const errores = validarNivel(datos);
  if (errores.length > 0) {
    console.log('\n' + archivo + ': INVÁLIDO\n  - ' + errores.join('\n  - '));
    continue;
  }

  const inicio = Date.now();
  const optimo = calcularOptimo(prepararNivel(datos));
  const milisegundos = Date.now() - inicio;

  console.log('\n' + archivo + ' — ' + datos.titulo);
  console.log('  Óptimo: ' + optimo.total + '  ·  operadores ' + optimo.operadores + '  ·  χ(H) = ' + optimo.numeroCromatico + '  ·  clique: ' + optimo.clique.join(', '));
  for (let i = 0; i < optimo.rutas.length; i++) {
    console.log('  Viaje ' + (i + 1) + ': ' + optimo.rutas[i].join(' → ') + ' (costo ' + optimo.costosRutas[i] + ')');
  }
  console.log('  Coloración: ' + JSON.stringify(optimo.coloracion));

  if (datos.presupuesto === undefined) {
    console.log('  Sin presupuesto: se usará el óptimo.');
  } else if (datos.presupuesto < optimo.total) {
    console.log('  ¡OJO! Presupuesto ' + datos.presupuesto + ' < óptimo ' + optimo.total + ': el nivel es imposible.');
  } else {
    console.log('  Presupuesto ' + datos.presupuesto + ' (margen ' + (datos.presupuesto - optimo.total) + ')');
  }
  console.log('  ' + optimo.coloracionesRevisadas + ' coloraciones revisadas en ' + milisegundos + ' ms');
}
