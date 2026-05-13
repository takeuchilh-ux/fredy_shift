import { useState } from 'react';
import { fmtDate, roleClass, getWeekStart, WEEKDAYS, dowClass, sortStaff } from '../lib/utils';
import ShiftModal from './ShiftModal';

export default function ShiftView({ staff, shifts, isAdmin, onShiftsChange }) {
  const [viewMode, setViewMode]   = useState('week');
  const [current, setCurrent]     = useState(new Date());
  const [editShift, setEditShift] = useState(null); // null=閉, {}=新規, obj=編集

  // 期間ラベル
  const periodLabel = () => {
    const y = current.getFullYear(), m = current.getMonth() + 1;
    if (viewMode === 'month') return `${y}年${m}月`;
    if (viewMode === 'week') {
      const mon = getWeekStart(current);
      const sun = new Date(mon); sun.setDate(sun.getDate() + 6);
      return `${y}年${m}月 ${mon.getDate()}日〜${sun.getDate()}日`;
    }
    return `${y}年${m}月${current.getDate()}日`;
  };

  const move = (dir) => {
    const d = new Date(current);
    if (viewMode === 'day')   d.setDate(d.getDate() + dir);
    if (viewMode === 'week')  d.setDate(d.getDate() + dir * 7);
    if (viewMode === 'month') d.setMonth(d.getMonth() + dir);
    setCurrent(d);
  };

  // 表示日付リスト
  const getDates = () => {
    if (viewMode === 'day') return [new Date(current)];
    if (viewMode === 'week') {
      const mon = getWeekStart(current);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(mon); d.setDate(d.getDate() + i); return d;
      });
    }
    const y = current.getFullYear(), m = current.getMonth();
    const days = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => new Date(y, m, i + 1));
  };

  const dates     = getDates();
  const todayStr  = fmtDate(new Date());
  const sorted    = sortStaff(staff);
  const colWidth  = viewMode === 'month' ? '30px' : viewMode === 'week' ? '80px' : '1fr';
  const gridCols  = `90px repeat(${dates.length}, ${colWidth})`;

  const handleBarClick = (sh) => {
    if (!isAdmin) return;
    setEditShift(sh);
  };

  const handleCellClick = (staffId, dateStr) => {
    if (!isAdmin) return;
    const s = staff.find(x => x.id === staffId);
    setEditShift({ staffId, 氏名: s?.氏名, 役職: s?.役職, 日付: dateStr, 種別: '出勤', 開始: '10:00', 終了: '18:00', コメント: '' });
  };

  return (
    <div className="card">
      <div className="view-controls">
        <div className="view-toggle">
          {['month', 'week', 'day'].map(m => (
            <button key={m} className={viewMode === m ? 'active' : ''} onClick={() => setViewMode(m)}>
              {m === 'month' ? '月' : m === 'week' ? '週' : '日'}
            </button>
          ))}
        </div>
        <button className="nav-arrow" onClick={() => move(-1)}>◀</button>
        <span className="period-label">{periodLabel()}</span>
        <button className="nav-arrow" onClick={() => move(1)}>▶</button>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrent(new Date())}>今日</button>
        {isAdmin && (
          <button className="btn btn-primary btn-sm" onClick={() => setEditShift({ 日付: fmtDate(current), 種別: '出勤', 開始: '10:00', 終了: '18:00', コメント: '' })}>
            ＋ シフト追加
          </button>
        )}
      </div>

      <div className="timeline-wrap">
        <div className="timeline-grid" style={{ gridTemplateColumns: gridCols }}>
          {/* ヘッダー行 */}
          <div className="tl-header-cell sticky-left">スタッフ</div>
          {dates.map(d => {
            const ds  = fmtDate(d);
            const wd  = WEEKDAYS[d.getDay()];
            const cls = [dowClass(d), ds === todayStr ? 'today' : ''].join(' ');
            return (
              <div key={ds} className={`tl-header-cell tl-day-header ${cls}`}>
                {d.getMonth() + 1}/{d.getDate()}<br />{wd}
              </div>
            );
          })}

          {/* スタッフ行 */}
          {sorted.map(s => (
            <>
              <div key={s.id + '-name'} className="tl-name-cell">
                <span className={`role-badge ${roleClass(s.役職)}`}>{s.氏名}</span>
              </div>
              {dates.map(d => {
                const ds        = fmtDate(d);
                const dayShifts = shifts.filter(sh => sh.氏名 === s.氏名 && sh.日付 === ds);
                return (
                  <div
                    key={s.id + ds}
                    className="tl-shift-cell"
                    onClick={() => dayShifts.length === 0 && handleCellClick(s.id, ds)}
                  >
                    {dayShifts.map(sh => (
                      <div
                        key={sh.id}
                        className={`shift-bar type-${sh.種別}`}
                        onClick={(e) => { e.stopPropagation(); handleBarClick(sh); }}
                        title={sh.コメント || ''}
                      >
                        {sh.種別 === '出勤' ? `${sh.開始}〜${sh.終了}` : sh.種別}
                      </div>
                    ))}
                  </div>
                );
              })}
            </>
          ))}
        </div>
      </div>

      {editShift !== null && (
        <ShiftModal
          shift={editShift}
          staff={staff}
          onClose={() => setEditShift(null)}
          onSaved={(newShifts) => { onShiftsChange(newShifts); setEditShift(null); }}
        />
      )}
    </div>
  );
}
