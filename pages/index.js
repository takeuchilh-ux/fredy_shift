import { useState, useEffect } from 'react';
import Head from 'next/head';
import ShiftView   from '../components/ShiftView';
import ShiftSubmit from '../components/ShiftSubmit';
import Settings    from '../components/Settings';
import Toast, { useToast } from '../components/ui/Toast';

// サンプルデータ（API未接続時のフォールバック）
const SAMPLE_STAFF = [
  { id: 's1', 氏名: '田中 花子', 役職: '社員',    時給: 1200, 交通費: 500, 月上限時間: 160 },
  { id: 's2', 氏名: '鈴木 太郎', 役職: 'ホール',   時給: 1050, 交通費: 300, 月上限時間: 80  },
  { id: 's3', 氏名: '佐藤 美咲', 役職: 'キッチン', 時給: 1080, 交通費: 400, 月上限時間: 80  },
  { id: 's4', 氏名: '山田 一郎', 役職: 'ホール',   時給: 1050, 交通費: 200, 月上限時間: 60  },
];

function fmtD(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

const today = new Date();
const SAMPLE_SHIFTS = [
  { id:'sh1', staffId:'s1', 氏名:'田中 花子', 役職:'社員',    日付: fmtD(today),                               開始:'10:00', 終了:'18:00', 種別:'出勤', 公開:'TRUE', コメント:'' },
  { id:'sh2', staffId:'s2', 氏名:'鈴木 太郎', 役職:'ホール',  日付: fmtD(today),                               開始:'12:00', 終了:'20:00', 種別:'出勤', 公開:'TRUE', コメント:'' },
  { id:'sh3', staffId:'s3', 氏名:'佐藤 美咲', 役職:'キッチン',日付: fmtD(new Date(today.getFullYear(), today.getMonth(), today.getDate()+1)), 開始:'10:00', 終了:'15:00', 種別:'出勤', 公開:'TRUE', コメント:'' },
  { id:'sh4', staffId:'s4', 氏名:'山田 一郎', 役職:'ホール',  日付: fmtD(new Date(today.getFullYear(), today.getMonth(), today.getDate()+1)), 開始:'',      終了:'',      種別:'公休', 公開:'TRUE', コメント:'' },
];

export default function Home() {
  const toast   = useToast();
  const [page,     setPage]     = useState('view');
  const [isAdmin,  setIsAdmin]  = useState(false);
  const [staff,    setStaff]    = useState([]);
  const [shifts,   setShifts]   = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [pwOpen,   setPwOpen]   = useState(false);
  const [pw,       setPw]       = useState('');
  const [pwError,  setPwError]  = useState('');

  // データ取得
  useEffect(() => {
    (async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        const [sRes, shRes] = await Promise.all([
          fetch('/api/staff',  { signal: ctrl.signal }),
          fetch(`/api/shifts${isAdmin ? '?admin=true' : ''}`, { signal: ctrl.signal }),
        ]);
        clearTimeout(timer);
        const [staffData, shiftsData] = await Promise.all([sRes.json(), shRes.json()]);
        setStaff(Array.isArray(staffData)   ? staffData  : SAMPLE_STAFF);
        setShifts(Array.isArray(shiftsData) ? shiftsData : SAMPLE_SHIFTS);
      } catch {
        setStaff(SAMPLE_STAFF);
        setShifts(SAMPLE_SHIFTS);
      }
      setLoading(false);
    })();
  }, [isAdmin]);

  const navigate = (p) => {
    if (p === 'settings' && !isAdmin) { setPwOpen(true); return; }
    setPage(p);
  };

  const checkPassword = async () => {
    try {
      const res  = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
      const data = await res.json();
      if (data.success) {
        setIsAdmin(true);
        setPwOpen(false);
        setPw('');
        setPwError('');
        setPage('settings');
      } else {
        setPwError('パスワードが違います');
        setPw('');
      }
    } catch {
      // API未設定時はローカル確認
      if (pw === '1111') {
        setIsAdmin(true); setPwOpen(false); setPw(''); setPwError(''); setPage('settings');
      } else {
        setPwError('パスワードが違います'); setPw('');
      }
    }
  };

  const handleShiftsChange = (updated) => setShifts(updated);

  return (
    <>
      <Head>
        <title>CafeFredy シフト管理</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="CafeFredy シフト管理システム" />
      </Head>

      {/* ナビ */}
      <nav className="nav">
        <div className="nav-logo">☕ CafeFredy</div>
        <div className="nav-tabs">
          {[
            { key: 'view',     label: 'シフト確認' },
            { key: 'submit',   label: 'シフト提出' },
            { key: 'settings', label: '設定' },
          ].map(t => (
            <button
              key={t.key}
              className={`nav-tab ${page === t.key ? 'active' : ''}`}
              onClick={() => navigate(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {isAdmin && (
          <button className="btn btn-secondary btn-sm" style={{ marginLeft: 4 }} onClick={() => { setIsAdmin(false); setPage('view'); }}>
            ログアウト
          </button>
        )}
      </nav>

      <main className="app">
        {loading ? (
          <div className="loading">読み込み中...</div>
        ) : (
          <>
            {page === 'view' && (
              <ShiftView
                staff={staff}
                shifts={shifts.filter(s => s.公開 === 'TRUE' || s.公開 === true || isAdmin)}
                isAdmin={isAdmin}
                onShiftsChange={handleShiftsChange}
              />
            )}
            {page === 'submit' && <ShiftSubmit staff={staff} />}
            {page === 'settings' && (
              <Settings
                staff={staff}
                shifts={shifts}
                onStaffChange={setStaff}
                onShiftsChange={setShifts}
              />
            )}
          </>
        )}
      </main>

      {/* パスワード */}
      {pwOpen && (
        <div className="pw-overlay" onClick={e => { if (e.target === e.currentTarget) { setPwOpen(false); setPw(''); setPwError(''); } }}>
          <div className="pw-box">
            <h2>管理者ログイン</h2>
            <p>パスワードを入力してください</p>
            <input
              className="pw-input"
              type="password"
              maxLength={8}
              value={pw}
              autoFocus
              onChange={e => setPw(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && checkPassword()}
            />
            <div className="pw-error">{pwError}</div>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={checkPassword}>確認</button>
          </div>
        </div>
      )}

      <Toast />
    </>
  );
}
