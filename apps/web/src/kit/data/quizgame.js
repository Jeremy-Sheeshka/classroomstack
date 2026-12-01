// The class quiz game's questions as a teacher types them: "Question | right answer | wrong | wrong".
// The answers are mixed up for the game, so the right one isn't always first.
import { seededRandom } from '@classroomstack/core';

/** Lines → questions for the server ({ q, options, answer, seconds }), skipping lines with no answers. */
export function parseQuiz(lines, seconds = 20, seed = 1) {
  const rng = seededRandom(seed);
  return lines.map((line) => line.split('|').map((x) => x.trim()).filter(Boolean)).filter((p) => p.length >= 3).slice(0, 50).map(([q, right, ...wrong]) => {
    const options = [right, ...wrong.slice(0, 3)].map((o) => o.slice(0, 80));
    for (let i = options.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [options[i], options[j]] = [options[j], options[i]]; }
    return { q: q.slice(0, 200), options, answer: options.indexOf(right.slice(0, 80)), seconds };
  });
}
