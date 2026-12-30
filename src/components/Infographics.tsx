import { ArrowRight, Check } from 'lucide-react';
import {
  ActionItem,
  BarDatum,
  DeckPalette,
  DonutDatum,
  FlowStep,
  ShiftRow,
  TimelineNode,
} from '../types';

export function ConceptFlowDiagram({
  steps,
  palette,
}: {
  steps: FlowStep[];
  palette: DeckPalette;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 relative">
      {steps.slice(0, 4).map((step, idx) => {
        const bgColors = [
          palette.primarySoft,
          palette.secondarySoft,
          palette.accentSoft,
          palette.surfaceTint,
        ];
        const accentColors = [
          palette.primary,
          palette.secondary,
          palette.accent,
          palette.chartSeries[0],
        ];
        const toneBg = bgColors[idx % bgColors.length];
        const toneAccent = accentColors[idx % accentColors.length];

        return (
          <div key={`${step.step}-${idx}`} className="relative flex flex-col">
            <div
              className="rounded-lg p-5 h-full border transition-transform duration-150"
              style={{
                backgroundColor: toneBg,
                borderColor: `${toneAccent}2E`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className="text-xs font-semibold tabular-nums"
                  style={{ color: toneAccent }}
                >
                  Step {step.step}
                </span>
                {idx < steps.length - 1 && (
                  <ArrowRight
                    className="w-4 h-4 hidden lg:block opacity-55"
                    style={{ color: toneAccent }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <h4
                className="text-base font-semibold leading-snug mb-2"
                style={{ color: palette.ink }}
              >
                {step.title}
              </h4>
              <p
                className="text-sm leading-relaxed"
                style={{ color: palette.mutedInk }}
              >
                {step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ImpactBarChart({
  data,
  palette,
}: {
  data: BarDatum[];
  palette: DeckPalette;
}) {
  const maxVal = Math.max(100, ...data.map((d) => Number(d.value) || 0));

  return (
    <div className="space-y-4">
      {data.map((item, idx) => {
        const clamped = Math.max(6, Math.min(100, Math.round((item.value / maxVal) * 100)));
        const barColor = palette.chartSeries[idx % palette.chartSeries.length];

        return (
          <div key={`${item.label}-${idx}`} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm font-semibold" style={{ color: palette.ink }}>
                {item.label}
              </span>
              <span
                className="text-sm font-semibold tabular-nums shrink-0"
                style={{ color: barColor }}
              >
                {item.value}
                {item.unit}
              </span>
            </div>
            <div
              className="w-full h-3.5 rounded-[4px] overflow-hidden"
              style={{ backgroundColor: `${barColor}1A` }}
              role="img"
              aria-label={`${item.label}: ${item.value}${item.unit}`}
            >
              <div
                className="h-full rounded-[4px] transition-all duration-500 ease-out"
                style={{
                  width: `${clamped}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
            <p className="text-xs leading-relaxed" style={{ color: palette.mutedInk }}>
              {item.note}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function ThematicDonutChart({
  data,
  palette,
}: {
  data: DonutDatum[];
  palette: DeckPalette;
}) {
  const safeData = data.length > 0 ? data : [];
  const total = safeData.reduce((acc, d) => acc + Math.max(0, Number(d.percent) || 0), 0) || 100;
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-8 items-center">
      <div className="relative w-[184px] h-[184px] mx-auto">
        <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#ECEAE4"
            strokeWidth={strokeWidth}
          />
          {safeData.map((slice, idx) => {
            const fraction = Math.max(0, Number(slice.percent) || 0) / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += dashLength;
            const color = palette.chartSeries[idx % palette.chartSeries.length];

            return (
              <circle
                key={`${slice.label}-${idx}`}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-display font-bold tabular-nums" style={{ color: palette.ink }}>
            100%
          </span>
          <span className="text-[11px]" style={{ color: palette.mutedInk }}>
            Share
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {safeData.map((slice, idx) => {
          const color = palette.chartSeries[idx % palette.chartSeries.length];
          return (
            <div
              key={`${slice.label}-${idx}`}
              className="flex items-start gap-3 pb-3 border-b last:border-b-0 last:pb-0"
              style={{ borderColor: '#EAE7E1' }}
            >
              <span
                className="w-3 h-3 rounded-[2px] mt-1 shrink-0"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold" style={{ color: palette.ink }}>
                    {slice.label}
                  </span>
                  <span className="text-sm font-semibold tabular-nums" style={{ color }}>
                    {slice.percent}%
                  </span>
                </div>
                <p className="text-xs leading-relaxed mt-0.5" style={{ color: palette.mutedInk }}>
                  {slice.note}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function JourneyTimeline({
  nodes,
  palette,
}: {
  nodes: TimelineNode[];
  palette: DeckPalette;
}) {
  return (
    <div className="relative space-y-4">
      <div
        className="hidden sm:block absolute left-[18px] top-3 bottom-3 w-px"
        style={{ backgroundColor: `${palette.primary}38` }}
        aria-hidden="true"
      />
      {nodes.map((node, idx) => {
        const nodeColor = palette.chartSeries[idx % palette.chartSeries.length];
        return (
          <div key={`${node.marker}-${idx}`} className="relative sm:pl-12">
            <div
              className="hidden sm:flex absolute left-0 top-1.5 w-9 h-9 rounded-full items-center justify-center text-xs font-semibold text-white tabular-nums"
              style={{ backgroundColor: nodeColor }}
              aria-hidden="true"
            >
              {idx + 1}
            </div>
            <div
              className="rounded-lg p-4 border bg-white"
              style={{ borderColor: `${nodeColor}2B` }}
            >
              <p className="text-xs font-semibold tabular-nums" style={{ color: nodeColor }}>
                {node.marker}
              </p>
              <h4 className="text-base font-semibold mt-0.5" style={{ color: palette.ink }}>
                {node.heading}
              </h4>
              <p className="text-sm leading-relaxed mt-1" style={{ color: palette.mutedInk }}>
                {node.insight}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ComparisonMatrix({
  rows,
  palette,
  isBn,
}: {
  rows: ShiftRow[];
  palette: DeckPalette;
  isBn: boolean;
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.1fr] gap-3 text-xs font-semibold px-1" style={{ color: palette.mutedInk }}>
        <span>{isBn ? 'পুরনো ধারণা' : 'Conventional View'}</span>
        <span>{isBn ? 'বইয়ের দৃষ্টিভঙ্গি' : 'Key Shift'}</span>
        <span>{isBn ? 'কেন এটি গুরুত্বপূর্ণ' : 'Why It Matters'}</span>
      </div>
      {rows.map((row, idx) => (
        <div
          key={`${row.from}-${idx}`}
          className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.1fr] gap-3 rounded-lg p-4 border"
          style={{
            backgroundColor: idx % 2 === 0 ? palette.primarySoft : palette.secondarySoft,
            borderColor: '#E8E5DF',
          }}
        >
          <p className="text-sm leading-relaxed" style={{ color: palette.mutedInk }}>
            {row.from}
          </p>
          <p className="text-sm font-semibold leading-relaxed" style={{ color: palette.ink }}>
            {row.to}
          </p>
          <p className="text-sm leading-relaxed" style={{ color: palette.mutedInk }}>
            {row.why}
          </p>
        </div>
      ))}
    </div>
  );
}

export function InteractiveChecklist({
  actions,
  checkedIndices,
  onToggle,
  palette,
  isBn,
}: {
  actions: ActionItem[];
  checkedIndices: number[];
  onToggle: (index: number) => void;
  palette: DeckPalette;
  isBn: boolean;
}) {
  const completedCount = checkedIndices.length;
  const pct = actions.length > 0 ? Math.round((completedCount / actions.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold" style={{ color: palette.mutedInk }}>
          {isBn
            ? `অগ্রগতি: ${completedCount}/${actions.length}টি সম্পন্ন`
            : `Progress: ${completedCount} of ${actions.length} completed`}
        </span>
        <span className="text-xs font-semibold tabular-nums" style={{ color: palette.primary }}>
          {pct}%
        </span>
      </div>
      <div className="h-2 w-full rounded-full overflow-hidden bg-stone-200/80">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: palette.primary }}
        />
      </div>

      <div className="space-y-2.5">
        {actions.map((action, idx) => {
          const isChecked = checkedIndices.includes(idx);
          return (
            <button
              key={`${action.title}-${idx}`}
              type="button"
              onClick={() => onToggle(idx)}
              className="w-full text-left rounded-lg p-4 border flex items-start gap-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{
                backgroundColor: isChecked ? palette.primarySoft : '#FFFFFF',
                borderColor: isChecked ? palette.primary : '#E5DDD0',
              }}
            >
              <span
                className="mt-0.5 w-5 h-5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors"
                style={{
                  backgroundColor: isChecked ? palette.primary : 'transparent',
                  borderColor: isChecked ? palette.primary : '#B9ADA0',
                  color: '#FFFFFF',
                }}
                aria-hidden="true"
              >
                {isChecked && <Check className="w-3.5 h-3.5" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${isChecked ? 'line-through opacity-75' : ''}`}
                    style={{ color: palette.ink }}
                  >
                    {action.title}
                  </span>
                  <span className="text-xs tabular-nums" style={{ color: palette.secondary }}>
                    {action.timeframe}
                  </span>
                </div>
                <p className="text-xs leading-relaxed mt-1" style={{ color: palette.mutedInk }}>
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
