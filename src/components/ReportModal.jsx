import { MessageCircle, Printer, X } from 'lucide-react';
import { ORG_INFO } from '../data/initialComplaints';
import { shareToKakaoGroup } from '../utils/kakaoShare';

export default function ReportModal({ complaint, onClose, onNotify }) {
  if (!complaint) return null;

  const handleKakaoSend = async () => {
    const res = await shareToKakaoGroup(complaint);
    if (!onNotify) return;
    if (res.method === 'web-share-with-photo') {
      onNotify('공유 창에서 카카오톡 관리자 단톡방을 선택하세요 (사진 포함).');
    } else if (res.method === 'web-share') {
      onNotify('공유 창에서 카카오톡 관리자 단톡방을 선택하세요.');
    } else if (res.method === 'clipboard') {
      onNotify('보고서 문구가 복사되었습니다. 카카오 단톡방에 붙여넣기 하세요.');
    }
  };

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="민원처리 결과 보고서">
      <div className="modal-panel wide">
        <div className="modal-header no-print">
          <h2 className="modal-title">공식 민원처리 결과 보고서 미리보기</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-kakao btn-sm" onClick={handleKakaoSend}>
              <MessageCircle size={15} />
              카톡 단톡방 전송
            </button>
            <button type="button" className="btn btn-accent btn-sm" onClick={() => window.print()}>
              <Printer size={15} />
              인쇄 / PDF 저장
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              <X size={15} />
              닫기
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="official-doc">
            <div className="approval-box">
              <table className="approval-table">
                <thead>
                  <tr>
                    <th rowSpan={2} style={{ width: '28px', writingMode: 'vertical-rl' }}>
                      결재
                    </th>
                    <th>반장</th>
                    <th>팀장</th>
                    <th>과장</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td />
                    <td>홍영진</td>
                    <td></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h1 className="official-doc-title">등산로 민원처리 결과 보고서</h1>

            <table className="official-table">
              <tbody>
                <tr>
                  <th>소속 부서</th>
                  <td>{ORG_INFO.department}</td>
                  <th>보고자</th>
                  <td>{ORG_INFO.reporter}</td>
                </tr>
                <tr>
                  <th>문서번호</th>
                  <td>{complaint.id}</td>
                  <th>보고일자</th>
                  <td>{today}</td>
                </tr>
                <tr>
                  <th>등산로 구간</th>
                  <td>{complaint.trail}</td>
                  <th>민원유형 / 등급</th>
                  <td>
                    {complaint.category} ({complaint.priority})
                  </td>
                </tr>
                <tr>
                  <th>발생 위치</th>
                  <td colSpan={3}>
                    {complaint.locationDetail}
                    {complaint.coordinates ? ` (좌표: ${complaint.coordinates})` : ''}
                  </td>
                </tr>
                <tr>
                  <th>접수 일시</th>
                  <td>{complaint.reportedAt}</td>
                  <th>처리 상태</th>
                  <td>
                    <strong>{complaint.status}</strong>
                    {complaint.completedAt ? ` (${complaint.completedAt} 완료)` : ''}
                  </td>
                </tr>
                <tr>
                  <th>신고자</th>
                  <td>
                    {complaint.reporterName} ({complaint.reporterPhone || '연락처 미기재'})
                  </td>
                  <th>담당자</th>
                  <td>{complaint.assignee}</td>
                </tr>
                <tr>
                  <th>민원 제목</th>
                  <td colSpan={3}>
                    <strong>{complaint.title}</strong>
                  </td>
                </tr>
                <tr>
                  <th>민원 요지</th>
                  <td colSpan={3} style={{ whiteSpace: 'pre-wrap' }}>
                    {complaint.description}
                  </td>
                </tr>
                <tr>
                  <th>현장 조치 내용</th>
                  <td colSpan={3} style={{ whiteSpace: 'pre-wrap', minHeight: '72px' }}>
                    {complaint.actionNote || '현장 조치 내용 미입력'}
                  </td>
                </tr>
                <tr>
                  <th>투입 자재/인력</th>
                  <td colSpan={3}>{complaint.materialsUsed || '-'}</td>
                </tr>
                <tr>
                  <th>향후 관리계획</th>
                  <td colSpan={3}>{complaint.futurePlan || '-'}</td>
                </tr>
              </tbody>
            </table>

            {(complaint.beforeImage || complaint.afterImage) && (
              <table className="official-table">
                <thead>
                  <tr>
                    <th style={{ width: '50%', textAlign: 'center' }}>조치 전 현장 사진</th>
                    <th style={{ width: '50%', textAlign: 'center' }}>조치 후 현장 사진</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ textAlign: 'center', height: '180px' }}>
                      {complaint.beforeImage ? (
                        <img
                          src={complaint.beforeImage}
                          alt="조치 전"
                          style={{ maxHeight: '165px', maxWidth: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <span style={{ color: '#94a3b8' }}>첨부 사진 없음</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center', height: '180px' }}>
                      {complaint.afterImage ? (
                        <img
                          src={complaint.afterImage}
                          alt="조치 후"
                          style={{ maxHeight: '165px', maxWidth: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <span style={{ color: '#94a3b8' }}>첨부 사진 없음</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            <div
              style={{
                marginTop: '18px',
                textAlign: 'center',
                fontSize: '0.88rem',
                fontWeight: 600,
                color: '#334155',
              }}
            >
              상기와 같이 등산로 민원 현장 점검 및 처리 결과를 보고합니다.
              <div style={{ marginTop: '8px', fontSize: '0.82rem', fontWeight: 500 }}>
                {ORG_INFO.department} · 보고자: {ORG_INFO.reporter}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            닫기
          </button>
          <button type="button" className="btn btn-kakao" onClick={handleKakaoSend}>
            <MessageCircle size={15} />
            카톡 단톡방 전송
          </button>
          <button type="button" className="btn btn-accent" onClick={() => window.print()}>
            <Printer size={15} />
            인쇄 / PDF 저장
          </button>
        </div>
      </div>
    </div>
  );
}
