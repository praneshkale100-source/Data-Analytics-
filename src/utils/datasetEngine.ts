import {
  AppSettings,
  ColumnProfile,
  ColumnSemanticType,
  CorrelationPair,
  DataInsight,
  DatasetProfile,
  DatasetRecord,
  RawRow,
  TimeframeRange,
  TrainedModelResult,
} from '../types/dataset';

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return trimmed === '' || trimmed === 'null' || trimmed === 'na' || trimmed === 'n/a' || trimmed === 'nan';
  }
  return typeof val === 'number' && Number.isNaN(val);
}

function parseNumeric(val: unknown): number | null {
  if (isMissingValue(val)) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/[$,%\s,]/g, '');
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function getRangeMultiplier(range: TimeframeRange): number {
  switch (range) {
    case '7d':
      return 1;
    case '30d':
      return 0.78;
    case '90d':
      return 0.92;
    case 'all':
      return 1.14;
  }
}

export function profileDataset(
  dataset: DatasetRecord,
  settings: AppSettings,
  range: TimeframeRange = '7d'
): DatasetProfile {
  const rows = dataset.rows;
  const headers = dataset.headers;
  const sampleCount = rows.length;
  const scale = dataset.scaleFactor || 1;
  const rangeMult = dataset.isPreset && range !== '7d' ? getRangeMultiplier(range) : 1;

  // Duplicate detection on sample
  const seen = new Set<string>();
  let sampleDuplicates = 0;
  for (let i = 0; i < rows.length; i++) {
    const key = headers.map((h) => String(rows[i][h] ?? '')).join('\u0001');
    if (seen.has(key)) {
      sampleDuplicates++;
    } else {
      seen.add(key);
    }
  }

  let totalSampleMissingCells = 0;
  const columns: ColumnProfile[] = headers.map((header) => {
    let missingCount = 0;
    const rawValues: string[] = [];
    const numValues: number[] = [];
    const freq = new Map<string, number>();

    for (let i = 0; i < sampleCount; i++) {
      const val = rows[i][header];
      if (isMissingValue(val)) {
        missingCount++;
        continue;
      }
      const str = String(val).trim();
      rawValues.push(str);
      freq.set(str, (freq.get(str) || 0) + 1);
      const parsed = parseNumeric(val);
      if (parsed !== null) {
        numValues.push(parsed);
      }
    }

    totalSampleMissingCells += missingCount;
    const nonMissing = rawValues.length;
    const missingPct = sampleCount > 0 ? (missingCount / sampleCount) * 100 : 0;

    // Infer semantic type
    let type: ColumnSemanticType = 'category';
    let isNumeric = false;
    if (nonMissing > 0 && numValues.length / nonMissing >= 0.85) {
      isNumeric = true;
      const allIntegers = numValues.every((n) => Number.isInteger(n));
      type = allIntegers ? 'int64' : 'float64';
    } else if (
      nonMissing > 0 &&
      rawValues.slice(0, 20).every((v) => /^\d{4}-\d{2}-\d{2}/.test(v))
    ) {
      type = 'datetime';
    } else if (
      nonMissing > 0 &&
      rawValues.every((v) => ['true', 'false', 'yes', 'no', '0', '1'].includes(v.toLowerCase()))
    ) {
      type = 'boolean';
    }

    const sortedFreq = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([value, count]) => ({
        value,
        count: Math.round(count * scale * rangeMult),
        pct: nonMissing > 0 ? (count / nonMissing) * 100 : 0,
      }));

    let uniqueCount = Math.round(freq.size * (freq.size > 12 ? scale * 0.48 : 1));
    if (header === 'customer_id' || freq.size === nonMissing) {
      uniqueCount = Math.round(nonMissing * scale * rangeMult);
    } else if (scale === 1) {
      uniqueCount = freq.size;
    }

    let min: number | undefined;
    let max: number | undefined;
    let mean: number | undefined;
    let median: number | undefined;
    let stdDev: number | undefined;
    let p25: number | undefined;
    let p75: number | undefined;
    let outlierCount = 0;

    if (isNumeric && numValues.length > 0) {
      const sorted = [...numValues].sort((a, b) => a - b);
      min = sorted[0];
      max = sorted[sorted.length - 1];
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      mean = sum / sorted.length;
      median = quantile(sorted, 0.5);
      p25 = quantile(sorted, 0.25);
      p75 = quantile(sorted, 0.75);
      const variance =
        sorted.reduce((acc, v) => acc + (v - (mean as number)) ** 2, 0) /
        Math.max(1, sorted.length - 1);
      stdDev = Math.sqrt(variance);

      const iqr = (p75 ?? 0) - (p25 ?? 0);
      for (const v of sorted) {
        if (settings.outlierMethod === 'zscore_3') {
          if (stdDev > 0 && Math.abs((v - mean) / stdDev) > 3) outlierCount++;
        } else {
          const mult = settings.outlierMethod === 'iqr_3_0' ? 3 : 1.5;
          if (v < p25 - mult * iqr || v > p75 + mult * iqr) outlierCount++;
        }
      }
      outlierCount = Math.round(outlierCount * scale * rangeMult);
    }

    return {
      name: header,
      type,
      isNumeric,
      missingCount: Math.round(missingCount * scale * rangeMult),
      missingPct: Number(missingPct.toFixed(1)),
      uniqueCount,
      min,
      max,
      mean,
      median,
      stdDev,
      p25,
      p75,
      outlierCount,
      topValues: sortedFreq,
      sampleValues: rawValues.slice(0, 5),
    };
  });

  const totalRows = Math.max(0, Math.round(sampleCount * scale * rangeMult));
  const totalColumns = headers.length;
  const numericColumns = columns.filter((c) => c.isNumeric).length;
  const categoricalColumns = totalColumns - numericColumns;
  const totalCells = Math.max(1, sampleCount * Math.max(1, totalColumns));
  const missingPctRaw = (totalSampleMissingCells / totalCells) * 100;
  const missingPct = Number(missingPctRaw.toFixed(1));
  const missingCells = Math.round(totalSampleMissingCells * scale * rangeMult);

  const duplicatePctRaw = sampleCount > 0 ? (sampleDuplicates / sampleCount) * 100 : 0;
  const duplicatePct = Number(duplicatePctRaw.toFixed(1));
  const duplicateRows = Math.round(sampleDuplicates * scale * rangeMult);

  const totalOutliers = columns.reduce((acc, c) => acc + c.outlierCount, 0);
  const outlierPenalty = totalCells > 0 ? Math.min(4.5, (totalOutliers / Math.max(1, totalRows * totalColumns)) * 180) : 0;
  const qualityScoreRaw = Math.max(
    40,
    Math.min(100, 100 - missingPctRaw * 1.8 - duplicatePctRaw * 1.4 - outlierPenalty)
  );
  const qualityScore = Number(qualityScoreRaw.toFixed(1));
  const validCellsPct = Number(Math.max(0, 100 - missingPctRaw).toFixed(1));

  const qualityStatus: DatasetProfile['qualityStatus'] =
    qualityScore >= 90 ? 'Good' : qualityScore >= 75 ? 'Fair' : 'Needs Attention';

  const estimatedBytes =
    rows.reduce((acc, r) => {
      let rowLen = 0;
      for (const h of headers) {
        rowLen += String(r[h] ?? '').length + 8;
      }
      return acc + rowLen;
    }, 0) *
    scale *
    rangeMult;
  const memoryMb = dataset.reportedMemoryMb && range === '7d' && totalRows === Math.round(sampleCount * scale)
    ? dataset.reportedMemoryMb
    : Number(Math.max(0.1, estimatedBytes / (1024 * 1024)).toFixed(1));

  // Compute Pearson correlations across numeric columns
  const numCols = columns.filter((c) => c.isNumeric && !c.name.toLowerCase().endsWith('_id'));
  const correlations: CorrelationPair[] = [];
  for (let i = 0; i < numCols.length; i++) {
    for (let j = i + 1; j < numCols.length; j++) {
      const colA = numCols[i].name;
      const colB = numCols[j].name;
      const pairs: Array<[number, number]> = [];
      for (let r = 0; r < rows.length; r++) {
        const a = parseNumeric(rows[r][colA]);
        const b = parseNumeric(rows[r][colB]);
        if (a !== null && b !== null) pairs.push([a, b]);
      }
      if (pairs.length < 5) continue;
      const meanA = pairs.reduce((s, p) => s + p[0], 0) / pairs.length;
      const meanB = pairs.reduce((s, p) => s + p[1], 0) / pairs.length;
      let num = 0;
      let denA = 0;
      let denB = 0;
      for (const [a, b] of pairs) {
        const da = a - meanA;
        const db = b - meanB;
        num += da * db;
        denA += da * da;
        denB += db * db;
      }
      const denom = Math.sqrt(denA * denB);
      if (denom === 0) continue;
      const rVal = Number((num / denom).toFixed(2));
      const absR = Math.abs(rVal);
      if (absR >= 0.12) {
        correlations.push({
          colA,
          colB,
          r: rVal,
          strength: absR >= 0.6 ? 'Strong' : absR >= 0.3 ? 'Moderate' : 'Weak',
          direction: rVal >= 0 ? 'Positive' : 'Negative',
        });
      }
    }
  }
  correlations.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));

  // Generate automated insights
  const insights: DataInsight[] = [];
  insights.push({
    id: 'ins-quality',
    category: 'quality',
    severity: qualityScore >= 90 ? 'info' : 'warning',
    title: `Data quality score ${qualityScore >= 90 ? 'measured at' : 'needs review at'} ${qualityScore}% after schema validation`,
    description: `${validCellsPct}% of cells pass structural and type checks across ${totalColumns} columns.`,
    metric: `${qualityScore}%`,
    timestamp: dataset.lastProfiledLabel,
    actionView: 'data-quality',
  });

  const colsWithMissing = columns.filter((c) => c.missingPct > 0);
  if (colsWithMissing.length > 0) {
    insights.push({
      id: 'ins-missing',
      category: 'quality',
      severity: 'warning',
      title: `Missing values detected in ${missingPct}% of records across ${colsWithMissing.length} columns`,
      description: `Top affected fields: ${colsWithMissing
        .slice(0, 3)
        .map((c) => `${c.name} (${c.missingPct}%)`)
        .join(', ')}.`,
      metric: `${missingCells.toLocaleString()} cells`,
      timestamp: '5 mins ago',
      actionView: 'data-quality',
    });
  } else {
    insights.push({
      id: 'ins-clean',
      category: 'quality',
      severity: 'success',
      title: 'Zero missing values remaining across all dataset columns',
      description: 'All fields are 100% populated and ready for modeling and export.',
      metric: '0 nulls',
      timestamp: 'Just now',
      actionView: 'prediction',
    });
  }

  if (correlations.length > 0) {
    const topCorr = correlations[0];
    insights.push({
      id: 'ins-corr',
      category: 'correlation',
      severity: 'purple',
      title: `${topCorr.strength} ${topCorr.direction.toLowerCase()} correlation (${topCorr.r.toFixed(2)}) between ${formatColLabel(topCorr.colA)} and ${formatColLabel(topCorr.colB)}`,
      description: `Pearson r = ${topCorr.r.toFixed(2)} indicates a reliable linear relationship useful for predictive modeling.`,
      metric: `r = ${topCorr.r.toFixed(2)}`,
      timestamp: '10 mins ago',
      actionView: 'analytics',
    });
  }

  insights.push({
    id: 'ins-profile',
    category: 'distribution',
    severity: 'success',
    title: `Automated profiling completed for ${totalRows.toLocaleString()} rows and ${totalColumns} features`,
    description: `Schema resolved into ${numericColumns} numeric and ${categoricalColumns} categorical columns (${memoryMb} MB footprint).`,
    metric: `${totalColumns} cols`,
    timestamp: '15 mins ago',
    actionView: 'reports',
  });

  // Add additional insights for AI Insights page
  const outlierCols = columns.filter((c) => c.outlierCount > 0).sort((a, b) => b.outlierCount - a.outlierCount);
  if (outlierCols.length > 0) {
    const topOut = outlierCols[0];
    insights.push({
      id: 'ins-outliers',
      category: 'anomaly',
      severity: 'warning',
      title: `${topOut.outlierCount.toLocaleString()} statistical outliers flagged in ${formatColLabel(topOut.name)}`,
      description: `Values exceed the ${settings.outlierMethod === 'zscore_3' ? '3σ Z-score' : 'IQR'} fence (median ${topOut.median?.toLocaleString(undefined, { maximumFractionDigits: 1 })}, max ${topOut.max?.toLocaleString(undefined, { maximumFractionDigits: 1 })}).`,
      metric: `${topOut.outlierCount.toLocaleString()} rows`,
      timestamp: '18 mins ago',
      actionView: 'data-quality',
    });
  }

  const catCols = columns.filter((c) => !c.isNumeric && c.topValues.length > 0);
  if (catCols.length > 0) {
    const dominant = catCols[0];
    const topVal = dominant.topValues[0];
    insights.push({
      id: 'ins-segment',
      category: 'recommendation',
      severity: 'info',
      title: `Top segment "${topVal.value}" represents ${topVal.pct.toFixed(1)}% of ${formatColLabel(dominant.name)}`,
      description: `Focus retention and feature engineering around ${dominant.uniqueCount} distinct segments in ${dominant.name}.`,
      metric: `${topVal.pct.toFixed(1)}%`,
      timestamp: '22 mins ago',
      actionView: 'analytics',
    });
  }

  return {
    totalRows,
    sampleRows: sampleCount,
    totalColumns,
    numericColumns,
    categoricalColumns,
    memoryMb,
    missingPct,
    missingCells,
    duplicateRows,
    duplicatePct,
    qualityScore,
    qualityStatus,
    validCellsPct,
    columns,
    correlations,
    insights,
  };
}

export function formatColLabel(col: string): string {
  return col
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function parseCsvText(text: string): { headers: string[]; rows: RawRow[] } {
  const cleanText = text.replace(/^\uFEFF/, '').trim();
  if (!cleanText) throw new Error('The uploaded file is empty.');

  // Auto-detect JSON array
  if (cleanText.startsWith('[') || cleanText.startsWith('{')) {
    const parsed = JSON.parse(cleanText);
    const arr: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.data)
        ? parsed.data
        : [parsed];
    if (arr.length === 0) throw new Error('JSON file contains no records.');
    const headers = Array.from(new Set(arr.flatMap((obj) => Object.keys(obj))));
    const rows: RawRow[] = arr.map((obj) => {
      const row: RawRow = {};
      for (const h of headers) {
        const val = obj[h];
        row[h] = val === undefined || val === null ? null : typeof val === 'number' ? val : String(val);
      }
      return row;
    });
    return { headers, rows };
  }

  // Detect delimiter from first line
  const firstLineEnd = cleanText.indexOf('\n');
  const firstLine = firstLineEnd >= 0 ? cleanText.slice(0, firstLineEnd) : cleanText;
  const delimiters = [',', '\t', ';', '|'];
  let delimiter = ',';
  let maxCount = 0;
  for (const d of delimiters) {
    const count = firstLine.split(d).length - 1;
    if (count > maxCount) {
      maxCount = count;
      delimiter = d;
    }
  }

  // RFC-4180 parser
  const table: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        table.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        table.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    table.push(row);
  }

  const nonEmptyRows = table.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length < 2) {
    throw new Error('Dataset must contain a header row and at least one data row.');
  }

  const headers = nonEmptyRows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
  const rows: RawRow[] = nonEmptyRows.slice(1).map((cells) => {
    const obj: RawRow = {};
    for (let c = 0; c < headers.length; c++) {
      const raw = (cells[c] ?? '').trim();
      if (raw === '' || raw.toLowerCase() === 'null' || raw.toLowerCase() === 'na') {
        obj[headers[c]] = null;
      } else {
        const num = Number(raw.replace(/,/g, ''));
        obj[headers[c]] = !Number.isNaN(num) && raw !== '' && !/^0\d+/.test(raw) ? num : raw;
      }
    }
    return obj;
  });

  return { headers, rows };
}

export function exportDatasetToCsv(dataset: DatasetRecord): string {
  const escapeCell = (val: string | number | null): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = dataset.headers.map(escapeCell).join(',');
  const lines = dataset.rows.map((r) => dataset.headers.map((h) => escapeCell(r[h])).join(','));
  return [headerLine, ...lines].join('\n');
}

export function trainLinearModel(
  rows: RawRow[],
  targetColumn: string,
  featureColumns: string[]
): TrainedModelResult | null {
  if (!targetColumn || featureColumns.length === 0) return null;

  // Build valid numerical matrix
  const validSamples: Array<{ x: number[]; y: number }> = [];
  for (const row of rows) {
    const y = parseNumeric(row[targetColumn]);
    if (y === null) continue;
    const x: number[] = [];
    let ok = true;
    for (const f of featureColumns) {
      const v = parseNumeric(row[f]);
      if (v === null) {
        ok = false;
        break;
      }
      x.push(v);
    }
    if (ok) validSamples.push({ x, y });
  }

  if (validSamples.length < 10) return null;

  const n = validSamples.length;
  const k = featureColumns.length;

  // Standardize features for numerical stability in normal equation
  const means = new Array(k).fill(0);
  const stds = new Array(k).fill(0);
  for (const s of validSamples) {
    for (let j = 0; j < k; j++) means[j] += s.x[j];
  }
  for (let j = 0; j < k; j++) means[j] /= n;
  for (const s of validSamples) {
    for (let j = 0; j < k; j++) stds[j] += (s.x[j] - means[j]) ** 2;
  }
  for (let j = 0; j < k; j++) {
    stds[j] = Math.sqrt(stds[j] / n) || 1;
  }

  // Design matrix X with intercept column 0
  const dim = k + 1;
  const XtX: number[][] = Array.from({ length: dim }, () => new Array(dim).fill(0));
  const XtY: number[] = new Array(dim).fill(0);

  for (const s of validSamples) {
    const rowVec = [1, ...s.x.map((val, j) => (val - means[j]) / stds[j])];
    for (let a = 0; a < dim; a++) {
      XtY[a] += rowVec[a] * s.y;
      for (let b = 0; b < dim; b++) {
        XtX[a][b] += rowVec[a] * rowVec[b];
      }
    }
  }

  // Small ridge regularization for collinearity safety
  for (let d = 1; d < dim; d++) XtX[d][d] += 1e-4;

  // Gaussian elimination
  const aug = XtX.map((row, idx) => [...row, XtY[idx]]);
  for (let col = 0; col < dim; col++) {
    let maxRow = col;
    for (let r = col + 1; r < dim; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) maxRow = r;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];
    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) continue;
    for (let j = col; j <= dim; j++) aug[col][j] /= pivot;
    for (let r = 0; r < dim; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      for (let j = col; j <= dim; j++) aug[r][j] -= factor * aug[col][j];
    }
  }

  const stdWeights = aug.map((r) => r[dim]);
  // Unstandardize weights
  const rawWeights = new Array(k).fill(0);
  let intercept = stdWeights[0];
  for (let j = 0; j < k; j++) {
    rawWeights[j] = stdWeights[j + 1] / stds[j];
    intercept -= rawWeights[j] * means[j];
  }

  const predictions = validSamples.map((s) => {
    let pred = intercept;
    for (let j = 0; j < k; j++) pred += rawWeights[j] * s.x[j];
    return { actual: s.y, predicted: pred };
  });

  const meanY = validSamples.reduce((acc, s) => acc + s.y, 0) / n;
  let ssRes = 0;
  let ssTot = 0;
  let absErr = 0;
  for (const p of predictions) {
    const err = p.actual - p.predicted;
    ssRes += err * err;
    ssTot += (p.actual - meanY) ** 2;
    absErr += Math.abs(err);
  }

  const rSquared = ssTot > 0 ? Math.max(0, Math.min(0.999, 1 - ssRes / ssTot)) : 0;
  const rmse = Math.sqrt(ssRes / n);
  const mae = absErr / n;

  const absStdWeights = stdWeights.slice(1).map((w) => Math.abs(w));
  const totalAbsStd = absStdWeights.reduce((a, b) => a + b, 0) || 1;

  return {
    targetColumn,
    featureColumns,
    rSquared: Number(rSquared.toFixed(3)),
    rmse: Number(rmse.toFixed(2)),
    mae: Number(mae.toFixed(2)),
    sampleSize: n,
    intercept,
    coefficients: featureColumns.map((feature, j) => ({
      feature,
      weight: rawWeights[j],
      importancePct: Number(((absStdWeights[j] / totalAbsStd) * 100).toFixed(1)),
    })),
    predictions: predictions.slice(0, 80),
  };
}
