// Loads every template pack so its forms register with web/forms.js.
// Import this module once wherever the full template list is needed.
import {patentForms} from './forms-patent.js';
import {markForms} from './forms-marks.js';
import {dealForms} from './forms-deals.js';
import {disputeForms} from './forms-disputes.js';
import {europeForms} from './forms-europe.js';

export const packCount = patentForms.length + markForms.length + dealForms.length + disputeForms.length + europeForms.length;
