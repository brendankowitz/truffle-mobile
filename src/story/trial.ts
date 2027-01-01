/** What is said around a test game. Only whoever opens the game with `?test` ever sees it. */
export const TRIAL = {
  name: 'Test game', /** The way to the real one, and the button under what is said below. */ back: 'To the real game', close: 'Close',
  words: 'The words are: {words}.',
  place: 'There is no “{asked}”.',
  year: 'At {place} the year is 0 to {last}, not “{asked}”.', season: 'The season is spring, summer, autumn or winter, not “{asked}”.', money: 'The money is a whole number up to {most}, not “{asked}”.',
  alone: 'A year, a season and money need an orchard beside them, as in ?test=gisborne&year=5.',
  unmet: 'Nobody came as far as that, so this is a new orchard.',
} as const;
