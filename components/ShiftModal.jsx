import { useState } from 'react';
import Modal from './ui/Modal';
import { useToast } from './ui/Toast';

export default function ShiftModal({ shift, staff, onClose, onSaved }) {
  const toast   = useToast();
  const isNew   = !shift.id;

  const [form, setForm] = useState({
    staffId:  shift.staffId || (staff[0]?.id ?? ''),
    date:     shift.日付    || '',
    type:     shift.種別    || '出勤',
    start:    shift.開始    || '10:00',
    end:      shift.終了    || '18:00',
    comment:  shift.コメント || '',
  });
  const [saving, setSaving] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const save = async () => {
    if (!form.date) { toast('日付を入力してください'); return; }
    setSaving(true);
    const s    = staff.find(x => x.id === form.staffId);
    const body = {
      staffId: form.staffId,
      name:    s?.氏名,
      role:    s?.役職,
      date:    form.date,
      type:    form.type,
      start:   form.type === '出勤' ? form.start : '',
      end:     form.type === '出勤' ? form.end   : '',
      comment: form.comment,
    };
    try {
      if (isNew) {
        const res  = await fetch('/api/shifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        onSaved({ action: 'add', shift: { id: data.id, 氏名: body.name, 役職: body.role, 日付: body.date, 開始: body.start, 終了: body.end, 種別: body.type, 公開: 'FALSE', コメント: body.comment } });
      } else {
        await fetch('/api/shifts', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: shift.id, ...body }) });
        onSaved({ action: 'update', shift: { ...shift, 氏名: body.name, 役職: body.role, 日付: body.date, 開始: body.start, 終了: body.end, 種別: body.type, コメント: body.comment } });
      }
      toast('保存しました');
    } catch {
      toast('保存に失敗しました');
    }
    setSaving(false);
  };

  const remove = async () => {
    if (!confirm('このシフトを削除しますか？')) return;
    setSaving(true);
    try {
      await fetch(`/api/shifts?id=${shift.id}`, { method: 'DELETE' });
      onSaved({ action: 'delete', id: shift.id });
      toast('削除しました');
    } catch {
      toast('削除に失敗しました');
    }
    setSaving(false);
  };

  const footer = (
    <>
      {!isNew && <button className="btn btn-danger btn-sm" onClick={remove} disabled={saving}>削除</button>}
      <button className="btn btn-secondary" onClick={onClose}>キャンセル</button>
      <button className="btn btn-primary" onClick={save} disabled={saving}>
        {saving ? '保存中...' : '保存'}
      </button>
    </>
  );

  return (
    <Modal title={isNew ? 'シフト追加' : 'シフト編集'} onClose={onClose} footer={footer}>
      <div className="form-group">
        <label>スタッフ</label>
        <select value={form.staffId} onChange={e => set('staffId', e.target.value)}>
          {staff.map(s => <option key={s.id} value={s.id}>{s.氏名}（{s.役職}）</option>)}
        </select>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>日付</label>
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
        </div>
        <div className="form-group">
          <label>種別</label>
          <select value={form.type} onChange={e => set('type', e.target.value)}>
            {['出勤', '公休', '非番休', '有給'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {form.type === '出勤' && (
        <div className="form-row">
          <div className="form-group">
            <label>開始</label>
            <input type="time" value={form.start} onChange={e => set('start', e.target.value)} />
          </div>
          <div className="form-group">
            <label>終了</label>
            <input type="time" value={form.end} onChange={e => set('end', e.target.value)} />
          </div>
        </div>
      )}
      <div className="form-group">
        <label>コメント</label>
        <input type="text" value={form.comment} onChange={e => set('comment', e.target.value)} placeholder="任意" />
      </div>
    </Modal>
  );
}
