/** Work on the blocks: pick a job, tap the blocks, do it. Or tap a block and hear what is known of it. */
import type { ReactElement } from 'react';
import { GROUND, JOBS, seasonOf, STOCKS, TREES, TREES_A_BLOCK, WATER, yearOf, type JobId, type Stock, type Tree } from '@game/content';
import { ageOf, expectedPh, isRinged, spread } from '@game/ground';
import type { Block, GameState } from '@game/state';
import { fits, isLimeHalf } from '@game/step';
import { nameOf } from '@render/layout';
import type { Game } from '../Game';
import { canWork, type Work } from '../works';
import { SWEET_TOP } from '../../story/water';
import { count, dollars, drinkOf, isOldOak, isSour, JOB_WORDS, limedOut, limedOutWords, searchedNow, searchedWords, springComes, STOCK_WORDS, treeName, treeWords, whyNot, yearNameOf } from '../words';
import { hasStrip, scorchedWords, Strip, StripTile } from './Flown';
import { Picture } from './Parts';
import { Picks } from './Picks';
import { hasMore, MoreJob, MoreTraps } from './Beetled';
import { hasProps, OldOaks, PropsJob, PropUp, pruneOf } from './Roped';

export function Ground({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const { held, chosen } = game, block = chosen === null ? undefined : state.blocks[chosen];
  if (held !== null) return <Holding game={game} state={state} held={held} />;
  if (game.strip && hasStrip(state)) return <Strip game={game} state={state} />;
  if (game.strip && hasProps(state)) return <PropUp game={game} state={state} />;
  if (game.strip && hasMore(state)) return <MoreTraps game={game} state={state} />;
  if (block !== undefined) return <Known game={game} state={state} block={block} />;
  const planted = state.blocks.some(({ tree }) => tree !== null), bare = state.blocks.some(({ tree }) => tree === null);
  const jobs = (Object.keys(JOBS) as JobId[]).filter((job) => (job === 'lime' ? bare && isSour(state) : job === 'plant' ? bare : job === 'soil' ? true : planted)), straw = state.water !== null && planted && seasonOf(state.season) === 'summer', tiles = jobs.length + (straw ? 1 : 0) + (hasStrip(state) || hasProps(state) || hasMore(state) ? 1 : 0);
  return (
    <div className="tiles" style={{ gridTemplateColumns: `repeat(${tiles > 4 ? Math.ceil(tiles / 2) : tiles}, 1fr)` }}>{jobs.map((job) => {
      const open = state.blocks.filter((one) => fits(state, job, one)).length, { price } = JOBS[job], why = job === 'plant' && seasonOf(state.season) === 'summer' ? 'Too hot' : job === 'top' && open === 0 ? (limedOut(state).now > 0 ? 'Next season' : springComes(state) ? 'In spring' : 'All done') : job === 'lime' && open === 0 && state.blocks.some(({ tree, limed, doses }) => tree === null && limed && doses < GROUND.doses) ? (seasonOf(state.season) !== 'winter' ? 'Next season' : springComes(state) ? 'In spring' : 'All done') : job === 'traps' && !state.blocks.some(({ known }) => known.mating !== null) ? 'Test roots first' : open === 0 ? 'All done' : null;
      return <button key={job} type="button" className="tile" data-testid={`job-${job}`} disabled={open === 0 || state.labour < 1} onClick={() => { game.hold(job); }}><Picture name={`icon-${job === 'top' ? 'lime' : job}`} /><b>{JOB_WORDS[job].name}</b><small>{why ?? (job === 'plant' ? `from ${dollars(STOCKS.diy.price * TREES_A_BLOCK)}` : price === 0 ? 'Free' : `${dollars(isLimeHalf(state) && (job === 'lime' || job === 'top') ? price / 2 : price)} a block`)}</small></button>;
    })}{straw && <Straw game={game} state={state} />}<StripTile game={game} state={state} /><PropsJob game={game} state={state} /><MoreJob game={game} state={state} /></div>
  );
}
function Straw({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const open = state.blocks.some((block) => canWork(state, 'straw', block));
  return <button type="button" className="tile" data-testid="job-straw" disabled={!open || state.labour < 1} onClick={() => { game.hold('straw'); }}><Picture name="tile-straw" place={state.place} /><b>{JOB_WORDS.straw.name}</b><small>{open ? `${dollars(WATER.straw.cost / WATER.straw.blocks)} a block` : 'All done'}</small></button>;
}
const pictureFor = (job: Work): string => (job === 'straw' ? 'tile-straw' : `icon-${job === 'top' ? 'lime' : job}`);

function Holding({ game, state, held }: { readonly game: Game; readonly state: GameState; readonly held: NonNullable<Game['held']> }): ReactElement {
  const { job, blocks, tree, stock } = held, { labour, cash } = game.bill(), all = game.openBlocks?.length ?? 0;
  const out = job === 'top' ? limedOutWords(state) : '', capped = game.capped.length > 0, prune = job === 'tend' ? pruneOf(state) : null;
  return (
    <div className="holding">
      <div className="top"><Picture name={pictureFor(job)} place={state.place} /><div><b>{JOB_WORDS[job].name}</b><small className="why" role="status">{game.refused ?? (capped ? `${out === '' ? 'Past 8.3 is too much' : out.replace(/^.*: /, '')}. All skips ${GROUND.cap}` : out === '' ? job === 'top' && !isSour(state) ? SWEET_TOP : prune !== null ? `${JOB_WORDS[job].does}. ${prune.does}` : JOB_WORDS[job].does : out)}</small></div><button type="button" className="link" onClick={() => { game.hold(null); }}>Back</button></div>
      {prune !== null && <p className="aside prune">{prune.more}</p>}
      {job === 'plant' && (
        <>
          <Picks className="trees" name="Tree" of={Object.keys(TREES) as Tree[]} chosen={tree} pick={(one) => { game.choose({ tree: one }); }}>{(one) => <><b>{treeWords(state, one).name}</b><small>{treeWords(state, one).does}</small></>}</Picks>
          <Picks name="Seedlings" of={Object.keys(STOCKS) as Stock[]} chosen={stock} pick={(one) => { game.choose({ stock: one }); }}>{(one) => <><b>{STOCK_WORDS[one].name}</b><small>{dollars(Math.round(STOCKS[one].price * TREES_A_BLOCK * (state.perks.treesOff ? 0.85 : 1)))}</small></>}</Picks>
          <p className="aside"><span className="short">{treeWords(state, tree).does}. </span>{STOCK_WORDS[stock].does}.</p>
        </>
      )}
      <div className="row"><button type="button" className="go dim" data-testid="all" disabled={all === 0 || (blocks.length === 0 && game.most.length === 0 && game.capped.length > 0)} onClick={() => { game.markAll(); }}>{blocks.length > 0 && (blocks.length === game.most.length || game.most.length === 0) ? 'None' : 'All'}</button>
        <button type="button" className="go" data-testid="do" disabled={blocks.length === 0} onClick={() => { game.doHeld(); }}>{blocks.length === 0 ? 'Pick the blocks' : <>{JOB_WORDS[job].name}{job === 'traps' ? ' to' : ''} {count(blocks.length, 'block')}<small>{count(labour, 'labour', 'labour')}{cash > 0 ? `, ${dollars(cash)}` : ''}</small></>}</button></div>
    </div>
  );
}

const between = ({ lo, hi }: { readonly lo: number; readonly hi: number }): string => (hi === 0 ? 'None' : `${lo} to ${hi}%`);
/** What the pH is on a line from sour to sweet, with the stretch that truffle wants, and where one more dressing of lime would take it. */
function Scale({ ph, about, next }: { readonly ph: number | null; readonly about: boolean; readonly next: number | null }): ReactElement {
  const at = (value: number): string => `${Math.max(1, Math.min(99, ((value - 5.5) / 3.5) * 100))}%`, further = next !== null && ph !== null && next > ph ? next : null;
  return (
    <div className="scale" role="img" aria-label={`${ph === null ? 'pH not tested' : `pH ${about ? 'about ' : ''}${ph.toFixed(1)}`}. Good is ${GROUND.full} to ${GROUND.most}.${further === null ? '' : ` More lime now would make it about ${further.toFixed(1)}.`}`}>
      <i className="good" style={{ left: at(GROUND.full), right: `calc(100% - ${at(GROUND.most)})` }} />
      {further !== null && <i className="next" style={{ left: at(further) }} />}
      {ph !== null && <i className="now" style={{ left: at(ph) }} />}
      {[6, 7, GROUND.full, GROUND.most, 9].map((one) => <small key={one} style={{ left: at(one) }}>{one}</small>)}
    </div>
  );
}
/** What the card would say of the pH after one more dressing. The rules work it out, on a copy. */
function phAfter(block: Block, job: 'lime' | 'top', season: number): number | null {
  const copy = { ...block, known: { ...block.known } };
  spread(copy, job, season);
  return expectedPh(copy, season);
}
function Known({ game, state, block }: { readonly game: Game; readonly state: GameState; readonly block: Block }): ReactElement {
  const { tree, stock, known, id } = block, old = (at: number): string => (state.season - at > 7 ? ` (${yearNameOf(at, state.place)})` : '');
  const age = tree === null ? 0 : ageOf(block, state.season), searched = tree === null ? '' : searchedWords(block, state), done = searchedNow(block, state), scorched = scorchedWords(state, block);
  // Once lime has gone on, the last test is no longer what to go by.
  const ph = expectedPh(block, state.season), since = (known.ph?.added ?? 0) > 0;
  const lime = tree === null ? 'lime' : 'top', dry = drinkOf(state, block), lean = tree === null && !isSour(state), more = !lean && fits(state, lime, block), next = more ? phAfter(block, lime, state.season) : null;
  return (
    <div className="known">
      <div className="top"><div><b>Block {nameOf(id)}</b><small>{tree === null ? `Bare ground${block.doses > 0 ? `, limed ${count(block.doses, 'time')}` : ''}` : `${treeName(state, block)}, ${stock === null ? 'here before you' : STOCK_WORDS[stock].name.toLowerCase()}${isOldOak(state, block) ? '' : `, ${age === 0 ? 'just planted' : count(age, 'year')}`}`}</small></div><button type="button" className="link" onClick={({ detail }) => { game.tapBlock(id); if (detail === 0) document.querySelector<HTMLElement>(`[data-testid=block-${id}]`)?.focus(); }}>Back</button></div>
      <Scale ph={ph} about={since} next={next} />
      <dl>
        <div><dt>pH</dt><dd className={ph !== null && (ph < GROUND.full || ph > GROUND.most) ? 'red' : ''}>{known.ph === null || ph === null ? 'Not tested' : since ? <>about {ph.toFixed(1)} <small>limed since the test</small></> : `${ph.toFixed(1)}${old(known.ph.at)}`}</dd></div>
        <div><dt>Water</dt><dd className={dry.startsWith('Dry') || dry.startsWith('None') ? 'red' : ''}>{dry !== '' ? dry : known.water === null ? 'Not tested' : known.water.value < 30 ? 'Dry' : known.water.value > 60 ? 'Plenty' : 'Enough'}</dd></div>
        {tree !== null && <><div><dt>Black truffle</dt><dd>{known.roots === null ? 'Not tested' : between(known.roots) + old(known.roots.at)}</dd></div><div><dt>Other truffle</dt><dd className={(known.rival?.hi ?? 0) > 0 ? 'red' : ''}>{known.rival === null ? 'Not tested' : between(known.rival)}</dd></div><div><dt>Mating types</dt><dd>{known.mating === null ? 'Not tested' : `${known.mating.value} to ${100 - known.mating.value}`}</dd></div></>}
      </dl>
      {scorched.length > 0 && <p data-testid="scorched"><b>{scorched[0]}</b> {scorched.slice(1).join(' ')}</p>}
      {scorched.length === 0 && <OldOaks state={state} block={block} />}
      {/* A searched block's clues would only invite somebody there again. */}
      <p className="aside">{!done && <>{isRinged(block) ? 'A bare ring. The fungus is doing well.' : block.flies ? 'Small flies hang over the ground.' : tree !== null && block.barren === 0 && yearOf(state.season) >= 4 ? 'No ring yet.' : tree !== null && !block.tended ? 'Weeds.' : 'Nothing to see.'}{block.flies && isRinged(block) ? ' Small flies hang over it.' : ''} </>}<span data-testid="searched">{searched}</span>{!more && !lean && <span data-testid="limed"> {whyNot(state, lime, block)}.</span>}</p>
    </div>
  );
}
