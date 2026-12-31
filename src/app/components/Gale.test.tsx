/** The gale and the end of a run there, with examples of what the rules will give. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { EVENING, KNEW, WIND } from '../../story/quercy';
import { stubMedia } from '../drive.testkit';
import { AfterGale, KnewOfGale, Props, PropsTile, WindLine, type Gale } from './Gale';
import { KnewOfRope, type Sold } from './KnewOfRope';

vi.mock('../../story/apart', async () => ({ ROPED: await import('../../story/quercy') }));
const GALE: Gale = { wind: 'about', ready: false, hit: 13, saved: 10, bill: 9000 };
beforeEach(() => { stubMedia(); }); afterEach(cleanup);

it('says what the wind has in mind, with its odds, in the header and on the card of the props', () => {
  for (const wind of ['calm', 'about', 'gale'] as const) {
    const says = `Wind: ${WIND[wind].name}. A gale before the harvest: ${WIND[wind].odds}.`; render(<><WindLine wind={wind} /><Props wind={wind} able price="1 labour, $800" prop={vi.fn()} close={vi.fn()} /></>);
    expect(screen.getByTestId('wind')).toHaveTextContent(says); expect(screen.getAllByText(says)).toHaveLength(2); cleanup();
  }
});
it('opens the card first, and only its button props the limbs', () => {
  const open = vi.fn(), prop = vi.fn(), close = vi.fn(); render(<PropsTile wind="gale" ready={false} able cost={800} open={open} />); expect(screen.getByTestId('job-props')).toHaveTextContent('$800'); fireEvent.click(screen.getByTestId('job-props')); expect(open).toHaveBeenCalledOnce(); cleanup();
  render(<Props wind="gale" able price="1 labour, $800" prop={prop} close={close} />); expect(prop).not.toHaveBeenCalled(); fireEvent.click(screen.getByTestId('props')); expect(prop).toHaveBeenCalledOnce(); fireEvent.click(screen.getByText('Back')); expect(close).toHaveBeenCalled(); cleanup();
  render(<PropsTile wind="gale" ready able={false} cost={800} open={open} />); expect(screen.getByTestId('job-props')).toBeDisabled(); expect(screen.getByTestId('job-props')).toHaveTextContent('are propped');
});
it.each<readonly [string, Partial<Gale>, string, boolean]>([
  ['without props', {}, 'It broke limbs in 13 blocks on the windward side.', true], ['with props', { ready: true, hit: 3, bill: 2000 }, 'It broke limbs in 3 blocks on the windward side. The props kept it from 10 more.', true],
  ['one block, and nothing saved', { ready: true, hit: 1, saved: 0 }, 'It broke limbs in 1 block on the windward side.', true], ['no trees there', { hit: 0, saved: 0 }, EVENING.bare, false],
])('tells of the evening after it: %s', (_, gale, says, next) => {
  const done = vi.fn(); render(<AfterGale place="quercy" gale={{ ...GALE, ...gale }} still done={done} />); expect(screen.getByTestId('hit').textContent).toBe(`${EVENING.told} ${says}`); expect(screen.getByRole('dialog')).toHaveTextContent('everybody is well'); expect(screen.queryAllByText(EVENING.next)).toHaveLength(next ? 1 : 0); fireEvent.click(screen.getByTestId('goon')); expect(done).toHaveBeenCalledOnce();
});
it.each<readonly [string, Partial<Gale>, string]>([
  ['props', { ready: true }, 'There were props, and they saved 10 blocks.'], ['none', {}, `There were no props. They would have saved 10 blocks. ${KNEW.gale.could}`], ['out of a calm autumn', { wind: 'calm' }, `There were no props. They would have saved 10 blocks. ${KNEW.gale.luck}`], ['nothing to save', { ready: true, saved: 0 }, KNEW.gale.few.props],
])('says at the end what props did or would have done: %s', (_, gale, says) => { render(<KnewOfGale gale={{ ...GALE, ...gale }} />); expect(screen.getByTestId('knew-gale').textContent).toMatch(/^The forecast in autumn was .*: \d in \d+\. /); expect(screen.getByTestId('knew-gale').textContent.endsWith(says)).toBe(true); });

const day = (street: Sold['street'], level: Sold['level'], waited: boolean, better: 'rope' | 'offer' | 'same'): Sold => ({ street, level, waited, rope: better === 'rope', wrong: better === (waited ? 'offer' : 'rope') });
it('counts the days by street, and says what was missed', () => {
  render(<KnewOfRope asked={12} well={11} sold={[day('many', 'low', true, 'offer'), day('many', 'low', true, 'rope'), day('few', 'high', false, 'rope'), day('few', 'high', false, 'rope'), day('few', 'low', false, 'rope')]} />);
  expect(screen.getAllByRole('listitem').map((one) => one.textContent)).toEqual(['Few baskets: 3 market days. You never waited. The rope was better 3 times.', 'Many baskets: 2 market days. You waited 2 times. The rope was better once.']);
  expect(screen.getByTestId('knew-end').textContent).toBe(`2 times you nodded to a high offer, and the rope was better. You were one basket short of twelve. ${KNEW.market.could}`);
});
it('has nothing to blame in a run without a wrong choice, also where both prices were the same', () => { render(<KnewOfRope asked={12} well={12} sold={[day('some', 'high', true, 'same'), day('some', 'high', false, 'same'), day('some', 'low', false, 'offer')]} />); expect(screen.queryByTestId('knew-end')).toBeNull(); cleanup(); render(<KnewOfRope asked={12} well={12} sold={[day('some', 'low', true, 'offer')]} />); expect(screen.getByTestId('knew-end').textContent).toBe(KNEW.market.met); });
