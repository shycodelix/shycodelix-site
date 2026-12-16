/* The model ids the router ships, read from the router itself so the check and
   the pool cannot drift: one list, one source of truth. */
import { buildPool } from "../lib/llm/router.js";

export const PROVIDERS_FOR_CHECK = buildPool({ OPENROUTER_API_KEY: "present" })
  .filter((lane) => lane.id.startsWith("openrouter:"))
  .map((lane) => lane.model);
