import { addDays, fromKey, toKey } from './dates.ts';
import { durationLabel, planFor } from './plan.ts';
import type { Profile } from './profile.ts';

export type Notice = { title: string; body: string; url: string };
export type Scheduled = Notice & { date: Date };
/** weekday: 0 = domingo; sin él, el aviso es diario. */
export type Recurring = Notice & { time: string; weekday?: number };

export function parseTime(time: string): { hour: number; minute: number } {
  const [hour, minute] = time.split(':').map(Number);
  return { hour, minute };
}

// shortcut: iOS admite 64 avisos pendientes y la rutina alterna cada semana, así que se
// programan 28 días; si no se abre la app en 4 semanas, dejan de llegar los de entrenamiento.
const HORIZON_DAYS = 28;

export function upcomingTraining(p: Profile, now: Date, doneToday: boolean): Scheduled[] {
  const today = toKey(now);
  const out: Scheduled[] = [];
  for (let i = doneToday ? 1 : 0; i < HORIZON_DAYS; i++) {
    const key = addDays(today, i);
    const plan = planFor(key, p);
    if (plan.kind === 'descanso') continue;
    const cfg = plan.kind === 'caminata' || plan.kind === 'hiit' ? p.reminders.walk : p.reminders.training;
    if (!cfg.on) continue;
    const { hour, minute } = parseTime(cfg.time);
    const date = fromKey(key);
    date.setHours(hour, minute, 0, 0);
    if (date <= now) continue;
    const duration = durationLabel(plan, p);
    out.push(
      plan.kind === 'caminata'
        ? { title: 'Hoy toca caminar', body: `${duration} a paso cómodo. Lleva agua.`, url: '/', date }
        : { title: `Hoy toca ${plan.title}`, body: `Unos ${duration}. Si no te sientes bien, adapta la sesión.`, url: '/', date },
    );
  }
  return out;
}

export function recurring({ reminders: r, proteinMin, proteinMax }: Profile): Recurring[] {
  return [
    ...(r.weight.on ? [{ title: 'Registra tu peso', body: 'Una vez por semana basta. Mejor en ayunas y a la misma hora.', url: '/registrar/medida?kind=peso', time: r.weight.time, weekday: r.weight.weekday }] : []),
    ...(r.meals.on ? r.meals.times.map((time) => ({ title: '¿Ya comiste?', body: `Anota tu comida. Tu meta es ${proteinMin}-${proteinMax} g de proteína al día.`, url: '/registrar/comida', time })) : []),
    ...(r.water.on ? r.water.times.map((time) => ({ title: 'Revisa tu agua', body: 'Toma un vaso y regístralo.', url: '/alimentacion', time })) : []),
  ];
}

/** Todos los avisos con fecha y hora concretas, para quien no puede programar repeticiones. */
export function upcomingAll(p: Profile, now: Date, doneToday: boolean): Scheduled[] {
  const out = upcomingTraining(p, now, doneToday);
  const today = toKey(now);
  for (const { time, weekday, ...notice } of recurring(p)) {
    const { hour, minute } = parseTime(time);
    for (let i = 0; i < HORIZON_DAYS; i++) {
      const date = fromKey(addDays(today, i));
      date.setHours(hour, minute, 0, 0);
      if (date > now && (weekday === undefined || date.getDay() === weekday)) out.push({ ...notice, date });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}
