# The throw-away simulation of Teruel

Not part of the game, and as it was left. The `.txt` at the end of each name keeps the checks from reading it as code. It gave the figures in [orchards.md](../../orchards.md).

On commit `77e0500`, without the `.txt`: `git apply rules.diff`, put `beetles.ts` in `src/game`, `t.ts` and `r.test.ts` in `tests/balance`, and `r.py` and `run.sh` at the root. Then `bash run.sh new`, or `bash run.sh some ONLY=careful,learner N=200`.

The numbers that were played are `ROW` in `r.test.ts`. They replace those in `beetles.ts` and `rules.diff`. In the tables "careful" is `careful`, "without the slip" is `head`, "best crop only" is `crop`, "counts only" is `headCounts`, "same four blocks" is `spread`, and "learner" is `learner`.

In `beetles.ts` the 0.9 at most is taken after the factor of a guard. The game takes it before. That moves the wins by 0.7 points at most.
