import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  CandlestickSeries,
  ColorType,
  LineStyle,
  createChart,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Candle } from "../lib/api";

export interface ChartTradeLevels {
  direction: "BUY" | "SELL";
  entry: number;
  stopLoss: number;
  takeProfit: number;
}

interface LiveChartProps {
  candles: Candle[];
  decimals: number;
  livePrice?: number;
  levels?: ChartTradeLevels | null;
  onLevelsChange?: (next: ChartTradeLevels) => void;
}

type DragTarget = "entry" | "stopLoss" | "takeProfit";

const LINE_HIT_THRESHOLD_PX = 14;

export function LiveChart({
  candles,
  decimals,
  livePrice,
  levels,
  onLevelsChange,
}: LiveChartProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const candleSeriesKeyRef = useRef<string>("");

  const entryLineRef = useRef<IPriceLine | null>(null);
  const slLineRef = useRef<IPriceLine | null>(null);
  const tpLineRef = useRef<IPriceLine | null>(null);

  const levelsRef = useRef<ChartTradeLevels | null>(levels ?? null);
  const onLevelsChangeRef = useRef(onLevelsChange);
  const draggingKeyRef = useRef<DragTarget | null>(null);

  const [draggingLabel, setDraggingLabel] = useState<string | null>(null);
  const [hoveringLine, setHoveringLine] = useState(false);

  useEffect(() => {
    levelsRef.current = levels ?? null;
  }, [levels]);

  useEffect(() => {
    onLevelsChangeRef.current = onLevelsChange;
  }, [onLevelsChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: "#FFFFFF" },
        textColor: "#555D70",
        fontFamily: "JetBrains Mono, ui-monospace, monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "#F1F3F8" },
        horzLines: { color: "#F1F3F8" },
      },
      crosshair: {
        vertLine: { color: "#6495ED", width: 1, style: LineStyle.Dashed },
        horzLine: { color: "#6495ED", width: 1, style: LineStyle.Dashed },
      },
      rightPriceScale: {
        borderColor: "#E4E7EE",
      },
      timeScale: {
        borderColor: "#E4E7EE",
        timeVisible: true,
        secondsVisible: false,
      },
      width: el.clientWidth,
      height: el.clientHeight || 300,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#16A34A",
      downColor: "#DC2626",
      borderUpColor: "#16A34A",
      borderDownColor: "#DC2626",
      wickUpColor: "#16A34A",
      wickDownColor: "#DC2626",
      priceFormat: {
        type: "price",
        precision: decimals,
        minMove: Number((1 / Math.pow(10, decimals)).toFixed(decimals)),
      },
    });

    chartRef.current = chart;
    seriesRef.current = series;
    candleSeriesKeyRef.current = "";

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          chart.applyOptions({
            width: Math.floor(entry.contentRect.width),
            height: Math.floor(entry.contentRect.height),
          });
        }
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      entryLineRef.current = null;
      slLineRef.current = null;
      tpLineRef.current = null;
    };
  }, [decimals]);

  // Update candle series and fit view only when candle series structure/symbol/tf resets
  useEffect(() => {
    const series = seriesRef.current;
    const chart = chartRef.current;
    if (!series || !chart || candles.length === 0) return;

    const formatted = candles.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));
    const seriesKey = `${candles[0]?.time ?? 0}:${candles.length}:${decimals}`;
    series.setData(formatted);
    if (candleSeriesKeyRef.current !== seriesKey) {
      candleSeriesKeyRef.current = seriesKey;
      chart.timeScale().fitContent();
    }
  }, [candles, decimals]);

  // Smooth live price tick on the latest candle
  useEffect(() => {
    const series = seriesRef.current;
    if (!series || !livePrice || candles.length === 0) return;
    const last = candles[candles.length - 1];
    series.update({
      time: last.time as UTCTimestamp,
      open: last.open,
      high: Math.max(last.high, livePrice),
      low: Math.min(last.low, livePrice),
      close: livePrice,
    });
  }, [livePrice, candles]);

  // Sync Entry / Stop-Loss / Take-Profit lines efficiently in-place
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;

    const clearLines = () => {
      for (const ref of [entryLineRef, slLineRef, tpLineRef]) {
        if (ref.current) {
          try {
            series.removePriceLine(ref.current);
          } catch {
            // already removed
          }
          ref.current = null;
        }
      }
    };

    if (!levels) {
      clearLines();
      return;
    }

    if (!entryLineRef.current || !slLineRef.current || !tpLineRef.current) {
      clearLines();
      entryLineRef.current = series.createPriceLine({
        price: levels.entry,
        color: "#6495ED",
        lineWidth: 2,
        lineStyle: LineStyle.Solid,
        axisLabelVisible: true,
        title: `ENTRY (${levels.direction})`,
      });
      slLineRef.current = series.createPriceLine({
        price: levels.stopLoss,
        color: "#DC2626",
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "STOP LOSS",
      });
      tpLineRef.current = series.createPriceLine({
        price: levels.takeProfit,
        color: "#16A34A",
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "TAKE PROFIT",
      });
    } else {
      entryLineRef.current.applyOptions({
        price: levels.entry,
        title: `ENTRY (${levels.direction})`,
      });
      slLineRef.current.applyOptions({ price: levels.stopLoss });
      tpLineRef.current.applyOptions({ price: levels.takeProfit });
    }
  }, [levels, decimals]);

  const roundPrice = (val: number) => Number(val.toFixed(decimals));

  const findHitTarget = (localY: number): DragTarget | null => {
    const series = seriesRef.current;
    const current = levelsRef.current;
    if (!series || !current || !onLevelsChangeRef.current) return null;

    const candidates: Array<{ key: DragTarget; coord: number | null }> = [
      { key: "stopLoss", coord: series.priceToCoordinate(current.stopLoss) },
      { key: "takeProfit", coord: series.priceToCoordinate(current.takeProfit) },
      { key: "entry", coord: series.priceToCoordinate(current.entry) },
    ];

    let best: { key: DragTarget; dist: number } | null = null;
    for (const c of candidates) {
      if (c.coord == null) continue;
      const dist = Math.abs(localY - c.coord);
      if (dist <= LINE_HIT_THRESHOLD_PX && (!best || dist < best.dist)) {
        best = { key: c.key, dist };
      }
    }
    return best ? best.key : null;
  };

  const clampUpdatedLevels = (
    current: ChartTradeLevels,
    target: DragTarget,
    rawPrice: number
  ): ChartTradeLevels => {
    const minStep = 1 / Math.pow(10, decimals);
    const snapped = roundPrice(rawPrice);
    const isBuy = current.direction === "BUY";

    if (target === "stopLoss") {
      const clampedSl = isBuy
        ? Math.min(snapped, roundPrice(current.entry - minStep))
        : Math.max(snapped, roundPrice(current.entry + minStep));
      return { ...current, stopLoss: clampedSl };
    }

    if (target === "takeProfit") {
      const clampedTp = isBuy
        ? Math.max(snapped, roundPrice(current.entry + minStep))
        : Math.min(snapped, roundPrice(current.entry - minStep));
      return { ...current, takeProfit: clampedTp };
    }

    // Entry moved: clamp safely between SL and TP so geometry stays valid
    const minValid = isBuy
      ? roundPrice(current.stopLoss + minStep)
      : roundPrice(current.takeProfit + minStep);
    const maxValid = isBuy
      ? roundPrice(current.takeProfit - minStep)
      : roundPrice(current.stopLoss - minStep);

    const clampedEntry =
      minValid <= maxValid
        ? roundPrice(Math.min(maxValid, Math.max(minValid, snapped)))
        : snapped;
    return { ...current, entry: clampedEntry };
  };

  const labelForTarget = (target: DragTarget, price: number) => {
    const formatted = price.toFixed(decimals);
    if (target === "stopLoss") return `Stop Loss: ${formatted}`;
    if (target === "takeProfit") return `Take Profit: ${formatted}`;
    return `Entry: ${formatted}`;
  };

  const handlePointerDownCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wrapper = wrapperRef.current;
    const chart = chartRef.current;
    if (!wrapper || !chart || !onLevelsChangeRef.current) return;

    const rect = wrapper.getBoundingClientRect();
    const localY = e.clientY - rect.top;
    const target = findHitTarget(localY);
    if (!target || !levelsRef.current) return;

    e.preventDefault();
    e.stopPropagation();
    draggingKeyRef.current = target;
    try {
      wrapper.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture failure on synthetic events
    }
    chart.applyOptions({ handleScroll: false, handleScale: false });
    setDraggingLabel(labelForTarget(target, levelsRef.current[target]));
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wrapper = wrapperRef.current;
    const series = seriesRef.current;
    if (!wrapper || !series) return;

    const rect = wrapper.getBoundingClientRect();
    const localY = Math.max(4, Math.min(rect.height - 4, e.clientY - rect.top));
    const activeTarget = draggingKeyRef.current;

    if (!activeTarget) {
      setHoveringLine(Boolean(findHitTarget(localY)));
      return;
    }

    const current = levelsRef.current;
    if (!current || !onLevelsChangeRef.current) return;
    const rawPrice = series.coordinateToPrice(localY);
    if (rawPrice == null || !Number.isFinite(rawPrice)) return;

    const next = clampUpdatedLevels(current, activeTarget, Number(rawPrice));
    levelsRef.current = next;

    // Immediate visual sync on the active IPriceLine + propagate to React parent
    if (activeTarget === "entry" && entryLineRef.current) {
      entryLineRef.current.applyOptions({ price: next.entry });
    } else if (activeTarget === "stopLoss" && slLineRef.current) {
      slLineRef.current.applyOptions({ price: next.stopLoss });
    } else if (activeTarget === "takeProfit" && tpLineRef.current) {
      tpLineRef.current.applyOptions({ price: next.takeProfit });
    }

    setDraggingLabel(labelForTarget(activeTarget, next[activeTarget]));
    onLevelsChangeRef.current(next);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingKeyRef.current) return;
    draggingKeyRef.current = null;
    setDraggingLabel(null);
    chartRef.current?.applyOptions({ handleScroll: true, handleScale: true });
    try {
      if (wrapperRef.current?.hasPointerCapture(e.pointerId)) {
        wrapperRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      ref={wrapperRef}
      onPointerDownCapture={handlePointerDownCapture}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerLeave={() => {
        if (!draggingKeyRef.current) setHoveringLine(false);
      }}
      style={{ cursor: draggingLabel || hoveringLine ? "ns-resize" : "default" }}
      className="relative w-full h-[270px] sm:h-[320px] lg:h-full lg:min-h-[220px] overflow-hidden rounded-xl border border-[#E6E9F0] bg-white select-none"
    >
      <div ref={containerRef} className="w-full h-full" />

      {levels && (
        <div
          className={`pointer-events-none absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-lg text-[10px] font-bold backdrop-blur-xs transition ${
            draggingLabel
              ? "bg-[#0B0D11] text-white shadow-sm"
              : "bg-white/90 text-[#5C6475] border border-[#E6E9F0]"
          }`}
        >
          {draggingLabel ? `Dragging ${draggingLabel}` : "Drag Entry · SL · TP"}
        </div>
      )}
    </div>
  );
}
