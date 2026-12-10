import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, RefreshCw, Smartphone, Wifi, X } from 'lucide-react';

const DEPLOYED_HTTPS_URL = 'https://hongyoungjean-afk.github.io/seongnam-trail-report/';

export default function MobileConnectModal({ onClose, onSyncNow, lastSyncedAt }) {
  const [ips, setIps] = useState([]);
  const [port, setPort] = useState(5173);
  const [customUrl, setCustomUrl] = useState(DEPLOYED_HTTPS_URL);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/network-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const foundIps = Array.isArray(data.ips) ? data.ips : [];
        setIps(foundIps);
        setPort(data.port || 5173);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!customUrl) return;
    QRCode.toDataURL(customUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#153528', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [customUrl]);

  const handleCopyUrl = async () => {
    if (!customUrl) return;
    try {
      await navigator.clipboard.writeText(customUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="휴대폰 연동 및 카카오 전송 안내">
      <div className="modal-panel">
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={18} />
            휴대폰 연동 및 현장 보고 안내
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* QR Code & URL */}
          <div
            style={{
              display: 'flex',
              gap: '18px',
              alignItems: 'center',
              flexWrap: 'wrap',
              padding: '16px',
              borderRadius: '12px',
              background: 'var(--forest-50)',
              border: '1px solid #cce3d4',
            }}
          >
            <div
              style={{
                background: '#ffffff',
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid var(--slate-200)',
                flexShrink: 0,
              }}
            >
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="휴대폰 접속 QR코드" style={{ width: '164px', height: '164px', display: 'block' }} />
              ) : (
                <div style={{ width: '164px', height: '164px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', color: 'var(--slate-400)' }}>
                  QR 생성 중...
                </div>
              )}
            </div>

            <div style={{ flex: 1, minWidth: '220px' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--forest-900)', marginBottom: '6px' }}>
                1. 휴대폰 카메라로 QR코드를 스캔하세요
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.82rem', color: 'var(--slate-600)' }}>
                PC와 휴대폰이 같은 Wi-Fi에 연결되어 있으면 바로 접속되며, 현장 사진 촬영·보고 저장 시 PC와 실시간 동기화됩니다.
              </p>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${customUrl === DEPLOYED_HTTPS_URL ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setCustomUrl(DEPLOYED_HTTPS_URL)}
                >
                  현장 LTE/5G (고정 HTTPS)
                </button>
                {ips.map((ip) => {
                  const url = `http://${ip}:${port}`;
                  return (
                    <button
                      key={ip}
                      type="button"
                      className={`btn btn-sm ${customUrl === url ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setCustomUrl(url)}
                    >
                      사무실 Wi-Fi ({ip})
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  className="input-control"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  aria-label="휴대폰 접속 주소"
                />
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyUrl}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? '복사됨' : '복사'}
                </button>
              </div>
            </div>
          </div>

          {/* Sync Status */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              background: 'var(--slate-50)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem' }}>
              <Wifi size={16} color="var(--forest-700)" />
              <div>
                <strong>PC ↔ 휴대폰 실시간 데이터 동기화</strong>
                <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
                  {lastSyncedAt ? `최근 동기화: ${lastSyncedAt}` : '저장 시 PC 파일(data/complaints.json)과 자동 동기화'}
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSyncNow}>
              <RefreshCw size={14} />
              지금 새로고침
            </button>
          </div>

          {/* KakaoTalk Group Guide */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              border: '1px solid #fde047',
              background: '#fefce8',
              fontSize: '0.83rem',
              color: '#422006',
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: '6px' }}>
              2. 휴대폰에서 관리자 카카오 단톡방으로 바로 보내기
            </div>
            <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <li>
                휴대폰에서 민원 상세 또는 결과 보고서 화면의 <strong>[카톡 단톡방 전송]</strong> 버튼을 누릅니다.
              </li>
              <li>
                휴대폰 기본 공유 창이 열리면 <strong>카카오톡 → 관리자 단톡방</strong>을 선택해 전송합니다. (조치 후 현장 사진이 있으면 함께 첨부됩니다.)
              </li>
              <li>
                사파리/크롬에서 공유 창이 지원되지 않는 경우에도 보고서 문구가 클립보드에 자동 복사되므로 단톡방에 바로 붙여넣기 하실 수 있습니다.
              </li>
            </ol>
          </div>

          <div style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
            * 휴대폰에서 접속이 안 될 경우 Windows 방화벽에서 5173 포트 인바운드 허용 여부를 확인하거나, 브라우저 메뉴에서 &quot;홈 화면에 추가&quot;를 선택해 앱처럼 사용하세요.
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
