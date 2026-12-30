export type RoutineId = 'A' | 'B';
export type MuscleId = 'pecho' | 'espalda' | 'hombros' | 'brazos' | 'piernas' | 'gluteos' | 'abdomen';
/** Lo que se puede entrenar en una sesión de fuerza. */
export type StrengthId = RoutineId | MuscleId;
/** Lo que hace falta para hacerlo. */
export type Gear = 'cuerpo' | 'mancuernas' | 'gym';
export type Group = 'piernas' | 'empuje' | 'espalda' | 'abdomen' | 'movilidad';

export type Exercise = {
  id: string;
  name: string;
  gear: Gear;
  group: Group;
  /** Mueve varias articulaciones: es donde más peso se usa. */
  main?: boolean;
  muscles: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  unit: 'reps' | 'seg';
  /** "por brazo" o "por pierna" cuando la serie se hace por lado. */
  perSide?: string;
  restSec: number;
  usesWeight: boolean;
  weightHint?: string;
  steps: string[];
  mistakes: string[];
};

export const EXERCISES: Exercise[] = [
  {
    id: 'sentadilla-goblet', name: 'Sentadilla goblet', gear: 'mancuernas', group: 'piernas', main: true,
    muscles: 'Cuádriceps, glúteos y abdomen',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Una mancuerna, a dos manos',
    steps: [
      'Sostén una mancuerna en vertical, pegada al pecho, con las dos manos bajo el disco superior.',
      'Separa los pies al ancho de los hombros, con las puntas ligeramente hacia afuera.',
      'Toma aire, aprieta el abdomen y baja llevando la cadera hacia atrás y abajo.',
      'Baja hasta donde mantengas la espalda neutra y los talones apoyados.',
      'Empuja el suelo con todo el pie y sube soltando el aire.',
    ],
    mistakes: ['Levantar los talones del suelo.', 'Dejar que las rodillas se junten hacia adentro.', 'Redondear la espalda al llegar abajo.'],
  },
  {
    id: 'press-suelo', name: 'Press de pecho en el suelo', gear: 'mancuernas', group: 'empuje', main: true,
    muscles: 'Pecho, tríceps y hombro anterior',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'Acuéstate boca arriba con las rodillas flexionadas y los pies apoyados.',
      'Sujeta las mancuernas sobre los codos, con los antebrazos verticales.',
      'Abre los codos unos 45° respecto al torso, no en cruz.',
      'Empuja hacia arriba hasta casi estirar los brazos, soltando el aire.',
      'Baja con control hasta que los codos toquen el suelo con suavidad.',
    ],
    mistakes: ['Dejar caer los codos contra el suelo.', 'Abrir los codos a 90° del cuerpo.', 'Doblar las muñecas hacia atrás.'],
  },
  {
    id: 'remo-mancuerna', name: 'Remo con mancuerna', gear: 'mancuernas', group: 'espalda', main: true,
    muscles: 'Dorsal, espalda media y bíceps',
    sets: 3, repsMin: 10, repsMax: 10, unit: 'reps', perSide: 'por brazo', restSec: 90, usesWeight: true, weightHint: 'Una mancuerna',
    steps: [
      'Apoya una mano en una silla firme o una banca e inclina el torso con la espalda recta.',
      'Deja colgar la mancuerna con el otro brazo, bajo el hombro.',
      'Lleva el codo hacia la cadera, pegado al cuerpo.',
      'Aprieta la espalda un segundo arriba.',
      'Baja despacio hasta estirar el brazo. Completa un lado y cambia.',
    ],
    mistakes: ['Girar el torso para ayudarte.', 'Tirar con el brazo en lugar de la espalda.', 'Encoger el hombro hacia la oreja.'],
  },
  {
    id: 'press-hombros', name: 'Press de hombros', gear: 'mancuernas', group: 'empuje', main: true,
    muscles: 'Hombros y tríceps',
    sets: 2, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'De pie, lleva las mancuernas a la altura de los hombros con las palmas al frente.',
      'Aprieta glúteos y abdomen para no arquear la espalda.',
      'Empuja hacia arriba hasta casi estirar los brazos.',
      'Baja con control hasta la altura de las orejas.',
    ],
    mistakes: ['Arquear la zona lumbar.', 'Impulsarte con las piernas.', 'Bajar las mancuernas de golpe.'],
  },
  {
    id: 'plancha', name: 'Plancha', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Abdomen y estabilizadores',
    sets: 3, repsMin: 20, repsMax: 30, unit: 'seg', restSec: 60, usesWeight: false,
    steps: [
      'Apoya los antebrazos con los codos justo debajo de los hombros.',
      'Estira las piernas y apoya las puntas de los pies.',
      'Forma una línea recta de la cabeza a los talones.',
      'Aprieta abdomen y glúteos, y respira de forma continua.',
      'Si pierdes la postura, apoya las rodillas y sigue.',
    ],
    mistakes: ['Dejar caer la cadera.', 'Subir demasiado los glúteos.', 'Aguantar la respiración.'],
  },
  {
    id: 'peso-muerto-rumano', name: 'Peso muerto rumano', gear: 'mancuernas', group: 'piernas', main: true,
    muscles: 'Isquiotibiales, glúteos y espalda baja',
    sets: 3, repsMin: 10, repsMax: 10, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'De pie, sostén las mancuernas frente a los muslos con las rodillas apenas flexionadas.',
      'Lleva la cadera hacia atrás, como si cerraras una puerta con los glúteos.',
      'Baja las mancuernas pegadas a las piernas, con la espalda recta.',
      'Detente al sentir el estiramiento detrás de los muslos.',
      'Vuelve a subir empujando la cadera hacia adelante.',
    ],
    mistakes: ['Redondear la espalda.', 'Convertirlo en una sentadilla doblando mucho las rodillas.', 'Alejar las mancuernas de las piernas.'],
  },
  {
    id: 'zancada-atras', name: 'Zancadas hacia atrás', gear: 'mancuernas', group: 'piernas', main: true,
    muscles: 'Glúteos, cuádriceps y equilibrio',
    sets: 2, repsMin: 10, repsMax: 10, unit: 'reps', perSide: 'por pierna', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna, o sin peso',
    steps: [
      'De pie, con las mancuernas a los lados y los pies al ancho de la cadera.',
      'Da un paso largo hacia atrás y apoya la punta del pie.',
      'Baja en vertical hasta que la rodilla trasera quede cerca del suelo.',
      'Empuja con el talón delantero para volver.',
      'Si te falta equilibrio, hazlo sin peso junto a una pared.',
    ],
    mistakes: ['Dar un paso demasiado corto.', 'Golpear la rodilla contra el suelo.', 'Inclinar mucho el torso hacia adelante.'],
  },
  {
    id: 'curl-biceps', name: 'Curl de bíceps', gear: 'mancuernas', group: 'espalda',
    muscles: 'Bíceps y antebrazos',
    sets: 3, repsMin: 12, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'De pie, con los brazos estirados y las palmas al frente.',
      'Fija los codos a los costados del cuerpo.',
      'Flexiona los brazos hasta llevar las mancuernas cerca de los hombros.',
      'Baja en dos o tres segundos hasta estirar por completo.',
    ],
    mistakes: ['Balancear el cuerpo.', 'Adelantar los codos.', 'Bajar sin control.'],
  },
  {
    id: 'elevaciones-laterales', name: 'Elevaciones laterales', gear: 'mancuernas', group: 'empuje',
    muscles: 'Hombro lateral',
    sets: 3, repsMin: 12, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Peso de cada mancuerna. Empieza ligero',
    steps: [
      'De pie, con las mancuernas a los lados y los codos apenas flexionados.',
      'Eleva los brazos hacia los lados hasta la altura de los hombros.',
      'Haz una pausa breve sin encoger el cuello.',
      'Baja despacio, resistiendo el peso.',
    ],
    mistakes: ['Usar demasiado peso e impulsarte.', 'Subir los hombros hacia las orejas.', 'Elevar por encima de los hombros.'],
  },
  {
    id: 'extension-triceps', name: 'Extensión de tríceps', gear: 'mancuernas', group: 'empuje',
    muscles: 'Tríceps',
    sets: 2, repsMin: 12, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Una mancuerna, a dos manos',
    steps: [
      'De pie o sentado, sostén una mancuerna con ambas manos sobre la cabeza.',
      'Mantén los codos apuntando al frente y cerca de la cabeza.',
      'Baja la mancuerna por detrás de la cabeza doblando solo los codos.',
      'Estira los brazos hasta volver arriba.',
    ],
    mistakes: ['Abrir los codos hacia los lados.', 'Arquear la espalda baja.', 'Mover los hombros en lugar de los codos.'],
  },
  // --- Sin equipo ---
  {
    id: 'sentadilla-libre', name: 'Sentadilla sin peso', gear: 'cuerpo', group: 'piernas', main: true,
    muscles: 'Cuádriceps y glúteos',
    sets: 3, repsMin: 10, repsMax: 15, unit: 'reps', restSec: 75, usesWeight: false,
    steps: [
      'Separa los pies al ancho de los hombros, con las puntas ligeramente hacia afuera.',
      'Estira los brazos al frente para equilibrarte.',
      'Lleva la cadera hacia atrás y baja como si fueras a sentarte.',
      'Baja hasta donde mantengas la espalda recta y los talones apoyados.',
      'Empuja el suelo con todo el pie y sube soltando el aire.',
    ],
    mistakes: ['Levantar los talones.', 'Dejar que las rodillas se junten hacia adentro.', 'Bajar de golpe.'],
  },
  {
    id: 'zancada-libre', name: 'Zancadas hacia atrás sin peso', gear: 'cuerpo', group: 'piernas', main: true,
    muscles: 'Glúteos, cuádriceps y equilibrio',
    sets: 2, repsMin: 8, repsMax: 12, unit: 'reps', perSide: 'por pierna', restSec: 75, usesWeight: false,
    steps: [
      'De pie, con las manos en la cadera y los pies al ancho de la cadera.',
      'Da un paso largo hacia atrás y apoya la punta del pie.',
      'Baja en vertical hasta que la rodilla trasera quede cerca del suelo.',
      'Empuja con el talón delantero para volver.',
      'Si te falta equilibrio, apoya una mano en la pared.',
    ],
    mistakes: ['Dar un paso demasiado corto.', 'Golpear la rodilla contra el suelo.', 'Inclinar mucho el torso hacia adelante.'],
  },
  {
    id: 'flexion-inclinada', name: 'Flexiones con manos elevadas', gear: 'cuerpo', group: 'empuje', main: true,
    muscles: 'Pecho, tríceps y hombro anterior',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Apoya las manos en una mesa firme o un banco que no se mueva, algo más abiertas que los hombros.',
      'Camina con los pies hacia atrás hasta formar una línea recta de la cabeza a los talones.',
      'Aprieta el abdomen y los glúteos.',
      'Baja el pecho hacia el borde, con los codos a unos 45° del cuerpo.',
      'Empuja hasta estirar los brazos. Cuanto más bajo el apoyo, más difícil.',
    ],
    mistakes: ['Dejar caer la cadera.', 'Abrir los codos en cruz.', 'Usar un apoyo que resbale.'],
  },
  {
    id: 'flexion', name: 'Flexiones', gear: 'cuerpo', group: 'empuje', main: true,
    muscles: 'Pecho, tríceps, hombros y abdomen',
    sets: 3, repsMin: 6, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Apoya las manos en el suelo, algo más abiertas que los hombros.',
      'Estira las piernas y forma una línea recta de la cabeza a los talones.',
      'Baja el pecho hacia el suelo, con los codos a unos 45° del cuerpo.',
      'Empuja hasta estirar los brazos, soltando el aire.',
      'Si no completas las repeticiones, apoya las rodillas o eleva las manos.',
    ],
    mistakes: ['Dejar caer la cadera.', 'Adelantar la cabeza.', 'Hacer solo medio recorrido.'],
  },
  {
    id: 'puente-gluteo', name: 'Puente de glúteos', gear: 'cuerpo', group: 'piernas',
    muscles: 'Glúteos e isquiotibiales',
    sets: 3, repsMin: 12, repsMax: 15, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca arriba, con las rodillas flexionadas y los pies cerca de los glúteos.',
      'Aprieta el abdomen y apoya bien los talones.',
      'Eleva la cadera hasta alinear hombros, cadera y rodillas.',
      'Aprieta los glúteos un segundo arriba.',
      'Baja despacio, sin dejarte caer.',
    ],
    mistakes: ['Arquear la zona lumbar para subir más.', 'Empujar con las puntas de los pies.', 'Separar o juntar las rodillas al subir.'],
  },
  {
    id: 'elevacion-talones', name: 'Elevación de talones', gear: 'cuerpo', group: 'piernas',
    muscles: 'Pantorrillas y tobillos',
    sets: 2, repsMin: 12, repsMax: 20, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'De pie, apoya las manos en el respaldo de una silla firme.',
      'Separa los pies al ancho de la cadera.',
      'Sube los talones despacio hasta quedar sobre las puntas.',
      'Haz una pausa de un segundo arriba.',
      'Baja con control hasta apoyar los talones.',
    ],
    mistakes: ['Subir con impulso.', 'Inclinarte sobre la silla.', 'Dejar caer los talones.'],
  },
  {
    id: 'superman', name: 'Superman', gear: 'cuerpo', group: 'espalda',
    muscles: 'Espalda baja, glúteos y espalda alta',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca abajo, con los brazos estirados al frente.',
      'Mira al suelo para mantener el cuello alineado.',
      'Eleva a la vez brazos, pecho y piernas unos centímetros.',
      'Mantén dos segundos, respirando.',
      'Baja con control. Si te molesta la espalda, sube solo un brazo y la pierna contraria.',
    ],
    mistakes: ['Levantar la cabeza para mirar al frente.', 'Subir con un tirón.', 'Buscar altura en lugar de control.'],
  },
  {
    id: 'bird-dog', name: 'Brazo y pierna contrarios', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Abdomen, espalda baja y glúteos',
    sets: 2, repsMin: 8, repsMax: 10, unit: 'reps', perSide: 'por lado', restSec: 60, usesWeight: false,
    steps: [
      'Ponte a cuatro patas, con las manos bajo los hombros y las rodillas bajo la cadera.',
      'Aprieta el abdomen y mantén la espalda plana.',
      'Estira a la vez un brazo al frente y la pierna contraria hacia atrás.',
      'Mantén dos segundos, con la cadera nivelada.',
      'Vuelve despacio y cambia de lado.',
    ],
    mistakes: ['Hundir o arquear la zona lumbar.', 'Girar la cadera al subir la pierna.', 'Levantar la cabeza.'],
  },
  {
    id: 'bicho-muerto', name: 'Bicho muerto (dead bug)', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Abdomen profundo',
    sets: 2, repsMin: 8, repsMax: 10, unit: 'reps', perSide: 'por lado', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca arriba, con los brazos hacia el techo y las rodillas a 90° sobre la cadera.',
      'Aprieta el abdomen para que la espalda no se mueva.',
      'Baja a la vez un brazo hacia atrás y la pierna contraria, soltando el aire.',
      'Llega solo hasta donde la espalda siga estable.',
      'Vuelve al centro y cambia de lado.',
    ],
    mistakes: ['Arquear la espalda al estirar la pierna.', 'Moverte rápido.', 'Aguantar la respiración.'],
  },
  {
    id: 'plancha-lateral', name: 'Plancha lateral', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Oblicuos y estabilizadores',
    sets: 2, repsMin: 15, repsMax: 30, unit: 'seg', perSide: 'segundos por lado', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate de lado y apoya el antebrazo, con el codo bajo el hombro.',
      'Junta las piernas, una sobre otra.',
      'Eleva la cadera hasta formar una línea recta.',
      'Respira de forma continua y mantén la cabeza alineada.',
      'Cambia de lado. Si es mucho, apoya la rodilla de abajo.',
    ],
    mistakes: ['Dejar caer la cadera.', 'Adelantar o soltar la cabeza.', 'Apoyar el codo lejos del hombro.'],
  },
  {
    id: 'escaladores', name: 'Escaladores', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Corazón, abdomen y piernas',
    sets: 3, repsMin: 20, repsMax: 30, unit: 'seg', restSec: 60, usesWeight: false,
    steps: [
      'Apoya las manos bajo los hombros, con los brazos y las piernas estirados.',
      'Aprieta el abdomen y mantén la cadera baja.',
      'Lleva una rodilla hacia el pecho.',
      'Cambia de pierna a un ritmo que puedas sostener.',
      'Para que sea más suave, hazlo con las manos sobre una mesa firme.',
    ],
    mistakes: ['Subir mucho la cadera.', 'Rebotar con los hombros.', 'Empezar tan rápido que pierdas la postura.'],
  },
  {
    id: 'marcha-rodillas', name: 'Marcha con rodillas altas', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Corazón, cadera y piernas',
    sets: 3, repsMin: 30, repsMax: 45, unit: 'seg', restSec: 45, usesWeight: false,
    steps: [
      'De pie, con la espalda recta y la mirada al frente.',
      'Sube una rodilla hasta la altura de la cadera, o hasta donde puedas.',
      'Acompaña con el brazo contrario.',
      'Alterna las piernas sin saltar.',
      'Acelera solo si puedes seguir hablando con frases cortas.',
    ],
    mistakes: ['Inclinar el torso hacia atrás.', 'Pisar con fuerza.', 'Aguantar la respiración.'],
  },
  {
    id: 'sentarse-pararse', name: 'Sentarse y pararse de la silla', gear: 'cuerpo', group: 'piernas', main: true,
    muscles: 'Cuádriceps y glúteos',
    sets: 2, repsMin: 5, repsMax: 10, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Pon una silla firme contra la pared y siéntate cerca del borde.',
      'Separa los pies al ancho de la cadera, un poco por detrás de las rodillas.',
      'Inclina ligeramente el torso y levántate empujando con las piernas.',
      'Mira al frente y termina de pie, sin bloquear las rodillas.',
      'Siéntate despacio. Usa las manos solo si las necesitas.',
    ],
    mistakes: ['Dejarte caer en la silla.', 'Mirar al suelo.', 'Usar una silla con ruedas o que resbale.'],
  },
  {
    id: 'flexion-pared', name: 'Flexiones en la pared', gear: 'cuerpo', group: 'empuje', main: true,
    muscles: 'Pecho, hombros y brazos',
    sets: 2, repsMin: 5, repsMax: 10, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Ponte frente a la pared, a la distancia de un brazo.',
      'Apoya las manos a la altura del pecho, con los dedos hacia arriba.',
      'Mantén el cuerpo recto y el abdomen firme.',
      'Dobla los codos cerca del cuerpo hasta acercar el pecho a la pared.',
      'Empuja despacio para volver.',
    ],
    mistakes: ['Doblar la cadera.', 'Encoger los hombros.', 'Hacerlo con el suelo mojado o en medias.'],
  },
  {
    id: 'equilibrio-tandem', name: 'Equilibrio talón con punta', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Equilibrio y tobillos',
    sets: 2, repsMin: 10, repsMax: 20, unit: 'seg', perSide: 'segundos por lado', restSec: 30, usesWeight: false,
    steps: [
      'De pie, junto a una pared o una silla firme que puedas agarrar.',
      'Coloca un pie justo delante del otro: el talón toca la punta.',
      'Mira al frente y mantén la posición.',
      'Cambia el pie de adelante y repite.',
      'Cuando sea fácil, usa menos apoyo, pero sigue cerca de la pared.',
    ],
    mistakes: ['Hacerlo lejos de un apoyo.', 'Mirarte los pies.', 'Aguantar la respiración.'],
  },

  // --- Gimnasio ---
  {
    id: 'sentadilla-barra', name: 'Sentadilla con barra', gear: 'gym', group: 'piernas', main: true,
    muscles: 'Cuádriceps, glúteos y espalda',
    sets: 3, repsMin: 8, repsMax: 10, unit: 'reps', restSec: 120, usesWeight: true, weightHint: 'Peso total, con la barra',
    steps: [
      'Coloca la barra en el soporte a la altura del pecho alto y ajusta los topes de seguridad.',
      'Apóyala sobre la parte alta de la espalda, no sobre el cuello.',
      'Da un paso atrás y separa los pies algo más que los hombros.',
      'Toma aire, aprieta el abdomen y baja con el pecho arriba.',
      'Sube empujando con todo el pie. Aprende el gesto con la barra vacía.',
    ],
    mistakes: ['Entrenar sin topes de seguridad.', 'Redondear la espalda.', 'Dejar que las rodillas se junten hacia adentro.'],
  },
  {
    id: 'prensa', name: 'Prensa de piernas', gear: 'gym', group: 'piernas', main: true,
    muscles: 'Cuádriceps y glúteos',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de los discos',
    steps: [
      'Apoya toda la espalda y la cadera en el respaldo.',
      'Pon los pies en el centro de la plataforma, al ancho de los hombros.',
      'Quita los seguros y baja la plataforma con control.',
      'Detente antes de que la cadera se despegue del asiento.',
      'Empuja sin bloquear las rodillas. Vuelve a poner los seguros al terminar.',
    ],
    mistakes: ['Despegar la cadera del respaldo.', 'Bloquear las rodillas de golpe.', 'Soltar la plataforma sin poner los seguros.'],
  },
  {
    id: 'peso-muerto', name: 'Peso muerto', gear: 'gym', group: 'piernas', main: true,
    muscles: 'Glúteos, isquiotibiales y espalda',
    sets: 3, repsMin: 6, repsMax: 8, unit: 'reps', restSec: 150, usesWeight: true, weightHint: 'Peso total, con la barra',
    steps: [
      'Separa los pies al ancho de la cadera, con la barra casi pegada a las canillas.',
      'Lleva la cadera atrás y agarra la barra por fuera de las piernas.',
      'Saca el pecho, aplana la espalda y aprieta el abdomen.',
      'Empuja el suelo y sube con la barra pegada al cuerpo.',
      'Termina de pie y baja llevando primero la cadera atrás.',
    ],
    mistakes: ['Redondear la espalda.', 'Alejar la barra del cuerpo.', 'Tirar de golpe para despegarla del suelo.'],
  },
  {
    id: 'hip-thrust', name: 'Empuje de cadera (hip thrust)', gear: 'gym', group: 'piernas', main: true,
    muscles: 'Glúteos e isquiotibiales',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso total, con la barra',
    steps: [
      'Siéntate con la parte alta de la espalda contra un banco firme.',
      'Pon la barra sobre la cadera, con una almohadilla.',
      'Apoya los pies de modo que, arriba, las canillas queden verticales.',
      'Eleva la cadera hasta alinear hombros, cadera y rodillas.',
      'Aprieta los glúteos un segundo y baja con control.',
    ],
    mistakes: ['Arquear la zona lumbar arriba.', 'Rebotar con la barra.', 'Usar la barra sin almohadilla.'],
  },
  {
    id: 'curl-femoral', name: 'Curl femoral acostado', gear: 'gym', group: 'piernas',
    muscles: 'Isquiotibiales',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'Acuéstate boca abajo, con las rodillas alineadas con el eje de la máquina.',
      'Ajusta el rodillo justo por encima de los talones.',
      'Aprieta el abdomen y agarra las manijas.',
      'Lleva los talones hacia los glúteos.',
      'Baja en dos o tres segundos, sin soltar el peso.',
    ],
    mistakes: ['Arquear la espalda.', 'Levantar la cadera del banco.', 'Dejar caer el peso.'],
  },
  {
    id: 'press-banca', name: 'Press de banca con barra', gear: 'gym', group: 'empuje', main: true,
    muscles: 'Pecho, tríceps y hombro anterior',
    sets: 3, repsMin: 8, repsMax: 10, unit: 'reps', restSec: 120, usesWeight: true, weightHint: 'Peso total, con la barra',
    steps: [
      'Acuéstate con los ojos bajo la barra y los pies firmes en el suelo.',
      'Agárrala algo más abierta que los hombros, con el pulgar rodeándola.',
      'Junta los omóplatos y saca la barra del soporte.',
      'Bájala con control hasta la mitad del pecho.',
      'Empuja hasta estirar los brazos. Pide a alguien que te cuide si el peso es alto.',
    ],
    mistakes: ['Rebotar la barra en el pecho.', 'Abrir los codos en cruz.', 'Entrenar pesado sin ayuda ni topes.'],
  },
  {
    id: 'triceps-polea', name: 'Extensión de tríceps en polea', gear: 'gym', group: 'empuje',
    muscles: 'Tríceps',
    sets: 2, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'De pie frente a la polea alta, agarra la barra o la cuerda.',
      'Pega los codos a los costados y echa los hombros atrás.',
      'Empuja hacia abajo hasta estirar los brazos.',
      'Haz una pausa breve.',
      'Sube despacio hasta que los antebrazos pasen la horizontal.',
    ],
    mistakes: ['Separar los codos del cuerpo.', 'Empujar con el peso del torso.', 'Soltar la subida.'],
  },
  {
    id: 'jalon-pecho', name: 'Jalón al pecho', gear: 'gym', group: 'espalda', main: true,
    muscles: 'Dorsal, espalda media y bíceps',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'Ajusta el rodillo para que los muslos queden firmes.',
      'Agarra la barra algo más abierta que los hombros.',
      'Inclínate apenas hacia atrás y baja los hombros.',
      'Lleva la barra a la parte alta del pecho, con los codos hacia abajo.',
      'Sube con control hasta estirar los brazos.',
    ],
    mistakes: ['Inclinarte mucho y tirar con impulso.', 'Llevar la barra detrás de la nuca.', 'Encoger los hombros.'],
  },
  {
    id: 'remo-polea', name: 'Remo sentado en polea', gear: 'gym', group: 'espalda', main: true,
    muscles: 'Espalda media, dorsal y bíceps',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'Siéntate con los pies en los apoyos y las rodillas algo flexionadas.',
      'Mantén el torso erguido y el pecho arriba.',
      'Lleva el agarre hacia el abdomen, con los codos pegados al cuerpo.',
      'Junta los omóplatos un segundo.',
      'Vuelve despacio hasta estirar los brazos, sin mover la cadera.',
    ],
    mistakes: ['Balancear el torso adelante y atrás.', 'Encoger los hombros.', 'Redondear la espalda al volver.'],
  },
  // --- Para trabajar por músculo ---
  {
    id: 'press-inclinado', name: 'Press inclinado con mancuernas', gear: 'gym', group: 'empuje', main: true,
    muscles: 'Pecho alto, hombro anterior y tríceps',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'Inclina el respaldo del banco unos 30 grados.',
      'Siéntate con las mancuernas en los muslos y acuéstate con ellas junto al pecho.',
      'Junta los omóplatos y apoya bien los pies.',
      'Empuja hacia arriba hasta estirar los brazos.',
      'Baja despacio hasta la altura del pecho.',
    ],
    mistakes: ['Inclinar tanto el banco que trabaje solo el hombro.', 'Despegar la espalda del respaldo.', 'Chocar las mancuernas arriba.'],
  },
  {
    id: 'aperturas', name: 'Aperturas con mancuernas', gear: 'mancuernas', group: 'empuje',
    muscles: 'Pecho',
    sets: 3, repsMin: 10, repsMax: 15, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'Acuéstate en el suelo o en un banco, con las mancuernas sobre el pecho.',
      'Deja los codos un poco flexionados y mantenlos así.',
      'Abre los brazos despacio, hasta sentir que el pecho se estira.',
      'Junta las mancuernas arriba, como si abrazaras a alguien.',
    ],
    mistakes: ['Usar demasiado peso.', 'Bajar más de lo que tu hombro permite.', 'Doblar los codos y convertirlo en un press.'],
  },
  {
    id: 'pullover', name: 'Pullover con mancuerna', gear: 'mancuernas', group: 'espalda',
    muscles: 'Dorsal y pecho',
    sets: 3, repsMin: 10, repsMax: 15, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Una mancuerna, a dos manos',
    steps: [
      'Acuéstate en el suelo o en un banco, con las rodillas flexionadas.',
      'Sostén una mancuerna sobre el pecho, a dos manos.',
      'Llévala hacia atrás por encima de la cabeza, con los codos casi estirados.',
      'Vuelve a subirla con control hasta quedar sobre el pecho.',
    ],
    mistakes: ['Arquear la espalda baja.', 'Doblar mucho los codos.', 'Sostener una mancuerna con los discos flojos.'],
  },
  {
    id: 'pajaros', name: 'Pájaros con mancuernas', gear: 'mancuernas', group: 'espalda',
    muscles: 'Hombro posterior y espalda alta',
    sets: 3, repsMin: 12, repsMax: 15, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'Inclina el torso hacia adelante con la espalda recta y las rodillas algo flexionadas.',
      'Deja los brazos colgando, con los codos un poco doblados.',
      'Abre los brazos hacia los lados hasta la altura de los hombros.',
      'Baja despacio, sin balancearte.',
    ],
    mistakes: ['Usar impulso.', 'Redondear la espalda.', 'Encoger los hombros hacia las orejas.'],
  },
  {
    id: 'curl-martillo', name: 'Curl martillo', gear: 'mancuernas', group: 'espalda',
    muscles: 'Bíceps y antebrazos',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'De pie, sostén las mancuernas con las palmas mirándose.',
      'Pega los codos a los costados.',
      'Sube las mancuernas sin girar las muñecas.',
      'Baja en dos o tres segundos.',
    ],
    mistakes: ['Balancear el cuerpo.', 'Adelantar los codos.', 'Dejar caer el peso.'],
  },
  {
    id: 'flexion-cerrada', name: 'Flexión con manos juntas', gear: 'cuerpo', group: 'empuje',
    muscles: 'Tríceps y pecho',
    sets: 3, repsMin: 6, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Apoya las manos bajo el pecho, algo más juntas que los hombros.',
      'Mantén el cuerpo recto de la cabeza a los talones.',
      'Baja con los codos cerca del cuerpo.',
      'Empuja hasta estirar los brazos. Si es difícil, apoya las rodillas.',
    ],
    mistakes: ['Abrir los codos hacia los lados.', 'Hundir la cadera.', 'Juntar tanto las manos que duelan las muñecas.'],
  },
  {
    id: 'flexion-pica', name: 'Flexión en pica', gear: 'cuerpo', group: 'empuje',
    muscles: 'Hombros y tríceps',
    sets: 3, repsMin: 6, repsMax: 10, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Apoya manos y pies en el suelo y sube la cadera, formando una V invertida.',
      'Mira hacia tus pies y aprieta el abdomen.',
      'Flexiona los codos y lleva la cabeza hacia el suelo, un poco por delante de las manos.',
      'Empuja hasta estirar los brazos.',
    ],
    mistakes: ['Bajar la cadera y convertirla en una flexión normal.', 'Dejar caer la cabeza contra el suelo.', 'Hacerla con dolor de hombro o si la cabeza abajo te marea.'],
  },
  {
    id: 'remo-boca-abajo', name: 'Remo boca abajo sin peso', gear: 'cuerpo', group: 'espalda',
    muscles: 'Espalda alta, dorsal y hombro posterior',
    sets: 3, repsMin: 10, repsMax: 15, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca abajo con los brazos estirados al frente.',
      'Despega un poco el pecho, mirando al suelo.',
      'Lleva los codos hacia las costillas y junta los omóplatos.',
      'Aguanta un segundo y estira otra vez los brazos.',
    ],
    mistakes: ['Levantar la cabeza y forzar el cuello.', 'Hacerlo rápido, sin apretar la espalda.', 'Apoyar las manos para ayudarte.'],
  },
  {
    id: 'sentadilla-bulgara', name: 'Sentadilla búlgara', gear: 'mancuernas', group: 'piernas', main: true,
    muscles: 'Cuádriceps y glúteos',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', perSide: 'por pierna', restSec: 90, usesWeight: true, weightHint: 'Peso de cada mancuerna',
    steps: [
      'Apoya el empeine de un pie en una silla firme o un banco, detrás de ti.',
      'Adelanta el otro pie lo suficiente para bajar cómodo.',
      'Baja recto hasta que el muslo de adelante quede casi horizontal.',
      'Sube empujando con todo el pie de adelante.',
    ],
    mistakes: ['Usar una silla que resbale.', 'Empujar con la pierna de atrás.', 'Dejar que la rodilla se meta hacia adentro.'],
  },
  {
    id: 'extension-cuadriceps', name: 'Extensión de cuádriceps en máquina', gear: 'gym', group: 'piernas',
    muscles: 'Cuádriceps',
    sets: 3, repsMin: 10, repsMax: 15, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'Ajusta el respaldo para que la rodilla quede alineada con el eje de la máquina.',
      'Coloca el rodillo sobre los tobillos y agarra las manijas.',
      'Estira las piernas sin despegar la cadera.',
      'Baja en dos o tres segundos.',
    ],
    mistakes: ['Subir con impulso.', 'Soltar el peso al bajar.', 'Seguir si te duele la rodilla.'],
  },
  {
    id: 'crunch', name: 'Encogimiento abdominal', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Abdomen',
    sets: 3, repsMin: 12, repsMax: 20, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate con las rodillas flexionadas y los pies apoyados.',
      'Cruza las manos sobre el pecho.',
      'Sube los hombros llevando las costillas hacia la cadera.',
      'Baja despacio, sin soltar la tensión.',
    ],
    mistakes: ['Tirar del cuello con las manos.', 'Levantar toda la espalda.', 'Contener la respiración.'],
  },
  {
    id: 'dominadas', name: 'Dominadas', gear: 'gym', group: 'espalda', main: true,
    muscles: 'Dorsal, espalda media y bíceps',
    sets: 3, repsMin: 4, repsMax: 10, unit: 'reps', restSec: 120, usesWeight: false,
    steps: [
      'Cuélgate de la barra con las manos algo más abiertas que los hombros.',
      'Baja los hombros y aprieta el abdomen.',
      'Sube llevando los codos hacia las costillas, hasta pasar la barbilla.',
      'Baja con control hasta estirar los brazos.',
      'Si todavía no te salen, usa la máquina asistida o una banda elástica.',
    ],
    mistakes: ['Balancearte para subir.', 'Bajar de golpe.', 'Hacer medias repeticiones.'],
  },
  {
    id: 'remo-mesa', name: 'Remo bajo la mesa', gear: 'cuerpo', group: 'espalda', main: true,
    muscles: 'Dorsal, espalda alta y bíceps',
    sets: 3, repsMin: 5, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Usa una mesa pesada y estable. Antes de colgarte, tira del borde: no debe moverse ni levantarse.',
      'Acuéstate debajo y agarra el borde con las dos manos, a la altura del pecho.',
      'Apoya los talones y forma una línea recta de la cabeza a los pies.',
      'Lleva el pecho hacia el borde, juntando los omóplatos.',
      'Baja despacio hasta estirar los brazos. Si es difícil, flexiona las rodillas.',
    ],
    mistakes: ['Usar una mesa ligera, de vidrio o plegable.', 'Dejar caer la cadera.', 'Bajar de golpe.'],
  },
  {
    id: 'flexion-declinada', name: 'Flexiones con pies elevados', gear: 'cuerpo', group: 'empuje', main: true,
    muscles: 'Pecho superior, hombros y tríceps',
    sets: 3, repsMin: 6, repsMax: 12, unit: 'reps', restSec: 90, usesWeight: false,
    steps: [
      'Pon los pies sobre una silla firme o un escalón y las manos en el suelo.',
      'Forma una línea recta de la cabeza a los talones.',
      'Baja el pecho hacia el suelo, con los codos a unos 45° del cuerpo.',
      'Empuja hasta estirar los brazos.',
      'Hazlas cuando ya te salgan 12 flexiones normales seguidas.',
    ],
    mistakes: ['Dejar caer la cadera.', 'Usar una silla que resbale.', 'Apoyar la cabeza en el suelo.'],
  },
  {
    id: 'subida-escalon', name: 'Subida al escalón', gear: 'cuerpo', group: 'piernas', main: true,
    muscles: 'Cuádriceps y glúteos',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', perSide: 'por pierna', restSec: 75, usesWeight: false,
    steps: [
      'Ponte frente a un escalón o un banco firme, con una pared cerca.',
      'Apoya todo el pie arriba.',
      'Sube empujando con esa pierna, sin impulsarte con la de abajo.',
      'Baja despacio, en dos o tres segundos.',
      'Completa un lado y cambia. Cuanto más alto el escalón, más difícil.',
    ],
    mistakes: ['Saltar con el pie de abajo.', 'Dejar que la rodilla se meta hacia adentro.', 'Apoyar solo la punta del pie.'],
  },
  {
    id: 'puente-una-pierna', name: 'Puente a una pierna', gear: 'cuerpo', group: 'piernas',
    muscles: 'Glúteos e isquiotibiales',
    sets: 3, repsMin: 8, repsMax: 15, unit: 'reps', perSide: 'por pierna', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca arriba, con las rodillas flexionadas y los pies cerca de los glúteos.',
      'Estira una pierna y mantén los muslos a la misma altura.',
      'Empuja con el talón apoyado hasta alinear hombros, cadera y rodilla.',
      'Aprieta el glúteo un segundo y baja despacio.',
    ],
    mistakes: ['Girar la cadera hacia un lado.', 'Arquear la zona lumbar.', 'Impulsarte con la pierna estirada.'],
  },
  {
    id: 'elevacion-piernas', name: 'Elevación de piernas', gear: 'cuerpo', group: 'abdomen',
    muscles: 'Abdomen y flexores de la cadera',
    sets: 3, repsMin: 8, repsMax: 15, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Acuéstate boca arriba, con las manos a los lados.',
      'Pega la espalda baja al suelo y apriétala ahí todo el tiempo.',
      'Sube las piernas juntas hasta que apunten al techo.',
      'Baja despacio, solo hasta donde la espalda no se despegue.',
      'Si te cuesta, hazlo con las rodillas flexionadas.',
    ],
    mistakes: ['Arquear la espalda al bajar.', 'Dejar caer las piernas.', 'Subir con impulso.'],
  },
  {
    id: 'curl-femoral-sentado', name: 'Curl femoral sentado', gear: 'gym', group: 'piernas',
    muscles: 'Isquiotibiales',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Peso de la máquina',
    steps: [
      'Ajusta el respaldo para que la rodilla quede alineada con el eje de la máquina.',
      'Coloca el rodillo detrás de los tobillos y fija bien los muslos.',
      'Inclina un poco el torso hacia adelante y dobla las rodillas llevando los talones hacia atrás.',
      'Vuelve en dos o tres segundos hasta casi estirar las piernas.',
    ],
    mistakes: ['Despegar los muslos del asiento.', 'Soltar el peso al volver.', 'Hacer solo medio recorrido.'],
  },
  {
    id: 'curl-inclinado', name: 'Curl de bíceps en banco inclinado', gear: 'gym', group: 'espalda',
    muscles: 'Bíceps',
    sets: 3, repsMin: 10, repsMax: 12, unit: 'reps', restSec: 75, usesWeight: true, weightHint: 'Peso de cada mancuerna. Empieza ligero',
    steps: [
      'Inclina el banco a unos 45-60° y apoya toda la espalda.',
      'Deja colgar los brazos, con las palmas al frente.',
      'Flexiona los codos sin adelantarlos.',
      'Baja en dos o tres segundos hasta estirar por completo.',
    ],
    mistakes: ['Adelantar los codos.', 'Despegar la espalda del banco.', 'Cortar el recorrido abajo.'],
  },
  {
    id: 'boxeo-aire', name: 'Boxeo al aire', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Hombros, brazos y resistencia',
    sets: 3, repsMin: 30, repsMax: 40, unit: 'seg', restSec: 45, usesWeight: false,
    steps: [
      'Ponte de pie con un pie algo adelantado y las rodillas sueltas.',
      'Sube los puños cerca de la barbilla, con los codos pegados al cuerpo.',
      'Lanza un puño al frente, a la altura del hombro, girando un poco el torso.',
      'Vuelve a la guardia y lanza el otro. Suelta el aire en cada golpe.',
    ],
    mistakes: ['Estirar el codo de golpe hasta el tope.', 'Bajar la otra mano al golpear.', 'Encoger los hombros hacia las orejas.'],
  },
  {
    id: 'paso-lateral', name: 'Paso lateral con brazos', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Piernas, hombros y resistencia',
    sets: 3, repsMin: 30, repsMax: 40, unit: 'seg', restSec: 45, usesWeight: false,
    steps: [
      'Ponte de pie con los pies juntos y los brazos a los lados.',
      'Da un paso a un lado y sube los dos brazos por fuera.',
      'Vuelve al centro bajando los brazos.',
      'Repite hacia el otro lado, sin saltar y con las rodillas algo dobladas.',
    ],
    mistakes: ['Dejar que la rodilla se vaya hacia adentro.', 'Pisar fuerte al apoyar.', 'Arquear la espalda al subir los brazos.'],
  },
  {
    id: 'saltos-tijera', name: 'Saltos de tijera', gear: 'cuerpo', group: 'movilidad',
    muscles: 'Piernas, hombros y resistencia',
    sets: 3, repsMin: 20, repsMax: 40, unit: 'seg', restSec: 45, usesWeight: false,
    steps: [
      'Ponte de pie con los pies juntos y los brazos a los lados.',
      'Salta abriendo las piernas y sube los brazos por fuera hasta arriba.',
      'Cae suave, con la punta del pie primero y las rodillas algo dobladas.',
      'Salta otra vez para volver al inicio. Si te molesta una articulación, haz el paso lateral.',
    ],
    mistakes: ['Caer con las rodillas rígidas.', 'Dejar que las rodillas se junten hacia adentro.', 'Caer con el talón primero.'],
  },
  {
    id: 'sentadilla-salto', name: 'Sentadilla con salto', gear: 'cuerpo', group: 'piernas',
    muscles: 'Cuádriceps, glúteos y resistencia',
    sets: 3, repsMin: 8, repsMax: 12, unit: 'reps', restSec: 60, usesWeight: false,
    steps: [
      'Separa los pies al ancho de los hombros y baja a media sentadilla.',
      'Empuja el suelo y salta, llevando los brazos hacia atrás.',
      'Cae suave, con la punta del pie primero, doblando las rodillas.',
      'Recupera el equilibrio antes de repetir. Si te cansas, hazla sin salto.',
    ],
    mistakes: ['Caer con las piernas estiradas.', 'Dejar que las rodillas se junten hacia adentro.', 'Seguir saltando cuando ya no controlas la caída.'],
  },
];

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);

export function repsLabel(e: Exercise): string {
  const range = e.repsMin === e.repsMax ? `${e.repsMin}` : `${e.repsMin}-${e.repsMax}`;
  return `${range} ${e.perSide ?? (e.unit === 'seg' ? 'segundos' : 'reps')}`;
}
