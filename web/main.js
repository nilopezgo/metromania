// =============================================================================
// main.js
// Arranque de la versión con servidor (por ejemplo GitHub Pages).
// Carga los niveles y la lista de imágenes, y después inicia la interfaz.
// La versión de doble clic (juego.html) no usa este archivo: ahí todo viene
// adentro, gracias a herramientas/empaquetar.js.
// =============================================================================

import { Partida } from '../motor/index.js';
import { iniciarInterfaz } from './interfaz.js';
import { DIBUJOS } from './dibujos.js';

const raiz = document.getElementById('app');

// Descarga un archivo JSON y lo devuelve ya convertido en objeto.
async function leerJson(direccion) {
  const respuesta = await fetch(direccion);
  return await respuesta.json();
}

async function arrancar() {
  try {
    // 1. Niveles: indice.json dice qué archivos leer y en qué orden.
    const lista = await leerJson('../niveles/indice.json');
    const niveles = [];
    for (const archivo of lista) {
      niveles.push(await leerJson('../niveles/' + archivo));
    }

    // 2. Imágenes: recursos.json (lo crea empaquetar.js) dice cuáles hay.
    //    Si no se puede leer, el juego usa los dibujos provisionales.
    const recursos = {};
    try {
      const indice = await leerJson('recursos/recursos.json');
      for (const nombre in indice) {
        recursos[nombre] = 'recursos/' + indice[nombre];
      }
    } catch (error) {
      // sin imágenes propias
    }

    // 3. Iniciar el juego.
    iniciarInterfaz({ Partida: Partida, niveles: niveles, raiz: raiz, dibujos: DIBUJOS, recursos: recursos });
  } catch (error) {
    raiz.textContent = 'No se pudo cargar el juego. Si abriste el archivo con doble clic, usa juego.html o un servidor local. Detalle: ' + error.message;
  }
}

arrancar();
