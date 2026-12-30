import { useEffect, useRef, useState } from 'react';
import { LayoutDashboard, PhoneCall, MessageSquareReply, CalendarDays, Users, Send, Settings, Building2, Wallet, Sparkles, PhoneMissed, CalendarCheck, Flame, Volume2, VolumeX, RotateCcw, Trash2, Plus, ArrowUp, Bot, Clock } from 'lucide-react';
import * as L from './logic.js';

const KEY = 'leaddesk-v2';
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked: demo still works */ } };
const load = () => { try { const s = JSON.parse(read(KEY)); if (s?.list?.length) return s; } catch { /* reseed */ } return L.seed(); };

const NAV = [
  ['overview', 'Overview', LayoutDashboard], ['call', 'AI receptionist', PhoneCall], ['missed', 'Missed calls', MessageSquareReply],
  ['calendar', 'Calendar', CalendarDays], ['customers', 'Customers', Users], ['follow', 'Follow-ups', Send],
  ['settings', 'Settings', Settings], ['clients', 'Businesses', Building2], ['costs', 'Costs', Wallet],
];
const LOG_ICON = { call: PhoneCall, sms: PhoneMissed, book: CalendarCheck, follow: Send };

/* Voice: uses the best English voice installed on the viewer's device. */
const TTS = typeof window !== 'undefined' ? window.speechSynthesis : null;
const score = (v) => (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 100 : 0) + (/google (us|uk) english/i.test(v.name) ? 60 : 0) + (/samantha|ava|aria|jenny|karen|daniel/i.test(v.name) ? 30 : 0) + (v.lang === 'en-US' ? 10 : 0);
const listVoices = () => (TTS ? TTS.getVoices().filter((v) => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a)) : []);
function speak(text, name) {
  if (!TTS) return;
  TTS.cancel();
  const v = listVoices().find((x) => x.name === name) || listVoices()[0];
  (text.match(/[^.!?]+[.!?]*(\s|$)/g) || [text]).forEach((part) => {
    const u = new SpeechSynthesisUtterance(part.trim());
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = 0.97;
    TTS.speak(u);
  });
}

const Card = ({ title, action, children }) => (
  <section className="card">{title && <header><h2>{title}</h2>{action}</header>}{children}</section>
);
const Chip = ({ children }) => <span className={'chip ' + String(children).toLowerCase().replace(/\s/g, '-')}>{children}</span>;
const Empty = ({ children }) => <p className="empty">{children}</p>;

export default function App() {
  const [state, setState] = useState(load);
  const [tab, setTab] = useState('overview');
  useEffect(() => write(KEY, JSON.stringify(state)), [state]);
  useEffect(() => () => TTS?.cancel(), [tab, state.cur]);
  const b = state.list.find((x) => x.id === state.cur) || state.list[0];
  const update = (patch) => setState((s) => ({ ...s, list: s.list.map((x) => (x.id === b.id ? { ...x, ...(typeof patch === 'function' ? patch(x) : patch) } : x)) }));
  const go = (id, cur) => { if (cur) setState((s) => ({ ...s, cur })); setTab(id); };
  const props = { b, update, go, state, setState };
  const Page = { overview: Overview, call: Call, missed: Missed, calendar: Calendar, customers: Customers, follow: FollowUps, settings: SettingsPage, clients: Clients, costs: Costs }[tab];
  const title = NAV.find((n) => n[0] === tab)[1];

  return (
    <div className="shell">
      <aside>
        <div className="brand"><span><Sparkles size={18} /></span>Lead desk</div>
        <nav aria-label="Sections">{NAV.map(([id, label, Icon]) => (
          <button key={id} aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}><Icon size={17} />{label}</button>
        ))}</nav>
      </aside>
      <main>
        <div className="top">
          <div><h1>{title}</h1><p>{b.name} · {b.phone}</p></div>
          <select aria-label="Business" value={b.id} onChange={(e) => setState((s) => ({ ...s, cur: e.target.value }))}>
            {state.list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <p className="banner">Demo mode: calls, texts and AI replies are simulated with sample data.</p>
        <Page key={b.id} {...props} />
      </main>
    </div>
  );
}

function Overview({ b, go, state }) {
  const due = b.customers.filter(L.needsFollowUp);
  const stats = [
    [PhoneCall, b.log.filter((x) => x.kind === 'call').length, 'Calls answered', 'call'],
    [PhoneMissed, b.log.filter((x) => x.kind === 'sms').length, 'Missed calls texted', 'missed'],
    [CalendarCheck, b.appts.length, 'Appointments', 'calendar'],
    [Flame, due.length, 'Open leads', 'follow'],
  ];
  return (<>
    <div className="stats">{stats.map(([Icon, n, label, to]) => (
      <button key={label} onClick={() => go(to)}><i><Icon size={18} /></i><b>{n}</b><span>{label}</span></button>
    ))}</div>
    <div className="cols">
      <Card title="Recent activity">
        {b.log.length === 0 && <Empty>No activity yet. Start a test call.</Empty>}
        {b.log.slice(0, 6).map((x) => { const Icon = LOG_ICON[x.kind]; return (
          <div className="item" key={x.id}><i><Icon size={16} /></i><div>{x.text}<small>{new Date(x.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></div></div>
        ); })}
      </Card>
      <Card title="All businesses">
        {state.list.map((x) => (
          <div className="item" key={x.id}><i><Building2 size={16} /></i><div><strong>{x.name}</strong><small>{x.phone}</small><small>{x.appts.length} appointment{x.appts.length === 1 ? '' : 's'} · {x.customers.filter(L.needsFollowUp).length} open lead{x.customers.filter(L.needsFollowUp).length === 1 ? '' : 's'}</small></div><button onClick={() => go('overview', x.id)}>Open</button></div>
        ))}
      </Card>
    </div>
  </>);
}

function Conversation({ b, update, chat, setChat, onReply }) {
  const [text, setText] = useState('');
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [chat]);
  const send = (value) => {
    if (!value.trim()) return;
    const r = L.respond(b, chat, value);
    setChat(r.chat);
    setText('');
    update((biz) => {
      let patch = {};
      if (r.booking) {
        const u = L.upsertCustomer(biz, { phone: chat.phone, name: r.booking.name, status: 'Booked', service: r.booking.service });
        patch = { customers: u.customers, appts: [...biz.appts, { id: L.newId(), date: r.booking.date, h: r.booking.h, customer: u.customer.id, name: r.booking.name, service: r.booking.service }], log: L.addLog(biz, 'book', `Booked ${r.booking.name}: ${r.booking.service}`) };
      } else if (r.lead) {
        patch = { customers: L.upsertCustomer(biz, { phone: chat.phone, ...r.lead }).customers };
      } else if (r.optOut) {
        const known = biz.customers.find((c) => c.phone === chat.phone);
        patch = { customers: L.upsertCustomer(biz, { phone: chat.phone, name: known?.name || 'Caller ' + chat.phone.slice(-4), status: 'Opted out' }).customers };
      }
      return patch;
    });
    onReply?.(r.chat.msgs.at(-1).text);
  };
  return (
    <Card title={chat.type === 'call' ? `Call with ${chat.phone}` : `Texts with ${chat.phone}`}>
      <div className="chat" ref={box} aria-live="polite">{chat.msgs.map((m, i) => (
        <div key={i} className={'msg ' + m.who}>{m.who === 'ai' && <i><Bot size={14} /></i>}<p>{m.text}</p></div>
      ))}</div>
      <div className="row">{chat.options.map((o) => <button key={o} className="pill" onClick={() => send(o)}>{o}</button>)}</div>
      <form className="reply" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your reply" aria-label="Your reply" />
        <button className="primary" aria-label="Send"><ArrowUp size={18} /></button>
      </form>
    </Card>
  );
}

// A new caller becomes a lead at once, so nobody is lost if they hang up.
const captureLead = (biz, chat, kind, text) => ({
  customers: biz.customers.some((c) => c.phone === chat.phone) ? biz.customers : L.upsertCustomer(biz, { phone: chat.phone, name: 'Caller ' + chat.phone.slice(-4), status: 'New lead' }).customers,
  log: L.addLog(biz, kind, text),
});

function Call(props) {
  const { b, update } = props;
  const [chat, setChat] = useState(null);
  const [on, setOn] = useState(true);
  const [voice, setVoice] = useState(() => read(KEY + '-voice') || '');
  const [voices, setVoices] = useState(listVoices);
  useEffect(() => {
    const refresh = () => setVoices(listVoices());
    TTS?.addEventListener?.('voiceschanged', refresh);
    return () => TTS?.removeEventListener?.('voiceschanged', refresh);
  }, []);
  const start = () => {
    const c = L.newChat(b, 'call');
    setChat(c);
    update((biz) => captureLead(biz, c, 'call', `AI answered a call from ${c.phone}`));
    if (on) speak(b.greet, voice);
  };
  return (<>
    <Card title="24/7 phone receptionist" action={<span className="live"><Clock size={13} />Answers any hour</span>}>
      <p className="muted">You play the caller. Try asking about prices, book a visit, or ask for a person.</p>
      <div className="row">
        <button className="primary" onClick={start}><PhoneCall size={16} />Start test call</button>
        <button onClick={() => { TTS?.cancel(); setOn(!on); }}>{on ? <Volume2 size={16} /> : <VolumeX size={16} />}Voice {on ? 'on' : 'off'}</button>
        <select aria-label="Receptionist voice" value={voice} onChange={(e) => { setVoice(e.target.value); write(KEY + '-voice', e.target.value); speak(b.greet, e.target.value); }}>
          <option value="">Best available voice</option>{voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
        </select>
      </div>
    </Card>
    {chat && <Conversation {...props} chat={chat} setChat={setChat} onReply={(t) => on && speak(t, voice)} />}
  </>);
}

function Missed(props) {
  const { b, update } = props;
  const [chat, setChat] = useState(null);
  const start = () => {
    const c = L.newChat(b, 'sms');
    setChat(c);
    update((biz) => captureLead(biz, c, 'sms', `Missed call from ${c.phone}, text-back sent`));
  };
  return (<>
    <Card title="Missed-call text-back">
      <p className="muted">Simulate a call nobody picks up. The text goes out right away and you reply as the customer.</p>
      <button className="primary" onClick={start}><PhoneMissed size={16} />Simulate missed call</button>
    </Card>
    {chat && <Conversation {...props} chat={chat} setChat={setChat} />}
  </>);
}

function Calendar({ b, update }) {
  const days = Array.from({ length: 14 }, (_, i) => L.day(i));
  const cancel = (a) => update((biz) => ({
    appts: biz.appts.filter((x) => x.id !== a.id),
    customers: biz.customers.map((c) => (c.id === a.customer ? { ...c, status: 'Cancelled', step: 0, due: L.day(0) } : c)),
  }));
  const later = b.appts.filter((a) => a.date > days[13]);
  return (
    <Card title="Next two weeks">
      <div className="week">{days.map((d) => (
        <div key={d} className={b.days.includes(new Date(d + 'T12:00').getDay()) ? 'day' : 'day off'}>
          <h3>{L.niceDate(d)}</h3>
          {b.appts.filter((a) => a.date === d).sort((x, y) => x.h - y.h).map((a) => (
            <div className="appt" key={a.id}><div><b>{L.niceTime(a.h)}</b><span>{a.name}</span><small>{a.service}</small></div><button aria-label={`Cancel ${a.name}`} onClick={() => cancel(a)}><Trash2 size={14} /></button></div>
          ))}
        </div>
      ))}</div>
      {later.length > 0 && <p className="muted">{later.length} more after these two weeks.</p>}
    </Card>
  );
}

function Customers({ b, update }) {
  const [q, setQ] = useState('');
  const rows = b.customers.filter((c) => (c.name + c.phone).toLowerCase().includes(q.toLowerCase()));
  const set = (id, patch) => update((biz) => ({ customers: biz.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  return (
    <Card title="Customer records">
      <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" aria-label="Search customers" />
      {rows.length === 0 && <Empty>No matching customers.</Empty>}
      {rows.map((c) => (
        <div className="record" key={c.id}>
          <div><strong>{c.name}</strong><small>{c.phone} · {c.service}</small></div>
          <Chip>{c.status}</Chip>
          <input value={c.notes} onChange={(e) => set(c.id, { notes: e.target.value })} placeholder="Add a note" aria-label={`Note for ${c.name}`} />
        </div>
      ))}
    </Card>
  );
}

function FollowUps({ b, update }) {
  const order = { Hot: 0, Warm: 1, Cool: 2 };
  const rows = b.customers.filter(L.needsFollowUp).sort((x, y) => order[L.priority(x)] - order[L.priority(y)]);
  const send = (list) => update((biz) => {
    const ids = new Set(list.map((c) => c.id));
    return {
      customers: biz.customers.map((c) => (ids.has(c.id) ? L.sendFollowUp(biz, c) : c)),
      log: list.reduce((log, c) => L.addLog({ log }, 'follow', `Follow-up sent to ${c.name}`), biz.log),
    };
  });
  const due = rows.filter((c) => c.due <= L.day(0) && c.status !== 'Needs callback');
  return (
    <Card title="Smart follow-up queue" action={due.length > 0 && <button className="primary" onClick={() => send(due)}><Send size={15} />Send all due ({due.length})</button>}>
      <p className="muted">Hot leads come first. Each lead gets up to two messages, {b.gap2} days apart, and stops on booking or STOP.</p>
      {rows.length === 0 && <Empty>No open leads.</Empty>}
      {rows.map((c) => (
        <div className="follow" key={c.id}>
          <div><strong>{c.name}</strong><Chip>{L.priority(c)}</Chip></div>
          <p>{c.status === 'Needs callback' ? 'Asked for a person. Call them back.' : L.followText(b, c)}</p>
          <div>
            <small>{c.due <= L.day(0) ? 'Due today' : `Due ${L.niceDate(c.due)}`}</small>
            {c.status === 'Needs callback'
              ? <button onClick={() => update((biz) => ({ customers: biz.customers.map((x) => (x.id === c.id ? { ...x, status: 'Closed' } : x)) }))}>Mark as called</button>
              : <button onClick={() => send([c])}>{c.due <= L.day(0) ? 'Send' : 'Send early'}</button>}
          </div>
        </div>
      ))}
    </Card>
  );
}

function SettingsPage({ b, update }) {
  const [draft, setDraft] = useState(b);
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => { setDraft({ ...draft, [k]: e.target.value }); setMsg(''); };
  const save = (e) => {
    e.preventDefault();
    const open = Number(draft.open), close = Number(draft.close);
    if (!(open >= 0 && close <= 24 && open < close)) return setMsg('Closing hour must be after opening hour (0 to 24).');
    if (!draft.days.length || !L.services(draft).length) return setMsg('Pick at least one open day and one service.');
    const keys = ['name', 'phone', 'services', 'price', 'greet', 'textback', 'follow1', 'follow2', 'days'];
    update({ ...Object.fromEntries(keys.map((k) => [k, draft[k]])), open, close, gap1: Number(draft.gap1) || 1, gap2: Number(draft.gap2) || 3 });
    setMsg('Saved');
  };
  const field = (k, label, props) => <label key={k}>{label}<input value={draft[k]} onChange={set(k)} required {...props} /></label>;
  return (
    <form onSubmit={save}>
      <Card title="Business">
        <div className="fields">{field('name', 'Name')}{field('phone', 'Phone number')}{field('services', 'Services, separated by commas')}{field('price', 'Price answer')}{field('open', 'Opening hour (24h)', { type: 'number', min: 0, max: 23 })}{field('close', 'Closing hour (24h)', { type: 'number', min: 1, max: 24 })}</div>
        <div className="row">{L.WEEK.map((d, i) => (
          <button type="button" key={d} className="pill" aria-pressed={draft.days.includes(i)} onClick={() => setDraft({ ...draft, days: draft.days.includes(i) ? draft.days.filter((x) => x !== i) : [...draft.days, i].sort() })}>{d}</button>
        ))}</div>
      </Card>
      <Card title="Messages">
        <div className="fields one">{field('greet', 'Call greeting')}{field('textback', 'Missed-call text')}{field('follow1', 'First follow-up ({name}, {service})')}{field('follow2', 'Second follow-up')}</div>
        <div className="fields">{field('gap2', 'Days between follow-ups', { type: 'number', min: 1, max: 30 })}</div>
      </Card>
      <div className="row"><button className="primary">Save settings</button><span role="status" className="muted">{msg}</span></div>
    </form>
  );
}

function Clients({ state, setState, go }) {
  const [f, setF] = useState({ name: '', industry: 'Dental', open: 9, close: 17 });
  const [err, setErr] = useState('');
  const add = (e) => {
    e.preventDefault();
    const open = Number(f.open), close = Number(f.close), name = f.name.trim();
    if (!name || !(open >= 0 && close <= 24 && open < close)) return setErr('Enter a name, and a closing hour after the opening hour.');
    const biz = L.makeBusiness({ name, industry: f.industry, open, close, phone: `(404) 555-01${L.pad(20 + state.list.length)}` });
    setState((s) => ({ list: [...s.list, biz], cur: biz.id }));
    go('overview');
  };
  const reset = () => { setState(L.seed()); go('overview'); };
  const [armed, setArmed] = useState(false);
  return (<>
    <form onSubmit={add}>
      <Card title="Onboard a client in one step">
        <div className="fields">
          <label>Business name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          <label>Industry template<select value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })}>{Object.keys(L.TEMPLATES).map((k) => <option key={k}>{k}</option>)}</select></label>
          <label>Opening hour (24h)<input type="number" min="0" max="23" value={f.open} onChange={(e) => setF({ ...f, open: e.target.value })} /></label>
          <label>Closing hour (24h)<input type="number" min="1" max="24" value={f.close} onChange={(e) => setF({ ...f, close: e.target.value })} /></label>
        </div>
        <button className="primary"><Plus size={16} />Create business</button>
        {err && <p className="muted" role="alert">{err}</p>}
      </Card>
    </form>
    <Card title={`Your businesses (${state.list.length})`}>
      {state.list.map((x) => <div className="item" key={x.id}><i><Building2 size={16} /></i><div><strong>{x.name}</strong><small>{x.industry} · {x.phone}</small></div><button onClick={() => go('settings', x.id)}>Settings</button></div>)}
      <button onClick={() => (armed ? reset() : setArmed(true))}><RotateCcw size={15} />{armed ? 'Click again to erase everything' : 'Reset demo data'}</button>
    </Card>
  </>);
}

function Costs({ state }) {
  const [min, setMin] = useState(300);
  const [sms, setSms] = useState(500);
  const n = state.list.length;
  const m = Math.max(0, min), t = Math.max(0, sms);
  const rows = [
    ['AI voice minutes', m * 0.09, m * 0.15],
    ['Text messages and carrier fees', t * 0.0123, t * 0.0123],
    ['Phone number', 1.15, 1.15],
    ['Texting campaign fee', 1.5, 10],
    [`Share of hosting and database ($45 across ${n})`, 45 / n, 45 / n],
  ];
  const lo = rows.reduce((a, r) => a + r[1], 0), hi = rows.reduce((a, r) => a + r[2], 0);
  const money = (a, z) => (a.toFixed(2) === z.toFixed(2) ? `$${a.toFixed(2)}` : `$${a.toFixed(2)} to $${z.toFixed(2)}`);
  return (
    <Card title="Estimated monthly operating cost when live">
      <div className="fields">
        <label>Call minutes per client per month<input type="number" min="0" value={min} onChange={(e) => setMin(Number(e.target.value))} /></label>
        <label>Texts per client per month<input type="number" min="0" value={sms} onChange={(e) => setSms(Number(e.target.value))} /></label>
      </div>
      <p className="big">${Math.round(lo)} to ${Math.round(hi)}<small> per client, per month</small></p>
      {rows.map(([label, a, z]) => <div className="item" key={label}><div>{label}</div><span>{money(a, z)}</span></div>)}
      <p><strong>${Math.round(lo * n)} to ${Math.round(hi * n)}</strong> per month for all {n} businesses.</p>
      <p className="muted">Excludes one-time texting registration, AI text generation for follow-ups, domain and support time. Prices checked December 2026 and can change.</p>
    </Card>
  );
}
