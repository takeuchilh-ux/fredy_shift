export function fmtDate(d) {
  const date = d instanceof Date ? d : new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function roleClass(role) {
  const map = { '社員': 'role-社員', 'ホール': 'role-ホール', 'キッチン': 'role-キッチン' };
  return map[role] || 'role-other';
}

export function shiftHours(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  return (eh * 60 + em - sh * 60 - sm) / 60;
}

export function getWeekStart(d) {
  const clone = new Date(d);
  const day = clone.getDay();
  clone.setDate(clone.getDate() - ((day + 6) % 7));
  clone.setHours(0, 0, 0, 0);
  return clone;
}

export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function dowClass(d) {
  const day = d instanceof Date ? d.getDay() : new Date(d + 'T00:00:00').getDay();
  if (day === 0) return 'sunday';
  if (day === 6) return 'saturday';
  return '';
}

export function sortStaff(staff) {
  const order = { '社員': 0, 'ホール': 1, 'キッチン': 2 };
  return [...staff].sort((a, b) => (order[a.役職] ?? 9) - (order[b.役職] ?? 9));
}
