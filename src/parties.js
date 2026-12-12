'use strict';
// Customers and suppliers. A plain list you can keep in a JSON file.
// Pure functions: each one returns a new list and never changes the one you passed in.

const { TacirError, text } = require('./errors');

const TYPES = { customer: 'C', supplier: 'S' };
const FIELDS = ['name', 'address', 'country', 'taxId', 'phone', 'email', 'contact', 'notes'];
const key = v => text(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function nextId(list, type) {
  const prefix = TYPES[type];
  const max = list.filter(p => p.type === type).reduce((m, p) => Math.max(m, Number(String(p.id).slice(2)) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
}

// party: { type: 'customer' | 'supplier', name, address?, country?, taxId?, phone?, email?, contact?, notes? }
function addParty(list, party) {
  list = list || [];
  party = party || {};
  if (!TYPES[party.type]) throw new TacirError('PARTY_TYPE_INVALID', 'Type must be "customer" or "supplier".');
  if (!text(party.name)) throw new TacirError('PARTY_NAME_MISSING', 'Name is missing.');
  if (party.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(text(party.email))) throw new TacirError('PARTY_EMAIL_INVALID', `"${party.email}" is not an email address.`);
  if (list.some(p => p.type === party.type && key(p.name) === key(party.name))) {
    throw new TacirError('PARTY_DUPLICATE', `A ${party.type} named "${text(party.name)}" already exists.`);
  }
  const saved = { id: nextId(list, party.type), type: party.type };
  for (const f of FIELDS) if (text(party[f])) saved[f] = text(party[f]);
  return { list: [...list, saved], party: saved };
}

function updateParty(list, id, changes) {
  const i = (list || []).findIndex(p => p.id === id);
  if (i < 0) throw new TacirError('PARTY_NOT_FOUND', `No party with id ${id}.`);
  const next = { ...list[i] };
  for (const f of FIELDS) {
    if (!(f in (changes || {}))) continue;
    if (text(changes[f])) next[f] = text(changes[f]); else delete next[f];
  }
  if (!next.name) throw new TacirError('PARTY_NAME_MISSING', 'Name is missing.');
  if (list.some((p, j) => j !== i && p.type === next.type && key(p.name) === key(next.name))) {
    throw new TacirError('PARTY_DUPLICATE', `A ${next.type} named "${next.name}" already exists.`);
  }
  const copy = list.slice();
  copy[i] = next;
  return { list: copy, party: next };
}

// Finds by id, or by words in the name. Returns every match; the caller decides what to do with more than one.
function findParties(list, query, type) {
  const q = key(query);
  return (list || []).filter(p => (!type || p.type === type) && (!q || p.id.toLowerCase() === text(query).toLowerCase() || key(p.name).includes(q)));
}

// Exactly one match or an error. Use this before putting a party on a document.
function getParty(list, query, type) {
  const found = findParties(list, query, type);
  if (!found.length) throw new TacirError('PARTY_NOT_FOUND', `No ${type || 'party'} matches "${query}".`);
  if (found.length > 1) throw new TacirError('PARTY_AMBIGUOUS', `"${query}" matches ${found.length} records: ${found.map(p => p.id).join(', ')}.`);
  return found[0];
}

module.exports = { addParty, updateParty, findParties, getParty };
