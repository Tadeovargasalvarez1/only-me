import { Image, type ImageProps } from 'react-native';
import type { Photo } from '@/lib/db';
import { usePhotoUri } from '@/lib/photos';

export function PhotoImage({ photo, ...rest }: Omit<ImageProps, 'source'> & { photo: Photo }) {
  const uri = usePhotoUri(photo);
  return <Image {...rest} source={uri ? { uri } : undefined} />;
}
