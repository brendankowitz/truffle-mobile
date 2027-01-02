import { useState, type ReactElement } from 'react';
import { NEWS_WORDS } from '../../story/news';
import { has } from '../audio/recorded';
import type { Game } from '../Game';
import { shownNotes } from '../news';
import { News } from './News';
import { Sheet, Unsaved } from './Parts';
import { HomeScreen } from './Phone';
import { useSure } from './useSure';

function Switch({ name, line, on, flip, fixed = false }: { readonly name: string; readonly line: string; readonly on: boolean; readonly flip: () => void; readonly fixed?: boolean }): ReactElement {
  return <button type="button" role="switch" aria-checked={on} className="switch" disabled={fixed} onClick={flip}><span><b>{name}</b><small>{line}</small></span><i aria-hidden="true" /></button>;
}
export function SettingsScreen({ game }: { readonly game: Game }): ReactElement {
  const { asked, ask } = useSure<'clear'>(), [cleared, setCleared] = useState<boolean | null>(null), { sound, music, voices, patient, large } = game.profile.settings, [reading, setReading] = useState(false), notes = shownNotes();
  if (reading) return <News solid notes={notes} close={() => { setReading(false); game.readNews(); }} />;
  return (
    <Sheet title="Settings" solid>
      <Unsaved saves={game.saves} says="Nothing is saved, these settings included" />
      <Switch name="Sound" line="Everything you need to hear can also be seen" on={sound} flip={() => { game.set({ sound: !sound }); }} />
      {has('music') && <Switch name="Music" line="Made with AI, by Suno" on={sound && music} fixed={!sound} flip={() => { game.set({ music: !music }); }} />}
      {has('voice') && <Switch name="Voices" line="Made with AI, by ElevenLabs" on={sound && voices} fixed={!sound} flip={() => { game.set({ voices: !voices }); }} />}
      <Switch name="Patient animals" line="They wait to be praised and never dig on their own, and the camera waits too" on={patient} flip={() => { game.set({ patient: !patient }); }} />
      <Switch name="Larger text" line="For small screens and long days" on={large} flip={() => { game.set({ large: !large }); }} />
      <Switch name="Less movement" line={game.phoneCalm ? 'Your phone asks for this' : 'No drifting leaves, no talking faces'} on={game.calm} fixed={game.phoneCalm} flip={() => { game.set({ calm: !game.calm }); }} />
      <HomeScreen />
      {notes.length > 0 && <button type="button" className="switch" data-testid="news" onClick={() => { setReading(true); }}><span><b>{NEWS_WORDS.open}</b><small>{NEWS_WORDS.line}</small></span></button>}
      {game.kept && <button type="button" className={`go whole ${asked === null ? 'dim' : 'hot'}`} disabled={cleared === true} onClick={(event) => { setCleared(null); ask(event, 'clear', () => { setCleared(game.forget()); }); }}>{cleared ? 'All forgotten' : asked === null ? 'Clear the save' : <>Forget everything?<small>The orchard, the Almanac and your notes</small></>}</button>}
      {cleared === false && <p className="red" role="alert">The save could not be cleared. Everything is still there.</p>}
      <button type="button" className="go whole" onClick={() => { game.back(); }}>Done</button>
    </Sheet>
  );
}
