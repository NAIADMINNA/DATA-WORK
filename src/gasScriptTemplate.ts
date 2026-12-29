export const GAS_CODE_GS = `/**
 * e-Saraban ERP — Google Sheets Backend (Google Apps Script)
 * วิธีติดตั้ง:
 * 1. สร้าง Google Sheet ใหม่ -> เมนู ส่วนขยาย (Extensions) > Apps Script
 * 2. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป แล้วกดบันทึก (Ctrl+S)
 * 3. กด "ทำให้ใช้งานได้" (Deploy) > "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 * 4. เลือกประเภทเป็น "เว็บแอป" (Web app)
 *    - ดำเนินการในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 5. กด "ทำให้ใช้งานได้" (Deploy) -> อนุญาตสิทธิ์ครั้งแรก -> คัดลอก URL ที่ลงท้ายด้วย /exec ไปวางในระบบ
 *    (ผู้ใช้งานเครื่องอื่นไม่ต้อง Login Google สามารถใช้ชื่อผู้ใช้/รหัสผ่านของระบบได้เลย)
 */

const SHEET_USERS = 'Users';
const SHEET_DOCS = 'Documents';
const SHEET_COMPLAINTS = 'Complaints';
const SHEET_LOGS = 'Logs';

const SESSION_TTL_SECONDS = 21600; // 6 ชั่วโมง

function doGet() {
  return jsonResponse(true, {
    status: 'ok',
    app: 'e-Saraban ERP',
    message: 'Google Sheets API พร้อมใช้งาน',
  });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const req = JSON.parse(raw);
    const action = String(req.action || '');

    ensureSheetsInitialized();

    if (action === 'ping') {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      return jsonResponse(true, {
        status: 'ok',
        spreadsheetName: ss.getName(),
        time: new Date().toISOString(),
      });
    }

    if (action === 'login') {
      return handleLogin(req);
    }

    if (action === 'logout') {
      if (req.token) {
        CacheService.getScriptCache().remove('sess_' + req.token);
      }
      return jsonResponse(true, { ok: true });
    }

    // ตรวจสอบ Session Token สำหรับทุกคำสั่งหลังเข้าสู่ระบบ
    const sessionUser = verifyToken(req.token);
    if (!sessionUser) {
      return jsonResponse(false, null, 'Session หมดอายุ กรุณาเข้าสู่ระบบใหม่');
    }

    switch (action) {
      case 'getDocuments':
        return jsonResponse(true, getDocuments());
      case 'saveDocument':
        return withLock(() => jsonResponse(true, saveDocument(req.doc, sessionUser)));
      case 'getComplaints':
        return jsonResponse(true, getComplaints());
      case 'saveComplaint':
        return withLock(() => jsonResponse(true, saveComplaint(req.complaint, sessionUser)));
      case 'admin_getUsers':
        requireAdmin(sessionUser);
        return jsonResponse(true, getUsers());
      case 'admin_saveUser':
        requireAdmin(sessionUser);
        return withLock(() => jsonResponse(true, saveUser(req.userData, sessionUser)));
      case 'admin_getLogs':
        requireAdmin(sessionUser);
        return jsonResponse(true, getLogs(Number(req.limit) || 200));
      default:
        return jsonResponse(false, null, 'ไม่รองรับคำสั่ง: ' + action);
    }
  } catch (err) {
    return jsonResponse(false, null, err.message || String(err));
  }
}

/**
 * สามารถกดรันฟังก์ชันนี้ครั้งเดียวใน Apps Script Editor เพื่อสร้างชีตทั้งหมดล่วงหน้าได้
 */
function setupSheets() {
  ensureSheetsInitialized();
}

function ensureSheetsInitialized() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('ไม่พบไฟล์ Google Sheet กรุณาเปิด Apps Script จากเมนู ส่วนขยาย (Extensions) > Apps Script ภายในไฟล์ Google Sheet');
  }

  let userSheet = ss.getSheetByName(SHEET_USERS);
  if (!userSheet) {
    userSheet = ss.insertSheet(SHEET_USERS);
    userSheet.appendRow(['username', 'passwordHash', 'fullName', 'role', 'status', 'createdAt']);
    userSheet.setFrozenRows(1);
    const now = new Date().toISOString();
    userSheet.appendRow(['admin', hashPassword('Admin@1234'), 'ผู้ดูแลระบบ (Admin)', 'admin', 'active', now]);
    userSheet.appendRow(['user', hashPassword('User@1234'), 'สมศรี สารบรรณ', 'user', 'active', now]);
  }

  let docSheet = ss.getSheetByName(SHEET_DOCS);
  if (!docSheet) {
    docSheet = ss.insertSheet(SHEET_DOCS);
    docSheet.appendRow([
      'id', 'type', 'docNo', 'title', 'owner', 'currentHolder',
      'priority', 'status', 'revisionCount', 'revisionReason',
      'createdAt', 'updatedAt', 'updatedBy', 'note'
    ]);
    docSheet.setFrozenRows(1);
  }

  let compSheet = ss.getSheetByName(SHEET_COMPLAINTS);
  if (!compSheet) {
    compSheet = ss.insertSheet(SHEET_COMPLAINTS);
    compSheet.appendRow([
      'id', 'refNo', 'channel', 'reporter', 'contact', 'category',
      'detail', 'currentHolder', 'status', 'assignedDept',
      'createdAt', 'updatedAt', 'updatedBy'
    ]);
    compSheet.setFrozenRows(1);
  }

  let logSheet = ss.getSheetByName(SHEET_LOGS);
  if (!logSheet) {
    logSheet = ss.insertSheet(SHEET_LOGS);
    logSheet.appendRow(['timestamp', 'username', 'fullName', 'action', 'target', 'detail']);
    logSheet.setFrozenRows(1);
  }
}

/* ==================== AUTH & SECURITY ==================== */

function hashPassword(plain) {
  const rawHash = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    'esaraban_v1_' + String(plain),
    Utilities.Charset.UTF_8
  );
  return rawHash.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function handleLogin(req) {
  const username = String(req.username || '').trim();
  const password = String(req.password || '');
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_USERS);
  const rows = sheet.getDataRange().getValues();

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[0]).trim() === username) {
      const storedPw = String(r[1] || '');
      const status = String(r[4] || 'active');
      if (status !== 'active') {
        return jsonResponse(false, null, 'บัญชีนี้ถูกปิดการใช้งานแล้ว');
      }
      const hashed = hashPassword(password);
      if (storedPw !== hashed && storedPw !== password) {
        return jsonResponse(false, null, 'รหัสผ่านไม่ถูกต้อง');
      }
      const userObj = {
        username: String(r[0]),
        fullName: String(r[2]),
        role: String(r[3]) === 'admin' ? 'admin' : 'user',
      };
      const token = Utilities.getUuid().replace(/-/g, '') + Date.now();
      CacheService.getScriptCache().put('sess_' + token, JSON.stringify(userObj), SESSION_TTL_SECONDS);
      appendLog(userObj, 'LOGIN', userObj.username, 'เข้าสู่ระบบสำเร็จ (Google Sheets)');
      return jsonResponse(true, { token: token, user: userObj });
    }
  }
  return jsonResponse(false, null, 'ไม่พบชื่อผู้ใช้นี้ในระบบ');
}

function verifyToken(token) {
  if (!token) return null;
  const cached = CacheService.getScriptCache().get('sess_' + token);
  if (!cached) return null;
  CacheService.getScriptCache().put('sess_' + token, cached, SESSION_TTL_SECONDS);
  return JSON.parse(cached);
}

function requireAdmin(user) {
  if (!user || user.role !== 'admin') {
    throw new Error('ไม่มีสิทธิ์เข้าถึงเมนูผู้ดูแลระบบ (Admin Only)');
  }
}

/* ==================== DOCUMENTS ==================== */

function getDocuments() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DOCS);
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;
    list.push({
      id: String(r[0]),
      type: String(r[1]),
      docNo: String(r[2]),
      title: String(r[3]),
      owner: String(r[4]),
      currentHolder: String(r[5]),
      priority: String(r[6]),
      status: String(r[7]),
      revisionCount: Number(r[8]) || 0,
      revisionReason: String(r[9] || ''),
      createdAt: toIso(r[10]),
      updatedAt: toIso(r[11]),
      updatedBy: String(r[12] || ''),
      note: String(r[13] || ''),
    });
  }
  return list.reverse();
}

function saveDocument(doc, actor) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DOCS);
  const rows = sheet.getDataRange().getValues();
  const now = new Date().toISOString();

  if (doc.id) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(doc.id)) {
        const oldStatus = String(rows[i][7]);
        const oldHolder = String(rows[i][5]);
        const createdAt = toIso(rows[i][10]) || now;
        const rowValues = [
          doc.id,
          doc.type || rows[i][1],
          doc.docNo || rows[i][2],
          doc.title || rows[i][3],
          doc.owner || rows[i][4],
          doc.currentHolder || '',
          doc.priority || rows[i][6],
          doc.status || oldStatus,
          Number(doc.revisionCount) || 0,
          doc.revisionReason || '',
          createdAt,
          now,
          actor.fullName,
          doc.note || '',
        ];
        sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
        const revNote = doc.status === 'ตีกลับแก้ไข'
          ? ' | แก้ไขครั้งที่ ' + (doc.revisionCount || 0) + ': ' + (doc.revisionReason || '-')
          : '';
        appendLog(
          actor,
          'UPDATE_DOC',
          rowValues[2],
          'สถานะ: ' + oldStatus + ' → ' + rowValues[7] + ' | ผู้ถือ: ' + oldHolder + ' → ' + rowValues[5] + revNote
        );
        return { ok: true, id: doc.id };
      }
    }
  }

  const newId = 'DOC-' + Date.now();
  const newRow = [
    newId,
    doc.type || 'หนังสือเข้า',
    doc.docNo || '',
    doc.title || '',
    doc.owner || actor.fullName,
    doc.currentHolder || 'เจ้าหน้าที่สารบรรณ',
    doc.priority || 'ปกติ',
    doc.status || 'ลงรับ/ออกจากฝ่าย',
    Number(doc.revisionCount) || 0,
    doc.revisionReason || '',
    now,
    now,
    actor.fullName,
    doc.note || '',
  ];
  sheet.appendRow(newRow);
  appendLog(actor, 'CREATE_DOC', newRow[2], 'เพิ่ม' + newRow[1] + ': ' + newRow[3]);
  return { ok: true, id: newId };
}

/* ==================== COMPLAINTS ==================== */

function getComplaints() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_COMPLAINTS);
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;
    list.push({
      id: String(r[0]),
      refNo: String(r[1]),
      channel: String(r[2]),
      reporter: String(r[3]),
      contact: String(r[4] || ''),
      category: String(r[5] || ''),
      detail: String(r[6] || ''),
      currentHolder: String(r[7] || ''),
      status: String(r[8] || ''),
      assignedDept: String(r[9] || ''),
      createdAt: toIso(r[10]),
      updatedAt: toIso(r[11]),
      updatedBy: String(r[12] || ''),
    });
  }
  return list.reverse();
}

function saveComplaint(comp, actor) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_COMPLAINTS);
  const rows = sheet.getDataRange().getValues();
  const now = new Date().toISOString();

  if (comp.id) {
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(comp.id)) {
        const oldStatus = String(rows[i][8]);
        const oldHolder = String(rows[i][7]);
        const createdAt = toIso(rows[i][10]) || now;
        const rowValues = [
          comp.id,
          comp.refNo || rows[i][1],
          comp.channel || rows[i][2],
          comp.reporter || rows[i][3],
          comp.contact || '',
          comp.category || '',
          comp.detail || '',
          comp.currentHolder || '',
          comp.status || oldStatus,
          comp.assignedDept || '',
          createdAt,
          now,
          actor.fullName,
        ];
        sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
        const deptNote = rowValues[9] ? ' | มอบหมายฝ่าย: ' + rowValues[9] : '';
        appendLog(
          actor,
          'UPDATE_COMPLAINT',
          rowValues[1],
          'สถานะ: ' + oldStatus + ' → ' + rowValues[8] + ' | ผู้ถือ: ' + oldHolder + ' → ' + rowValues[7] + deptNote
        );
        return { ok: true, id: comp.id };
      }
    }
  }

  const newId = 'CMP-' + Date.now();
  const newRow = [
    newId,
    comp.refNo || '',
    comp.channel || 'มาด้วยตนเอง',
    comp.reporter || '',
    comp.contact || '',
    comp.category || '',
    comp.detail || '',
    comp.currentHolder || 'เจ้าหน้าที่สารบรรณ',
    comp.status || 'รับเรื่องแล้ว',
    comp.assignedDept || '',
    now,
    now,
    actor.fullName,
  ];
  sheet.appendRow(newRow);
  appendLog(actor, 'CREATE_COMPLAINT', newRow[1], 'รับเรื่อง (' + newRow[2] + '): ' + (newRow[5] || newRow[3]));
  return { ok: true, id: newId };
}

/* ==================== ADMIN: USERS & LOGS ==================== */

function getUsers() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_USERS);
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;
    list.push({
      username: String(r[0]),
      fullName: String(r[2]),
      role: String(r[3]),
      status: String(r[4]),
      createdAt: toIso(r[5]),
    });
  }
  return list;
}

function saveUser(u, actor) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_USERS);
  const rows = sheet.getDataRange().getValues();
  const now = new Date().toISOString();
  const username = String(u.username || '').trim();

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === username) {
      const pwHash = u.password ? hashPassword(u.password) : rows[i][1];
      const rowValues = [
        username,
        pwHash,
        u.fullName || rows[i][2],
        u.role || 'user',
        u.status || 'active',
        toIso(rows[i][5]) || now,
      ];
      sheet.getRange(i + 1, 1, 1, rowValues.length).setValues([rowValues]);
      appendLog(actor, 'UPDATE_USER', username, 'สิทธิ์: ' + rowValues[3] + ' | สถานะ: ' + rowValues[4]);
      return { ok: true };
    }
  }

  sheet.appendRow([
    username,
    hashPassword(u.password || 'User@1234'),
    u.fullName || username,
    u.role || 'user',
    u.status || 'active',
    now,
  ]);
  appendLog(actor, 'CREATE_USER', username, 'เพิ่มผู้ใช้ใหม่ (' + (u.role || 'user') + ')');
  return { ok: true };
}

function getLogs(limit) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LOGS);
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = rows.length - 1; i >= 1 && list.length < limit; i--) {
    const r = rows[i];
    if (!r[0]) continue;
    list.push({
      timestamp: toIso(r[0]),
      username: String(r[1] || ''),
      fullName: String(r[2] || ''),
      action: String(r[3] || ''),
      target: String(r[4] || ''),
      detail: String(r[5] || ''),
    });
  }
  return list;
}

function appendLog(actor, action, target, detail) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_LOGS);
  sheet.appendRow([
    new Date().toISOString(),
    actor.username,
    actor.fullName,
    action,
    String(target || ''),
    String(detail || ''),
  ]);
}

/* ==================== HELPERS ==================== */

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function toIso(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function jsonResponse(success, data, message) {
  const output = { success: success };
  if (data !== undefined) output.data = data;
  if (message) output.message = message;
  return ContentService.createTextOutput(JSON.stringify(output))
    .setMimeType(ContentService.MimeType.JSON);
}
`;
