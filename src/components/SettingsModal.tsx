import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  Link2,
  RotateCcw,
  Share2,
  Wifi,
  X,
} from 'lucide-react';
import {
  getGasUrl,
  getShareableTeamUrl,
  isDemoMode,
  isServerGasConfigured,
  isValidGasUrl,
  resetDemoDB,
  setGasUrl,
  testGasConnection,
} from '../api';
import { GAS_CODE_GS } from '../gasScriptTemplate';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
  initialTab?: 'connect' | 'guide';
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  onChanged,
  onToast,
  initialTab = 'connect',
}) => {
  const [tab, setTab] = useState<'connect' | 'guide'>(initialTab);
  const [url, setUrl] = useState(() => getGasUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (open) {
      setUrl(getGasUrl());
      setTab(initialTab);
      setTestResult(null);
      setConfirmReset(false);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const serverConfigured = isServerGasConfigured();
  const shareUrl = getShareableTeamUrl(url);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const info = await testGasConnection(url);
      setTestResult({
        ok: true,
        message: `เชื่อมต่อสำเร็จ! ไฟล์ Google Sheet: "${info.spreadsheetName}" (เครื่องอื่นใช้งานได้ทันทีโดยไม่ต้อง Login Google)`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'ไม่สามารถเชื่อมต่อ Google Sheets ได้',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (trimmed && !isValidGasUrl(trimmed)) {
      onToast(
        'error',
        'URL ต้องขึ้นต้นด้วย https://script.google.com/macros/s/ และลงท้ายด้วย /exec'
      );
      return;
    }
    setGasUrl(trimmed);
    onChanged();
    onToast(
      'success',
      trimmed
        ? 'เชื่อมต่อฐานข้อมูล Google Sheet เรียบร้อยแล้ว'
        : serverConfigured
        ? 'ใช้การเชื่อมต่อ Google Sheet กลางของระบบแล้ว'
        : 'สลับกลับเป็น Local Mode แล้ว'
    );
    onClose();
  };

  const handleUseLocal = () => {
    setGasUrl('');
    setUrl('');
    onChanged();
    onToast('info', 'สลับเป็นโหมดจัดเก็บในเครื่อง (Local Mode) แล้ว');
    onClose();
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(GAS_CODE_GS);
      setCopiedCode(true);
      onToast('success', 'คัดลอกโค้ด Code.gs เรียบร้อยแล้ว นำไปวางใน Apps Script ได้เลย');
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      onToast('error', 'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาเลือกข้อความแล้วกด Ctrl+C');
    }
  };

  const handleCopyShareLink = async () => {
    if (!url.trim() && !serverConfigured) {
      onToast('error', 'กรุณาวาง URL Google Apps Script ก่อนสร้างลิงก์สำหรับเครื่องอื่น');
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      onToast(
        'success',
        'คัดลอกลิงก์สำหรับเครื่องอื่นแล้ว ส่งให้ทีมเปิดใช้งานได้เลยโดยไม่ต้อง Login Google'
      );
      setTimeout(() => setCopiedShareLink(false), 2500);
    } catch {
      onToast('error', 'ไม่สามารถคัดลอกลิงก์ได้');
    }
  };

  const handleResetDemo = () => {
    resetDemoDB();
    setConfirmReset(false);
    onChanged();
    onToast('success', 'รีเซ็ตข้อมูลตัวอย่างกลับสู่ค่าเริ่มต้นแล้ว');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-xl border border-[#ebd7c8] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#f3e5da] flex items-center justify-between bg-[#fff9f4] shrink-0">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#c2410c]" />
            <h3 className="text-sm font-heading font-semibold text-[#2c1a0e]">
              ตั้งค่าฐานข้อมูล Google Sheet (ใช้งานข้ามเครื่องไม่ต้อง Login Google)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="text-[#8a7568] hover:text-[#2c1a0e] p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-[#f3e5da] flex items-center gap-2 shrink-0 bg-white">
          <button
            type="button"
            onClick={() => setTab('connect')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'connect'
                ? 'border-[#c2410c] text-[#c2410c]'
                : 'border-transparent text-[#6b5a50] hover:text-[#2c1a0e]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>เชื่อมต่อ & แชร์ไปเครื่องอื่น</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap flex items-center gap-1.5 ${
              tab === 'guide'
                ? 'border-[#c2410c] text-[#c2410c]'
                : 'border-transparent text-[#6b5a50] hover:text-[#2c1a0e]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>โค้ด Code.gs & วิธีติดตั้ง Google Sheet</span>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5 text-sm flex-1">
          {tab === 'connect' ? (
            <form onSubmit={handleSave} className="space-y-5">
              {serverConfigured && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  <strong>ตั้งค่ากลางบนเซิร์ฟเวอร์เรียบร้อยแล้ว:</strong>{' '}
                  ระบบเชื่อมต่อ Google Sheet ผ่านตัวแปร <code className="font-mono">GAS_WEB_APP_URL</code>{' '}
                  ทำให้ทุกเครื่องที่เปิดเว็บนี้ใช้งานฐานข้อมูลเดียวกันได้ทันทีโดยไม่ต้องตั้งค่าเพิ่มและไม่ต้อง Login Google
                </div>
              )}

              <div>
                <label
                  htmlFor="settings-gas-url"
                  className="block text-xs font-semibold text-[#43250f] mb-1.5"
                >
                  Google Apps Script Web App URL (ลงท้ายด้วย /exec)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="settings-gas-url"
                    type="url"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      setTestResult(null);
                    }}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#e5d2c4] text-xs text-[#2c1a0e] focus:outline-none focus:ring-2 focus:ring-[#ea580c]/30 focus:border-[#c2410c]"
                  />
                  <button
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                    className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] bg-[#fff9f4] hover:bg-[#fff0e4] text-[#43250f] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap disabled:opacity-60"
                  >
                    <Wifi className="w-3.5 h-3.5 text-[#c2410c]" />
                    <span>{testing ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`mt-2.5 p-3 rounded-lg border text-xs leading-relaxed ${
                      testResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}

                <p className="text-[11px] text-[#7c6a60] mt-2 leading-relaxed">
                  ยังไม่มีโค้ดฝั่ง Google Sheet? กดแท็บ{' '}
                  <button
                    type="button"
                    onClick={() => setTab('guide')}
                    className="text-[#c2410c] font-semibold hover:underline"
                  >
                    โค้ด Code.gs & วิธีติดตั้ง Google Sheet
                  </button>{' '}
                  เพื่อคัดลอกโค้ดไปวางใน Google Sheet ได้ทันที
                </p>
              </div>

              {/* Shareable Link for Other Machines */}
              <div className="p-4 rounded-lg bg-[#fff8f2] border border-[#f2dfd0] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#43250f] flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-[#c2410c]" />
                    <span>วิธีใช้งานบนเครื่องอื่น (โดยไม่ต้อง Login Google)</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="px-3 py-1.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    {copiedShareLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>คัดลอกลิงก์แล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกลิงก์ส่งให้เครื่องอื่น</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-[#6b4d38] leading-relaxed">
                  <strong>วิธีที่ 1 (เร็วที่สุด):</strong> กดปุ่ม{' '}
                  <em>&quot;คัดลอกลิงก์ส่งให้เครื่องอื่น&quot;</em> แล้วส่งให้เจ้าหน้าที่เปิดจากเครื่องอื่นหรือมือถือ
                  ระบบจะจำค่า Google Sheet ให้อัตโนมัติ และล็อกอินด้วยชื่อผู้ใช้ของระบบได้เลย (ไม่ต้องใช้บัญชี Google)
                </p>
                <p className="text-[11px] text-[#6b4d38] leading-relaxed">
                  <strong>วิธีที่ 2 (ตั้งค่าถาวรทั้งองค์กร):</strong> นำลิงก์{' '}
                  <code className="font-mono">/exec</code> ไปใส่ในเมนู Secrets ชื่อ{' '}
                  <code className="font-mono">GAS_WEB_APP_URL</code> ทุกเครื่องจะเชื่อม Google Sheet ให้อัตโนมัติทันทีที่เปิดลิงก์หลัก
                </p>
              </div>

              {isDemoMode() && (
                <div className="pt-4 border-t border-[#f3e5da]">
                  <div className="text-xs font-semibold text-[#43250f] mb-2">
                    จัดการข้อมูลตัวอย่าง (Local Mode)
                  </div>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>รีเซ็ตข้อมูลตัวอย่างเริ่มต้น</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-2">
                      <p className="text-xs text-rose-800">
                        ยืนยันการล้างข้อมูลที่แก้ไขทั้งหมดในเครื่องและคืนค่าตัวอย่างเริ่มต้น?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={handleResetDemo}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                        >
                          ยืนยันรีเซ็ต
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-700 text-xs font-medium"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#f3e5da]">
                {!serverConfigured && (
                  <button
                    type="button"
                    onClick={handleUseLocal}
                    className="px-3.5 py-2 rounded-lg border border-[#e5d2c4] hover:bg-[#fff6ef] text-[#5c493e] text-xs font-medium transition whitespace-nowrap"
                  >
                    ใช้ Local Mode
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium transition whitespace-nowrap"
                >
                  บันทึกการตั้งค่า
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#fff8f2] border border-[#f2dfd0] text-xs text-[#43250f] space-y-2 leading-relaxed">
                <div className="font-heading font-semibold text-sm text-[#2c1a0e]">
                  ขั้นตอนสร้างฐานข้อมูล Google Sheet (ทำครั้งเดียว เครื่องอื่นไม่ต้อง Login Google)
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[#5c493e]">
                  <li>
                    เปิด Google Drive แล้วสร้างไฟล์ <strong>Google Sheets</strong> ใหม่ (เช่นตั้งชื่อ{' '}
                    <code className="font-mono text-[#2c1a0e]">e-Saraban-DB</code>)
                  </li>
                  <li>
                    คลิกเมนูด้านบน <strong>ส่วนขยาย (Extensions) → Apps Script</strong>
                  </li>
                  <li>
                    ลบโค้ดเดิมทั้งหมด แล้วกดปุ่ม <strong>&quot;คัดลอกโค้ด Code.gs&quot;</strong> ด้านล่างมาวางแทน จากนั้นกดบันทึก (Ctrl+S)
                  </li>
                  <li>
                    กดปุ่มสีน้ำเงิน <strong>ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่ (New deployment)</strong> เลือกประเภทเป็น <strong>เว็บแอป (Web app)</strong>
                    <div className="mt-1 ml-4 p-2.5 rounded bg-white border border-[#eedbd0] text-[11px] space-y-0.5">
                      <div>
                        • ดำเนินการในฐานะ (Execute as): <strong className="text-[#c2410c]">ฉัน (Me)</strong>
                      </div>
                      <div>
                        • ผู้ที่มีสิทธิ์เข้าถึง (Who has access): <strong className="text-[#c2410c]">ทุกคน (Anyone)</strong> ← สำคัญ! ตั้งค่านี้เพื่อให้เครื่องอื่นใช้งานได้โดยไม่ต้อง Login Google
                      </div>
                    </div>
                  </li>
                  <li>
                    กด <strong>ทำให้ใช้งานได้ (Deploy)</strong> และยืนยันสิทธิ์ครั้งแรก จากนั้นคัดลอก <strong>Web app URL</strong> ที่ลงท้ายด้วย <code className="font-mono">/exec</code> กลับมาวางในแท็บ <em>เชื่อมต่อ</em>
                  </li>
                </ol>
                <div className="text-[11px] text-[#7c6a60] pt-1">
                  ระบบจะสร้างชีต <code className="font-mono">Users</code>, <code className="font-mono">Documents</code>, <code className="font-mono">Complaints</code>, <code className="font-mono">Logs</code> พร้อมบัญชีเริ่มต้น (<code className="font-mono">admin / Admin@1234</code>) ให้อัตโนมัติทันทีที่เชื่อมต่อครั้งแรก
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#43250f]">
                  โค้ดไฟล์ Code.gs (พร้อมใช้งานจริง)
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-3.5 py-1.5 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>คัดลอกโค้ดแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>คัดลอกโค้ด Code.gs</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="p-3.5 rounded-lg bg-[#1e1815] text-[#f5e9df] text-[11px] font-mono overflow-x-auto max-h-64 leading-relaxed select-all">
                {GAS_CODE_GS}
              </pre>

              <div className="flex justify-end pt-2 border-t border-[#f3e5da]">
                <button
                  type="button"
                  onClick={() => setTab('connect')}
                  className="px-4 py-2 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-medium transition whitespace-nowrap"
                >
                  ไปหน้าวาง URL เชื่อมต่อ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
