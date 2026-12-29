import { DEMO_DB_KEY, GAS_URL_KEY, SESSION_KEY } from './constants';
import {
  AuditLog,
  ComplaintItem,
  DemoDB,
  DocumentItem,
  Session,
  UserAccount,
} from './types';

let serverGasConfiguredFlag = false;

const GAS_URL_REGEX =
  /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+\/)?macros\/s\/[A-Za-z0-9_-]+\/exec(\?.*)?$/;

export function isValidGasUrl(url: string): boolean {
  return GAS_URL_REGEX.test(url.trim());
}

interface GasEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
}

function diagnoseClientHtml(rawText: string): string {
  const lower = rawText.toLowerCase();
  if (
    lower.includes('servicelogin') ||
    lower.includes('accounts.google.com') ||
    lower.includes('signin')
  ) {
    return 'Google Apps Script ตอบกลับเป็นหน้า Login กรุณาตั้งค่า Deploy > "Execute as" เป็น "Me (ฉัน)" และ "Who has access" เป็น "Anyone (ทุกคน)" แล้วกด Deploy เวอร์ชันใหม่';
  }
  if (lower.includes('script function not found: dopost')) {
    return 'ไม่พบฟังก์ชัน doPost ใน Apps Script กรุณาวางโค้ด Code.gs ให้ครบ กดบันทึก แล้ว Deploy เวอร์ชันใหม่';
  }
  return 'เซิร์ฟเวอร์ตอบกลับเป็น HTML แทน JSON กรุณาตรวจสอบลิงก์ /exec และการตั้งค่าสิทธิ์ Anyone ใน Google Apps Script';
}

function safeParseJson<T>(rawText: string): GasEnvelope<T> | null {
  try {
    const parsed = JSON.parse(rawText.trim());
    if (parsed && typeof parsed === 'object' && 'success' in parsed) {
      return parsed as GasEnvelope<T>;
    }
    return null;
  } catch {
    return null;
  }
}

async function sendGasRequest<T>(
  bodyPayload: Record<string, unknown>,
  clientGasUrl?: string
): Promise<GasEnvelope<T>> {
  const targetUrl = (clientGasUrl ?? getGasUrl()).trim();

  // 1. Try server-side proxy first (avoids CORS and supports server-level GAS_WEB_APP_URL)
  try {
    const proxyRes = await fetch('/api/gas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gasUrl: targetUrl || undefined,
        ...bodyPayload,
      }),
    });
    const proxyText = await proxyRes.text();
    const parsedProxy = safeParseJson<T>(proxyText);
    if (parsedProxy) {
      return parsedProxy;
    }
    // If proxy returned HTML (e.g. static hosting or gateway HTML error) and we have no client URL
    if (!targetUrl) {
      return {
        success: false,
        message: diagnoseClientHtml(proxyText),
      };
    }
  } catch {
    if (!targetUrl) {
      return {
        success: false,
        message: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ /api/gas ได้ กรุณาลองใหม่อีกครั้ง',
      };
    }
  }

  // 2. Fallback: direct browser POST to Google Apps Script (CORS-safe text/plain)
  const directRes = await fetch(targetUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(bodyPayload),
  });
  const directText = await directRes.text();
  const parsedDirect = safeParseJson<T>(directText);
  if (parsedDirect) {
    return parsedDirect;
  }
  return {
    success: false,
    message: diagnoseClientHtml(directText),
  };
}

function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function getGasUrl(): string {
  return (localStorage.getItem(GAS_URL_KEY) || '').trim();
}

export function setGasUrl(url: string): void {
  const trimmed = url.trim();
  if (trimmed) {
    localStorage.setItem(GAS_URL_KEY, trimmed);
  } else {
    localStorage.removeItem(GAS_URL_KEY);
  }
}

export function isServerGasConfigured(): boolean {
  return serverGasConfiguredFlag;
}

export function isLiveGoogleSheetMode(): boolean {
  return Boolean(getGasUrl()) || serverGasConfiguredFlag;
}

export function isDemoMode(): boolean {
  return !isLiveGoogleSheetMode();
}

export function getShareableTeamUrl(urlOverride?: string): string {
  const target = (urlOverride ?? getGasUrl()).trim();
  const base = `${window.location.origin}${window.location.pathname}`;
  if (serverGasConfiguredFlag && !target) {
    return base;
  }
  if (!target) return base;
  return `${base}?gas=${encodeURIComponent(target)}`;
}

/**
 * Checks URL query parameter (?gas=...) and server-side /api/config
 * so other computers/phones can connect to the shared Google Sheet immediately
 * without Google Login or manual setup.
 */
export async function bootstrapGasConfig(): Promise<{
  autoConnectedFromLink: boolean;
  serverGasConfigured: boolean;
}> {
  let autoConnectedFromLink = false;

  try {
    const params = new URLSearchParams(window.location.search);
    const gasFromQuery = (params.get('gas') || '').trim();
    if (gasFromQuery && isValidGasUrl(gasFromQuery)) {
      setGasUrl(gasFromQuery);
      autoConnectedFromLink = true;
      params.delete('gas');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${
        nextSearch ? `?${nextSearch}` : ''
      }${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  } catch {
    // ignore URL parsing errors
  }

  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      const text = await res.text();
      const json = JSON.parse(text) as { serverGasConfigured?: boolean };
      serverGasConfiguredFlag = Boolean(json.serverGasConfigured);
    }
  } catch {
    serverGasConfiguredFlag = false;
  }

  return {
    autoConnectedFromLink,
    serverGasConfigured: serverGasConfiguredFlag,
  };
}

export async function testGasConnection(
  urlToTest?: string
): Promise<{ spreadsheetName: string; time: string }> {
  const candidate = (urlToTest ?? getGasUrl()).trim();
  if (!candidate && !serverGasConfiguredFlag) {
    throw new Error('กรุณากรอก URL Google Apps Script ก่อนทดสอบ');
  }
  if (candidate && !isValidGasUrl(candidate)) {
    throw new Error(
      'รูปแบบ URL ไม่ถูกต้อง ต้องขึ้นต้นด้วย https://script.google.com/ และลงท้ายด้วย /exec'
    );
  }

  const json = await sendGasRequest<{ spreadsheetName: string; time: string }>(
    { action: 'ping' },
    candidate
  );

  if (!json.success || !json.data) {
    throw new Error(json.message || 'ไม่สามารถเชื่อมต่อ Google Sheets ได้');
  }
  return json.data;
}

export function loadSavedSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function persistSession(session: Session | null): void {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

function createSeedDB(): DemoDB {
  return {
    users: [
      {
        username: 'admin',
        password: 'Admin@1234',
        fullName: 'ผู้ดูแลระบบ (Admin)',
        role: 'admin',
        status: 'active',
        createdAt: daysAgoISO(30),
      },
      {
        username: 'user',
        password: 'User@1234',
        fullName: 'สมศรี สารบรรณ',
        role: 'user',
        status: 'active',
        createdAt: daysAgoISO(15),
      },
    ],
    documents: [
      {
        id: 'DOC-101',
        type: 'หนังสือเข้า',
        docNo: 'กท 0402/112',
        title: 'ขอเชิญประชุมชี้แจงการจัดทำงบประมาณประจำปี',
        owner: 'นายสมชาย',
        currentHolder: 'หน้าห้อง ผอ.',
        priority: 'ด่วนมาก',
        status: 'รอ ผอ. ลงนาม/เกษียน',
        revisionCount: 0,
        revisionReason: '',
        createdAt: daysAgoISO(6),
        updatedAt: daysAgoISO(5),
        updatedBy: 'สมศรี สารบรรณ',
        note: 'รอ ผอ. มอบหมายผู้แทน',
      },
      {
        id: 'DOC-102',
        type: 'หนังสือเข้า',
        docNo: 'บค 0110/45',
        title: 'แจ้งกำหนดการฝึกอบรมหลักสูตรนักบริหารระดับต้น',
        owner: 'นางสุดา',
        currentHolder: 'กลุ่มงาน/ผช.ผอ.',
        priority: 'ปกติ',
        status: 'เสนอกลุ่มงาน/ผช.ผอ.',
        revisionCount: 0,
        revisionReason: '',
        createdAt: daysAgoISO(5),
        updatedAt: daysAgoISO(4),
        updatedBy: 'ผู้ดูแลระบบ (Admin)',
        note: '',
      },
      {
        id: 'DOC-103',
        type: 'หนังสือเข้า',
        docNo: 'คล 0305/890',
        title: 'ตรวจสอบยอดพัสดุคงเหลือประจำไตรมาสที่ 1',
        owner: 'นางสาววิภาดา',
        currentHolder: 'ผู้รับผิดชอบเรื่อง',
        priority: 'ด่วนที่สุด',
        status: 'ตีกลับแก้ไข',
        revisionCount: 2,
        revisionReason: 'ตัวเลขตารางแนบยังไม่ตรงกับบัญชี',
        createdAt: daysAgoISO(4),
        updatedAt: daysAgoISO(1),
        updatedBy: 'สมศรี สารบรรณ',
        note: '',
      },
      {
        id: 'DOC-104',
        type: 'หนังสือเข้า',
        docNo: 'ทส 0201/77',
        title: 'แผนการปิดปรับปรุงระบบเครือข่ายอินเทอร์เน็ตชั่วคราว',
        owner: 'นายธนากร',
        currentHolder: 'เจ้าหน้าที่สารบรรณ',
        priority: 'ด่วน',
        status: 'เสร็จสิ้น',
        revisionCount: 0,
        revisionReason: '',
        createdAt: daysAgoISO(1),
        updatedAt: daysAgoISO(0),
        updatedBy: 'สมศรี สารบรรณ',
        note: 'เวียนแจ้งแล้ว',
      },
      {
        id: 'DOC-201',
        type: 'หนังสือออก',
        docNo: 'ฝก.001/2569',
        title: 'ขออนุมัติจัดซื้อวัสดุสำนักงานและอุปกรณ์คอมพิวเตอร์',
        owner: 'นางสาววิภาดา',
        currentHolder: 'หน้าห้อง ผอ.',
        priority: 'ด่วนมาก',
        status: 'รอ ผอ. ลงนาม/เกษียน',
        revisionCount: 1,
        revisionReason: 'แนบใบเสนอราคาไม่ครบ 3 ร้าน',
        createdAt: daysAgoISO(8),
        updatedAt: daysAgoISO(6),
        updatedBy: 'สมศรี สารบรรณ',
        note: 'แนบครบแล้ว',
      },
      {
        id: 'DOC-202',
        type: 'หนังสือออก',
        docNo: 'ฝก.002/2569',
        title: 'ส่งรายงานผลการดำเนินงานโครงการพัฒนาบุคลากร',
        owner: 'นายสมชาย',
        currentHolder: 'เจ้าหน้าที่สารบรรณ',
        priority: 'ปกติ',
        status: 'เสร็จสิ้น',
        revisionCount: 0,
        revisionReason: '',
        createdAt: daysAgoISO(3),
        updatedAt: daysAgoISO(2),
        updatedBy: 'ผู้ดูแลระบบ (Admin)',
        note: 'ส่งออกแล้ว',
      },
      {
        id: 'DOC-203',
        type: 'หนังสือออก',
        docNo: 'ฝก.003/2569',
        title: 'ขออนุมัติโอนเปลี่ยนแปลงเงินจัดสรรโครงการ',
        owner: 'นายอนุชา',
        currentHolder: 'ผู้รับผิดชอบเรื่อง',
        priority: 'ด่วนที่สุด',
        status: 'ตีกลับแก้ไข',
        revisionCount: 1,
        revisionReason: 'แก้ตารางเปรียบเทียบงบประมาณหน้า 2',
        createdAt: daysAgoISO(5),
        updatedAt: daysAgoISO(4),
        updatedBy: 'ผู้ดูแลระบบ (Admin)',
        note: '',
      },
    ],
    complaints: [
      {
        id: 'CMP-001',
        refNo: 'รท. 001/2569',
        channel: 'โทรศัพท์',
        reporter: 'นายประวิทย์ ใจดี',
        contact: '081-234-5678',
        category: 'การให้บริการ',
        detail: 'รอนานเกินกำหนดที่จุดบริการประชาชนชั้น 1',
        currentHolder: 'หัวหน้าฝ่าย',
        status: 'อยู่ระหว่างตรวจสอบ',
        assignedDept: '',
        createdAt: daysAgoISO(4),
        updatedAt: daysAgoISO(2),
        updatedBy: 'สมศรี สารบรรณ',
      },
      {
        id: 'CMP-002',
        refNo: 'รท. 002/2569',
        channel: 'ออนไลน์',
        reporter: 'นางสาวนภา รักษ์ไทย',
        contact: 'napa@email.com',
        category: 'ระบบออนไลน์',
        detail: 'ไม่สามารถดาวน์โหลดแบบฟอร์มคำร้องผ่านหน้าเว็บได้',
        currentHolder: 'เจ้าหน้าที่สารบรรณ',
        status: 'ประสานงานแก้ไข',
        assignedDept: 'ฝ่ายเทคโนโลยีสารสนเทศ',
        createdAt: daysAgoISO(2),
        updatedAt: daysAgoISO(1),
        updatedBy: 'ผู้ดูแลระบบ (Admin)',
      },
      {
        id: 'CMP-003',
        refNo: 'รท. 003/2569',
        channel: 'มาด้วยตนเอง',
        reporter: 'ร้านค้าชุมชน ม.4',
        contact: '089-999-1111',
        category: 'พื้นที่/อาคาร',
        detail: 'ไฟส่องสว่างทางเดินด้านข้างอาคารดับ 2 ดวง',
        currentHolder: 'ผู้รับผิดชอบเรื่อง',
        status: 'เสร็จสิ้น',
        assignedDept: 'ฝ่ายโยธาและซ่อมบำรุง',
        createdAt: daysAgoISO(5),
        updatedAt: daysAgoISO(3),
        updatedBy: 'สมศรี สารบรรณ',
      },
    ],
    logs: [
      {
        timestamp: daysAgoISO(0),
        username: 'admin',
        fullName: 'ผู้ดูแลระบบ (Admin)',
        action: 'CREATE_COMPLAINT',
        target: 'รท. 002/2569',
        detail: 'รับเรื่องร้องเรียนช่องทางออนไลน์',
      },
      {
        timestamp: daysAgoISO(1),
        username: 'user',
        fullName: 'สมศรี สารบรรณ',
        action: 'UPDATE_DOC',
        target: 'คล 0305/890',
        detail: 'ตีกลับแก้ไข ครั้งที่ 2: ตัวเลขตารางแนบยังไม่ตรงกับบัญชี',
      },
      {
        timestamp: daysAgoISO(4),
        username: 'user',
        fullName: 'สมศรี สารบรรณ',
        action: 'CREATE_DOC',
        target: 'คล 0305/890',
        detail: 'ลงรับหนังสือเข้า: ตรวจสอบยอดพัสดุคงเหลือประจำไตรมาสที่ 1',
      },
      {
        timestamp: daysAgoISO(2),
        username: 'admin',
        fullName: 'ผู้ดูแลระบบ (Admin)',
        action: 'LOGIN',
        target: 'admin',
        detail: 'เข้าสู่ระบบสำเร็จ',
      },
    ],
  };
}

export function getDemoDB(): DemoDB {
  let raw = localStorage.getItem(DEMO_DB_KEY);
  if (!raw) {
    const seed = createSeedDB();
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as DemoDB;
    if (!parsed.complaints) parsed.complaints = [];
    if (!parsed.documents) parsed.documents = [];
    if (!parsed.logs) parsed.logs = [];
    if (!parsed.users) parsed.users = createSeedDB().users;
    return parsed;
  } catch {
    const seed = createSeedDB();
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(seed));
    return seed;
  }
}

export function saveDemoDB(db: DemoDB): void {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

export function resetDemoDB(): void {
  const seed = createSeedDB();
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(seed));
}

export class SessionExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

export async function callApi<T = unknown>(
  action: string,
  payload: Record<string, unknown> = {},
  session: Session | null = null
): Promise<T> {
  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 120));
    return handleDemoApi(action, payload, session) as T;
  }

  const clientGasUrl = getGasUrl();
  const json = await sendGasRequest<T>(
    {
      action,
      token: session?.token,
      ...payload,
    },
    clientGasUrl
  );

  if (!json.success) {
    if (String(json.message || '').includes('Session')) {
      throw new SessionExpiredError(json.message || 'Session หมดอายุ');
    }
    throw new Error(json.message || 'เกิดข้อผิดพลาดจากเซิร์ฟเวอร์');
  }
  return json.data as T;
}

function handleDemoApi(
  action: string,
  payload: Record<string, unknown>,
  session: Session | null
): unknown {
  const db = getDemoDB();

  if (action === 'login') {
    const username = String(payload.username || '');
    const password = String(payload.password || '');
    const u = db.users.find((x) => x.username === username);
    if (!u) throw new Error('ไม่พบชื่อผู้ใช้นี้ในระบบ');
    if (u.status !== 'active') throw new Error('บัญชีนี้ถูกปิดการใช้งานแล้ว');
    if (u.password !== password) throw new Error('รหัสผ่านไม่ถูกต้อง');

    const userObj = {
      username: u.username,
      fullName: u.fullName,
      role: u.role,
    };
    db.logs.unshift({
      timestamp: new Date().toISOString(),
      username: u.username,
      fullName: u.fullName,
      action: 'LOGIN',
      target: u.username,
      detail: 'เข้าสู่ระบบสำเร็จ (Local Mode)',
    });
    saveDemoDB(db);
    return { token: 'local-token-' + Date.now(), user: userObj };
  }

  if (action === 'logout') return { ok: true };
  if (action === 'getDocuments') return [...db.documents];

  if (action === 'saveDocument') {
    const doc = payload.doc as Partial<DocumentItem>;
    const now = new Date().toISOString();
    const actor = session?.user ?? {
      username: 'system',
      fullName: 'ผู้ใช้งาน',
    };
    const idx = doc.id ? db.documents.findIndex((d) => d.id === doc.id) : -1;

    if (idx >= 0) {
      const old = db.documents[idx];
      db.documents[idx] = {
        ...old,
        ...doc,
        createdAt: old.createdAt || now,
        updatedAt: now,
        updatedBy: actor.fullName,
      } as DocumentItem;

      const revNote =
        doc.status === 'ตีกลับแก้ไข'
          ? ` | แก้ไขครั้งที่ ${doc.revisionCount || 0}: ${doc.revisionReason || '-'}`
          : '';
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'UPDATE_DOC',
        target: doc.docNo || old.docNo,
        detail: `สถานะ: ${old.status} → ${doc.status} | ผู้ถือ: ${old.currentHolder} → ${doc.currentHolder}${revNote}`,
      });
    } else {
      const newDoc: DocumentItem = {
        id: 'DOC-' + Date.now(),
        type: doc.type || 'หนังสือเข้า',
        docNo: doc.docNo || '',
        title: doc.title || '',
        owner: doc.owner || actor.fullName,
        currentHolder: doc.currentHolder || 'เจ้าหน้าที่สารบรรณ',
        priority: doc.priority || 'ปกติ',
        status: doc.status || 'ลงรับ/ออกจากฝ่าย',
        revisionCount: Number(doc.revisionCount) || 0,
        revisionReason: doc.revisionReason || '',
        note: doc.note || '',
        createdAt: now,
        updatedAt: now,
        updatedBy: actor.fullName,
      };
      db.documents.unshift(newDoc);
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'CREATE_DOC',
        target: newDoc.docNo,
        detail: `เพิ่ม${newDoc.type}: ${newDoc.title}`,
      });
    }
    saveDemoDB(db);
    return { ok: true };
  }

  if (action === 'getComplaints') return [...(db.complaints || [])];

  if (action === 'saveComplaint') {
    const comp = payload.complaint as Partial<ComplaintItem>;
    const now = new Date().toISOString();
    const actor = session?.user ?? {
      username: 'system',
      fullName: 'ผู้ใช้งาน',
    };
    const idx = comp.id
      ? db.complaints.findIndex((c) => c.id === comp.id)
      : -1;

    if (idx >= 0) {
      const old = db.complaints[idx];
      db.complaints[idx] = {
        ...old,
        ...comp,
        createdAt: old.createdAt || now,
        updatedAt: now,
        updatedBy: actor.fullName,
      } as ComplaintItem;

      const deptNote = comp.assignedDept
        ? ` | มอบหมายฝ่าย: ${comp.assignedDept}`
        : '';
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'UPDATE_COMPLAINT',
        target: comp.refNo || old.refNo,
        detail: `สถานะ: ${old.status} → ${comp.status} | ผู้ถือ: ${old.currentHolder} → ${comp.currentHolder}${deptNote}`,
      });
    } else {
      const newComp: ComplaintItem = {
        id: 'CMP-' + Date.now(),
        refNo: comp.refNo || '',
        channel: comp.channel || 'มาด้วยตนเอง',
        reporter: comp.reporter || '',
        contact: comp.contact || '',
        category: comp.category || '',
        detail: comp.detail || '',
        currentHolder: comp.currentHolder || 'เจ้าหน้าที่สารบรรณ',
        status: comp.status || 'รับเรื่องแล้ว',
        assignedDept: comp.assignedDept || '',
        createdAt: now,
        updatedAt: now,
        updatedBy: actor.fullName,
      };
      db.complaints.unshift(newComp);
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'CREATE_COMPLAINT',
        target: newComp.refNo,
        detail: `รับเรื่อง (${newComp.channel}): ${newComp.category || newComp.reporter}`,
      });
    }
    saveDemoDB(db);
    return { ok: true };
  }

  if (action === 'admin_getUsers') {
    return db.users.map(({ password: _pw, ...rest }) => rest) as UserAccount[];
  }

  if (action === 'admin_saveUser') {
    const u = payload.userData as UserAccount;
    const now = new Date().toISOString();
    const actor = session?.user ?? {
      username: 'admin',
      fullName: 'ผู้ดูแลระบบ',
    };
    const idx = db.users.findIndex((x) => x.username === u.username);

    if (idx >= 0) {
      db.users[idx] = {
        ...db.users[idx],
        fullName: u.fullName,
        role: u.role,
        status: u.status,
        password: u.password ? u.password : db.users[idx].password,
      };
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'UPDATE_USER',
        target: u.username,
        detail: `สิทธิ์: ${u.role} | สถานะ: ${u.status}`,
      });
    } else {
      db.users.push({
        username: u.username,
        password: u.password,
        fullName: u.fullName,
        role: u.role,
        status: u.status,
        createdAt: now,
      });
      db.logs.unshift({
        timestamp: now,
        username: actor.username,
        fullName: actor.fullName,
        action: 'CREATE_USER',
        target: u.username,
        detail: `เพิ่มผู้ใช้ใหม่ (${u.role})`,
      });
    }
    saveDemoDB(db);
    return { ok: true };
  }

  if (action === 'admin_getLogs') {
    return [...db.logs] as AuditLog[];
  }

  throw new Error(`Unknown action: ${action}`);
}
