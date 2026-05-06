import Dexie from 'dexie';

// Creamos la base de datos llamada 'FadsDatabase'
export const db = new Dexie('FadsDatabase');

// Definimos la tabla 'fotosPendientes'
// '++id' es una clave que se autoincrementa
db.version(1).stores({
  fotosPendientes: '++id, tecnico, idDispositivo, imagen, tipo, fecha'
});