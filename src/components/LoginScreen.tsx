import React, { useState } from 'react';
import {
  Building2,
  Database,
  Eye,
  EyeOff,
  LogIn,
} from 'lucide-react';
import { isLiveGoogleSheetMode, isServerGasConfigured } from '../api';

interface LoginScreenProps {
  onLogin: (username: string, password: string) => Promise<void>;
  onOpenSettings: (tab?: 'connect' | 'guide') => void;
  configRevision: number;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onOpenSettings,
  configRevision,
}) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@1234');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Re-evaluate mode whenever configRevision increments
  void configRevision;
  const liveMode = isLiveGoogleSheetMode();
  const serverMode = isServerGasConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchDemoAccount = () => {
    if (username === 'admin') {
      setUsername('user');
      setPassword('User@1234');
    } else {
      setUsername('admin');
      setPassword('Admin@1234');
    }
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-[#fff6ef] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-xl border border-[#ebd7c8] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-7 pt-8 pb-6 border-b border-[#f3e5da] text-center">
          <div className="w-12 h-12 mx-auto rounded-lg bg-[#c2410c] text-white flex items-center justify-center mb-4">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-heading font-bold text-[#2c1a0e] tracking-tight">
            e-Saraban ERP
          </h1>
          <p className="text-sm text-[#6b5a50] mt-1">
            ระบบสารบรรณและติดตามหนังสือเข้า-ออก
          </p>
          <p className="mt-2.5 text-xs">
            {liveMode ? (
              <span className="text-emerald-700 font-medium">
                เชื่อมต่อ Google Sheet แล้ว
                {serverMode ? ' (ใช้งานร่วมกันทุกเครื่อง)' : ' (ไม่ต้อง Login Google)'}
              </span>
            ) : (
              <span className="text-[#c2410c] font-medium">
                โหมดใช้งานในเครื่อง · เชื่อมต่อ Google Sheet ได้ด้านล่าง
              </span>
            )}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-semibold text-[#43250f] mb-1.5"
            >
              ชื่อผู้ใช้งาน (Username)
            </label>
            <input
              id="login-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="กรอกชื่อผู้ใช้งาน"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c] transition"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-[#43250f] mb-1.5"
            >
              รหัสผ่าน (Password)
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="กรอกรหัสผ่าน"
                className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#e5d2c4] bg-white text-sm text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a7568] hover:text-[#43250f] p-1"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] disabled:opacity-60 text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 transition whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}</span>
          </button>

          <div className="p-3.5 rounded-lg bg-[#fff8f2] border border-[#f2dfd0] text-xs text-[#6b4d38] space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#43250f]">
                บัญชีเริ่มต้นของระบบ
              </span>
              <button
                type="button"
                onClick={handleSwitchDemoAccount}
                className="text-[#c2410c] hover:underline font-medium whitespace-nowrap"
              >
                สลับบัญชี
              </button>
            </div>
            <div className="tabular-nums">
              Admin: <strong className="font-mono">admin</strong> /{' '}
              <strong className="font-mono">Admin@1234</strong>
            </div>
            <div className="tabular-nums">
              User: <strong className="font-mono">user</strong> /{' '}
              <strong className="font-mono">User@1234</strong>
            </div>
          </div>

          {/* Google Sheet Setup & Connection Trigger */}
          <div className="pt-3 border-t border-[#f3e5da] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenSettings('connect')}
              className="text-xs font-medium text-[#5c493e] hover:text-[#c2410c] inline-flex items-center gap-1.5 transition"
            >
              <Database className="w-3.5 h-3.5 text-[#c2410c]" />
              <span>เชื่อมต่อ Google Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSettings('guide')}
              className="text-xs font-medium text-[#c2410c] hover:underline"
            >
              ดูโค้ด Code.gs & วิธีติดตั้ง
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
