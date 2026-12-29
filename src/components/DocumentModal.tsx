import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Lock, RotateCcw, Save, Unlock, X } from 'lucide-react';
import { HOLDERS, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../constants';
import {
  AuditLog,
  DocPriority,
  DocStatus,
  DocType,
  DocumentItem,
} from '../types';
import { fmtDateTime } from '../utils';

interface DocumentModalProps {
  open: boolean;
  doc: DocumentItem | null;
  defaultType: DocType;
  defaultOwner: string;
  isAdmin: boolean;
  logs: AuditLog[];
  onClose: () => void;
  onSave: (payload: Partial<DocumentItem>) => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  open,
  doc,
  defaultType,
  defaultOwner,
  isAdmin,
  logs,
  onClose,
  onSave,
  onToast,
}) => {
  const [type, setType] = useState<DocType>(defaultType);
  const [docNo, setDocNo] = useState('');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<DocPriority>('ปกติ');
  const [owner, setOwner] = useState(defaultOwner);
  const [currentHolder, setCurrentHolder] = useState('เจ้าหน้าที่สารบรรณ');
  const [status, setStatus] = useState<DocStatus>(STATUS_OPTIONS[0]);
  const [revisionCount, setRevisionCount] = useState<number>(0);
  const [revisionReason, setRevisionReason] = useState('');
  const [note, setNote] = useState('');
  const [masterLocked, setMasterLocked] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (doc) {
      setType(doc.type);
      setDocNo(doc.docNo);
      setTitle(doc.title);
      setPriority(doc.priority);
      setOwner(doc.owner);
      setCurrentHolder(doc.currentHolder);
      setStatus(doc.status);
      setRevisionCount(Number(doc.revisionCount) || 0);
      setRevisionReason(doc.revisionReason || '');
      setNote(doc.note || '');
      setMasterLocked(true);
    } else {
      setType(defaultType);
      setDocNo('');
      setTitle('');
      setPriority('ปกติ');
      setOwner(defaultOwner);
      setCurrentHolder('เจ้าหน้าที่สารบรรณ');
      setStatus(STATUS_OPTIONS[0]);
      setRevisionCount(0);
      setRevisionReason('');
      setNote('');
      setMasterLocked(false);
    }
  }, [open, doc, defaultType, defaultOwner]);

  const relatedLogs = useMemo(() => {
    if (!doc) return [];
    return logs.filter((l) => l.target === doc.docNo);
  }, [doc, logs]);

  if (!open) return null;

  const showRevisionBox = status === 'ตีกลับแก้ไข' || revisionCount > 0;

  const handleUnlock = () => {
    if (!isAdmin) return;
    setMasterLocked(false);
    onToast('info', 'ปลดล็อกข้อมูลหลักสำหรับผู้ดูแลระบบแล้ว');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: doc?.id,
        type: masterLocked && doc ? doc.type : type,
        docNo: masterLocked && doc ? doc.docNo : docNo.trim(),
        title: masterLocked && doc ? doc.title : title.trim(),
        priority: masterLocked && doc ? doc.priority : priority,
        owner: masterLocked && doc ? doc.owner : owner.trim(),
        currentHolder: currentHolder.trim(),
        status,
        revisionCount: Number(revisionCount) || 0,
        revisionReason: revisionReason.trim(),
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const lockedFieldClass = masterLocked
    ? 'bg-stone-100 text-stone-500 cursor-not-allowed'
    : 'bg-white text-[#2c1a0e]';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-2xl bg-white rounded-xl border border-[#ebd7c8] shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#f3e5da] flex items-center justify-between bg-[#fff9f4]">
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              {doc ? `อัปเดตสถานะหนังสือ: ${doc.docNo}` : `เพิ่ม${defaultType}ใหม่`}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="text-[#8a7568] hover:text-[#2c1a0e] p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm">
            {doc && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#fff8f2] border border-[#f2dfd0] rounded-lg px-3.5 py-2.5 text-xs text-[#5c493e]">
                <div className="flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#c2410c] shrink-0" />
                  <span>
                    <strong>ลงทะเบียนเมื่อ:</strong>{' '}
                    {fmtDateTime(doc.createdAt || doc.updatedAt)}
                  </span>
                </div>
                <div className="tabular-nums">
                  <strong>อัปเดตล่าสุด:</strong> {fmtDateTime(doc.updatedAt)} (
                  {doc.updatedBy || '-'})
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ประเภทหนังสือ
                </label>
                <select
                  value={type}
                  disabled={masterLocked}
                  onChange={(e) => setType(e.target.value as DocType)}
                  className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${lockedFieldClass}`}
                >
                  <option value="หนังสือเข้า">หนังสือเข้า</option>
                  <option value="หนังสือออก">หนังสือออก</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  เลขที่หนังสือ <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={masterLocked}
                  value={docNo}
                  onChange={(e) => setDocNo(e.target.value)}
                  placeholder="เช่น ฝก.001/2569"
                  className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${lockedFieldClass}`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#43250f] mb-1">
                เรื่อง <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                disabled={masterLocked}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ระบุชื่อเรื่อง..."
                className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${lockedFieldClass}`}
              />
            </div>

            {doc && masterLocked && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50 border border-stone-200 rounded-lg px-3.5 py-2.5 text-xs text-stone-600">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  <span>
                    ข้อมูลหลักถูกล็อกหลังลงทะเบียนเพื่อความถูกต้อง (อัปเดตได้เฉพาะสถานะ, ผู้ถือ และหมายเหตุ)
                  </span>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleUnlock}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-medium transition whitespace-nowrap"
                  >
                    <Unlock className="w-3 h-3" />
                    <span>ปลดล็อก (Admin)</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ชั้นความเร็ว
                </label>
                <select
                  value={priority}
                  disabled={masterLocked}
                  onChange={(e) => setPriority(e.target.value as DocPriority)}
                  className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${lockedFieldClass}`}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ผู้รับผิดชอบต้นเรื่อง <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={masterLocked}
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="ชื่อผู้รับผิดชอบ"
                  className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${lockedFieldClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ผู้ถือหนังสือปัจจุบัน <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="doc-holder-list"
                  value={currentHolder}
                  onChange={(e) => setCurrentHolder(e.target.value)}
                  placeholder="เลือกหรือระบุผู้ถือ"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
                />
                <datalist id="doc-holder-list">
                  {HOLDERS.map((h) => (
                    <option key={h} value={h} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  สถานะ
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DocStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showRevisionBox && (
              <div className="p-4 rounded-lg bg-rose-50/70 border border-rose-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>บันทึกการตีกลับแก้ไขเอกสาร</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-rose-700 mb-1">
                      ครั้งที่แก้ไข
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={revisionCount}
                      onChange={(e) => setRevisionCount(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-medium text-rose-700 mb-1">
                      สาเหตุที่ต้องแก้ไข
                    </label>
                    <input
                      type="text"
                      value={revisionReason}
                      onChange={(e) => setRevisionReason(e.target.value)}
                      placeholder="เช่น เอกสารแนบไม่ครบ, แก้ตัวเลขหน้า 2"
                      className="w-full px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-rose-400"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#43250f] mb-1">
                หมายเหตุเพิ่มเติม
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="ระบุรายละเอียดเพิ่มเติม (ถ้ามี)..."
                className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
              />
            </div>

            {doc && (
              <div className="pt-3 border-t border-[#f3e5da]">
                <h4 className="text-xs font-heading font-semibold text-[#43250f] mb-2">
                  ประวัติการเปลี่ยนแปลง (Timestamp Log)
                </h4>
                {relatedLogs.length === 0 ? (
                  <div className="text-xs text-[#8a7568] py-1">
                    ยังไม่มีประวัติการปรับเปลี่ยนเพิ่มเติม
                  </div>
                ) : (
                  <div className="max-h-36 overflow-y-auto divide-y divide-[#f5e8de] pr-1 text-xs">
                    {relatedLogs.map((l, idx) => (
                      <div key={`${l.timestamp}-${idx}`} className="py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#2c1a0e]">
                            {l.fullName}
                          </span>
                          <span className="text-[11px] text-[#8a7568] font-mono tabular-nums whitespace-nowrap">
                            {fmtDateTime(l.timestamp)}
                          </span>
                        </div>
                        <div className="text-[#5c493e] mt-0.5">{l.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[#f3e5da]">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#e5d2c4] text-[#5c493e] text-xs font-medium hover:bg-[#fff6ef] whitespace-nowrap"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
