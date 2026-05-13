import { google } from 'googleapis';

const SPREADSHEET_ID = process.env.GOOGLE_SPREADSHEET_ID;

const SHEETS = {
  STAFF:      'スタッフ',
  SHIFTS:     'シフト',
  SUBMISSIONS:'希望提出',
};

const HEADERS = {
  STAFF:      ['id','氏名','役職','電話番号','メール','時給','交通費','月上限時間'],
  SHIFTS:     ['id','staffId','氏名','役職','日付','開始','終了','種別','公開','コメント'],
  SUBMISSIONS:['id','氏名','年月','日付','種別','開始','終了','日コメント','月コメント','提出日時'],
};

function checkConfig() {
  if (!process.env.GOOGLE_SPREADSHEET_ID) throw new Error('GOOGLE_SPREADSHEET_ID is not set');
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL) throw new Error('GOOGLE_SERVICE_ACCOUNT_EMAIL is not set');
}

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key:  process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

async function getSheetsClient() {
  const auth = getAuth();
  return google.sheets({ version: 'v4', auth });
}

// シートの全行を取得してオブジェクト配列に変換
async function getRows(sheetName) {
  const sheets = await getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: sheetName,
  });
  const rows = res.data.values || [];
  if (rows.length <= 1) return [];
  const headers = rows[0];
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = r[i] ?? '';
    });
    return obj;
  });
}

// シートを初期化（ヘッダー行がなければ追加）
async function ensureHeader(sheetName, headers) {
  const sheets = await getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A1:Z1`,
  });
  if (!res.data.values || res.data.values.length === 0) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: sheetName,
      valueInputOption: 'RAW',
      requestBody: { values: [headers] },
    });
  }
}

// 行を追加
async function appendRow(sheetName, values) {
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: sheetName,
    valueInputOption: 'RAW',
    requestBody: { values: [values] },
  });
}

// 特定行を更新（1-indexed、ヘッダー行込み）
async function updateRow(sheetName, rowIndex, values) {
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A${rowIndex}`,
    valueInputOption: 'RAW',
    requestBody: { values: [values] },
  });
}

// 特定行を削除
async function deleteRow(sheetName, rowIndex) {
  const sheets = await getSheetsClient();
  // シートのIDを取得
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const sheet = meta.data.sheets.find(s => s.properties.title === sheetName);
  if (!sheet) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: {
            sheetId:    sheet.properties.sheetId,
            dimension:  'ROWS',
            startIndex: rowIndex - 1, // 0-indexed
            endIndex:   rowIndex,
          },
        },
      }],
    },
  });
}

// ============================================================
// スタッフ
// ============================================================
export async function getAllStaff() {
  checkConfig();
  await ensureHeader(SHEETS.STAFF, HEADERS.STAFF);
  return getRows(SHEETS.STAFF);
}

export async function addStaff(data) {
  await ensureHeader(SHEETS.STAFF, HEADERS.STAFF);
  const id = crypto.randomUUID();
  await appendRow(SHEETS.STAFF, [
    id, data.name, data.role, data.phone, data.email,
    data.hourlyWage, data.transport, data.monthlyLimit,
  ]);
  return { id };
}

export async function updateStaff(data) {
  await ensureHeader(SHEETS.STAFF, HEADERS.STAFF);
  const rows = await getRows(SHEETS.STAFF);
  const idx  = rows.findIndex(r => r.id === data.id);
  if (idx === -1) throw new Error('not found');
  await updateRow(SHEETS.STAFF, idx + 2, [
    data.id, data.name, data.role, data.phone, data.email,
    data.hourlyWage, data.transport, data.monthlyLimit,
  ]);
}

export async function deleteStaff(id) {
  const rows = await getRows(SHEETS.STAFF);
  const idx  = rows.findIndex(r => r.id === id);
  if (idx === -1) throw new Error('not found');
  await deleteRow(SHEETS.STAFF, idx + 2);
}

// ============================================================
// シフト
// ============================================================
export async function getAllShifts({ publishedOnly = false } = {}) {
  checkConfig();
  await ensureHeader(SHEETS.SHIFTS, HEADERS.SHIFTS);
  const rows = await getRows(SHEETS.SHIFTS);
  if (publishedOnly) return rows.filter(r => r.公開 === 'TRUE' || r.公開 === true);
  return rows;
}

export async function addShift(data) {
  await ensureHeader(SHEETS.SHIFTS, HEADERS.SHIFTS);
  const id = crypto.randomUUID();
  await appendRow(SHEETS.SHIFTS, [
    id, data.staffId, data.name, data.role,
    data.date, data.start, data.end, data.type, 'FALSE', data.comment || '',
  ]);
  return { id };
}

export async function updateShift(data) {
  await ensureHeader(SHEETS.SHIFTS, HEADERS.SHIFTS);
  const rows = await getRows(SHEETS.SHIFTS);
  const idx  = rows.findIndex(r => r.id === data.id);
  if (idx === -1) throw new Error('not found');
  await updateRow(SHEETS.SHIFTS, idx + 2, [
    data.id, data.staffId, data.name, data.role,
    data.date, data.start, data.end, data.type, rows[idx].公開, data.comment || '',
  ]);
}

export async function deleteShift(id) {
  const rows = await getRows(SHEETS.SHIFTS);
  const idx  = rows.findIndex(r => r.id === id);
  if (idx === -1) throw new Error('not found');
  await deleteRow(SHEETS.SHIFTS, idx + 2);
}

export async function publishShifts(ids, published) {
  await ensureHeader(SHEETS.SHIFTS, HEADERS.SHIFTS);
  const sheets = await getSheetsClient();
  const rows   = await getRows(SHEETS.SHIFTS);
  const val    = published ? 'TRUE' : 'FALSE';

  const updates = [];
  rows.forEach((r, i) => {
    if (ids.length === 0 || ids.includes(r.id)) {
      updates.push({
        range: `${SHEETS.SHIFTS}!I${i + 2}`,
        values: [[val]],
      });
    }
  });
  if (updates.length === 0) return;
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: { valueInputOption: 'RAW', data: updates },
  });
}

// ============================================================
// 希望提出
// ============================================================
export async function getAllSubmissions() {
  await ensureHeader(SHEETS.SUBMISSIONS, HEADERS.SUBMISSIONS);
  return getRows(SHEETS.SUBMISSIONS);
}

export async function submitRequest(data) {
  await ensureHeader(SHEETS.SUBMISSIONS, HEADERS.SUBMISSIONS);
  // 同じ氏名・年月の既存データを削除（後ろから削除）
  const rows = await getRows(SHEETS.SUBMISSIONS);
  const toDelete = rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.氏名 === data.name && r.年月 === data.yearMonth)
    .reverse();
  for (const { i } of toDelete) {
    await deleteRow(SHEETS.SUBMISSIONS, i + 2);
  }

  const now = new Date().toISOString();
  for (const d of data.days) {
    const id = crypto.randomUUID();
    await appendRow(SHEETS.SUBMISSIONS, [
      id, data.name, data.yearMonth, d.date,
      d.type, d.start || '', d.end || '',
      d.comment || '', data.monthComment || '', now,
    ]);
  }
}
