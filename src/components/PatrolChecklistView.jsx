import { useState } from 'react';
import { CheckCircle2, ClipboardCheck, MessageCircle, Save } from 'lucide-react';
import { ORG_INFO, TEAM_MEMBERS, TRAIL_SECTIONS } from '../data/initialComplaints';
import { sharePatrolToKakao } from '../utils/kakaoShare';

const DEFAULT_CHECK_ITEMS = [
  { id: 'surface', label: '1. 노면 상태 (토사 유실 · 결빙 · 배수로)' },
  { id: 'deck', label: '2. 목재 데크 · 침목 계단 파손 여부' },
  { id: 'rope', label: '3. 안전로프 · 난간 · 볼트 체결 상태' },
  { id: 'sign', label: '4. 이정표 · 안내판 · 스탬프 인증함 상태' },
  { id: 'hazard', label: '5. 지장목(쓰러진 나무) · 낙석 위험 여부' },
  { id: 'facility', label: '6. 정자 · 쉼터 · 흙먼지털이기 · 청결 상태' },
];

const CHECK_STATUS_OPTIONS = ['양호', '주의', '조치필요'];

function getLocalToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getResultBadgeClass(result) {
  if (result === '조치필요') return 'badge-urgent';
  if (result === '주의') return 'status-wait';
  return 'status-done';
}

export default function PatrolChecklistView({ patrolLogs, onSavePatrolLog, onNotify }) {
  const [trail, setTrail] = useState(TRAIL_SECTIONS[0]);
  const [date, setDate] = useState(getLocalToday);
  const [inspector, setInspector] = useState(ORG_INFO.reporter);
  const [weather, setWeather] = useState('맑음');
  const [summary, setSummary] = useState('');
  const [items, setItems] = useState(() =>
    DEFAULT_CHECK_ITEMS.map((item) => ({ ...item, status: '양호', note: '' }))
  );

  const computeOverall = (list) => {
    if (list.some((i) => i.status === '조치필요')) return '조치필요';
    if (list.some((i) => i.status === '주의')) return '주의';
    return '이상없음';
  };

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const buildCurrentLog = () => ({
    id: `PT-${Date.now().toString().slice(-6)}`,
    trail,
    date,
    inspector,
    weather,
    overallResult: computeOverall(items),
    items,
    summary: summary.trim(),
  });

  const handleSave = (e) => {
    e.preventDefault();
    const log = buildCurrentLog();
    onSavePatrolLog(log);
    setSummary('');
    setItems(DEFAULT_CHECK_ITEMS.map((item) => ({ ...item, status: '양호', note: '' })));
  };

  const handleKakaoShare = async (targetLog) => {
    const res = await sharePatrolToKakao(targetLog);
    if (!onNotify) return;
    if (res.method === 'web-share' || res.method === 'web-share-with-photo') {
      onNotify('공유 창에서 카카오톡 관리자 단톡방을 선택하세요.');
    } else if (res.method === 'clipboard') {
      onNotify('순찰 점검 보고 문구가 복사되었습니다. 카톡 단톡방에 붙여넣기 하세요.');
    }
  };

  return (
    <div className="workspace-grid">
      {/* Left: Recent Patrol Logs */}
      <div className="panel-card">
        <div className="list-header">
          <span>최근 순찰 점검 이력</span>
          <span>{patrolLogs.length}건</span>
        </div>
        <div className="complaint-list">
          {patrolLogs.map((log) => (
            <div key={log.id} className="complaint-item" style={{ cursor: 'default' }}>
              <div className="item-top">
                <span className="item-id">{log.date}</span>
                <span className={`badge ${getResultBadgeClass(log.overallResult)}`}>
                  {log.overallResult}
                </span>
              </div>
              <h3 className="item-title">{log.trail}</h3>
              <div className="item-meta" style={{ marginBottom: '8px' }}>
                <span>순찰자: {log.inspector}</span>
                <span>날씨: {log.weather}</span>
              </div>
              {log.summary && (
                <div style={{ fontSize: '0.8rem', color: 'var(--slate-600)', marginBottom: '8px' }}>
                  {log.summary}
                </div>
              )}
              <button
                type="button"
                className="btn btn-kakao btn-sm"
                onClick={() => handleKakaoShare(log)}
              >
                <MessageCircle size={13} />
                이 순찰결과 카톡 전송
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Patrol Inspection Form */}
      <div className="panel-card">
        <div className="detail-header">
          <div>
            <h2 className="detail-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ClipboardCheck size={20} color="var(--forest-800)" />
              코스별 · 생활권 등산로 정기 순찰 점검표
            </h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)', marginTop: '4px' }}>
              성남누비길 1~7코스 및 수정·중원·분당구 생활권 등산로 10개 노선 현장 점검
            </div>
          </div>
          <span className={`badge ${getResultBadgeClass(computeOverall(items))}`}>
            판정: {computeOverall(items)}
          </span>
        </div>

        <form className="detail-body" onSubmit={handleSave}>
          <div className="form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label className="field-label" htmlFor="patrol-trail">
                점검 노선 선택
              </label>
              <select
                id="patrol-trail"
                className="select-control"
                value={trail}
                onChange={(e) => setTrail(e.target.value)}
              >
                {TRAIL_SECTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="patrol-inspector">
                순찰자
              </label>
              <select
                id="patrol-inspector"
                className="select-control"
                value={inspector}
                onChange={(e) => setInspector(e.target.value)}
              >
                {TEAM_MEMBERS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2" style={{ marginBottom: 0 }}>
            <div>
              <label className="field-label" htmlFor="patrol-date">
                순찰 일자
              </label>
              <input
                id="patrol-date"
                type="date"
                className="input-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="patrol-weather">
                현장 날씨
              </label>
              <select
                id="patrol-weather"
                className="select-control"
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
              >
                <option value="맑음">맑음</option>
                <option value="흐림">흐림</option>
                <option value="비/눈 후 노면젖음">비/눈 후 노면젖음</option>
                <option value="강풍">강풍</option>
              </select>
            </div>
          </div>

          {/* 6-Item Checklist */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="section-heading" style={{ marginBottom: 0 }}>
              <CheckCircle2 size={16} />
              현장 점검 항목
            </div>

            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  padding: '12px',
                  background: 'var(--slate-50)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--slate-800)' }}>
                    {item.label}
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {CHECK_STATUS_OPTIONS.map((opt) => {
                      const active = item.status === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                          style={
                            active && opt === '조치필요'
                              ? { background: '#dc2626', borderColor: '#dc2626' }
                              : active && opt === '주의'
                              ? { background: '#d97706', borderColor: '#d97706' }
                              : undefined
                          }
                          onClick={() => updateItem(item.id, { status: opt })}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <input
                  type="text"
                  className="input-control"
                  placeholder="특이사항 또는 위치 메모 (예: 3단 데크 볼트 1개 느슨함)"
                  value={item.note}
                  onChange={(e) => updateItem(item.id, { note: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div>
            <label className="field-label" htmlFor="patrol-summary">
              순찰 종합 의견
            </label>
            <textarea
              id="patrol-summary"
              className="textarea-control"
              rows={2}
              placeholder="전반적인 등산로 상태 및 후속 조치 계획을 입력하세요."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-kakao"
              onClick={() => handleKakaoShare(buildCurrentLog())}
            >
              <MessageCircle size={15} />
              점검결과 카톡 단톡방 전송
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={15} />
              순찰 일지 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
