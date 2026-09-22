import React from "react";
import { Platform } from "react-native";
import { Circle, G, Polyline, Rect, Text as SvgText } from "react-native-svg";

import {
  MAP_BOUNDARY_ACCESS_STYLE_V1,
  MAP_BOUNDARY_OPENING_STYLE_V1,
  MAP_BOUNDARY_TREATMENT_STYLES_V1,
  type MapBoundaryPieceV1,
} from "@/lib/level3/map-boundary-v1";

/**
 * Ticket 24 / Slice 254-R2 — shared authoritative terrain-boundary SVG layer.
 *
 * Rendered inside a y-up world group (`translate(0 boardHeight) scale(1 -1)`),
 * exactly like the battle workspace's model/marker glyphs. Every coordinate
 * is the physical milli-inch footprint from the normalized authoritative
 * piece; strokes are zoom-compensated only for legibility and never move the
 * boundary. This layer draws no collision, height, passage or legality of its
 * own — it is a faithful projection of compiler/room geometry.
 */

function boundaryStrokeWidth(zoom: number): number {
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  return Math.max(48, Math.round(190 / Math.sqrt(safeZoom)));
}

function pieceLabel(piece: MapBoundaryPieceV1): string {
  const size = piece.size === null ? "?" : String(piece.size);
  return `${piece.label} · S${size}${piece.standable ? " · HIGH" : ""}`;
}

function OpeningGlyphs({ piece, idPrefix, zoom }: {
  piece: MapBoundaryPieceV1;
  idPrefix: string;
  zoom: number;
}) {
  const style = MAP_BOUNDARY_OPENING_STYLE_V1;
  const strokeWidth = Math.max(40, Math.round(150 / Math.sqrt(zoom)));
  return (
    <>
      {piece.openings.map((opening) => (
        <Rect
          key={`opening:${opening.openingId}`}
          id={`${idPrefix}-opening-${opening.openingId}`}
          x={opening.rect.minX}
          y={opening.rect.minY}
          width={opening.rect.maxX - opening.rect.minX}
          height={opening.rect.maxY - opening.rect.minY}
          fill={style.fill}
          fillOpacity={style.fillOpacity}
          stroke={style.stroke}
          strokeOpacity={style.strokeOpacity}
          strokeWidth={strokeWidth}
          strokeDasharray={style.strokeDasharray}
          pointerEvents="none"
        />
      ))}
    </>
  );
}

function AccessGlyphs({ piece, idPrefix, zoom }: {
  piece: MapBoundaryPieceV1;
  idPrefix: string;
  zoom: number;
}) {
  const style = MAP_BOUNDARY_ACCESS_STYLE_V1;
  const strokeWidth = Math.max(40, Math.round(150 / Math.sqrt(zoom)));
  return (
    <>
      {piece.accessPoints.map((access) => (
        <G key={`access:${access.accessPointId}`} pointerEvents="none">
          {access.approachPath.length > 1 && (
            <Polyline
              id={`${idPrefix}-access-approach-${access.accessPointId}`}
              points={access.approachPath.map((point) => `${point.x},${point.y}`).join(" ")}
              fill="none"
              stroke={style.approachStroke}
              strokeOpacity={0.9}
              strokeWidth={strokeWidth}
              strokeDasharray={style.approachDasharray}
            />
          )}
          <Rect
            id={`${idPrefix}-access-${access.accessPointId}`}
            x={access.rect.minX}
            y={access.rect.minY}
            width={access.rect.maxX - access.rect.minX}
            height={access.rect.maxY - access.rect.minY}
            fill={style.fill}
            fillOpacity={style.fillOpacity}
            stroke={style.stroke}
            strokeOpacity={style.strokeOpacity}
            strokeWidth={strokeWidth}
          />
          <Circle
            cx={(access.rect.minX + access.rect.maxX) / 2}
            cy={(access.rect.minY + access.rect.maxY) / 2}
            r={Math.max(60, strokeWidth)}
            fill={style.stroke}
          />
        </G>
      ))}
    </>
  );
}

export function MapBoundaryPieceGlyph({
  piece,
  idPrefix,
  zoom = 1,
  selected = false,
  hovered = false,
  showPieceLabel = true,
  onSelect,
  onHover,
}: {
  piece: MapBoundaryPieceV1;
  idPrefix: string;
  zoom?: number;
  selected?: boolean;
  hovered?: boolean;
  showPieceLabel?: boolean;
  onSelect?: (piece: MapBoundaryPieceV1) => void;
  onHover?: (piece: MapBoundaryPieceV1 | null) => void;
}) {
  const style = MAP_BOUNDARY_TREATMENT_STYLES_V1[piece.treatment];
  const strokeWidth = boundaryStrokeWidth(zoom);
  const width = piece.rect.maxX - piece.rect.minX;
  const height = piece.rect.maxY - piece.rect.minY;
  const centreX = (piece.rect.minX + piece.rect.maxX) / 2;
  const centreY = (piece.rect.minY + piece.rect.maxY) / 2;
  const labelVisible = showPieceLabel && Math.min(width, height) >= 1400;
  // react-native-svg forwards unknown props to the DOM on web; on native the
  // hover handlers are inert. Selection via onPress covers touch/keyboard.
  const hoverProps = Platform.OS === "web" && onHover
    ? ({
      onMouseEnter: () => onHover(piece),
      onMouseLeave: () => onHover(null),
    } as Record<string, unknown>)
    : {};
  return (
    <G
      key={`${idPrefix}:${piece.pieceId}`}
      onPress={onSelect ? (event: any) => {
        event?.stopPropagation?.();
        onSelect(piece);
      } : undefined}
      {...(hoverProps as object)}
    >
      <Rect
        id={`${idPrefix}-fill-${piece.pieceId}`}
        x={piece.rect.minX}
        y={piece.rect.minY}
        width={width}
        height={height}
        fill={style.fill}
        fillOpacity={hovered ? Math.min(1, style.fillOpacity + 0.12) : style.fillOpacity}
        stroke="none"
      />
      <Rect
        id={`${idPrefix}-edge-${piece.pieceId}`}
        x={piece.rect.minX + strokeWidth / 2}
        y={piece.rect.minY + strokeWidth / 2}
        width={Math.max(0, width - strokeWidth)}
        height={Math.max(0, height - strokeWidth)}
        fill="none"
        stroke={selected ? "#ffffff" : style.stroke}
        strokeOpacity={selected || hovered ? 1 : style.strokeOpacity}
        strokeWidth={selected ? strokeWidth * 1.5 : strokeWidth}
        strokeDasharray={style.strokeDasharray}
        pointerEvents="none"
      />
      {style.accentStroke && (
        <Rect
          id={`${idPrefix}-accent-${piece.pieceId}`}
          x={piece.rect.minX + strokeWidth * 1.5}
          y={piece.rect.minY + strokeWidth * 1.5}
          width={Math.max(0, width - strokeWidth * 3)}
          height={Math.max(0, height - strokeWidth * 3)}
          fill="none"
          stroke={style.accentStroke}
          strokeOpacity={0.9}
          strokeWidth={Math.max(36, strokeWidth * 0.6)}
          strokeDasharray="140 120"
          pointerEvents="none"
        />
      )}
      <OpeningGlyphs piece={piece} idPrefix={idPrefix} zoom={zoom} />
      <AccessGlyphs piece={piece} idPrefix={idPrefix} zoom={zoom} />
      {labelVisible && (
        <G transform={`translate(${centreX} ${centreY}) scale(1 -1)`} pointerEvents="none">
          <SvgText
            x={0}
            y={150}
            textAnchor="middle"
            fill="#ffffff"
            stroke="#020617"
            strokeWidth={35}
            fontSize={Math.min(560, Math.max(320, width / 14))}
            fontWeight="700"
          >
            {pieceLabel(piece)}
          </SvgText>
        </G>
      )}
    </G>
  );
}

export function MapBoundaryLayerV1({
  pieces,
  idPrefix,
  zoom = 1,
  selectedPieceId = null,
  hoveredPieceId = null,
  showPieceLabels = true,
  onSelectPiece,
  onHoverPiece,
}: {
  pieces: readonly MapBoundaryPieceV1[];
  idPrefix: string;
  zoom?: number;
  selectedPieceId?: string | null;
  hoveredPieceId?: string | null;
  showPieceLabels?: boolean;
  onSelectPiece?: (piece: MapBoundaryPieceV1) => void;
  onHoverPiece?: (piece: MapBoundaryPieceV1 | null) => void;
}) {
  return (
    <G>
      {pieces.map((piece) => (
        <MapBoundaryPieceGlyph
          key={`${idPrefix}:${piece.pieceId}`}
          piece={piece}
          idPrefix={idPrefix}
          zoom={zoom}
          selected={selectedPieceId === piece.pieceId}
          hovered={hoveredPieceId === piece.pieceId}
          showPieceLabel={showPieceLabels}
          onSelect={onSelectPiece}
          onHover={onHoverPiece}
        />
      ))}
    </G>
  );
}
