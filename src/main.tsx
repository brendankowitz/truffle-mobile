import '@fontsource/vollkorn/latin-900.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-800.css';
import { createRoot } from 'react-dom/client';
import { browserStore } from '@progress/profile';
import { App } from './app/App';
import { Boundary } from './app/components/Boundary';
import { Game } from './app/Game';
import { offline } from './app/offline';
import './app/app.css';

const root = document.getElementById('root');
if (root === null) throw new Error('The page has no #root');
const game = new Game(browserStore);
// Everything a phone needs to start without a net is fetched once the title is up. `vite dev` has no worker.
if (import.meta.env.PROD) {
  const quiet = game.watch(() => { if (game.screen === 'title') { quiet(); void offline.start(); } });
}
createRoot(root).render(<Boundary broke={() => { game.broke(); }} clear={() => { game.clear(); }}><App game={game} /></Boundary>);
