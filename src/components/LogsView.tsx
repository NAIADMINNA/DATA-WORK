import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ACTION_TEXT_STYLE, AUDIT_ACTIONS } from '../constants';
import { AuditLog } from '../types';
import { fmtDateTime } from '../utils';

interface LogsViewProps {
  logs: AuditLog[];
  onReload: () => Promise<void>;
}

export const LogsView: React.FC<LogsViewProps> = ({ logs, onReload }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      const matchAct = actionFilter === 'all' || l.action === actionFilter;
      const matchQ =
        !q ||
        [l.username, l.fullName, l.target, l.detail].some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
      return matchAct && matchQ;
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#eedbd0] p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-[#8a7568] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาผู้ใช้งาน, เป้าหมาย, รายละเอียด..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#e5d2c4] text-xs text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            aria-label="กรองตามการกระทำ"
            className="px-3 py-2 rounded-lg border border-[#e5d2c4] text-xs bg-white text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
          >
            <option value="all">ทุกการกระทำ</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onReload}
          className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] hover:bg-[#fff6ef] text-[#43250f] text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>โหลดประวัติล่าสุด</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[780px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-44">วัน-เวลา</th>
                <th className="py-3 px-4 font-semibold w-48">ผู้ใช้งาน</th>
                <th className="py-3 px-4 font-semibold w-36">การกระทำ</th>
                <th className="py-3 px-4 font-semibold w-36">เป้าหมาย</th>
                <th className="py-3 px-4 font-semibold">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#8a7568]">
                    ไม่พบประวัติการใช้งาน
                  </td>
                </tr>
              ) : (
                filtered.map((l, idx) => (
                  <tr
                    key={`${l.timestamp}-${idx}`}
                    className="hover:bg-[#fff8f2] transition-colors"
                  >
                    <td className="py-2.5 px-4 text-xs font-mono text-[#7c6a60] tabular-nums whitespace-nowrap">
                      {fmtDateTime(l.timestamp)}
                    </td>
                    <td className="py-2.5 px-4 text-xs">
                      <span className="font-semibold text-[#2c1a0e]">
                        {l.fullName}
                      </span>{' '}
                      <span className="text-[#8a7568]">({l.username})</span>
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono font-semibold whitespace-nowrap">
                      <span
                        className={
                          ACTION_TEXT_STYLE[l.action] || 'text-[#5c493e]'
                        }
                      >
                        {l.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono font-medium text-[#3b291e] whitespace-nowrap">
                      {l.target}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#5c493e]">
                      {l.detail}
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
