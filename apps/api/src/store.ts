import type { EvalSummary, PatchProposal } from '@patch-test-pilot/shared';

const patches = new Map<string, PatchProposal>();
let lastEval: EvalSummary | null = null;

export const store = {
  save(proposal: PatchProposal) {
    patches.set(proposal.id, proposal);
  },
  get(id: string) {
    return patches.get(id);
  },
  list() {
    return [...patches.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  saveEval(summary: EvalSummary) {
    lastEval = summary;
  },
  getEval() {
    return lastEval;
  },
};
