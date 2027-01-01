/** The words of the button that shows what has been dug and not sold. The long ones are for whoever hears the screen. */
export const BASKET = {
  holds: 'Basket, {weight}. Sell it or keep it',
  unripe: { short: 'None ripe', none: 'Basket, no ripe black truffle. Sell it or keep it' },
  /** Nothing unripe either, so all of it is another truffle. */
  wrong: { short: 'Wrong kind', none: 'Basket, none of it is black truffle. Sell it or keep it' },
  /** Where truffle is flown out. */
  box: { holds: 'Box, {kg} kg. End the harvest or wait', short: 'Box empty', none: 'The box is empty, and something lies beside it. End the harvest or wait' },
  /** At the top of the sheet, and the two ways on. The second line is only said where there are more hunts. */
  sheet: { top: 'Your basket', more: 'Keep it to hunt on. A sale ends this winter’s hunts.', keep: 'Keep it' },
} as const;
