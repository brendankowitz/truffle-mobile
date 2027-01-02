import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
// A save with an orchard and no news read is told of them over the title. The tests of all else are of a game whose updates had nothing to say; `src/app/news.test.tsx` takes the notes back.
vi.mock('./src/story/news', async (original) => ({ ...(await original<Record<string, unknown>>()), NEWS: [] }));
