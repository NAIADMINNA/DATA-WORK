import React, { useEffect, useState } from 'react';
import { Clock, Save, Share2, X } from 'lucide-react';
import {
  COMPLAINT_CHANNELS,
  COMPLAINT_STATUS_OPTIONS,
  HOLDERS,
  SUGGESTED_DEPTS,
} from '../constants';
import {
  ComplaintChannel,
  ComplaintItem,
  ComplaintStatus,
} from '../types';
import { fmtDateTime } from '../utils';

interface ComplaintModalProps {
  open: boolean;
  complaint: ComplaintItem | null;
  nextRefNo: string;
  onClose: () => void;
  onSave: (payload: Partial<ComplaintItem>) => Promise<void>;
}

export const ComplaintModal: React.FC<ComplaintModalProps> = ({
  open,
  complaint,
  nextRefNo,
  onClose,
  onSave,
}) => {
  const [refNo, setRefNo] = useState('');
  const [channel, setChannel] = useState<ComplaintChannel>('มาด้วยตนเอง');
  const [reporter, setReporter] = useState('');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState('');
  const [currentHolder, setCurrentHolder] = useState('เจ้าหน้าที่สารบรรณ');
  const [status, setStatus] = useState<ComplaintStatus>(
    COMPLAINT_STATUS_OPTIONS[0]
  );
  const [assignedDept, setAssignedDept] = useState('');
  const [detail, setDetail] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (complaint) {
      setRefNo(complaint.refNo);
      setChannel(complaint.channel);
      setReporter(complaint.reporter);
      setContact(complaint.contact || '');
      setCategory(complaint.category || '');
      setCurrentHolder(complaint.currentHolder);
      setStatus(complaint.status);
      setAssignedDept(complaint.assignedDept || '');
      setDetail(complaint.detail);
    } else {
      setRefNo(nextRefNo);
      setChannel('มาด้วยตนเอง');
      setReporter('');
      setContact('');
      setCategory('');
      setCurrentHolder('เจ้าหน้าที่สารบรรณ');
      setStatus(COMPLAINT_STATUS_OPTIONS[0]);
      setAssignedDept('');
      setDetail('');
    }
  }, [open, complaint, nextRefNo]);

  if (!open) return null;

  const showDeptBox = status === 'ประสานงานแก้ไข';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        id: complaint?.id,
        refNo: refNo.trim(),
        channel,
        reporter: reporter.trim(),
        contact: contact.trim(),
        category: category.trim(),
        currentHolder: currentHolder.trim(),
        status,
        assignedDept: assignedDept.trim(),
        detail: detail.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-2xl bg-white rounded-xl border border-[#ebd7c8] shadow-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-rose-100 flex items-center justify-between bg-rose-50/60">
            <h3 className="text-sm font-heading font-semibold text-rose-900">
              {complaint
                ? `แก้ไขเรื่องร้องเรียน: ${complaint.refNo}`
                : 'รับเรื่องร้องเรียน / ร้องทุกข์ใหม่'}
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
            {complaint && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-rose-50/50 border border-rose-200 rounded-lg px-3.5 py-2.5 text-xs text-rose-900">
                <div className="flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>
                    <strong>รับเรื่องเมื่อ:</strong>{' '}
                    {fmtDateTime(complaint.createdAt || complaint.updatedAt)}
                  </span>
                </div>
                <div className="tabular-nums">
                  <strong>อัปเดตล่าสุด:</strong>{' '}
                  {fmtDateTime(complaint.updatedAt)} ({complaint.updatedBy || '-'})
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  เลขที่รับเรื่อง <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ช่องทางรับเรื่อง
                </label>
                <select
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as ComplaintChannel)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                >
                  {COMPLAINT_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ชื่อผู้ร้อง / หน่วยงาน <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={reporter}
                  onChange={(e) => setReporter(e.target.value)}
                  placeholder="ระบุชื่อผู้ร้องเรียน"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ช่องทางติดต่อกลับ
                </label>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="เบอร์โทรศัพท์ หรืออีเมล"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ประเภทเรื่อง
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="เช่น การให้บริการ, พื้นที่"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1">
                  ผู้ถือเรื่องปัจจุบัน <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="comp-holder-list"
                  value={currentHolder}
                  onChange={(e) => setCurrentHolder(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                />
                <datalist id="comp-holder-list">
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
                  onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
                >
                  {COMPLAINT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showDeptBox && (
              <div className="p-4 rounded-lg bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <Share2 className="w-3.5 h-3.5" />
                  <span>
                    ระบุฝ่าย/หน่วยงานที่มอบหมายประสานงานแก้ไข{' '}
                    <span className="text-rose-600">*</span>
                  </span>
                </label>
                <input
                  type="text"
                  required
                  list="comp-dept-list"
                  value={assignedDept}
                  onChange={(e) => setAssignedDept(e.target.value)}
                  placeholder="เช่น ฝ่ายโยธา, ฝ่ายการคลัง, ฝ่ายไอที"
                  className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <datalist id="comp-dept-list">
                  {SUGGESTED_DEPTS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#43250f] mb-1">
                รายละเอียดเรื่องร้องเรียน <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="ระบุรายละเอียดข้อเท็จจริงหรือความต้องการของผู้ร้อง..."
                className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-rose-400/40"
              />
            </div>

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
                className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'กำลังบันทึก...' : 'บันทึกเรื่องร้องเรียน'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
