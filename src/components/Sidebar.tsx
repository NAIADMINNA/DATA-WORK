import React from 'react';
import {
  BarChart3,
  Building2,
  Headset,
  History,
  Inbox,
  LayoutDashboard,
  Send,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { ViewId } from '../types';

interface SidebarProps {
  currentView: ViewId;
  onNavigate: (view: ViewId) => void;
  isAdmin: boolean;
  isLiveMode: boolean;
  openMobile: boolean;
  onCloseMobile: () => void;
  counts: {
    incoming: number;
    outgoing: number;
    complaints: number;
    overdue: number;
  };
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  isAdmin,
  isLiveMode,
  openMobile,
  onCloseMobile,
  counts,
  onOpenSettings,
}) => {
  const navItemClass = (active: boolean) =>
    `w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#c2410c] text-white'
        : 'text-[#4b3b32] hover:bg-[#fff2e8] hover:text-[#2c1a0e]'
    }`;

  const iconClass = (active: boolean) =>
    active ? 'w-4 h-4 shrink-0 text-white' : 'w-4 h-4 shrink-0 text-[#9a6b4e]';

  const countClass = (active: boolean, alert = false) => {
    if (active) return 'text-xs font-mono tabular-nums text-orange-100';
    if (alert) return 'text-xs font-mono tabular-nums font-semibold text-rose-600';
    return 'text-xs font-mono tabular-nums text-[#8a7060]';
  };

  return (
    <>
      {openMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/35 lg:hidden no-print"
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#eedbd0] flex flex-col transform transition-transform duration-200 ${
          openMobile ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className="h-16 px-4 border-b border-[#eedbd0] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#c2410c] text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-heading font-bold text-[#2c1a0e] text-sm leading-tight truncate">
                e-Saraban ERP
              </div>
              <div
                className={`text-[11px] font-medium truncate ${
                  isLiveMode ? 'text-emerald-700' : 'text-[#b45309]'
                }`}
              >
                {isLiveMode ? 'Google Sheets (Live)' : 'Local Storage Mode'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="ปิดเมนู"
            className="lg:hidden p-1.5 rounded-lg text-[#6b5a50] hover:bg-[#fff2e8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-heading font-semibold text-[#8a7568]">
              เมนูหลัก
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className={navItemClass(currentView === 'dashboard')}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <LayoutDashboard className={iconClass(currentView === 'dashboard')} />
                  <span>ภาพรวมระบบ</span>
                </span>
                {counts.overdue > 0 && (
                  <span className={countClass(currentView === 'dashboard', true)}>
                    {counts.overdue} เกินกำหนด
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className={navItemClass(currentView === 'reports')}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <BarChart3 className={iconClass(currentView === 'reports')} />
                  <span>รายงานสถิติรายเดือน</span>
                </span>
              </button>
            </div>
          </div>

          <div>
            <div className="px-3 mb-1.5 text-[11px] font-heading font-semibold text-[#8a7568]">
              งานสารบรรณ
            </div>
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => onNavigate('incoming')}
                className={navItemClass(currentView === 'incoming')}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Inbox className={iconClass(currentView === 'incoming')} />
                  <span>หนังสือเข้า</span>
                </span>
                <span className={countClass(currentView === 'incoming')}>
                  {counts.incoming}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('outgoing')}
                className={navItemClass(currentView === 'outgoing')}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Send className={iconClass(currentView === 'outgoing')} />
                  <span>หนังสือออก</span>
                </span>
                <span className={countClass(currentView === 'outgoing')}>
                  {counts.outgoing}
                </span>
              </button>
            </div>
          </div>

          <div>
            <div className="px-3 mb-1.5 text-[11px] font-heading font-semibold text-[#8a7568]">
              งานประจำวัน
            </div>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className={navItemClass(currentView === 'complaints')}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Headset className={iconClass(currentView === 'complaints')} />
                <span>ร้องเรียน/ร้องทุกข์</span>
              </span>
              <span className={countClass(currentView === 'complaints')}>
                {counts.complaints}
              </span>
            </button>
          </div>

          {isAdmin && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-heading font-semibold text-[#8a7568]">
                ผู้ดูแลระบบ
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate('users')}
                  className={navItemClass(currentView === 'users')}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Users className={iconClass(currentView === 'users')} />
                    <span>จัดการผู้ใช้งาน</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('logs')}
                  className={navItemClass(currentView === 'logs')}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <History className={iconClass(currentView === 'logs')} />
                    <span>ประวัติการใช้งาน</span>
                  </span>
                </button>
              </div>
            </div>
          )}
        </nav>

        {/* Bottom Settings */}
        <div className="p-3 border-t border-[#eedbd0]">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#6b5a50] hover:bg-[#fff2e8] hover:text-[#2c1a0e] transition-colors whitespace-nowrap"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>ตั้งค่าการเชื่อมต่อ API</span>
          </button>
        </div>
      </aside>
    </>
  );
};
