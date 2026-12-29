/** The picture of a wild animal, when one of them cannot be had. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { momentsOf, type Moment } from '@game/photo';
import { Wild } from './Wild';

afterEach(cleanup);
const LOST = 'The picture is not here just now.', moments = Array.from({ length: 50 }, (_, seed) => momentsOf(seed)).flat(), calm = moments.find(({ wary }) => !wary) as Moment, wary = moments.find((one) => one.wary) as Moment;
it('says so where a picture is lost, and shows the next one all the same', () => {
  const { container, rerender } = render(<Wild kind="weka" moment={calm} />), image = (): HTMLImageElement | null => container.querySelector('img');
  fireEvent.error(image() as HTMLImageElement); expect(screen.getByText(LOST)).toBeVisible(); expect(image()).toBeNull();
  rerender(<Wild kind="weka" moment={wary} />); expect(screen.queryByText(LOST)).toBeNull(); expect(image()).toHaveAttribute('src', expect.stringContaining('wild-weka-wary'));
  rerender(<Wild kind="weka" moment={calm} />); expect(screen.getByText(LOST)).toBeVisible();
});
