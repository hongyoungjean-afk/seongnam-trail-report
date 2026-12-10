import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  TEAM_MEMBERS,
  TRAIL_SECTIONS,
} from '../data/initialComplaints';

export default function NewComplaintModal({ onClose, onCreate }) {
  const [form, setForm] = useState({
    title: '',
    category: CATEGORY_OPTIONS[0],
    priority: '높음',
    trail: TRAIL_SECTIONS[0],
    locationDetail: '',
    coordinates: '',
    reporterName: '',
    reporterPhone: '',
    assignee: '미배정',
    description: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.locationDetail.trim() || !form.description.trim()) return;
    onCreate(form);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="신규 민원 등록">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title">신규 등산로 민원 접수 등록</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label className="field-label" htmlFor="new-title">
                민원 제목 *
              </label>
              <input
                id="new-title"
                className="input-control"
                required
                placeholder="예: 백운대 하산길 안전로프 파손"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label className="field-label" htmlFor="new-trail">
                  등산로 구간
                </label>
                <select
                  id="new-trail"
                  className="select-control"
                  value={form.trail}
                  onChange={(e) => setForm({ ...form, trail: e.target.value })}
                >
                  {TRAIL_SECTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="new-category">
                  민원 유형
                </label>
                <select
                  id="new-category"
                  className="select-control"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label className="field-label" htmlFor="new-priority">
                  긴급도
                </label>
                <select
                  id="new-priority"
                  className="select-control"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="new-assignee">
                  담당자 배정
                </label>
                <select
                  id="new-assignee"
                  className="select-control"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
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

            <div className="form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label className="field-label" htmlFor="new-location">
                  상세 위치 *
                </label>
                <input
                  id="new-location"
                  className="input-control"
                  required
                  placeholder="예: 위문 아래 150m 쉼터 인근"
                  value={form.locationDetail}
                  onChange={(e) => setForm({ ...form, locationDetail: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="new-coords">
                  GPS 좌표 (선택)
                </label>
                <input
                  id="new-coords"
                  className="input-control"
                  placeholder="예: 37.6584° N, 126.9782° E"
                  value={form.coordinates}
                  onChange={(e) => setForm({ ...form, coordinates: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 0 }}>
              <div>
                <label className="field-label" htmlFor="new-reporter">
                  신고자 성명
                </label>
                <input
                  id="new-reporter"
                  className="input-control"
                  placeholder="예: 홍길동"
                  value={form.reporterName}
                  onChange={(e) => setForm({ ...form, reporterName: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="new-phone">
                  연락처
                </label>
                <input
                  id="new-phone"
                  className="input-control"
                  placeholder="예: 010-1234-5678"
                  value={form.reporterPhone}
                  onChange={(e) => setForm({ ...form, reporterPhone: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="new-desc">
                민원 상세 내용 *
              </label>
              <textarea
                id="new-desc"
                className="textarea-control"
                rows={4}
                required
                placeholder="현장 상황 및 위험 요소를 구체적으로 입력하세요."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="btn btn-primary">
              민원 접수 등록
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
