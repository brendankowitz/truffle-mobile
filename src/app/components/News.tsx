/** What came with the updates, on a sheet with one button. */
import { useEffect, type ReactElement } from 'react';
import { cardOf, urlOf } from '@render/urls';
import { NEWS_WORDS, type Note } from '../../story/news';
import { dayOf } from '../news';
import { Sheet } from './Parts';

export function News({ notes, close, solid = false }: { readonly notes: readonly Note[]; readonly close: () => void; readonly solid?: boolean }): ReactElement {
  useEffect(() => {
    const leave = ({ key }: KeyboardEvent): void => { if (key === 'Escape') close(); };
    document.addEventListener('keydown', leave);
    return () => { document.removeEventListener('keydown', leave); };
  }, [close]);
  return (
    <Sheet title={NEWS_WORDS.title} name="news" solid={solid}>
      {notes.map(({ id, date, title, text, picture, place }) => {
        // A note on an orchard without a picture of its own has that of the card of its gate.
        const src = picture !== undefined ? urlOf(picture) : place !== undefined ? cardOf(place) : '';
        return (
          <article key={id}>
            {/* The words never wait for it, and a picture that does not come takes no room. */}
            {src !== '' && <img src={src} alt="" draggable={false} className={picture === undefined ? 'gate-card' : ''} onError={({ currentTarget }) => { currentTarget.hidden = true; }} />}
            <div><small><time dateTime={date}>{dayOf(date)}</time></small><h3>{title}</h3><p>{text}</p></div>
          </article>
        );
      })}
      <div className="foot"><button type="button" className="go whole" data-testid="news-close" onClick={close}>{NEWS_WORDS.close}</button></div>
    </Sheet>
  );
}
