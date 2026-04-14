import Problem from "../models/Problem.js";
import { starterProblems } from "../data/starterProblems.js";

export async function ensureStarterProblems() {
  const created = [];

  for (const problem of starterProblems) {
    let existing = await Problem.findOne({ slug: problem.slug });
    if (!existing) {
      existing = await Problem.create(problem);
    }
    created.push(existing);
  }

  return created;
}
