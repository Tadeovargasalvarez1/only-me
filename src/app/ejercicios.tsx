import { useState } from 'react';
import { Segmented } from '@/components/motion';
import { C } from '@/components/theme';
import { ExerciseRow } from '@/components/training';
import { Heading, Screen, T } from '@/components/ui';
import { useProfile } from '@/lib/db';
import { EXERCISES, repsLabel, type Gear, type Group } from '@/lib/exercises';
import { routineWith } from '@/lib/programs';

const GEARS: { id: Gear; label: string }[] = [{ id: 'cuerpo', label: 'Sin equipo' }, { id: 'mancuernas', label: 'Mancuernas' }, { id: 'gym', label: 'Gimnasio' }];
const GROUPS: { id: Group; label: string }[] = [
  { id: 'piernas', label: 'Piernas y glúteos' },
  { id: 'empuje', label: 'Pecho, hombros y tríceps' },
  { id: 'espalda', label: 'Espalda y bíceps' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'movilidad', label: 'Ritmo y equilibrio' },
];

export default function Catalog() {
  const p = useProfile();
  const [gear, setGear] = useState<Gear>(p.place === 'casa' ? 'mancuernas' : p.place === 'libre' ? 'cuerpo' : 'gym');
  const list = EXERCISES.filter((e) => e.gear === gear);
  return (
    <Screen>
      <Segmented options={GEARS} value={gear} onChange={setGear} />
      <T v="small" color={C.muted}>{list.length} ejercicios. Toca uno para ver la técnica y los errores frecuentes.</T>
      {GROUPS.filter((g) => list.some((e) => e.group === g.id)).flatMap((g) => [
        <Heading key={g.id}>{g.label}</Heading>,
        ...list.filter((e) => e.group === g.id).map((e) => {
          const routine = routineWith(e.id, p);
          return <ExerciseRow key={e.id} exercise={e} detail={routine ? `En tu Rutina ${routine}` : repsLabel(e)} />;
        }),
      ])}
    </Screen>
  );
}
