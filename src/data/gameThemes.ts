import type { ThemeId, ThemeOption } from '../types/print';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white minimalist grids for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#666666]'],
  },
  {
    id: 'classic-goban',
    name: 'Classic Goban',
    description: 'Warm hinoki board plate, espresso lines & ochre accents',
    isPro: true,
    swatchClasses: ['bg-[#FBF7EE]', 'bg-[#F2E0BD]', 'bg-[#2C1E14]'],
  },
  {
    id: 'vintage-varsity',
    name: 'Vintage Varsity',
    description: 'Academy navy double-rule frame, gold stars & classic serif',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1B365D]', 'bg-[#A6864B]'],
  },
  {
    id: 'modern-terracotta',
    name: 'Modern Terracotta',
    description: 'Warm sand paper with terracotta band & deep espresso ink',
    isPro: true,
    swatchClasses: ['bg-[#FAF5EE]', 'bg-[#C66B4E]', 'bg-[#3A2B24]'],
  },
];

export interface ThemeVectorPalette {
  pageFill: string;
  frameStroke: string;
  frameWidth: number;
  innerFrameStroke: string | null;
  headerBandFill: string | null;
  headerBandText: string | null;
  headerBandSubtext: string | null;
  headerBandLine: string | null;
  boardPlateFill: string | null;
  boardPlateStroke: string | null;
  boardBorderStroke: string;
  gridLineStroke: string;
  miniGridLineStroke: string;
  starPointFill: string;
  accentStroke: string;
  headingFill: string;
  subtitleFill: string;
  mutedTextFill: string;
  coordFill: string;
  dividerStroke: string;
  writeLineStroke: string;
  scoreboardSurfaceFill: string | null;
  stoneDarkFill: string;
  stoneLightFill: string;
  stoneLightStroke: string;
  markXStroke: string;
  markOStroke: string;
  titleFont: string;
  bodyFont: string;
  metaFont: string;
  isCenteredHeader: boolean;
}

export const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    frameStroke: '#111111',
    frameWidth: 0.9,
    innerFrameStroke: null,
    headerBandFill: null,
    headerBandText: null,
    headerBandSubtext: null,
    headerBandLine: null,
    boardPlateFill: null,
    boardPlateStroke: null,
    boardBorderStroke: '#111111',
    gridLineStroke: '#222222',
    miniGridLineStroke: '#777777',
    starPointFill: '#111111',
    accentStroke: '#111111',
    headingFill: '#111111',
    subtitleFill: '#4A4A4A',
    mutedTextFill: '#666666',
    coordFill: '#4A4A4A',
    dividerStroke: '#CCCCCC',
    writeLineStroke: '#888888',
    scoreboardSurfaceFill: null,
    stoneDarkFill: '#111111',
    stoneLightFill: '#FFFFFF',
    stoneLightStroke: '#111111',
    markXStroke: '#111111',
    markOStroke: '#111111',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    isCenteredHeader: false,
  },
  'classic-goban': {
    pageFill: '#FBF7EE',
    frameStroke: '#8C6239',
    frameWidth: 1.15,
    innerFrameStroke: null,
    headerBandFill: null,
    headerBandText: null,
    headerBandSubtext: null,
    headerBandLine: null,
    boardPlateFill: '#F2E0BD',
    boardPlateStroke: '#A67C46',
    boardBorderStroke: '#2C1E14',
    gridLineStroke: '#3D2B1F',
    miniGridLineStroke: '#8D7359',
    starPointFill: '#2C1E14',
    accentStroke: '#9A6B2F',
    headingFill: '#2C1E14',
    subtitleFill: '#6B5038',
    mutedTextFill: '#7D634B',
    coordFill: '#5C432E',
    dividerStroke: '#DECBA8',
    writeLineStroke: '#9C8164',
    scoreboardSurfaceFill: '#F4EBD7',
    stoneDarkFill: '#241810',
    stoneLightFill: '#FFFDF8',
    stoneLightStroke: '#2C1E14',
    markXStroke: '#2C1E14',
    markOStroke: '#9A6B2F',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    isCenteredHeader: false,
  },
  'vintage-varsity': {
    pageFill: '#FFFFFF',
    frameStroke: '#1B365D',
    frameWidth: 1.5,
    innerFrameStroke: '#1B365D',
    headerBandFill: null,
    headerBandText: null,
    headerBandSubtext: null,
    headerBandLine: null,
    boardPlateFill: '#F9FAFC',
    boardPlateStroke: '#C8D3E1',
    boardBorderStroke: '#1B365D',
    gridLineStroke: '#2B4870',
    miniGridLineStroke: '#8EA2BC',
    starPointFill: '#A6864B',
    accentStroke: '#A6864B',
    headingFill: '#1B365D',
    subtitleFill: '#495D7A',
    mutedTextFill: '#62748E',
    coordFill: '#495D7A',
    dividerStroke: '#CBD5E1',
    writeLineStroke: '#8EA2BC',
    scoreboardSurfaceFill: '#F4F7FA',
    stoneDarkFill: '#1B365D',
    stoneLightFill: '#FFFFFF',
    stoneLightStroke: '#1B365D',
    markXStroke: '#1B365D',
    markOStroke: '#A6864B',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    metaFont: '"Times", Georgia, serif',
    isCenteredHeader: true,
  },
  'modern-terracotta': {
    pageFill: '#FAF5EE',
    frameStroke: '#C66B4E',
    frameWidth: 1.2,
    innerFrameStroke: null,
    headerBandFill: '#C66B4E',
    headerBandText: '#FAF5EE',
    headerBandSubtext: '#F5E5DA',
    headerBandLine: '#E6B7A4',
    boardPlateFill: '#FFFDF9',
    boardPlateStroke: '#E2C9B9',
    boardBorderStroke: '#3A2B24',
    gridLineStroke: '#523E35',
    miniGridLineStroke: '#B99888',
    starPointFill: '#C66B4E',
    accentStroke: '#C66B4E',
    headingFill: '#3A2B24',
    subtitleFill: '#785B4C',
    mutedTextFill: '#8B7062',
    coordFill: '#6E5346',
    dividerStroke: '#E3CFC2',
    writeLineStroke: '#B59686',
    scoreboardSurfaceFill: '#F3E8DE',
    stoneDarkFill: '#3A2B24',
    stoneLightFill: '#FAF5EE',
    stoneLightStroke: '#C66B4E',
    markXStroke: '#3A2B24',
    markOStroke: '#C66B4E',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
    isCenteredHeader: false,
  },
};
