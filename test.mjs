import assert from 'node:assert';
import * as L from './src/logic.js';

const b = L.seed().list[0];
let chat = L.newChat(b, 'call'), r;
for (const m of ['Book a visit', 'Cleaning']) { r = L.respond(b, chat, m); chat = r.chat; }
r = L.respond(b, chat, chat.options[0]); chat = r.chat;
r = L.respond(b, chat, 'Sam');
assert.equal(r.booking.name, 'Sam');
assert.equal(r.booking.service, 'Cleaning');
const taken = { ...b, appts: [...b.appts, r.booking] };
assert(!L.openSlots(taken).some((s) => s.date === r.booking.date && s.h === r.booking.h), 'no double booking');
assert.equal(L.respond(b, L.newChat(b, 'sms'), 'STOP').optOut, true);
assert.equal(L.respond(b, L.newChat(b, 'call'), 'I want a person').lead.status, 'Needs callback');
const lead = { step: 0, status: 'New lead' };
assert.equal(L.sendFollowUp(b, L.sendFollowUp(b, lead)).status, 'Closed');
console.log('All tests passed');
