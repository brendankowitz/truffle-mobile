/** Mags's notebook on one side, and what is really known on the other. */
import { useState, type ReactElement } from 'react';
import { PAGE_IDS, PAGES, type Page } from '../../story/almanac';
import { PLACE_WORDS } from '../../story/places';
import type { Game } from '../Game';
import { Sheet, Unsaved } from './Parts';

export function Almanac({ game }: { readonly game: Game }): ReactElement {
  const { pages, unread, note } = game.profile, [side, setSide] = useState<'almanac' | 'notebook'>('almanac'), [open, setOpen] = useState<string | null>(unread[0] ?? null), [text, setText] = useState(note);
  return (
    <Sheet title={side === 'almanac' ? 'The Almanac' : 'Patient Ground'} label="Almanac" solid name="book">
      <div className="sides" role="tablist"><button type="button" role="tab" aria-selected={side === 'almanac'} onClick={() => { setSide('almanac'); }}>Almanac</button><button type="button" role="tab" aria-selected={side === 'notebook'} onClick={() => { setSide('notebook'); }}>Mags’s notebook</button></div>
      {side === 'almanac' ? (
        <>
          <p className="aside">What is known about truffles outside this game, with sources. {pages.length} of {PAGE_IDS.length} pages found.</p>
          <ul className="pages">{PAGE_IDS.map((id) => {
            const page: Page = PAGES[id], had = pages.includes(id), shown = open === id && had;
            if (!had) return <li key={id} className="blank">A blank page</li>;
            return (
              <li key={id} className={shown ? 'open' : ''}>
                <button type="button" aria-expanded={shown} onClick={() => { setOpen(shown ? null : id); }}>{page.title}{unread.includes(id) && <b className="new">new</b>}</button>
                {shown && <div>{page.text.map((line) => <p key={line}>{line}</p>)}{page.disputed === true && <p className="aside">Scientists do not agree on this.</p>}{page.game !== undefined && <p className="aside">In the game: {page.game}</p>}{page.source !== undefined && <a href={page.source.url} target="_blank" rel="noreferrer">{page.source.name}</a>}</div>}
              </li>
            );
          })}</ul>
        </>
      ) : (
        <div className="notebook">{PLACE_WORDS[game.profile.place].mags.map((line) => <p key={line}>{line}</p>)}<label htmlFor="note">Your line</label><textarea id="note" value={text} maxLength={400} rows={4} placeholder="Something the ground has taught you" onChange={(event) => { setText(event.target.value); }} onBlur={() => { game.write(text); }} /></div>
      )}
      <div className="foot"><Unsaved saves={game.saves} says="Nothing is saved, your notebook line included" /><button type="button" className="go whole" onClick={() => { if (text !== note) game.write(text); game.back(); }}>Close</button></div>
    </Sheet>
  );
}
