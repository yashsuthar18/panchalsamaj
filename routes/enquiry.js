// Contact and Matrimonial forms: saves the enquiry for Admin → Enquiries.
import express, { Router } from 'express';
import * as store from '../utils/store.js';
import { sameOrigin } from '../utils/auth.js';

export const enquiry = Router();

// At most 5 enquiries per hour from one connection, and 200 per day in total, so the form cannot be flooded.
const HOUR = 3600000;
let recent = [];
const tooMany = ip => {
  const now = Date.now();
  recent = recent.filter(e => now - e.at < 24 * HOUR);
  return recent.length >= 200 || recent.filter(e => e.ip === ip && now - e.at < HOUR).length >= 5;
};

// Form id → page it is on (used when JavaScript is off).
const PAGES = { enquiry: '/contact', 'biodata-form': '/matrimonial' };

enquiry.post('/', express.urlencoded({ extended: false, limit: '20kb' }), sameOrigin, (req, res) => {
  const body = req.body || {};
  const formId = Object.hasOwn(PAGES, body.form) ? body.form : 'enquiry';
  const reply = (status, message) => {
    if (req.accepts(['html', 'json']) === 'json') return res.status(status).json({ ok: status === 200, message });
    res.redirect(303, `${PAGES[formId]}?${status === 200 ? 'sent' : 'failed'}=1#${formId}`);
  };
  const thanks = 'Thank you! Your message has reached the samaj office. (આભાર! આપનો સંદેશ સમાજ કાર્યાલયને મળી ગયો છે.)';
  // "website" is a hidden field that only spam robots fill in.
  if (body.website) return reply(200, thanks);
  if (tooMany(req.ip)) return reply(429, 'Too many messages. Please try again after some time. (થોડી વાર પછી ફરી પ્રયત્ન કરો.)');
  try {
    store.addEnquiry(body);
  } catch (error) {
    return reply(400, error.message);
  }
  recent.push({ ip: req.ip, at: Date.now() });
  reply(200, thanks);
});
