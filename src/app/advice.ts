/** One line, from whoever knows most about what matters now. It only ever goes by what the player can see. */
import { cleanWinters } from '@game/beetles';
import { flownBy } from '@game/box';
import { goalKgOf, LABOUR, lastSeasonOf, PLACES, seasonOf, TREES, WATER, yearOf, type Goal, type Place } from '@game/content';
import { canPrepare } from '@game/disaster';
import { stageOf } from '@game/dog';
import { ageOf, expectedPh, isFound, isRinged } from '@game/ground';
import { earned, creditLeft, goalMet, goodWinters, runway } from '@game/money';
import { wellSold } from '@game/rope';
import type { Block, GameState } from '@game/state';
import { billOf, canHunt, fits, HUNT_LABOUR } from '@game/step';
import { huntsOf } from '@game/stories';
import { canStraw, isLow } from '@game/water';
import * as ROPED from '../story/quercy';
import { TRAPPED } from '../story/apart';
import { FLOWN } from '../story/flown';
import { FOREST, REGULARS, STRIP } from '../story/manjimup';
import type { Person } from '../story/people';
import { OUTLOOK_WORDS } from '../story/water';
import { count, dollars, filled, huntOn, isOldOak, isSour, kilos } from './words';

export interface Advice { readonly who: Person; readonly line: string; /** For whoever taps. */ readonly more: string; /** Good news or a joke, which whoever says it may smile at. All else is told with a straight face, so a line that nobody thought about hurts nobody. */ readonly glad: boolean }
const say = (who: Person, line: string, more: string, glad = false): Advice => ({ who, line, more, glad });

/** Found trees that a root test has given up on: little black truffle, or a lot of another one. */
const isLost = (block: Block): boolean => isFound(block) && block.known.roots !== null && (block.known.roots.hi < 40 || (block.known.rival?.lo ?? 0) > 25);
/** What an old orchard asks for: tests first, then rescue. Starting a few blocks again comes out about even with leaving them, and more than that loses money, so it is not pressed on anybody. */
function rescue(state: GameState): Advice | null {
  const old = state.blocks.filter(isFound), year = yearOf(state.season), sided = old.filter((block) => !isLost(block) && Math.abs((block.known.mating?.value ?? 50) - 50) > 14 && fits(state, 'traps', block)).length;
  if (year < 2 && old.some(({ known }) => known.roots === null)) return say('pip', 'Nobody wrote down what these roots carry. Test them first.', 'A root test costs $90 a block. It shows how much truffle is there, whether something else is, and if adding spores would help. From above, one block looks like the next.');
  if (year < 2 && isSour(state) && old.some((block) => !isLost(block) && block.known.ph === null)) return say('pip', 'Good roots starve in sour ground. Test the soil under them too.', 'A soil test costs $25 a block. Where it says less than pH 7.5, a top-up of lime helps.');
  if (sided > 0) return say('pip', `${count(sided, 'block has', 'blocks have')} too much of one mating type. Try adding spores.`, 'It takes both types to make a truffle. Every round of spores brings a block closer to even.');
  return null;
}
/** What only an orchard that flies its truffle out, beside a forest, has to be told. */
function southern(state: GameState): Advice | null {
  const aim: Goal = PLACES[state.place].goal, { danger, season } = state, friend = season === 0 ? REGULARS.find(({ who }) => who === 'ferris') : undefined, rest = (PLACES[state.place] as Place).box?.abroad ?? 0;
  if (friend !== undefined && state.labour === LABOUR) return say(friend.who, friend.said, filled(FLOWN.goal, { kg: 'kg' in aim ? aim.kg : 0 }), true);
  if (danger?.outlook != null && danger.outlook > 0 && canPrepare(state)) return say('pip', FOREST[danger.outlook === 2 ? 'weather' : 'dry'].pip, filled(FLOWN.forest.more, { strip: STRIP.does }));
  if (seasonOf(season) === 'autumn' && state.signed === 0 && state.bestKg > 0) return say('okafor', FLOWN.autumn.line, filled(FLOWN.autumn.more, { rest: Math.round(rest * 100) }));
  return null;
}
export function adviceFor(state: GameState): Advice {
  const { blocks, season } = state, when = seasonOf(season), year = yearOf(season), planted = blocks.filter(({ tree }) => tree !== null), bare = blocks.length - planted.length, least = Math.min(...blocks.map(({ doses }) => doses)), left = runway(state);
  // Lime put on since a test counts, and only ground that can take more of it now is asked after.
  const sour = planted.filter((block) => !isLost(block) && (expectedPh(block, season) ?? 7.5) < 7.5 && fits(state, 'top', block)), limed = sour.filter(({ known }) => (known.ph?.added ?? 0) > 0).length;
  const unproven = planted.some((block) => !block.limed && (block.known.ph?.added ?? 0) > 0 && (expectedPh(block, season) ?? 0) >= 7.5), old = planted.filter(({ known }) => known.ph === null || season - known.ph.at > 11), washes = old.some(({ doses }) => doses > 0);
  // Where water is bought, the ground is sweet from the first day, and nobody sells lime, pipes or patience for it.
  const { water } = state;
  if (state.cash < 0) return say('okafor', 'You are overdrawn. If the year ends like this, it is a strike.', 'Two strikes in a row and the bank steps in. Work in town and tours bring cash today. Borrowing is possible only while there is credit left.');
  if (bare === blocks.length) {
    if (season === 0 && water !== null) return say('pip', `The soil is sweet already, about pH ${PLACES[state.place].ground.ph}. You can plant today.`, 'No lime is needed first. Hazel fruits early and suffers most in a dry summer. Oak comes later and bears it better.', true);
    if (season === 0 && !blocks.some(({ limed }) => limed)) return say('pip', 'The soil is sour, about pH 6. Truffle wants 7.5. Lime first, then plant.', 'One dressing lifts a block by 0.6, and you can only do one a season. Three of them, in spring, summer and autumn, get you there by winter. After planting, only small top-ups are safe.');
    if (least < 3 && season < 3 && water === null) {
      if (!blocks.some(({ limed }) => limed)) return say('trevor', '“Another dressing. I’d say that even if I didn’t sell it.”', 'He is right about 60% of the time. This is one of the times.', true);
      // Nothing that is in already is talked of as still to come.
      const later = [state.fence ? '' : 'A fence keeps next door’s pigs out for good.', state.irrigation || !PLACES[state.place].pipes ? '' : 'Irrigation keeps the ground from drying in summer.'].filter((one) => one !== '');
      return say('trevor', state.fence ? '“That’s the stuff. Same again next season.”' : '“That’s the stuff. While it settles: got a fence?”', later.length === 0 ? `${state.irrigation ? 'The fence and the water are in' : 'The fence is in'}. What is left is lime and patience.` : `${later.join(' ')} ${later.length > 1 ? 'Neither can wait for ever, and neither has' : 'It cannot wait for ever, and does not have'} to be today.`, true);
    }
    const cheapest = billOf(state, 'plant', 1, 'diy').cash, credit = creditLeft(state);
    if (when !== 'summer' && state.cash < cheapest) return say('okafor', `A block of trees costs ${dollars(cheapest)} at the least. You have ${dollars(state.cash)}.`, credit > 0 ? `You could borrow ${dollars(credit)} at the Bank, or take work in town: see the Farm.` : 'There is no credit left. Work in town, on the Farm, pays the same day.');
    return say('pip', when === 'summer' ? 'Too hot to plant now. Wait for autumn.' : water !== null ? 'The ground is sweet. Time to plant.' : least >= 3 ? 'The ground is as sweet as it will get. Time to plant.' : 'You can plant now, but the ground is still sour.', 'Hazel fruits first and oak lasts longer, so many growers mix them. Certified trees cost more, and you know what you are getting.', when !== 'summer' && (least >= 3 || water !== null));
  }
  if (state.labour >= HUNT_LABOUR && huntsOf(state).length === 0 && blocks.some((block) => canHunt(state, block))) return say('ferris', '“There is truffle down there. I would stake my caravan on it.”', 'For once everybody agrees. Go to the Kennel and choose who looks for it. Start in a block with a bare ring, or flies.', true);
  const goal = goalKgOf(state.place), aim: Goal = PLACES[state.place].goal, twice = aim.kind === 'winters', flown = aim.kind === 'flown' ? flownBy(state) : 0, nearly = aim.kind === 'flown' ? flown >= aim.kg : aim.kind === 'sold' ? wellSold(state) >= aim.times : aim.kind === 'clean' ? cleanWinters(state) >= aim.times : goal === null ? earned(state) >= 0 : twice ? goodWinters(state) >= aim.times : state.bestKg >= goal;
  if (left !== null && left <= 3 && !nearly) return say('okafor', `At this rate the money lasts ${count(left, 'season')}.`, `Upkeep and interest come out every season, whether anything grows or not. ${creditLeft(state) > 0 ? `You could still borrow ${dollars(creditLeft(state))}.` : 'There is no credit left.'} Work in town helps a little.`);
  if (aim.kind === 'flown' && nearly && state.loan > 0) return say('okafor', filled(FLOWN.cleared.line, { goal: aim.kg, loan: dollars(state.loan) }), FLOWN.cleared.more, left === null || left > 1);
  if (aim.kind === 'sold' && nearly && state.loan > 0) return say('okafor', filled(ROPED.GOAL.cleared.line, { money: dollars(state.loan) }), ROPED.GOAL.cleared.more, left === null || left > 1);
  if (aim.kind === 'clean' && nearly && state.loan > 0 && TRAPPED !== null) return say('okafor', filled(TRAPPED.GOAL.cleared.line, { money: dollars(state.loan) }), TRAPPED.GOAL.cleared.more, left === null || left > 1);
  if (nearly && state.loan > 0) return say('okafor', `${goal === null ? 'It has earned back what you put in' : twice ? `You have had your two winters of ${goal} kg` : `You have had your ${goal} kg`}. Now clear the loan: ${dollars(state.loan)}.`, 'Pay it back at the Bank as soon as you can spare it. The year still has to end above zero.', left === null || left > 1);
  // Such an orchard is judged only as the year closes, and until then every bill can undo it.
  if (aim.kind === 'earned' && !state.won && goalMet(state)) return say('okafor', 'It has all come back. Now it has to hold until the winter ends.', 'I count it when the year closes. What you spend before then counts against you.', true);
  const warm = (['cold', 'mild', 'warm'] as const)[state.danger?.outlook ?? 0];
  if (state.beetles !== null && TRAPPED !== null && warm !== 'cold' && canPrepare(state)) return say('pip', TRAPPED.WARMTH[warm].pip, `${state.beetles.lent ? TRAPPED.MORE.lent : TRAPPED.MORE.does}. ${TRAPPED.MORE.more}`);
  if (state.box !== null) {
    const told = southern(state);
    if (told !== null) return told;
  } else if (state.rope !== null) {
    const wind = (['calm', 'about', 'gale'] as const)[state.danger?.outlook ?? 0];
    if (wind !== 'calm' && canPrepare(state)) return say('pip', ROPED.WIND[wind].pip, `${ROPED.PROPS.does}.`);
  } else if (when === 'autumn' && year >= 5 && state.signed === 0 && state.bestKg > 0) return say('okafor', 'The restaurants are signing for winter. How much will you promise?', 'They pay the full market price. The broker pays 70%. If you come up short, you pay for what is missing. Last winter’s harvest is a fair guide. Rings are not: they come a year or two before the fruit.');
  // Water comes up once there are trees with a crop to lose. In spring until the offer is made, but not when a dry summer is unlikely, as then buying does not pay. In summer only when it is likely to be dry.
  if (water !== null && planted.some((block) => ageOf(block, season) >= 3)) {
    if (when === 'spring' && water.bid === null && water.outlook > 0) return say('pip', `A dry summer is ${OUTLOOK_WORDS[water.outlook]}. How much water will you buy?`, `You can make one offer a spring. A higher one wins more often, and you pay only if it wins.${isLow(water) ? ` The river is low, so a lot waters ${WATER.low.lot} blocks and costs more.` : ''}`);
    const thirsty = blocks.filter((block) => canStraw(state, block)), open = thirsty.length, tree = thirsty.some((block) => block.tree === 'hazel') ? 'hazel' : 'oak', [none, some] = WATER.bears[tree];
    if (when === 'summer' && water.outlook === 2 && open > 0 && state.labour > 0) return say('pip', `${count(open, 'block has', 'blocks have')} no water. Straw helps ${open === 1 ? 'it' : 'them'} through a dry summer.`, `One labour and ${dollars(WATER.straw.cost)} cover ${WATER.straw.blocks} blocks. A thirsty ${tree} under straw keeps about ${Math.round(100 * some)}% of its crop instead of ${Math.round(100 * none)}%. It also saves most of the roots that a dry summer takes.`);
  }
  const first = rescue(state);
  if (first !== null) return first;
  if (sour.length > 0) return say('pip', limed === sour.length ? `${count(sour.length, 'block is', 'blocks are')} still below pH 7.5, even with the lime since the test.` : `${count(sour.length, 'block is', 'blocks are')} below pH 7.5. Top ${sour.length === 1 ? 'it' : 'them'} up.`, 'Under 7.5 the fungus shrinks back a little every season. Under 7.0 it goes fast. A top-up adds 0.3, twice a year at most, and past pH 8.3 is too much.');
  // The rain takes lime only from ground that has had some. Without any, only sour ground that nobody has ever tested is worth a word.
  // One slot for either, so that a test is never asked for more often than it was.
  if ((unproven || washes || (isSour(state) && old.some(({ known }) => known.ph === null))) && year >= 2 && year % 2 === 0 && when !== 'winter') return say('pip', unproven ? 'Some time, a soil test would show what the lime did.' : washes ? 'Rain washes lime out. When did you last test the soil?' : 'When did you last test the soil?', 'A soil test is cheap: $25 a block, and one labour does ten. What you do not measure, you find out at harvest.');
  // Not where a hazel planted now would still be too young in the last winter of the run.
  const bears = ageOf({ planted: season }, lastSeasonOf(state.place)) >= TREES.hazel.first;
  if (bare > 0 && when !== 'summer' && year < 4 && bears) return say('pip', `${count(bare, 'block is', 'blocks are')} still bare.`, 'A tree planted now fruits a year sooner than one planted next year. That is most of what there is to know about trees.');
  // Said until the first of them has been started again. After that it would only talk somebody into too many.
  const lost = blocks.every(isFound) ? blocks.filter(isLost).length : 0;
  if (lost > 0 && year === 1 && when !== 'winter') return say('pip', `${count(lost, 'block has', 'blocks have')} little to rescue. Leave ${lost === 1 ? 'it, or start it again' : 'them, or start a few again'}.`, 'Look after the good blocks first. New trees fill the late winters, but they cost lime, money and years. Three or four come out about even. With many more you lose by it.');
  if (water !== null && !water.pond && when === 'autumn' && year >= 3 && state.cash >= WATER.pond.cost && state.labour > 0) return say('trevor', '“Ever thought about a pond?”', `${dollars(WATER.pond.cost)}. It fills in a wet or stormy autumn, winter or spring, and waters ${WATER.pond.blocks} blocks the next summer. If no rain comes, it stays empty.`);
  if (state.dog === null && year >= 1 && year <= 5) return say('ferris', '“You won’t need a dog. You have me.”', `Raising a companion of your own takes about four to seven seasons, with a lesson in each, so the time is now. You can hire a dog instead, each morning. Dr Pip wishes it to be known that Ferris is not a dog.`, true);
  if (state.dog !== null && state.dog.lessons === 0 && state.dog.schooling < 5 && !huntOn(state)) return say('pip', `${state.dog.called} is staring at the training tin.`, `One lesson a season is plenty. ${state.dog.called} is ${['learning the scent', 'on buried targets', 'working beside a mentor', 'nearly ready to hunt alone'][stageOf(state.dog)] ?? 'learning'}. Play builds trust, and trust makes the signals clearer.`, true);
  if (planted.some(({ tended }) => !tended) && (when === 'spring' || when === 'summer')) return say('pip', 'Weeds are drinking what the trees should have.', planted.some((block) => isOldOak(state, block) && !block.tended) ? ROPED.HERE.tend : 'Weed and prune once a year. The roots spread four times as fast under trees that are looked after.');
  if (planted.some(({ known }) => known.roots === null) && year >= 1 && year <= 5) return say('pip', 'We are guessing about the roots. I dislike guessing.', 'A root test costs $90 a block. It shows how much truffle is there, whether something else is, and if adding spores would help.');
  const rings = blocks.filter(isRinged).length;
  if (rings > 0 && state.firstTruffle === null) return say('pip', `${count(rings, 'bare ring')}! The fungus is winning. ${blocks.some((block) => isRinged(block) && isFound(block)) ? 'Look there in winter.' : 'Fruit in a year or two.'}`, 'It looks like something died. Something did: the grass. That is the best news in the valley.', true);
  // A ring that has died back was still seen, and after a ring or a truffle nobody can call the ground slow.
  const shown = state.firstTruffle !== null || blocks.some(({ brule, notes }) => brule || notes.some(({ kind }) => kind === 'brule'));
  if (!shown && planted.some((block) => block.tree === 'hazel' && !isFound(block) && ageOf(block, season) >= TREES.hazel.first - 1)) return say('pip', 'No rings yet. This may be slow ground.', `Hazel usually shows them by the time it is ${TREES.hazel.first - 1} years old. If they are late, the fruit will be too, so keep some money back.`);
  if (state.box !== null && state.danger?.ready === true && season % 4 < 2) return say('pip', STRIP.done, FLOWN.forest.ready, true);
  if (aim.kind === 'flown' && flown > 0 && !nearly) return say('okafor', filled(FLOWN.halfway.line, { kg: kilos(flown), left: kilos(aim.kg - flown) }), FLOWN.halfway.more);
  if (twice && goodWinters(state) === 1) return say('okafor', `One winter of ${goal ?? 0} kg is in the books. It takes two.`, 'They need not follow each other. The loan has to be cleared as well.');
  // In winter this comes up when there is nothing to dig. Only then is the promise broken, and to smile in autumn would tell the one from the other.
  if (state.signed > 0) return say('okafor', `You have promised ${state.signed} kg. I do like a promise with a number in it.`, 'It is due this winter.');
  return say(when === 'winter' ? 'okafor' : 'pip', ({ spring: 'Nothing urgent. That is a season’s work too.', summer: 'Hot. Look at the water, then at the sky.', autumn: 'Leaves down. Now you can see what you have.', winter: '“It’s a lovely plan. It’s also years of my money sitting in the dirt.”' } as const)[when], 'End the season when you are ready. Labour does not keep.', when === 'spring');
}
