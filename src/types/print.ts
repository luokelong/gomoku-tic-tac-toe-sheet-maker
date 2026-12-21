export type PaperSize = 'letter' | 'a4';

export interface PaperConfig {
  id: PaperSize;
  shortLabel: string;
  label: string;
  widthPt: number;
  heightPt: number;
  marginPt: number;
}

export type ThemeId =
  | 'ink-saver'
  | 'classic-goban'
  | 'vintage-varsity'
  | 'modern-terracotta';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isPro: boolean;
  swatchClasses: [string, string, string];
}

export type GameMode = 'combo' | 'gomoku' | 'tic-tac-toe';
export type GomokuSize = 11 | 15 | 19;
export type BoardsPerPage = 1 | 2;
export type TttVariant = 'classic' | 'ultimate';
export type TttClassicCount = 6 | 9 | 12;

export interface GameSheetFormState extends Record<string, unknown> {
  gameMode: GameMode;
  gomokuSize: GomokuSize;
  gomokuBoardsPerPage: BoardsPerPage;
  tttVariant: TttVariant;
  tttClassicCount: TttClassicCount;
  tttUltimateBoardsPerPage: BoardsPerPage;
  title: string;
  subtitle: string;
  playerOneName: string;
  playerTwoName: string;
  showDateMatchHeader: boolean;
  showScoreboard: boolean;
  showCoordinatesAndStars: boolean;
  showQuickRules: boolean;
  paperSize: PaperSize;
  themeId: ThemeId;
}

export type HostTier = 'free' | 'pro';

export interface HostContext {
  tier: HostTier;
  remainingQuota: number;
}

export interface ExportMeta {
  pageSize: PaperSize;
  widthPt: number;
  heightPt: number;
  filename: string;
  isProTheme: boolean;
  requestId?: string;
}

export interface ExportPayload extends ExportMeta {
  requestId: string;
  svgs: string[];
}

export type ExportMode = 'ios' | 'android' | 'iframe' | 'standalone';

export interface ExportResult {
  mode: ExportMode;
  requestId: string;
  pageCount: number;
  totalBytes: number;
  payload: ExportPayload;
}

export type ExportCompleteStatus = 'success' | 'error' | 'cancelled';

export interface ExportCompleteEvent {
  requestId?: string;
  status: ExportCompleteStatus;
  message?: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
}
