// =============================================================================
// empaquetar.js
// Junta todo el juego en un solo archivo, juego.html, que se abre con doble
// clic sin servidor y sin internet: motor, interfaz, dibujos, estilos,
// tipografías, imágenes y niveles.
//
// Uso:  node herramientas/empaquetar.js
// Hay que volver a correrlo cada vez que cambie algo (código, niveles o imágenes).
//
// Cómo lo hace:
//   1. Lee cada archivo de código y le quita las líneas import/export, porque
//      dentro de un solo archivo ya no hacen falta.
//   2. Convierte cada imagen y cada tipografía en texto (base64) para meterla
//      dentro del HTML.
//   3. Escribe juego.html con todo adentro.
// =============================================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Carpeta principal del proyecto (la carpeta de arriba de herramientas/).
const carpetaProyecto = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Lee un archivo de texto del proyecto.
function leerTexto(carpeta, archivo) {
  return fs.readFileSync(path.join(carpetaProyecto, carpeta, archivo), 'utf8');
}

// Lee un archivo y lo devuelve en base64 (texto que representa los bytes).
function leerBase64(carpeta, archivo) {
  return fs.readFileSync(path.join(carpetaProyecto, carpeta, archivo)).toString('base64');
}

// Quita las líneas de import y export para poder pegar los archivos uno tras otro.
function quitarModulos(codigo) {
  let resultado = codigo;
  // import { ... } from '...';   (puede ocupar varias líneas)
  resultado = resultado.replace(/^import\s[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
  // export * from '...';
  resultado = resultado.replace(/^export\s+\*\s+from.*$/gm, '');
  // export { ... } from '...';
  resultado = resultado.replace(/^export\s+\{[^}]*\}\s+from.*$/gm, '');
  // "export function", "export const", ... -> "function", "const", ...
  resultado = resultado.replace(/^export\s+(?=(async\s+)?function|const|let|class)/gm, '');
  return resultado;
}


// -----------------------------------------------------------------------------
// 1. Imágenes
// -----------------------------------------------------------------------------

// Tipo de cada extensión de imagen.
const TIPOS_IMAGEN = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const carpetaRecursos = path.join(carpetaProyecto, 'web', 'recursos');
fs.mkdirSync(carpetaRecursos, { recursive: true });

const archivosEnRecursos = fs.readdirSync(carpetaRecursos).sort();
const indiceRecursos = {};   // nombre -> archivo        (para recursos.json)
const recursos = {};         // nombre -> imagen en base64 (para juego.html)
for (const archivo of archivosEnRecursos) {
  const extension = path.extname(archivo).toLowerCase();
  const tipo = TIPOS_IMAGEN[extension];
  if (tipo === undefined) {
    continue;   // no es una imagen (por ejemplo recursos.json)
  }
  const nombre = path.parse(archivo).name;
  indiceRecursos[nombre] = archivo;
  recursos[nombre] = 'data:' + tipo + ';base64,' + leerBase64(path.join('web', 'recursos'), archivo);
}

// recursos.json lo usa la versión con servidor (web/main.js) para saber qué imágenes hay.
fs.writeFileSync(path.join(carpetaRecursos, 'recursos.json'), JSON.stringify(indiceRecursos, null, 2) + '\n');


// -----------------------------------------------------------------------------
// 2. Estilos con las tipografías adentro
// -----------------------------------------------------------------------------

let estilos = leerTexto('web', 'estilos.css');
estilos = estilos.replace(/url\("fuentes\/([^"]+)"\)/g, function (textoCompleto, archivo) {
  return 'url("data:font/woff2;base64,' + leerBase64(path.join('web', 'fuentes'), archivo) + '")';
});


// -----------------------------------------------------------------------------
// 3. Código: primero el motor, después la página (en orden: cada archivo
//    solo usa cosas de los archivos que van antes que él).
// -----------------------------------------------------------------------------

const ARCHIVOS_MOTOR = ['modelo.js', 'dijkstra.js', 'coloracion.js', 'optimo.js', 'partida.js'];
const ARCHIVOS_WEB = ['dibujos.js', 'utilidades.js', 'imagenes.js', 'fondo.js', 'peleas.js', 'mapa.js', 'ventanas.js', 'tutorial.js', 'interfaz.js'];

let codigo = '';
for (const archivo of ARCHIVOS_MOTOR) {
  codigo += '// ---- motor/' + archivo + ' ----\n';
  codigo += quitarModulos(leerTexto('motor', archivo)) + '\n';
}
for (const archivo of ARCHIVOS_WEB) {
  codigo += '// ---- web/' + archivo + ' ----\n';
  codigo += quitarModulos(leerTexto('web', archivo)) + '\n';
}


// -----------------------------------------------------------------------------
// 4. Niveles
// -----------------------------------------------------------------------------

const listaNiveles = JSON.parse(leerTexto('niveles', 'indice.json'));
const niveles = [];
for (const archivo of listaNiveles) {
  niveles.push(JSON.parse(leerTexto('niveles', archivo)));
}


// -----------------------------------------------------------------------------
// 5. Escribir juego.html
// -----------------------------------------------------------------------------

let html = '';
html += '<!DOCTYPE html>\n';
html += '<html lang="es">\n';
html += '<head>\n';
html += '<meta charset="utf-8">\n';
html += '<meta name="viewport" content="width=device-width, initial-scale=1">\n';
html += '<title>Metro Manía</title>\n';
// Ícono de la pestaña: el logo del juego en pequeño.
html += '<link rel="icon" href="data:image/png;base64,' + leerBase64('web', 'icono.png') + '">\n';
html += '<style>\n' + estilos + '\n</style>\n';
html += '</head>\n';
html += '<body>\n';
html += '<div id="app">Cargando…</div>\n';
html += '<script>\n';
html += '// Archivo generado por herramientas/empaquetar.js. No editar a mano.\n';
// Todo va dentro de una función para que sus nombres no choquen con los de la página.
html += '(function () {\n';
html += codigo;
html += 'const NIVELES = ' + JSON.stringify(niveles) + ';\n';
html += 'const RECURSOS = ' + JSON.stringify(recursos) + ';\n';
html += "iniciarInterfaz({ Partida: Partida, niveles: NIVELES, raiz: document.getElementById('app'), dibujos: DIBUJOS, recursos: RECURSOS });\n";
html += '})();\n';
html += '</script>\n';
html += '</body>\n';
html += '</html>\n';

fs.writeFileSync(path.join(carpetaProyecto, 'juego.html'), html);

const nombresImagenes = Object.keys(indiceRecursos);
console.log('juego.html generado (' + (html.length / 1024).toFixed(0) + ' KB, ' + niveles.length + ' niveles, ' + nombresImagenes.length + ' imágenes).');
