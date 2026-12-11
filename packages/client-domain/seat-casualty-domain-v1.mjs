export const BOARD_CASUALTY_KINDS = new Set([
  "official_selected_roster_ranged_casualty_selection_v1",
  "official_blast_template_casualty_selection_v1",
  "official_selected_roster_melee_casualty_selection_v1",
]);

export function seatCasualtyDomain(domains, seat, current) {
  if (!current || !['player1','player2'].includes(seat)) return undefined;
  return domains.find(row => {
    if (!row.pieceId || !BOARD_CASUALTY_KINDS.has(row.parameterKind)) return false;
    let raw = row.raw;
    while (raw && !raw.sideKey) raw = raw.sourceDomain ?? raw.constraints?.delegateDomain;
    return raw?.sideKey === seat;
  });
}
