import {
  ComplaintChannel,
  ComplaintStatus,
  DocPriority,
  DocStatus,
} from './types';

export const GAS_URL_KEY = 'esaraban_gas_url';
export const SESSION_KEY = 'esaraban_session';
export const DEMO_DB_KEY = 'esaraban_demo_db_v1';

export const STATUS_OPTIONS: DocStatus[] = [
  'ลงรับ/ออกจากฝ่าย',
  'เสนอกลุ่มงาน/ผช.ผอ.',
  'รอ ผอ. ลงนาม/เกษียน',
  'ตีกลับแก้ไข',
  'เสร็จสิ้น',
];

export const PRIORITY_OPTIONS: DocPriority[] = [
  'ปกติ',
  'ด่วน',
  'ด่วนมาก',
  'ด่วนที่สุด',
];

export const COMPLAINT_STATUS_OPTIONS: ComplaintStatus[] = [
  'รับเรื่องแล้ว',
  'อยู่ระหว่างตรวจสอบ',
  'ประสานงานแก้ไข',
  'แจ้งผลผู้ร้องแล้ว',
  'เสร็จสิ้น',
];

export const COMPLAINT_CHANNELS: ComplaintChannel[] = [
  'มาด้วยตนเอง',
  'โทรศัพท์',
  'อีเมล',
  'หนังสือราชการ',
  'ออนไลน์',
];

export const HOLDERS: string[] = [
  'เจ้าหน้าที่สารบรรณ',
  'หัวหน้าฝ่าย',
  'กลุ่มงาน/ผช.ผอ.',
  'หน้าห้อง ผอ.',
  'ผู้รับผิดชอบเรื่อง',
];

export const SUGGESTED_DEPTS: string[] = [
  'ฝ่ายบริหารทั่วไป',
  'ฝ่ายการคลังและพัสดุ',
  'ฝ่ายโยธาและซ่อมบำรุง',
  'ฝ่ายเทคโนโลยีสารสนเทศ',
  'ฝ่ายบริการประชาชน',
];

export const AUDIT_ACTIONS: string[] = [
  'LOGIN',
  'CREATE_DOC',
  'UPDATE_DOC',
  'CREATE_COMPLAINT',
  'UPDATE_COMPLAINT',
  'CREATE_USER',
  'UPDATE_USER',
];

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export const DOC_STATUS_SELECT_STYLE: Record<string, string> = {
  'ลงรับ/ออกจากฝ่าย': 'border-stone-300 bg-stone-50 text-stone-700',
  'เสนอกลุ่มงาน/ผช.ผอ.': 'border-indigo-200 bg-indigo-50/70 text-indigo-800',
  'รอ ผอ. ลงนาม/เกษียน': 'border-amber-300 bg-amber-50 text-amber-800',
  'ตีกลับแก้ไข': 'border-rose-300 bg-rose-50 text-rose-700',
  'เสร็จสิ้น': 'border-emerald-300 bg-emerald-50 text-emerald-800',
};

export const COMPLAINT_STATUS_SELECT_STYLE: Record<string, string> = {
  'รับเรื่องแล้ว': 'border-stone-300 bg-stone-50 text-stone-700',
  'อยู่ระหว่างตรวจสอบ': 'border-indigo-200 bg-indigo-50/70 text-indigo-800',
  'ประสานงานแก้ไข': 'border-amber-300 bg-amber-50 text-amber-800',
  'แจ้งผลผู้ร้องแล้ว': 'border-sky-200 bg-sky-50 text-sky-800',
  'เสร็จสิ้น': 'border-emerald-300 bg-emerald-50 text-emerald-800',
};

export const PRIORITY_TEXT_STYLE: Record<string, string> = {
  'ปกติ': 'text-stone-600',
  'ด่วน': 'text-sky-700 font-semibold',
  'ด่วนมาก': 'text-orange-700 font-semibold',
  'ด่วนที่สุด': 'text-rose-700 font-bold',
};

export const ACTION_TEXT_STYLE: Record<string, string> = {
  LOGIN: 'text-sky-700',
  CREATE_DOC: 'text-emerald-700',
  UPDATE_DOC: 'text-amber-700',
  CREATE_COMPLAINT: 'text-rose-700',
  UPDATE_COMPLAINT: 'text-orange-700',
  CREATE_USER: 'text-indigo-700',
  UPDATE_USER: 'text-purple-700',
};
