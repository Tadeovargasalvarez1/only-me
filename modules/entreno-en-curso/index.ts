import { requireOptionalNativeModule, type NativeModule } from 'expo';
import type { Segment } from '../../src/lib/live';

declare class EntrenoEnCurso extends NativeModule<{ onAction: (e: { id: string }) => void }> {
  /** Muestra la notificación o la actualiza. El último momento de la lista no debe tener hora de fin. */
  show(segments: Segment[], vibrate: boolean): void;
  hide(): void;
}

/** Entrenamiento en la pantalla de bloqueo. Solo existe en Android; en el resto es null. */
export const live = requireOptionalNativeModule<EntrenoEnCurso>('EntrenoEnCurso');
