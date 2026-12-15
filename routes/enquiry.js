// Contact and Matrimonial forms: saves the enquiry for Admin → Enquiries.
import express, { Router } from 'express';
import * as store from '../utils/store.js';
import { sameOrigin } from '../utils/auth.js';
import { hit } from '../utils/storage.js';

export const enquiry = Router();

// At most 5 enquiries per hour from one connection, and 200 per day in total, so the form cannot be flooded.
const tooMany = async ip => (await hit(`enquiry:${ip}`, 3600)).count > 5
  || (await hit(`enquiry:${new Date().toISOString().slice(0, 10)}`, 86400)).count > 200;

// Form id → page it is on (used when JavaScript is off).
const PAGES = { enquiry: '/contact', 'biodata-form': '/matrimonial' };

enquiry.post('/', express.urlencoded({ extended: false, limit: '20kb' }), sameOrigin, async (req, res) => {
  const body = req.body || {};
  const formId = Object.hasOwn(PAGES, body.form) ? body.form : 'enquiry';
  const reply = (status, message) => {
    if (req.accepts(['html', 'json']) === 'json') return res.status(status).json({ ok: status === 200, message });
    res.redirect(303, `${PAGES[formId]}?${status === 200 ? 'sent' : 'failed'}=1#${formId}`);
  };
  const thanks = 'Thank you! Your message has reached the samaj office. (આભાર! આપનો સંદેશ સમાજ કાર્યાલયને મળી ગયો છે.)';
  // "website" is a hidden field that only spam robots fill in.
  if (body.website) return reply(200, thanks);
  try {
    const entry = store.readEnquiry(body);
    if (await tooMany(req.ip)) return reply(429, 'Too many messages. Please try again after some time. (થોડી વાર પછી ફરી પ્રયત્ન કરો.)');
    await store.addEnquiry(entry);
  } catch (error) {
    return reply(400, error.message);
  }
  reply(200, thanks);
});
