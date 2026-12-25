import { useState, type ReactElement } from 'react';
import type { Game } from '../Game';
import { Sheet } from './Parts';
import { HomeScreen } from './Phone';
import { useSure } from './useSure';

function Switch({ name, line, on, flip }: { readonly name: string; readonly line: string; readonly on: boolean; readonly flip: () => void }): ReactElement {
  return <button type="button" role="switch" aria-checked={on} className="switch" onClick={flip}><span><b>{name}</b><small>{line}</small></span><i aria-hidden="true" /></button>;
}
export function SettingsScreen({ game }: { readonly game: Game }): ReactElement {
  const { asked, ask } = useSure<'clear'>(), [cleared, setCleared] = useState(false), { sound, patient, large } = game.profile.settings;
  return (
    <Sheet title="Settings" solid>
      <Switch name="Sound" line="Everything you hear can also be seen" on={sound} flip={() => { game.set({ sound: !sound }); }} />
      <Switch name="Patient dogs" line="They wait to be praised, and never dig on their own" on={patient} flip={() => { game.set({ patient: !patient }); }} />
      <Switch name="Larger text" line="For small screens and long days" on={large} flip={() => { game.set({ large: !large }); }} />
      <Switch name="Less movement" line="No drifting leaves, no talking faces" on={game.calm} flip={() => { game.set({ calm: !game.calm }); }} />
      <HomeScreen />
      <button type="button" className={`go whole ${asked === null ? 'dim' : 'hot'}`} disabled={cleared} onClick={() => { ask('clear', () => { setCleared(true); game.forget(); }); }}>{cleared ? 'All forgotten' : asked === null ? 'Clear the save' : <>Forget everything?<small>The orchard, the Almanac and your notes</small></>}</button>
      <button type="button" className="go whole" onClick={() => { game.back(); }}>Done</button>
    </Sheet>
  );
}
