const CHART_COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

export function BarChart({ data = [], height = 190, emptyText = "No data available" }) {
  if (!data.length || data.every((d) => Number(d.value || d.count || 0) === 0)) {
    return <div className="chart-empty">{emptyText}</div>;
  }

  const normalized = data.map((d) => ({
    label: d.label ?? d.letter,
    value: Number(d.value ?? d.count ?? 0),
  }));
  const maxValue = Math.max(1, ...normalized.map((d) => d.value));

  return (
    <div className="bar-chart" style={{ height }}>
      {normalized.map((item, idx) => {
        const pct = Math.max(4, Math.round((item.value / maxValue) * 100));
        return (
          <div key={`${item.label}-${idx}`} className="bar-col" title={`${item.label}: ${item.value}`}>
            <span className="bar-val">{item.value}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{
                  height: `${pct}%`,
                  background: CHART_COLORS[idx % CHART_COLORS.length],
                }}
              />
            </div>
            <span className="bar-label">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DonutChart({ data = [], size = 160, emptyText = "No data available" }) {
  const normalized = data
    .map((d, idx) => ({
      label: d.label,
      value: Number(d.value || 0),
      color: CHART_COLORS[idx % CHART_COLORS.length],
    }))
    .filter((d) => d.value > 0);

  const total = normalized.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) {
    return <div className="chart-empty">{emptyText}</div>;
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox="0 0 160 160" role="img" aria-label="Distribution chart">
        <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--border)" strokeWidth="22" />
        {normalized.map((slice) => {
          const segment = (slice.value / total) * circumference;
          const dashArray = `${segment} ${circumference - segment}`;
          const el = (
            <circle
              key={slice.label}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="22"
              strokeDasharray={dashArray}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
            />
          );
          offset += segment;
          return el;
        })}
        <text x="80" y="76" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="80" y="95" textAnchor="middle" className="donut-sub">
          Total
        </text>
      </svg>

      <ul className="donut-legend">
        {normalized.map((slice) => (
          <li key={slice.label}>
            <span className="legend-dot" style={{ background: slice.color }} />
            <span className="legend-label">{slice.label}</span>
            <strong className="legend-val">
              {slice.value} ({Math.round((slice.value / total) * 100)}%)
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SparklineTrend({ data = [], height = 160, emptyText = "No trend data" }) {
  if (!data.length || data.every((d) => Number(d.value || 0) === 0)) {
    return <div className="chart-empty">{emptyText}</div>;
  }

  const width = 420;
  const padX = 28;
  const padY = 20;
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value || 0)));

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - (Number(d.value || 0) / maxVal) * (height - padY * 2 - 14);
    return { x, y, label: d.label, value: Number(d.value || 0) };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="trend-svg" role="img" aria-label="Trend line chart">
      <defs>
        <linearGradient id="smsTrendGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#smsTrendGrad)" />
      <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="4.5" fill="#2563eb" stroke="var(--surface)" strokeWidth="2" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" className="trend-val">
            {p.value}
          </text>
          <text x={p.x} y={height - 4} textAnchor="middle" className="trend-label">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
