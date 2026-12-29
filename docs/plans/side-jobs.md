# Side jobs, story events and stars

What fills the years before the first truffle. [The measurements](pace.md) show how empty they are. The owner agreed on 29 December 2026 to about twenty story events, three stars for an orchard, and animals and wishes as small aims, and asked for side jobs that earn a little while the truffles grow. Nothing of it is built. The amounts below were played by simulated players, not by people.

## The photograph

**In one sentence:** an animal comes by, you tap it, you wait for the good moment, and you take one picture.

**What it gives:** ten to twenty seconds of looking closely, something to show for it, and a little money when there is least of it.

### How it goes

| Moment | On the screen | The player |
|---|---|---|
| It is there | The animal sits somewhere on the land, away from the buttons and the blocks' signs. A line above the jobs says so too: "A fantail by the gate" | Taps the animal or the line, or leaves it. It stays all season |
| The camera | A frame with the animal, large. Two buttons: "Take it" and "A step nearer" | Watches |
| Waiting | The animal goes from one moment to the next, eight in all, each for about two seconds. It turns its back, hops half out of the frame, looks up, feeds | Waits, steps nearer once, and taps once |
| Too near | It looked straight at you, and you moved. It goes | "Off it went. Another time." |
| The picture | The picture stands still, with what is in it ticked: whole, facing you, doing something, close | "Keep it" |
| Paid | "The paper takes it: $120." The Almanac has a new page | Goes back to work |

- **What is in the picture is all that counts,** and all of it can be seen before the tap. There is no hidden luck in the grade.
- **"A step nearer"** can be used once. While the animal is busy it comes closer into the frame. While it is looking up at you, it leaves. Nothing else makes it leave early, and after the eighth moment it goes on its way. Whoever has not tapped by then has no picture and no loss.
- **Leaving the camera** without a picture lets the animal go too. The card says that before.
- **It costs no labour.** It is a pause, not a job.
- The animal is never called, fed, chased or touched.

### Never the same twice

Each moment is drawn from the visit's own seed: whole in the frame or not, facing or not, doing something or not, looking up or not. No two in a row are alike. What "doing something" is belongs to the kind. What the animals do is to be checked with a source for each kind, like any other fact:

- **Fantail:** turns in the air after an insect. It [follows people for the insects they stir up](https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka).
- **Ruru:** turns its head, or takes a moth. It [hunts large insects by night](https://www.nzbirdsonline.org.nz/species/morepork).
- **Kererū:** reaches for a fruit it can hardly get. It [swallows large fruit whole](https://www.sciencelearn.org.nz/resources/2719-kereru-our-native-pigeon). (Extract: read in a search result, not on the page.)

The first build needs six kinds. Which six, and how they look, is for the page on visitors.

### For everybody

- **One moment at a time.** With "calm" on, or by a button in the camera itself, the moments do not run. Each stands still until the player taps "Wait" or "Take it". There is no going back. The odds are the same.
- **In words.** Each moment has a line that is read out: "Half out of the frame. Its back to you. Feeding." With that, the photograph can be taken without seeing the screen.
- **A late thumb.** For a third of a second after a change, a tap still counts for the moment before.
- Colour alone never tells anything, and no sound is needed.

### The numbers to build

```ts
export const PHOTO = {
  // Moments in a visit, and how long each stays when they run. The rules count moments and know no time.
  moments: 8, stays: 1_800,          // ms, app only
  // How often a moment is whole in the frame, facing you, doing something, and looking up at you.
  whole: 0.7, facing: 0.45, doing: 0.35, wary: 0.3,
  // What the paper pays for each thing that is in the picture: whole, facing, doing, close. $160 at most.
  mark: 40,
};
export const VISITS = {
  kinds: 6,
  // Never two seasons running. After that this often, and for certain after three empty ones before year 5.
  chance: 0.45, atMost: 3, untilYear: 5,
  // How often it is a kind that has not been photographed yet in this run, while there is one.
  fresh: 0.8,
};
```

- **The first picture of a kind is worth most.** The paper pays for it by what is in it. For a better one of the same kind it pays only the difference, and for one that is no better nothing. So it is a collection and not a mill: a run can bring $960 at the very most.
- Money is per run. **The best picture of each kind stays in the Almanac for good.**
- A visit never opens in a season with an event.

### What it brings

100,000 pictures by each kind of hand:

| Player | Things in the picture: 0, 1, 2, 3, 4 | Pays, for a first picture |
|---|---|---|
| Taps at any time | 11%, 38%, 39%, 12%, never | $60 |
| Goes nearer at once, without looking, then taps at any time | 30%, 8%, 27%, 27%, 8% | $70 |
| Waits for a good moment, never goes nearer | 1%, 3%, 35%, 61%, never | $102 |
| Waits, and goes nearer when it is busy | 0%, 1%, 3%, 51%, 45% | $136 |

So patience pays more than twice as much as haste. These players see at once what is in a moment. People will be somewhat slower.

Whole runs, 1,000 each:

| | No pictures | Any tap | Patient |
|---|---|---|---|
| Money from pictures, whole run | $0 | $469 | $887 |
| In each of years 1 to 4 | $0 | $65 to $84 | $133 to $191 |
| Learner, Gisborne: wins, Lifeline | 64%, 4% | 65%, 3% | 66%, 2% |
| Careful, Gisborne: wins, Lifeline | 91%, 14% | 90%, 10% | 91%, 9% |
| Learner, Bay: wins | 49% | 49% | 49% |
| Tester, Bay: wins | 70% | 70% | 70% |

An animal comes 1.4 times a year up to year 4. All six kinds are met in nearly every run of ten years, and most of the money comes before year 5, which is where it is wanted.

### What it changes in the code

| Where | What | Size |
|---|---|---|
| `src/game/photo.ts`, new | `PHOTO`, the eight moments from a seed, and the marks of a picture | Small |
| `src/game/state.ts` | `visit`: the kind and its seed, or `null`. `photos`: the best marks of each kind in this run. Empty seasons since the last visit | Small |
| `src/game/step.ts` | A visit is rolled when a season opens. One command, `photo`, with the moment of the step nearer and the moment of the tap. **The rules work out the marks from the seed themselves** and book the money, so the app cannot claim a better picture | Small |
| `src/progress/profile.ts` | The best picture of each kind: marks, seed and moment, enough to draw it again. A higher `VERSION`, and none for older saves | Small |
| `src/render` | The animal on the land, and the camera | Middle, and the art of six animals, which is the real work |
| App and `src/story` | The camera's buttons, the still version, the lines read out, the pages of the Almanac | Middle |

**The tests that must hold:**

1. The same seed gives the same eight moments, and no two in a row are alike.
2. The patient player gets at least one and a half times what any tap gets, over 10,000 pictures.
3. A step nearer while it looks up ends the visit without a picture. At any other moment it never does.
4. A second picture of a kind pays only the difference, and never takes money away.
5. No visit two seasons running, none with an event, and never more than three empty seasons in a row before year 5, over 1,000 runs. A season with an event does not count as empty.
6. Not looking at an animal changes nothing but the visit itself.
7. The still version and the running one give the same marks for the same choices.
8. Every moment of every kind has words.
9. The wins of the learner and the careful player rise by no more than 3 points through pictures alone.
