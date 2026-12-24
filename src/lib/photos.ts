import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { insertPhoto, removePhotoRow, type Photo } from './db';

// Se guarda solo el nombre: iOS cambia la ruta del contenedor en cada actualización de la app.
const dir = () => new Directory(Paths.document, 'fotos');
export const usePhotoUri = (p: Photo) => new File(dir(), p.file).uri;

/** Devuelve 'sin-permiso' si no se concedió la cámara, o si se guardó o canceló. */
export async function addPhoto(source: 'camera' | 'library', date: string): Promise<'guardada' | 'cancelada' | 'sin-permiso'> {
  if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'sin-permiso';
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  // El selector de fotos de iOS no necesita permiso: solo entrega la imagen elegida.
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return 'cancelada';
  const picked = new File(result.assets[0].uri);
  const folder = dir();
  folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, `${date}-${Date.now()}${picked.extension || '.jpg'}`);
  await picked.copy(target);
  insertPhoto(date, target.name);
  return 'guardada';
}

export function deletePhoto(p: Photo) {
  const f = new File(dir(), p.file);
  if (f.exists) f.delete();
  removePhotoRow(p.id);
}
