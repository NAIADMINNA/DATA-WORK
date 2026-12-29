import React, { useMemo, useState } from 'react';
import { Calendar, Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { THAI_MONTHS, THAI_MONTHS_SHORT } from '../constants';
import { ComplaintItem, DocumentItem } from '../types';
import {
  downloadCSV,
  fmtDateTime,
  getPeriodLabel,
  getPeriodMonthIndices,
} from '../utils';

interface ReportsViewProps {
  documents: DocumentItem[];
  complaints: ComplaintItem[];
  currentUserFullName: string;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  documents,
  complaints,
  currentUserFullName,
  onToast,
}) => {
  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear, currentYear - 1]);
    documents.forEach((d) => {
      const dt = new Date(d.createdAt || d.updatedAt);
      if (!Number.isNaN(dt.getTime())) years.add(dt.getFullYear());
    });
    complaints.forEach((c) => {
      const dt = new Date(c.createdAt || c.updatedAt);
      if (!Number.isNaN(dt.getTime())) years.add(dt.getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [documents, complaints, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');

  const reportData = useMemo(() => {
    const allowedMonths = getPeriodMonthIndices(selectedPeriod);
    const stats = THAI_MONTHS.map((name, idx) => ({
      monthIdx: idx,
      name,
      shortName: THAI_MONTHS_SHORT[idx],
      incoming: 0,
      outgoing: 0,
      complaints: 0,
      revisions: 0,
      done: 0,
      total: 0,
    })).filter((m) => allowedMonths.includes(m.monthIdx));

    const findMonth = (idx: number) => stats.find((m) => m.monthIdx === idx);

    const docsInPeriod: DocumentItem[] = [];
    documents.forEach((d) => {
      const dt = new Date(d.createdAt || d.updatedAt);
      if (Number.isNaN(dt.getTime()) || dt.getFullYear() !== selectedYear) return;
      const m = findMonth(dt.getMonth());
      if (!m) return;
      docsInPeriod.push(d);
      if (d.type === 'หนังสือเข้า') m.incoming++;
      else if (d.type === 'หนังสือออก') m.outgoing++;
      m.revisions += Number(d.revisionCount) || 0;
      if (d.status === 'เสร็จสิ้น') m.done++;
      m.total++;
    });

    const compsInPeriod: ComplaintItem[] = [];
    complaints.forEach((c) => {
      const dt = new Date(c.createdAt || c.updatedAt);
      if (Number.isNaN(dt.getTime()) || dt.getFullYear() !== selectedYear) return;
      const m = findMonth(dt.getMonth());
      if (!m) return;
      compsInPeriod.push(c);
      m.complaints++;
      if (c.status === 'เสร็จสิ้น') m.done++;
      m.total++;
    });

    const sumIn = stats.reduce((s, r) => s + r.incoming, 0);
    const sumOut = stats.reduce((s, r) => s + r.outgoing, 0);
    const sumComp = stats.reduce((s, r) => s + r.complaints, 0);
    const sumRev = stats.reduce((s, r) => s + r.revisions, 0);
    const sumDone = stats.reduce((s, r) => s + r.done, 0);
    const sumAll = stats.reduce((s, r) => s + r.total, 0);
    const rate = sumAll > 0 ? Math.round((sumDone / sumAll) * 100) : 0;

    // Breakdown by Owner
    const ownerMap: Record<
      string,
      { name: string; total: number; done: number; pending: number }
    > = {};
    docsInPeriod.forEach((d) => {
      const k = d.owner || 'ไม่ระบุ';
      if (!ownerMap[k]) ownerMap[k] = { name: k, total: 0, done: 0, pending: 0 };
      ownerMap[k].total++;
      if (d.status === 'เสร็จสิ้น') ownerMap[k].done++;
      else ownerMap[k].pending++;
    });
    const ownerRows = Object.values(ownerMap).sort((a, b) => b.total - a.total);

    // Breakdown by Assigned Dept
    const deptMap: Record<
      string,
      { name: string; total: number; done: number; pending: number }
    > = {};
    compsInPeriod.forEach((c) => {
      const k = c.assignedDept || 'ยังไม่ระบุฝ่าย/ดำเนินการในฝ่าย';
      if (!deptMap[k]) deptMap[k] = { name: k, total: 0, done: 0, pending: 0 };
      deptMap[k].total++;
      if (c.status === 'เสร็จสิ้น') deptMap[k].done++;
      else deptMap[k].pending++;
    });
    const deptRows = Object.values(deptMap).sort((a, b) => b.total - a.total);

    // Revision Reasons
    const reasonMap: Record<string, number> = {};
    docsInPeriod.forEach((d) => {
      if (d.revisionReason && d.revisionReason.trim()) {
        const r = d.revisionReason.trim();
        reasonMap[r] = (reasonMap[r] || 0) + (Number(d.revisionCount) || 1);
      }
    });
    const reasonRows = Object.entries(reasonMap).sort((a, b) => b[1] - a[1]);

    const chartRows = stats.map((r) => ({
      name: r.shortName,
      หนังสือเข้า: r.incoming,
      หนังสือออก: r.outgoing,
      เรื่องร้องเรียน: r.complaints,
    }));

    return {
      stats,
      sumIn,
      sumOut,
      sumComp,
      sumRev,
      sumDone,
      sumAll,
      rate,
      ownerRows,
      deptRows,
      reasonRows,
      chartRows,
      periodLabel: getPeriodLabel(selectedPeriod, selectedYear),
    };
  }, [documents, complaints, selectedYear, selectedPeriod]);

  const handleExportCSV = () => {
    const headers = [
      'เดือน',
      'หนังสือเข้า (ฉบับ)',
      'หนังสือออก (ฉบับ)',
      'เรื่องร้องเรียน (เรื่อง)',
      'ตีกลับแก้ไข (ครั้ง)',
      'เสร็จสิ้น (รายการ)',
      'รวมทั้งหมด',
      '% สำเร็จ',
    ];
    const rows = reportData.stats.map((r) => [
      r.name,
      r.incoming,
      r.outgoing,
      r.complaints,
      r.revisions,
      r.done,
      r.total,
      r.total > 0 ? `${Math.round((r.done / r.total) * 100)}%` : '-',
    ]);
    downloadCSV(
      `รายงานสถิติ_${selectedYear + 543}_${selectedPeriod}.csv`,
      headers,
      rows
    );
    onToast('success', 'ส่งออกรายงาน CSV เรียบร้อยแล้ว');
  };

  return (
    <div className="space-y-6">
      {/* Print-Only Official Header */}
      <div className="hidden print-only text-center border-b-2 border-slate-800 pb-4 mb-4">
        <h2 className="text-xl font-heading font-bold text-slate-900">
          รายงานสรุปผลการดำเนินงานสารบรรณและเรื่องร้องเรียน
        </h2>
        <p className="text-sm text-slate-700 mt-1">{reportData.periodLabel}</p>
        <p className="text-xs text-slate-500 mt-1">
          ออกรายงานเมื่อ: {fmtDateTime(new Date().toISOString())} · โดย:{' '}
          {currentUserFullName || '-'}
        </p>
      </div>

      {/* Toolbar */}
      <div className="no-print bg-white rounded-xl border border-[#eedbd0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#c2410c]" />
            <label
              htmlFor="report-year"
              className="text-xs font-semibold text-[#43250f]"
            >
              ปี พ.ศ.:
            </label>
            <select
              id="report-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-[#e5d2c4] text-xs bg-white font-medium text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  พ.ศ. {y + 543}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="report-period"
              className="text-xs font-semibold text-[#43250f]"
            >
              ช่วงเวลา:
            </label>
            <select
              id="report-period"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#e5d2c4] text-xs bg-white font-medium text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
            >
              <option value="all">ทั้งปี (ม.ค. - ธ.ค.)</option>
              <option value="q1">ไตรมาส 1 (ม.ค. - มี.ค.)</option>
              <option value="q2">ไตรมาส 2 (เม.ย. - มิ.ย.)</option>
              <option value="q3">ไตรมาส 3 (ก.ค. - ก.ย.)</option>
              <option value="q4">ไตรมาส 4 (ต.ค. - ธ.ค.)</option>
              {THAI_MONTHS.map((m, idx) => (
                <option key={m} value={`m${idx}`}>
                  เดือน{m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-lg bg-[#2c1a0e] hover:bg-[#43250f] text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>พิมพ์รายงาน / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] hover:bg-[#fff6ef] text-[#43250f] text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-emerald-700" />
            <span>ส่งออก CSV</span>
          </button>
        </div>
      </div>

      {/* 5 Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 print-break-inside-avoid">
        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="text-xs font-semibold text-sky-700">หนังสือเข้า</div>
          <div className="text-2xl font-heading font-bold text-[#2c1a0e] tabular-nums mt-2">
            {reportData.sumIn}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="text-xs font-semibold text-amber-700">หนังสือออก</div>
          <div className="text-2xl font-heading font-bold text-[#2c1a0e] tabular-nums mt-2">
            {reportData.sumOut}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="text-xs font-semibold text-rose-700">เรื่องร้องเรียน</div>
          <div className="text-2xl font-heading font-bold text-[#2c1a0e] tabular-nums mt-2">
            {reportData.sumComp}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="text-xs font-semibold text-[#c2410c]">ตีกลับแก้ไข</div>
          <div className="text-2xl font-heading font-bold text-[#c2410c] tabular-nums mt-2">
            {reportData.sumRev}
          </div>
        </div>
        <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 p-4 col-span-2 lg:col-span-1">
          <div className="text-xs font-semibold text-emerald-700">
            อัตราความสำเร็จ
          </div>
          <div className="text-2xl font-heading font-bold text-emerald-700 tabular-nums mt-2">
            {reportData.rate}%
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-[#eedbd0] p-5 print-break-inside-avoid">
        <h3 className="text-sm font-heading font-semibold text-[#2c1a0e] mb-4">
          แนวโน้มปริมาณงานตามช่วงเวลา ({reportData.periodLabel})
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={reportData.chartRows}
              margin={{ top: 8, right: 16, left: -16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f2e4d8" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5c493e' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5c493e' }} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#eedbd0' }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="หนังสือเข้า" fill="#ea580c" radius={[4, 4, 0, 0]} />
              <Bar dataKey="หนังสือออก" fill="#d4a359" radius={[4, 4, 0, 0]} />
              <Bar dataKey="เรื่องร้องเรียน" fill="#dc2626" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 1. Monthly Table */}
      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 border-b border-[#f3e5da] flex items-center justify-between bg-[#fff9f4]">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
            1. ตารางสรุปสถิติแยกตามเดือน
          </h3>
          <span className="text-xs text-[#6b5a50] font-medium">
            {reportData.periodLabel}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[760px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-36">เดือน</th>
                <th className="py-3 px-4 font-semibold text-right text-sky-700">หนังสือเข้า</th>
                <th className="py-3 px-4 font-semibold text-right text-amber-700">หนังสือออก</th>
                <th className="py-3 px-4 font-semibold text-right text-rose-700">เรื่องร้องเรียน</th>
                <th className="py-3 px-4 font-semibold text-right text-[#c2410c]">ตีกลับแก้ไข (ครั้ง)</th>
                <th className="py-3 px-4 font-semibold text-right text-emerald-700">เสร็จสิ้น</th>
                <th className="py-3 px-4 font-semibold text-right">รวมทั้งหมด</th>
                <th className="py-3 px-4 font-semibold text-right text-emerald-700">% สำเร็จ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {reportData.stats.map((r) => {
                const mRate =
                  r.total > 0 ? Math.round((r.done / r.total) * 100) : 0;
                return (
                  <tr
                    key={r.monthIdx}
                    className={r.total === 0 ? 'text-[#a3948a]' : 'text-[#2c1a0e]'}
                  >
                    <td className="py-2.5 px-4 font-semibold">{r.name}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.incoming}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.outgoing}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.complaints}</td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums ${
                        r.revisions > 0 ? 'text-[#c2410c] font-semibold' : ''
                      }`}
                    >
                      {r.revisions}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {r.done}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                      {r.total}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                        r.total === 0
                          ? 'text-stone-300'
                          : mRate >= 80
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {r.total === 0 ? '-' : `${mRate}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-[#fff9f4] font-bold text-[#2c1a0e] border-t-2 border-[#e5d2c4]">
              <tr>
                <td className="py-3 px-4">รวมทั้งหมด</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-700">{reportData.sumIn}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700">{reportData.sumOut}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">{reportData.sumComp}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#c2410c]">{reportData.sumRev}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">{reportData.sumDone}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{reportData.sumAll}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">{reportData.rate}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 2 & 3. Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* By Owner */}
        <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden print-break-inside-avoid">
          <div className="px-5 py-3.5 border-b border-[#f3e5da] bg-[#fff9f4]">
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              2. สรุปภาระงานตามผู้รับผิดชอบ
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                  <th className="py-2.5 px-4 font-semibold">ผู้รับผิดชอบ</th>
                  <th className="py-2.5 px-3 font-semibold text-right">ทั้งหมด</th>
                  <th className="py-2.5 px-3 font-semibold text-right text-emerald-700">เสร็จสิ้น</th>
                  <th className="py-2.5 px-3 font-semibold text-right text-amber-700">ค้าง</th>
                  <th className="py-2.5 px-3 font-semibold text-right">% สำเร็จ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5e8de]">
                {reportData.ownerRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-[#8a7568]">
                      ไม่มีข้อมูลหนังสือในช่วงเวลานี้
                    </td>
                  </tr>
                ) : (
                  reportData.ownerRows.map((o) => {
                    const oRate =
                      o.total > 0 ? Math.round((o.done / o.total) * 100) : 0;
                    return (
                      <tr key={o.name}>
                        <td className="py-2.5 px-4 font-medium text-[#2c1a0e]">{o.name}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">{o.total}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">{o.done}</td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                            o.pending > 0 ? 'text-amber-700 font-semibold' : 'text-stone-400'
                          }`}
                        >
                          {o.pending}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{oRate}%</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* By Dept */}
        <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden print-break-inside-avoid">
          <div className="px-5 py-3.5 border-b border-[#f3e5da] bg-[#fff9f4]">
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              3. เรื่องร้องเรียนแยกตามฝ่ายที่รับมอบหมาย
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                  <th className="py-2.5 px-4 font-semibold">ฝ่าย/หน่วยงานที่รับมอบหมาย</th>
                  <th className="py-2.5 px-3 font-semibold text-right">ทั้งหมด</th>
                  <th className="py-2.5 px-3 font-semibold text-right text-emerald-700">เสร็จสิ้น</th>
                  <th className="py-2.5 px-3 font-semibold text-right text-rose-700">กำลังดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5e8de]">
                {reportData.deptRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-[#8a7568]">
                      ไม่มีเรื่องร้องเรียนในช่วงเวลานี้
                    </td>
                  </tr>
                ) : (
                  reportData.deptRows.map((dp) => (
                    <tr key={dp.name}>
                      <td className="py-2.5 px-4 font-medium text-[#2c1a0e]">{dp.name}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">{dp.total}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">{dp.done}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                          dp.pending > 0 ? 'text-rose-700 font-semibold' : 'text-stone-400'
                        }`}
                      >
                        {dp.pending}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Revision Reasons */}
      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-3.5 border-b border-[#f3e5da] bg-rose-50/45">
          <h3 className="text-sm font-heading font-semibold text-rose-800">
            4. สรุปสาเหตุที่ถูกตีกลับแก้ไขบ่อยที่สุด
          </h3>
        </div>
        <div className="p-4 text-xs">
          {reportData.reasonRows.length === 0 ? (
            <div className="text-center text-[#8a7568] py-4">
              ไม่มีรายการตีกลับแก้ไขในช่วงเวลานี้
            </div>
          ) : (
            <div className="divide-y divide-[#f5e8de]">
              {reportData.reasonRows.map(([reason, count]) => (
                <div
                  key={reason}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <span className="text-[#2c1a0e] font-medium">{reason}</span>
                  <span className="shrink-0 font-mono font-bold text-rose-700 tabular-nums">
                    {count} ครั้ง
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Print-Only Official Signature Block */}
      <div className="hidden print-only pt-12 pb-4 print-break-inside-avoid">
        <div className="grid grid-cols-2 gap-12 text-center text-xs text-slate-800">
          <div>
            <p>ลงชื่อ...........................................................</p>
            <p className="mt-2">
              ( {currentUserFullName || '...........................................'} )
            </p>
            <p className="mt-1 text-slate-600">ผู้จัดทำรายงาน</p>
          </div>
          <div>
            <p>ลงชื่อ...........................................................</p>
            <p className="mt-2">( ........................................................... )</p>
            <p className="mt-1 text-slate-600">หัวหน้าฝ่าย / ผู้ตรวจสอบ</p>
          </div>
        </div>
      </div>
    </div>
  );
};
