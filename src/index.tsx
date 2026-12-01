import { render } from 'solid-js/web';
import { createSignal, For, Show } from 'solid-js';
import { SERVICES, callNext, emptyQueue, estimateWait, join, leave, noShow, serving, stats, waiting, type Queue } from './queue';
import './style.css';

const KEY = 'queueboard.v1';
const load = (): Queue => {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch { /* ignore */ }
  const t = Date.now();
  let q = emptyQueue();
  for (const [n, s] of [['Mona Adel', 'Check-up'], ['Karim Hassan', 'Vaccination'], ['Heba Samir', 'Follow-up'], ['Tarek Fouad', 'Check-up']] as const) q = join(q, n, s, t - 600000);
  return callNext(q, t - 240000);
};

function App() {
  const [q, setQ] = createSignal<Queue>(load());
  const [now, setNow] = createSignal(Date.now());
  const [error, setError] = createSignal('');
  const [name, setName] = createSignal('');
  const [service, setService] = createSignal(SERVICES[0].name);
  setInterval(() => setNow(Date.now()), 15000);
  const apply = (f: (q: Queue) => Queue) => {
    try { const n = f(q()); setQ(n); setError(''); localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { setError((e as Error).message); }
  };
  const s = () => stats(q());
  return (
    <main>
      <header><h1>Queueboard</h1><span class="muted">{s().waiting} waiting · {s().done} done · {s().noShows} no-show</span></header>
      <section class="now">
        <div class="label">Now serving</div>
        <Show when={serving(q())} fallback={<div class="big">-</div>}>
          {(t) => <div class="big">#{t().number} <small>{t().name} · {t().service}</small></div>}
        </Show>
        <div class="actions">
          <button class="primary" onClick={() => apply((x) => callNext(x, Date.now()))}>Call next</button>
          <button onClick={() => apply((x) => noShow(x, Date.now()))} disabled={!serving(q())}>No-show</button>
        </div>
      </section>
      <Show when={error()}><div class="error" role="alert">{error()}</div></Show>
      <section class="panel">
        <h2>Waiting</h2>
        <Show when={waiting(q()).length} fallback={<p class="muted">Nobody is waiting.</p>}>
          <ul>
            <For each={waiting(q())}>{(t) => (
              <li>
                <b>#{t.number}</b><span class="grow">{t.name}<small class="muted"> {t.service}</small></span>
                <span class="wait">~{estimateWait(q(), t.number, now())} min</span>
                <button class="link" onClick={() => apply((x) => leave(x, t.number))}>Remove</button>
              </li>)}</For>
          </ul>
        </Show>
      </section>
      <form class="panel add" onSubmit={(e) => { e.preventDefault(); apply((x) => join(x, name(), service(), Date.now())); if (!error()) setName(''); }}>
        <h2>New ticket</h2>
        <input placeholder="Name" value={name()} onInput={(e) => setName(e.currentTarget.value)} />
        <select value={service()} onChange={(e) => setService(e.currentTarget.value)}>
          <For each={SERVICES}>{(v) => <option value={v.name}>{v.name} (~{v.minutes} min)</option>}</For>
        </select>
        <button class="primary" type="submit">Add</button>
      </form>
    </main>
  );
}
render(() => <App />, document.getElementById('root')!);
