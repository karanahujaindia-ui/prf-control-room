// PRF department + sub-area taxonomy.
// Edit this list any time — it drives the dropdowns across the app.
export const DEPARTMENTS = [
  {
    key: 'rm_processing',
    label: 'RM Processing',
    subAreas: ['Annealing', 'Pickling', 'Phosphating', 'Wire Drawing']
  },
  {
    key: 'forging',
    label: 'Forging',
    subAreas: ['Hot Forging', 'Header', 'Trimming']
  },
  {
    key: 'heat_treatment',
    label: 'Heat Treatment',
    subAreas: ['Hardening', 'Tempering', 'Furnace']
  },
  {
    key: 'rolling',
    label: 'Rolling',
    subAreas: ['Thread Rolling', 'Point Rolling']
  },
  {
    key: 'cnc_machining',
    label: 'CNC Machining',
    subAreas: ['Turning', 'Drilling', 'Tapping']
  },
  {
    key: 'quality',
    label: 'Quality',
    subAreas: ['Incoming Inspection', 'In-process', 'Final Inspection', 'Lab']
  },
  {
    key: 'utilities',
    label: 'Utilities',
    subAreas: ['Compressor', 'Boiler', 'DG Set', 'Electrical']
  },
  {
    key: 'stores',
    label: 'Stores',
    subAreas: []
  },
  {
    key: 'other',
    label: 'Other',
    subAreas: []
  }
]

export const PRIORITIES = [
  { key: 'low', label: 'Low', slaMinutes: 24 * 60 },
  { key: 'medium', label: 'Medium', slaMinutes: 8 * 60 },
  { key: 'high', label: 'High', slaMinutes: 2 * 60 },
  { key: 'critical', label: 'Critical — line down', slaMinutes: 30 }
]

export function defaultSlaFor(priorityKey) {
  const p = PRIORITIES.find((p) => p.key === priorityKey)
  return p ? p.slaMinutes : 240
}
