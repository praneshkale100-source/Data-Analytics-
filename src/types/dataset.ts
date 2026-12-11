export type NavView =
  | 'overview'
  | 'data-quality'
  | 'analytics'
  | 'ai-insights'
  | 'prediction'
  | 'reports'
  | 'settings'
  | 'help';

export type TimeframeRange = '7d' | '30d' | '90d' | 'all';

export type ColumnSemanticType = 'int64' | 'float64' | 'category' | 'datetime' | 'boolean';

export interface ColumnProfile {
  name: string;
  type: ColumnSemanticType;
  isNumeric: boolean;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  p25?: number;
  p75?: number;
  outlierCount: number;
  topValues: Array<{ value: string; count: number; pct: number }>;
  sampleValues: string[];
}

export interface CorrelationPair {
  colA: string;
  colB: string;
  r: number;
  strength: 'Strong' | 'Moderate' | 'Weak';
  direction: 'Positive' | 'Negative';
}

export interface DataInsight {
  id: string;
  category: 'quality' | 'correlation' | 'anomaly' | 'distribution' | 'recommendation';
  severity: 'info' | 'warning' | 'success' | 'purple';
  title: string;
  description: string;
  metric?: string;
  timestamp: string;
  actionView?: NavView;
}

export type RawRow = Record<string, string | number | null>;

export interface DatasetRecord {
  id: string;
  name: string;
  format: string;
  uploadedAt: string;
  lastProfiledLabel: string;
  isPreset?: boolean;
  /** Optional display multiplier for warehouse-scale preset extracts; 1 for user uploads */
  scaleFactor: number;
  /** Optional baseline metadata overrides for initial Stitch fidelity when unmodified */
  reportedMemoryMb?: number;
  reportedDeltaRows?: string;
  reportedMemoryDelta?: string;
  headers: string[];
  rows: RawRow[];
}

export interface DatasetProfile {
  totalRows: number;
  sampleRows: number;
  totalColumns: number;
  numericColumns: number;
  categoricalColumns: number;
  memoryMb: number;
  missingPct: number;
  missingCells: number;
  duplicateRows: number;
  duplicatePct: number;
  qualityScore: number;
  qualityStatus: 'Good' | 'Fair' | 'Needs Attention';
  validCellsPct: number;
  columns: ColumnProfile[];
  correlations: CorrelationPair[];
  insights: DataInsight[];
}

export interface AppSettings {
  defaultRange: TimeframeRange;
  outlierMethod: 'iqr_1_5' | 'iqr_3_0' | 'zscore_3';
  defaultImputeNumeric: 'median' | 'mean' | 'zero';
  defaultImputeCategorical: 'mode' | 'unknown';
  decimalPrecision: 1 | 2 | 3;
  compactTables: boolean;
}

export interface TrainedModelResult {
  targetColumn: string;
  featureColumns: string[];
  rSquared: number;
  rmse: number;
  mae: number;
  sampleSize: number;
  intercept: number;
  coefficients: Array<{ feature: string; weight: number; importancePct: number }>;
  predictions: Array<{ actual: number; predicted: number }>;
}
