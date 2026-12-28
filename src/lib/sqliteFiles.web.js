// Lo carga el worker de expo-sqlite en lugar de su AccessHandlePoolVFS (ver metro.config.js).
// En Safari, un archivo que crece más allá de su cupo espera permiso del hilo principal; las llamadas síncronas de
// expo-sqlite tienen a ese hilo esperando al worker, y la app se congela 15 s. El cupo inicial es el tamaño que tenía
// el archivo, así que pasaba en cuanto se guardaba algo tras reabrir la app. Aquí se amplía al abrir, con el hilo libre.
// shortcut: 1 MB de margen por archivo y apertura; ampliarlo si alguna vez se escribe más que eso sin cerrar la app.
const ROOM = 1024 * 1024;
const open = FileSystemFileHandle.prototype.createSyncAccessHandle;
FileSystemFileHandle.prototype.createSyncAccessHandle = async function () {
  const file = await open.call(this);
  const size = file.getSize();
  try {
    file.truncate(size + ROOM);
  } catch (e) {
    console.warn('Sin espacio para reservar', e);
  }
  file.truncate(size);
  return file;
};

export { AccessHandlePoolVFS } from '../../node_modules/expo-sqlite/web/wa-sqlite/AccessHandlePoolVFS.js';
