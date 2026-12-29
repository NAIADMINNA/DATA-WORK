import React, { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import {
  DOC_STATUS_SELECT_STYLE,
  HOLDERS,
  PRIORITY_OPTIONS,
  PRIORITY_TEXT_STYLE,
  STATUS_OPTIONS,
} from '../constants';
import { DocType, DocumentItem } from '../types';
import { daysElapsed, downloadCSV, fmtDateTime, isOverdue } from '../utils';

interface DocumentsViewProps {
  docType: DocType;
  documents: DocumentItem[];
  onQuickUpdate: (
    doc: DocumentItem,
    field: 'currentHolder' | 'status',
    value: string
  ) => Promise<void>;
  onOpenModal: (id?: string) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  docType,
  documents,
  onQuickUpdate,
  onOpenModal,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [onlyOverdue, setOnlyOverdue] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (d.type !== docType) return false;
      const matchQ =
        !q ||
        [d.docNo, d.title, d.owner, d.currentHolder, d.note, d.revisionReason].some(
          (v) => String(v || '').toLowerCase().includes(q)
        );
      const matchStatus = statusFilter === 'all' || d.status === statusFilter;
      const matchPriority =
        priorityFilter === 'all' || d.priority === priorityFilter;
      const matchOverdue = !onlyOverdue || isOverdue(d);
      return matchQ && matchStatus && matchPriority && matchOverdue;
    });
  }, [documents, docType, search, statusFilter, priorityFilter, onlyOverdue]);

  const handleExportCSV = () => {
    const list = documents.filter((d) => d.type === docType);
    const headers = [
      'ประเภท',
      'เลขที่หนังสือ',
      'เรื่อง',
      'ชั้นความเร็ว',
      'ครั้งที่แก้ไข',
      'สาเหตุที่แก้ไข',
      'ผู้รับผิดชอบ',
      'ผู้ถือหนังสือปัจจุบัน',
      'สถานะ',
      'จำนวนวันค้าง',
      'ลงทะเบียนเมื่อ',
      'อัปเดตล่าสุด',
      'โดย',
      'หมายเหตุ',
    ];
    const rows = list.map((d) => [
      d.type,
      d.docNo,
      d.title,
      d.priority,
      d.revisionCount || 0,
      d.revisionReason || '',
      d.owner,
      d.currentHolder,
      d.status,
      d.status === 'เสร็จสิ้น' ? 0 : daysElapsed(d.updatedAt),
      fmtDateTime(d.createdAt || d.updatedAt),
      fmtDateTime(d.updatedAt),
      d.updatedBy || '',
      d.note || '',
    ]);
    downloadCSV(
      `${docType}_${new Date().toISOString().slice(0, 10)}.csv`,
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
              placeholder="ค้นหาเลขที่, เรื่อง, ผู้ถือ, ผู้รับผิดชอบ..."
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
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="กรองตามชั้นความเร็ว"
            className="px-3 py-2 rounded-lg border border-[#e5d2c4] text-xs bg-white text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
          >
            <option value="all">ทุกชั้นความเร็ว</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50/70 text-rose-700 text-xs font-medium cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyOverdue}
              onChange={(e) => setOnlyOverdue(e.target.checked)}
              className="accent-rose-600"
            />
            <span>เฉพาะเกิน 3 วัน</span>
          </label>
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
            className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>
              {docType === 'หนังสือเข้า' ? 'ลงรับหนังสือเข้า' : 'ออกหนังสือส่งใหม่'}
            </span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[1180px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-36">เลขที่หนังสือ</th>
                <th className="py-3 px-4 font-semibold">เรื่อง / สาเหตุที่แก้ไข</th>
                <th className="py-3 px-4 font-semibold w-24">ความเร็ว</th>
                <th className="py-3 px-4 font-semibold w-24 text-right">แก้ไขครั้งที่</th>
                <th className="py-3 px-4 font-semibold w-32">ผู้รับผิดชอบ</th>
                <th className="py-3 px-4 font-semibold w-44">ผู้ถือหนังสือปัจจุบัน</th>
                <th className="py-3 px-4 font-semibold w-48">สถานะ (เปลี่ยนได้ทันที)</th>
                <th className="py-3 px-4 font-semibold w-44">อัปเดตล่าสุด</th>
                <th className="py-3 px-4 font-semibold w-28 text-right">ระยะเวลาค้าง</th>
                <th className="py-3 px-4 font-semibold w-20 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-12 text-center text-xs text-[#8a7568]"
                  >
                    <div>ไม่พบรายการ{docType}ตามเงื่อนไขที่ค้นหา</div>
                    <button
                      type="button"
                      onClick={() => onOpenModal()}
                      className="mt-3 px-3.5 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {docType === 'หนังสือเข้า'
                          ? 'ลงรับหนังสือเข้าฉบับแรก'
                          : 'ออกหนังสือส่งฉบับแรก'}
                      </span>
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((d) => {
                  const over = isOverdue(d);
                  const days = daysElapsed(d.updatedAt);
                  const revCount = Number(d.revisionCount) || 0;
                  const holderOptions = Array.from(
                    new Set([...HOLDERS, d.currentHolder].filter(Boolean))
                  );

                  return (
                    <tr
                      key={d.id}
                      className={`hover:bg-[#fff8f2] transition-colors ${
                        over ? 'bg-rose-50/35' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#2c1a0e] whitespace-nowrap">
                        {d.docNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#2c1a0e]">
                          {d.title}
                        </div>
                        {d.revisionReason && (
                          <div className="text-[11px] text-rose-700 mt-0.5">
                            สาเหตุแก้ไข: {d.revisionReason}
                          </div>
                        )}
                        {d.note && (
                          <div className="text-[11px] text-[#7c6a60] mt-0.5">
                            หมายเหตุ: {d.note}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={PRIORITY_TEXT_STYLE[d.priority] || ''}>
                          {d.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        {revCount > 0 ? (
                          <span className="font-semibold text-rose-700">
                            {revCount} ครั้ง
                          </span>
                        ) : (
                          <span className="text-stone-400">-</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#5c493e]">
                        {d.owner}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={d.currentHolder}
                          onChange={(e) =>
                            onQuickUpdate(d, 'currentHolder', e.target.value)
                          }
                          aria-label={`เปลี่ยนผู้ถือหนังสือ ${d.docNo}`}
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
                          value={d.status}
                          onChange={(e) =>
                            onQuickUpdate(d, 'status', e.target.value)
                          }
                          aria-label={`เปลี่ยนสถานะหนังสือ ${d.docNo}`}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#ea580c]/40 ${
                            DOC_STATUS_SELECT_STYLE[d.status] || ''
                          }`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-mono text-[#3b291e] tabular-nums">
                          {fmtDateTime(d.updatedAt)}
                        </div>
                        <div className="text-[11px] text-[#8a7568]">
                          โดย {d.updatedBy || '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        {d.status === 'เสร็จสิ้น' ? (
                          <span className="text-emerald-700 font-semibold">
                            เสร็จสิ้น
                          </span>
                        ) : over ? (
                          <span className="text-rose-700 font-bold">
                            ค้าง {days} วัน
                          </span>
                        ) : (
                          <span className="text-[#5c493e]">{days} วัน</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onOpenModal(d.id)}
                          title="แก้ไข / ดูประวัติ"
                          className="p-2 rounded-lg border border-[#e5d2c4] bg-white hover:bg-[#fff2e8] hover:text-[#c2410c] text-[#5c493e] transition"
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
    </div>
  );
};
