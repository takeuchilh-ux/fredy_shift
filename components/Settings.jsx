import { useState } from 'react';
import { roleClass, sortStaff, fmtDate, shiftHours, getWeekStart } from '../lib/utils';
import Modal from './ui/Modal';
import ShiftModal from './ShiftModal';
import { useToast } from './ui/Toast';

// ============================================================
// メイン設定コンポーネント
// ============================================================
export default function Settings({ staff, shifts, onStaffChange, onShiftsChange }) {
  const [tab, setTab] = useState('staff');

  const tabs = [
    { key: 'staff',     label: 'スタッフ登録' },
    { key: 'create',    label: 'シフト作成' },
    { key: 'dashboard', label: 'ダッシュボード' },
  ];

  return (
    <div className="card">
      <div className="section-title">設定</div>
      <div className="settings-tabs">
        {tabs.map(t => (
          <button key={t.key} className={`settings-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'staff'     && <StaffTab     staff={staff} onChange={onStaffChange} />}
      {tab === 'create'    && <CreateTab    staff={staff} shifts={shifts} onShiftsChange={onShiftsChange} />}
      {tab === 'dashboard' && <DashboardTab staff={staff} shifts={shifts} />}
    </div>
  );
}

// ============================================================
// スタッフ登録タブ
// ============================================================
function StaffTab({ staff, onChange }) {
  const toast   = useToast();
  const [modal, setModal] = useState(null); // null | {} | staffObj

  const deleteS = async (s) => {
    if (!confirm(`${s.氏名} を削除しますか？`)) return;
    try {
      await fetch(`/api/staff?id=${s.id}`, { method: 'DELETE' });
      onChange(staff.filter(x => x.id !== s.id));
      toast('削除しました');
    } catch { toast('削除に失敗しました'); }
  };

  return (
    <>
      <div className="staff-list">
        {sortStaff(staff).map(s => (
          <div key={s.id} className="staff-item">
            <span className={`role-badge ${roleClass(s.役職)}`} style={{ minWidth: 56, textAlign: 'center' }}>{s.役職}</span>
            <div className="staff-info">
              <div className="staff-name">{s.氏名}</div>
              <div className="staff-sub">時給 ¥{s.時給} / 交通費 ¥{s.交通費} / 上限 {s.月上限時間}h</div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => setModal(s)}>編集</button>
            <button className="btn btn-danger btn-sm" onClick={() => deleteS(s)}>削除</button>
          </div>
        ))}
        {staff.length === 0 && <div className="empty">スタッフが登録されていません</div>}
      </div>
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={() => setModal({})}>＋ スタッフ追加</button>
      </div>
      {modal !== null && (
        <StaffModal
          staff={modal}
          onClose={() => setModal(null)}
          onSaved={(updated) => { onChange(updated); setModal(null); toast('保存しました'); }}
          allStaff={staff}
        />
      )}
    </>
  );
}

function StaffModal({ staff, onClose, onSaved, allStaff }) {
  const isNew = !staff.id;
  const [form, setForm] = useState({
    name:         staff.氏名       || '',
    role:         staff.役職       || '社員',
    phone:        staff.電話番号   || '',
    email:        staff.メール     || '',
    hourlyWage:   staff.時給       || 1000,
    transport:    staff.交通費     || 0,
    monthlyLimit: staff.月上限時間 || 80,
  });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = async () => {
    if (!form.name) { toast('氏名を入力してください'); return; }
    setSaving(true);
    try {
      if (isNew) {
        const res  = await fetch('/api/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
        const data = await res.json();
        onSaved([...allStaff, { id: data.id, 氏名: form.name, 役職: form.role, 電話番号: form.phone, メール: form.email, 時給: Number(form.hourlyWage), 交通費: Number(form.transport), 月上限時間: Number(form.monthlyLimit) }]);
      } else {
        await fetch('/api/staff', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: staff.id, ...form }) });
        onSaved(allStaff.map(s => s.id === staff.id ? { ...s, 氏名: form.name, 役職: form.role, 電話番号: form.phone, メール: form.email, 時給: Number(form.hourlyWage), 交通費: Number(form.transport), 月上限時間: Number(form.monthlyLimit) } : s));
      }
    } catch { toast('保存に失敗しました'); }
    setSaving(false);
  };

  return (
    <Modal
      title={isNew ? 'スタッフ追加' : 'スタッフ編集'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>キャンセル</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? '保存中...' : '保存'}</button>
        </>
      }
    >
      <div className="form-row">
        <div className="form-group">
          <label>氏名</label>
          <input type="text" value={form.name} onChange={e => set('name', e.target.value)} />
        </div>
        <div className="form-group">
          <label>役職</label>
          <select value={form.role} onChange={e => set('role', e.target.value)}>
            {['社員', 'ホール', 'キッチン'].map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>電話番号</label>
          <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </div>
        <div className="form-group">
          <label>メール</label>
          <input type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>時給（円）</label>
          <input type="number" value={form.hourlyWage} onChange={e => set('hourlyWage', e.target.value)} />
        </div>
        <div className="form-group">
          <label>交通費（円/日）</label>
          <input type="number" value={form.transport} onChange={e => set('transport', e.target.value)} />
        </div>
        <div className="form-group">
          <label>月上限時間</label>
          <input type="number" value={form.monthlyLimit} onChange={e => set('monthlyLimit', e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}

// ============================================================
// シフト作成タブ
// ============================================================
function CreateTab({ staff, shifts, onShiftsChange }) {
  const toast = useToast();
  const [current, setCurrent] = useState(new Date());
  const [editShift, setEditShift] = useState(null);
  const [publishing, setPublishing] = useState(false);

  const y = current.getFullYear();
  const m = current.getMonth();
  const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
  const monthShifts = shifts.filter(s => s.日付?.startsWith(ym));
  const published   = monthShifts.some(s => s.公開 === 'TRUE' || s.公開 === true);

  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstDow    = (new Date(y, m, 1).getDay() + 6) % 7; // 月曜始まり

  const publish = async (flag) => {
    if (!confirm(`今月のシフトを${flag ? '公開' : '非公開'}にしますか？`)) return;
    setPublishing(true);
    try {
      await fetch('/api/shifts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish', ids: [], published: flag }) });
      onShiftsChange(shifts.map(s => s.日付?.startsWith(ym) ? { ...s, 公開: flag ? 'TRUE' : 'FALSE' } : s));
      toast(flag ? '公開しました' : '非公開にしました');
    } catch { toast('操作に失敗しました'); }
    setPublishing(false);
  };

  const TYPE_COLOR = { '出勤': 'var(--type-work)', '公休': 'var(--type-holiday)', '非番休': 'var(--type-off)', '有給': 'var(--type-paid)' };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <strong>{y}年{m + 1}月</strong>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrent(d => { const n = new Date(d); n.setMonth(n.getMonth() - 1); return n; })}>◀ 前月</button>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrent(d => { const n = new Date(d); n.setMonth(n.getMonth() + 1); return n; })}>次月 ▶</button>
        <button className="btn btn-primary btn-sm" onClick={() => publish(true)} disabled={publishing}>📢 公開する</button>
        {published && <button className="btn btn-secondary btn-sm" onClick={() => publish(false)} disabled={publishing}>非公開にする</button>}
      </div>

      <div className="create-weekdays">
        {['月','火','水','木','金','土','日'].map(w => <div key={w}>{w}</div>)}
      </div>
      <div className="create-grid">
        {Array.from({ length: firstDow }, (_, i) => <div key={`pad-${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const ds  = `${ym}-${String(day).padStart(2, '0')}`;
          const dow = new Date(y, m, day).getDay();
          const dayShifts = monthShifts.filter(s => s.日付 === ds);
          const cls = dow === 0 ? 'color:#e74c3c' : dow === 6 ? 'color:#3498db' : '';
          return (
            <div key={ds} className="create-day" onClick={() => setEditShift({ 日付: ds, 種別: '出勤', 開始: '10:00', 終了: '18:00', コメント: '' })}>
              <div className="cd-date" style={{ cssText: cls }}>{day}</div>
              <div className="cd-bars">
                {dayShifts.slice(0, 3).map(s => (
                  <div key={s.id} className="cd-bar" style={{ background: TYPE_COLOR[s.種別] || '#999' }}
                    onClick={e => { e.stopPropagation(); setEditShift(s); }}>
                    {s.氏名?.split(' ')[0]}
                  </div>
                ))}
                {dayShifts.length > 3 && <div style={{ fontSize: 10, color: 'var(--sub)' }}>他{dayShifts.length - 3}件</div>}
              </div>
            </div>
          );
        })}
      </div>

      {editShift !== null && (
        <ShiftModal
          shift={editShift}
          staff={staff}
          onClose={() => setEditShift(null)}
          onSaved={({ action, shift, id }) => {
            if (action === 'add')    onShiftsChange([...shifts, shift]);
            if (action === 'update') onShiftsChange(shifts.map(s => s.id === shift.id ? shift : s));
            if (action === 'delete') onShiftsChange(shifts.filter(s => s.id !== id));
            setEditShift(null);
          }}
        />
      )}
    </>
  );
}

// ============================================================
// ダッシュボードタブ
// ============================================================
function DashboardTab({ staff, shifts }) {
  const [current, setCurrent] = useState(new Date());
  const ym = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}`;
  const monthShifts = shifts.filter(s => s.日付?.startsWith(ym));

  const totalCost = sortStaff(staff).reduce((sum, s) => {
    const mine  = monthShifts.filter(sh => sh.氏名 === s.氏名 && sh.種別 === '出勤');
    const hours = mine.reduce((h, sh) => h + shiftHours(sh.開始, sh.終了), 0);
    return sum + hours * Number(s.時給 || 0) + mine.length * Number(s.交通費 || 0);
  }, 0);

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <strong>{current.getFullYear()}年{current.getMonth() + 1}月</strong>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrent(d => { const n = new Date(d); n.setMonth(n.getMonth() - 1); return n; })}>◀</button>
        <button className="btn btn-secondary btn-sm" onClick={() => setCurrent(d => { const n = new Date(d); n.setMonth(n.getMonth() + 1); return n; })}>▶</button>
      </div>
      <div style={{ background: 'var(--green)', color: '#fff', borderRadius: 8, padding: '12px 16px', marginBottom: 12, fontWeight: 700, fontSize: 15 }}>
        月合計人件費（交通費込）: ¥{Math.round(totalCost).toLocaleString()}
      </div>
      <div className="dashboard-grid">
        {sortStaff(staff).map(s => {
          const mine  = monthShifts.filter(sh => sh.氏名 === s.氏名 && sh.種別 === '出勤');
          const hours = mine.reduce((h, sh) => h + shiftHours(sh.開始, sh.終了), 0);
          const cost  = hours * Number(s.時給 || 0) + mine.length * Number(s.交通費 || 0);
          const over  = hours > Number(s.月上限時間 || 0);
          return (
            <div key={s.id} className="dashboard-card">
              <div className="dc-name"><span className={`role-badge ${roleClass(s.役職)}`}>{s.氏名}</span></div>
              <div className="dc-hours">{hours.toFixed(1)}h</div>
              <div className="dc-cost">¥{Math.round(cost).toLocaleString()}（交通費込）</div>
              {over && <div className="dc-warn">⚠ 上限超過</div>}
            </div>
          );
        })}
        {staff.length === 0 && <div className="empty">スタッフが登録されていません</div>}
      </div>
    </>
  );
}
