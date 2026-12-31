import '@fontsource/vollkorn/latin-900.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import { createRoot } from 'react-dom/client';
import { browserStore, type ProfileStore } from '@progress/profile';
import { App } from './app/App';
import { Boundary } from './app/components/Boundary';
import { Game } from './app/Game';
import { offline } from './app/offline';
import './app/app.css';

const at = document.getElementById('root') ?? fail();
function fail(): never { throw new Error('The page has no #root'); }
function start(store: ProfileStore, key?: string): Game {
  const game = new Game(store, key);
  // Everything a phone needs to start without a net is fetched once the title is up. `vite dev` has no worker.
  if (import.meta.env.PROD) {
    const quiet = game.watch(() => { if (game.screen === 'title') { quiet(); void offline.start(); } });
  }
  createRoot(at).render(<Boundary broke={() => { game.broke(); }} clear={() => game.clear()} store={store}><App game={game} /></Boundary>);
  return game;
}
// A test game has a save of its own, so the real one is not even looked at. Where its piece of the program does not come, index.html says so.
const { search } = location;
if (new URLSearchParams(search).has('test')) void import('./app/trial').then(({ open }) => { open(search, start); }); else start(browserStore);
