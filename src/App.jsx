import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  FileText,
  ImagePlus,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Mountain,
  Plus,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  User,
  Wrench,
} from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  INITIAL_COMPLAINTS,
  ORG_INFO,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  TEAM_MEMBERS,
  TRAIL_SECTIONS,
} from './data/initialComplaints';
import ReportModal from './components/ReportModal';
import NewComplaintModal from './components/NewComplaintModal';
import AnalyticsView from './components/AnalyticsView';
import TrailMapView from './components/TrailMapView';
import MobileConnectModal from './components/MobileConnectModal';
import PatrolChecklistView from './components/PatrolChecklistView';
import { shareToKakaoGroup } from './utils/kakaoShare';

const STORAGE_KEY = 'seongnam_trail_complaints_v1';
const PATROL_STORAGE_KEY = 'seongnam_patrol_logs_v1';

const INITIAL_PATROL_LOGS = [
  {
    id: 'PT-261210',
    trail: '누비길 3코스 (영장산길)',
    date: '2026-12-10',
    inspector: '홍영진 반장',
    weather: '맑음',
    overallResult: '조치필요',
    summary: '거북터 급경사 데크 3~4단 파손 확인되어 안전띠 설치 및 보수 착수.',
    items: [
      { id: 'surface', label: '1. 노면 상태 (토사 유실 · 결빙 · 배수로)', status: '양호', note: '' },
      { id: 'deck', label: '2. 목재 데크 · 침목 계단 파손 여부', status: '조치필요', note: '거북터 아래 데크 2장 파손' },
      { id: 'rope', label: '3. 안전로프 · 난간 · 볼트 체결 상태', status: '주의', note: '지주 1개소 흔들림' },
      { id: 'sign', label: '4. 이정표 · 안내판 · 스탬프 인증함 상태', status: '양호', note: '' },
      { id: 'hazard', label: '5. 지장목(쓰러진 나무) · 낙석 위험 여부', status: '양호', note: '' },
      { id: 'facility', label: '6. 정자 · 쉼터 · 흙먼지털이기 · 청결 상태', status: '양호', note: '' },
    ],
  },
  {
    id: 'PT-261209',
    trail: '생활권 등산로 (희망대~은행식물원~검단산)',
    date: '2026-12-09',
    inspector: '홍영진 반장',
    weather: '맑음',
    overallResult: '이상없음',
    summary: '희망대공원 입구 먼지털이기 및 은행식물원 연결 노면 전반적으로 양호.',
    items: [
      { id: 'surface', label: '1. 노면 상태 (토사 유실 · 결빙 · 배수로)', status: '양호', note: '' },
      { id: 'deck', label: '2. 목재 데크 · 침목 계단 파손 여부', status: '양호', note: '' },
      { id: 'rope', label: '3. 안전로프 · 난간 · 볼트 체결 상태', status: '양호', note: '' },
      { id: 'sign', label: '4. 이정표 · 안내판 · 스탬프 인증함 상태', status: '양호', note: '' },
      { id: 'hazard', label: '5. 지장목(쓰러진 나무) · 낙석 위험 여부', status: '양호', note: '' },
      { id: 'facility', label: '6. 정자 · 쉼터 · 흙먼지털이기 · 청결 상태', status: '양호', note: '' },
    ],
  },
];

function getPriorityClass(priority) {
  switch (priority) {
    case '긴급':
      return 'badge-urgent';
    case '높음':
      return 'badge-high';
    case '보통':
      return 'badge-normal';
    default:
      return 'badge-low';
  }
}

function getStatusClass(status) {
  switch (status) {
    case '접수대기':
      return 'status-wait';
    case '현장점검':
      return 'status-inspect';
    case '보수중':
      return 'status-progress';
    case '처리완료':
      return 'status-done';
    default:
      return 'status-wait';
  }
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export default function App() {
  const [complaints, setComplaints] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_COMPLAINTS;
  });

  const [patrolLogs, setPatrolLogs] = useState(() => {
    try {
      const saved = localStorage.getItem(PATROL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PATROL_LOGS;
  });

  const [selectedId, setSelectedId] = useState(() => complaints[0]?.id ?? null);
  const [activeTab, setActiveTab] = useState('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('전체');
  const [priorityFilter, setPriorityFilter] = useState('전체');
  const [trailFilter, setTrailFilter] = useState('전체');
  const [categoryFilter, setCategoryFilter] = useState('전체');

  const [showNewModal, setShowNewModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState('');
  const [toast, setToast] = useState('');

  // Editable draft state for currently selected complaint
  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedId) || null,
    [complaints, selectedId]
  );

  const [draft, setDraft] = useState(null);

  const syncFromServer = async (showNotice = false) => {
    try {
      const [cRes, pRes] = await Promise.all([
        fetch('/api/complaints'),
        fetch('/api/patrols'),
      ]);
      if (cRes.ok) {
        const data = await cRes.json();
        if (Array.isArray(data.complaints) && data.complaints.length > 0) {
          setComplaints(data.complaints);
          setLastSyncedAt(formatNow());
        }
      }
      if (pRes.ok) {
        const pData = await pRes.json();
        if (Array.isArray(pData.patrols) && pData.patrols.length > 0) {
          setPatrolLogs(pData.patrols);
        }
      }
      if (showNotice) triggerToast('PC-휴대폰 최신 데이터를 불러왔습니다.');
    } catch {
      // offline or static build fallback
    }
  };

  const pushToServer = async (nextList) => {
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complaints: nextList }),
      });
      if (res.ok) {
        setLastSyncedAt(formatNow());
      }
    } catch {
      // offline or static build fallback
    }
  };

  const pushPatrolsToServer = async (nextLogs) => {
    try {
      const res = await fetch('/api/patrols', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patrols: nextLogs }),
      });
      if (res.ok) {
        setLastSyncedAt(formatNow());
      }
    } catch {
      // offline or static build fallback
    }
  };

  useEffect(() => {
    syncFromServer(false);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
    } catch {
      // ignore storage errors
    }
  }, [complaints]);

  useEffect(() => {
    try {
      localStorage.setItem(PATROL_STORAGE_KEY, JSON.stringify(patrolLogs));
    } catch {
      // ignore storage errors
    }
  }, [patrolLogs]);

  useEffect(() => {
    if (selectedComplaint) {
      setDraft({
        status: selectedComplaint.status,
        priority: selectedComplaint.priority,
        assignee: selectedComplaint.assignee,
        actionNote: selectedComplaint.actionNote || '',
        materialsUsed: selectedComplaint.materialsUsed || '',
        futurePlan: selectedComplaint.futurePlan || '',
        beforeImage: selectedComplaint.beforeImage || '',
        afterImage: selectedComplaint.afterImage || '',
      });
    } else {
      setDraft(null);
    }
  }, [selectedComplaint]);

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2600);
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== '전체' && c.status !== statusFilter) return false;
      if (priorityFilter !== '전체' && c.priority !== priorityFilter) return false;
      if (trailFilter !== '전체' && c.trail !== trailFilter) return false;
      if (categoryFilter !== '전체' && c.category !== categoryFilter) return false;
      if (q) {
        const hay = `${c.id} ${c.title} ${c.trail} ${c.locationDetail} ${c.assignee} ${c.reporterName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [complaints, searchQuery, statusFilter, priorityFilter, trailFilter, categoryFilter]);

  // KPI metrics
  const kpis = useMemo(() => {
    const total = complaints.length;
    const urgent = complaints.filter(
      (c) => (c.priority === '긴급' || c.priority === '높음') && c.status !== '처리완료'
    ).length;
    const inProgress = complaints.filter(
      (c) => c.status === '현장점검' || c.status === '보수중'
    ).length;
    const waiting = complaints.filter((c) => c.status === '접수대기').length;
    const completed = complaints.filter((c) => c.status === '처리완료').length;
    const rate = total ? Math.round((completed / total) * 100) : 0;
    return { total, urgent, inProgress, waiting, completed, rate };
  }, [complaints]);

  const handleSaveReport = (e) => {
    e.preventDefault();
    if (!selectedComplaint || !draft) return;

    const now = formatNow();
    const statusChanged = draft.status !== selectedComplaint.status;
    const assigneeChanged = draft.assignee !== selectedComplaint.assignee;

    const historyNoteParts = [];
    if (statusChanged) historyNoteParts.push(`상태 변경: ${selectedComplaint.status} → ${draft.status}`);
    if (assigneeChanged) historyNoteParts.push(`담당자 변경: ${draft.assignee}`);
    if (draft.actionNote && draft.actionNote !== selectedComplaint.actionNote) {
      historyNoteParts.push('현장 조치 보고 업데이트');
    }
    if (historyNoteParts.length === 0) {
      historyNoteParts.push('처리 보고서 내용 저장');
    }

    const updated = {
      ...selectedComplaint,
      status: draft.status,
      priority: draft.priority,
      assignee: draft.assignee,
      actionNote: draft.actionNote,
      materialsUsed: draft.materialsUsed,
      futurePlan: draft.futurePlan,
      beforeImage: draft.beforeImage,
      afterImage: draft.afterImage,
      completedAt:
        draft.status === '처리완료'
          ? selectedComplaint.completedAt || now
          : undefined,
      history: [
        ...selectedComplaint.history,
        {
          time: now,
          actor: draft.assignee !== '미배정' ? draft.assignee : '관리팀',
          status: draft.status,
          note: historyNoteParts.join(' / '),
        },
      ],
    };

    const nextList = complaints.map((c) => (c.id === updated.id ? updated : c));
    setComplaints(nextList);
    pushToServer(nextList);
    triggerToast(`${updated.id} 민원처리 보고가 저장되었습니다.`);
  };

  const handleKakaoShare = async (targetComplaint) => {
    const item = targetComplaint || selectedComplaint;
    if (!item) return;
    const res = await shareToKakaoGroup(item);
    if (res.method === 'web-share-with-photo') {
      triggerToast('공유 창에서 카카오톡 관리자 단톡방을 선택하세요 (사진 포함).');
    } else if (res.method === 'web-share') {
      triggerToast('공유 창에서 카카오톡 관리자 단톡방을 선택하세요.');
    } else if (res.method === 'clipboard') {
      triggerToast('카톡 보고서 문구가 복사되었습니다. 단톡방에 붙여넣기 하세요.');
    }
  };

  const handleCreateComplaint = (form) => {
    const now = formatNow();
    const nextNum = 413 + complaints.length;
    const newId = `SN-2026-0${nextNum}`;
    const newItem = {
      id: newId,
      title: form.title.trim(),
      category: form.category,
      priority: form.priority,
      status: form.assignee !== '미배정' ? '현장점검' : '접수대기',
      trail: form.trail,
      locationDetail: form.locationDetail.trim(),
      coordinates: form.coordinates.trim(),
      reporterName: form.reporterName.trim() || '익명 신고자',
      reporterPhone: form.reporterPhone.trim(),
      reportedAt: now,
      assignee: form.assignee,
      description: form.description.trim(),
      actionNote: '',
      materialsUsed: '',
      futurePlan: '',
      beforeImage: '',
      afterImage: '',
      history: [
        {
          time: now,
          actor: '등산로 관리팀',
          status: form.assignee !== '미배정' ? '현장점검' : '접수대기',
          note:
            form.assignee !== '미배정'
              ? `신규 민원 등록 및 ${form.assignee} 배정`
              : '신규 민원 접수 등록',
        },
      ],
    };

    const nextList = [newItem, ...complaints];
    setComplaints(nextList);
    pushToServer(nextList);
    setSelectedId(newId);
    setShowNewModal(false);
    setActiveTab('list');
    triggerToast(`${newId} 신규 민원이 등록되었습니다.`);
  };

  const handleImageUpload = (field, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDraft((prev) => ({ ...prev, [field]: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleExportCsv = () => {
    const headers = [
      '민원번호',
      '접수일시',
      '등산로구간',
      '유형',
      '긴급도',
      '상태',
      '제목',
      '상세위치',
      '담당자',
      '현장조치내용',
      '완료일시',
    ];
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredComplaints.map((c) =>
      [
        c.id,
        c.reportedAt,
        c.trail,
        c.category,
        c.priority,
        c.status,
        c.title,
        c.locationDetail,
        c.assignee,
        c.actionNote,
        c.completedAt || '',
      ]
        .map(escape)
        .join(',')
    );
    const csvContent = '\uFEFF' + [headers.map(escape).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `등산로_민원처리_보고_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    triggerToast('CSV 파일이 다운로드되었습니다.');
  };

  const handleSavePatrolLog = (log) => {
    const nextLogs = [log, ...patrolLogs];
    setPatrolLogs(nextLogs);
    pushPatrolsToServer(nextLogs);
    triggerToast(`${log.trail} 순찰 일지가 저장되었습니다.`);
  };

  const handleResetDemo = () => {
    setComplaints(INITIAL_COMPLAINTS);
    pushToServer(INITIAL_COMPLAINTS);
    setSelectedId(INITIAL_COMPLAINTS[0].id);
    triggerToast('기본 샘플 데이터로 초기화되었습니다.');
  };

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="top-header no-print">
        <div className="header-inner">
          <div className="brand-area">
            <div className="brand-icon">
              <Mountain size={22} />
            </div>
            <div>
              <h1 className="brand-title">{ORG_INFO.department} · 민원처리 보고</h1>
              <p className="brand-subtitle">
                보고자: <strong>{ORG_INFO.reporter}</strong>
              </p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn btn-header-ghost"
              onClick={() => setShowMobileModal(true)}
            >
              <Smartphone size={15} />
              휴대폰 연동 (QR)
            </button>
            <button type="button" className="btn btn-header-ghost" onClick={handleExportCsv}>
              <Download size={15} />
              CSV 내보내기
            </button>
            <button type="button" className="btn btn-header-ghost" onClick={handleResetDemo}>
              <RotateCcw size={15} />
              초기화
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setShowNewModal(true)}>
              <Plus size={16} />
              신규 민원 등록
            </button>
          </div>
        </div>
      </header>

      <main className="main-container no-print">
        {/* KPI Summary */}
        <section className="kpi-grid" aria-label="민원 현황 요약">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">전체 접수 민원</div>
              <div className="kpi-value">{kpis.total}건</div>
              <div className="kpi-sub">누적 관리 대상</div>
            </div>
            <div className="kpi-icon" style={{ background: '#f1f5f9', color: '#334155' }}>
              <ClipboardList size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">긴급 · 높음 (미완료)</div>
              <div className="kpi-value" style={{ color: '#b91c1c' }}>
                {kpis.urgent}건
              </div>
              <div className="kpi-sub">우선 출동 필요</div>
            </div>
            <div className="kpi-icon" style={{ background: '#fef2f2', color: '#b91c1c' }}>
              <AlertTriangle size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">접수 대기</div>
              <div className="kpi-value" style={{ color: '#b45309' }}>
                {kpis.waiting}건
              </div>
              <div className="kpi-sub">담당자 배정 대기</div>
            </div>
            <div className="kpi-icon" style={{ background: '#fffbeb', color: '#b45309' }}>
              <Clock size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">현장점검 · 보수중</div>
              <div className="kpi-value" style={{ color: '#1d4ed8' }}>
                {kpis.inProgress}건
              </div>
              <div className="kpi-sub">현장 조치 진행</div>
            </div>
            <div className="kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
              <Wrench size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">처리 완료율</div>
              <div className="kpi-value" style={{ color: '#047857' }}>
                {kpis.rate}%
              </div>
              <div className="kpi-sub">완료 {kpis.completed}건</div>
            </div>
            <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#047857' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
        </section>

        {/* View Tabs */}
        <div className="view-tabs">
          <div className="tab-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'list'}
              className={`tab-btn ${activeTab === 'list' ? 'active' : ''}`}
              onClick={() => setActiveTab('list')}
            >
              <ClipboardList size={15} />
              민원 목록 및 처리 보고
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'map'}
              className={`tab-btn ${activeTab === 'map' ? 'active' : ''}`}
              onClick={() => setActiveTab('map')}
            >
              <MapIcon size={15} />
              누비길 · 생활권 지도
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'patrol'}
              className={`tab-btn ${activeTab === 'patrol' ? 'active' : ''}`}
              onClick={() => setActiveTab('patrol')}
            >
              <ClipboardCheck size={15} />
              정기 순찰 점검표
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'analytics'}
              className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              <BarChart3 size={15} />
              구간별 · 유형별 통계
            </button>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--slate-500)' }}>
            검색 결과: <strong>{filteredComplaints.length}</strong>건 / 전체 {complaints.length}건
          </div>
        </div>

        {activeTab === 'map' ? (
          <TrailMapView
            complaints={complaints}
            onSelectComplaint={(id) => {
              setSelectedId(id);
              setActiveTab('list');
            }}
          />
        ) : activeTab === 'patrol' ? (
          <PatrolChecklistView
            patrolLogs={patrolLogs}
            onSavePatrolLog={handleSavePatrolLog}
            onNotify={triggerToast}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView complaints={complaints} />
        ) : (
          <>
            {/* Filter Bar */}
            <div className="filter-bar">
              <div className="search-wrap">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  className="input-control"
                  placeholder="민원번호, 제목, 등산로 구간, 위치, 담당자 검색..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                className="select-control filter-select"
                aria-label="상태 필터"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="전체">상태: 전체</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                className="select-control filter-select"
                aria-label="긴급도 필터"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="전체">긴급도: 전체</option>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                className="select-control filter-select"
                aria-label="유형 필터"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="전체">유형: 전체</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                className="select-control filter-select"
                aria-label="구간 필터"
                value={trailFilter}
                onChange={(e) => setTrailFilter(e.target.value)}
              >
                <option value="전체">등산로: 전체</option>
                {TRAIL_SECTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Master-Detail Workspace */}
            <div className="workspace-grid">
              {/* Left List */}
              <div className="panel-card">
                <div className="list-header">
                  <span>접수 민원 목록</span>
                  <span>{filteredComplaints.length}건</span>
                </div>
                <div className="complaint-list">
                  {filteredComplaints.length === 0 ? (
                    <div
                      style={{
                        padding: '40px 20px',
                        textAlign: 'center',
                        color: 'var(--slate-400)',
                        fontSize: '0.88rem',
                      }}
                    >
                      조건에 해당하는 민원이 없습니다.
                    </div>
                  ) : (
                    filteredComplaints.map((item) => (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        className={`complaint-item ${item.id === selectedId ? 'selected' : ''}`}
                        onClick={() => setSelectedId(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') setSelectedId(item.id);
                        }}
                      >
                        <div className="item-top">
                          <span className="item-id">{item.id}</span>
                          <div className="badge-row">
                            <span className={`badge ${getPriorityClass(item.priority)}`}>
                              {item.priority}
                            </span>
                            <span className={`badge ${getStatusClass(item.status)}`}>
                              {item.status}
                            </span>
                          </div>
                        </div>

                        <h3 className="item-title">{item.title}</h3>

                        <div className="item-meta">
                          <span className="meta-chip">
                            <MapPin size={12} />
                            {item.trail}
                          </span>
                          <span className="meta-chip">
                            <User size={12} />
                            {item.assignee}
                          </span>
                          <span>{item.reportedAt.slice(0, 10)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Detail & Field Report */}
              <div className="panel-card">
                {!selectedComplaint || !draft ? (
                  <div
                    style={{
                      padding: '60px 24px',
                      textAlign: 'center',
                      color: 'var(--slate-400)',
                    }}
                  >
                    좌측 목록에서 민원을 선택하면 상세 내역 및 처리 보고를 작성할 수 있습니다.
                  </div>
                ) : (
                  <>
                    <div className="detail-header">
                      <div>
                        <div className="badge-row">
                          <span className="item-id">{selectedComplaint.id}</span>
                          <span className={`badge ${getPriorityClass(selectedComplaint.priority)}`}>
                            {selectedComplaint.priority}
                          </span>
                          <span className={`badge ${getStatusClass(selectedComplaint.status)}`}>
                            {selectedComplaint.status}
                          </span>
                          <span className="badge badge-normal">{selectedComplaint.category}</span>
                        </div>
                        <h2 className="detail-title">{selectedComplaint.title}</h2>
                        <div style={{ fontSize: '0.82rem', color: 'var(--slate-500)' }}>
                          접수: {selectedComplaint.reportedAt} · 신고자:{' '}
                          {selectedComplaint.reporterName}
                          {selectedComplaint.reporterPhone
                            ? ` (${selectedComplaint.reporterPhone})`
                            : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-kakao"
                          onClick={() => handleKakaoShare({ ...selectedComplaint, ...draft })}
                        >
                          <MessageCircle size={16} />
                          카톡 단톡방 전송
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent"
                          onClick={() => setShowReportModal(true)}
                        >
                          <FileText size={16} />
                          결과 보고서 출력
                        </button>
                      </div>
                    </div>

                    <div className="detail-body">
                      {/* Location & Info */}
                      <div className="info-grid">
                        <div>
                          <div className="info-item-label">등산로 구간</div>
                          <div className="info-item-value">{selectedComplaint.trail}</div>
                        </div>
                        <div>
                          <div className="info-item-label">담당자</div>
                          <div className="info-item-value">{selectedComplaint.assignee}</div>
                        </div>
                        <div>
                          <div className="info-item-label">상세 발생 위치</div>
                          <div className="info-item-value">{selectedComplaint.locationDetail}</div>
                        </div>
                        <div>
                          <div className="info-item-label">GPS 좌표</div>
                          <div className="info-item-value">
                            {selectedComplaint.coordinates || '미기록'}
                          </div>
                        </div>
                      </div>

                      {/* Original Description */}
                      <div>
                        <h3 className="section-heading">민원 접수 내용</h3>
                        <div className="description-box">{selectedComplaint.description}</div>
                      </div>

                      {/* Field Report Form */}
                      <form className="report-form-card" onSubmit={handleSaveReport}>
                        <h3 className="section-heading" style={{ marginBottom: '12px' }}>
                          <Wrench size={16} />
                          현장 점검 및 민원 처리 보고 입력
                        </h3>

                        <div className="form-grid-2">
                          <div>
                            <label className="field-label" htmlFor="edit-status">
                              처리 상태
                            </label>
                            <select
                              id="edit-status"
                              className="select-control"
                              value={draft.status}
                              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                            >
                              {STATUS_OPTIONS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="field-label" htmlFor="edit-assignee">
                              현장 담당자
                            </label>
                            <select
                              id="edit-assignee"
                              className="select-control"
                              value={draft.assignee}
                              onChange={(e) => setDraft({ ...draft, assignee: e.target.value })}
                            >
                              <option value="미배정">미배정</option>
                              {TEAM_MEMBERS.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div style={{ marginBottom: '12px' }}>
                          <label className="field-label" htmlFor="edit-action">
                            현장 조치 내용 (보고서 기재)
                          </label>
                          <textarea
                            id="edit-action"
                            className="textarea-control"
                            rows={3}
                            placeholder="현장 확인 결과, 응급조치 및 보수 완료 내용을 입력하세요."
                            value={draft.actionNote}
                            onChange={(e) => setDraft({ ...draft, actionNote: e.target.value })}
                          />
                        </div>

                        <div className="form-grid-2">
                          <div>
                            <label className="field-label" htmlFor="edit-materials">
                              투입 자재 및 인력
                            </label>
                            <input
                              id="edit-materials"
                              className="input-control"
                              placeholder="예: 방부목 2개, 안전로프 10m (2명)"
                              value={draft.materialsUsed}
                              onChange={(e) =>
                                setDraft({ ...draft, materialsUsed: e.target.value })
                              }
                            />
                          </div>

                          <div>
                            <label className="field-label" htmlFor="edit-plan">
                              향후 관리 계획
                            </label>
                            <input
                              id="edit-plan"
                              className="input-control"
                              placeholder="예: 주간 순찰 시 체결 상태 재확인"
                              value={draft.futurePlan}
                              onChange={(e) => setDraft({ ...draft, futurePlan: e.target.value })}
                            />
                          </div>
                        </div>

                        {/* Photo Upload Before / After */}
                        <div>
                          <span className="field-label">조치 전 / 후 현장 사진 첨부</span>
                          <div className="photo-grid">
                            <div className="photo-box">
                              <div
                                style={{
                                  fontSize: '0.76rem',
                                  fontWeight: 600,
                                  marginBottom: '6px',
                                  color: 'var(--slate-600)',
                                }}
                              >
                                조치 전 (Before)
                              </div>
                              {draft.beforeImage ? (
                                <img
                                  src={draft.beforeImage}
                                  alt="조치 전 현장"
                                  className="photo-preview"
                                />
                              ) : (
                                <div className="photo-placeholder">
                                  <ImagePlus size={20} />
                                  <span>사진 미첨부</span>
                                </div>
                              )}
                              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                                사진 선택
                                <input
                                  type="file"
                                  accept="image/*"
                                  hidden
                                  onChange={(e) =>
                                    handleImageUpload('beforeImage', e.target.files?.[0])
                                  }
                                />
                              </label>
                            </div>

                            <div className="photo-box">
                              <div
                                style={{
                                  fontSize: '0.76rem',
                                  fontWeight: 600,
                                  marginBottom: '6px',
                                  color: 'var(--slate-600)',
                                }}
                              >
                                조치 후 (After)
                              </div>
                              {draft.afterImage ? (
                                <img
                                  src={draft.afterImage}
                                  alt="조치 후 현장"
                                  className="photo-preview"
                                />
                              ) : (
                                <div className="photo-placeholder">
                                  <ImagePlus size={20} />
                                  <span>사진 미첨부</span>
                                </div>
                              )}
                              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                                사진 선택
                                <input
                                  type="file"
                                  accept="image/*"
                                  hidden
                                  onChange={(e) =>
                                    handleImageUpload('afterImage', e.target.files?.[0])
                                  }
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: '14px',
                            display: 'flex',
                            justifyContent: 'flex-end',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <button
                            type="button"
                            className="btn btn-kakao"
                            onClick={() => handleKakaoShare({ ...selectedComplaint, ...draft })}
                          >
                            <MessageCircle size={15} />
                            저장 내용 카톡 전송
                          </button>
                          <button type="submit" className="btn btn-primary">
                            <Save size={15} />
                            처리 보고 저장
                          </button>
                        </div>
                      </form>

                      {/* Timeline */}
                      <div>
                        <h3 className="section-heading">처리 경과 이력</h3>
                        <div className="timeline">
                          {selectedComplaint.history.map((h, idx) => (
                            <div key={`${h.time}-${idx}`} className="timeline-item">
                              <div className="timeline-dot" />
                              <div className="timeline-meta">
                                <span>{h.time}</span>
                                <strong>{h.actor}</strong>
                                <span className={`badge ${getStatusClass(h.status)}`}>{h.status}</span>
                              </div>
                              <div className="timeline-note">{h.note}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {showNewModal && (
        <NewComplaintModal
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateComplaint}
        />
      )}

      {showReportModal && selectedComplaint && (
        <ReportModal
          complaint={selectedComplaint}
          onClose={() => setShowReportModal(false)}
          onNotify={triggerToast}
        />
      )}

      {showMobileModal && (
        <MobileConnectModal
          onClose={() => setShowMobileModal(false)}
          onSyncNow={() => syncFromServer(true)}
          lastSyncedAt={lastSyncedAt}
        />
      )}

      {toast && (
        <div className="toast no-print" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
