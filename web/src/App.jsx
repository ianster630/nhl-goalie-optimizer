import React, { useState, useMemo, useRef } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Clock,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Sliders,
  Upload,
  CheckCircle2,
  XCircle,
  Info,
  RotateCcw,
  Sparkles,
  BarChart3,
  Timer
} from 'lucide-react';

// ============================================================================
// 1. EMPIRICAL BASELINE RATES (Extracted from MoneyPuck 2021-2026 Shot Logs)
// ============================================================================
const DEFAULT_RATE_LOOKUP = {
  "5v5_tied": {
    lam_for: 983.293129 / 1453040,      // ~0.000676714 goals/sec (2.44 xGF/60)
    lam_against: 983.293129 / 1453040,  // ~0.000676714 goals/sec (2.44 xGA/60)
    label: "5v5 Tied"
  },
  "5v5_down1": {
    lam_for: 1672.335003 / 2152181,     // ~0.000777042 goals/sec (2.80 xGF/60)
    lam_against: 1360.690887 / 2152181, // ~0.000632238 goals/sec (2.28 xGA/60)
    label: "5v5 Trailing by 1"
  },
  "5v5_down2": {
    lam_for: 1154.126965 / 1352164,     // ~0.000853541 goals/sec (3.07 xGF/60)
    lam_against: 855.682387 / 1352164,  // ~0.000632824 goals/sec (2.28 xGA/60)
    label: "5v5 Trailing by 2"
  },
  "6v5_down1": {
    lam_for: 452.18598 / 256512,        // ~0.001762826 goals/sec (6.35 xGF/60)
    lam_against: 1093.363757 / 256512,  // ~0.004262427 goals/sec (15.34 xGA/60)
    label: "6v5 Pulled Goalie (Down 1)"
  },
  "6v5_down2": {
    lam_for: 511.556056 / 198672,       // ~0.002574878 goals/sec (9.27 xGF/60)
    lam_against: 577.739856 / 198672,   // ~0.002908008 goals/sec (10.47 xGA/60)
    label: "6v5 Pulled Goalie (Down 2)"
  }
};

// ============================================================================
// 2. ALL 32 NHL TEAMS (2025-2026 5v5 xGF/60 & xGA/60 Strength Multipliers)
// ============================================================================
const DEFAULT_TEAMS = {
  ANA: { code: "ANA", name: "Anaheim Ducks", color: "#F47A38", off: 1.0778, def: 1.0471, actualPullSec: 88.5, gamesPulled: 19 },
  BOS: { code: "BOS", name: "Boston Bruins", color: "#FFB81C", off: 0.9850, def: 0.9420, actualPullSec: 94.2, gamesPulled: 17 },
  BUF: { code: "BUF", name: "Buffalo Sabres", color: "#003087", off: 1.0120, def: 1.0280, actualPullSec: 91.0, gamesPulled: 21 },
  CGY: { code: "CGY", name: "Calgary Flames", color: "#D2001C", off: 0.9740, def: 0.9890, actualPullSec: 89.4, gamesPulled: 18 },
  CAR: { code: "CAR", name: "Carolina Hurricanes", color: "#CE1126", off: 1.1995, def: 0.8963, actualPullSec: 95.8, gamesPulled: 15 },
  CHI: { code: "CHI", name: "Chicago Blackhawks", color: "#CF0A2C", off: 0.9020, def: 1.1150, actualPullSec: 84.0, gamesPulled: 24 },
  COL: { code: "COL", name: "Colorado Avalanche", color: "#6F263D", off: 1.1646, def: 0.9159, actualPullSec: 130.0, gamesPulled: 16 },
  CBJ: { code: "CBJ", name: "Columbus Blue Jackets", color: "#002654", off: 1.0664, def: 1.0140, actualPullSec: 92.3, gamesPulled: 20 },
  DAL: { code: "DAL", name: "Dallas Stars", color: "#006847", off: 1.0410, def: 0.9050, actualPullSec: 109.0, gamesPulled: 22 },
  DET: { code: "DET", name: "Detroit Red Wings", color: "#CE1126", off: 0.9940, def: 1.0310, actualPullSec: 114.7, gamesPulled: 23 },
  EDM: { code: "EDM", name: "Edmonton Oilers", color: "#FF4C00", off: 1.1320, def: 0.9580, actualPullSec: 96.5, gamesPulled: 16 },
  FLA: { code: "FLA", name: "Florida Panthers", color: "#C8102E", off: 1.0420, def: 0.9180, actualPullSec: 126.1, gamesPulled: 18 },
  LAK: { code: "LAK", name: "Los Angeles Kings", color: "#A2AAAD", off: 1.0080, def: 0.8990, actualPullSec: 90.2, gamesPulled: 17 },
  MIN: { code: "MIN", name: "Minnesota Wild", color: "#154734", off: 1.0190, def: 0.9380, actualPullSec: 98.6, gamesPulled: 13 },
  MTL: { code: "MTL", name: "Montreal Canadiens", color: "#AF1E2D", off: 0.9560, def: 1.0690, actualPullSec: 93.4, gamesPulled: 22 },
  NSH: { code: "NSH", name: "Nashville Predators", color: "#FFB81C", off: 0.9980, def: 0.9760, actualPullSec: 87.8, gamesPulled: 19 },
  NJD: { code: "NJD", name: "New Jersey Devils", color: "#CE1126", off: 1.0476, def: 0.9906, actualPullSec: 94.0, gamesPulled: 18 },
  NYI: { code: "NYI", name: "New York Islanders", color: "#00539B", off: 0.9680, def: 0.9820, actualPullSec: 97.2, gamesPulled: 20 },
  NYR: { code: "NYR", name: "New York Rangers", color: "#0038A8", off: 1.0350, def: 0.9540, actualPullSec: 91.5, gamesPulled: 16 },
  OTT: { code: "OTT", name: "Ottawa Senators", color: "#C52032", off: 1.0240, def: 1.0190, actualPullSec: 101.8, gamesPulled: 24 },
  PHI: { code: "PHI", name: "Philadelphia Flyers", color: "#F74902", off: 0.9790, def: 1.0040, actualPullSec: 88.0, gamesPulled: 21 },
  PIT: { code: "PIT", name: "Pittsburgh Penguins", color: "#FCB514", off: 1.0850, def: 1.0218, actualPullSec: 107.8, gamesPulled: 20 },
  SJS: { code: "SJS", name: "San Jose Sharks", color: "#006D75", off: 0.8890, def: 1.1320, actualPullSec: 82.5, gamesPulled: 25 },
  SEA: { code: "SEA", name: "Seattle Kraken", color: "#99D9D9", off: 0.9620, def: 0.9650, actualPullSec: 89.1, gamesPulled: 18 },
  STL: { code: "STL", name: "St. Louis Blues", color: "#002F87", off: 0.9540, def: 1.0220, actualPullSec: 86.7, gamesPulled: 19 },
  TBL: { code: "TBL", name: "Tampa Bay Lightning", color: "#002868", off: 1.0647, def: 0.8849, actualPullSec: 99.4, gamesPulled: 18 },
  TOR: { code: "TOR", name: "Toronto Maple Leafs", color: "#00205B", off: 1.0710, def: 0.9520, actualPullSec: 95.1, gamesPulled: 15 },
  UTA: { code: "UTA", name: "Utah Hockey Club", color: "#71AFE5", off: 1.0579, def: 0.9331, actualPullSec: 93.8, gamesPulled: 17 },
  VAN: { code: "VAN", name: "Vancouver Canucks", color: "#00205B", off: 1.0150, def: 0.9490, actualPullSec: 90.6, gamesPulled: 16 },
  VGK: { code: "VGK", name: "Vegas Golden Knights", color: "#B4975A", off: 1.0446, def: 0.8937, actualPullSec: 92.0, gamesPulled: 15 },
  WSH: { code: "WSH", name: "Washington Capitals", color: "#C8102E", off: 1.0792, def: 1.0485, actualPullSec: 117.1, gamesPulled: 16 },
  WPG: { code: "WPG", name: "Winnipeg Jets", color: "#041E42", off: 1.0380, def: 0.8910, actualPullSec: 91.4, gamesPulled: 14 }
};

const AVG_TEAM = { code: "AVG", name: "NHL League Average", color: "#64748b", off: 1.0, def: 1.0 };

// ============================================================================
// 3. BACKWARD-INDUCTION MARKOV CHAIN SOLVER (Ported from Python Notebook)
// ============================================================================
function solveMatchupPull({
  trailingTeam,
  leadingTeam,
  rateLookup,
  setupCostSec = 8,
  fatigueHalfLife = 150,
  enableFatigue = true
}) {
  const tr = trailingTeam || AVG_TEAM;
  const ld = leadingTeam || AVG_TEAM;

  const matchupForMult = tr.off * ld.def;
  const matchupAgainstMult = ld.off * tr.def;

  // Overtime win probability calibrated by relative 5v5 xG share
  const trShare = tr.off / tr.def;
  const ldShare = ld.off / ld.def;
  const otWp = trShare / (trShare + ldShare);

  const T = 600; // Final 600 seconds (10:00 remaining)
  const states = [1, 0, -1, -2, -3];

  const V_never = {};
  const V_6v5 = {};
  states.forEach((s) => {
    V_never[s] = new Float64Array(T + 1);
    V_6v5[s] = new Float64Array(T + 1);
  });

  V_never[1][T] = 1.0;
  V_never[0][T] = otWp;
  V_6v5[1][T] = 1.0;
  V_6v5[0][T] = otWp;

  const l_tied_f = rateLookup["5v5_tied"].lam_for * matchupForMult;
  const l_tied_a = rateLookup["5v5_tied"].lam_against * matchupAgainstMult;

  const l_5v5_d1_f = rateLookup["5v5_down1"].lam_for * matchupForMult;
  const l_5v5_d1_a = rateLookup["5v5_down1"].lam_against * matchupAgainstMult;

  const l_5v5_d2_f = rateLookup["5v5_down2"].lam_for * matchupForMult;
  const l_5v5_d2_a = rateLookup["5v5_down2"].lam_against * matchupAgainstMult;

  const l_6v5_d1_f_base = rateLookup["6v5_down1"].lam_for * matchupForMult;
  const l_6v5_d1_a = rateLookup["6v5_down1"].lam_against * matchupAgainstMult;

  const l_6v5_d2_f_base = rateLookup["6v5_down2"].lam_for * matchupForMult;
  const l_6v5_d2_a = rateLookup["6v5_down2"].lam_against * matchupAgainstMult;

  for (let idx = T - 1; idx >= 0; idx--) {
    const secLeft = T - idx;
    const fatigue = enableFatigue
      ? 0.52 + 0.48 * Math.exp(-secLeft / Math.max(15, fatigueHalfLife))
      : 1.0;

    const l_6v5_d1_f = l_6v5_d1_f_base * fatigue;
    const l_6v5_d2_f = l_6v5_d2_f_base * fatigue;

    // 1. Pure 5v5 (Never Pull)
    V_never[1][idx] =
      l_5v5_d1_a * 1.0 +
      l_5v5_d1_f * V_never[0][idx + 1] +
      (1 - l_5v5_d1_a - l_5v5_d1_f) * V_never[1][idx + 1];

    V_never[0][idx] =
      l_tied_f * V_never[1][idx + 1] +
      l_tied_a * V_never[-1][idx + 1] +
      (1 - l_tied_f - l_tied_a) * V_never[0][idx + 1];

    V_never[-1][idx] =
      l_5v5_d1_f * V_never[0][idx + 1] +
      l_5v5_d1_a * V_never[-2][idx + 1] +
      (1 - l_5v5_d1_f - l_5v5_d1_a) * V_never[-1][idx + 1];

    V_never[-2][idx] =
      l_5v5_d2_f * V_never[-1][idx + 1] +
      l_5v5_d2_a * V_never[-3][idx + 1] +
      (1 - l_5v5_d2_f - l_5v5_d2_a) * V_never[-2][idx + 1];

    V_never[-3][idx] =
      l_5v5_d2_f * V_never[-2][idx + 1] +
      (1 - l_5v5_d2_f) * V_never[-3][idx + 1];

    // 2. Committed 6v5 (1-second step; one-time setup cost applied below)
    V_6v5[1][idx] = V_never[1][idx];

    V_6v5[0][idx] =
      l_tied_f * V_6v5[1][idx + 1] +
      l_tied_a * V_6v5[-1][idx + 1] +
      (1 - l_tied_f - l_tied_a) * V_6v5[0][idx + 1];

    V_6v5[-1][idx] =
      l_6v5_d1_f * V_6v5[0][idx + 1] +
      l_6v5_d1_a * V_6v5[-2][idx + 1] +
      (1 - l_6v5_d1_f - l_6v5_d1_a) * V_6v5[-1][idx + 1];

    V_6v5[-2][idx] =
      l_6v5_d2_f * V_6v5[-1][idx + 1] +
      l_6v5_d2_a * V_6v5[-3][idx + 1] +
      (1 - l_6v5_d2_f - l_6v5_d2_a) * V_6v5[-2][idx + 1];

    V_6v5[-3][idx] =
      l_6v5_d2_f * V_6v5[-2][idx + 1] +
      (1 - l_6v5_d2_f) * V_6v5[-3][idx + 1];
  }

  // Apply one-time setup delay upon pulling goalie
  const pull_d1 = new Float64Array(T + 1);
  const pull_d2 = new Float64Array(T + 1);
  for (let i = 0; i <= T; i++) {
    const shifted = Math.min(T, i + setupCostSec);
    pull_d1[i] = V_6v5[-1][shifted];
    pull_d2[i] = V_6v5[-2][shifted];
  }

  let opt_d1_sec = 0;
  let opt_d2_sec = 0;
  let peak_gain_d1 = 0;
  let peak_gain_d2 = 0;

  for (let i = 0; i <= T; i++) {
    const secRem = T - i;
    const gain1 = pull_d1[i] - V_never[-1][i];
    const gain2 = pull_d2[i] - V_never[-2][i];

    if (opt_d1_sec === 0 && gain1 > 0) {
      opt_d1_sec = secRem;
    }
    if (opt_d2_sec === 0 && gain2 > 0) {
      opt_d2_sec = secRem;
    }
    if (gain1 > peak_gain_d1) peak_gain_d1 = gain1;
    if (gain2 > peak_gain_d2) peak_gain_d2 = gain2;
  }

  return {
    otWp,
    matchupForMult,
    matchupAgainstMult,
    opt_d1_sec,
    opt_d2_sec,
    peak_gain_d1: peak_gain_d1 * 100,
    peak_gain_d2: peak_gain_d2 * 100,
    never_d1: V_never[-1],
    pull_d1,
    never_d2: V_never[-2],
    pull_d2
  };
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================================================
// 4. INTERACTIVE DUAL-LINE WIN PROBABILITY SVG CHART
// ============================================================================
function WinProbabilityChart({
  neverArr,
  pullArr,
  optSec,
  currentClockSec,
  onSelectClock,
  deficit,
  trailingCode
}) {
  const svgRef = useRef(null);
  const [hoverSec, setHoverSec] = useState(null);

  const width = 760;
  const height = 320;
  const pad = { top: 24, right: 24, bottom: 42, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Determine dynamic Y max (in %)
  const maxValPct = useMemo(() => {
    let m = 0;
    for (let i = 0; i <= 600; i++) {
      if (neverArr[i] * 100 > m) m = neverArr[i] * 100;
      if (pullArr[i] * 100 > m) m = pullArr[i] * 100;
    }
    return Math.max(5, Math.ceil(m * 1.15));
  }, [neverArr, pullArr]);

  // X goes from 600s remaining (left) down to 0s remaining (right)
  const xScale = (secRem) => pad.left + ((600 - secRem) / 600) * plotW;
  const yScale = (pct) => pad.top + plotH - (pct / maxValPct) * plotH;

  // Build SVG paths (sample every 2 seconds for crispness & speed)
  const { neverPath, pullPath, gainAreaPath } = useMemo(() => {
    const nPts = [];
    const pPts = [];
    const areaTop = [];
    const areaBot = [];

    for (let s = 600; s >= 0; s -= 2) {
      const idx = 600 - s;
      const x = xScale(s).toFixed(1);
      const nPct = neverArr[idx] * 100;
      const pPct = pullArr[idx] * 100;
      const yn = yScale(nPct).toFixed(1);
      const yp = yScale(pPct).toFixed(1);

      nPts.push(`${nPts.length === 0 ? 'M' : 'L'}${x},${yn}`);
      pPts.push(`${pPts.length === 0 ? 'M' : 'L'}${x},${yp}`);

      if (pPct >= nPct) {
        areaTop.push(`${x},${yp}`);
        areaBot.unshift(`${x},${yn}`);
      }
    }

    const areaStr =
      areaTop.length > 1
        ? `M${areaTop.join(' L')} L${areaBot.join(' L')} Z`
        : '';

    return {
      neverPath: nPts.join(' '),
      pullPath: pPts.join(' '),
      gainAreaPath: areaStr
    };
  }, [neverArr, pullArr, maxValPct]);

  const handlePointerMove = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const clampedX = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    const secRem = Math.round(600 - ((clampedX - pad.left) / plotW) * 600);
    setHoverSec(secRem);
  };

  const handleClick = () => {
    if (hoverSec !== null && onSelectClock) {
      onSelectClock(Math.max(5, Math.min(600, hoverSec)));
    }
  };

  const activeSec = hoverSec !== null ? hoverSec : currentClockSec;
  const activeIdx = 600 - activeSec;
  const activeNeverPct = (neverArr[activeIdx] || 0) * 100;
  const activePullPct = (pullArr[activeIdx] || 0) * 100;
  const activeDiffPct = activePullPct - activeNeverPct;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => +(t * maxValPct).toFixed(1));
  const xTicks = [600, 480, 360, 240, 120, 0];

  const accentColor = deficit === 1 ? '#f43f5e' : '#38bdf8';

  return (
    <div className="relative select-none">
      {/* Live Readout Bar above Chart */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          <span>
            {hoverSec !== null ? 'Inspecting Clock:' : 'Selected Game Clock:'}
          </span>
          <span className="font-mono font-bold text-white text-sm">
            {formatClock(activeSec)}
          </span>
          <span className="text-slate-500 hidden sm:inline">(Click chart to lock time)</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-slate-400 inline-block" />
            <span className="text-slate-400">Keep 5v5:</span>
            <span className="text-slate-200 font-semibold">{activeNeverPct.toFixed(2)}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: accentColor }}
            />
            <span className="text-slate-400">Pull 6v5:</span>
            <span className="text-white font-semibold">{activePullPct.toFixed(2)}%</span>
          </div>
          <div
            className={`px-2 py-0.5 rounded font-semibold ${
              activeDiffPct > 0
                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
            }`}
          >
            {activeDiffPct >= 0 ? '+' : ''}
            {activeDiffPct.toFixed(2)}% WP
          </div>
        </div>
      </div>

      {/* Responsive SVG Canvas */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto cursor-crosshair overflow-visible"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoverSec(null)}
        onClick={handleClick}
      >
        <defs>
          <linearGradient id="wpGainGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines & Y-Axis Labels */}
        {yTicks.map((val, i) => {
          const y = yScale(val);
          return (
            <g key={i}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#1e293b"
                strokeDasharray="3,3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono"
              >
                {val}%
              </text>
            </g>
          );
        })}

        {/* Vertical Gridlines & X-Axis Labels */}
        {xTicks.map((sec) => {
          const x = xScale(sec);
          return (
            <g key={sec}>
              <line
                x1={x}
                y1={pad.top}
                x2={x}
                y2={pad.top + plotH}
                stroke="#1e293b"
                strokeDasharray="3,3"
              />
              <text
                x={x}
                y={pad.top + plotH + 18}
                textAnchor="middle"
                className="fill-slate-400 text-[11px] font-mono"
              >
                {formatClock(sec)}
              </text>
            </g>
          );
        })}

        {/* Axis Titles */}
        <text
          x={pad.left + plotW / 2}
          y={height - 4}
          textAnchor="middle"
          className="fill-slate-400 text-[11px] font-medium"
        >
          3rd Period Regulation Clock Remaining (Minutes : Seconds)
        </text>

        {/* Shaded Win Probability Gain Wedge */}
        {gainAreaPath && <path d={gainAreaPath} fill="url(#wpGainGrad)" />}

        {/* Optimal Crossover Vertical Line */}
        {optSec > 0 && (
          <g>
            <line
              x1={xScale(optSec)}
              y1={pad.top}
              x2={xScale(optSec)}
              y2={pad.top + plotH}
              stroke="#10b981"
              strokeWidth="1.75"
              strokeDasharray="5,4"
            />
            <rect
              x={Math.min(width - pad.right - 118, Math.max(pad.left + 4, xScale(optSec) - 56))}
              y={pad.top + 4}
              width="114"
              height="20"
              rx="4"
              fill="#064e3b"
              stroke="#10b981"
              strokeWidth="1"
            />
            <text
              x={Math.min(width - pad.right - 61, Math.max(pad.left + 61, xScale(optSec)))}
              y={pad.top + 17}
              textAnchor="middle"
              className="fill-emerald-300 text-[10px] font-mono font-bold"
            >
              OPTIMAL {formatClock(optSec)}
            </text>
          </g>
        )}

        {/* Never Pull Baseline Curve (Dashed) */}
        <path
          d={neverPath}
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2.2"
          strokeDasharray="6,4"
        />

        {/* Pull Now Curve (Solid) */}
        <path
          d={pullPath}
          fill="none"
          stroke={accentColor}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Active Clock Crosshair & Points */}
        <line
          x1={xScale(activeSec)}
          y1={pad.top}
          x2={xScale(activeSec)}
          y2={pad.top + plotH}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <circle
          cx={xScale(activeSec)}
          cy={yScale(activeNeverPct)}
          r="4.5"
          fill="#0f172a"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        <circle
          cx={xScale(activeSec)}
          cy={yScale(activePullPct)}
          r="5.5"
          fill={accentColor}
          stroke="#ffffff"
          strokeWidth="2"
        />
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-6 mt-2 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <span className="w-6 border-t-2 border-dashed border-slate-400 inline-block" />
          <span>Never Pull Goalie (Pure 5v5)</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="w-6 h-1 rounded-full inline-block"
            style={{ backgroundColor: accentColor }}
          />
          <span>
            Pull Goalie Now ({trailingCode} 6v5)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-emerald-500/30 border border-emerald-400 inline-block" />
          <span>Optimal Pull Window (+Win Prob)</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 5. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [rateLookup, setRateLookup] = useState(DEFAULT_RATE_LOOKUP);
  const [teams, setTeams] = useState(DEFAULT_TEAMS);

  // Matchup & Game State Controls (Default: FLA trailing TBL down 1)
  const [trailingCode, setTrailingCode] = useState("FLA");
  const [leadingCode, setLeadingCode] = useState("TBL");
  const [deficit, setDeficit] = useState(1); // 1 or 2 goals
  const [clockSec, setClockSec] = useState(150); // 2:30 remaining
  const [setupCostSec, setSetupCostSec] = useState(8);
  const [fatigueHalfLife, setFatigueHalfLife] = useState(150);
  const [enableFatigue, setEnableFatigue] = useState(true);

  // JSON Import Drawer State
  const [showImportModal, setShowImportModal] = useState(false);
  const [jsonInput, setJsonInput] = useState("");
  const [importStatus, setImportStatus] = useState(null);

  const sortedTeamList = useMemo(
    () => Object.values(teams).sort((a, b) => a.name.localeCompare(b.name)),
    [teams]
  );

  // Run Backward Induction Solver in real time
  const simResult = useMemo(() => {
    return solveMatchupPull({
      trailingTeam: teams[trailingCode],
      leadingTeam: teams[leadingCode],
      rateLookup,
      setupCostSec,
      fatigueHalfLife,
      enableFatigue
    });
  }, [teams, trailingCode, leadingCode, rateLookup, setupCostSec, fatigueHalfLife, enableFatigue]);

  // Extract metrics for currently selected deficit (-1 or -2)
  const optPullSec = deficit === 1 ? simResult.opt_d1_sec : simResult.opt_d2_sec;
  const peakGainPct = deficit === 1 ? simResult.peak_gain_d1 : simResult.peak_gain_d2;
  const neverArr = deficit === 1 ? simResult.never_d1 : simResult.never_d2;
  const pullArr = deficit === 1 ? simResult.pull_d1 : simResult.pull_d2;

  const currentIdx = 600 - clockSec;
  const keepNowWp = (neverArr[currentIdx] || 0) * 100;
  const pullNowWp = (pullArr[currentIdx] || 0) * 100;
  const liveDeltaWp = pullNowWp - keepNowWp;
  const shouldPullNow = pullNowWp > keepNowWp;

  // Compute Coach Aggressiveness Leaderboard (comparing 2025-2026 actual pull timing vs model optimum)
  const coachLeaderboard = useMemo(() => {
    return Object.values(teams)
      .map((t) => {
        const resVsAvg = solveMatchupPull({
          trailingTeam: t,
          leadingTeam: AVG_TEAM,
          rateLookup,
          setupCostSec,
          fatigueHalfLife,
          enableFatigue
        });
        const optSec = resVsAvg.opt_d1_sec;
        const gapSec = Math.max(0, optSec - t.actualPullSec);

        // Win prob at model optimum vs win prob if waiting until actualPullSec
        const optIdx = 600 - optSec;
        const actualIdx = Math.min(600, Math.max(0, Math.round(600 - t.actualPullSec)));
        const wpAtOpt = resVsAvg.pull_d1[optIdx] * 100;
        const wpAtActual = resVsAvg.pull_d1[actualIdx] * 100;
        const wpLeftOnTable = Math.max(0, wpAtOpt - wpAtActual);

        return {
          ...t,
          optSec,
          gapSec,
          wpLeftOnTable
        };
      })
      .sort((a, b) => b.actualPullSec - a.actualPullSec);
  }, [teams, rateLookup, setupCostSec, fatigueHalfLife, enableFatigue]);

  const handleSwapTeams = () => {
    setTrailingCode(leadingCode);
    setLeadingCode(trailingCode);
  };

  const handleResetDefaults = () => {
    setRateLookup(DEFAULT_RATE_LOOKUP);
    setTeams(DEFAULT_TEAMS);
    setTrailingCode("FLA");
    setLeadingCode("TBL");
    setDeficit(1);
    setClockSec(150);
    setSetupCostSec(8);
    setFatigueHalfLife(150);
    setEnableFatigue(true);
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      let updated = false;

      if (parsed.rate_lookup) {
        setRateLookup((prev) => ({ ...prev, ...parsed.rate_lookup }));
        updated = true;
      }
      if (parsed.team_mults) {
        setTeams((prev) => {
          const next = { ...prev };
          Object.entries(parsed.team_mults).forEach(([code, mults]) => {
            if (next[code]) {
              next[code] = {
                ...next[code],
                off: Number(mults.off) || next[code].off,
                def: Number(mults.def) || next[code].def
              };
            }
          });
          return next;
        });
        updated = true;
      }

      if (!updated) {
        setImportStatus({
          ok: false,
          msg: 'JSON must include "rate_lookup" and/or "team_mults" keys exported from your notebook.'
        });
        return;
      }

      setImportStatus({ ok: true, msg: "Model parameters imported successfully!" });
      setTimeout(() => {
        setShowImportModal(false);
        setImportStatus(null);
      }, 900);
    } catch (err) {
      setImportStatus({ ok: false, msg: `Invalid JSON: ${err.message}` });
    }
  };

  const trailingTeam = teams[trailingCode];
  const leadingTeam = teams[leadingCode];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top War-Room Navigation Header */}
      <header className="border-b border-slate-800/90 bg-slate-900/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-sky-500 p-0.5 shadow-lg shadow-rose-500/10">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Activity className="w-5 h-5 text-sky-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  NHL Pull-the-Goalie & Win Probability Optimizer
                </h1>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  MARKOV ENGINE v2.6
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Backward-induction stochastic solver calibrated on 636,662 MoneyPuck shots (2021–2026)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Import Notebook JSON</span>
            </button>
            <button
              onClick={handleResetDefaults}
              title="Reset to default parameters"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top KPI Decision Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Optimal Pull Threshold */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Optimal Pull Threshold</span>
              <Timer className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-white tracking-tight">
              {optPullSec > 0 ? formatClock(optPullSec) : "Never"}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              3rd period remaining ({trailingCode} down {deficit})
            </div>
          </div>

          {/* KPI 2: Live Decision Callout at Current Clock */}
          <div
            className={`p-4 rounded-xl border shadow-sm transition ${
              shouldPullNow
                ? 'bg-emerald-950/35 border-emerald-500/40'
                : 'bg-slate-900/90 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Decision at {formatClock(clockSec)}</span>
              {shouldPullNow ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-400" />
              )}
            </div>
            <div
              className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                shouldPullNow ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {shouldPullNow ? 'PULL GOALIE NOW' : 'KEEP GOALIE IN'}
            </div>
            <div className="text-xs font-mono text-slate-300 mt-1">
              Pull: {pullNowWp.toFixed(2)}% vs Keep: {keepNowWp.toFixed(2)}% (
              <span className={liveDeltaWp >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {liveDeltaWp >= 0 ? '+' : ''}
                {liveDeltaWp.toFixed(2)}%
              </span>
              )
            </div>
          </div>

          {/* KPI 3: Peak Win Probability Gain */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Peak Win Prob Gain</span>
              <TrendingUp className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-rose-400 tracking-tight">
              +{peakGainPct.toFixed(2)}%
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Max edge over pure 5v5 strategy
            </div>
          </div>

          {/* KPI 4: Overtime Win Probability */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span>Projected OT / SO Win %</span>
              <Sparkles className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-bold text-sky-400 tracking-tight">
              {(simResult.otWp * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-slate-400 mt-1">
              If {trailingCode} ties {leadingCode} before 0:00
            </div>
          </div>
        </section>

        {/* Main Workspace: Controls Sidebar + Interactive Win Probability Chart */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Control Panel (4 cols) */}
          <div className="lg:col-span-4 space-y-5 p-5 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sliders className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                Matchup & Game State
              </h2>
            </div>

            {/* Matchup Team Selectors */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Trailing Team (Pulling Goalie)
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-8 rounded-sm shrink-0"
                    style={{ backgroundColor: trailingTeam.color }}
                  />
                  <select
                    value={trailingCode}
                    onChange={(e) => setTrailingCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    {sortedTeamList.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.code} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 px-1">
                  <span>5v5 Off: {trailingTeam.off.toFixed(3)}x</span>
                  <span>5v5 Def: {trailingTeam.def.toFixed(3)}x</span>
                </div>
              </div>

              <div className="flex justify-center">
                <button
                  onClick={handleSwapTeams}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3 text-sky-400" />
                  <span>Swap Home / Away Matchup</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Leading Team (Defending Empty Net)
                </label>
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-8 rounded-sm shrink-0"
                    style={{ backgroundColor: leadingTeam.color }}
                  />
                  <select
                    value={leadingCode}
                    onChange={(e) => setLeadingCode(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                  >
                    {sortedTeamList.map((t) => (
                      <option key={t.code} value={t.code}>
                        {t.code} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 px-1">
                  <span>5v5 Off: {leadingTeam.off.toFixed(3)}x</span>
                  <span>5v5 Def: {leadingTeam.def.toFixed(3)}x</span>
                </div>
              </div>
            </div>

            {/* Score Deficit Segmented Toggle */}
            <div className="pt-2 border-t border-slate-800">
              <label className="block text-xs font-medium text-slate-400 mb-2">
                3rd Period Score Deficit
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setDeficit(1)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    deficit === 1
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Down by 1 Goal (-1)
                </button>
                <button
                  onClick={() => setDeficit(2)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    deficit === 2
                      ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Down by 2 Goals (-2)
                </button>
              </div>
            </div>

            {/* Game Clock Slider */}
            <div className="pt-2 border-t border-slate-800">
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-medium text-slate-300">Current Clock Remaining</span>
                <span className="font-mono font-bold text-sky-400 text-sm">
                  {formatClock(clockSec)}
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={600}
                step={1}
                value={clockSec}
                onChange={(e) => setClockSec(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>0:05</span>
                <span>2:30</span>
                <span>5:00</span>
                <span>7:30</span>
                <span>10:00</span>
              </div>
            </div>

            {/* Zone Entry / Setup Delay Slider */}
            <div className="pt-2 border-t border-slate-800">
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-medium text-slate-300" title="Time cost to win offensive zone faceoff or gain entry before 6v5 setup">
                  Zone Setup / Faceoff Delay
                </span>
                <span className="font-mono font-semibold text-slate-200">{setupCostSec}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={setupCostSec}
                onChange={(e) => setSetupCostSec(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                0s = Established O-zone possession; 8–12s = Neutral zone / faceoff trigger.
              </p>
            </div>

            {/* Shift Fatigue Decay Control */}
            <div className="pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300">
                  6v5 Shift Fatigue Decay
                </label>
                <button
                  onClick={() => setEnableFatigue(!enableFatigue)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                    enableFatigue
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  {enableFatigue ? 'ON' : 'OFF'}
                </button>
              </div>
              {enableFatigue && (
                <>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Efficiency Half-Life</span>
                    <span className="font-mono text-slate-200">{fatigueHalfLife}s</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={300}
                    step={10}
                    value={fatigueHalfLife}
                    onChange={(e) => setFatigueHalfLife(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </>
              )}
            </div>
          </div>

          {/* Right Chart & Matchup Rates Panel (8 cols) */}
          <div className="lg:col-span-8 flex flex-col justify-between p-5 rounded-xl bg-slate-900/90 border border-slate-800">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <span>
                      {trailingTeam.name} Trailing {leadingTeam.name} by {deficit}{' '}
                      {deficit === 1 ? 'Goal' : 'Goals'}
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Continuous-time Markov Win Probability trajectory across final 10 minutes
                  </p>
                </div>

                {/* Matchup Scoring Rates Pill */}
                <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono">
                  <div>
                    <span className="text-slate-400">6v5 xGF/60: </span>
                    <span className="text-emerald-400 font-bold">
                      {(
                        rateLookup[deficit === 1 ? '6v5_down1' : '6v5_down2'].lam_for *
                        simResult.matchupForMult *
                        3600
                      ).toFixed(2)}
                    </span>
                  </div>
                  <span className="text-slate-700">|</span>
                  <div>
                    <span className="text-slate-400">EN xGA/60: </span>
                    <span className="text-rose-400 font-bold">
                      {(
                        rateLookup[deficit === 1 ? '6v5_down1' : '6v5_down2'].lam_against *
                        simResult.matchupAgainstMult *
                        3600
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <WinProbabilityChart
                neverArr={neverArr}
                pullArr={pullArr}
                optSec={optPullSec}
                currentClockSec={clockSec}
                onSelectClock={setClockSec}
                deficit={deficit}
                trailingCode={trailingCode}
              />
            </div>

            {/* Empirical State Rate Reference Strip */}
            <div className="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
              {Object.entries(rateLookup).map(([key, val]) => (
                <div
                  key={key}
                  className="p-2 rounded-lg bg-slate-950/80 border border-slate-800/80"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {key.replace('_', ' ')}
                  </div>
                  <div className="text-xs font-mono text-slate-200 mt-0.5">
                    {(val.lam_for * 3600).toFixed(2)}{' '}
                    <span className="text-slate-500">/</span>{' '}
                    {(val.lam_against * 3600).toFixed(2)}
                  </div>
                  <div className="text-[9px] text-slate-500">xGF / xGA per 60</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom Section: NHL Coach Aggressiveness & Optimal Gap Leaderboard */}
        <section className="p-5 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  NHL Coach Aggressiveness & Optimal Pull Gap Leaderboard (Down by 1, 2025–2026)
                </h2>
                <p className="text-xs text-slate-400">
                  Empirical average clock remaining at first 6v5 shot vs. model optimal pull threshold (vs. league-average opponent)
                </p>
              </div>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
              <span>Click any row to load team as Trailing</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">Team</th>
                  <th className="py-2.5 px-3 text-right">5v5 Off / Def</th>
                  <th className="py-2.5 px-3 text-right">Sample Games</th>
                  <th className="py-2.5 px-3 text-right">Actual Avg Pull</th>
                  <th className="py-2.5 px-3 text-right">Model Optimal</th>
                  <th className="py-2.5 px-3 text-right">Timing Gap</th>
                  <th className="py-2.5 px-3 text-right">WP Left on Table</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {coachLeaderboard.slice(0, 14).map((row, idx) => {
                  const isSelected = row.code === trailingCode;
                  return (
                    <tr
                      key={row.code}
                      onClick={() => setTrailingCode(row.code)}
                      className={`transition cursor-pointer ${
                        isSelected
                          ? 'bg-sky-500/15 hover:bg-sky-500/20'
                          : 'hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono text-slate-400">#{idx + 1}</td>
                      <td className="py-2.5 px-3 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: row.color }}
                          />
                          <span className="font-mono font-bold">{row.code}</span>
                          <span className="text-slate-300 hidden sm:inline">{row.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                        {row.off.toFixed(2)}x / {row.def.toFixed(2)}x
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-400">
                        {row.gamesPulled}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-sky-300">
                        {formatClock(row.actualPullSec)} ({row.actualPullSec.toFixed(1)}s)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-400">
                        {formatClock(row.optSec)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-300">
                        -{formatClock(row.gapSec)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-rose-400">
                        +{row.wpLeftOnTable.toFixed(2)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Footer Attribution */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div>
            Empirical shot data & expected goals (`xGoal`) sourced from{' '}
            <a
              href="https://moneypuck.com/data.htm"
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 hover:underline"
            >
              MoneyPuck.com
            </a>{' '}
            (2021–2026 NHL seasons).
          </div>
          <div className="font-mono text-[11px] text-slate-600">
            Continuous-Time Markov Chain Backward Induction
          </div>
        </div>
      </footer>

      {/* JSON Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-sky-400" />
                <span>Import Custom Notebook JSON</span>
              </h3>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportStatus(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Export <code className="text-sky-300">rate_lookup</code> and{' '}
              <code className="text-sky-300">team_mults</code> from{' '}
              <code className="text-slate-200">goalie_pull_optimizer.ipynb</code> using{' '}
              <code className="text-emerald-300">json.dumps(&#123;"rate_lookup": rate_lookup, "team_mults": team_mults&#125;)</code>{' '}
              and paste it below to update the live simulation.
            </p>

            <textarea
              rows={7}
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='{"rate_lookup": {"6v5_down1": {"lam_for": 0.00176, "lam_against": 0.00426}}, "team_mults": {"FLA": {"off": 1.042, "def": 0.918}}}'
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            />

            {importStatus && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                  importStatus.ok
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                <Info className="w-4 h-4 shrink-0" />
                <span>{importStatus.msg}</span>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleImportJson}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer"
              >
                Apply Parameters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}