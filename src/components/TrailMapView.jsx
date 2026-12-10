import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FACILITY_TYPES,
  LIVING_TRAILS,
  NUBIGIL_COURSES,
  TRAIL_FACILITIES,
} from '../data/seongnamTrails';

const FACILITY_META = {
  '이정표/안내판': { emoji: '🪧', bg: '#1d4ed8' },
  '데크/계단': { emoji: '🪜', bg: '#7c2d12' },
  '정자/쉼터': { emoji: '🛖', bg: '#15803d' },
  '안전로프/난간': { emoji: '🪢', bg: '#b45309' },
  '흙먼지털이기': { emoji: '💨', bg: '#0f766e' },
  '공중화장실': { emoji: '🚻', bg: '#4338ca' },
  '스탬프인증함': { emoji: '📮', bg: '#be123c' },
};

function createFacilityIcon(type, status) {
  const meta = FACILITY_META[type] || { emoji: '📍', bg: '#334155' };
  const borderColor =
    status === '보수중' ? '#ef4444' : status === '점검필요' ? '#f59e0b' : '#ffffff';

  return L.divIcon({
    className: 'custom-facility-marker',
    html: `<div style="
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: ${meta.bg};
      border: 2.5px solid ${borderColor};
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      line-height: 1;
    ">${meta.emoji}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function createComplaintIcon(priority, status) {
  const bg =
    status === '처리완료'
      ? '#059669'
      : priority === '긴급'
      ? '#dc2626'
      : priority === '높음'
      ? '#ea580c'
      : '#2563eb';

  return L.divIcon({
    className: 'custom-complaint-marker',
    html: `<div style="
      width: 30px;
      height: 30px;
      border-radius: 8px;
      background: ${bg};
      border: 2px solid #ffffff;
      box-shadow: 0 3px 8px rgba(0,0,0,0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
    ">!</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}

export default function TrailMapView({ complaints, onSelectComplaint }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({
    nubigil: null,
    living: null,
    facilities: null,
    complaints: null,
  });

  const [showNubigil, setShowNubigil] = useState(true);
  const [selectedCourseId, setSelectedCourseId] = useState('all');
  const [showLivingTrails, setShowLivingTrails] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showComplaints, setShowComplaints] = useState(true);
  const [activeFacilityTypes, setActiveFacilityTypes] = useState(() => new Set(FACILITY_TYPES));

  const visibleFacilities = useMemo(
    () => TRAIL_FACILITIES.filter((f) => activeFacilityTypes.has(f.type)),
    [activeFacilityTypes]
  );

  const toggleFacilityType = (type) => {
    setActiveFacilityTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [37.4105, 127.1225],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    layersRef.current.nubigil = L.layerGroup().addTo(map);
    layersRef.current.living = L.layerGroup().addTo(map);
    layersRef.current.facilities = L.layerGroup().addTo(map);
    layersRef.current.complaints = L.layerGroup().addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render 성남시 누비길 1~7코스
  useEffect(() => {
    const group = layersRef.current.nubigil;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();
    if (!showNubigil) return;

    const coursesToDraw =
      selectedCourseId === 'all'
        ? NUBIGIL_COURSES
        : NUBIGIL_COURSES.filter((c) => c.id === selectedCourseId);

    const bounds = [];
    coursesToDraw.forEach((course) => {
      const poly = L.polyline(course.coords, {
        color: course.color,
        weight: selectedCourseId === course.id ? 6 : 4.5,
        opacity: 0.9,
      });
      poly.bindPopup(
        `<div style="min-width:200px;font-family:inherit;">
          <div style="font-weight:700;color:${course.color};margin-bottom:4px;">성남누비길 ${course.name}</div>
          <div style="font-size:12px;color:#334155;margin-bottom:4px;">${course.route}</div>
          <div style="font-size:12px;color:#475569;">거리: <strong>${course.distance}</strong> · 소요: ${course.duration}</div>
        </div>`
      );
      poly.addTo(group);
      course.coords.forEach((pt) => bounds.push(pt));
    });

    if (selectedCourseId !== 'all' && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36] });
    }
  }, [showNubigil, selectedCourseId]);

  // Render 생활권 등산로
  useEffect(() => {
    const group = layersRef.current.living;
    if (!group) return;

    group.clearLayers();
    if (!showLivingTrails) return;

    LIVING_TRAILS.forEach((trail) => {
      const poly = L.polyline(trail.coords, {
        color: trail.color,
        weight: 4,
        dashArray: '8, 6',
        opacity: 0.9,
      });
      poly.bindPopup(
        `<div style="min-width:190px;font-family:inherit;">
          <div style="font-weight:700;color:#c2410c;margin-bottom:4px;">생활권 등산로 · ${trail.name}</div>
          <div style="font-size:12px;color:#334155;">권역: ${trail.area}</div>
          <div style="font-size:12px;color:#475569;">거리: <strong>${trail.distance}</strong></div>
        </div>`
      );
      poly.addTo(group);
    });
  }, [showLivingTrails]);

  // Render 시설물 마커
  useEffect(() => {
    const group = layersRef.current.facilities;
    if (!group) return;

    group.clearLayers();
    if (!showFacilities) return;

    visibleFacilities.forEach((fac) => {
      const marker = L.marker([fac.lat, fac.lng], {
        icon: createFacilityIcon(fac.type, fac.status),
      });
      const statusColor =
        fac.status === '보수중' ? '#dc2626' : fac.status === '점검필요' ? '#d97706' : '#059669';
      marker.bindPopup(
        `<div style="min-width:200px;font-family:inherit;">
          <div style="font-size:11px;font-weight:700;color:#64748b;">${fac.id} · ${fac.type}</div>
          <div style="font-weight:700;font-size:13px;margin:2px 0 4px;">${fac.name}</div>
          <div style="font-size:12px;color:#334155;margin-bottom:3px;">노선: ${fac.course}</div>
          <div style="font-size:12px;margin-bottom:3px;">상태: <strong style="color:${statusColor};">${fac.status}</strong></div>
          <div style="font-size:11.5px;color:#475569;">비고: ${fac.note}</div>
        </div>`
      );
      marker.addTo(group);
    });
  }, [showFacilities, visibleFacilities]);

  // Render 민원 발생 지점 마커
  useEffect(() => {
    const group = layersRef.current.complaints;
    if (!group) return;

    group.clearLayers();
    if (!showComplaints) return;

    complaints.forEach((c) => {
      if (typeof c.lat !== 'number' || typeof c.lng !== 'number') return;
      const marker = L.marker([c.lat, c.lng], {
        icon: createComplaintIcon(c.priority, c.status),
      });

      const container = document.createElement('div');
      container.style.minWidth = '210px';
      container.innerHTML = `
        <div style="font-size:11px;font-weight:700;color:#64748b;">민원 ${c.id} · ${c.priority} · ${c.status}</div>
        <div style="font-weight:700;font-size:13px;margin:3px 0 4px;color:#0f172a;">${c.title}</div>
        <div style="font-size:12px;color:#334155;margin-bottom:6px;">${c.trail} (${c.locationDetail})</div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '민원 상세 / 보고서 열기';
      btn.style.cssText =
        'width:100%;padding:6px 10px;border:none;border-radius:6px;background:#1b4332;color:#fff;font-size:12px;font-weight:600;cursor:pointer;';
      btn.onclick = () => onSelectComplaint(c.id);
      container.appendChild(btn);

      marker.bindPopup(container);
      marker.addTo(group);
    });
  }, [complaints, showComplaints, onSelectComplaint]);

  const handleResetView = () => {
    setSelectedCourseId('all');
    if (mapRef.current) {
      mapRef.current.setView([37.4105, 127.1225], 12);
    }
  };

  return (
    <div className="map-workspace">
      {/* Left Sidebar Controls */}
      <aside className="panel-card map-sidebar">
        <div className="list-header">
          <span>성남시 등산로 · 시설물 레이어</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetView}>
            전체 보기
          </button>
        </div>

        <div className="map-controls-body">
          {/* Layer Toggles */}
          <div className="map-section">
            <div className="map-section-title">지도 표시 레이어</div>
            <label className="map-check-row">
              <input
                type="checkbox"
                checked={showNubigil}
                onChange={(e) => setShowNubigil(e.target.checked)}
              />
              <span>성남시 누비길 1~7코스 (총 62.1km)</span>
            </label>
            <label className="map-check-row">
              <input
                type="checkbox"
                checked={showLivingTrails}
                onChange={(e) => setShowLivingTrails(e.target.checked)}
              />
              <span>생활권 등산로 (주황색 점선, 10개 노선)</span>
            </label>
            <label className="map-check-row">
              <input
                type="checkbox"
                checked={showFacilities}
                onChange={(e) => setShowFacilities(e.target.checked)}
              />
              <span>등산로 시설물 ({visibleFacilities.length}개소)</span>
            </label>
            <label className="map-check-row">
              <input
                type="checkbox"
                checked={showComplaints}
                onChange={(e) => setShowComplaints(e.target.checked)}
              />
              <span>접수 민원 지점 (! 마커)</span>
            </label>
          </div>

          {/* 성남시 누비길 1~7코스 선택 */}
          <div className="map-section">
            <div className="map-section-title">성남누비길 코스 선택</div>
            <div className="course-pill-list">
              <button
                type="button"
                className={`course-pill ${selectedCourseId === 'all' ? 'active' : ''}`}
                onClick={handleResetView}
              >
                <span>전체 1~7코스 (62.1km)</span>
              </button>
              {NUBIGIL_COURSES.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  className={`course-pill ${selectedCourseId === course.id ? 'active' : ''}`}
                  onClick={() => {
                    setShowNubigil(true);
                    setSelectedCourseId(course.id);
                  }}
                >
                  <span
                    className="course-dot"
                    style={{ backgroundColor: course.color }}
                  />
                  <span style={{ flex: 1, textAlign: 'left' }}>{course.name}</span>
                  <span style={{ fontSize: '0.73rem', color: 'var(--slate-500)' }}>
                    {course.distance}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 시설물 종류 필터 */}
          <div className="map-section">
            <div className="map-section-title">시설물 유형 필터</div>
            <div className="facility-chip-grid">
              {FACILITY_TYPES.map((type) => {
                const active = activeFacilityTypes.has(type);
                const meta = FACILITY_META[type];
                const count = TRAIL_FACILITIES.filter((f) => f.type === type).length;
                return (
                  <button
                    key={type}
                    type="button"
                    className={`facility-chip ${active ? 'active' : ''}`}
                    onClick={() => toggleFacilityType(type)}
                  >
                    <span>{meta.emoji}</span>
                    <span>{type}</span>
                    <span className="facility-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Map Container */}
      <div className="panel-card map-canvas-card">
        <div className="list-header">
          <span>성남시 누비길 1~7코스 · 생활권 등산로 · 시설물 현황 지도</span>
          <span style={{ fontSize: '0.76rem', color: 'var(--slate-500)' }}>
            노선 또는 아이콘을 클릭하면 상세 정보가 표시됩니다
          </span>
        </div>
        <div ref={mapContainerRef} className="leaflet-map-box" />
      </div>
    </div>
  );
}
