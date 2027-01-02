/** The only way the game moves on: one command from the player at a time. There is no clock. */
import { fill, go, goAlone, sellsBeside, weigh } from './box';
import { CARDS, comesHome, deal, isCard, readRoots } from './cards';
import { isWhole } from './check';
import { BLOCKS, COSTS, CONTRACTS, FENCE, GROUND, IRRIGATION, isCompanion, KITCHEN, nameFor, JOBS, LABOUR, lastSeasonOf, LIFELINES, OFF_FARM, PLACES, PUPPY, SALE, seasonOf, STOCKS, STREET, TOUR, TREES_A_BLOCK, WATER, yearOf, type Companion, type Good, type JobId, type Lifeline, type Place, type Season, type Stock, type Thing, type Tree } from './content';
import { beetlesEnd, beetlesOpen, dug, hasLastWeek, setTrap, spoiledOn, weekGoesBy } from './beetles';
import { closeDay, hasDayLeft, leaveRest, morningsSince, openDay } from './rope';
import { foretellDanger, mend, prepare, strikes, surgeOf, surges } from './disaster';
import { findRate, NATURE, playWith, teach } from './dog';
import { answer, begin, canChoose, happens, isStory, LABELS } from './events';
import { cropOf, growGround, isRinged, note, phShare, readPh, showFlies, spread, isUntouched, tire } from './ground';
import { addBox, farmEnds, farmOpens, graze, settleOn, stock, stormBill, takeHoney } from './farm';
import { GRADES, type HuntResult } from './hunt';
import { sellBatch } from './kitchen';
import { closeYear, creditLeft, goalMet, saleOf, seasonCosts, sell, tourPays } from './money';
import { photograph, visits } from './photo';
import { huntsOf, softShare, storiesEnd, storiesOpen } from './stories';
import { between, book, clamp, roll, type Block, type GameState, type Offer, type Sky, type Way } from './state';
import { bid, callTanker, closeWater, leaveBare, openSpring, openSummer, spreadStraw, summerSky } from './water';
import { heed, wishesEnd, wishesOpen } from './wishes';

export type Command =
  | { readonly type: 'job'; readonly job: JobId; readonly blocks: readonly number[]; readonly tree?: Tree; readonly stock?: Stock }
  /** `who` is for a puppy alone, and Mudge when nobody is named. `called` is what it answers to, where that is not the name to start with. */
  | { readonly type: 'buy'; readonly what: 'fence' | 'water' | 'puppy' | 'pond'; readonly who?: Companion; readonly called?: string }
  /** Another name for the one that is there. It costs nothing. */
  | { readonly type: 'rename'; readonly called: string }
  /** Where water is bought: an offer in spring, a tanker in summer, and straw for blocks without either. */
  | { readonly type: 'bid'; readonly lots: number; readonly offer: Offer }
  | { readonly type: 'tanker' }
  | { readonly type: 'straw'; readonly blocks: readonly number[] }
  | { readonly type: 'work'; readonly what: 'offFarm' | 'tour' | 'play' }
  /** A lesson, and how well it went between 0 and 1. */
  | { readonly type: 'train'; readonly well: number }
  | { readonly type: 'borrow' | 'repay'; readonly amount: number }
  | { readonly type: 'repayFerris' }
  | { readonly type: 'sign'; readonly kg: number }
  | { readonly type: 'answer'; readonly choice: number }
  | { readonly type: 'guess'; readonly label: 'true' | 'tall' | 'inspired' }
  | { readonly type: 'goOn' }
  | { readonly type: 'harvest'; readonly way: Way; readonly block: number }
  /** What came of the morning in that block, or null when the dog and its handler were left to it. */
  | { readonly type: 'hunted'; readonly result: HuntResult | null }
  /** Whether the box is flown out now, or waits to be filled. */
  | { readonly type: 'fly'; readonly now: boolean }
  /** On a market day: sold at the offer, or at what the rope brings. With an empty basket it is the same, and the day goes by. */
  | { readonly type: 'rope'; readonly nod: boolean }
  /** Takes a trap from one block to another. `null` is beside the board. */
  | { readonly type: 'trap'; readonly from: number | null; readonly to: number | null }
  /** Lets a week go by with the traps where they are. */
  | { readonly type: 'week' }
  /** What is said once in a run about the money for the farm has been read. */
  | { readonly type: 'warned' }
  /** Gets ready for what is foretold. */
  | { readonly type: 'prepare' }
  /** Takes the whole basket to market, but for what the kitchen makes something of. Where it cannot, all of it is sold. Where truffle is flown out, the box goes before it, and behind the rope there is a last market day before it. */
  | { readonly type: 'sell'; readonly cook?: Good }
  /** The animal that is here is photographed, or lost: in which moment the step nearer was taken, and in which the picture. */
  | { readonly type: 'photo'; readonly nearer: number | null; readonly at: number | null }
  /** Puts something on one of the two places beside the orchard, in place of what is there, or clears it. */
  | { readonly type: 'place'; readonly at: number; readonly what: Thing | null }
  /** Room for the bees, when they are crowded. */
  | { readonly type: 'box' }
  /** The frames that are taken, and the rest stay with the bees. */
  | { readonly type: 'honey'; readonly take: readonly number[] }
  /** How many jars are kept for the winter. The others are sold. */
  | { readonly type: 'shelf'; readonly keep: number }
  /** Where the sheep go this spring. */
  | { readonly type: 'graze'; readonly blocks: readonly number[] }
  | { readonly type: 'end' }
  /** `who` is for the box by the road alone, as it is for a puppy. */
  | { readonly type: 'card'; readonly pick: number; readonly who?: Companion; readonly called?: string }
  | { readonly type: 'lifeline'; readonly way: Lifeline }
  | { readonly type: 'stay' | 'finish' };

/** Whether the next lime comes at half price, from a card or from Trevor. */
export const isLimeHalf = ({ perks, wishes }: GameState): boolean => perks.limeHalf || wishes.half;
export interface Bill { readonly labour: number; readonly cash: number }
/** What a job takes, for as many blocks. */
export function billOf(state: GameState, job: JobId, blocks: number, stock: Stock = 'certified'): Bill {
  const { reach, price } = JOBS[job], each = job === 'plant' ? STOCKS[stock].price * TREES_A_BLOCK * (state.perks.treesOff ? 0.85 : 1) : price * ((job === 'lime' || job === 'top') && isLimeHalf(state) ? 0.5 : 1);
  return { labour: Math.ceil(blocks / (job === 'plant' ? STOCKS[stock].reach : reach)), cash: Math.round(each * blocks) };
}
/** Whether a job can be done on a block at all, this season. */
export function fits(state: GameState, job: JobId, block: Block): boolean {
  const planted = block.tree !== null, season = seasonOf(state.season);
  switch (job) {
    case 'lime': return !planted && !block.limed && block.doses < GROUND.doses;
    case 'top': return planted && !block.limed && block.topped < GROUND.topUps;
    case 'plant': return !planted && season !== 'summer';
    case 'soil': return block.known.ph?.at !== state.season;
    case 'roots': return planted && block.known.roots?.at !== state.season;
    case 'tend': return planted && !block.tended;
    case 'traps': return planted && block.known.mating !== null && Math.abs(block.known.mating.value - 50) > 4;
    case 'clear': return planted;
  }
}
/** What a morning in one block takes, whoever goes looking. */
export const HUNT_LABOUR = 1;
type Lying = ReturnType<typeof cropOf>;
/** Whether there is anything to lift, of either truffle. */
const isThere = ({ black, rival }: Lying): boolean => black + rival > 0.004;
export const hasFruit = (state: GameState): boolean => seasonOf(state.season) === 'winter' && state.blocks.some((block) => isThere(cropOf(state, block)));
/** Whether anybody can still go looking in a block this winter. There may be nothing there. */
export const canHunt = (state: GameState, { id, tree }: Block): boolean => tree !== null && hasFruit(state) && !state.sold && !state.hunted.includes(id);
/** How many truffles lie in the rows of a block, by what is under it. */
export const truffleCount = (crop: Lying): number => (isThere(crop) ? Math.min(4, 1 + Math.floor(crop.black)) : 0);

function doJob(state: GameState, job: JobId, ids: readonly number[], tree: Tree, stock: Stock): void {
  const blocks = [...new Set(ids)].map((id) => state.blocks[id]).filter((block) => block !== undefined).filter((block) => fits(state, job, block)), bill = billOf(state, job, blocks.length, stock);
  if (blocks.length === 0 || bill.labour > state.labour || (bill.cash > 0 && bill.cash > state.cash)) return;
  state.labour -= bill.labour;
  book(state, { lime: 'Lime', top: 'Lime', plant: 'Trees', soil: 'Soil tests', roots: 'Root tests', tend: 'Tending', traps: 'Spores', clear: 'Clearing' }[job], -bill.cash);
  // One discount at a time: his next load waits while there is another.
  if ((job === 'lime' || job === 'top') && !state.perks.limeHalf) state.wishes.half = false;
  for (const block of blocks) {
    const at = state.season;
    if ((job === 'top' || job === 'tend' || job === 'traps') && isUntouched(block)) note(state, block, 'rescued', block.ph);
    if (job === 'lime') { block.ph += GROUND.heavy; spread(block, job, at); block.doses += 1; block.limed = true; }
    else if (job === 'top') { block.ph = Math.max(block.ph, Math.min(block.ph + GROUND.topUp, GROUND.cap)); spread(block, job, at); block.topped += 1; block.doses = Math.max(1, block.doses); block.limed = true; }
    else if (job === 'plant') {
      const { roots: [lo, hi], rival, mating, room } = STOCKS[stock];
      block.tree = tree; block.stock = stock; block.planted = at; block.roots = between(state, lo, hi); block.unsoured = block.roots; block.room = Math.min(95, block.roots + room); block.mating = 50 + between(state, -mating, mating); block.rival = roll(state) < rival ? between(state, 25, 60) : 0;
      block.hurt = 0; block.tired = 0; block.barren = 0; block.brule = false; block.notes = []; block.known.roots = null; block.known.rival = null; block.known.mating = null;
      note(state, block, 'planted', block.ph);
      if (block.rival > 0) note(state, block, 'rival', block.rival);
    } else if (job === 'soil') { if (block.doses > 0) heed(state, 'again'); block.known.ph = { value: readPh(block.ph), at, added: 0 }; block.known.water = { value: Math.round(block.water), at }; }
    else if (job === 'roots') readRoots(state, block.id);
    else if (job === 'tend') block.tended = true;
    else if (job === 'traps') { block.mating += Math.sign(50 - block.mating) * Math.min(10, Math.abs(50 - block.mating)); if (block.known.mating !== null) block.known.mating = { value: Math.round(block.mating), at }; }
    else uproot(block, at);
  }
  if (job === 'lime' || job === 'top') heed(state, 'lime', Math.min(5, state.blocks.filter(({ limed }) => limed).length));
  if (job === 'clear') leaveBare(state);
}
/** Takes out the trees, and what is known of them. What was found there this winter is still told until the winter is over. */
function uproot(block: Block, season: number): void { block.tree = null; block.stock = null; block.planted = null; block.roots = 0; block.unsoured = 0; block.room = 0; block.rival = 0; block.brule = false; block.flies = false; block.hurt = 0; block.tired = 0; block.barren = 0; if (block.last?.at !== season) block.last = null; block.known.roots = null; block.known.rival = null; block.known.mating = null; }

/** The weather of a season. In winter it is seen at once, and otherwise only when the season is over. */
function weather(state: GameState): Sky {
  const chance = roll(state), season = seasonOf(state.season);
  if (state.season === state.storm) return 'storm';
  // Nobody knows yet, and so nothing says it: see `endSeason`.
  if (season === 'summer' && state.water !== null) return 'fair';
  if (season === 'summer' && state.perks.forecast !== null) return state.perks.forecast;
  const skies: Place['weather'][Season] = PLACES[state.place].weather[season];
  return (skies.find(([, upTo]) => chance < upTo) ?? ['fair'])[0];
}

function endSeason(state: GameState): void {
  // What was found and not yet sold still goes to market.
  if (state.crop !== null) { if (hasLastDay(state)) return; market(state); if (state.phase !== 'work') return; }
  // One more move and one more week, for the next winter.
  if (hasLastWeek(state)) { state.phase = 'traps'; return; }
  const season = seasonOf(state.season);
  state.tale = [];
  // A winter without a basket brought nothing.
  if (season === 'winter' && !state.sold && (state.box?.winters.at(-1)?.year ?? -1) !== yearOf(state.season)) state.takings = 0;
  if (season === 'winter' && state.signed > 0) { state.tale.push(hasFruit(state) ? 'unharvested' : 'barren'); sell(state); }
  // Where water is bought, this is the moment at which a summer turns out as it does.
  if (season === 'summer' && state.water !== null) state.sky = summerSky(state.water.outlook, roll(state));
  if (season === 'summer') { state.dryYear = state.sky === 'dry'; state.perks.forecast = null; }
  if (state.season === state.storm) { state.tale.push('bigStorm'); book(state, 'Storm repairs', -stormBill(state, 5_000)); }
  else if (state.sky === 'storm') { state.tale.push('storm'); book(state, 'Storm repairs', -stormBill(state, 500)); }
  storiesEnd(state);
  const rings = state.blocks.filter(isRinged).length;
  farmEnds(state);
  growGround(state);
  closeWater(state);
  const after = state.tale.length;
  if (season === 'summer' && state.blocks.some(({ thirsty, tree }) => thirsty && tree !== null)) state.tale.push('thirst');
  const costs = seasonCosts(state);
  book(state, 'Upkeep', -costs.upkeep); book(state, 'Interest', -costs.interest); book(state, 'Biscuits', -costs.dog);
  if (season === 'summer' && state.irrigation) book(state, 'Pumping', -COSTS.pump);
  book(state, 'Hay off the headlands', COSTS.hay);
  strikes(state);
  if (season === 'winter') { mend(state); tire(state); beetlesEnd(state); }
  // Only now, as a fire or a gale takes the rings of the blocks that it hits, and those that came back under them are first seen once they bear again.
  if (state.blocks.filter(isRinged).length > rings) state.tale.splice(after, 0, rings === 0 ? 'firstRing' : 'rings');
  state.perks.noInterest = false;
  if (season === 'summer') state.perks.rain = 0;
  if (season === 'winter') state.perks.chef = false;
  state.perks.limeHalf = false; state.perks.treesOff = false; state.perks.labour = 0; state.perks.tours = Math.max(0, state.perks.tours - 1);
  wishesEnd(state);
  deal(state);
  state.phase = 'evening';
}

function nextSeason(state: GameState): void {
  if (seasonOf(state.season) === 'winter') {
    const lost = closeYear(state);
    const last = state.season >= lastSeasonOf(state.place);
    if (byYear(state) && !lost && !state.won && goalMet(state)) { state.won = true; if (!last) { state.phase = 'won'; return; } }
    // A Lifeline is for the seasons after it, so in the last winter nobody offers one.
    if (lost && state.lifeline === null && !last) { state.phase = 'lifeline'; return; }
    if (lost || last) { state.ending = state.won ? 'won' : lost && state.lifeline !== null ? 'fallow' : 'short'; state.phase = 'over'; return; }
  }
  open(state);
}
function open(state: GameState): void {
  const opens = seasonOf(state.season) === 'winter';
  for (const block of state.blocks) if (block.last !== null && (block.planted === null || block.last.at <= block.planted)) block.last = null;
  state.season += 1; state.news = []; state.phase = 'work'; state.labour = LABOUR + state.perks.labour; state.worked = 0; state.tours = 0; state.hunted = []; state.sold = false; state.start = null; state.ferris = null; state.luck = 1;
  if (state.dog !== null) { state.dog.lessons = 0; state.dog.played = false; }
  if (state.box !== null) Object.assign(state.box, { served: 0, gone: null });
  if (opens) { state.years.push({ year: yearOf(state.season), kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: state.cash }); for (const block of state.blocks) { block.topped = 0; block.tended = false; } openSpring(state); }
  foretellDanger(state);
  state.sky = weather(state);
  for (const block of state.blocks) block.flies = false;
  if (seasonOf(state.season) === 'summer') openSummer(state);
  if (seasonOf(state.season) === 'winter') {
    state.market = (1 - SALE.swing + 2 * SALE.swing * roll(state)) * (state.dryYear ? SALE.dryYear : 1);
    if (hasFruit(state)) {
      showFlies(state);
      // Ferris does not know that he has been looking at rings and flies.
      const best = [...state.blocks].sort((a, b) => cropOf(state, b).black - cropOf(state, a).black)[0];
      state.ferris = best !== undefined && roll(state) < 0.35 ? best.id : Math.floor(roll(state) * BLOCKS);
    }
  }
  if (seasonOf(state.season) === 'winter') beetlesOpen(state, surges(state), surgeOf(state.place)?.traps ?? 0);
  storiesOpen(state);
  const event = happens(state);
  if (event !== null) begin(state, event);
  farmOpens(state);
  visits(state);
  wishesOpen(state);
  askTraps(state);
}

function harvest(state: GameState, way: Way, id: number): void {
  const block = isWhole(id, 0, BLOCKS - 1) ? state.blocks[id] : undefined;
  if (block === undefined || !canHunt(state, block) || state.labour < HUNT_LABOUR || (way === 'mudge' && state.dog === null) || (way === 'hire' && state.cash < COSTS.hire)) return;
  state.labour -= HUNT_LABOUR;
  if (way === 'hire') book(state, 'Dog and handler', -COSTS.hire);
  state.start = id; state.hunted.push(id);
  // What the last winter brought no longer counts, where this one is sold in parts.
  if (state.crop === null && state.rope !== null) state.takings = 0;
  if (state.crop === null) state.crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way }; else state.crop.way = way;
  if (way === 'rake') hunted(state, null); else state.phase = 'hunt';
}
function hunted(state: GameState, result: HuntResult | null): void {
  const { crop } = state, year = state.years.at(-1), block = state.blocks[state.start ?? -1];
  if (crop === null || year === undefined || block === undefined || (result !== null && ![result.found, result.of, result.quality, result.small ?? 0].every((value) => Number.isFinite(value) && value >= 0))) return;
  const raked = crop.way === 'rake', went = raked ? 1 : result === null ? 0.92 : 0.72 + 0.36 * Math.min(1, result.found / Math.max(1, result.of)), rate = Math.min(0.98, findRate(state, crop.way) * went * state.luck);
  // Some of what the player's own companion finds never gets as far as the basket.
  const home = crop.way === 'mudge' && state.dog !== null ? 1 - NATURE[state.dog.name].eats : 1;
  const { black, rival } = cropOf(state, block), kg = black * rate * between(state, 0.88, 1.12);
  // The note of too much lime shows no number, so its value holds the kilograms that the lime cost, weighed as what was given is.
  if (black > 0 && block.ph > GROUND.most) {
    note(state, block, 'limed', 0);
    for (const kept of block.notes) if (kept.kind === 'limed') kept.value += kg / phShare(block.ph) - kg;
  }
  if (raked) { block.hurt = Math.min(0.8, block.hurt + 0.3); note(state, block, 'raked', 1); }
  // What beetles spoiled is the block's too, as the ground gave it.
  block.given += kg;
  const found = weigh(kg * (raked ? 0.45 : 0.95 * home)), soft = weigh(found * softShare(state)), bad = state.beetles === null ? 0 : spoiledOn(state, block.id), spoiled = weigh(found * bad), ripe = weigh(found - soft - spoiled), over = weigh(kg * (1 - bad) * (raked ? 0.1 : 0.05 * home));
  dug(state, block.id, ripe, spoiled);
  block.last = { at: state.season, kg: weigh(ripe + over), way: crop.way };
  const quality = raked ? 0.85 : result === null ? 0.95 : 0.4 + 0.6 * Math.min(result.quality, GRADES.extra);
  // The black truffle of a basket brings what that of each morning would by itself. No other truffle is paid by its grade.
  if (state.box !== null) fill(state, ripe, quality, soft);
  else crop.quality = crop.black + ripe > 0 ? (crop.quality * crop.black + quality * ripe) / (crop.black + ripe) : quality;
  if (state.box === null) { crop.black = weigh(crop.black + ripe); crop.small = weigh(crop.small + ripe * (raked ? KITCHEN.raked : Math.min(1, result?.small ?? KITCHEN.usual))); }
  crop.over = weigh(crop.over + over); crop.unripe = weigh(crop.unripe + (raked ? kg * (1 - bad) * 0.45 : 0)); crop.rival = weigh(crop.rival + rival * rate * home);
  // Winter truffle that was passed off lies among the black by now, so the year counts what each morning brings.
  year.kg = weigh(year.kg + ripe + over); state.bestKg = Math.max(state.bestKg, year.kg);
  if (result?.extra === true) heed(state, 'best');
  if (state.firstTruffle === null && ripe > 0) state.firstTruffle = state.season;
  state.phase = 'work';
  if (crop.rival > 0.12 && !state.seen.includes('wrong')) begin(state, 'wrong'); else afterMorning(state);
}
/** Whether there is somebody to go out with, and anywhere left to go. */
const hasMorning = (state: GameState): boolean => state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block));
function afterMorning(state: GameState): void { askBox(state); askRope(state); askTraps(state); }
/** Where traps stand, a week goes by before each morning. It is asked for as winter opens, and then after every morning that another can follow. */
function askTraps(state: GameState): void { if (state.beetles !== null && state.phase === 'work' && hasFruit(state) && !state.sold && state.beetles.week <= huntsOf(state).length && (state.beetles.week === 0 || hasMorning(state))) state.phase = 'traps'; }
/** Whether beetles have been in enough of it to show when it is dug. */
export const isTunnelled = (state: GameState, block: number): boolean => spoiledOn(state, block) >= 0.01;
/** How many of so many truffles, on the block that is being searched, show that beetles have been there. What is spoiled is weighed off the whole morning, so this only tells of it: about the same share of them, and one at least where it comes to a hundredth. */
export function tunnelledOf(state: GameState, of: number): number { const at = state.start ?? -1, share = spoiledOn(state, at); return !isTunnelled(state, at) ? 0 : Math.min(of, Math.max(1, Math.round(share * of))); }
/** Whether the week that is to go by is the last one of this winter. Nobody goes out any more after it, and the season ends. */
export const isLastWeek = (state: GameState): boolean => state.beetles !== null && state.beetles.week > 0 && (state.sold || !hasMorning(state) || state.beetles.week > huntsOf(state).length);
function week(state: GameState): void { const { beetles } = state; if (beetles === null) return; const last = isLastWeek(state); weekGoesBy(state); state.phase = 'work'; if (last) { beetles.last = true; endSeason(state); } }
/** A market day comes after every second morning, and after the last. */
function askRope(state: GameState): void {
  if (state.rope === null || state.phase !== 'work') return;
  const since = morningsSince(state), last = !hasMorning(state);
  if (since >= STREET.every || (last && since > 0)) if (!openDay(state, last)) dayIsOver(state, last);
}
/** Whoever ends the harvest with a morning's truffle in the basket has a market day before it. True where there is something to choose first. */
const hasLastDay = (state: GameState): boolean => hasDayLeft(state) && openDay(state, true);
/** After the last day the harvest is over. */
function dayIsOver(state: GameState, last: boolean): void { if (last) market(state); else checkGoal(state); }
/** After a morning. The question comes before anything else, and not at all where no other morning can follow. */
function askBox(state: GameState): void {
  if (state.box?.asks !== true) return;
  const labour = state.labour >= HUNT_LABOUR;
  if (labour && state.blocks.some((block) => canHunt(state, block))) { state.phase = 'box'; return; }
  goAlone(state, labour ? 'last' : 'labour');
  checkGoal(state);
}

/** Whether it is judged as a year closes, and then the next one opens after that. */
const byYear = ({ place }: GameState): boolean => PLACES[place].goal.kind === 'earned';
const checkGoal = (state: GameState): void => { if (!byYear(state) && !state.won && goalMet(state) && state.phase === 'work') { state.won = true; state.phase = 'won'; } };
function market(state: GameState, good: Good | null = null): void {
  goAlone(state, 'ended'); sellsBeside(state); leaveRest(state);
  const { money, lost } = saleOf(state, good); state.takings = (state.box === null && state.rope === null ? 0 : state.takings) + Math.max(0, money - lost); sell(state, good); state.sold = true;
  // The promise is over with the winter, and so is what was served of it.
  if (state.box !== null) state.box.served = 0;
  checkGoal(state);
}

export function apply(state: GameState, command: Command): void {
  const { phase } = state;
  switch (command.type) {
    case 'job': if (phase === 'work') doJob(state, command.job, command.blocks, command.tree ?? 'hazel', command.stock ?? 'certified'); return;
    case 'buy': {
      if (phase !== 'work') return;
      const { what, who = 'mudge' } = command, sold = what !== 'water' || PLACES[state.place].pipes, price = { fence: FENCE, water: IRRIGATION, puppy: PUPPY, pond: WATER.pond.cost }[what], has = { fence: state.fence, water: state.irrigation || state.water !== null, puppy: state.dog !== null, pond: state.water?.pond !== false }[what], labour = what === 'puppy' ? 0 : 1;
      if (!sold || has || (what === 'puppy' && !isCompanion(who)) || state.cash < price || state.labour < labour) return;
      state.labour -= labour;
      if (what === 'fence') { state.fence = true; book(state, 'Fence', -price); } else if (what === 'water') { state.irrigation = true; book(state, 'Irrigation', -price); } else if (what === 'pond') { if (state.water !== null) state.water.pond = true; book(state, 'Pond', -price); } else comesHome(state, price, who, command.called);
      return;
    }
    case 'rename': if (phase === 'work' && state.dog !== null) state.dog.called = nameFor(state.dog.name, command.called); return;
    case 'bid': if (phase === 'work') bid(state, command.lots, command.offer); return;
    case 'tanker': if (phase === 'work') callTanker(state); return;
    case 'straw': if (phase === 'work') spreadStraw(state, command.blocks); return;
    case 'work': {
      if (phase !== 'work' || state.labour < 1) return;
      if (command.what === 'offFarm' && state.worked < OFF_FARM.most) { state.worked += 1; book(state, 'Work in town', OFF_FARM.pays); }
      else if (command.what === 'tour' && state.tours < TOUR.most && state.firstTruffle !== null) { state.tours += 1; book(state, 'Tours', tourPays(state)); }
      else if (command.what === 'play' && state.dog !== null && !state.dog.played) playWith(state.dog);
      else return;
      state.labour -= 1;
      return;
    }
    case 'train': if (phase === 'work' && state.dog !== null && state.labour >= 1 && Number.isFinite(command.well)) { state.labour -= 1; teach(state.dog, clamp(command.well, 0, 1)); } return;
    case 'borrow': { if (phase !== 'work') return; const amount = Math.min(command.amount, creditLeft(state)), year = state.years.at(-1); if (amount > 0) { state.loan += amount; state.cash += amount; if (year !== undefined) year.borrowed += amount; } return; }
    case 'repay': {
      const amount = Math.min(command.amount, state.loan, state.cash), year = state.years.at(-1);
      // Not `amount <= 0`, which lets through an amount that is not a number.
      if (phase !== 'work' || !(amount > 0)) return;
      state.loan -= amount; state.cash -= amount;
      if (year !== undefined) year.repaid += amount;
      checkGoal(state);
      return;
    }
    case 'repayFerris': {
      const { owed } = state, year = state.years.at(-1);
      if (phase !== 'work' || owed <= 0 || state.cash < owed) return;
      state.cash -= owed; state.owed = 0;
      if (year !== undefined) year.repaid += owed;
      checkGoal(state);
      return;
    }
    case 'sign': if (phase === 'work' && state.rope === null && seasonOf(state.season) === 'autumn' && CONTRACTS.some((kg) => kg === command.kg)) state.signed = command.kg; return;
    case 'answer': {
      const { event } = state;
      if (phase !== 'event' || event?.step !== 'ask' || !canChoose(state, event.id, command.choice)) return;
      event.outcome = answer(state, command.choice); event.choice = command.choice; event.step = 'told';
      // Passing it off sells it as the real thing. Found out, it earns nothing, and it leaves the basket so that the market sheet shows only what is sold.
      // Where truffle is flown out it goes into the box and counts towards the goal once it has flown, unlike anywhere else: there the weight that counts is what flies, and the meter goes up by what the box says.
      if (event.id === 'wrong' && command.choice === 2 && state.crop !== null) { if (event.outcome !== 'caught') { if (state.box === null) state.crop.black = weigh(state.crop.black + state.crop.rival); else { state.box.kg = weigh(state.box.kg + state.crop.rival); state.box.asks = true; } } state.crop.rival = 0; }
      if (event.id === 'wrong' && command.choice === 1) { for (const block of state.blocks) if (block.rival > 20) uproot(block, state.season); leaveBare(state); }
      return;
    }
    case 'guess': {
      const { event } = state;
      if (phase !== 'event' || event?.step !== 'told') return;
      event.step = 'guessed'; event.right = LABELS[event.id] === command.label;
      // There are many of the smaller ones, and half a point each time would be worth more than all that they bring.
      if (event.right && !isStory(event.id)) state.reputation = Math.min(10, state.reputation + 0.5);
      return;
    }
    case 'goOn': if (phase === 'event' && state.event?.step === 'guessed') { state.event = null; state.phase = 'work'; afterMorning(state); } return;
    case 'harvest': if (phase === 'work') harvest(state, command.way, command.block); return;
    case 'hunted': if (phase === 'hunt') hunted(state, command.result); return;
    case 'fly': if (phase !== 'box' || state.box === null) return; state.phase = 'work'; if (command.now) { go(state, true, 'sent'); checkGoal(state); } else state.box.asks = false; return;
    case 'rope': { const last = state.rope?.today?.last; if (phase !== 'rope' || last === undefined) return; state.phase = 'work'; closeDay(state, command.nod); dayIsOver(state, last); return; }
    case 'trap': if (phase === 'traps' && state.beetles !== null && [command.from, command.to].every((id) => id === null || isWhole(id, 0, BLOCKS - 1))) setTrap(state.beetles, command.from, command.to); return;
    case 'warned': if (phase === 'work' && state.beetles !== null) state.beetles.warned = true; return;
    case 'week': if (phase === 'traps') week(state); return;
    case 'prepare': if (phase === 'work') prepare(state); return;
    case 'sell': if (phase === 'work' && state.crop !== null && !hasLastDay(state)) market(state, command.cook ?? null); return;
    case 'photo': if (phase === 'work') if (photograph(state, command)) heed(state, 'bird'); return;
    case 'place': if (phase === 'work') settleOn(state, command.at, command.what); return;
    case 'box': if (phase === 'work') addBox(state); return;
    case 'honey': if (phase === 'work') takeHoney(state, command.take); return;
    case 'shelf': if (phase === 'work') stock(state, command.keep); return;
    case 'graze': if (phase === 'work') graze(state, command.blocks); return;
    case 'end': if (phase === 'work') endSeason(state); return;
    case 'card': { const { pick, who = 'mudge' } = command, id = state.cards[pick]; if (phase !== 'evening' || id === undefined || !isCard(id) || (id === 'puppy' && !isCompanion(who))) return; CARDS[id].play(state, who, command.called); state.cards = []; nextSeason(state); return; }
    case 'lifeline':
      if (phase !== 'lifeline') return;
      state.lifeline = command.way; state.strikes = 0; book(state, { share: 'Aurum buys a quarter', coop: 'The co-op’s advance', caravan: 'Ferris’s caravan' }[command.way], LIFELINES[command.way].cash);
      if (command.way === 'caravan') state.owed = LIFELINES.caravan.cash;
      { const year = state.years.at(-1); if (year !== undefined) year.cash = state.cash; }
      open(state);
      return;
    case 'stay': if (phase === 'won') { if (byYear(state)) open(state); else state.phase = 'work'; } return;
    // Whoever has won with a full basket, or with something at the stand, is paid for it before the book is closed.
    case 'finish': if (phase === 'won') { if (state.crop !== null) { if (hasDayLeft(state)) { openDay(state, true); closeDay(state, null); } market(state); } sellBatch(state); state.ending = 'won'; state.phase = 'over'; }
  }
}
