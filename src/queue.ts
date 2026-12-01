export type Status = 'waiting' | 'serving' | 'done' | 'no-show';
export interface Ticket { number: number; name: string; service: string; status: Status; joinedAt: number; startedAt?: number; endedAt?: number; }
export interface Queue { tickets: Ticket[]; next: number; }
export interface Service { name: string; minutes: number; }

export const SERVICES: Service[] = [
  { name: 'Check-up', minutes: 15 },
  { name: 'Follow-up', minutes: 8 },
  { name: 'Vaccination', minutes: 5 },
];

export const emptyQueue = (): Queue => ({ tickets: [], next: 1 });

export function join(q: Queue, name: string, service: string, now: number): Queue {
  const n = name.trim();
  if (!n) throw new Error('Name is required');
  if (!SERVICES.some((s) => s.name === service)) throw new Error('Unknown service');
  if (q.tickets.some((t) => t.status !== 'done' && t.status !== 'no-show' && t.name.toLowerCase() === n.toLowerCase()))
    throw new Error(`${n} is already in the queue`);
  return { next: q.next + 1, tickets: [...q.tickets, { number: q.next, name: n, service, status: 'waiting', joinedAt: now }] };
}

export const serving = (q: Queue) => q.tickets.find((t) => t.status === 'serving');
export const waiting = (q: Queue) => q.tickets.filter((t) => t.status === 'waiting');

/** Finish whoever is being served (as done) and call the next waiting ticket. */
export function callNext(q: Queue, now: number): Queue {
  const tickets = q.tickets.map((t) => (t.status === 'serving' ? { ...t, status: 'done' as Status, endedAt: now } : t));
  const i = tickets.findIndex((t) => t.status === 'waiting');
  if (i === -1) return { ...q, tickets };
  tickets[i] = { ...tickets[i], status: 'serving', startedAt: now };
  return { ...q, tickets };
}

/** The person being served did not show up: mark and call the next one. */
export function noShow(q: Queue, now: number): Queue {
  const cur = serving(q);
  if (!cur) return q;
  const marked = { ...q, tickets: q.tickets.map((t) => (t === cur ? { ...t, status: 'no-show' as Status, endedAt: now } : t)) };
  return callNext(marked, now);
}

export function leave(q: Queue, number: number): Queue {
  const t = q.tickets.find((x) => x.number === number);
  if (!t || t.status !== 'waiting') throw new Error('Only waiting tickets can leave');
  return { ...q, tickets: q.tickets.filter((x) => x !== t) };
}

const minutesFor = (service: string) => SERVICES.find((s) => s.name === service)?.minutes ?? 10;

/** Average of finished visits per service if there are any, otherwise the default. */
export function avgMinutes(q: Queue, service: string): number {
  const d = q.tickets.filter((t) => t.status === 'done' && t.service === service && t.startedAt !== undefined && t.endedAt !== undefined);
  if (!d.length) return minutesFor(service);
  const total = d.reduce((s, t) => s + (t.endedAt! - t.startedAt!) / 60000, 0);
  return Math.max(1, Math.round(total / d.length));
}

/** Minutes until a waiting ticket is called: the rest of the current visit plus everyone ahead. */
export function estimateWait(q: Queue, number: number, now: number): number {
  const w = waiting(q);
  const idx = w.findIndex((t) => t.number === number);
  if (idx === -1) throw new Error('Ticket is not waiting');
  let mins = 0;
  const cur = serving(q);
  if (cur) {
    const elapsed = cur.startedAt === undefined ? 0 : (now - cur.startedAt) / 60000;
    mins += Math.max(0, avgMinutes(q, cur.service) - elapsed);
  }
  for (let i = 0; i < idx; i++) mins += avgMinutes(q, w[i].service);
  return Math.round(mins);
}

export function stats(q: Queue) {
  return {
    waiting: waiting(q).length,
    done: q.tickets.filter((t) => t.status === 'done').length,
    noShows: q.tickets.filter((t) => t.status === 'no-show').length,
  };
}
