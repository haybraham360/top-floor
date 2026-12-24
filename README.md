# Top Floor

**Play it: https://top-floor-eight.vercel.app**

Interview prep you play on your phone. The tower has eleven floors, one for each topic, and an interview room on the roof. Each question is a window: it half lights when you answer right, and lights fully when you are right again on a later day.

## Every question teaches its answer

Each of the 131 questions opens with a short scene, such as a red build, a code review or a call with an interviewer. After you answer, or tap **Show me the answer**, you get:

1. **Why** it is the right answer.
2. **In plain words**: the idea with an everyday comparison.
3. **Say it like this**: a short, natural answer to say in an interview, with a button to hear it.

The 14 interview room questions have a model answer for each key point, and what to avoid. Square brackets mark what only you can fill in. You can also open every answer without playing: tap a floor, then **Read the answers**.

## Ways to play

- **Play**: eight questions. A missed one comes back before the round ends, and again on later days.
- **Speed run**: 60 seconds of "is this the right answer?", then the answers you missed.
- **Flashcards**: for each floor.
- **Interview room**: say your answer against a 90 second clock, then compare it with the model answer.

## Rewards

You earn coins for right answers, and more for saying an answer out loud. There are three daily goals, a bonus for each day in a row, eight trophies, and seven decorations to buy for your tower.

Progress stays in the browser. After the first visit it works offline, and you can add it to your home screen.

## Run it

```bash
npm start      # http://localhost:4173
npm test       # also runs every Python and SQL question and compares the output (needs python3)
```

There is no build step and there are no dependencies. Questions are in `questions.js`, their scenes and answers in the `answers*.js` files, the review schedule in `progress.js`, and the coins and trophies in `rewards.js`.

## Where the topics come from

Public reports from Mozark candidates (projects, Python, REST methods, SQL joins, core CS, and explaining an approach with its complexity), the PR-based hiring drive, general SDET interview guides, and the Optics Framework code. The reports are few, so use them as a guide. The scenes are written for practice: they are not questions that Mozark is known to have asked. This is a personal project, and it is not connected with Mozark.

Fonts: Barlow, SIL Open Font License.
