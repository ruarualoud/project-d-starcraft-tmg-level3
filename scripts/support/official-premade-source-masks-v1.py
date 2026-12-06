"""Offline, source-local terrain outlines; never supplies gameplay attributes.

Reviewed windows and colour families initialise GrabCut on the actual layout
ART. No icon registration, quota classification, closing, dilation or silent
component removal. Generated masks remain authoring candidates for review.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
# These are reviewed drawing colours, not terrain Size/elevation/keywords.
# HSV hue ranges use degrees, rather than OpenCV's half-degree storage.
COLOUR_FAMILIES = {
    "Head Statue": [[250, 315]],
    "Statue Shard": [[250, 315]],
    "Vespene Geyser": [[205, 265]],
    "Shrubs A": [[65, 145]],
    "Shrubs B": [[65, 145]],
    "Protoss Banner": [[35, 75]],
    "Temple Obelisk": [[345, 360], [0, 25]],
    "Wall Set 1": [[10, 45]],
    "Wall Set 2": [[355, 360], [0, 35]],
    "Wall Set 3": [[165, 220]],
    "Wall Set 4": [[165, 230]],
    "Wall Set 5": [[55, 110]],
    "Wall Set 6": [[325, 360], [0, 20]],
}


def propose_mask(art_bgr, instance):
    left, top, right, bottom = instance["window"]
    crop = art_bgr[top:bottom, left:right].copy()
    if crop.size == 0 or min(crop.shape[:2]) < 5:
        raise ValueError("OFFICIAL_SOURCE_MASK_WINDOW_INVALID:" + instance["instanceId"])
    families = [COLOUR_FAMILIES.get(name) for name in instance["pieces"]]
    if any(family is None for family in families):
        raise ValueError("OFFICIAL_SOURCE_MASK_COLOUR_UNREVIEWED:" + instance["instanceId"])
    # Ambiguous names can share a drawing-colour family, but remain ambiguous.
    ranges = sorted({tuple(pair) for family in families for pair in family})
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV).astype(np.float64)
    hue, saturation, value = hsv[:, :, 0] * 2, hsv[:, :, 1], hsv[:, :, 2]
    hue_match = np.zeros(crop.shape[:2], dtype=bool)
    for low, high in ranges:
        hue_match |= (hue >= low) & (hue <= high)
    probable = hue_match & (saturation >= 35) & (value >= 65)
    core = hue_match & (saturation >= 75) & (value >= 100)
    core[[0, -1], :] = False
    core[:, [0, -1]] = False
    if not np.any(core):
        raise ValueError("OFFICIAL_SOURCE_MASK_FOREGROUND_SEED_MISSING:" + instance["instanceId"])
    # Strong drawing-colour pixels keep thin branches from collapsing into
    # the background mixture. Source-image seeds are not geometric dilation
    # and independent held-out landmarks are NOT inputs.
    score = np.where(core, saturation * np.sqrt(value / 255), -1)
    seed_y, seed_x = np.unravel_index(np.argmax(score), score.shape)
    labels = np.full(crop.shape[:2], cv2.GC_PR_BGD, dtype=np.uint8)
    labels[probable] = cv2.GC_PR_FGD
    labels[[0, -1], :] = cv2.GC_BGD
    labels[:, [0, -1]] = cv2.GC_BGD
    strong = core & (value >= 140)
    manual_foreground = instance.get("foregroundSourcePixels", [])
    manual_background = instance.get("backgroundSourcePixels", [])
    if not manual_foreground and not manual_background:
        labels[strong] = cv2.GC_FGD
    labels[seed_y, seed_x] = cv2.GC_FGD
    # Reviewed source scribbles are a standard segmentation input, not
    # collision shapes. They replace automatic hard-colour seeding when a
    # similarly coloured background or an adjacent piece contaminates it.
    for points, label in [(manual_foreground, cv2.GC_FGD), (manual_background, cv2.GC_BGD)]:
        for x, y in points:
            if not (left < x < right - 1 and top < y < bottom - 1):
                raise ValueError("OFFICIAL_SOURCE_MASK_SCRIBBLE_OUTSIDE_WINDOW:" + instance["instanceId"])
            labels[y - top, x - left] = label
    cv2.setRNGSeed(0)
    cv2.grabCut(crop, labels, None, np.zeros((1, 65), np.float64),
                np.zeros((1, 65), np.float64), 5, cv2.GC_INIT_WITH_MASK)
    mask = ((labels == cv2.GC_FGD) | (labels == cv2.GC_PR_FGD)).astype(np.uint8) * 255
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=4)
    return mask, {
        "method": "official_layout_source_local_grabcut_v1",
        "opencvVersion": cv2.__version__, "iterations": 5, "rngSeed": 0,
        "sourceColourSeedPixel": [int(left + seed_x), int(top + seed_y)],
        "strongSourceColourSeeds": int(np.count_nonzero(strong))
        if not manual_foreground and not manual_background else 0,
        "reviewedForegroundSourcePixels": manual_foreground,
        "reviewedBackgroundSourcePixels": manual_background,
        "colourHueDegrees": ranges, "colourIsGameplayAttribute": False,
        "foregroundPixels": int(np.count_nonzero(mask)),
        "components": count - 1,
        "componentAreas": [int(row[cv2.CC_STAT_AREA]) for row in stats[1:]],
        "cleanupOrDroppedComponents": False,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-manifest", required=True)
    parser.add_argument("--windows", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--instances", help="Comma-separated changed/selected IDs; others are not rerun")
    args = parser.parse_args()
    cv2.setNumThreads(1)
    manifest = json.loads(Path(args.source_manifest).read_text())
    windows = json.loads(Path(args.windows).read_text())
    layout = next(row for row in manifest["maps"] if row["mapId"] == windows["mapId"])
    source = ROOT / layout["displayArt"]["path"]
    source_bytes = source.read_bytes()
    if hashlib.sha256(source_bytes).hexdigest() != layout["displayArt"]["sha256"]:
        raise ValueError("OFFICIAL_SOURCE_MASK_ART_CHANGED")
    art = cv2.imdecode(np.frombuffer(source_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    selected = set(args.instances.split(",")) if args.instances else None
    known = {row["instanceId"] for row in windows["instances"]}
    if selected and not selected.issubset(known):
        raise ValueError("OFFICIAL_SOURCE_MASK_INSTANCE_UNKNOWN")
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    proposals = []
    for instance in windows["instances"]:
        if selected and instance["instanceId"] not in selected:
            continue
        mask, evidence = propose_mask(art, instance)
        file = instance["instanceId"] + "-source-mask.png"
        if not cv2.imwrite(str(out / file), mask):
            raise ValueError("OFFICIAL_SOURCE_MASK_WRITE_FAILED")
        proposals.append({"instanceId": instance["instanceId"],
                          "pieceCandidates": instance["pieces"],
                          "searchWindowPixels": instance["window"], "mask": file,
                          "evidence": evidence, "overlayReviewed": False,
                          "geometryAuthorityGranted": False, "trainingTruth": False})
        print(json.dumps({"instanceId": instance["instanceId"], **evidence}), flush=True)
    report = {"schema": "starcraft_tmg_official_premade_source_masks_v1", "version": "1.0.0",
              "mapId": layout["mapId"], "sourceArt": layout["displayArt"],
              "battlefield": layout["battlefield"], "proposals": proposals,
              "partialSelection": bool(selected), "classQuotaAssignmentUsed": False,
              "electronicMapConversionComplete": False, "rulesAuthorityGranted": False,
              "roomAdmitted": False, "trainingTruth": False}
    (out / "source-mask-proposals.json").write_text(json.dumps(report, indent=2))
    print(json.dumps({"mapId": layout["mapId"], "proposals": len(proposals),
                      "rulesAuthorityGranted": False}), flush=True)


if __name__ == "__main__":
    main()
