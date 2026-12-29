import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';
import { UserAccount, UserRole, UserStatus } from '../types';

interface UserModalProps {
  open: boolean;
  user: UserAccount | null;
  onClose: () => void;
  onSave: (userData: UserAccount) => Promise<void>;
}

export const UserModal: React.FC<UserModalProps> = ({
  open,
  user,
  onClose,
  onSave,
}) => {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('user');
  const [status, setStatus] = useState<UserStatus>('active');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (user) {
      setUsername(user.username);
      setFullName(user.fullName);
      setPassword('');
      setRole(user.role);
      setStatus(user.status);
    } else {
      setUsername('');
      setFullName('');
      setPassword('');
      setRole('user');
      setStatus('active');
    }
  }, [open, user]);

  if (!open) return null;

  const isEdit = Boolean(user);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        username: username.trim(),
        fullName: fullName.trim(),
        password,
        role,
        status,
        createdAt: user?.createdAt || new Date().toISOString(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl border border-[#ebd7c8] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#f3e5da] flex items-center justify-between bg-[#fff9f4]">
          <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
            {isEdit ? `แก้ไขผู้ใช้งาน: ${user?.username}` : 'เพิ่มผู้ใช้งานใหม่'}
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
          <div>
            <label className="block text-xs font-semibold text-[#43250f] mb-1">
              Username <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              readOnly={isEdit}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={`w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 ${
                isEdit ? 'bg-stone-100 text-stone-500 cursor-not-allowed' : 'bg-white text-[#2c1a0e]'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#43250f] mb-1">
              ชื่อ-นามสกุล <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#43250f] mb-1">
              {isEdit ? (
                'รีเซ็ตรหัสผ่าน (เว้นว่างถ้าไม่เปลี่ยน)'
              ) : (
                <>
                  รหัสผ่าน <span className="text-rose-600">*</span>
                </>
              )}
            </label>
            <input
              type="password"
              required={!isEdit}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#43250f] mb-1">
                สิทธิ์ (Role)
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#43250f] mb-1">
                สถานะบัญชี
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className="w-full px-3 py-2 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30"
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </div>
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
              className="px-5 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'กำลังบันทึก...' : 'บันทึกผู้ใช้'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
