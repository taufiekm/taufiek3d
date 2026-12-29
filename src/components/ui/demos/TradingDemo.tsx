import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Info,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  TRADING_DEMO_INSTRUMENTS,
  type CandlePoint,
  type MarketCategory,
  type TimeframeKey,
} from '../../../data/portfolioData';
import { usePortfolioStore } from '../../../store/usePortfolioStore';
import { playDemoSuccess, playSoftClick } from '../../../utils/sound';

interface TradingDemoProps {
  onCompleteOrSkip: () => void;
}

type MarketFilter = 'All' | MarketCategory;
const TIMEFRAMES: TimeframeKey[] = ['15M', '1H', '4H', '1D'];

const TF_LABELS: Record<TimeframeKey, string[]> = {
  '15M': [
    '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00',
    '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00',
  ],
  '1H': [],
  '4H': [
    'D1 00', 'D1 04', 'D1 08', 'D1 12', 'D1 16', 'D1 20', 'D2 00', 'D2 04',
    'D2 08', 'D2 12', 'D2 16', 'D2 20', 'D3 00', 'D3 04', 'D3 08', 'D3 12',
  ],
  '1D': [
    'Sep 02', 'Sep 03', 'Sep 04', 'Sep 05', 'Sep 06', 'Sep 07', 'Sep 08', 'Sep 09',
    'Sep 10', 'Sep 11', 'Sep 12', 'Sep 13', 'Sep 14', 'Sep 15', 'Sep 16', 'Sep 17',
  ],
};

function formatPrice(value: number, decimals: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function roundToDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function deriveTimeframeCandles(
  base: CandlePoint[],
  tf: TimeframeKey,
  decimals: number
): CandlePoint[] {
  if (tf === '1H') return base;
  const anchor = base[base.length - 1].c;
  const scale = tf === '15M' ? 0.58 : tf === '4H' ? 1.28 : 1.55;
  const wickScale = tf === '15M' ? 0.72 : tf === '4H' ? 1.18 : 1.32;
  const labels = TF_LABELS[tf];

  return base.map((pt, idx) => {
    const wave = Math.sin(idx * 1.4 + (tf === '15M' ? 0.6 : tf === '4H' ? 1.9 : 3.1));
    const midShift = (pt.c - anchor) * (scale - 1) + wave * (pt.h - pt.l) * 0.16 * (tf === '15M' ? -1 : 1);
    const bodyHalf = ((pt.c - pt.o) * scale) / 2;
    const center = (pt.o + pt.c) / 2 + midShift;
    const o = roundToDecimals(idx === base.length - 1 ? pt.o : center - bodyHalf, decimals);
    const c = roundToDecimals(idx === base.length - 1 ? pt.c : center + bodyHalf, decimals);
    const upperExtra = Math.max(0, pt.h - Math.max(pt.o, pt.c)) * wickScale;
    const lowerExtra = Math.max(0, Math.min(pt.o, pt.c) - pt.l) * wickScale;
    const h = roundToDecimals(Math.max(o, c) + upperExtra, decimals);
    const l = roundToDecimals(Math.min(o, c) - lowerExtra, decimals);
    const v = Math.round(pt.v * (tf === '15M' ? 0.72 : tf === '4H' ? 1.15 : 1.35) + (idx % 3) * 4);
    return {
      t: labels[idx] ?? pt.t,
      o,
      h: Math.max(h, o, c),
      l: Math.min(l, o, c),
      c,
      v,
    };
  });
}

function computeEma(values: number[], period = 5): number[] {
  const k = 2 / (period + 1);
  const ema: number[] = [];
  values.forEach((val, idx) => {
    if (idx === 0) {
      ema.push(val);
    } else {
      ema.push(val * k + ema[idx - 1] * (1 - k));
    }
  });
  return ema;
}

interface CandlestickChartProps {
  candles: CandlePoint[];
  supportPrice: number;
  resistancePrice: number;
  decimals: number;
  hoveredIndex: number | null;
  onHoverChange: (index: number | null) => void;
}

function CandlestickChart({
  candles,
  supportPrice,
  resistancePrice,
  decimals,
  hoveredIndex,
  onHoverChange,
}: CandlestickChartProps) {
  const width = 380;
  const height = 175;
  const padLeft = 8;
  const padRight = 56;
  const padTop = 14;
  const padBottom = 22;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const pricePlotH = plotH * 0.76;
  const volTop = padTop + plotH * 0.8;
  const volMaxH = plotH * 0.19;

  const emaValues = useMemo(
    () => computeEma(candles.map((c) => c.c), 5),
    [candles]
  );

  const allLows = candles.map((c) => c.l).concat(supportPrice);
  const allHighs = candles.map((c) => c.h).concat(resistancePrice);
  const rawMin = Math.min(...allLows);
  const rawMax = Math.max(...allHighs);
  const padRange = Math.max((rawMax - rawMin) * 0.12, Math.pow(10, -decimals) * 4);
  const minP = rawMin - padRange;
  const maxP = rawMax + padRange;
  const spanP = Math.max(0.00001, maxP - minP);

  const maxVol = Math.max(1, ...candles.map((c) => c.v));
  const stepX = plotW / candles.length;
  const bodyW = Math.max(6, stepX * 0.56);

  const yForPrice = (price: number) => padTop + ((maxP - price) / spanP) * pricePlotH;
  const xForIndex = (idx: number) => padLeft + stepX * idx + stepX / 2;

  const gridTicks = [0, 0.33, 0.66, 1].map((r) => {
    const p = maxP - spanP * r;
    return { p, y: padTop + r * pricePlotH };
  });

  const supY = yForPrice(supportPrice);
  const resY = yForPrice(resistancePrice);
  const emaPoints = emaValues
    .map((val, idx) => `${xForIndex(idx).toFixed(1)},${yForPrice(val).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-[175px] w-full select-none overflow-visible"
      onMouseLeave={() => onHoverChange(null)}
      role="img"
      aria-label="OHLC Candlestick chart with EMA trend, support, resistance, and volume"
    >
      {/* Horizontal gridlines & right-axis price ticks */}
      {gridTicks.map((tick, i) => (
        <g key={i}>
          <line
            x1={padLeft}
            x2={width - padRight}
            y1={tick.y}
            y2={tick.y}
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="1"
          />
          <text
            x={width - padRight + 6}
            y={tick.y + 3}
            fontSize="8.5"
            fill="rgba(255,248,235,0.45)"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          >
            {formatPrice(tick.p, decimals)}
          </text>
        </g>
      ))}

      {/* Dashed Resistance Line */}
      <line
        x1={padLeft}
        x2={width - padRight}
        y1={resY}
        y2={resY}
        stroke="#fb7185"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeDasharray="4 3"
      />
      <rect
        x={padLeft + 2}
        y={Math.max(2, resY - 12)}
        width="56"
        height="11"
        rx="3"
        fill="rgba(251,113,133,0.18)"
      />
      <text
        x={padLeft + 6}
        y={Math.max(10, resY - 3.5)}
        fontSize="7"
        fontWeight="700"
        fill="#fda4af"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        RES {formatPrice(resistancePrice, decimals)}
      </text>

      {/* Dashed Support Line */}
      <line
        x1={padLeft}
        x2={width - padRight}
        y1={supY}
        y2={supY}
        stroke="#34d399"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeDasharray="4 3"
      />
      <rect
        x={padLeft + 2}
        y={Math.min(padTop + pricePlotH - 11, supY + 2)}
        width="56"
        height="11"
        rx="3"
        fill="rgba(52,211,153,0.18)"
      />
      <text
        x={padLeft + 6}
        y={Math.min(padTop + pricePlotH - 3, supY + 10)}
        fontSize="7"
        fontWeight="700"
        fill="#6ee7b7"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        SUP {formatPrice(supportPrice, decimals)}
      </text>

      {/* Subtle Volume Baseline */}
      <line
        x1={padLeft}
        x2={width - padRight}
        y1={volTop + volMaxH}
        y2={volTop + volMaxH}
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
      />

      {/* Hovered column crosshair */}
      {hoveredIndex !== null && candles[hoveredIndex] && (
        <g pointerEvents="none">
          <rect
            x={padLeft + stepX * hoveredIndex}
            y={padTop}
            width={stepX}
            height={plotH}
            fill="rgba(255,255,255,0.045)"
          />
          <line
            x1={xForIndex(hoveredIndex)}
            x2={xForIndex(hoveredIndex)}
            y1={padTop}
            y2={padTop + plotH}
            stroke="rgba(251,191,36,0.45)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
        </g>
      )}

      {/* Volume Bars & OHLC Candlesticks */}
      {candles.map((candle, idx) => {
        const cx = xForIndex(idx);
        const bullish = candle.c >= candle.o;
        const color = bullish ? '#34d399' : '#fb7185';
        const yHigh = yForPrice(candle.h);
        const yLow = yForPrice(candle.l);
        const yOpen = yForPrice(candle.o);
        const yClose = yForPrice(candle.c);
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(2, Math.abs(yClose - yOpen));
        const vHeight = Math.max(2, (candle.v / maxVol) * volMaxH);
        const isHovered = hoveredIndex === idx;

        return (
          <g key={`${candle.t}-${idx}`}>
            {/* Volume bar */}
            <rect
              x={cx - bodyW / 2}
              y={volTop + volMaxH - vHeight}
              width={bodyW}
              height={vHeight}
              rx="1"
              fill={color}
              opacity={isHovered ? 0.52 : 0.24}
            />
            {/* Candle wick */}
            <line
              x1={cx}
              x2={cx}
              y1={yHigh}
              y2={yLow}
              stroke={color}
              strokeWidth={isHovered ? 1.8 : 1.35}
            />
            {/* Candle body */}
            <rect
              x={cx - bodyW / 2}
              y={bodyTop}
              width={bodyW}
              height={bodyH}
              rx="1.2"
              fill={color}
              stroke={isHovered ? '#fef3c7' : color}
              strokeWidth={isHovered ? 0.9 : 0}
            />
            {/* Sparse X-axis time ticks */}
            {(idx === 0 || idx === 5 || idx === 10 || idx === candles.length - 1) && (
              <text
                x={cx}
                y={height - 5}
                fontSize="7.5"
                textAnchor="middle"
                fill="rgba(255,248,235,0.42)"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {candle.t}
              </text>
            )}
            {/* Interactive hover hit target */}
            <rect
              x={padLeft + stepX * idx}
              y={padTop}
              width={stepX}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => onHoverChange(idx)}
            />
          </g>
        );
      })}

      {/* Smooth EMA-5/9 Trend Overlay */}
      <polyline
        fill="none"
        stroke="#fbbf24"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.92"
        pointerEvents="none"
        points={emaPoints}
      />
    </svg>
  );
}

export function TradingDemo({ onCompleteOrSkip }: TradingDemoProps) {
  const audioMuted = usePortfolioStore((s) => s.audioMuted);
  const [marketFilter, setMarketFilter] = useState<MarketFilter>('All');
  const [selectedSymbol, setSelectedSymbol] = useState(TRADING_DEMO_INSTRUMENTS[0].symbol);
  const [timeframe, setTimeframe] = useState<TimeframeKey>('1H');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [tradeSide, setTradeSide] = useState<'Long' | 'Short'>('Long');
  const [step, setStep] = useState<'inspect' | 'review' | 'done'>('inspect');

  const visibleInstruments = useMemo(
    () =>
      marketFilter === 'All'
        ? TRADING_DEMO_INSTRUMENTS
        : TRADING_DEMO_INSTRUMENTS.filter((item) => item.market === marketFilter),
    [marketFilter]
  );

  const active =
    TRADING_DEMO_INSTRUMENTS.find((item) => item.symbol === selectedSymbol) ||
    visibleInstruments[0] ||
    TRADING_DEMO_INSTRUMENTS[0];

  const chartCandles = useMemo(
    () => deriveTimeframeCandles(active.candles, timeframe, active.decimals),
    [active, timeframe]
  );

  const readoutCandle =
    hoveredIndex !== null && chartCandles[hoveredIndex]
      ? chartCandles[hoveredIndex]
      : chartCandles[chartCandles.length - 1];

  const readoutBullish = readoutCandle.c >= readoutCandle.o;

  const trendColor =
    active.trend === 'Bullish'
      ? '#34d399'
      : active.trend === 'Consolidating'
      ? '#fbbf24'
      : '#fb7185';

  const handleSelectFilter = (next: MarketFilter) => {
    playSoftClick(audioMuted);
    setMarketFilter(next);
    setHoveredIndex(null);
    const filtered =
      next === 'All'
        ? TRADING_DEMO_INSTRUMENTS
        : TRADING_DEMO_INSTRUMENTS.filter((item) => item.market === next);
    if (!filtered.some((item) => item.symbol === selectedSymbol) && filtered[0]) {
      setSelectedSymbol(filtered[0].symbol);
      setTradeSide(filtered[0].trend === 'Bearish' ? 'Short' : 'Long');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.06] px-3 py-2 text-[11px] text-cyan-100/90">
        <span className="flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          Educational Forex &amp; Stocks UX demo using strictly fictitious sample OHLC data. No real trading occurs.
        </span>
        <button
          type="button"
          onClick={onCompleteOrSkip}
          className="font-medium text-amber-200 hover:text-amber-100"
        >
          Skip to insight →
        </button>
      </div>

      {/* Account Readiness Snapshot */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="text-[10px] uppercase tracking-wider text-amber-50/55">Account State</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            Demo Sandbox Ready
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="text-[10px] uppercase tracking-wider text-amber-50/55">Market Feed</div>
          <div className="mt-1 text-sm font-semibold text-amber-50">
            {active.market} · <span className="text-amber-200/90">{active.exchange}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <div className="text-[10px] uppercase tracking-wider text-amber-50/55">Active Chart</div>
          <div className="mt-1 text-sm font-semibold text-cyan-200">
            {active.symbol} · {timeframe}
          </div>
        </div>
      </div>

      {step === 'inspect' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          {/* Market filter & instrument picker */}
          <div className="space-y-2.5 md:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-medium text-amber-50/70">1. Select Forex or Stock</div>
              <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-0.5">
                {(['All', 'Forex', 'Stocks'] as MarketFilter[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleSelectFilter(tab)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-all ${
                      marketFilter === tab
                        ? 'bg-cyan-300 text-[#0f172a]'
                        : 'text-amber-50/65 hover:text-amber-50'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              {visibleInstruments.map((item) => {
                const selected = item.symbol === active.symbol;
                const isUp = item.deltaLabel.startsWith('+');
                const isForex = item.market === 'Forex';
                return (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() => {
                      playSoftClick(audioMuted);
                      setSelectedSymbol(item.symbol);
                      setTradeSide(item.trend === 'Bearish' ? 'Short' : 'Long');
                      setHoveredIndex(null);
                    }}
                    className={`w-full rounded-2xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-cyan-300/60 bg-cyan-400/12 shadow-sm'
                        : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-sm font-semibold text-amber-50">
                          {item.symbol}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                            isForex
                              ? 'bg-cyan-400/15 text-cyan-200'
                              : 'bg-amber-300/15 text-amber-200'
                          }`}
                        >
                          {item.market}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-semibold text-amber-50">
                        {item.samplePrice}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span className="truncate text-amber-50/55">
                        {item.name} · {item.exchange}
                      </span>
                      <span
                        className={`ml-2 shrink-0 font-mono text-[10px] font-semibold ${
                          isUp ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {item.deltaLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focused candlestick chart & setup card */}
          <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 md:col-span-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-cyan-200/80">
                  {active.category}
                </div>
                <div className="font-display text-lg font-bold text-amber-50">{active.name}</div>
              </div>
              <div className="text-right">
                <div className="font-mono text-lg font-bold text-amber-50">
                  {active.samplePrice}
                </div>
                <div className="flex items-center justify-end gap-1.5">
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      active.deltaLabel.startsWith('+') ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {active.deltaLabel}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: `${trendColor}22`, color: trendColor }}
                  >
                    {active.trend === 'Bearish' ? (
                      <TrendingDown className="h-3 w-3" />
                    ) : (
                      <TrendingUp className="h-3 w-3" />
                    )}
                    {active.trend}
                  </span>
                </div>
              </div>
            </div>

            {/* Chart toolbar: Timeframes + Legend */}
            <div className="mt-3 rounded-xl border border-white/[0.06] bg-[#0b1021]/85 p-2.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => {
                        playSoftClick(audioMuted);
                        setTimeframe(tf);
                        setHoveredIndex(null);
                      }}
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition-all ${
                        timeframe === tf
                          ? 'bg-amber-200 text-[#121526]'
                          : 'text-amber-50/60 hover:text-amber-50'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2.5 text-[9px] text-amber-50/60">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-3 rounded bg-amber-400" />
                    EMA
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-0.5 w-3 border-t border-dashed border-emerald-400" />
                    S/R
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-1.5 rounded-sm bg-emerald-400/50" />
                    Vol
                  </span>
                </div>
              </div>

              {/* Live OHLC readout strip */}
              <div className="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-amber-50/70">
                <span className="text-amber-200/90">{readoutCandle.t}</span>
                <span>
                  O <strong className="text-amber-50">{formatPrice(readoutCandle.o, active.decimals)}</strong>
                </span>
                <span>
                  H <strong className="text-emerald-300">{formatPrice(readoutCandle.h, active.decimals)}</strong>
                </span>
                <span>
                  L <strong className="text-rose-300">{formatPrice(readoutCandle.l, active.decimals)}</strong>
                </span>
                <span>
                  C{' '}
                  <strong className={readoutBullish ? 'text-emerald-300' : 'text-rose-300'}>
                    {formatPrice(readoutCandle.c, active.decimals)}
                  </strong>
                </span>
              </div>

              <CandlestickChart
                candles={chartCandles}
                supportPrice={active.supportPrice}
                resistancePrice={active.resistancePrice}
                decimals={active.decimals}
                hoveredIndex={hoveredIndex}
                onHoverChange={setHoveredIndex}
              />
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-amber-50/80">{active.summary}</p>

            {/* Compact Setup & Risk Strip */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-white/[0.04] p-2 text-[10px]">
                <div className="text-amber-50/50">Entry Zone</div>
                <div className="mt-0.5 font-mono font-semibold text-amber-50">{active.entryZone}</div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-2 text-[10px]">
                <div className="text-amber-50/50">Invalidation (SL)</div>
                <div className="mt-0.5 font-mono font-semibold text-rose-300">{active.stopZone}</div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-2 text-[10px]">
                <div className="text-amber-50/50">Target (TP)</div>
                <div className="mt-0.5 font-mono font-semibold text-emerald-300">{active.targetZone}</div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-2 text-[10px]">
                <div className="text-amber-50/50">Risk : Reward</div>
                <div className="mt-0.5 font-mono font-semibold text-cyan-200">{active.rrRatio}</div>
              </div>
            </div>

            <div className="mt-2 flex items-start gap-1.5 rounded-xl bg-white/[0.03] px-2.5 py-2 text-[11px]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200" />
              <span className="text-amber-50/80">{active.riskNote}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setTradeSide(active.trend === 'Bearish' ? 'Short' : 'Long');
                setStep('review');
              }}
              className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-semibold text-[#101828] transition-transform hover:scale-[1.01]"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>Review Simulated Trade Plan</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {step === 'review' && (
        <div className="rounded-2xl border border-cyan-300/25 bg-white/[0.04] p-5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-cyan-200">
            2. Simulated Trade Plan Review ({active.market})
          </div>
          <h4 className="mt-1 font-display text-lg font-semibold text-amber-50">
            Verify direction, structure, and risk levels before saving
          </h4>

          {/* Buy / Long vs Sell / Short toggle */}
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setTradeSide('Long');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                tradeSide === 'Long'
                  ? 'border-emerald-300/70 bg-emerald-400/20 text-emerald-200'
                  : 'border-white/10 bg-white/[0.03] text-amber-50/65 hover:bg-white/[0.07]'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Buy / Long Setup
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setTradeSide('Short');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                tradeSide === 'Short'
                  ? 'border-rose-300/70 bg-rose-400/20 text-rose-200'
                  : 'border-white/10 bg-white/[0.03] text-amber-50/65 hover:bg-white/[0.07]'
              }`}
            >
              <ArrowDownRight className="h-4 w-4" />
              Sell / Short Setup
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Instrument · TF</div>
              <div className="mt-0.5 font-semibold text-amber-50">
                {active.symbol} ({timeframe})
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Market Structure</div>
              <div className="mt-0.5 font-semibold" style={{ color: trendColor }}>
                {active.trend}
              </div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Risk : Reward</div>
              <div className="mt-0.5 font-mono font-semibold text-cyan-200">{active.rrRatio}</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Entry Zone</div>
              <div className="mt-0.5 font-mono font-semibold text-amber-50">{active.entryZone}</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Invalidation (SL)</div>
              <div className="mt-0.5 font-mono font-semibold text-rose-300">{active.stopZone}</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-amber-50/55">Target (TP)</div>
              <div className="mt-0.5 font-mono font-semibold text-emerald-300">{active.targetZone}</div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-amber-50/80">
            <strong className="text-amber-200">UX rationale:</strong> Presenting direction, entry, stop-loss, and target together before confirmation slows impulsive taps and keeps educational risk discipline visible.
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                playDemoSuccess(audioMuted);
                setStep('done');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-300 px-4 py-2 text-xs font-semibold text-[#101828]"
            >
              Confirm Simulated Trade Plan
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftClick(audioMuted);
                setStep('inspect');
              }}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-amber-50"
            >
              Back to Chart
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="rounded-2xl border border-emerald-300/30 bg-emerald-400/[0.07] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
            <div>
              <h4 className="font-display text-base font-semibold text-emerald-100">
                Simulated {tradeSide} plan saved for {active.symbol} ({timeframe})
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-amber-50/80">
                No real order was placed. You just walked through the Forex &amp; Stocks UX hierarchy:{' '}
                <strong>asset filter &amp; state first</strong>, <strong>candlestick &amp; key levels second</strong>, and{' '}
                <strong>calm risk-checked confirmation third</strong>.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onCompleteOrSkip}
                  className="rounded-xl bg-amber-200 px-4 py-2 text-xs font-semibold text-[#161628]"
                >
                  Reveal Design Insight
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftClick(audioMuted);
                    setStep('inspect');
                  }}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-amber-50"
                >
                  Inspect Another Asset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
