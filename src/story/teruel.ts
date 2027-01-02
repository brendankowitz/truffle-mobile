/** The words of the sixth orchard, in Teruel. What stands in braces is filled in by whoever shows it, with money, kilograms, blocks and odds already written out. Where a number can be one, there is a line for one. The rules are in “Teruel, ready to build” in docs/plans/orchards.md. The odds said here were played with the rules as they are, and stand in the technical notes. */
import type { Page } from './almanac';
import type { EventWords } from './events';
import type { Note } from './news';
import type { Person } from './people';
import type { PlaceWords } from './places';
import type { KindWords } from './visits';

export const PLACE: PlaceWords = {
  name: 'Teruel', problem: 'Something in the ground eats truffle', locked: 'Win at Quercy once to open this gate',
  opening: ['Teruel, in the east of Spain, high up and cold. Round dark oaks in bare earth, and all of them bear. So does something else: there are beetles in the ground, and they eat truffle and nothing else.', 'A trap catches beetles, and its count tells how near a nest is. It guards its own block and those that share an edge with it. You have four traps for twenty blocks, and after each hunt you may move one.', 'Four clean winters, and the loan cleared. A winter is clean with at least 18 kg of sound truffle, and less than 15% spoiled.'],
  mags: ['Teruel. I have never seen so much sky over so little grass.', 'I put the trap where I was sure. It said none, all winter. I did not care for its tone.', 'The unsolved bit: do you guard what you have, or go and look for what takes it?'],
  endings: {
    won: { title: 'Four clean winters', who: 'okafor', said: '“I have stopped asking what is in the ground. The figures are clean.”', told: 'Four clean winters, and the loan is cleared. Under the plain the beetles carry on. Under your oaks, hardly.' },
    short: { title: 'Not quite clean', who: 'okafor', said: '“It is a good grove. I seem to share it with more than one of you.”', told: 'The four clean winters or the last of the loan did not come in time. The gate is still yours, and the oaks stay green all winter.', clear: { said: '“You owe me nothing. The beetles I cannot speak for.”', told: 'The loan is cleared, but the four clean winters did not come in time. The gate is still yours, and the oaks stay green all winter.' } },
    fallow: { title: 'Fallow', who: 'pip', said: '“The beetles will be very pleased. Somebody should be.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. At night the sky over the grove is full of stars.' },
  },
};
/** Beetle Bea, who is in the design. She comes in with this place. */
export const BEA = { name: 'Beetle Bea', job: 'Retired entomologist' } as const;
/** What the oaks are, those that stand there and those that are planted beside them. */
export const OAK = 'Holm oak';
type Here = Person | 'bea';
/** On the card of the place. As at Quercy, the grove is paid for with the loan, so this is what is in hand after that. */
export const START = 'You begin with $15,000 in hand, and any savings on top. You owe $105,000 for the grove.';

/** What has to be done here, wherever the game says it. */
export const GOAL = {
  letter: 'Four clean winters, and the loan paid back.',
  clean: 'A winter is clean with at least 18 kg of sound truffle, and less than 15% spoiled.',
  head: { so: 'Clean winters {count} of 4', /** Once there are more. */ over: 'Clean winters {count}' },
  /** In winter, under it. */
  now: '{kg} of 18 kg sound, {share}% spoiled. Under 15% is clean.', /** Before the first hunt of a winter. */ none: 'Nothing dug yet this winter.',
  cleared: { line: 'The four clean winters are there. Now clear the loan: {money}.', more: 'That is all that is missing. You can do it at the Bank.' },
  best: 'Best winter, sound', all: 'Sound truffle in all', soFar: 'Best winter so far, {kg} kg sound', nothing: 'No sound truffle yet',
} as const;

/** What a trap shows after a week, and what that means. The name, the number of marks and the words go together, so that nobody needs the picture. */
export const COUNTS = {
  none: { name: 'none', means: 'No nest here, beside it, or two blocks away.' },
  few: { name: 'few', means: 'No nest here or beside it, as a rule, but one two blocks away.' },
  many: { name: 'many', means: 'A nest here or right beside it, as a rule.' },
} as const;
/** The sheet with the traps. A block is called by its letter and number, as everywhere. */
export const TRAPS = {
  name: 'Traps',
  /** The first time in a run, above the board. */
  first: 'Beetles spoil truffle near their nests. A trap guards its block and those beside it, though not fully. Flies show where the truffle is. After a week, a count tells how near a nest is.',
  /** While a block is picked for the first hunt of a run. The flags are on the land by then, and nobody has read what they mean. */
  flags: 'Three knots on a flag: a nest is close by, as a rule, and more is spoiled there every week. One knot: no nest is near.',
  /** Below the three counts, at the first counts of a run, and always behind the small question mark. */
  sure: '“None” is always right. “Few” and “many” are right about nine times in ten.', clears: 'A trap that stands on a nest for a week clears it. You will be told.',
  /** At the top. The first as winter opens, the second after each hunt, the third after the last hunt of a winter. That one is not there in the eighth winter, as no winter follows. */
  top: { open: 'Put out your traps', after: 'After hunt {count}', last: 'One last move' },
  say: { open: 'They are back where they stood last winter. Move as many as you like, and then let a week go by.', /** In the first winter. */ fresh: 'Tap a block to put a trap there. When all of them are out, let a week go by.', after: 'You may move one trap. Then a week goes by, and you hunt again.', last: 'No more hunts this winter. Move one trap if you like, and one more week goes by. A nest cleared now is gone next winter.' },
  /** On tapping a trap, and then where it goes. */
  take: 'Where should it go?', back: 'Put it back', /** On the place beside the board, for a trap in the hand, before the first week of a winter. */ beside: 'Leave it beside the board', /** On another trap, once one has been moved. */ one: 'Only one trap can be moved in a week. Put the other one back first.', /** On a block where one stands already. */ taken: 'There is a trap on this block already.', /** On the button that ends it, while one still lies beside the board. */ left: { one: 'One trap is not out yet.', more: '{count} traps are not out yet.' },
  go: { open: 'Leave them there for a week', /** In its place while no trap is out. */ none: 'Let a week go by without traps', stay: 'Leave them all, on to the next hunt', moved: 'On to the next hunt', last: 'Let the last week go by' },
  /** What was learned in the week. */
  count: 'Block {block}: {count}. {means}',
  cleared: { one: 'The trap on {block} stood on a nest. The nest is gone.', more: 'The traps on {blocks} stood on nests. The nests are gone.' },
  /** The name of a block for a screen reader, put together in this order, with commas. */
  aloud: { block: 'Block {block}', trap: 'trap', count: '{count}', guarded: 'guarded', flies: 'flies', /** A count of an earlier week, where a trap has stood this winter. It stays on the board, faint. */ before: '{count}, {weeks} weeks ago', week: '{count}, a week ago' },
  flies: 'Flies', /** Under the board. */ old: 'Faint counts are from earlier weeks of this winter. No new nest comes before the next one.',
} as const;
/** In place of what a hunt says elsewhere, as part of what was there may be spoiled. Spoiled truffle cannot be sold. */
export const HUNT = {
  so: '{sound} kg sound, {spoiled} kg spoiled.', all: '{sound} kg, and all of it sound.', nothing: 'All of it was spoiled, {spoiled} kg.',
  guarded: 'A trap guarded this block.', open: 'No trap guarded this block.', truffle: 'Spoiled', does: 'There are tunnels in it. Nobody buys it.',
  /** Under the basket of a hunt, where others lie that are sound. */ basket: { one: 'There are tunnels in the spoiled one. Nobody buys that one.', more: 'There are tunnels in the spoiled ones. Nobody buys those.' },
} as const;
/** After the harvest. The share is written so that it never seems to be 15 where the winter was clean. */
export const AFTER = {
  clean: '{kg} kg sound, {share}% spoiled. A clean winter: {count} of 4.', /** Once there are more than four. */ over: '{kg} kg sound, {share}% spoiled. A clean winter, and four were enough.',
  spoiled: '{kg} kg sound, {share}% spoiled. Not clean: it has to be under 15%.', little: '{kg} kg sound, {share}% spoiled. Not clean: it takes 18 kg of sound truffle.', both: '{kg} kg sound, {share}% spoiled. Not clean: it takes 18 kg, and less than 15% spoiled.',
  none: 'Nothing was dug this winter, so it was not a clean one.',
  /** Below that, where the week after the last hunt cleared any, as no count is shown after it. */ cleared: { one: 'In the last week the trap on {block} cleared a nest. It will not be there next winter.', more: 'In the last week the traps on {blocks} cleared nests. They will not be there next winter.' },
} as const;

/** The three outlooks of an autumn, from the least likely beetle year to the likeliest. Nothing is said in years 0 to 2, nor once there has been one. */
export const WARMTH = {
  cold: { name: 'Cold early', odds: '1 in 50', pip: '“I can see my breath. So can the beetles, I expect.”' },
  mild: { name: 'Mild', odds: '1 in 8', pip: '“No coat before noon. I would call that undecided.”' },
  warm: { name: 'As warm as September', odds: '2 in 5', pip: '“There is a chair in the sun, and I have been sitting in it. That is not a good sign.”' },
} as const;
export const FORECAST = { /** One line in the header, right below the season, so it does not say that it is autumn. */ card: '{outlook}. Beetle year: {odds}.', /** The first time. */ what: 'In a beetle year up to three more nests come as winter opens.' } as const;
export const MORE = {
  label: 'Order two more traps', /** On the small tile among the jobs, above the price. */ tile: 'Two more traps', does: '1 labour and $2,000. Six traps this winter, and not four', /** Where one of the four is lent out. */ lent: '1 labour and $2,000. Five traps this winter, and not three',
  more: 'Two more traps make a clean winter likelier, in any year. They cost more than they bring in.', done: 'Two more traps are ordered for this winter.',
} as const;
/** As winter opens in a beetle year. Nobody has done anything wrong. */
export const SURGE = {
  title: 'A beetle year', who: 'bea', said: '“It is not your fault, and it is not theirs. It was a lovely autumn, dear.”', told: 'More beetles than usual have come into the grove. There are up to three more nests, and nobody knows where.',
  /** With the traps that were ordered, and without. */ more: 'You have {count} traps to put out.', next: 'A nest that is left alone is still there next winter, and may have another beside it.', button: 'Put out the traps',
} as const;
/** In the ledger. */
export const TALE = 'It was a beetle year. Up to three more nests came with the winter.';

/** What the regulars say here, each at most once a run. */
export const REGULARS: readonly { /** What the game asks for it by. */ readonly id: 'counts' | 'between' | 'nest' | 'unclean'; readonly who: Here; readonly when: string; readonly said: string }[] = [
  { id: 'counts', who: 'bea', when: 'The first counts', said: '“They are not wicked. They have taste. Put it there, dear, and look again in a week.”' },
  { id: 'between', who: 'okafor', when: 'From the second winter on, no trap moved yet, and it is so on the board', said: '“Two traps say ‘many’, and there is one block between them. Where would you look?”' },
  { id: 'nest', who: 'ferris', when: 'The first nest cleared', said: '“I smelled it from the road. I did not want to say.”' },
  { id: 'unclean', who: 'okafor', when: 'The first winter that was not clean', said: '“Spoiled is a word I know from accounts. What did the traps say?”' },
];
/** Once a run, in the first year, before a second thing is bought for the farm that would leave less than $10,000. It holds nobody back. That early buyers are short was played with the rules. */
export const SECOND = { who: 'okafor', said: '“It will still be for sale next year. I should like you to have some money left by then.”', more: 'You can buy it all the same. It would leave {money}, and most who buy this early here are short of money in the first winters.' } as const;
/** What Dr Pip says to whoever taps, while it is so. None of it goes by a count from an earlier week, as that may be out of date. */
export const HERE = {
  flies: 'Flies show where the truffle is. A trap on that block or beside it keeps most of it sound.', between: 'Where two traps say “many”, look at the block that lies between them.', cleared: 'A trap that says “none” has shown that there is no nest within two blocks. If it guards nothing you want to dig, it can go elsewhere.',
  spring: 'The traps are back in the shed. A nest that was left alone may have another beside it next winter.',
  /** On the page of the first truffle, in place of its last line. */ first: 'The oaks have done this for years. So have the beetles. This one is yours.',
} as const;

/** “What the ground knew”: the nests, winter by winter. This is the one place where they are ever shown. */
export const KNEW = {
  title: 'The nests', winter: 'Winter of year {year}', /** In place of it for the winter before year 1, which has no number. */ first: 'The first winter',
  legend: { nest: 'A nest', /** Drawn hollow, with a broken rim. */ cleared: 'A nest that was cleared', trap: 'A trap, where it stood longest', spoiled: 'Much was spoiled here', line: 'It came from the nest beside it' },
  /** The same in words, for each winter, in this order. Where there is none of a thing, only the nests and the clearing say so. `spread` is for those that came from a nest that was left alone. */
  aloud: { nests: { one: 'One nest, on {blocks}.', more: '{count} nests, on {blocks}.' }, free: 'No nest at all.', cleared: { none: 'None was cleared.', one: 'One was cleared.', more: '{count} were cleared.' }, /** With the blocks, in place of the two before. */ gone: { one: 'Cleared: the one on {blocks}.', more: 'Cleared: those on {blocks}.' }, spread: { one: 'The one on {blocks} came from a nest that was left alone.', more: 'Those on {blocks} came from nests that were left alone.' }, traps: { one: 'A trap stood on {blocks}.', more: 'Traps stood on {blocks}.' }, spoiled: 'Much was spoiled on {blocks}.' },
  all: { one: 'One nest came in all these winters.', more: '{count} nests came in all these winters.' }, cleared: { none: 'You cleared none of them.', one: 'You cleared one of them.', more: 'You cleared {count} of them.' },
  /** From a nest that was left alone. Not where it is none. */ spread: { one: 'One came from a nest that was left alone.', more: '{count} came from nests that were left alone.' },
  /** How the goal was missed. Each only where it is more than none. */
  dirty: { one: 'One winter had 18 kg and too much was spoiled.', more: '{count} winters had 18 kg and too much was spoiled.' }, little: { one: 'One winter had less than 18 kg of sound truffle.', more: '{count} winters had less than 18 kg of sound truffle.' }, short: { one: 'You were one clean winter short of four.', more: 'You were {count} clean winters short of four.' },
  met: 'You had your four clean winters all the same.',
  /** The first where no trap was ever moved after a hunt, and the second where none was ever put out. */ still: 'You never moved a trap after a hunt. Each week it could have told you something new.', bare: 'You put out no traps. Without one nothing is guarded, and nothing is counted.',
  could: 'The counts say where the nests are, and the flies say where the crop is. Go by both: whoever goes by only one of them loses more.',
  surge: { was: 'The forecast in autumn was “{outlook}”: {odds}.', more: 'You had two more traps that winter.', none: 'You had no more traps than usual that winter.', /** Only where it came out of a cold autumn. */ luck: 'That was bad luck: one in fifty.', could: 'Two more traps can be ordered in autumn. They help in any winter, and most in a beetle year.' },
} as const;
/** The poorest block at the end: what is not so here in the words for every other place. `eaten` is a cause of its own. Nobody has to wait for lime on this ground. */
export const CAUSES = {
  eaten: { was: 'The truffle grew here, and beetles spoiled {share}% of it.', could: 'A trap on this block or beside it keeps most of it sound. Once the nest is cleared, it spoils nothing more.' },
  young: { was: 'The trees you planted were still too young to bear.', could: 'The only cure was planting sooner. Nobody has to lime here, so a block could be planted as soon as it was cleared.' },
} as const;
/** What each star is for here. The numbers are in the plan. */
export const STARS = { early: 'Won by the end of year {year}', full: '{kg} kg of sound truffle in one winter', small: 'Won with no more than {blocks} limed, weeded, given spores or cleared by then' } as const;

type Told = Omit<EventWords, 'who'> & { readonly who: Person | 'sterling'; readonly label: 'true' | 'inspired' };
export const EVENTS: Readonly<Record<'fair' | 'shiny', Told>> = {
  fair: {
    title: 'The fair', who: 'trevor', label: 'true',
    told: ['“It is for a good cause. I have already bid against myself twice.”', 'It is December, and the truffle fair is on. In the hall they auction truffles, and the money goes to people who help others through cancer.'],
    choices: [{ label: 'Give a good one', does: '$200, which is what it would have brought. Reputation up' }, { label: 'Only go and look', does: 'Costs nothing' }],
    outcomes: { given: 'It goes for far more than it weighs. Somebody you have never met shakes your hand, and then the next one does.', looked: 'You walk round twice. Everybody here talks about the weather, and everybody means the same thing by it.' },
    truth: 'At Sarrión there is a truffle fair every December, and truffles are auctioned there for the Spanish cancer association. What a gift does for your name here is ours.',
  },
  shiny: {
    title: 'Something shiny', who: 'sterling', label: 'inspired',
    told: ['“It is the honesty of the object. I would like to gild it.”', 'Sterling Vance wants one of your traps for his window this winter, with his name on it.'],
    choices: [{ label: 'Lend him one', does: 'He pays $3,000 now. You have one trap fewer this winter' }, { label: 'Keep them all', does: 'Costs nothing' }],
    outcomes: { lent: 'It stands in the window on a small velvet hill, under a lamp. It comes back in spring, still gilded.', kept: '“People never see it,” he says, and looks at the trap with real regret.' },
    truth: 'Sterling, his window and his gold paint are made up.',
  },
};

/** For the Almanac. “In this game” says what is ours. */
export const PAGES: Readonly<Record<'beetle' | 'traps' | 'often' | 'plain' | 'fair', Page>> = {
  beetle: {
    title: 'It has taste', text: ['The truffle beetle eats truffle and nothing else, grown or as a larva. It lives under the ground, which makes it hard to deal with.'],
    source: { name: 'CITA Teruel, on the truffle beetle', url: 'https://citateruel.cita-aragon.es/wp-content/uploads/sites/19/2026/06/A2-FITE-2021-ColeopTE.pdf' }, game: 'The nests are ours, and so is that they spread to the block beside them. We found no source that says beetles gather in some places of an orchard and not in others.',
  },
  traps: {
    title: 'Eighty to the hectare', text: ['In field trials in the region of Teruel, traps with a scent in them drew the beetles in. With 40 or 80 traps on a hectare there were fewer beetles: 57% fewer were caught, on average. Only 80 cut the damage, by more than 40%.'],
    source: { name: 'Journal of Economic Entomology, 2021', url: 'https://doi.org/10.1093/jee/toaa317' }, game: 'We read only the summary. Four traps for twenty blocks, that a trap guards the blocks beside it, what its count tells you, and that it clears a nest are all ours. For real advice, ask somebody who grows truffle there.',
  },
  often: {
    title: 'Dig often', text: ['Beetles and their larvae make tunnels in a truffle, and it rots. In some cases the harvest falls by more than half.', 'Truffles that stay in the ground become a refuge for them, so growers are advised to harvest often.'],
    source: { name: 'Polytechnic University of Valencia', url: 'https://www.upv.es/noticias-upv/noticia-12667-contra-el-esca-es.html' }, game: 'Here more is spoiled with every week that goes by, wherever a nest is near. Digging often does not drive the beetles away.',
  },
  plain: {
    title: 'A third of the world', text: ['The province of Teruel grows 25 to 35% of the black truffle in the world.'],
    source: { name: 'CITA Teruel, on the truffle beetle', url: 'https://citateruel.cita-aragon.es/wp-content/uploads/sites/19/2026/06/A2-FITE-2021-ColeopTE.pdf' }, game: 'This orchard is made up, and so are its price, its harvest and its weather.',
  },
  fair: {
    title: 'Three days in December', text: ['Sarrión, in the province of Teruel, has a truffle fair every December. Good truffles are auctioned there, and all the money goes to the Spanish cancer association.'],
    source: { name: 'Festivales de España, on the fair of Sarrión', url: 'https://www.festivalesdeespana.com/festival/fitruf-feria-internacional-de-la-trufa-negra-sarrion' },
  },
};
const wiki = (name: string, page: string): KindWords['source'] => ({ name: `Wikipedia, on ${name}`, url: `https://en.wikipedia.org/wiki/${page}` });
/** The wild animals that are new here. What each is busy with in its picture is ours where the fact does not say it. */
export const ANIMALS: Readonly<Record<'vulture' | 'hare' | 'ibex' | 'redstart' | 'chough' | 'lark', KindWords>> = {
  vulture: { name: 'Griffon vulture', a: 'a griffon vulture', doing: 'Looking out over the plain', on: 'ground', fact: 'It soars rather than beat its wings, and breeds on crags, with one egg. Its bald head helps it to keep neither too hot nor too cold.', source: wiki('the griffon vulture', 'Griffon_vulture') },
  hare: { name: 'Iberian hare', a: 'an Iberian hare', doing: 'Sitting quite still', on: 'ground', fact: 'It lives on the Iberian Peninsula and on the island of Mallorca, and nowhere else by nature. It is also called the Granada hare.', source: wiki('the Granada hare', 'Granada_hare') },
  ibex: { name: 'Iberian ibex', a: 'an Iberian ibex', doing: 'Standing on a boulder', on: 'ground', fact: 'It runs and leaps on bare, steep rock. When a group makes off, an experienced female goes first.', source: wiki('the Iberian ibex', 'Iberian_ibex') },
  redstart: { name: 'Black redstart', a: 'a black redstart', doing: 'Flicking its tail', on: 'post', fact: 'It ducks its head and flicks its tail, and nests in holes in buildings. Some stay all year, and others only come for the winter.', source: wiki('the black redstart', 'Black_redstart') },
  chough: { name: 'Red-billed chough', a: 'a pair of red-billed choughs', doing: 'Calling to its mate', on: 'ground', fact: 'It pairs for life, and comes back to the same place to breed. In the air it is an acrobat.', source: wiki('the red-billed chough', 'Red-billed_chough') },
  lark: { name: 'Dupont’s lark', a: 'a Dupont’s lark', doing: 'Singing beside a low bush', on: 'ground', fact: 'It is very shy, and runs for cover when it is disturbed. It nests on the ground.', source: wiki('Dupont’s lark', 'Dupont%27s_lark') },
};

/** For “What’s new”, once the gate is open. The place and the day are added then. */
export const NOTE: Pick<Note, 'id' | 'title' | 'text'> = { id: 'teruel', title: 'Teruel opens its gate', text: 'Beetles are after your truffle, and you have four traps for twenty blocks. Win at Quercy once to go there.' };
