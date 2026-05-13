import { useState, useCallback } from 'react';
import { fmtDate, dowClass, WEEKDAYS } from '../lib/utils';
import Modal from './ui/Modal';
import { useToast } from './ui/Toast';

function buildDays(yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  const count  = new Date(y, m, 0).getDate();
  return Array.from({ length: count }, (_, i) => {
    const d = String(i + 1).padStart(2, '0');
    return { date: `${yearMonth}-${d}`, type: '出勤', start: '10:00', end: '20:00', comment: '' };
  });
}

function getMonthOptions() {
  const now = new Date();
  return Array.from({ length: 3 }, (_, i) => {
    const d  = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { ym, label: `${d.getFullYear()}年${d.getMonth() + 1}月` };
  });
}

const TYPES = ['出勤', '公休', '非番休', '有給'];

export default function ShiftSubmit({ staff }) {
  const toast    = useToast();
  const months   = getMonthOptions();
  const [name, setName]               = useState('');
  const [ym, setYm]                   = useState(months[0].ym);
  const [days, setDays]               = useState(() => buildDays(months[0].ym));
  const [monthComment, setMonthComment] = useState('');
  const [preview, setPreview]         = useState(false);
  const [submitting, setSubmitting]   = useState(false);

  const changeMonth = (newYm) => {
    setYm(newYm);
    setDays(buildDays(newYm));
  };

  const updateDay = useCallback((i, key, val) => {
    setDays(prev => prev.map((d, idx) => idx === i ? { ...d, [key]: val } : d));
  }, []);

  const workDays  = days.filter(d => d.type === '出勤');
  const totalHours = workDays.reduce((sum, d) => {
    const [sh, sm] = d.start.split(':').map(Number);
    const [eh, em] = d.end.split(':').map(Number);
    return sum + (eh * 60 + em - sh * 60 - sm) / 60;
  }, 0);

  const submit = async () => {
    if (!name) { toast('名前を選択してください'); return; }
    setSubmitting(true);
    try {
      await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, yearMonth: ym, monthComment, days }),
      });
      toast('提出しました！');
      setPreview(false);
      setDays(buildDays(ym));
      setMonthComment('');
    } catch {
      toast('提出に失敗しました');
    }
    setSubmitting(false);
  };

  return (
    <div className="card">
      <div className="section-title">シフト希望提出</div>

      <div className="submit-header">
        <div className="form-group" style={{ margin: 0 }}>
          <label>名前</label>
          <select value={name} onChange={e => setName(e.target.value)}>
            <option value="">選択してください</option>
            {staff.map(s => <option key={s.id} value={s.氏名}>{s.氏名}</option>)}
          </select>
        </div>
        <div className="form-group" style={{ margin: 0 }}>
          <label>年月</label>
          <select value={ym} onChange={e => changeMonth(e.target.value)}>
            {months.map(m => <option key={m.ym} value={m.ym}>{m.label}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label>月全体コメント（例：今月は60時間以内でお願いします）</label>
        <textarea value={monthComment} onChange={e => setMonthComment(e.target.value)} />
      </div>

      <div className="submit-table-wrap">
        <table className="submit-table">
          <thead>
            <tr>
              <th>日付</th>
              <th>種別</th>
              <th>開始</th>
              <th>終了</th>
              <th>コメント</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day, i) => {
              const d   = new Date(day.date + 'T00:00:00');
              const wd  = WEEKDAYS[d.getDay()];
              const cls = dowClass(day.date);
              return (
                <tr key={day.date} className={day.type !== '出勤' ? `row-${day.type}` : ''}>
                  <td className={`date-cell ${cls}`}>{d.getDate()}日（{wd}）</td>
                  <td>
                    <select value={day.type} onChange={e => updateDay(i, 'type', e.target.value)}>
                      {TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </td>
                  <td>
                    <input
                      type="time"
                      value={day.start}
                      disabled={day.type !== '出勤'}
                      onChange={e => updateDay(i, 'start', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      value={day.end}
                      disabled={day.type !== '出勤'}
                      onChange={e => updateDay(i, 'end', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      value={day.comment}
                      placeholder="コメント（任意）"
                      onChange={e => updateDay(i, 'comment', e.target.value)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
        <button className="btn btn-secondary" onClick={() => setPreview(true)}>確認プレビュー</button>
        <button className="btn btn-primary" onClick={submit} disabled={submitting}>
          {submitting ? '提出中...' : '提出する'}
        </button>
      </div>

      {preview && (
        <Modal
          title="提出内容の確認"
          onClose={() => setPreview(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setPreview(false)}>戻る</button>
              <button className="btn btn-primary" onClick={submit} disabled={submitting}>
                {submitting ? '提出中...' : '提出する'}
              </button>
            </>
          }
        >
          <div className="preview-card" style={{ marginBottom: 12 }}>
            <div className="preview-row"><span>名前</span><strong>{name || '未選択'}</strong></div>
            <div className="preview-row"><span>年月</span><strong>{ym}</strong></div>
            <div className="preview-row"><span>出勤日数</span><strong>{workDays.length}日</strong></div>
            <div className="preview-row"><span>合計時間（予定）</span><strong>{totalHours.toFixed(1)}h</strong></div>
            <div className="preview-row"><span>月コメント</span><span>{monthComment || 'なし'}</span></div>
          </div>
          <div style={{ maxHeight: 260, overflowY: 'auto' }}>
            {days.filter(d => d.type !== '出勤' || d.comment).map(d => (
              <div key={d.date} className="preview-row">
                <span>{d.date}</span>
                <span>{d.type}{d.type === '出勤' ? ` ${d.start}〜${d.end}` : ''}</span>
                <span style={{ color: 'var(--sub)', fontSize: 12 }}>{d.comment}</span>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
