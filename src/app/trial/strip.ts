/** The line above a test game that says what it is. It has a place of its own, so it lies over nothing, and the game has the rest of the screen. */
import { TRIAL } from '../../story/trial';
import './strip.css';

export function strip(wrong: readonly string[]): void {
  const line = document.createElement('div'), name = document.createElement('b'), back = document.createElement('a');
  line.id = 'trial'; name.textContent = TRIAL.name; back.textContent = TRIAL.back;
  // The same address without what was asked for.
  back.href = location.pathname;
  line.append(name, back);
  if (wrong.length > 0) {
    const row = document.createElement('div'), told = document.createElement('p'), close = document.createElement('button');
    told.setAttribute('role', 'status'); told.textContent = wrong.join(' ');
    close.type = 'button'; close.textContent = TRIAL.close; close.addEventListener('click', () => { row.remove(); back.focus(); });
    row.append(told, close); line.append(row);
  }
  const root = document.getElementById('root');
  root?.before(line);
  // Two panels are measured by the screen, and it is less by this line.
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { document.body.style.setProperty('--trial', `${String(line.getBoundingClientRect().height)}px`); }).observe(line, { box: 'border-box' });
}
