import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Headset,
  Inbox,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  COMPLAINT_CHANNELS,
  STATUS_OPTIONS,
  THAI_MONTHS_SHORT,
} from '../constants';
import { ComplaintItem, DocumentItem } from '../types';
import { daysElapsed, fmtThaiDateLong, isOverdue } from '../utils';

interface DashboardViewProps {
  documents: DocumentItem[];
  complaints: ComplaintItem[];
  onOpenDoc: (id: string) => void;
}

const CHANNEL_COLORS = ['#dc2626', '#4f46e5', '#0284c7', '#d97706', '#16a34a'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  documents,
  complaints,
  onOpenDoc,
}) => {
  const summary = useMemo(() => {
    const inTotal = documents.filter((d) => d.type === 'หนังสือเข้า').length;
    const outTotal = documents.filter((d) => d.type === 'หนังสือออก').length;
    const returnedDocs = documents.filter(
      (d) => d.status === 'ตีกลับแก้ไข'
    ).length;
    const totalRevs = documents.reduce(
      (sum, d) => sum + (Number(d.revisionCount) || 0),
      0
    );
    const compTotal = complaints.length;
    const doneTotal =
      documents.filter((d) => d.status === 'เสร็จสิ้น').length +
      complaints.filter((c) => c.status === 'เสร็จสิ้น').length;

    const all = [...documents, ...complaints];
    const open = all.filter((x) => x.status !== 'เสร็จสิ้น');
    const late = open.filter((x) => daysElapsed(x.updatedAt) > 3);
    const lateDocs = documents.filter(isOverdue);

    const holdersMap: Record<string, { total: number; late: number }> = {};
    open.forEach((x) => {
      const key = x.currentHolder || 'ไม่ระบุ';
      if (!holdersMap[key]) holdersMap[key] = { total: 0, late: 0 };
      holdersMap[key].total++;
      if (daysElapsed(x.updatedAt) > 3) holdersMap[key].late++;
    });

    const holderRows = Object.entries(holdersMap).sort(
      (a, b) => b[1].late - a[1].late || b[1].total - a[1].total
    );
    const maxHolderTotal = Math.max(1, ...holderRows.map((r) => r[1].total));

    const agingBuckets = [
      { label: '0–1 วัน', lo: 0, hi: 1, color: '#16a34a' },
      { label: '2–3 วัน', lo: 2, hi: 3, color: '#d97706' },
      { label: '4–7 วัน', lo: 4, hi: 7, color: '#ea580c' },
      { label: 'เกิน 7 วัน', lo: 8, hi: Infinity, color: '#dc2626' },
    ].map((b) => {
      const count = open.filter((x) => {
        const d = daysElapsed(x.updatedAt);
        return d >= b.lo && d <= b.hi;
      }).length;
      return {
        ...b,
        count,
        pct: open.length ? (count / open.length) * 100 : 0,
      };
    });

    const urgentDocs = documents
      .filter(
        (d) =>
          d.status !== 'เสร็จสิ้น' &&
          (d.priority === 'ด่วนมาก' || d.priority === 'ด่วนที่สุด')
      )
      .sort((a, b) => daysElapsed(b.updatedAt) - daysElapsed(a.updatedAt));

    const overdueDocsSorted = [...lateDocs].sort(
      (a, b) => daysElapsed(b.updatedAt) - daysElapsed(a.updatedAt)
    );

    const closeRate = all.length
      ? `${Math.round(((all.length - open.length) / all.length) * 100)}%`
      : '0%';
    const avgOpenDays = open.length
      ? (
          open.reduce((s, x) => s + daysElapsed(x.updatedAt), 0) / open.length
        ).toFixed(1)
      : '0.0';

    const headline = late.length
      ? `มี ${late.length} เรื่องไม่อัปเดตเกิน 3 วัน (หนังสือ ${lateDocs.length}, ร้องเรียน ${
          late.length - lateDocs.length
        }) · ควรติดตามที่ “${holderRows[0]?.[0] || '-'}” ก่อน`
      : 'ไม่มีงานค้างเกิน 3 วัน สถานะการดำเนินงานอยู่ในเกณฑ์ปกติ';

    return {
      inTotal,
      outTotal,
      returnedDocs,
      totalRevs,
      compTotal,
      doneTotal,
      openCount: open.length,
      closeRate,
      avgOpenDays,
      headline,
      holderRows,
      maxHolderTotal,
      agingBuckets,
      urgentDocs,
      overdueDocsSorted,
    };
  }, [documents, complaints]);

  const trendData = useMemo(() => {
    const now = new Date();
    const months = [5, 4, 3, 2, 1, 0].map(
      (i) => new Date(now.getFullYear(), now.getMonth() - i, 1)
    );
    return months.map((m) => {
      const y = m.getFullYear();
      const mo = m.getMonth();
      const matchMonth = (dtStr?: string) => {
        if (!dtStr) return false;
        const d = new Date(dtStr);
        return d.getFullYear() === y && d.getMonth() === mo;
      };
      return {
        name: `${THAI_MONTHS_SHORT[mo]} ${String(y + 543).slice(2)}`,
        หนังสือเข้า: documents.filter(
          (d) => d.type === 'หนังสือเข้า' && matchMonth(d.createdAt || d.updatedAt)
        ).length,
        หนังสือออก: documents.filter(
          (d) => d.type === 'หนังสือออก' && matchMonth(d.createdAt || d.updatedAt)
        ).length,
        ร้องเรียน: complaints.filter((c) =>
          matchMonth(c.createdAt || c.updatedAt)
        ).length,
      };
    });
  }, [documents, complaints]);

  const docsCompareData = useMemo(() => {
    return STATUS_OPTIONS.map((status) => ({
      status,
      หนังสือเข้า: documents.filter(
        (d) => d.type === 'หนังสือเข้า' && d.status === status
      ).length,
      หนังสือออก: documents.filter(
        (d) => d.type === 'หนังสือออก' && d.status === status
      ).length,
    }));
  }, [documents]);

  const channelData = useMemo(() => {
    return COMPLAINT_CHANNELS.map((channel) => ({
      name: channel,
      value: complaints.filter((c) => c.channel === channel).length,
    })).filter((d) => d.value > 0);
  }, [complaints]);

  return (
    <div className="space-y-6">
      {/* Executive Summary Banner */}
      <div className="bg-white rounded-xl border border-[#eedbd0] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1 max-w-2xl">
          <div className="text-xs text-[#7c6a60]">
            สรุปสำหรับผู้บริหาร · {fmtThaiDateLong()}
          </div>
          <h3 className="font-heading text-base sm:text-lg font-semibold text-[#2c1a0e] leading-snug">
            {summary.headline}
          </h3>
        </div>
        <div className="flex items-center gap-6 sm:gap-8 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#f5e7dc]">
          <div>
            <div className="font-heading text-2xl sm:text-3xl font-bold text-[#c2410c] tabular-nums leading-tight">
              {summary.openCount}
            </div>
            <div className="text-xs text-[#6b5a50] mt-0.5">งานคงค้าง</div>
          </div>
          <div className="h-9 w-px bg-[#f0dfd3]" />
          <div>
            <div className="font-heading text-2xl sm:text-3xl font-bold text-[#2c1a0e] tabular-nums leading-tight">
              {summary.closeRate}
            </div>
            <div className="text-xs text-[#6b5a50] mt-0.5">ปิดงานแล้ว</div>
          </div>
          <div className="h-9 w-px bg-[#f0dfd3]" />
          <div>
            <div className="font-heading text-2xl sm:text-3xl font-bold text-[#2c1a0e] tabular-nums leading-tight">
              {summary.avgOpenDays}
            </div>
            <div className="text-xs text-[#6b5a50] mt-0.5">วันค้างเฉลี่ย</div>
          </div>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-sky-700">
            <span>หนังสือเข้า</span>
            <Inbox className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-heading font-bold text-[#2c1a0e] tabular-nums mt-2.5">
            {summary.inTotal}
          </div>
          <div className="text-xs text-[#7c6a60] mt-1">ฉบับทั้งหมด</div>
        </div>

        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>หนังสือออก</span>
            <Send className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-heading font-bold text-[#2c1a0e] tabular-nums mt-2.5">
            {summary.outTotal}
          </div>
          <div className="text-xs text-[#7c6a60] mt-1">ฉบับทั้งหมด</div>
        </div>

        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#c2410c]">
            <span>ตีกลับแก้ไข</span>
            <RotateCcw className="w-4 h-4 text-[#ea580c]" />
          </div>
          <div className="text-2xl font-heading font-bold text-[#c2410c] tabular-nums mt-2.5">
            {summary.returnedDocs}
          </div>
          <div className="text-xs text-[#7c6a60] mt-1 tabular-nums">
            รวมแก้ไข {summary.totalRevs} ครั้ง
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
            <span>เรื่องร้องเรียน</span>
            <Headset className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-heading font-bold text-indigo-700 tabular-nums mt-2.5">
            {summary.compTotal}
          </div>
          <div className="text-xs text-[#7c6a60] mt-1">เรื่องทั้งหมด</div>
        </div>

        <div className="bg-white rounded-xl border border-[#eedbd0] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
            <span>เสร็จสิ้นแล้ว</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-heading font-bold text-emerald-700 tabular-nums mt-2.5">
            {summary.doneTotal}
          </div>
          <div className="text-xs text-[#7c6a60] mt-1">ปิดงานเรียบร้อย</div>
        </div>

        <div className="bg-rose-50/60 rounded-xl border border-rose-200 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>เกินกำหนดทั้งหมด</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-heading font-bold text-rose-700 tabular-nums mt-2.5">
            {summary.overdueDocsSorted.length}
          </div>
          <div className="text-xs text-rose-700 mt-1">ต้องเร่งติดตามด่วน</div>
        </div>
      </div>

      {/* 4 Executive Analysis Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Backlog by Holder */}
        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              งานคงค้างตามผู้ถือเรื่อง
            </h3>
            <span className="text-xs text-[#7c6a60]">
              แดง = ไม่อัปเดตเกิน 3 วัน
            </span>
          </div>
          {summary.holderRows.length === 0 ? (
            <div className="text-xs text-[#8a7568] py-8 text-center">
              ไม่มีงานคงค้างในระบบ
            </div>
          ) : (
            <div className="space-y-3">
              {summary.holderRows.map(([holder, stat]) => {
                const latePct = (stat.late / summary.maxHolderTotal) * 100;
                const normalPct =
                  ((stat.total - stat.late) / summary.maxHolderTotal) * 100;
                return (
                  <div
                    key={holder}
                    className="grid grid-cols-[130px_1fr_40px] gap-3 items-center text-xs"
                  >
                    <span
                      className="truncate text-[#43250f] font-medium"
                      title={holder}
                    >
                      {holder}
                    </span>
                    <div className="h-3 bg-[#f7ece4] rounded-full overflow-hidden flex">
                      {latePct > 0 && (
                        <div
                          style={{ width: `${latePct}%` }}
                          className="bg-rose-600 h-full"
                          title={`เกิน 3 วัน: ${stat.late} เรื่อง`}
                        />
                      )}
                      {normalPct > 0 && (
                        <div
                          style={{ width: `${normalPct}%` }}
                          className="bg-[#ea580c] h-full"
                          title={`ปกติ: ${stat.total - stat.late} เรื่อง`}
                        />
                      )}
                    </div>
                    <span className="text-right font-mono font-semibold text-[#2c1a0e] tabular-nums">
                      {stat.total}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Aging Buckets */}
        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              อายุงานคงค้าง
            </h3>
            <span className="text-xs text-[#7c6a60]">นับจากอัปเดตล่าสุด</span>
          </div>
          <div className="space-y-3">
            {summary.agingBuckets.map((b) => (
              <div
                key={b.label}
                className="grid grid-cols-[100px_1fr_40px] gap-3 items-center text-xs"
              >
                <span className="text-[#43250f] font-medium">{b.label}</span>
                <div className="h-3 bg-[#f7ece4] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${b.pct}%`, backgroundColor: b.color }}
                    className="h-full rounded-full transition-all"
                  />
                </div>
                <span className="text-right font-mono font-semibold text-[#2c1a0e] tabular-nums">
                  {b.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Urgent Open Documents */}
        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e] mb-3">
            หนังสือด่วนมาก / ด่วนที่สุด ที่ยังไม่เสร็จ
          </h3>
          {summary.urgentDocs.length === 0 ? (
            <div className="text-xs text-[#8a7568] py-8 text-center">
              ไม่มีหนังสือด่วนคงค้าง
            </div>
          ) : (
            <div className="divide-y divide-[#f3e5da] max-h-60 overflow-y-auto pr-1">
              {summary.urgentDocs.map((d) => {
                const days = daysElapsed(d.updatedAt);
                const over = isOverdue(d);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onOpenDoc(d.id)}
                    className="w-full flex items-start justify-between gap-3 py-2.5 text-left hover:bg-[#fff8f2] rounded-lg px-2 -mx-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#2c1a0e] leading-snug">
                        <strong className="font-mono">{d.docNo}</strong>{' '}
                        <span>{d.title}</span>
                      </div>
                      <div className="text-[11px] text-[#7c6a60] mt-0.5">
                        <span
                          className={
                            d.priority === 'ด่วนที่สุด'
                              ? 'text-rose-700 font-semibold'
                              : 'text-[#c2410c] font-medium'
                          }
                        >
                          {d.priority}
                        </span>
                        <span> · อยู่ที่ {d.currentHolder}</span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-mono font-semibold tabular-nums ${
                        over ? 'text-rose-700' : 'text-[#6b5a50]'
                      }`}
                    >
                      {days} วัน
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 6-Month Trend Chart */}
        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e] mb-3">
            ปริมาณงานรับใหม่ 6 เดือนล่าสุด
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2e4d8" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b5a50' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b5a50' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#eedbd0' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="หนังสือเข้า"
                  stroke="#c2410c"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="หนังสือออก"
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="ร้องเรียน"
                  stroke="#dc2626"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Comparison Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e] mb-3">
            เปรียบเทียบสถานะหนังสือเข้า-ออก
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={docsCompareData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2e4d8" />
                <XAxis
                  dataKey="status"
                  tick={{ fontSize: 10, fill: '#5c493e' }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                  height={44}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6b5a50' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#eedbd0' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="หนังสือเข้า" fill="#ea580c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="หนังสือออก" fill="#d4a359" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#eedbd0] p-5">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e] mb-3">
            เรื่องร้องเรียนแยกตามช่องทางรับเรื่อง
          </h3>
          {channelData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-[#8a7568]">
              ยังไม่มีข้อมูลเรื่องร้องเรียน
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelData}
                    dataKey="value"
                    nameKey="name"
                    cx="45%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={2}
                  >
                    {channelData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={CHANNEL_COLORS[idx % CHANNEL_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#eedbd0' }} />
                  <Legend
                    layout="vertical"
                    verticalAlign="middle"
                    align="right"
                    wrapperStyle={{ fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Overdue Quick List */}
      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#f3e5da] flex items-center justify-between bg-rose-50/45">
          <h3 className="text-sm font-heading font-semibold text-rose-800">
            รายการหนังสือค้างนานเกินกำหนด (&gt; 3 วัน)
          </h3>
          <span className="text-xs text-rose-700 tabular-nums">
            {summary.overdueDocsSorted.length} รายการ
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[760px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-28">ประเภท</th>
                <th className="py-3 px-4 font-semibold w-36">เลขที่หนังสือ</th>
                <th className="py-3 px-4 font-semibold">เรื่อง</th>
                <th className="py-3 px-4 font-semibold w-40">ผู้ถือเรื่องปัจจุบัน</th>
                <th className="py-3 px-4 font-semibold w-40">สถานะ</th>
                <th className="py-3 px-4 font-semibold w-28 text-right">ระยะเวลาค้าง</th>
                <th className="py-3 px-4 font-semibold w-24 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {summary.overdueDocsSorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs text-[#8a7568]"
                  >
                    ไม่มีรายการหนังสือค้างเกินกำหนดในขณะนี้
                  </td>
                </tr>
              ) : (
                summary.overdueDocsSorted.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-[#fff8f2] transition-colors"
                  >
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          doc.type === 'หนังสือเข้า'
                            ? 'text-sky-700'
                            : 'text-amber-700'
                        }
                      >
                        {doc.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#2c1a0e] whitespace-nowrap">
                      {doc.docNo}
                    </td>
                    <td className="py-3 px-4 text-[#3b291e] max-w-xs truncate">
                      {doc.title}
                    </td>
                    <td className="py-3 px-4 text-indigo-800 font-medium text-xs">
                      {doc.currentHolder}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4b3b32]">
                      {doc.status}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-700 tabular-nums whitespace-nowrap">
                      ค้าง {daysElapsed(doc.updatedAt)} วัน
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onOpenDoc(doc.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#e5d2c4] bg-white hover:bg-[#fff2e8] hover:text-[#c2410c] text-xs font-medium transition whitespace-nowrap"
                      >
                        จัดการ
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
