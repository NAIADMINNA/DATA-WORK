import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, X } from 'lucide-react';
import {
  COMPLAINT_CHANNELS,
  COMPLAINT_STATUS_OPTIONS,
  COMPLAINT_STATUS_SELECT_STYLE,
  HOLDERS,
  SUGGESTED_DEPTS,
} from '../constants';
import { ComplaintItem } from '../types';
import { downloadCSV, fmtDateTime } from '../utils';

interface ComplaintsViewProps {
  complaints: ComplaintItem[];
  onQuickUpdate: (
    comp: ComplaintItem,
    patch: Partial<ComplaintItem>
  ) => Promise<void>;
  onOpenModal: (id?: string) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ComplaintsView: React.FC<ComplaintsViewProps> = ({
  complaints,
  onQuickUpdate,
  onOpenModal,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');

  // Inline department prompt when switching status to ประสานงานแก้ไข
  const [deptPromptComp, setDeptPromptComp] = useState<ComplaintItem | null>(
    null
  );
  const [deptInput, setDeptInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchQ =
        !q ||
        [
          c.refNo,
          c.reporter,
          c.contact,
          c.category,
          c.detail,
          c.currentHolder,
          c.assignedDept,
        ].some((v) => String(v || '').toLowerCase().includes(q));
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchChannel =
        channelFilter === 'all' || c.channel === channelFilter;
      return matchQ && matchStatus && matchChannel;
    });
  }, [complaints, search, statusFilter, channelFilter]);

  const handleStatusChange = (comp: ComplaintItem, nextStatus: string) => {
    if (comp.status === nextStatus) return;
    if (nextStatus === 'ประสานงานแก้ไข') {
      setDeptPromptComp(comp);
      setDeptInput(comp.assignedDept || '');
      return;
    }
    onQuickUpdate(comp, {
      status: nextStatus as ComplaintItem['status'],
    });
  };

  const handleConfirmDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptPromptComp) return;
    const comp = deptPromptComp;
    const dept = deptInput.trim();
    setDeptPromptComp(null);
    await onQuickUpdate(comp, {
      status: 'ประสานงานแก้ไข',
      assignedDept: dept,
    });
  };

  const handleExportCSV = () => {
    const headers = [
      'เลขที่รับเรื่อง',
      'ช่องทาง',
      'ผู้ร้อง',
      'ติดต่อกลับ',
      'ประเภท',
      'รายละเอียด',
      'ผู้ถือเรื่องปัจจุบัน',
      'สถานะ',
      'ฝ่ายที่ประสานงาน',
      'รับเรื่องเมื่อ',
      'อัปเดตล่าสุด',
      'โดย',
    ];
    const rows = complaints.map((c) => [
      c.refNo,
      c.channel,
      c.reporter,
      c.contact || '',
      c.category || '',
      c.detail,
      c.currentHolder,
      c.status,
      c.assignedDept || '',
      fmtDateTime(c.createdAt || c.updatedAt),
      fmtDateTime(c.updatedAt),
      c.updatedBy || '',
    ]);
    downloadCSV(
      `เรื่องร้องเรียน_${new Date().toISOString().slice(0, 10)}.csv`,
      headers,
      rows
    );
    onToast('success', 'ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-xl border border-[#eedbd0] p-4 flex flex-col xl:flex-row gap-3 xl:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#8a7568] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาเลขที่รับเรื่อง, ผู้ร้อง, ประเภท, ฝ่ายที่มอบหมาย..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#e5d2c4] text-xs text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="กรองตามสถานะ"
            className="px-3 py-2 rounded-lg border border-[#e5d2c4] text-xs bg-white text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
          >
            <option value="all">ทุกสถานะ</option>
            {COMPLAINT_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="กรองตามช่องทาง"
            className="px-3 py-2 rounded-lg border border-[#e5d2c4] text-xs bg-white text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
          >
            <option value="all">ทุกช่องทาง</option>
            {COMPLAINT_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] hover:bg-[#fff6ef] text-[#43250f] text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-emerald-700" />
            <span>ส่งออก CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenModal()}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>รับเรื่องร้องเรียนใหม่</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[1120px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-32">เลขที่รับเรื่อง</th>
                <th className="py-3 px-4 font-semibold w-28">ช่องทาง</th>
                <th className="py-3 px-4 font-semibold w-44">ผู้ร้อง / ติดต่อกลับ</th>
                <th className="py-3 px-4 font-semibold">ประเภท / รายละเอียด</th>
                <th className="py-3 px-4 font-semibold w-44">ผู้ถือเรื่องปัจจุบัน</th>
                <th className="py-3 px-4 font-semibold w-52">สถานะ / ฝ่ายที่ประสานงาน</th>
                <th className="py-3 px-4 font-semibold w-44">อัปเดตล่าสุด</th>
                <th className="py-3 px-4 font-semibold w-20 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-12 text-center text-xs text-[#8a7568]"
                  >
                    <div>ไม่พบรายการร้องเรียนตามเงื่อนไขที่ค้นหา</div>
                    <button
                      type="button"
                      onClick={() => onOpenModal()}
                      className="mt-3 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>รับเรื่องร้องเรียนใหม่</span>
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const holderOptions = Array.from(
                    new Set([...HOLDERS, c.currentHolder].filter(Boolean))
                  );
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-[#fff8f2] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#2c1a0e] whitespace-nowrap">
                        {c.refNo}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5c493e] whitespace-nowrap">
                        {c.channel}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#2c1a0e]">
                          {c.reporter}
                        </div>
                        <div className="text-[11px] text-[#7c6a60] font-mono tabular-nums">
                          {c.contact || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[11px] font-semibold text-rose-700">
                          {c.category || 'ทั่วไป'}
                        </div>
                        <div className="text-[#3b291e] leading-snug mt-0.5">
                          {c.detail}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.currentHolder}
                          onChange={(e) =>
                            onQuickUpdate(c, { currentHolder: e.target.value })
                          }
                          aria-label={`เปลี่ยนผู้ถือเรื่อง ${c.refNo}`}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 text-indigo-900 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        >
                          {holderOptions.map((h) => (
                            <option key={h} value={h}>
                              {h}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={c.status}
                          onChange={(e) => handleStatusChange(c, e.target.value)}
                          aria-label={`เปลี่ยนสถานะ ${c.refNo}`}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ea580c]/40 ${
                            COMPLAINT_STATUS_SELECT_STYLE[c.status] || ''
                          }`}
                        >
                          {COMPLAINT_STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {c.assignedDept && (
                          <div className="mt-1 text-[11px] text-amber-800 font-medium">
                            มอบหมาย: {c.assignedDept}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-[#3b291e] tabular-nums">
                          {fmtDateTime(c.updatedAt)}
                        </div>
                        <div className="text-[11px] text-[#8a7568]">
                          โดย {c.updatedBy || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenModal(c.id)}
                          title="แก้ไข / ดูรายละเอียด"
                          className="p-2 rounded-lg border border-[#e5d2c4] bg-white hover:bg-rose-50 hover:text-rose-700 text-[#5c493e] transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inline Assign Department Modal */}
      {deptPromptComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setDeptPromptComp(null)}
          />
          <div className="relative w-full max-w-md bg-white rounded-xl border border-[#ebd7c8] shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#f3e5da] flex items-center justify-between bg-[#fff9f4]">
              <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
                ระบุฝ่ายที่รับมอบหมายประสานงานแก้ไข
              </h3>
              <button
                type="button"
                onClick={() => setDeptPromptComp(null)}
                className="text-[#8a7568] hover:text-[#2c1a0e] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmDept} className="p-5 space-y-4">
              <div className="text-xs text-[#6b5a50]">
                เรื่อง <strong className="font-mono text-[#2c1a0e]">{deptPromptComp.refNo}</strong> ·{' '}
                {deptPromptComp.reporter}
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#43250f] mb-1.5">
                  ฝ่าย/หน่วยงานที่รับมอบหมาย <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  list="inline-dept-list"
                  value={deptInput}
                  onChange={(e) => setDeptInput(e.target.value)}
                  placeholder="เช่น ฝ่ายโยธา, ฝ่ายการคลัง, ฝ่ายไอที"
                  className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
                />
                <datalist id="inline-dept-list">
                  {SUGGESTED_DEPTS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#f3e5da]">
                <button
                  type="button"
                  onClick={() => setDeptPromptComp(null)}
                  className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] text-xs font-medium text-[#5c493e] hover:bg-[#fff6ef]"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium"
                >
                  บันทึกสถานะ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
