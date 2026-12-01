import { describe, expect, it } from 'vitest';
import { avgMinutes, callNext, emptyQueue, estimateWait, join, leave, noShow, serving, stats, waiting } from './queue';

const MIN = 60000;
const make = () => {
  let q = emptyQueue();
  q = join(q, 'Mona', 'Check-up', 0);
  q = join(q, 'Karim', 'Vaccination', 0);
  q = join(q, 'Heba', 'Follow-up', 0);
  return q;
};

describe('queue', () => {
  it('numbers tickets in order', () => {
    expect(make().tickets.map((t) => t.number)).toEqual([1, 2, 3]);
  });
  it('rejects empty names, unknown services and duplicates', () => {
    const q = make();
    expect(() => join(q, '  ', 'Check-up', 0)).toThrow('Name is required');
    expect(() => join(q, 'Sam', 'Surgery', 0)).toThrow('Unknown service');
    expect(() => join(q, 'mona', 'Check-up', 0)).toThrow('already in the queue');
  });
  it('allows someone to rejoin after being served', () => {
    let q = callNext(make(), 0);
    q = callNext(q, MIN);
    expect(() => join(q, 'Mona', 'Check-up', 2 * MIN)).not.toThrow();
  });
  it('calls the next ticket and finishes the previous one', () => {
    let q = callNext(make(), 0);
    expect(serving(q)?.name).toBe('Mona');
    q = callNext(q, 10 * MIN);
    expect(serving(q)?.name).toBe('Karim');
    expect(q.tickets[0].status).toBe('done');
    expect(waiting(q)).toHaveLength(1);
  });
  it('finishes the last visit when nobody is waiting', () => {
    let q = callNext(callNext(callNext(make(), 0), MIN), 2 * MIN);
    q = callNext(q, 3 * MIN);
    expect(serving(q)).toBeUndefined();
    expect(stats(q)).toEqual({ waiting: 0, done: 3, noShows: 0 });
  });
  it('marks no-shows and moves on', () => {
    const q = noShow(callNext(make(), 0), MIN);
    expect(q.tickets[0].status).toBe('no-show');
    expect(serving(q)?.name).toBe('Karim');
    expect(stats(q).noShows).toBe(1);
  });
  it('noShow does nothing when nobody is being served', () => {
    const q = make();
    expect(noShow(q, 0)).toBe(q);
  });
  it('only waiting tickets can leave', () => {
    let q = callNext(make(), 0);
    expect(() => leave(q, 1)).toThrow('Only waiting');
    q = leave(q, 3);
    expect(q.tickets.map((t) => t.name)).toEqual(['Mona', 'Karim']);
  });
  it('uses default minutes until there is history', () => {
    expect(avgMinutes(make(), 'Check-up')).toBe(15);
  });
  it('learns from finished visits', () => {
    let q = callNext(make(), 0);
    q = callNext(q, 20 * MIN); // Mona took 20 minutes
    expect(avgMinutes(q, 'Check-up')).toBe(20);
  });
  it('estimates wait from the visit in progress and people ahead', () => {
    const q = callNext(make(), 0); // Mona (15) in progress, Karim (5), Heba (8) waiting
    expect(estimateWait(q, 2, 5 * MIN)).toBe(10); // 15 - 5 elapsed
    expect(estimateWait(q, 3, 5 * MIN)).toBe(15); // + Karim 5
  });
  it('never estimates a negative remainder when a visit runs long', () => {
    const q = callNext(make(), 0);
    expect(estimateWait(q, 2, 40 * MIN)).toBe(0);
  });
  it('estimates from the start when nobody is being served', () => {
    expect(estimateWait(make(), 3, 0)).toBe(20);
  });
  it('refuses to estimate a ticket that is not waiting', () => {
    expect(() => estimateWait(callNext(make(), 0), 1, 0)).toThrow('not waiting');
  });
});
