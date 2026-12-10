import { ORG_INFO } from '../data/initialComplaints';

function formatNowShort() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function formatKakaoReportText(complaint) {
  if (!complaint) return '';
  const lines = [
    `[${ORG_INFO.department}]`,
    `■ 등산로 민원처리 결과 보고`,
    ``,
    `• 민원번호: ${complaint.id}`,
    `• 처리상태: ${complaint.status} (${complaint.priority})`,
    `• 노선구간: ${complaint.trail}`,
    `• 발생위치: ${complaint.locationDetail}`,
    `• 민원제목: ${complaint.title}`,
    `• 조치내용: ${complaint.actionNote || '현장 확인 및 조치 예정'}`,
    `• 투입자재: ${complaint.materialsUsed || '-'}`,
    `• 향후계획: ${complaint.futurePlan || '-'}`,
    `• 담당/보고: ${complaint.assignee} / 보고자 ${ORG_INFO.reporter}`,
    `• 보고시각: ${formatNowShort()}`,
  ];
  return lines.join('\n');
}

function dataUrlToFile(dataUrl, filename) {
  try {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const binary = atob(base64);
    const arr = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      arr[i] = binary.charCodeAt(i);
    }
    return new File([arr], filename, { type: mime });
  } catch {
    return null;
  }
}

export async function shareToKakaoGroup(complaint) {
  const text = formatKakaoReportText(complaint);

  // 1. Copy to clipboard as backup in case user pastes directly into KakaoTalk
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard permission error
    }
  }

  // 2. Use Mobile Native Web Share API (opens iOS/Android share sheet -> KakaoTalk -> 관리자 단톡방)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const files = [];
    if (complaint.afterImage) {
      const f = dataUrlToFile(complaint.afterImage, `${complaint.id}_조치후.jpg`);
      if (f) files.push(f);
    } else if (complaint.beforeImage) {
      const f = dataUrlToFile(complaint.beforeImage, `${complaint.id}_조치전.jpg`);
      if (f) files.push(f);
    }

    try {
      if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({
          title: `[${ORG_INFO.department}] ${complaint.id} 민원처리 보고`,
          text,
          files,
        });
        return { method: 'web-share-with-photo', text };
      }

      await navigator.share({
        title: `[${ORG_INFO.department}] ${complaint.id} 민원처리 보고`,
        text,
      });
      return { method: 'web-share', text };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { method: 'cancelled', text };
      }
    }
  }

  return { method: 'clipboard', text };
}
