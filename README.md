# Top Floor

Interview prep you play on your phone. The tower has eleven floors, one for each topic, and an interview room on the roof. Each question is a window: it half lights when you answer right, and lights fully when you are right again on a later day.

- **Play**: eight questions. A missed one comes back before the round ends, and again on later days.
- **Speed run**: 60 seconds of "is this the right answer?"
- **Flashcards**: for each floor.
- **Interview room**: say your answer out loud against a 90 second clock, then tick the key points you covered.

Progress stays in the browser. After the first visit it works offline, and you can add it to your home screen.

## Run it

```bash
npm start      # http://localhost:4173
npm test       # also runs every Python and SQL question and compares the output (needs python3)
```

There is no build step and there are no dependencies. Questions are in `questions.js`, and the review schedule is in `progress.js`.

## Where the topics come from

Public reports from Mozark candidates (projects, Python, REST methods, SQL joins, core CS, and explaining an approach with its complexity), the PR-based hiring drive, general SDET interview guides, and the Optics Framework code. The reports are few, so use them as a guide, not as a list of what will be asked.

Fonts: Barlow, SIL Open Font License.
