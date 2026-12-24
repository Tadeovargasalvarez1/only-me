import { StopSigns } from '@/components/safety';
import { C } from '@/components/theme';
import { Card, Screen, T } from '@/components/ui';

export default function Safety() {
  return (
    <Screen>
      <T color={C.muted}>onlyme es una herramienta de organización y entrenamiento, no un dispositivo médico. Si te sientes mal en plena sesión, toca la X: puedes suavizarla o cancelarla sin perder lo registrado.</T>
      <StopSigns />
      <Card>
        <T v="strong">Para entrenar mejor</T>
        <T>Calienta 5 minutos y empieza con un peso que te permita terminar con buena técnica.</T>
        <T>Toma agua antes, durante y después. No entrenes en ayunas si te mareas.</T>
        <T>Un dolor punzante en una articulación es señal de parar ese ejercicio.</T>
      </Card>
      <Card>
        <T v="strong">Sobre tu medicación</T>
        <T>La app solo muestra lo que tú escribes. No recomienda dosis, cambios ni tratamientos. Cualquier duda o efecto secundario, háblalo con el profesional que te la indicó.</T>
      </Card>
    </Screen>
  );
}
