import {
  inspectOfficialMultiModelCasualtySelectionV1,
  type OfficialCasualtySelectionContractV1,
} from "../../../../packages/rule-atoms/official-multi-model-casualty-selection-v1.mjs";

type CasualtyOption = { selectionHash: string; casualtyModelIds: string[] };
type CasualtyDomain = {
  parameterSchema?: {
    required?: string[];
    casualtySelectionHash?: { enum?: string[] };
  };
  constraints?: {
    casualtyCount?: number;
    legalSelections?: CasualtyOption[];
    selectionContract?: OfficialCasualtySelectionContractV1;
  };
};

export function inspectBoardCasualtySelection(domain: CasualtyDomain, targetPieceId: string, selected: string[]) {
  const { casualtyCount: count, legalSelections = [], selectionContract } = domain.constraints ?? {};
  if (!Number.isSafeInteger(count) || count == null || count < 1) return null;
  if (domain.parameterSchema?.required?.includes("casualtyModelIds") && selectionContract) {
    const inspection = inspectOfficialMultiModelCasualtySelectionV1({
      targetPieceId, selectionContract, casualtyModelIds: selected, complete: false,
    });
    return { count, next: inspection.legalNextModelIds,
      parameters: inspection.valid && inspection.complete ? { casualtyModelIds: selected } : null };
  }
  const hashes = new Set(domain.parameterSchema?.casualtySelectionHash?.enum);
  const compatible = legalSelections.filter(option => Array.isArray(option.casualtyModelIds)
    && hashes.has(option.selectionHash) && selected.every((id, index) => id === option.casualtyModelIds[index]));
  const next = Array.from(new Set(compatible.flatMap(option => option.casualtyModelIds.slice(selected.length, selected.length + 1))));
  const completed = compatible.find(option => option.casualtyModelIds.length === selected.length);
  return { count, next, parameters: completed ? { casualtySelectionHash: completed.selectionHash } : null };
}
