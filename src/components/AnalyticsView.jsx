import { CATEGORY_OPTIONS, STATUS_OPTIONS, TRAIL_SECTIONS } from '../data/initialComplaints';

export default function AnalyticsView({ complaints }) {
  const total = complaints.length || 1;

  const categoryCounts = CATEGORY_OPTIONS.map((cat) => ({
    label: cat,
    count: complaints.filter((c) => c.category === cat).length,
  })).sort((a, b) => b.count - a.count);

  const trailCounts = TRAIL_SECTIONS.map((trail) => {
    const items = complaints.filter((c) => c.trail === trail);
    const done = items.filter((c) => c.status === '처리완료').length;
    return {
      label: trail,
      total: items.length,
      done,
    };
  }).sort((a, b) => b.total - a.total);

  const statusCounts = STATUS_OPTIONS.map((st) => ({
    label: st,
    count: complaints.filter((c) => c.status === st).length,
  }));

  return (
    <div className="analytics-grid">
      <div className="chart-card">
        <h3 className="section-heading" style={{ marginBottom: '14px' }}>
          민원 유형별 발생 현황
        </h3>
        {categoryCounts.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div key={item.label} className="bar-row">
              <div className="bar-label-row">
                <span>{item.label}</span>
                <span>
                  {item.count}건 ({pct}%)
                </span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="chart-card">
        <h3 className="section-heading" style={{ marginBottom: '14px' }}>
          등산로 구간별 민원 및 완료율
        </h3>
        {trailCounts.map((item) => {
          const pct = item.total ? Math.round((item.done / item.total) * 100) : 0;
          return (
            <div key={item.label} className="bar-row">
              <div className="bar-label-row">
                <span>{item.label}</span>
                <span>
                  완료 {item.done}/{item.total}건 ({pct}%)
                </span>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${item.total ? pct : 0}%`,
                    background: 'var(--forest-800)',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
        <h3 className="section-heading" style={{ marginBottom: '14px' }}>
          처리 단계별 분포 요약
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
          }}
        >
          {statusCounts.map((st) => (
            <div
              key={st.label}
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
                background: 'var(--slate-50)',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)', fontWeight: 600 }}>
                {st.label}
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, marginTop: '4px' }}>
                {st.count}건
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--slate-500)' }}>
                전체의 {Math.round((st.count / total) * 100)}%
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
