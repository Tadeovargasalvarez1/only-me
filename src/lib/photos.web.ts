import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { insertPhoto, removePhotoRow, type Photo } from './db';

// En la web las fotos van en IndexedDB, dentro del propio navegador. Nunca se envían al servidor.
const MAX_SIDE = 1600;

const done = <T>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

async function store(mode: IDBTransactionMode) {
  const open = indexedDB.open('forma85-fotos', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('fotos');
  const database = await done(open);
  const tx = database.transaction('fotos', mode);
  tx.oncomplete = tx.onabort = () => database.close();
  return tx.objectStore('fotos');
}

export function usePhotoUri(p: Photo): string | undefined {
  const [uri, setUri] = useState<string>();
  useEffect(() => {
    let url: string | undefined, gone = false;
    store('readonly').then((s) => done<Blob | undefined>(s.get(p.file))).then((blob) => {
      if (blob && !gone) setUri((url = URL.createObjectURL(blob)));
    }).catch((e) => console.error(e));
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [p.file]);
  return uri;
}

/** Reduce la foto; al redibujarla se pierden también la ubicación y demás datos del archivo original. */
async function shrink(uri: string): Promise<Blob> {
  const image = await createImageBitmap(await (await fetch(uri)).blob());
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto'))), 'image/jpeg', 0.85));
}

export async function addPhoto(source: 'camera' | 'library', date: string): Promise<'guardada' | 'cancelada' | 'sin-permiso'> {
  // Safari solo abre la cámara si no hay esperas entre el toque y esta llamada.
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'] };
  const result = await (source === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  if (result.canceled) return 'cancelada';
  const blob = await shrink(result.assets[0].uri);
  const file = `${date}-${Date.now()}.jpg`;
  await done((await store('readwrite')).put(blob, file));
  insertPhoto(date, file);
  return 'guardada';
}

export function deletePhoto(p: Photo) {
  removePhotoRow(p.id);
  store('readwrite').then((s) => done(s.delete(p.file))).catch((e) => console.error(e));
}
