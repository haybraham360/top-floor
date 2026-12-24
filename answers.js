import { PART_1 } from "./answers-1.js";
import { PART_2 } from "./answers-2.js";
export { SPOKEN } from "./answers-interview.js";

/** "floor/question" to the scene it is asked in, the idea in plain words, and how to say it out loud. */
export const ANSWERS = Object.fromEntries(
  Object.entries({ ...PART_1, ...PART_2 }).map(([key, [scene, easy, spoken]]) => [key, { scene, easy, spoken }]));
