export const PEOPLE = {
  ferris: { name: 'Ferris Lumb', job: 'Former fragrance consultant' },
  pip: { name: 'Dr Pip Arana', job: 'Soil scientist' },
  okafor: { name: 'Ms Adaeze Okafor', job: 'Bank manager' },
  trevor: { name: 'Trevor Limb', job: 'Sells lime' },
} as const;
export type Person = keyof typeof PEOPLE;
