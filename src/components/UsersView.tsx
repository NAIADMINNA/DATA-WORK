import React from 'react';
import { UserPlus } from 'lucide-react';
import { UserAccount } from '../types';
import { fmtDateTime } from '../utils';

interface UsersViewProps {
  users: UserAccount[];
  onOpenUserModal: (user?: UserAccount) => void;
}

export const UsersView: React.FC<UsersViewProps> = ({
  users,
  onOpenUserModal,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-[#eedbd0] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
            จัดการผู้ใช้งานระบบ (User Management)
          </h3>
          <p className="text-xs text-[#7c6a60] mt-0.5">
            เพิ่ม แก้ไขสิทธิ์ เปิด/ปิดบัญชี และรีเซ็ตรหัสผ่านสำหรับเจ้าหน้าที่
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenUserModal()}
          className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>เพิ่มผู้ใช้งานใหม่</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-[#eedbd0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] min-w-[680px]">
            <thead>
              <tr className="bg-[#fdf2e9] text-[#5c351c] border-b border-[#eedbd0] text-xs">
                <th className="py-3 px-4 font-semibold w-40">Username</th>
                <th className="py-3 px-4 font-semibold">ชื่อ-นามสกุล</th>
                <th className="py-3 px-4 font-semibold w-28">สิทธิ์ (Role)</th>
                <th className="py-3 px-4 font-semibold w-28">สถานะบัญชี</th>
                <th className="py-3 px-4 font-semibold w-44">วันที่สร้าง</th>
                <th className="py-3 px-4 font-semibold w-24 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5e8de]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#8a7568]">
                    ไม่พบข้อมูลผู้ใช้งาน
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.username}
                    className="hover:bg-[#fff8f2] transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-semibold text-[#2c1a0e]">
                      {u.username}
                    </td>
                    <td className="py-3 px-4 text-[#3b291e]">{u.fullName}</td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          u.role === 'admin' ? 'text-indigo-700' : 'text-[#5c493e]'
                        }
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          u.status === 'active'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }
                      >
                        {u.status === 'active' ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#7c6a60] tabular-nums">
                      {fmtDateTime(u.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onOpenUserModal(u)}
                        className="px-3 py-1.5 rounded-lg border border-[#e5d2c4] bg-white hover:bg-[#fff2e8] hover:text-[#c2410c] text-xs font-medium transition whitespace-nowrap"
                      >
                        แก้ไข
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
