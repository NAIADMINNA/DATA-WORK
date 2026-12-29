export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'inactive';
export type DocType = 'หนังสือเข้า' | 'หนังสือออก';
export type DocPriority = 'ปกติ' | 'ด่วน' | 'ด่วนมาก' | 'ด่วนที่สุด';

export type DocStatus =
  | 'ลงรับ/ออกจากฝ่าย'
  | 'เสนอกลุ่มงาน/ผช.ผอ.'
  | 'รอ ผอ. ลงนาม/เกษียน'
  | 'ตีกลับแก้ไข'
  | 'เสร็จสิ้น';

export type ComplaintStatus =
  | 'รับเรื่องแล้ว'
  | 'อยู่ระหว่างตรวจสอบ'
  | 'ประสานงานแก้ไข'
  | 'แจ้งผลผู้ร้องแล้ว'
  | 'เสร็จสิ้น';

export type ComplaintChannel =
  | 'มาด้วยตนเอง'
  | 'โทรศัพท์'
  | 'อีเมล'
  | 'หนังสือราชการ'
  | 'ออนไลน์';

export type AuditAction =
  | 'LOGIN'
  | 'CREATE_DOC'
  | 'UPDATE_DOC'
  | 'CREATE_COMPLAINT'
  | 'UPDATE_COMPLAINT'
  | 'CREATE_USER'
  | 'UPDATE_USER';

export type ViewId =
  | 'dashboard'
  | 'reports'
  | 'incoming'
  | 'outgoing'
  | 'complaints'
  | 'users'
  | 'logs';

export interface SessionUser {
  username: string;
  fullName: string;
  role: UserRole;
}

export interface Session {
  token: string;
  user: SessionUser;
}

export interface UserAccount {
  username: string;
  password?: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  type: DocType;
  docNo: string;
  title: string;
  owner: string;
  currentHolder: string;
  priority: DocPriority;
  status: DocStatus;
  revisionCount: number;
  revisionReason: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  note: string;
}

export interface ComplaintItem {
  id: string;
  refNo: string;
  channel: ComplaintChannel;
  reporter: string;
  contact: string;
  category: string;
  detail: string;
  currentHolder: string;
  status: ComplaintStatus;
  assignedDept: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

export interface AuditLog {
  timestamp: string;
  username: string;
  fullName: string;
  action: AuditAction | string;
  target: string;
  detail: string;
}

export interface DemoDB {
  users: UserAccount[];
  documents: DocumentItem[];
  complaints: ComplaintItem[];
  logs: AuditLog[];
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}
