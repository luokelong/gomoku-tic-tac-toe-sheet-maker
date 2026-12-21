import React from 'react';
import { THEME_OPTIONS, THEME_PALETTES, type ThemeVectorPalette } from '../data/gameThemes';
import type {
  BoardsPerPage,
  GameSheetFormState,
  GomokuSize,
  HostTier,
  PaperConfig,
  TttClassicCount,
  TttVariant,
} from '../types/print';

type SheetPageKind = 'gomoku' | 'tic-tac-toe';

const GOMOKU_COLUMNS = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
];

function getStarPoints(size: GomokuSize): Array<[number, number, boolean]> {
  if (size === 11) {
    return [
      [2, 2, false],
      [2, 8, false],
      [5, 5, true],
      [8, 2, false],
      [8, 8, false],
    ];
  }
  if (size === 15) {
    return [
      [3, 3, false],
      [3, 11, false],
      [7, 7, true],
      [11, 3, false],
      [11, 11, false],
    ];
  }
  // 19×19 standard 9 Hoshi star points
  const coords = [3, 9, 15];
  const points: Array<[number, number, boolean]> = [];
  for (const r of coords) {
    for (const c of coords) {
      points.push([r, c, r === 9 && c === 9]);
    }
  }
  return points;
}

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

function formatGomokuSpec(size: GomokuSize, boardsPerPage: BoardsPerPage): string {
  const preset = size === 11 ? 'Quick' : size === 15 ? 'Standard' : 'Master';
  const boardWord = boardsPerPage === 1 ? '1 Board' : '2 Boards';
  return `Gomoku · ${size}×${size} ${preset} · ${boardWord}`;
}

function formatTttSpec(
  variant: TttVariant,
  classicCount: TttClassicCount,
  ultimateBoardsPerPage: BoardsPerPage
): string {
  if (variant === 'classic') {
    return `Tic-Tac-Toe · Classic 3×3 · ${classicCount} Games`;
  }
  const boardWord = ultimateBoardsPerPage === 1 ? '1 Large Board' : '2 Stacked Boards';
  return `Ultimate Tic-Tac-Toe · 9×9 · ${boardWord}`;
}

interface GomokuBoardProps {
  boardIndex: number;
  boardsPerPage: BoardsPerPage;
  size: GomokuSize;
  centerX: number;
  slotTopY: number;
  slotWidth: number;
  slotHeight: number;
  showCoordinatesAndStars: boolean;
  palette: ThemeVectorPalette;
}

function GomokuBoardVector({
  boardIndex,
  boardsPerPage,
  size,
  centerX,
  slotTopY,
  slotWidth,
  slotHeight,
  showCoordinatesAndStars,
  palette,
}: GomokuBoardProps) {
  const showBoardHeader = boardsPerPage === 2;
  const headerH = showBoardHeader ? 16 : 0;
  const coordPad = showCoordinatesAndStars ? (boardsPerPage === 1 ? 18 : 13) : 6;
  const platePad = palette.boardPlateFill ? (boardsPerPage === 1 ? 10 : 7) : 0;
  const totalOuterMargin = coordPad + platePad;

  const usableW = slotWidth - totalOuterMargin * 2;
  const usableH = slotHeight - headerH - totalOuterMargin * 2;
  const gridSide = Math.max(80, Math.min(usableW, usableH));
  const intervals = size - 1;
  const cell = gridSide / intervals;

  const gridLeft = centerX - gridSide / 2;
  const verticalSlack = Math.max(0, usableH - gridSide);
  const gridTop = slotTopY + headerH + totalOuterMargin + verticalSlack / 2;

  const plateLeft = gridLeft - coordPad - (palette.boardPlateFill ? 4 : 0);
  const plateTop = gridTop - coordPad - (palette.boardPlateFill ? 4 : 0);
  const plateSize = gridSide + (coordPad + (palette.boardPlateFill ? 4 : 0)) * 2;

  const innerLineWidth = size === 19 ? (boardsPerPage === 1 ? 0.55 : 0.45) : boardsPerPage === 1 ? 0.65 : 0.55;
  const borderLineWidth = boardsPerPage === 1 ? 1.25 : 1.0;
  const coordFontSize =
    boardsPerPage === 1 ? (size === 19 ? 7.2 : 8.2) : size === 19 ? 5.6 : 6.4;
  const coordOffset = boardsPerPage === 1 ? 11 : 8;

  const starPoints = showCoordinatesAndStars ? getStarPoints(size) : [];
  const baseStarR =
    boardsPerPage === 1
      ? size === 19
        ? 2.2
        : size === 15
          ? 2.7
          : 3.1
      : size === 19
        ? 1.45
        : size === 15
          ? 1.85
          : 2.2;

  const headerLineLeft = palette.boardPlateFill ? plateLeft : gridLeft;
  const headerLineRight = palette.boardPlateFill ? plateLeft + plateSize : gridLeft + gridSide;
  const headerBaselineY = plateTop - 6;

  return (
    <g>
      {showBoardHeader ? (
        <g>
          <text
            x={headerLineLeft}
            y={headerBaselineY}
            fill={palette.headingFill}
            fontFamily={palette.bodyFont}
            fontSize={8.5}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            {`Game ${boardIndex + 1}`}
          </text>
          <text
            x={headerLineRight - 66}
            y={headerBaselineY}
            fill={palette.mutedTextFill}
            fontFamily={palette.bodyFont}
            fontSize={8}
            fontWeight={400}
            textAnchor="end"
            dominantBaseline="alphabetic"
          >
            Winner:
          </text>
          <line
            x1={headerLineRight - 62}
            y1={headerBaselineY + 1}
            x2={headerLineRight}
            y2={headerBaselineY + 1}
            stroke={palette.writeLineStroke}
            strokeWidth={0.7}
          />
        </g>
      ) : null}

      {/* Flat board plate for Pro themes (Goban wood / clean subtle tint) */}
      {palette.boardPlateFill ? (
        <rect
          x={plateLeft}
          y={plateTop}
          width={plateSize}
          height={plateSize}
          rx={3}
          fill={palette.boardPlateFill}
          stroke={palette.boardPlateStroke ?? 'none'}
          strokeWidth={palette.boardPlateStroke ? 0.8 : 0}
        />
      ) : null}

      {/* Outer crisp grid perimeter */}
      <rect
        x={gridLeft}
        y={gridTop}
        width={gridSide}
        height={gridSide}
        fill="none"
        stroke={palette.boardBorderStroke}
        strokeWidth={borderLineWidth}
      />

      {/* Interior horizontal & vertical intersection gridlines */}
      {Array.from({ length: intervals - 1 }, (_, i) => {
        const idx = i + 1;
        const offset = idx * cell;
        return (
          <g key={`grid-${idx}`}>
            <line
              x1={gridLeft + offset}
              y1={gridTop}
              x2={gridLeft + offset}
              y2={gridTop + gridSide}
              stroke={palette.gridLineStroke}
              strokeWidth={innerLineWidth}
            />
            <line
              x1={gridLeft}
              y1={gridTop + offset}
              x2={gridLeft + gridSide}
              y2={gridTop + offset}
              stroke={palette.gridLineStroke}
              strokeWidth={innerLineWidth}
            />
          </g>
        );
      })}

      {/* Authentic Hoshi star points + Tengen center dot */}
      {starPoints.map(([row, col, isCenter]) => (
        <circle
          key={`star-${row}-${col}`}
          cx={gridLeft + col * cell}
          cy={gridTop + row * cell}
          r={isCenter ? baseStarR * 1.15 : baseStarR}
          fill={palette.starPointFill}
        />
      ))}

      {/* Algebraic coordinates on all four sides for face-to-face table play */}
      {showCoordinatesAndStars
        ? Array.from({ length: size }, (_, i) => {
            const xPos = gridLeft + i * cell;
            const yPos = gridTop + i * cell;
            const rowNum = String(size - i);
            const colLetter = GOMOKU_COLUMNS[i] ?? '';
            const numBaseline = yPos + coordFontSize * 0.34;

            return (
              <g key={`coord-${i}`}>
                {/* Top & bottom column letters */}
                <text
                  x={xPos}
                  y={gridTop - coordOffset + coordFontSize * 0.34}
                  fill={palette.coordFill}
                  fontFamily={palette.metaFont}
                  fontSize={coordFontSize}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {colLetter}
                </text>
                <text
                  x={xPos}
                  y={gridTop + gridSide + coordOffset + coordFontSize * 0.34}
                  fill={palette.coordFill}
                  fontFamily={palette.metaFont}
                  fontSize={coordFontSize}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {colLetter}
                </text>

                {/* Left & right row numbers */}
                <text
                  x={gridLeft - coordOffset}
                  y={numBaseline}
                  fill={palette.coordFill}
                  fontFamily={palette.metaFont}
                  fontSize={coordFontSize}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {rowNum}
                </text>
                <text
                  x={gridLeft + gridSide + coordOffset}
                  y={numBaseline}
                  fill={palette.coordFill}
                  fontFamily={palette.metaFont}
                  fontSize={coordFontSize}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {rowNum}
                </text>
              </g>
            );
          })
        : null}
    </g>
  );
}

interface ClassicTttGridProps {
  count: TttClassicCount;
  contentX: number;
  contentW: number;
  areaTopY: number;
  areaHeight: number;
  palette: ThemeVectorPalette;
}

function ClassicTicTacToeVector({
  count,
  contentX,
  contentW,
  areaTopY,
  areaHeight,
  palette,
}: ClassicTttGridProps) {
  const cols = count === 6 ? 2 : 3;
  const rows = count === 12 ? 4 : 3;
  const colGap = count === 6 ? 34 : 22;
  const rowGap = count === 12 ? 14 : 20;

  const cellBoxW = (contentW - colGap * (cols - 1)) / cols;
  const cellBoxH = (areaHeight - rowGap * (rows - 1)) / rows;
  const labelH = count === 12 ? 13 : 16;
  const platePad = palette.boardPlateFill ? (count === 12 ? 7 : 10) : 4;
  const hashSide = Math.max(
    54,
    Math.min(cellBoxW - platePad * 2, cellBoxH - labelH - platePad * 2)
  );
  const hashStrokeW = count === 6 ? 2.1 : count === 9 ? 1.8 : 1.5;

  const totalGridH = rows * cellBoxH + (rows - 1) * rowGap;
  const startY = areaTopY + Math.max(0, (areaHeight - totalGridH) / 2);

  return (
    <g>
      {Array.from({ length: count }, (_, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const boxLeft = contentX + col * (cellBoxW + colGap);
        const boxTop = startY + row * (cellBoxH + rowGap);

        const hashLeft = boxLeft + (cellBoxW - hashSide) / 2;
        const hashTop = boxTop + labelH + (cellBoxH - labelH - hashSide) / 2;
        const third = hashSide / 3;

        const headerLeft = hashLeft - (palette.boardPlateFill ? platePad : 0);
        const headerRight = hashLeft + hashSide + (palette.boardPlateFill ? platePad : 0);
        const headerY = hashTop - (palette.boardPlateFill ? platePad : 2) - 5;
        const winnerLineW = count === 6 ? 44 : count === 9 ? 30 : 24;

        return (
          <g key={`ttt-classic-${idx}`}>
            {/* Compact game label + winner line */}
            <text
              x={headerLeft}
              y={headerY}
              fill={palette.headingFill}
              fontFamily={palette.bodyFont}
              fontSize={count === 12 ? 7.5 : 8.5}
              fontWeight={700}
              textAnchor="start"
              dominantBaseline="alphabetic"
            >
              {`Game ${idx + 1}`}
            </text>

            <text
              x={headerRight - winnerLineW - 4}
              y={headerY}
              fill={palette.mutedTextFill}
              fontFamily={palette.bodyFont}
              fontSize={count === 12 ? 6.8 : 7.5}
              fontWeight={400}
              textAnchor="end"
              dominantBaseline="alphabetic"
            >
              {count === 12 ? 'W:' : 'Win:'}
            </text>
            <line
              x1={headerRight - winnerLineW}
              y1={headerY + 1}
              x2={headerRight}
              y2={headerY + 1}
              stroke={palette.writeLineStroke}
              strokeWidth={0.65}
            />

            {/* Optional subtle flat board plate for Pro themes */}
            {palette.boardPlateFill ? (
              <rect
                x={hashLeft - platePad}
                y={hashTop - platePad}
                width={hashSide + platePad * 2}
                height={hashSide + platePad * 2}
                rx={4}
                fill={palette.boardPlateFill}
                stroke={palette.boardPlateStroke ?? 'none'}
                strokeWidth={palette.boardPlateStroke ? 0.65 : 0}
              />
            ) : null}

            {/* Open classic # hash lines */}
            <line
              x1={hashLeft + third}
              y1={hashTop}
              x2={hashLeft + third}
              y2={hashTop + hashSide}
              stroke={palette.boardBorderStroke}
              strokeWidth={hashStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={hashLeft + third * 2}
              y1={hashTop}
              x2={hashLeft + third * 2}
              y2={hashTop + hashSide}
              stroke={palette.boardBorderStroke}
              strokeWidth={hashStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={hashLeft}
              y1={hashTop + third}
              x2={hashLeft + hashSide}
              y2={hashTop + third}
              stroke={palette.boardBorderStroke}
              strokeWidth={hashStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={hashLeft}
              y1={hashTop + third * 2}
              x2={hashLeft + hashSide}
              y2={hashTop + third * 2}
              stroke={palette.boardBorderStroke}
              strokeWidth={hashStrokeW}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
}

interface UltimateTttBoardProps {
  boardIndex: number;
  boardsPerPage: BoardsPerPage;
  centerX: number;
  slotTopY: number;
  slotWidth: number;
  slotHeight: number;
  showCoordinatesAndStars: boolean;
  palette: ThemeVectorPalette;
}

function UltimateTicTacToeVector({
  boardIndex,
  boardsPerPage,
  centerX,
  slotTopY,
  slotWidth,
  slotHeight,
  showCoordinatesAndStars,
  palette,
}: UltimateTttBoardProps) {
  const showBoardHeader = boardsPerPage === 2;
  const headerH = showBoardHeader ? 16 : 0;
  const platePad = palette.boardPlateFill ? (boardsPerPage === 1 ? 14 : 9) : 6;

  const usableW = slotWidth - platePad * 2;
  const usableH = slotHeight - headerH - platePad * 2;
  const boardSide = Math.max(96, Math.min(usableW, usableH));

  const boardLeft = centerX - boardSide / 2;
  const verticalSlack = Math.max(0, usableH - boardSide);
  const boardTop = slotTopY + headerH + platePad + verticalSlack / 2;

  const sectorSize = boardSide / 3;
  const miniPad = sectorSize * 0.13;
  const miniSide = sectorSize - miniPad * 2;
  const miniThird = miniSide / 3;

  const macroStrokeW = boardsPerPage === 1 ? 2.8 : 2.1;
  const miniStrokeW = boardsPerPage === 1 ? 0.95 : 0.72;
  const sectorLabelSize = boardsPerPage === 1 ? 7 : 5.6;

  const plateLeft = boardLeft - platePad;
  const plateTop = boardTop - platePad;
  const plateSize = boardSide + platePad * 2;

  return (
    <g>
      {showBoardHeader ? (
        <g>
          <text
            x={plateLeft}
            y={plateTop - 6}
            fill={palette.headingFill}
            fontFamily={palette.bodyFont}
            fontSize={8.5}
            fontWeight={700}
            textAnchor="start"
            dominantBaseline="alphabetic"
          >
            {`Match ${boardIndex + 1}`}
          </text>
          <text
            x={plateLeft + plateSize - 66}
            y={plateTop - 6}
            fill={palette.mutedTextFill}
            fontFamily={palette.bodyFont}
            fontSize={8}
            fontWeight={400}
            textAnchor="end"
            dominantBaseline="alphabetic"
          >
            Winner:
          </text>
          <line
            x1={plateLeft + plateSize - 62}
            y1={plateTop - 5}
            x2={plateLeft + plateSize}
            y2={plateTop - 5}
            stroke={palette.writeLineStroke}
            strokeWidth={0.7}
          />
        </g>
      ) : null}

      {/* Flat board plate for Pro themes */}
      {palette.boardPlateFill ? (
        <rect
          x={plateLeft}
          y={plateTop}
          width={plateSize}
          height={plateSize}
          rx={4}
          fill={palette.boardPlateFill}
          stroke={palette.boardPlateStroke ?? 'none'}
          strokeWidth={palette.boardPlateStroke ? 0.8 : 0}
        />
      ) : null}

      {/* 9 Nested Mini 3×3 Grids */}
      {Array.from({ length: 9 }, (_, idx) => {
        const mr = Math.floor(idx / 3);
        const mc = idx % 3;
        const sectorLeft = boardLeft + mc * sectorSize;
        const sectorTop = boardTop + mr * sectorSize;
        const mLeft = sectorLeft + miniPad;
        const mTop = sectorTop + miniPad;

        return (
          <g key={`mini-${mr}-${mc}`}>
            {showCoordinatesAndStars ? (
              <text
                x={sectorLeft + 4.5}
                y={sectorTop + sectorLabelSize + 3.5}
                fill={palette.coordFill}
                fontFamily={palette.metaFont}
                fontSize={sectorLabelSize}
                fontWeight={400}
                textAnchor="start"
                dominantBaseline="alphabetic"
              >
                {String(idx + 1)}
              </text>
            ) : null}

            <line
              x1={mLeft + miniThird}
              y1={mTop}
              x2={mLeft + miniThird}
              y2={mTop + miniSide}
              stroke={palette.miniGridLineStroke}
              strokeWidth={miniStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={mLeft + miniThird * 2}
              y1={mTop}
              x2={mLeft + miniThird * 2}
              y2={mTop + miniSide}
              stroke={palette.miniGridLineStroke}
              strokeWidth={miniStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={mLeft}
              y1={mTop + miniThird}
              x2={mLeft + miniSide}
              y2={mTop + miniThird}
              stroke={palette.miniGridLineStroke}
              strokeWidth={miniStrokeW}
              strokeLinecap="round"
            />
            <line
              x1={mLeft}
              y1={mTop + miniThird * 2}
              x2={mLeft + miniSide}
              y2={mTop + miniThird * 2}
              stroke={palette.miniGridLineStroke}
              strokeWidth={miniStrokeW}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Primary Macro 3×3 # Hash Dividers */}
      <line
        x1={boardLeft + sectorSize}
        y1={boardTop}
        x2={boardLeft + sectorSize}
        y2={boardTop + boardSide}
        stroke={palette.boardBorderStroke}
        strokeWidth={macroStrokeW}
        strokeLinecap="round"
      />
      <line
        x1={boardLeft + sectorSize * 2}
        y1={boardTop}
        x2={boardLeft + sectorSize * 2}
        y2={boardTop + boardSide}
        stroke={palette.boardBorderStroke}
        strokeWidth={macroStrokeW}
        strokeLinecap="round"
      />
      <line
        x1={boardLeft}
        y1={boardTop + sectorSize}
        x2={boardLeft + boardSide}
        y2={boardTop + sectorSize}
        stroke={palette.boardBorderStroke}
        strokeWidth={macroStrokeW}
        strokeLinecap="round"
      />
      <line
        x1={boardLeft}
        y1={boardTop + sectorSize * 2}
        x2={boardLeft + boardSide}
        y2={boardTop + sectorSize * 2}
        stroke={palette.boardBorderStroke}
        strokeWidth={macroStrokeW}
        strokeLinecap="round"
      />
    </g>
  );
}

export interface GameSheetCanvasProps {
  config: GameSheetFormState;
  paper: PaperConfig;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function getActivePages(gameMode: GameSheetFormState['gameMode']): SheetPageKind[] {
  if (gameMode === 'combo') {
    return ['gomoku', 'tic-tac-toe'];
  }
  return [gameMode];
}

export function GameSheetCanvas({
  config,
  paper,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: GameSheetCanvasProps) {
  const palette = THEME_PALETTES[config.themeId] ?? THEME_PALETTES['ink-saver'];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === config.themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const pages = getActivePages(config.gameMode);
  const pageCount = pages.length;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const contentPad = 20;
  const contentX = innerX + contentPad;
  const contentW = innerW - contentPad * 2;
  const centerX = widthPt / 2;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const displayTitle = clampText(config.title || 'Gomoku & Tic-Tac-Toe', 42);
  const customSubtitle = clampText(config.subtitle, 56);
  const p1Display = clampText(config.playerOneName, 20);
  const p2Display = clampText(config.playerTwoName, 20);

  return (
    <>
      {pages.map((pageKind, pageIndex) => {
        const pageNumber = pageIndex + 1;
        const pageSpec =
          pageKind === 'gomoku'
            ? formatGomokuSpec(config.gomokuSize, config.gomokuBoardsPerPage)
            : formatTttSpec(
                config.tttVariant,
                config.tttClassicCount,
                config.tttUltimateBoardsPerPage
              );

        const pageSubtitleLine = customSubtitle
          ? `${pageSpec}  ·  ${customSubtitle}`
          : pageSpec;

        // Vertical layout allocator (expands board space automatically when aids are toggled off)
        let cursorY = innerY;

        const hasHeader = config.showDateMatchHeader;
        const headerBandH = 64;
        const standardHeaderH = 56;

        if (hasHeader) {
          cursorY += palette.headerBandFill ? headerBandH + 12 : standardHeaderH + 12;
        } else {
          cursorY += 14;
        }

        const scoreboardTopY = cursorY;
        const scoreboardH = 34;
        if (config.showScoreboard) {
          cursorY += scoreboardH + 12;
        }

        const footerBaselineY = innerY + innerH - 12;
        const footerReserveTopY = innerY + innerH - 26;

        const rulesBlockH = 30;
        const rulesTopY = footerReserveTopY - rulesBlockH - 6;
        const boardAreaTopY = cursorY;
        const boardAreaBottomY = config.showQuickRules
          ? rulesTopY - 10
          : footerReserveTopY - 8;
        const boardAreaH = Math.max(160, boardAreaBottomY - boardAreaTopY);

        // Quick rules copy (2 crisp short lines guaranteed within 480pt)
        const rulesLine1 =
          pageKind === 'gomoku'
            ? 'Players alternate marking grid intersections (Dark moves first, then Light).'
            : config.tttVariant === 'classic'
              ? 'Players take turns drawing X and O in open spaces on any 3×3 grid.'
              : 'Play inside the mini-board matching your opponent’s last cell position.';
        const rulesLine2 =
          pageKind === 'gomoku'
            ? 'First player to connect 5 in a row horizontally, vertically, or diagonally wins.'
            : config.tttVariant === 'classic'
              ? 'First player to align 3 marks horizontally, vertically, or diagonally wins the game.'
              : 'Win 3 mini-boards in a row on the main grid to win. Sent to a finished board? Play anywhere.';

        // Scoreboard column geometry
        const halfGap = 18;
        const playerColW = (contentW - halfGap) / 2;
        const p1ColX = contentX;
        const p2ColX = contentX + playerColW + halfGap;
        const scoreSlotW = 34;

        return (
          <div
            key={`${paper.id}-${pageKind}-${pageNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${displayTitle} - ${pageSpec} - Page ${pageNumber} of ${pageCount}`}
            >
              {/* Full-bleed flat sheet background */}
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

              {/* Safe margin border (36pt inset on all sides) */}
              <rect
                x={innerX}
                y={innerY}
                width={innerW}
                height={innerH}
                fill="none"
                stroke={palette.frameStroke}
                strokeWidth={palette.frameWidth}
              />

              {/* Vintage Varsity classic double-rule inset border */}
              {palette.innerFrameStroke ? (
                <rect
                  x={innerX + 4}
                  y={innerY + 4}
                  width={innerW - 8}
                  height={innerH - 8}
                  fill="none"
                  stroke={palette.innerFrameStroke}
                  strokeWidth={0.55}
                />
              ) : null}

              {/* Optional 1: Date & Match Header */}
              {hasHeader ? (
                palette.headerBandFill ? (
                  <g>
                    <rect
                      x={innerX}
                      y={innerY}
                      width={innerW}
                      height={headerBandH}
                      fill={palette.headerBandFill}
                    />
                    <text
                      x={contentX}
                      y={innerY + 29}
                      fill={palette.headerBandText ?? '#FFFFFF'}
                      fontFamily={palette.titleFont}
                      fontSize={17.5}
                      fontWeight={700}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {displayTitle}
                    </text>
                    <text
                      x={contentX}
                      y={innerY + 47}
                      fill={palette.headerBandSubtext ?? '#F5E5DA'}
                      fontFamily={palette.bodyFont}
                      fontSize={9}
                      fontWeight={400}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {clampText(pageSubtitleLine, 66)}
                    </text>

                    {/* Right-aligned Date & Match write-in lines */}
                    <text
                      x={contentX + contentW - 74}
                      y={innerY + 26}
                      fill={palette.headerBandSubtext ?? '#F5E5DA'}
                      fontFamily={palette.bodyFont}
                      fontSize={8.5}
                      fontWeight={400}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      Date:
                    </text>
                    <line
                      x1={contentX + contentW - 70}
                      y1={innerY + 27}
                      x2={contentX + contentW}
                      y2={innerY + 27}
                      stroke={palette.headerBandLine ?? '#F5E5DA'}
                      strokeWidth={0.75}
                    />

                    <text
                      x={contentX + contentW - 52}
                      y={innerY + 46}
                      fill={palette.headerBandSubtext ?? '#F5E5DA'}
                      fontFamily={palette.bodyFont}
                      fontSize={8.5}
                      fontWeight={400}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      Match #:
                    </text>
                    <line
                      x1={contentX + contentW - 48}
                      y1={innerY + 47}
                      x2={contentX + contentW}
                      y2={innerY + 47}
                      stroke={palette.headerBandLine ?? '#F5E5DA'}
                      strokeWidth={0.75}
                    />
                  </g>
                ) : (
                  <g>
                    <text
                      x={contentX}
                      y={innerY + 27}
                      fill={palette.headingFill}
                      fontFamily={palette.titleFont}
                      fontSize={palette.isCenteredHeader ? 19 : 17.5}
                      fontWeight={700}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {displayTitle}
                    </text>
                    <text
                      x={contentX}
                      y={innerY + 44}
                      fill={palette.subtitleFill}
                      fontFamily={palette.bodyFont}
                      fontSize={9}
                      fontWeight={400}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {clampText(pageSubtitleLine, 66)}
                    </text>

                    {/* Right-aligned Date & Match write-in lines */}
                    <text
                      x={contentX + contentW - 74}
                      y={innerY + 24}
                      fill={palette.mutedTextFill}
                      fontFamily={palette.bodyFont}
                      fontSize={8.5}
                      fontWeight={400}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      Date:
                    </text>
                    <line
                      x1={contentX + contentW - 70}
                      y1={innerY + 25}
                      x2={contentX + contentW}
                      y2={innerY + 25}
                      stroke={palette.writeLineStroke}
                      strokeWidth={0.75}
                    />

                    <text
                      x={contentX + contentW - 52}
                      y={innerY + 43}
                      fill={palette.mutedTextFill}
                      fontFamily={palette.bodyFont}
                      fontSize={8.5}
                      fontWeight={400}
                      textAnchor="end"
                      dominantBaseline="alphabetic"
                    >
                      Match #:
                    </text>
                    <line
                      x1={contentX + contentW - 48}
                      y1={innerY + 44}
                      x2={contentX + contentW}
                      y2={innerY + 44}
                      stroke={palette.writeLineStroke}
                      strokeWidth={0.75}
                    />

                    {/* Single minimalist header divider */}
                    <line
                      x1={contentX}
                      y1={innerY + standardHeaderH}
                      x2={contentX + contentW}
                      y2={innerY + standardHeaderH}
                      stroke={palette.dividerStroke}
                      strokeWidth={0.75}
                    />
                  </g>
                )
              ) : null}

              {/* Optional 2: Players & Scoreboard Bar */}
              {config.showScoreboard ? (
                <g>
                  {palette.scoreboardSurfaceFill ? (
                    <rect
                      x={contentX}
                      y={scoreboardTopY}
                      width={contentW}
                      height={scoreboardH}
                      rx={3}
                      fill={palette.scoreboardSurfaceFill}
                    />
                  ) : (
                    <line
                      x1={contentX}
                      y1={scoreboardTopY + scoreboardH}
                      x2={contentX + contentW}
                      y2={scoreboardTopY + scoreboardH}
                      stroke={palette.dividerStroke}
                      strokeWidth={0.65}
                    />
                  )}

                  {/* Player 1 Slot */}
                  {(() => {
                    const rowMidY = scoreboardTopY + scoreboardH / 2;
                    const textBaseY = rowMidY + 3.2;
                    const markerX = p1ColX + (palette.scoreboardSurfaceFill ? 14 : 8);
                    const nameStartX = markerX + 14;
                    const scoreLabelRightX = p1ColX + playerColW - scoreSlotW - 4;
                    const nameLineEndX = scoreLabelRightX - 34;

                    return (
                      <g>
                        {pageKind === 'gomoku' ? (
                          <circle
                            cx={markerX}
                            cy={rowMidY}
                            r={5.5}
                            fill={palette.stoneDarkFill}
                          />
                        ) : (
                          <g>
                            <line
                              x1={markerX - 4.5}
                              y1={rowMidY - 4.5}
                              x2={markerX + 4.5}
                              y2={rowMidY + 4.5}
                              stroke={palette.markXStroke}
                              strokeWidth={1.6}
                              strokeLinecap="round"
                            />
                            <line
                              x1={markerX + 4.5}
                              y1={rowMidY - 4.5}
                              x2={markerX - 4.5}
                              y2={rowMidY + 4.5}
                              stroke={palette.markXStroke}
                              strokeWidth={1.6}
                              strokeLinecap="round"
                            />
                          </g>
                        )}

                        {p1Display ? (
                          <text
                            x={nameStartX}
                            y={textBaseY}
                            fill={palette.headingFill}
                            fontFamily={palette.bodyFont}
                            fontSize={9.5}
                            fontWeight={700}
                            textAnchor="start"
                            dominantBaseline="alphabetic"
                          >
                            {p1Display}
                          </text>
                        ) : (
                          <>
                            <text
                              x={nameStartX}
                              y={textBaseY}
                              fill={palette.mutedTextFill}
                              fontFamily={palette.bodyFont}
                              fontSize={8.5}
                              fontWeight={400}
                              textAnchor="start"
                              dominantBaseline="alphabetic"
                            >
                              Player 1:
                            </text>
                            <line
                              x1={nameStartX + 39}
                              y1={textBaseY + 1.5}
                              x2={nameLineEndX}
                              y2={textBaseY + 1.5}
                              stroke={palette.writeLineStroke}
                              strokeWidth={0.7}
                            />
                          </>
                        )}

                        <text
                          x={scoreLabelRightX}
                          y={textBaseY}
                          fill={palette.mutedTextFill}
                          fontFamily={palette.bodyFont}
                          fontSize={8.2}
                          fontWeight={400}
                          textAnchor="end"
                          dominantBaseline="alphabetic"
                        >
                          Score:
                        </text>
                        <line
                          x1={p1ColX + playerColW - scoreSlotW}
                          y1={textBaseY + 1.5}
                          x2={p1ColX + playerColW - (palette.scoreboardSurfaceFill ? 8 : 0)}
                          y2={textBaseY + 1.5}
                          stroke={palette.writeLineStroke}
                          strokeWidth={0.75}
                        />
                      </g>
                    );
                  })()}

                  {/* Subtle center divider between Player 1 & Player 2 */}
                  <text
                    x={centerX}
                    y={scoreboardTopY + scoreboardH / 2 + 2.8}
                    fill={palette.mutedTextFill}
                    fontFamily={palette.bodyFont}
                    fontSize={8}
                    fontWeight={700}
                    textAnchor="middle"
                    dominantBaseline="alphabetic"
                  >
                    vs
                  </text>

                  {/* Player 2 Slot */}
                  {(() => {
                    const rowMidY = scoreboardTopY + scoreboardH / 2;
                    const textBaseY = rowMidY + 3.2;
                    const markerX = p2ColX + 8;
                    const nameStartX = markerX + 14;
                    const rightEdge = p2ColX + playerColW - (palette.scoreboardSurfaceFill ? 10 : 0);
                    const scoreLabelRightX = rightEdge - scoreSlotW - 4;
                    const nameLineEndX = scoreLabelRightX - 34;

                    return (
                      <g>
                        {pageKind === 'gomoku' ? (
                          <circle
                            cx={markerX}
                            cy={rowMidY}
                            r={5.3}
                            fill={palette.stoneLightFill}
                            stroke={palette.stoneLightStroke}
                            strokeWidth={1.3}
                          />
                        ) : (
                          <circle
                            cx={markerX}
                            cy={rowMidY}
                            r={4.7}
                            fill="none"
                            stroke={palette.markOStroke}
                            strokeWidth={1.6}
                          />
                        )}

                        {p2Display ? (
                          <text
                            x={nameStartX}
                            y={textBaseY}
                            fill={palette.headingFill}
                            fontFamily={palette.bodyFont}
                            fontSize={9.5}
                            fontWeight={700}
                            textAnchor="start"
                            dominantBaseline="alphabetic"
                          >
                            {p2Display}
                          </text>
                        ) : (
                          <>
                            <text
                              x={nameStartX}
                              y={textBaseY}
                              fill={palette.mutedTextFill}
                              fontFamily={palette.bodyFont}
                              fontSize={8.5}
                              fontWeight={400}
                              textAnchor="start"
                              dominantBaseline="alphabetic"
                            >
                              Player 2:
                            </text>
                            <line
                              x1={nameStartX + 39}
                              y1={textBaseY + 1.5}
                              x2={nameLineEndX}
                              y2={textBaseY + 1.5}
                              stroke={palette.writeLineStroke}
                              strokeWidth={0.7}
                            />
                          </>
                        )}

                        <text
                          x={scoreLabelRightX}
                          y={textBaseY}
                          fill={palette.mutedTextFill}
                          fontFamily={palette.bodyFont}
                          fontSize={8.2}
                          fontWeight={400}
                          textAnchor="end"
                          dominantBaseline="alphabetic"
                        >
                          Score:
                        </text>
                        <line
                          x1={rightEdge - scoreSlotW}
                          y1={textBaseY + 1.5}
                          x2={rightEdge}
                          y2={textBaseY + 1.5}
                          stroke={palette.writeLineStroke}
                          strokeWidth={0.75}
                        />
                      </g>
                    );
                  })()}
                </g>
              ) : null}

              {/* Main Playable Board Region */}
              {pageKind === 'gomoku' ? (
                config.gomokuBoardsPerPage === 1 ? (
                  <GomokuBoardVector
                    boardIndex={0}
                    boardsPerPage={1}
                    size={config.gomokuSize}
                    centerX={centerX}
                    slotTopY={boardAreaTopY}
                    slotWidth={contentW}
                    slotHeight={boardAreaH}
                    showCoordinatesAndStars={config.showCoordinatesAndStars}
                    palette={palette}
                  />
                ) : (
                  (() => {
                    const stackGap = 16;
                    const slotH = (boardAreaH - stackGap) / 2;
                    return (
                      <g>
                        <GomokuBoardVector
                          boardIndex={0}
                          boardsPerPage={2}
                          size={config.gomokuSize}
                          centerX={centerX}
                          slotTopY={boardAreaTopY}
                          slotWidth={contentW}
                          slotHeight={slotH}
                          showCoordinatesAndStars={config.showCoordinatesAndStars}
                          palette={palette}
                        />
                        <GomokuBoardVector
                          boardIndex={1}
                          boardsPerPage={2}
                          size={config.gomokuSize}
                          centerX={centerX}
                          slotTopY={boardAreaTopY + slotH + stackGap}
                          slotWidth={contentW}
                          slotHeight={slotH}
                          showCoordinatesAndStars={config.showCoordinatesAndStars}
                          palette={palette}
                        />
                      </g>
                    );
                  })()
                )
              ) : config.tttVariant === 'classic' ? (
                <ClassicTicTacToeVector
                  count={config.tttClassicCount}
                  contentX={contentX}
                  contentW={contentW}
                  areaTopY={boardAreaTopY}
                  areaHeight={boardAreaH}
                  palette={palette}
                />
              ) : config.tttUltimateBoardsPerPage === 1 ? (
                <UltimateTicTacToeVector
                  boardIndex={0}
                  boardsPerPage={1}
                  centerX={centerX}
                  slotTopY={boardAreaTopY}
                  slotWidth={contentW}
                  slotHeight={boardAreaH}
                  showCoordinatesAndStars={config.showCoordinatesAndStars}
                  palette={palette}
                />
              ) : (
                (() => {
                  const stackGap = 18;
                  const slotH = (boardAreaH - stackGap) / 2;
                  return (
                    <g>
                      <UltimateTicTacToeVector
                        boardIndex={0}
                        boardsPerPage={2}
                        centerX={centerX}
                        slotTopY={boardAreaTopY}
                        slotWidth={contentW}
                        slotHeight={slotH}
                        showCoordinatesAndStars={config.showCoordinatesAndStars}
                        palette={palette}
                      />
                      <UltimateTicTacToeVector
                        boardIndex={1}
                        boardsPerPage={2}
                        centerX={centerX}
                        slotTopY={boardAreaTopY + slotH + stackGap}
                        slotWidth={contentW}
                        slotHeight={slotH}
                        showCoordinatesAndStars={config.showCoordinatesAndStars}
                        palette={palette}
                      />
                    </g>
                  );
                })()
              )}

              {/* Optional 3: Quick Rules Strip */}
              {config.showQuickRules ? (
                <g>
                  <line
                    x1={contentX}
                    y1={rulesTopY}
                    x2={contentX + contentW}
                    y2={rulesTopY}
                    stroke={palette.dividerStroke}
                    strokeWidth={0.65}
                  />
                  <text
                    x={contentX}
                    y={rulesTopY + 13}
                    fill={palette.headingFill}
                    fontFamily={palette.bodyFont}
                    fontSize={7.8}
                    fontWeight={700}
                    textAnchor="start"
                    dominantBaseline="alphabetic"
                  >
                    Quick Rules:
                  </text>
                  <text
                    x={contentX + 54}
                    y={rulesTopY + 13}
                    fill={palette.subtitleFill}
                    fontFamily={palette.bodyFont}
                    fontSize={7.8}
                    fontWeight={400}
                    textAnchor="start"
                    dominantBaseline="alphabetic"
                  >
                    {rulesLine1}
                  </text>
                  <text
                    x={contentX + 54}
                    y={rulesTopY + 24}
                    fill={palette.subtitleFill}
                    fontFamily={palette.bodyFont}
                    fontSize={7.8}
                    fontWeight={400}
                    textAnchor="start"
                    dominantBaseline="alphabetic"
                  >
                    {rulesLine2}
                  </text>
                </g>
              ) : null}

              {/* Footer Metadata & Conditional Free-Tier Centered Watermark */}
              <text
                x={contentX}
                y={footerBaselineY}
                fill={palette.mutedTextFill}
                fontFamily={palette.metaFont}
                fontSize={7.5}
                fontWeight={400}
                textAnchor="start"
                dominantBaseline="alphabetic"
              >
                {`${pageKind === 'gomoku' ? `Gomoku ${config.gomokuSize}×${config.gomokuSize}` : config.tttVariant === 'classic' ? `Tic-Tac-Toe (${config.tttClassicCount} Games)` : 'Ultimate Tic-Tac-Toe 9×9'} · ${paper.shortLabel}`}
              </text>

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerBaselineY}
                  fill="#949494"
                  fontFamily={palette.bodyFont}
                  fontSize={7.8}
                  fontWeight={400}
                  letterSpacing={0.35}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              <text
                x={contentX + contentW}
                y={footerBaselineY}
                fill={palette.headingFill}
                fontFamily={palette.metaFont}
                fontSize={7.5}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {`Page ${pageNumber} of ${pageCount}`}
              </text>
            </svg>
          </div>
        );
      })}
    </>
  );
}
