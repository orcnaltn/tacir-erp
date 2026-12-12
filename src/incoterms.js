'use strict';
// The eleven Incoterms 2020 rules, as data. Used to check the delivery terms on a quote
// and to tell the person preparing it what the seller has to arrange and pay for.
// This is a plain-language summary for building documents, not legal advice.

const { TacirError } = require('./errors');

// seaOnly:        rule is meant for sea and inland waterway transport only
// sellerFreight:  seller pays main carriage to the named place
// sellerInsures:  seller must take out cargo insurance for the buyer
// sellerImport:   seller clears the goods for import and pays duties
// place:          what the named place after the code means
const RULES = {
  EXW: { name: 'Ex Works', seaOnly: false, sellerFreight: false, sellerInsures: false, sellerImport: false, place: 'place of delivery at the seller' },
  FCA: { name: 'Free Carrier', seaOnly: false, sellerFreight: false, sellerInsures: false, sellerImport: false, place: 'place of delivery to the carrier' },
  CPT: { name: 'Carriage Paid To', seaOnly: false, sellerFreight: true, sellerInsures: false, sellerImport: false, place: 'place of destination' },
  CIP: { name: 'Carriage and Insurance Paid To', seaOnly: false, sellerFreight: true, sellerInsures: true, sellerImport: false, place: 'place of destination' },
  DAP: { name: 'Delivered at Place', seaOnly: false, sellerFreight: true, sellerInsures: false, sellerImport: false, place: 'place of destination' },
  DPU: { name: 'Delivered at Place Unloaded', seaOnly: false, sellerFreight: true, sellerInsures: false, sellerImport: false, place: 'place of destination' },
  DDP: { name: 'Delivered Duty Paid', seaOnly: false, sellerFreight: true, sellerInsures: false, sellerImport: true, place: 'place of destination' },
  FAS: { name: 'Free Alongside Ship', seaOnly: true, sellerFreight: false, sellerInsures: false, sellerImport: false, place: 'port of shipment' },
  FOB: { name: 'Free On Board', seaOnly: true, sellerFreight: false, sellerInsures: false, sellerImport: false, place: 'port of shipment' },
  CFR: { name: 'Cost and Freight', seaOnly: true, sellerFreight: true, sellerInsures: false, sellerImport: false, place: 'port of destination' },
  CIF: { name: 'Cost, Insurance and Freight', seaOnly: true, sellerFreight: true, sellerInsures: true, sellerImport: false, place: 'port of destination' }
};

// "CIF Example Port" -> { code: 'CIF', place: 'Example Port', ...rule }
// An Incoterm without a named place is incomplete, so it is refused.
function parseIncoterm(value) {
  const m = /^\s*([A-Za-z]{3})\b[\s,:-]*(.*)$/.exec(String(value == null ? '' : value));
  const code = m ? m[1].toUpperCase() : '';
  const rule = RULES[code];
  if (!rule) throw new TacirError('INCOTERM_UNKNOWN', `"${value}" does not start with an Incoterms 2020 rule (${Object.keys(RULES).join(', ')}).`);
  const place = m[2].trim();
  if (!place) throw new TacirError('INCOTERM_PLACE_MISSING', `${code} needs a named place, for example "${code} ${rule.seaOnly ? 'Example Port' : 'Example City'}".`);
  return { code, place, name: rule.name, seaOnly: rule.seaOnly, sellerFreight: rule.sellerFreight, sellerInsures: rule.sellerInsures, sellerImport: rule.sellerImport, placeMeans: rule.place };
}

// A short checklist of what the seller has to arrange under this rule.
function sellerDuties(value) {
  const t = parseIncoterm(value);
  const duties = ['Export clearance'];
  if (t.code === 'EXW') duties[0] = 'Goods ready for pickup (export clearance is the buyer\'s job)';
  if (t.sellerFreight) duties.push(`Main carriage to ${t.place}`);
  if (t.sellerInsures) duties.push('Cargo insurance in the buyer\'s name');
  if (t.code === 'DPU') duties.push('Unloading at destination');
  if (t.sellerImport) duties.push('Import clearance, duties and taxes');
  return duties;
}

module.exports = { parseIncoterm, sellerDuties, INCOTERMS: Object.freeze(Object.keys(RULES)) };
