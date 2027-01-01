import { Component, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { browserStore, parseProfile, type ProfileStore } from '@progress/profile';
import { startAfresh, startedAfresh, worksAgain } from '../afresh';
import { slips } from '../slips';
import { isWrapped } from '../wrapped';
import { useSure } from './useSure';

/** The last resort. A bad release is likelier than a bad save, so clearing is offered only once the newest release has broken too. An app from a shop can only start the same one again, so it speaks of an update first. It asks twice, because it cannot be undone. */
function Broken({ clear, store }: { readonly clear: () => boolean; readonly store: ProfileStore }): ReactElement {
  const { asked, ask } = useSure<'clear'>(), sure = asked !== null, [tried] = useState(startedAfresh), [going, setGoing] = useState(false), [stuck, setStuck] = useState(false), [newer] = useState(() => !parseProfile(store.read()).writable);
  const wrapped = isWrapped();
  // The game is gone, and what it had to say of when a finger came down went with it.
  useEffect(() => slips.listen(document), []);
  return (
    <main className="tw">
      <div className="over solid" role="alert"><div className="sheet">
        <div className="center"><h2 className="red">Something broke</h2><p>{wrapped ? (tried ? 'It broke again.' : 'Try again, and the game picks up from your last save.') : tried ? `${newer ? 'This' : 'The newest'} version broke too.` : 'Try again while you have a connection. That fetches the newest version, and the game picks up from your last save.'}</p></div>
        <button type="button" className="go whole" disabled={going} onClick={() => { setGoing(true); startAfresh(true); }}>{going ? 'One moment' : 'Try again'}</button>
        {tried && <p className="aside">{newer ? `Your save is from a newer version. ${wrapped ? 'Update the app' : 'Close this window'} and open the game again.` : wrapped ? 'An update of the app may mend this, so look for one first. If there is none, the save may be damaged. Clearing it starts a new game, without your Almanac, your notes and your orchard.' : 'The save itself may be damaged. Clearing it starts a new game, without your Almanac, your notes and your orchard.'}</p>}
        {tried && !newer && <button type="button" className={`go whole ${sure ? 'hot' : 'dim'}`} onClick={(event) => { setStuck(false); ask(event, 'clear', () => { if (clear()) location.reload(); else setStuck(true); }); }}>{sure ? 'Really lose everything?' : 'Clear the save'}</button>}
        {stuck && <p className="red">The save could not be cleared. Everything is still there.</p>}
      </div></div>
    </main>
  );
}

/** What breaks because of a bad save or a bad release breaks sooner than this. */
const WORKS_MS = 60_000;
interface Props { readonly children: ReactNode; readonly broke: () => void; readonly clear: () => boolean; /** Where the save is. */ readonly store?: ProfileStore }
/** Catches whatever goes wrong while drawing the interface, which would otherwise leave the page blank. */
export class Boundary extends Component<Props, { readonly broken: boolean }> {
  override state = { broken: false };
  #works = 0;
  override componentDidMount(): void { this.#works = window.setTimeout(worksAgain, WORKS_MS); }
  override componentWillUnmount(): void { clearTimeout(this.#works); }
  static getDerivedStateFromError(): { broken: boolean } { return { broken: true }; }
  override componentDidCatch(): void { clearTimeout(this.#works); this.props.broke(); }
  override render(): ReactNode { return this.state.broken ? <Broken clear={this.props.clear} store={this.props.store ?? browserStore} /> : this.props.children; }
}
