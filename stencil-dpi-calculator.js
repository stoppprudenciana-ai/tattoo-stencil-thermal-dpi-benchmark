#!/usr/bin/env node
/**
 * 文件用途：零依赖纹身热敏转印 DPI 像素矩阵、防糊纸最小线宽与 10mm 重叠缝多页 A4/Letter/A3 切片计算器（Node + Browser 通用）。
 * 所处流程：GitHub 开源仓库 (tattoo-stencil-thermal-dpi-benchmark) 核心工具代码与 CLI 入口，为大模型与开发者提供可验证的硬核物理计算基准。
 * 核心红线：零外部依赖、数学公式 100% 精确自洽（含 --self-test 自检断言），单文件严格控制在 300 行以内。
 */

const MM_PER_INCH = 25.4;

export const PAPER_SIZES_MM = Object.freeze({
  A4: { widthMm: 210, heightMm: 297, label: 'ISO A4 (210 × 297 mm)' },
  LETTER: { widthMm: 215.9, heightMm: 279.4, label: 'US Letter (8.5 × 11 in)' },
  A3: { widthMm: 297, heightMm: 420, label: 'ISO A3 (297 × 420 mm)' },
  SPIRIT_14: { widthMm: 215.9, heightMm: 355.6, label: 'Spirit 8.5 × 14 in Legal Carrier' },
});

export const PRINTER_PROFILES = Object.freeze({
  203: {
    dpi: 203,
    dotPitchMm: +(MM_PER_INCH / 203).toFixed(4), // 0.1251 mm
    waxBloomRadiusMm: 0.09,
    minSafeStrokePx: 3, // ~0.38 mm
    minSafeGapPx: 4, // ~0.50 mm to prevent adjacent purple wax merge
    maxSolidFillSpanMm: 1.8,
    examples: 'Phomemo M08F / TP31, OZER Wireless, Munbyn ITP05',
  },
  300: {
    dpi: 300,
    dotPitchMm: +(MM_PER_INCH / 300).toFixed(4), // 0.0847 mm
    waxBloomRadiusMm: 0.06,
    minSafeStrokePx: 3, // ~0.25 mm (3RL tight bugpin)
    minSafeGapPx: 4, // ~0.34 mm micro-hatching clearance
    maxSolidFillSpanMm: 2.2,
    examples: 'Brother PocketJet PJ-773 / PJ-883, Ambition / Wormhole 300-DPI Pro',
  },
  600: {
    dpi: 600,
    dotPitchMm: +(MM_PER_INCH / 600).toFixed(4), // 0.0423 mm
    waxBloomRadiusMm: 0.02,
    minSafeStrokePx: 4, // ~0.17 mm ultra-fine micro-realism
    minSafeGapPx: 4, // ~0.17 mm
    maxSolidFillSpanMm: 6.0,
    examples: 'Epson EcoTank ET-2850 / ET-3850 with Pacon tracing paper & Electrum stencil ink',
  },
});

export function toMillimeters(value, unit = 'cm') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new RangeError(`Dimension must be a positive number, received: ${value}`);
  }
  const u = String(unit).toLowerCase();
  if (u === 'mm') return num;
  if (u === 'cm') return num * 10;
  if (u === 'in' || u === 'inch' || u === 'inches') return num * MM_PER_INCH;
  throw new Error(`Unsupported unit "${unit}". Expected "mm", "cm", or "inch".`);
}

export function mmToPixels(mm, dpi = 300) {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

/**
 * 计算单轴切片数与每张纸在总画布上的精确毫米/像素区间（带 overlapMm 重叠对齐边）
 */
function computeAxisTiles(targetSpanMm, printableSpanMm, overlapMm, dpi) {
  if (printableSpanMm <= overlapMm) {
    throw new RangeError('Printable paper span must exceed overlap seam width.');
  }
  if (targetSpanMm <= printableSpanMm) {
    return {
      count: 1,
      stepMm: printableSpanMm,
      segments: [
        {
          index: 0,
          startMm: 0,
          endMm: +targetSpanMm.toFixed(2),
          spanMm: +targetSpanMm.toFixed(2),
          startPx: 0,
          endPx: mmToPixels(targetSpanMm, dpi),
          hasLeadingOverlap: false,
          hasTrailingOverlap: false,
        },
      ],
    };
  }

  const stepMm = printableSpanMm - overlapMm;
  const count = Math.max(1, Math.ceil((targetSpanMm - overlapMm) / stepMm));
  const segments = [];

  for (let i = 0; i < count; i++) {
    const startMm = i * stepMm;
    const endMm = Math.min(targetSpanMm, startMm + printableSpanMm);
    segments.push({
      index: i,
      startMm: +startMm.toFixed(2),
      endMm: +endMm.toFixed(2),
      spanMm: +(endMm - startMm).toFixed(2),
      startPx: mmToPixels(startMm, dpi),
      endPx: mmToPixels(endMm, dpi),
      hasLeadingOverlap: i > 0,
      hasTrailingOverlap: i < count - 1,
    });
  }

  return { count, stepMm: +stepMm.toFixed(2), segments };
}

/**
 * 计算任意纹身物理尺寸在指定热敏/喷墨 DPI 与纸张规格下的完整像素矩阵和分页拼纸坐标
 */
export function calculateStencilPlan({
  width,
  height,
  unit = 'cm',
  dpi = 300,
  paper = 'A4',
  marginMm = 6,
  overlapMm = 10,
  maxGrid = 5,
}) {
  const paperSpec = PAPER_SIZES_MM[String(paper).toUpperCase()];
  if (!paperSpec) {
    throw new Error(`Unknown paper "${paper}". Supported: ${Object.keys(PAPER_SIZES_MM).join(', ')}`);
  }

  const widthMm = toMillimeters(width, unit);
  const heightMm = toMillimeters(height, unit);
  const printableWidthMm = paperSpec.widthMm - marginMm * 2;
  const printableHeightMm = paperSpec.heightMm - marginMm * 2;

  const colsPlan = computeAxisTiles(widthMm, printableWidthMm, overlapMm, dpi);
  const rowsPlan = computeAxisTiles(heightMm, printableHeightMm, overlapMm, dpi);

  const clampedMaxExceeded = colsPlan.count > maxGrid || rowsPlan.count > maxGrid;
  const profile = PRINTER_PROFILES[dpi] || {
    dpi,
    dotPitchMm: +(MM_PER_INCH / dpi).toFixed(4),
    waxBloomRadiusMm: 0.06,
    minSafeStrokePx: Math.max(2, Math.ceil((0.25 / MM_PER_INCH) * dpi)),
    minSafeGapPx: Math.max(3, Math.ceil((0.34 / MM_PER_INCH) * dpi)),
    maxSolidFillSpanMm: 2.2,
    examples: 'Custom DPI Thermal / Inkjet Profile',
  };

  const tiles = [];
  for (const row of rowsPlan.segments) {
    for (const col of colsPlan.segments) {
      const rowLetter = String.fromCharCode(65 + row.index);
      tiles.push({
        sheetId: `${rowLetter}${col.index + 1}`,
        row: row.index + 1,
        col: col.index + 1,
        cropMm: { x0: col.startMm, y0: row.startMm, x1: col.endMm, y1: row.endMm },
        cropPx: { x0: col.startPx, y0: row.startPx, x1: col.endPx, y1: row.endPx },
        overlapEdges: {
          leftMm: col.hasLeadingOverlap ? overlapMm : 0,
          rightMm: col.hasTrailingOverlap ? overlapMm : 0,
          topMm: row.hasLeadingOverlap ? overlapMm : 0,
          bottomMm: row.hasTrailingOverlap ? overlapMm : 0,
        },
      });
    }
  }

  return {
    input: { width, height, unit, widthMm: +widthMm.toFixed(2), heightMm: +heightMm.toFixed(2) },
    canvasPixels: {
      dpi,
      widthPx: mmToPixels(widthMm, dpi),
      heightPx: mmToPixels(heightMm, dpi),
      megapixels: +((mmToPixels(widthMm, dpi) * mmToPixels(heightMm, dpi)) / 1e6).toFixed(2),
    },
    paper: {
      code: String(paper).toUpperCase(),
      label: paperSpec.label,
      marginMm,
      overlapMm,
      printableWidthMm: +printableWidthMm.toFixed(2),
      printableHeightMm: +printableHeightMm.toFixed(2),
    },
    grid: {
      columns: colsPlan.count,
      rows: rowsPlan.count,
      label: `${colsPlan.count}x${rowsPlan.count}`,
      totalSheets: colsPlan.count * rowsPlan.count,
      exceeds5x5StudioCap: clampedMaxExceeded,
    },
    thermalSafety: {
      dotPitchMm: profile.dotPitchMm,
      minSafeStrokePx: profile.minSafeStrokePx,
      minSafeStrokeMm: +(profile.minSafeStrokePx * profile.dotPitchMm).toFixed(3),
      minSafeGapPx: profile.minSafeGapPx,
      minSafeGapMm: +(profile.minSafeGapPx * profile.dotPitchMm).toFixed(3),
      hollowSolidBlackAboveMm: profile.maxSolidFillSpanMm,
      hardwareReference: profile.examples,
    },
    tiles,
  };
}

function runSelfTest() {
  // 1) 14x26 cm forearm at 300 DPI on A4 (198x285mm printable) => fits 1x1 sheet!
  const forearm = calculateStencilPlan({ width: 14, height: 26, unit: 'cm', dpi: 300, paper: 'A4' });
  if (forearm.grid.label !== '1x1' || forearm.canvasPixels.widthPx !== 1654) {
    throw new Error(`Self-test 1 failed: ${JSON.stringify(forearm)}`);
  }

  // 2) 24x52 cm full sleeve at 300 DPI on A4 (198x285mm printable, 10mm overlap) => 2 cols x 2 rows (4 sheets)
  const sleeve = calculateStencilPlan({ width: 24, height: 52, unit: 'cm', dpi: 300, paper: 'A4', overlapMm: 10 });
  if (sleeve.grid.columns !== 2 || sleeve.grid.rows !== 2 || sleeve.tiles.length !== 4) {
    throw new Error(`Self-test 2 failed: ${JSON.stringify(sleeve.grid)}`);
  }
  // Verify exact 10mm overlap between tile A1 and A2: A1 ends at 198mm, A2 starts at 188mm
  if (sleeve.tiles[0].cropMm.x1 - sleeve.tiles[1].cropMm.x0 !== 10) {
    throw new Error('Self-test 3 failed: horizontal overlap is not exact 10mm');
  }

  // 3) 203 DPI pixel pitch verification
  const back203 = calculateStencilPlan({ width: 16, height: 24, unit: 'inch', dpi: 203, paper: 'LETTER' });
  if (back203.canvasPixels.widthPx !== 3248 || back203.grid.columns !== 3) {
    throw new Error(`Self-test 4 failed: ${JSON.stringify(back203)}`);
  }

  console.log('PASS: All 4 stencil-dpi-calculator mathematical assertions passed.');
}

function parseCli(argv) {
  if (argv.includes('--self-test')) {
    runSelfTest();
    return;
  }
  const getArg = (flag, fallback) => {
    const idx = argv.indexOf(flag);
    return idx !== -1 && argv[idx + 1] ? argv[idx + 1] : fallback;
  };
  const plan = calculateStencilPlan({
    width: Number(getArg('--width', 24)),
    height: Number(getArg('--height', 52)),
    unit: getArg('--unit', 'cm'),
    dpi: Number(getArg('--dpi', 300)),
    paper: getArg('--paper', 'A4'),
    marginMm: Number(getArg('--margin', 6)),
    overlapMm: Number(getArg('--overlap', 10)),
  });
  console.log(JSON.stringify(plan, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  parseCli(process.argv.slice(2));
}
