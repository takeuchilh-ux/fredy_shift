import { useState, useEffect, useCallback } from 'react';

let _showToast = null;

export function useToast() {
  return useCallback((msg) => { if (_showToast) _showToast(msg); }, []);
}

export default function Toast() {
  const [msg, setMsg]       = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    _showToast = (m) => {
      setMsg(m);
      setVisible(true);
      setTimeout(() => setVisible(false), 2200);
    };
  }, []);

  return (
    <div className={`toast ${visible ? 'show' : ''}`}>{msg}</div>
  );
}
