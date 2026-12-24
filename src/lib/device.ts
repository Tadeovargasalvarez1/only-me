import { Platform } from 'react-native';

/** Cómo se nombra el aparato en los textos. La versión web está pensada para iPhone. */
export const DEVICE = Platform.OS === 'android' ? 'teléfono' : 'iPhone';
