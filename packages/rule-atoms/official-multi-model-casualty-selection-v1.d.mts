export type OfficialCasualtySelectionContractV1 = {
  candidateModelIds: string[];
  casualtyCount: number;
  orderedRemovalRequired: boolean;
  alreadyAllocatedModelIds?: string[];
  relevantModelEdges: {
    leftUnitId: string;
    rightUnitId: string;
    leftModelId: string;
    rightModelId: string;
    horizontalBaseGapMilliInches: number;
  }[];
};

export function inspectOfficialMultiModelCasualtySelectionV1(input: {
  targetPieceId: string;
  selectionContract: OfficialCasualtySelectionContractV1;
  casualtyModelIds: string[];
  complete: boolean;
}): {
  valid: boolean;
  complete?: boolean;
  legalNextModelIds: string[];
};
