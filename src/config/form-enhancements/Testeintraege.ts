// Auto-generated. Per-entity form-enhancements config for "Testeinträge".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["titel", "status", {"row": ["kategorie", "prioritaet"], "cols": "1fr 1fr"}, "termin", {"row": ["tester_vorname", "tester_nachname"]}, "tester_email", "wiederholung_noetig", "beschreibung", "ergebnis"],
  defaults: {
    'status': { kind: 'lookup', key: 'offen', label: 'Offen' },
    'termin': { kind: 'today', withTime: true },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
