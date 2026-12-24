import { View } from 'react-native';
import { Icon } from './Icon';
import { C } from './theme';
import { Card, Row, T } from './ui';

const STOP = ['Mareos, debilidad intensa o sensación de desmayo.', 'Vómitos o diarrea persistentes.', 'Señales de deshidratación: orina muy oscura, boca seca o mucha sed.', 'Fiebre o dolor fuera de lo normal.'];

export function StopSigns() {
  return (
    <>
      <Card>
        <T v="strong">No entrenes si tienes</T>
        {STOP.map((s) => <Row key={s} style={{ alignItems: 'flex-start' }}><View style={{ paddingTop: 9 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.clay }} /></View><T style={{ flex: 1 }}>{s}</T></Row>)}
      </Card>
      <Card style={{ backgroundColor: C.dangerSoft }}>
        <Row><Icon name="warning" color={C.danger} /><T v="strong" color={C.danger} style={{ flex: 1 }}>Busca atención médica</T></Row>
        <T>Acude a urgencias si tienes dolor abdominal intenso y persistente, dolor en el pecho, dificultad para respirar, desmayo o si no logras retener líquidos.</T>
      </Card>
    </>
  );
}
