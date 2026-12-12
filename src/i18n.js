'use strict';
// Words printed on documents. Add a language by adding one object here; every key must be present.
// The test suite checks that all languages have the same keys.

const LABELS = {
  en: {
    proforma: 'PROFORMA INVOICE', invoice: 'COMMERCIAL INVOICE', packingList: 'PACKING LIST',
    no: 'No', date: 'Date', validUntil: 'Valid until', reference: 'Reference',
    seller: 'Seller', buyer: 'Buyer', taxId: 'Tax ID', tel: 'Tel',
    description: 'Description', quantity: 'Quantity', unitPrice: 'Unit price', amount: 'Amount',
    subtotal: 'Subtotal', total: 'Total', terms: 'Terms', bank: 'Bank details', notes: 'Notes', shipment: 'Shipment',
    signature: 'Authorised signature',
    incoterm: 'Delivery terms', payment: 'Payment', delivery: 'Delivery time', origin: 'Origin', packing: 'Packing', tolerance: 'Quantity tolerance',
    beneficiary: 'Beneficiary', bankName: 'Bank', iban: 'IBAN', swift: 'SWIFT', currency: 'Currency',
    marks: 'Marks', packages: 'Packages', netWeight: 'Net weight (kg)', grossWeight: 'Gross weight (kg)', dimensions: 'Dimensions',
    vessel: 'Vessel / voyage', portOfLoading: 'Port of loading', portOfDischarge: 'Port of discharge', container: 'Container no', seal: 'Seal no', blNumber: 'B/L no'
  },
  tr: {
    proforma: 'PROFORMA FATURA', invoice: 'TİCARİ FATURA', packingList: 'ÇEKİ LİSTESİ',
    no: 'No', date: 'Tarih', validUntil: 'Geçerlilik', reference: 'Referans',
    seller: 'Satıcı', buyer: 'Alıcı', taxId: 'Vergi no', tel: 'Tel',
    description: 'Açıklama', quantity: 'Miktar', unitPrice: 'Birim fiyat', amount: 'Tutar',
    subtotal: 'Ara toplam', total: 'Toplam', terms: 'Şartlar', bank: 'Banka bilgileri', notes: 'Notlar', shipment: 'Sevkiyat',
    signature: 'Yetkili imza',
    incoterm: 'Teslim şekli', payment: 'Ödeme', delivery: 'Teslim süresi', origin: 'Menşe', packing: 'Ambalaj', tolerance: 'Miktar toleransı',
    beneficiary: 'Alıcı hesap', bankName: 'Banka', iban: 'IBAN', swift: 'SWIFT', currency: 'Para birimi',
    marks: 'Markalar', packages: 'Kap adedi', netWeight: 'Net ağırlık (kg)', grossWeight: 'Brüt ağırlık (kg)', dimensions: 'Ölçüler',
    vessel: 'Gemi / sefer', portOfLoading: 'Yükleme limanı', portOfDischarge: 'Boşaltma limanı', container: 'Konteyner no', seal: 'Mühür no', blNumber: 'Konşimento no'
  }
};

function labels(lang) {
  const l = LABELS[String(lang || 'en').toLowerCase()];
  if (!l) {
    const { TacirError } = require('./errors');
    throw new TacirError('LANGUAGE_UNKNOWN', `Language "${lang}" is not available. Available: ${Object.keys(LABELS).join(', ')}.`);
  }
  return l;
}

module.exports = { labels, LANGUAGES: Object.freeze(Object.keys(LABELS)), LABELS };
