'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { addParty, updateParty, findParties, getParty } = require('../src');

const code = fn => { try { fn(); } catch (e) { return e.code; } return null; };

test('customers and suppliers get their own id series', () => {
  let { list, party } = addParty([], { type: 'customer', name: 'Sample Fabrication Co.', country: 'Demoland' });
  assert.equal(party.id, 'C-0001');
  ({ list, party } = addParty(list, { type: 'supplier', name: 'Example Mill Ltd.' }));
  assert.equal(party.id, 'S-0001');
  ({ list, party } = addParty(list, { type: 'customer', name: 'Demo Kitchenware Inc.' }));
  assert.equal(party.id, 'C-0002');
});

test('the same name twice is refused, whatever the spelling of spaces and dots', () => {
  const { list } = addParty([], { type: 'customer', name: 'Sample Fabrication Co.' });
  assert.equal(code(() => addParty(list, { type: 'customer', name: ' sample  fabrication co ' })), 'PARTY_DUPLICATE');
  assert.equal(addParty(list, { type: 'supplier', name: 'Sample Fabrication Co.' }).party.id, 'S-0001');
});

test('getParty wants exactly one match', () => {
  let { list } = addParty([], { type: 'customer', name: 'Sample Fabrication Co.' });
  ({ list } = addParty(list, { type: 'customer', name: 'Sample Kitchenware Inc.' }));
  assert.equal(getParty(list, 'fabrication').id, 'C-0001');
  assert.equal(getParty(list, 'c-0002').name, 'Sample Kitchenware Inc.');
  assert.equal(code(() => getParty(list, 'sample')), 'PARTY_AMBIGUOUS');
  assert.equal(code(() => getParty(list, 'nobody')), 'PARTY_NOT_FOUND');
  assert.equal(findParties(list, 'sample', 'supplier').length, 0);
});

test('update changes fields, clears empty ones and never changes the input list', () => {
  const { list } = addParty([], { type: 'customer', name: 'Sample Fabrication Co.', phone: '000' });
  const r = updateParty(list, 'C-0001', { country: 'Demoland', phone: '' });
  assert.deepEqual(r.party, { id: 'C-0001', type: 'customer', name: 'Sample Fabrication Co.', country: 'Demoland' });
  assert.equal(list[0].phone, '000');
});

test('bad input is refused', () => {
  assert.equal(code(() => addParty([], { type: 'friend', name: 'x' })), 'PARTY_TYPE_INVALID');
  assert.equal(code(() => addParty([], { type: 'customer', name: ' ' })), 'PARTY_NAME_MISSING');
  assert.equal(code(() => addParty([], { type: 'customer', name: 'x', email: 'not-an-email' })), 'PARTY_EMAIL_INVALID');
});
