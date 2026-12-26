import type { Exercise } from '@/lib/exercises';
import { loadError, startLoad, type LoadProfile } from '@/lib/loads';
import { fmt } from '@/lib/profile';
import { Card, Field } from './ui';

/** Peso inicial de cada ejercicio. `texts` guarda solo lo que se cambió; el resto muestra el sugerido. */
export function LoadFields({ exercises, p, texts, onChange }: { exercises: Exercise[]; p: LoadProfile; texts: Record<string, string>; onChange: (t: Record<string, string>) => void }) {
  return (
    <Card style={{ gap: 16 }}>
      {exercises.map((e) => {
        const kg = startLoad(e, p);
        const text = texts[e.id] ?? (kg === null ? '' : fmt(kg, 2));
        return <Field key={e.id} label={e.name} suffix="kg" keyboardType="decimal-pad" selectTextOnFocus placeholder="El que ya usas" hint={e.weightHint} value={text} error={loadError(text)} onChangeText={(t) => onChange({ ...texts, [e.id]: t })} />;
      })}
    </Card>
  );
}
