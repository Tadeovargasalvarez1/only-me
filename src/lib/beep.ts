import { Platform } from 'react-native';

// Solo en la web: el iPhone no deja vibrar a una app web. En Android vibra (haptic).
let audio: AudioContext | undefined;

// Safari solo deja sonar tras un toque, y vuelve a cortar el sonido al bloquear el teléfono: se reintenta en cada toque.
function wake() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch (e) {
    console.warn('Sin sonido', e);
  }
}

/** Prepara el sonido mientras la pantalla está abierta. Devuelve cómo soltarlo. */
export function openBeep(): () => void {
  if (Platform.OS !== 'web') return () => {};
  if (navigator.userActivation?.hasBeenActive !== false) wake();
  window.addEventListener('click', wake);
  return () => {
    window.removeEventListener('click', wake);
    audio?.close().catch(() => {});
    audio = undefined;
  };
}

export function beep(hz: number) {
  if (audio?.state !== 'running') return;
  const tone = audio.createOscillator(), volume = audio.createGain(), at = audio.currentTime;
  tone.frequency.value = hz;
  volume.gain.setValueAtTime(0.4, at);
  volume.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
  tone.connect(volume).connect(audio.destination);
  tone.start(at);
  tone.stop(at + 0.35);
}
