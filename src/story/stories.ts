/** The words of the smaller events. What each does, and when, is in the rules, and the amounts here have to be the same. */
import type { StoryId } from '@game/content';
import * as ROPED from './quercy';
import { TRAPPED } from './apart';
import { EVENTS as SOUTH } from './manjimup';
import type { EventWords } from './events';

/** The events of a place that is not open. */
export const WAITING: readonly StoryId[] = ['fair', 'shiny'];
/** For those events. Their words are there, and come in with it. */
const UNTOLD: EventWords = { title: 'Not told yet', who: 'pip', told: ['Not told yet'], choices: [{ label: 'First', does: 'Not told yet' }, { label: 'Second', does: 'Not told yet' }], outcomes: {}, truth: 'Not told yet' };
export const STORY_WORDS: Readonly<Record<StoryId, EventWords>> = {
  gale: {
    title: 'The neighbour’s fence', who: 'trevor',
    told: ['“Next door has a very long thin pile of wood. It was a fence last night.”', 'The gale has laid it flat from the road to the far corner. They are out there with one hammer.'],
    choices: [{ label: 'Help them', does: 'One labour' }, { label: 'Not this time', does: 'Costs nothing' }],
    outcomes: { first: 'It takes all day, and the last post is nearly straight. They write your name on it.', second: 'They manage. You can hear them managing until dark.' },
    truth: 'This fence is made up. Farmers round Gisborne do turn out to mend each other’s fences after bad weather, though.',
  },
  slip: {
    title: 'The slip', who: 'pip',
    told: ['“Your bank is moving. Slowly, but it has made up its mind.”', 'It is the one down by the creek, well away from the trees. There is a crack along the top that was not there before.'],
    choices: [{ label: 'Plant willow poles', does: '$250' }, { label: 'Leave it', does: 'Costs nothing today' }],
    outcomes: { first: 'Thirty sticks in a muddy bank. Dr Pip says that they will be trees, and that you should not look at them yet.', second: 'It is only a crack. You walk round it.' },
    truth: 'Your bank is made up. Willows are planted as poles all over the Gisborne hills to hold the ground. They may bring fungi of their own, so they belong by the creek and not in the orchard.',
  },
  gaveUp: {
    title: 'The orchard that gave up', who: 'okafor',
    told: ['“They are selling. All those years, and not one truffle.”', 'It is a tidy orchard, an hour up the road. The owner has stopped going out to look.'],
    choices: [{ label: 'Go and look once more', does: 'One labour' }, { label: 'Buy the old tools and sell them on', does: '$100 for you' }],
    outcomes: { first: 'You find nothing either. But there is a bare ring under one of the trees, and you tell the new owner where.', second: 'Two spades, a rake and a sieve. Somebody at the market wants all of it.' },
    truth: 'It happened. A dog trainer tells of a site whose owner had given up. It had just been sold when a dog found the first truffle there. The tools and the tip are made up.',
  },
  survey: {
    title: 'The survey', who: 'pip',
    told: ['“It’s one page. How is your orchard doing, honestly?”', 'Every grower in the country has been sent one. There is a box to tick, and a line for remarks.'],
    choices: [{ label: 'Tell the truth', does: 'Costs nothing' }, { label: 'Make it sound better', does: 'Reputation up. The results will be printed one day' }],
    outcomes: { first: 'You use up the line for remarks, and the margin.', second: 'It reads very well. You wish that you had that orchard.' },
    truth: 'Growers in New Zealand were asked in 2017, and 75 of them answered. What became of your answer is made up.',
  },
  load: {
    title: 'Trevor’s spare load', who: 'trevor',
    told: ['“It’s a spare. It fell off nothing.”', 'There is a trailer of lime at the gate. There is no paper with it, and Trevor is in a hurry.'],
    choices: [{ label: 'Take it', does: '$50. The three sourest blocks get a little sweeter. He will want a favour' }, { label: 'No, thank you', does: 'Costs nothing' }],
    outcomes: { first: 'It goes on before breakfast. “You’ll do the same for me one day,” says Trevor, and it sounds like a date. A soil test will show where it went.', second: 'Trevor drives on. An hour later the trailer is at the gate next door.' },
    truth: 'We made this one up. Trevor would like that to be known.',
  },
  tin: {
    title: 'The tin under the shed', who: 'ferris',
    told: ['“I smell biscuits. From 1987.”', 'It is a biscuit tin, tied up with string. Mags has written on the lid: “Not before the first truffle.”'],
    choices: [{ label: 'Leave it shut', does: 'Costs nothing. It can wait' }, { label: 'Open it', does: '$250 for you' }],
    outcomes: { first: 'You put it on the shelf in the kitchen, where it looks at you.', second: 'There is money in it, and a card in her writing: “There was a page for you as well. I took it out again. I know you by now.”' },
    truth: 'We made this one up, as we made up Mags.',
  },
  roots: {
    title: 'Ferris listens to the roots', who: 'ferris',
    told: ['“Quiet, please. They only talk before ten.”', 'He has brought a stethoscope. He will not say from where.'],
    choices: [{ label: 'Let him', does: 'Costs nothing. He names a block as the best' }, { label: 'Ask him to mind the gate', does: 'Costs nothing' }],
    outcomes: { first: 'He goes from tree to tree on his knees, and stops. “This one,” he says. “It hums.”', second: 'He minds it all morning. He tells it about Paris.' },
    truth: 'We made this one up. The stethoscope, too, hears nothing but Ferris.',
  },
  visitors: {
    title: 'Night visitors', who: 'okafor',
    told: ['“Those are not your boots, I take it.”', 'There are prints all the way round the orchard, and they stop at the shed. It was a good winter, and people talk.'],
    choices: [{ label: 'Lights and a gate', does: '$600' }, { label: 'Hope', does: 'Costs nothing, if nobody comes' }],
    outcomes: { first: 'The light goes on for hedgehogs, for Trevor and for the moon. Nobody else tries it.', second: 'You lie awake, and nobody comes.', robbed: 'They come while you sleep. What they take was worth a good slice of last winter.' },
    truth: 'This one is made up. Truffles are stolen from orchards in France, but we have found no case in New Zealand.',
  },
  broker: {
    title: 'The car-park broker', who: 'trevor',
    told: ['“There’s a bloke behind the hall. Pays cash, at dusk. I never said so.”', 'He has a cool box and a small scale, and he does not ask where anything comes from. He would like you not to ask either.'],
    choices: [{ label: 'Drive on', does: 'Costs nothing' }, { label: 'Deal', does: '$400 for you. Reputation down, and people may talk' }],
    outcomes: { first: 'You wave, which confuses him.', second: 'He counts it out on the bonnet. Neither of you says a name.' },
    truth: 'At a truffle market in France a good deal is sold for cash, and quietly. The car park is ours.',
  },
  promise: {
    title: 'The big promise', who: 'okafor',
    told: ['“He says that it may be the largest this year. I would ask him to write that down.”', 'A buyer has seen your largest truffle. He offers a fair sum today, and names a much finer one if you wait until the evening.'],
    choices: [{ label: 'Sell today', does: '$300 for you' }, { label: 'Wait', does: '$1,000 one time in five, or else $125' }],
    outcomes: { first: 'It goes into a box with a lid. He carries it like an egg.', second: 'You put it on the kitchen table, and everybody sits round it.' },
    truth: 'This buyer is made up. In 2014 a firm said that it had turned down a million dollars for a giant white truffle. It was sold for $61,250.',
  },
  lunch: {
    title: 'Lunch under the trees', who: 'pip',
    told: ['“Twenty people, one table, and they all want to hold the dog.”', 'They have read about truffles, and would like to see where they come from. Somebody asks whether there will be pudding.'],
    choices: [{ label: 'Cook, and tell them everything', does: 'One labour. $100 for you. Reputation up' }, { label: 'Only show them round', does: 'One labour. $200 for you' }, { label: 'Not today', does: 'Costs nothing' }],
    outcomes: { first: 'Eggs, butter, and not one word left out. They go home at five, still talking.', second: 'Once round the trees and back to the bus. They photograph the sign.', third: 'They have lunch in town. You have a sandwich.' },
    truth: 'This table is made up. A truffle farm in the Bay of Plenty did take visitors out to hunt, though.',
  },
  guests: {
    title: 'Guests, and no truffle', who: 'ferris',
    told: ['“I can keep them busy. I have been told that I am interesting.”', 'They have paid to see a truffle found. It has been an hour, and nobody has found anything but a tennis ball.'],
    choices: [{ label: 'Tell them', does: '$100 back to them. Reputation up' }, { label: 'Hide one to be found', does: '$60 for the truffle' }],
    outcomes: { first: '“That is truffles,” you say, and hand back the money. They stay another hour, and like it.', second: 'It is found within the minute. Everybody is happy, and the finder most of all.' },
    truth: 'These guests are made up. At a public hunt in Whanganui a truffle had been planted for the dogs to find, but that was practice, and no trick.',
  },
  wet: {
    title: 'The wet winter', who: 'pip',
    told: ['“You can smell them from here. That isn’t a good thing.”', 'It has rained for weeks. What is ripe lies in water, and rots where it lies.'],
    choices: [{ label: 'Dig drains', does: '$500. No harm now, nor in a wet winter later' }, { label: 'Sort harder', does: 'You lose a tenth of what last winter brought, and a tenth again in each wet winter' }],
    outcomes: { first: 'By the weekend the water has somewhere better to be.', second: 'You sort by lamplight, with a peg on your nose. One bucket is for the market, and one is not.' },
    truth: 'Your winter is made up. In 2023 truffles in New Zealand did rot in the wet, and soil that drains well helped. That drains put an end to it is ours.',
  },
  bottle: {
    title: 'Your name on the bottle', who: 'okafor',
    told: ['“It is truffle oil. I have read the back. There is no truffle in it.”', 'Somebody wants your name for the front, in gold. They have brought the money and a very small spoon.'],
    choices: [{ label: 'No', does: 'Costs nothing' }, { label: 'Yes', does: '$600 for you. One day somebody will read the back' }],
    outcomes: { first: 'They leave the spoon.', second: 'It looks very fine on the shelf. You hope that nobody turns it round.' },
    truth: 'This bottle is made up, but nearly all truffle oil gets its taste from a single flavour made in a factory.',
  },
  chef: {
    title: 'The influencer chef', who: 'ferris',
    told: ['“They asked for the truffle with the most personality. I said that I was not for sale.”', 'There are two phones, a ring of light and an apron without a stain on it.'],
    choices: [{ label: 'The ugliest one', does: '$100 for you. Reputation up' }, { label: 'The best one, at a price', does: '$400 for you' }],
    outcomes: { first: 'It has a nose, two chins and a look of Trevor. By evening it has more friends than you.', second: 'It is filmed from all sides, and grated over chips.' },
    truth: 'We made this one up, apron and all.',
  },
  gaston: {
    title: 'Gaston’s holiday', who: 'trevor',
    told: ['“He’s retired. He only wants a bed, and to be left alone with his thoughts.”', 'Gaston is a truffle pig, or was. He looks past you at the trees, and sighs.'],
    choices: [{ label: 'Take him in', does: '$100 for you. He shows you a good block, and eats what is in it this winter' }, { label: 'He snores', does: 'Costs nothing' }],
    outcomes: { first: 'He walks through the orchard once, sits down, and will not be moved. That will be the block.', second: 'Trevor takes him home. You can hear them both for a while.' },
    truth: 'We made this one up. Gaston would say the same of us.',
  },
  ...SOUTH,
  ...ROPED.EVENTS,
  ...TRAPPED?.EVENTS ?? { fair: UNTOLD, shiny: UNTOLD },
};
/** What goes before the name of the block that somebody has picked out. */
export const NAMED: Readonly<Partial<Record<StoryId, string>>> = { roots: 'It is block', gaston: 'He sits in block' };
/** What comes back later. The ledger has the sums. */
export const STORY_TALES = {
  friends: 'The neighbours remember their fence. They come after the storm with hammers and with friends, and your bill is the smaller for it.',
  bankHeld: 'The bank by the creek has held. There are leaves on the willow poles.',
  bankFell: 'The bank by the creek has come down after all, across the track, and the digger has to be paid.',
  tip: 'The orchard that gave up has found its first truffle, at the ring that you had seen. The new owner sends money for the tip.',
  tests: 'The people of the survey remember an honest answer. They have tested some of your roots for nothing.',
  printed: 'The survey is printed, with your answer in it. People who know your orchard have read it too.',
  favour: 'Trevor is here about that spare load. He calls it a favour. It is one that has to be paid for.',
  page: 'The first truffle, and so the tin may be opened. There is money in it, and a page of Mags’s: “I knew that it would be you. Do not tell Ferris where.”',
  heardRight: 'Ferris listened well: his block was among the best this winter. He takes the stethoscope to dinner.',
  heardWrong: 'There was nothing out of the ordinary in the block that Ferris had named. The roots, he says, were joking.',
  robbed: 'There were visitors in the night, and what they took was worth a good slice of this winter.',
  spared: 'There were new prints round the orchard this winter, but nobody came in.',
  heard: 'Word has gone round of the car park, and that you drove on. People think well of you.',
  quiet: 'Nobody has said a word about the car park. You have stopped listening for it.',
  talked: 'Somebody has talked about the car park. People are polite to you, and count their change.',
  kept: 'The buyer is as good as his word. It is the largest this year, and he pays what he named.',
  broken: 'There was a larger one after all. The buyer is sorry, and pays what is left of his interest.',
  rot: 'It was a wet winter again, and part of the harvest rotted where it lay.',
  noticed: 'Somebody has noticed that your name is not on that oil, and says so wherever they eat.',
  label: 'Somebody has turned the bottle round and read the label. It is your name that they remember.',
  gaston: 'Gaston has gone home, a little rounder. In his block there is nothing left to find this winter.',
} as const;
