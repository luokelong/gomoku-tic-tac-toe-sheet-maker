import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { GameSheetCanvas, getActivePages } from './components/GameSheetCanvas';
import { THEME_OPTIONS } from './data/gameThemes';
import type {
  BoardsPerPage,
  GameMode,
  GameSheetFormState,
  GomokuSize,
  HostContext,
  HostTier,
  PaperSize,
  ThemeId,
  ToastNotice,
  TttClassicCount,
  TttVariant,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

const TOOL_TITLE = 'Gomoku & Tic-Tac-Toe Sheet Maker';
const TOOL_SUBTITLE = 'Customize game modes, grid sizes, scoreboards & print styles';
const TOOL_SLUG = 'gomoku-tic-tac-toe-sheet-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const DEFAULT_FORM_STATE: GameSheetFormState = {
  gameMode: 'combo',
  gomokuSize: 15,
  gomokuBoardsPerPage: 1,
  tttVariant: 'classic',
  tttClassicCount: 9,
  tttUltimateBoardsPerPage: 1,
  title: 'Gomoku & Tic-Tac-Toe',
  subtitle: 'Printable Paper Game Sheet',
  playerOneName: '',
  playerTwoName: '',
  showDateMatchHeader: true,
  showScoreboard: true,
  showCoordinatesAndStars: true,
  showQuickRules: true,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: GameSheetFormState
): GameSheetFormState {
  const gameMode: GameMode =
    raw.gameMode === 'combo' || raw.gameMode === 'gomoku' || raw.gameMode === 'tic-tac-toe'
      ? raw.gameMode
      : defaults.gameMode;
  const gomokuSize: GomokuSize =
    raw.gomokuSize === 11 || raw.gomokuSize === 15 || raw.gomokuSize === 19
      ? raw.gomokuSize
      : defaults.gomokuSize;
  const gomokuBoardsPerPage: BoardsPerPage =
    raw.gomokuBoardsPerPage === 1 || raw.gomokuBoardsPerPage === 2
      ? raw.gomokuBoardsPerPage
      : defaults.gomokuBoardsPerPage;
  const tttVariant: TttVariant =
    raw.tttVariant === 'classic' || raw.tttVariant === 'ultimate'
      ? raw.tttVariant
      : defaults.tttVariant;
  const tttClassicCount: TttClassicCount =
    raw.tttClassicCount === 6 || raw.tttClassicCount === 9 || raw.tttClassicCount === 12
      ? raw.tttClassicCount
      : defaults.tttClassicCount;
  const tttUltimateBoardsPerPage: BoardsPerPage =
    raw.tttUltimateBoardsPerPage === 1 || raw.tttUltimateBoardsPerPage === 2
      ? raw.tttUltimateBoardsPerPage
      : defaults.tttUltimateBoardsPerPage;
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 64) : defaults.title;
  const subtitle =
    typeof raw.subtitle === 'string' ? raw.subtitle.slice(0, 90) : defaults.subtitle;
  const playerOneName =
    typeof raw.playerOneName === 'string'
      ? raw.playerOneName.slice(0, 24)
      : defaults.playerOneName;
  const playerTwoName =
    typeof raw.playerTwoName === 'string'
      ? raw.playerTwoName.slice(0, 24)
      : defaults.playerTwoName;
  const showDateMatchHeader =
    typeof raw.showDateMatchHeader === 'boolean'
      ? raw.showDateMatchHeader
      : defaults.showDateMatchHeader;
  const showScoreboard =
    typeof raw.showScoreboard === 'boolean'
      ? raw.showScoreboard
      : defaults.showScoreboard;
  const showCoordinatesAndStars =
    typeof raw.showCoordinatesAndStars === 'boolean'
      ? raw.showCoordinatesAndStars
      : defaults.showCoordinatesAndStars;
  const showQuickRules =
    typeof raw.showQuickRules === 'boolean'
      ? raw.showQuickRules
      : defaults.showQuickRules;
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    gameMode,
    gomokuSize,
    gomokuBoardsPerPage,
    tttVariant,
    tttClassicCount,
    tttUltimateBoardsPerPage,
    title,
    subtitle,
    playerOneName,
    playerTwoName,
    showDateMatchHeader,
    showScoreboard,
    showCoordinatesAndStars,
    showQuickRules,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

const GAME_MODE_OPTIONS: Array<{ value: GameMode; label: string }> = [
  { value: 'combo', label: 'Combo (2p)' },
  { value: 'gomoku', label: 'Gomoku' },
  { value: 'tic-tac-toe', label: 'Tic-Tac-Toe' },
];

const GOMOKU_SIZE_OPTIONS: Array<{ value: GomokuSize; label: string }> = [
  { value: 11, label: '11×11 Quick' },
  { value: 15, label: '15×15 Standard' },
  { value: 19, label: '19×19 Master' },
];

const BOARDS_PER_PAGE_OPTIONS: Array<{ value: BoardsPerPage; label: string }> = [
  { value: 1, label: '1 Large Board' },
  { value: 2, label: '2 Stacked Boards' },
];

const TTT_VARIANT_OPTIONS: Array<{ value: TttVariant; label: string }> = [
  { value: 'classic', label: 'Classic 3×3' },
  { value: 'ultimate', label: 'Ultimate 9×9' },
];

const TTT_CLASSIC_COUNT_OPTIONS: Array<{ value: TttClassicCount; label: string }> = [
  { value: 6, label: '6 Games' },
  { value: 9, label: '9 Games' },
  { value: 12, label: '12 Games' },
];

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    gameMode,
    gomokuSize,
    gomokuBoardsPerPage,
    tttVariant,
    tttClassicCount,
    tttUltimateBoardsPerPage,
    title,
    subtitle,
    playerOneName,
    playerTwoName,
    showDateMatchHeader,
    showScoreboard,
    showCoordinatesAndStars,
    showQuickRules,
    paperSize,
    themeId,
  } = formState;

  const pageCount = getActivePages(gameMode).length;
  const showGomokuControls = gameMode === 'combo' || gameMode === 'gomoku';
  const showTttControls = gameMode === 'combo' || gameMode === 'tic-tac-toe';

  const updateFormField = useCallback(
    <K extends keyof GameSheetFormState>(field: K, value: GameSheetFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored Combo 2-Page Pack, standard grids, US Letter paper, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const aidOptions: Array<{
    field:
      | 'showDateMatchHeader'
      | 'showScoreboard'
      | 'showCoordinatesAndStars'
      | 'showQuickRules';
    label: string;
    helper: string;
    checked: boolean;
  }> = [
    {
      field: 'showDateMatchHeader',
      label: 'Date & Match Header',
      helper: 'Show sheet title, subtitle, date & match # lines',
      checked: showDateMatchHeader,
    },
    {
      field: 'showScoreboard',
      label: 'Players & Scoreboard',
      helper: 'Show Player 1 & 2 name slots with stone or X/O markers',
      checked: showScoreboard,
    },
    {
      field: 'showCoordinatesAndStars',
      label: 'Coordinates & Star Points',
      helper: 'Gomoku A–T / 1–19 labels, Hoshi dots & Ultimate indices',
      checked: showCoordinatesAndStars,
    },
    {
      field: 'showQuickRules',
      label: 'Quick Rules Strip',
      helper: 'Print concise gameplay rules along the bottom margin',
      checked: showQuickRules,
    },
  ];

  const controls = (
    <>
      {/* 1. Game Mode & Layout */}
      <section aria-labelledby="section-mode" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-mode" className="text-xs font-semibold text-slate-900">
            1. Game Mode &amp; Layout
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Sheet Mode Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Sheet Mode</span>
            <span className="text-[11px] text-slate-500 font-tabular">
              {pageCount === 2 ? '2 stacked pages' : '1 page'}
            </span>
          </div>
          <div
            role="group"
            aria-label="Sheet mode"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {GAME_MODE_OPTIONS.map((option) => {
              const isSelected = gameMode === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('gameMode', option.value)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Gomoku Board Specifications */}
        {showGomokuControls ? (
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Gomoku Grid Size
              </span>
              <div
                role="group"
                aria-label="Gomoku grid size"
                className="grid grid-cols-3 gap-1.5"
              >
                {GOMOKU_SIZE_OPTIONS.map((option) => {
                  const isSelected = gomokuSize === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => updateFormField('gomokuSize', option.value)}
                      className={`min-h-[36px] px-2 py-1.5 rounded-xl border text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Gomoku Boards per Page
              </span>
              <div
                role="group"
                aria-label="Gomoku boards per page"
                className="grid grid-cols-2 gap-1.5"
              >
                {BOARDS_PER_PAGE_OPTIONS.map((option) => {
                  const isSelected = gomokuBoardsPerPage === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => updateFormField('gomokuBoardsPerPage', option.value)}
                      className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* Tic-Tac-Toe Board Specifications */}
        {showTttControls ? (
          <div className="space-y-3 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Tic-Tac-Toe Style
              </span>
              <div
                role="group"
                aria-label="Tic-Tac-Toe style"
                className="grid grid-cols-2 gap-1.5"
              >
                {TTT_VARIANT_OPTIONS.map((option) => {
                  const isSelected = tttVariant === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => updateFormField('tttVariant', option.value)}
                      className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {tttVariant === 'classic' ? (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-700 block">
                  Classic Games per Page
                </span>
                <div
                  role="group"
                  aria-label="Classic Tic-Tac-Toe games per page"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {TTT_CLASSIC_COUNT_OPTIONS.map((option) => {
                    const isSelected = tttClassicCount === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => updateFormField('tttClassicCount', option.value)}
                        className={`min-h-[36px] px-2 py-1.5 rounded-xl border text-xs font-medium font-tabular whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-700 block">
                  Ultimate Boards per Page
                </span>
                <div
                  role="group"
                  aria-label="Ultimate Tic-Tac-Toe boards per page"
                  className="grid grid-cols-2 gap-1.5"
                >
                  {BOARDS_PER_PAGE_OPTIONS.map((option) => {
                    const isSelected = tttUltimateBoardsPerPage === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          updateFormField('tttUltimateBoardsPerPage', option.value)
                        }
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Sheet Details */}
      <section aria-labelledby="section-details" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-details" className="text-xs font-semibold text-slate-900">
            2. Sheet Details
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Optional labels
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-title" className="text-xs font-medium text-slate-700">
              Sheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/64
            </span>
          </div>
          <input
            id="sheet-title"
            type="text"
            value={title}
            maxLength={64}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Gomoku & Tic-Tac-Toe"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-subtitle" className="text-xs font-medium text-slate-700">
              Match Subtitle
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {subtitle.length}/90
            </span>
          </div>
          <input
            id="sheet-subtitle"
            type="text"
            value={subtitle}
            maxLength={90}
            onChange={(e) => updateFormField('subtitle', e.target.value)}
            placeholder="Printable Paper Game Sheet"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="player-one" className="text-xs font-medium text-slate-700">
                Player 1
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {playerOneName.length}/24
              </span>
            </div>
            <input
              id="player-one"
              type="text"
              value={playerOneName}
              maxLength={24}
              onChange={(e) => updateFormField('playerOneName', e.target.value)}
              placeholder="Write-in line"
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="player-two" className="text-xs font-medium text-slate-700">
                Player 2
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {playerTwoName.length}/24
              </span>
            </div>
            <input
              id="player-two"
              type="text"
              value={playerTwoName}
              maxLength={24}
              onChange={(e) => updateFormField('playerTwoName', e.target.value)}
              placeholder="Write-in line"
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Board Aids */}
      <section aria-labelledby="section-aids" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-aids" className="text-xs font-semibold text-slate-900">
            3. Board Aids
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Auto-fits grid
          </span>
        </div>

        <div className="space-y-2">
          {aidOptions.map((item) => (
            <button
              key={item.field}
              type="button"
              role="switch"
              aria-checked={item.checked}
              onClick={() => updateFormField(item.field, !item.checked)}
              className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                item.checked
                  ? 'border-slate-300 bg-slate-50/80'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-900 block leading-snug">
                  {item.label}
                </span>
                <span className="text-[11px] text-slate-500 block leading-snug mt-0.5">
                  {item.helper}
                </span>
              </div>
              <span
                aria-hidden="true"
                className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                  item.checked ? 'bg-slate-900 justify-end' : 'bg-slate-200 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) smooth paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; in your PDF viewer so square Gomoku intersections
          and Tic-Tac-Toe grids stay crisp and proportional.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Make It Reusable
          </strong>
          Slip your printed sheet into a clear dry-erase pocket or laminate it to replay
          endless matches with fine-tip dry-erase markers.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp 36 pt Safe Margins
          </strong>
          Every page exports as pure scalable vectors with a 0.5 in (12.7 mm) inner margin to
          prevent edge clipping on home or school printers.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle={TOOL_TITLE}
      toolSubtitle={TOOL_SUBTITLE}
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <GameSheetCanvas
          config={formState}
          paper={paper}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
