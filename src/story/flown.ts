/** What the screens add to the words of the fourth orchard, where truffle is flown out. They come into the game with those: see `apart.ts`. */
export const FLOWN = {
  goal: '{kg} kg flown out, over all winters together, and the loan paid back.',
  /** The end of a harvest, before it is sold. */
  end: { name: 'End the harvest', hint: 'End the harvest now, or End season does it for you.', flies: 'It flies. {money}, with the flight and the washing paid, and it counts.', costs: 'It flies, and that costs you {money}. It counts all the same.', stays: 'It is not worth a flight, and is sold at home: {money}, with the washing paid. That does not count towards the goal.', over: 'After this there are no more hunts this winter.',
    /** Where the box flies only for the promise. */ spares: 'Sold at home, the broken promise would cost you {money} more.', short: 'You are {kg} kg short of your promise to the restaurants. That costs {fine}, and some of your good name.', /** The same on the evening after. */ broken: 'The broken promise cost {fine}, and some of your good name.',
    /** After what is sold beside the box. */ beside: 'It brings {money}, with the washing paid.', loses: 'After the washing, it costs you {money}.' },
  /** What a box did, for whoever cannot see its picture. */
  gone: { flew: 'The box has flown', home: 'The box was sold at home' },
  bank: 'They pay the full price, other buyers abroad {rest}%. Each kilo you miss costs {fine}%.',
  autumn: { line: 'The restaurants are signing for winter. How much will you promise?', more: 'They pay the full price, and take it from the first boxes that fly. Other buyers abroad pay {rest}%. If you come up short, you pay for what is missing. Nothing sold at home counts.' },
  cleared: { line: 'You have flown your {goal} kg. Now clear the loan: {loan}.', more: 'Pay it back at the Bank as soon as you can spare it.' },
  halfway: { line: '{kg} kg have flown. {left} kg to go.', more: 'Every winter counts towards it, and only what flies. The loan has to be cleared as well.' },
  forest: { more: 'It is among the jobs of the Ground, this spring only: {strip}.', ready: 'It lasts until autumn. Whatever comes, less of it will burn.' },
  best: 'Best winter, flown', soFar: 'Best winter so far, flown, {kg} kg', nothing: 'Nothing flown yet', put: 'Put it in the box', all: 'Flown in all', winter: 'Flown', strip: 'Done',
} as const;
