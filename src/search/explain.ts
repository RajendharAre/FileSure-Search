import type { Candidate } from "./scoring";
import type { PreparedQuery } from "./query";

/**
 * Step 11 of searching: say, in plain words, why a company was returned.
 *
 * The reasons are built from the same data that produced the match, so the explanation
 * cannot disagree with the ranking. Each reason corresponds to a real token match
 * (exact, prefix, or typo-tolerant), a real field (current or former name), or a real
 * unmatched word.
 */
export function explainCandidate(candidate: Candidate, query: PreparedQuery): string[] {
  const company = candidate.record.company;
  const reasons: string[] = [];

  switch (candidate.tier) {
    case "CIN_EXACT":
      return ["Matched the CIN exactly"];
    case "CIN_PREFIX":
      return [`Matched the start of the CIN (${query.cin?.value ?? ""})`];
    case "CURRENT_EXACT":
      return ["Matched current name"];
    case "FORMER_EXACT":
      return [`Matched former name: ${company.formerName ?? ""}`];
    default:
      break;
  }

  // Name-based matches that are not exact: say which field matched, then how each word matched.
  if (candidate.matchedField === "former") {
    reasons.push(`Matched former name: ${company.formerName ?? ""}`);
  } else {
    reasons.push("Matched current name");
  }

  for (const match of candidate.evaluation?.matches ?? []) {
    if (match.kind === "fuzzy") {
      const swapped = match.transposed ? " (letters swapped)" : "";
      reasons.push(`Typo-tolerant match: "${match.queryToken}" matched "${match.recordToken}"${swapped}`);
    } else if (match.kind === "prefix") {
      reasons.push(`Prefix match: "${match.queryToken}" is the start of "${match.recordToken}"`);
    }
  }

  if (candidate.tier === "PARTIAL" && candidate.evaluation) {
    const e = candidate.evaluation;
    reasons.push(`Partial match: ${e.matchedCount} of ${e.consideredCount} words found`);
    if (e.unmatchedQueryWords.length > 0) {
      reasons.push(`Not found: ${e.unmatchedQueryWords.map((w) => `"${w}"`).join(", ")}`);
    }
  }

  return reasons;
}
