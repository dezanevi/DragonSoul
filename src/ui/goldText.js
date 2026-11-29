// Částka zlata slovem (bez zkratky „zl“): „1 zlatý“, jinak „N zlata“ – stejně jako ostatní texty hry.
import { tr } from '../i18n/lang.js';

export const goldText = (amount) => `${amount} ${tr(Math.abs(Number(amount)) === 1 ? 'zlatý' : 'zlata')}`;
