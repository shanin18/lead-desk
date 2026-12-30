// Pure business logic. Swap these for server calls when you add a real backend.
export const pad = (n) => String(n).padStart(2, '0');
export const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const niceDate = (s) => new Date(s + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
export const niceTime = (h) => `${h % 12 || 12}:00 ${h % 24 < 12 ? 'AM' : 'PM'}`;
export const services = (b) => b.services.split(',').map((s) => s.trim()).filter(Boolean);
export const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const uid = () => Math.random().toString(36).slice(2, 9);

export const TEMPLATES = {
  Dental: { services: 'Cleaning, Checkup, Whitening', price: 'A cleaning starts at $90.' },
  HVAC: { services: 'AC repair, Furnace service, Estimate', price: 'A service visit is $79.' },
  Salon: { services: 'Haircut, Color, Styling', price: 'Haircuts start at $35.' },
  Other: { services: 'Consultation', price: 'A team member will confirm the price.' },
};

export function makeBusiness({ name, industry = 'Other', phone, open = 9, close = 17, days = [1, 2, 3, 4, 5, 6], ...rest }) {
  return {
    id: uid(), name, industry, phone, open, close, days, ...TEMPLATES[industry],
    greet: `Hi, thanks for calling ${name}! How can I help you today?`,
    textback: `Sorry we missed your call! This is ${name}. Reply BOOK to pick a time, or STOP to opt out.`,
    follow1: `Hi {name}, this is ${name}. Would you still like to book your {service}? Reply BOOK.`,
    follow2: `Hi {name}, we still have openings this week. Reply BOOK to grab one, or STOP to opt out.`,
    gap1: 1, gap2: 3, customers: [], appts: [], log: [], ...rest,
  };
}

export function seed() {
  const a = makeBusiness({ name: 'Bright Smile Dental', industry: 'Dental', phone: '(202) 555-0114' });
  const b = makeBusiness({ name: 'CoolAir HVAC', industry: 'HVAC', phone: '(303) 555-0162', open: 8, close: 18 });
  const c = (name, phone, status, service = 'visit', extra = {}) => ({ id: uid(), name, phone, status, service, step: 0, due: day(0), notes: '', ...extra });
  a.customers = [c('Maria Lopez', '(202) 555-0131', 'Booked', 'Cleaning'), c('James Carter', '(202) 555-0177', 'New lead', 'Whitening'), c('Priya Shah', '(202) 555-0145', 'Contacted', 'Checkup', { step: 1, due: day(2) })];
  a.appts = [{ id: uid(), date: day(1), h: 10, customer: a.customers[0].id, name: 'Maria Lopez', service: 'Cleaning' }];
  a.log = [{ id: uid(), kind: 'call', text: 'AI answered Maria Lopez and booked a cleaning', at: Date.now() - 3600e3 }];
  b.customers = [c('Dana White', '(303) 555-0119', 'New lead', 'AC repair')];
  b.log = [{ id: uid(), kind: 'sms', text: 'Missed call from Dana White, text-back sent', at: Date.now() - 7200e3 }];
  return { list: [a, b], cur: a.id };
}

export function openSlots(b, count = 4) {
  const out = [];
  for (let d = 1; d <= 21 && out.length < count; d++) {
    const date = day(d);
    if (!b.days.includes(new Date(date + 'T12:00').getDay())) continue;
    let today = 0; // at most two offers per day, so callers see a spread
    for (let h = b.open; h < b.close && out.length < count && today < 2; h++) {
      if (!b.appts.some((a) => a.date === date && a.h === h)) { out.push({ date, h }); today++; h += 2; }
    }
  }
  return out;
}

export const slotLabel = (s) => `${niceDate(s.date)}, ${niceTime(s.h)}`;

export function newChat(b, type) {
  return { type, step: 'open', msgs: [{ who: 'ai', text: type === 'call' ? b.greet : b.textback }], options: ['Book a visit', 'Prices', 'Opening hours'], phone: `${b.phone.slice(0, 6)}555-01${pad(Math.floor(Math.random() * 100))}` };
}

const hoursText = (b) => `We're open ${b.days.map((d) => WEEK[d]).join(', ')}, ${niceTime(b.open)} to ${niceTime(b.close)}.`;

// Returns { chat, booking?, lead?, optOut? } without mutating its inputs.
export function respond(b, chat, input) {
  const text = input.trim();
  const l = text.toLowerCase();
  const next = { ...chat, msgs: [...chat.msgs, { who: 'me', text }], options: [] };
  const say = (t, options = []) => { next.msgs.push({ who: 'ai', text: t }); next.options = options; return { chat: next }; };

  if (/^(stop|unsubscribe)$/.test(l)) { next.step = 'done'; return { ...say("You've been opted out and won't get more messages."), optOut: true }; }
  if (chat.step === 'done') return say('That conversation is finished. Start a new one to try again.');
  if (/\b(human|person|agent|staff|emergency)\b/.test(l)) { next.step = 'done'; return { ...say("Of course. I've flagged this for a team member to call you back. If this is an emergency, please call 911."), lead: { name: 'Caller ' + chat.phone.slice(-4), status: 'Needs callback' } }; }

  if (chat.step === 'open') {
    if (/price|cost|how much/.test(l)) return say(`${b.price} Would you like to book?`, ['Book a visit']);
    if (/hour|open|close/.test(l)) return say(`${hoursText(b)} Would you like to book?`, ['Book a visit']);
    const direct = services(b).find((s) => l.includes(s.toLowerCase()));
    if (!direct && !/book|appoint|visit|schedule|yes/.test(l)) return say('I can book a visit, answer questions about prices and hours, or get a person to call you.', ['Book a visit', 'Prices', 'Opening hours', 'Talk to a person']);
    next.step = 'service';
    if (!direct) return say("Sure, I'd be happy to help. What do you need?", services(b));
  }
  if (next.step === 'service') {
    const s = services(b).find((x) => l.includes(x.toLowerCase()));
    if (!s) return say('Which of these do you need?', services(b));
    next.service = s;
    next.slots = openSlots(b);
    if (!next.slots.length) { next.step = 'done'; return { ...say("We're fully booked for now. A team member will call you back."), lead: { name: 'Caller ' + chat.phone.slice(-4), status: 'Needs callback', service: s } }; }
    next.step = 'time';
    return say("Okay, let me check. I've got a few openings. Which one works for you?", next.slots.map(slotLabel));
  }
  if (next.step === 'time') {
    const slot = next.slots.find((s) => slotLabel(s).toLowerCase() === l);
    if (!slot) return say('Please choose one of these times.', next.slots.map(slotLabel));
    next.slot = slot; next.step = 'name';
    return say("Perfect. And what's your name?");
  }
  // name step
  if (b.appts.some((a) => a.date === next.slot.date && a.h === next.slot.h)) {
    next.slots = openSlots(b); next.step = 'time';
    return say('Sorry, that time was just taken. Here are some others.', next.slots.map(slotLabel));
  }
  next.step = 'done';
  return { ...say(`Thanks, ${text}! You're all set for ${next.service} on ${niceDate(next.slot.date)} at ${niceTime(next.slot.h)}. We'll text you a confirmation.`), booking: { name: text, service: next.service, ...next.slot } };
}

export function upsertCustomer(b, data) {
  const found = b.customers.find((c) => c.phone === data.phone);
  const customer = found ? { ...found, ...data } : { id: uid(), service: 'visit', step: 0, due: day(0), notes: '', ...data };
  return { customer, customers: found ? b.customers.map((c) => (c.id === found.id ? customer : c)) : [customer, ...b.customers] };
}

export const addLog = (b, kind, text) => [{ id: uid(), kind, text, at: Date.now() }, ...b.log].slice(0, 50);
export const newId = uid;

// Follow-up priority: who to contact first.
export function priority(c) {
  if (c.status === 'Needs callback') return 'Hot';
  if (c.status === 'New lead' || c.status === 'Cancelled') return 'Warm';
  return 'Cool';
}
export const needsFollowUp = (c) => !['Booked', 'Opted out', 'Closed'].includes(c.status);
export const followText = (b, c) => (c.step === 0 ? b.follow1 : b.follow2).split('{name}').join(c.name.split(' ')[0]).split('{service}').join(c.service || 'visit');
export function sendFollowUp(b, c) {
  const step = c.step + 1;
  return { ...c, step, status: step >= 2 ? 'Closed' : 'Contacted', due: day(step === 1 ? b.gap2 : b.gap1) };
}
