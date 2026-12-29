/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, Menu, RefreshCw } from 'lucide-react';
import {
  bootstrapGasConfig,
  callApi,
  getDemoDB,
  isDemoMode,
  isLiveGoogleSheetMode,
  loadSavedSession,
  persistSession,
  SessionExpiredError,
} from './api';
import { ComplaintModal } from './components/ComplaintModal';
import { ComplaintsView } from './components/ComplaintsView';
import { DashboardView } from './components/DashboardView';
import { DocumentModal } from './components/DocumentModal';
import { DocumentsView } from './components/DocumentsView';
import { LoginScreen } from './components/LoginScreen';
import { LogsView } from './components/LogsView';
import { ReportsView } from './components/ReportsView';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { UserModal } from './components/UserModal';
import { UsersView } from './components/UsersView';
import {
  AuditLog,
  ComplaintItem,
  DocType,
  DocumentItem,
  Session,
  ToastMessage,
  UserAccount,
  ViewId,
} from './types';
import { isOverdue } from './utils';

const VIEW_TITLES: Record<ViewId, string> = {
  dashboard: 'ภาพรวมระบบ',
  reports: 'รายงานสถิติรายเดือน',
  incoming: 'ทะเบียนหนังสือเข้า',
  outgoing: 'ทะเบียนหนังสือออก',
  complaints: 'ทะเบียนรับเรื่องร้องเรียน / ร้องทุกข์',
  users: 'จัดการผู้ใช้งาน (Admin)',
  logs: 'ประวัติการใช้งานระบบ (Audit Logs)',
};

export default function App() {
  const [bootReady, setBootReady] = useState(false);
  const [configRevision, setConfigRevision] = useState(0);
  const [session, setSession] = useState<Session | null>(null);
  const [currentView, setCurrentView] = useState<ViewId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Data state
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [logsList, setLogsList] = useState<AuditLog[]>([]);

  // Global loading & toasts
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastCounter = useRef(1);

  // Modals
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'connect' | 'guide'>('connect');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const addToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = toastCounter.current++;
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const forceLogout = useCallback(() => {
    setSession(null);
    persistSession(null);
    setDocuments([]);
    setComplaints([]);
    setUsersList([]);
    setLogsList([]);
    setCurrentView('dashboard');
  }, []);

  const handleApiError = useCallback(
    (err: unknown, fallbackMsg: string) => {
      if (err instanceof SessionExpiredError) {
        addToast('error', err.message || 'Session หมดอายุ กรุณาเข้าสู่ระบบใหม่');
        forceLogout();
        return;
      }
      const msg = err instanceof Error ? err.message : fallbackMsg;
      addToast('error', msg);
    },
    [addToast, forceLogout]
  );

  const fetchUsers = useCallback(
    async (activeSession: Session) => {
      setLoadingText('กำลังโหลดรายชื่อผู้ใช้...');
      try {
        const list = await callApi<UserAccount[]>(
          'admin_getUsers',
          {},
          activeSession
        );
        setUsersList(Array.isArray(list) ? list : []);
      } catch (err) {
        handleApiError(err, 'ไม่สามารถโหลดรายชื่อผู้ใช้ได้');
      } finally {
        setLoadingText(null);
      }
    },
    [handleApiError]
  );

  const fetchLogs = useCallback(
    async (activeSession: Session) => {
      setLoadingText('กำลังโหลดประวัติการใช้งาน...');
      try {
        const list = await callApi<AuditLog[]>(
          'admin_getLogs',
          { limit: 200 },
          activeSession
        );
        setLogsList(Array.isArray(list) ? list : []);
      } catch (err) {
        handleApiError(err, 'ไม่สามารถโหลดประวัติการใช้งานได้');
      } finally {
        setLoadingText(null);
      }
    },
    [handleApiError]
  );

  const syncAllData = useCallback(
    async (activeSession: Session | null = session) => {
      if (!activeSession) return;
      setLoadingText('กำลังซิงค์ข้อมูลล่าสุด...');
      try {
        const [docData, compData] = await Promise.all([
          callApi<DocumentItem[]>('getDocuments', {}, activeSession),
          callApi<ComplaintItem[]>('getComplaints', {}, activeSession),
        ]);
        setDocuments(Array.isArray(docData) ? docData : []);
        setComplaints(Array.isArray(compData) ? compData : []);

        if (isDemoMode()) {
          setLogsList(getDemoDB().logs || []);
        } else if (activeSession.user.role === 'admin') {
          try {
            const logData = await callApi<AuditLog[]>(
              'admin_getLogs',
              { limit: 200 },
              activeSession
            );
            setLogsList(Array.isArray(logData) ? logData : []);
          } catch {
            // Non-blocking for dashboard sync
          }
        }
      } catch (err) {
        handleApiError(err, 'โหลดข้อมูลไม่สำเร็จ');
      } finally {
        setLoadingText(null);
      }
    },
    [session, handleApiError]
  );

  // Initial bootstrap: check ?gas= share link, /api/config, and saved session
  useEffect(() => {
    let active = true;
    (async () => {
      const { autoConnectedFromLink } = await bootstrapGasConfig();
      if (!active) return;

      if (autoConnectedFromLink) {
        addToast(
          'success',
          'เชื่อมต่อฐานข้อมูล Google Sheet จากลิงก์เรียบร้อยแล้ว สามารถเข้าสู่ระบบได้ทันที'
        );
      }

      const saved = loadSavedSession();
      if (saved) {
        setSession(saved);
        await syncAllData(saved);
      }
      setConfigRevision((v) => v + 1);
      setBootReady(true);
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async (username: string, password: string) => {
    setLoadingText('กำลังตรวจสอบสิทธิ์...');
    try {
      const data = await callApi<Session>('login', { username, password }, null);
      setSession(data);
      persistSession(data);
      setCurrentView('dashboard');
      addToast('success', `ยินดีต้อนรับคุณ ${data.user.fullName}`);
      await syncAllData(data);
    } finally {
      setLoadingText(null);
    }
  };

  const handleConfirmLogout = async () => {
    setLogoutConfirmOpen(false);
    setLoadingText('กำลังออกจากระบบ...');
    try {
      await callApi('logout', {}, session);
    } catch {
      // ignore logout error
    } finally {
      setLoadingText(null);
      forceLogout();
      addToast('info', 'ออกจากระบบเรียบร้อยแล้ว');
    }
  };

  const handleNavigate = (view: ViewId) => {
    setCurrentView(view);
    setMobileMenuOpen(false);
    if (!session) return;
    if (view === 'users' && session.user.role === 'admin') {
      fetchUsers(session);
    } else if (view === 'logs' && session.user.role === 'admin') {
      fetchLogs(session);
    }
  };

  const handleQuickUpdateDoc = async (
    doc: DocumentItem,
    field: 'currentHolder' | 'status',
    value: string
  ) => {
    if (!session || doc[field] === value) return;
    setLoadingText('กำลังอัปเดตข้อมูลหนังสือ...');
    try {
      const updated = { ...doc, [field]: value };
      await callApi('saveDocument', { doc: updated }, session);
      addToast('success', 'อัปเดตข้อมูลและบันทึกวัน-เวลาเรียบร้อยแล้ว');
      await syncAllData(session);
    } catch (err) {
      handleApiError(err, 'อัปเดตข้อมูลไม่สำเร็จ');
    } finally {
      setLoadingText(null);
    }
  };

  const handleSaveDoc = async (payload: Partial<DocumentItem>) => {
    if (!session) return;
    setLoadingText('กำลังบันทึกข้อมูลหนังสือ...');
    try {
      await callApi('saveDocument', { doc: payload }, session);
      addToast('success', 'บันทึกข้อมูลหนังสือเรียบร้อยแล้ว');
      await syncAllData(session);
    } catch (err) {
      handleApiError(err, 'บันทึกข้อมูลไม่สำเร็จ');
      throw err;
    } finally {
      setLoadingText(null);
    }
  };

  const handleQuickUpdateComplaint = async (
    comp: ComplaintItem,
    patch: Partial<ComplaintItem>
  ) => {
    if (!session) return;
    setLoadingText('กำลังอัปเดตเรื่องร้องเรียน...');
    try {
      const updated = { ...comp, ...patch };
      await callApi('saveComplaint', { complaint: updated }, session);
      addToast('success', 'อัปเดตเรื่องร้องเรียนเรียบร้อยแล้ว');
      await syncAllData(session);
    } catch (err) {
      handleApiError(err, 'อัปเดตเรื่องร้องเรียนไม่สำเร็จ');
    } finally {
      setLoadingText(null);
    }
  };

  const handleSaveComplaint = async (payload: Partial<ComplaintItem>) => {
    if (!session) return;
    setLoadingText('กำลังบันทึกเรื่องร้องเรียน...');
    try {
      await callApi('saveComplaint', { complaint: payload }, session);
      addToast('success', 'บันทึกเรื่องร้องเรียนเรียบร้อยแล้ว');
      await syncAllData(session);
    } catch (err) {
      handleApiError(err, 'บันทึกเรื่องร้องเรียนไม่สำเร็จ');
      throw err;
    } finally {
      setLoadingText(null);
    }
  };

  const handleSaveUser = async (userData: UserAccount) => {
    if (!session) return;
    setLoadingText('กำลังบันทึกข้อมูลผู้ใช้งาน...');
    try {
      await callApi('admin_saveUser', { userData }, session);
      addToast('success', 'บันทึกข้อมูลผู้ใช้งานเรียบร้อยแล้ว');
      await fetchUsers(session);
    } catch (err) {
      handleApiError(err, 'บันทึกผู้ใช้งานไม่สำเร็จ');
      throw err;
    } finally {
      setLoadingText(null);
    }
  };

  const openDocModal = (id?: string) => {
    setEditingDocId(id || null);
    setDocModalOpen(true);
  };

  const openCompModal = (id?: string) => {
    setEditingCompId(id || null);
    setCompModalOpen(true);
  };

  const openUserModal = (user?: UserAccount) => {
    setEditingUser(user || null);
    setUserModalOpen(true);
  };

  const openSettings = (tab: 'connect' | 'guide' = 'connect') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const handleSettingsChanged = () => {
    setConfigRevision((v) => v + 1);
    if (session) {
      // Switching database backend requires re-auth so session token matches target DB
      forceLogout();
      addToast('info', 'เปลี่ยนแหล่งฐานข้อมูลแล้ว กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
    }
  };

  const counts = useMemo(
    () => ({
      incoming: documents.filter(
        (d) => d.type === 'หนังสือเข้า' && d.status !== 'เสร็จสิ้น'
      ).length,
      outgoing: documents.filter(
        (d) => d.type === 'หนังสือออก' && d.status !== 'เสร็จสิ้น'
      ).length,
      complaints: complaints.filter((c) => c.status !== 'เสร็จสิ้น').length,
      overdue: documents.filter(isOverdue).length,
    }),
    [documents, complaints]
  );

  const editingDoc = useMemo(
    () => (editingDocId ? documents.find((d) => d.id === editingDocId) || null : null),
    [editingDocId, documents]
  );

  const editingComp = useMemo(
    () =>
      editingCompId
        ? complaints.find((c) => c.id === editingCompId) || null
        : null,
    [editingCompId, complaints]
  );

  const activeDocType: DocType =
    currentView === 'outgoing' ? 'หนังสือออก' : 'หนังสือเข้า';

  const nextComplaintRefNo = `รท. ${String(complaints.length + 1).padStart(
    3,
    '0'
  )}/${new Date().getFullYear() + 543}`;

  if (!bootReady) {
    return (
      <div className="min-h-screen bg-[#fffaf6] flex items-center justify-center">
        <div className="text-sm text-[#6b5a50] font-heading">
          กำลังเตรียมระบบ e-Saraban ERP...
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Global Loading Overlay */}
      {loadingText && (
        <div className="no-print fixed inset-0 z-[100] bg-black/25 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#ebd7c8] shadow-lg px-5 py-4 flex items-center gap-3.5">
            <div className="w-6 h-6 border-3 border-[#c2410c] border-t-transparent rounded-full animate-spin shrink-0" />
            <div>
              <div className="font-heading font-semibold text-[#2c1a0e] text-xs">
                {loadingText}
              </div>
              <div className="text-[11px] text-[#7c6a60]">กรุณารอสักครู่</div>
            </div>
          </div>
        </div>
      )}

      {!session ? (
        <LoginScreen
          onLogin={handleLogin}
          onOpenSettings={openSettings}
          configRevision={configRevision}
        />
      ) : (
        <div className="min-h-screen bg-[#fffaf6] text-[#2c1a0e]">
          <Sidebar
            currentView={currentView}
            onNavigate={handleNavigate}
            isAdmin={session.user.role === 'admin'}
            isLiveMode={isLiveGoogleSheetMode()}
            openMobile={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            counts={counts}
            onOpenSettings={() => openSettings('connect')}
          />

          <div className="lg:ml-64 print-reset-margin min-h-screen flex flex-col">
            {/* Top Bar */}
            <header className="no-print h-16 bg-white border-b border-[#eedbd0] sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="เปิดเมนู"
                  className="lg:hidden p-2 rounded-lg text-[#5c493e] hover:bg-[#fff2e8]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <h2 className="text-base sm:text-lg font-heading font-semibold text-[#2c1a0e] truncate">
                  {VIEW_TITLES[currentView]}
                </h2>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => syncAllData(session)}
                  title="รีเฟรชข้อมูลล่าสุด"
                  className="p-2 rounded-lg border border-[#e5d2c4] text-[#5c493e] hover:bg-[#fff2e8] hover:text-[#c2410c] transition"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>

                <div className="hidden sm:block h-6 w-px bg-[#eedbd0]" />

                <div className="hidden sm:block text-right leading-tight">
                  <div className="text-xs font-semibold text-[#2c1a0e]">
                    {session.user.fullName}
                  </div>
                  <div className="text-[11px] text-[#7c6a60]">
                    {session.user.role === 'admin' ? 'ผู้ดูแลระบบ' : 'เจ้าหน้าที่'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(true)}
                  className="px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ออกจากระบบ</span>
                </button>
              </div>
            </header>

            {/* Main Workspace */}
            <main className="flex-1 w-full max-w-[1480px] mx-auto p-4 sm:p-6">
              {currentView === 'dashboard' && (
                <DashboardView
                  documents={documents}
                  complaints={complaints}
                  onOpenDoc={openDocModal}
                />
              )}

              {(currentView === 'incoming' || currentView === 'outgoing') && (
                <DocumentsView
                  docType={activeDocType}
                  documents={documents}
                  onQuickUpdate={handleQuickUpdateDoc}
                  onOpenModal={openDocModal}
                  onToast={addToast}
                />
              )}

              {currentView === 'complaints' && (
                <ComplaintsView
                  complaints={complaints}
                  onQuickUpdate={handleQuickUpdateComplaint}
                  onOpenModal={openCompModal}
                  onToast={addToast}
                />
              )}

              {currentView === 'reports' && (
                <ReportsView
                  documents={documents}
                  complaints={complaints}
                  currentUserFullName={session.user.fullName}
                  onToast={addToast}
                />
              )}

              {currentView === 'users' && session.user.role === 'admin' && (
                <UsersView
                  users={usersList}
                  onOpenUserModal={openUserModal}
                />
              )}

              {currentView === 'logs' && session.user.role === 'admin' && (
                <LogsView
                  logs={logsList}
                  onReload={() => fetchLogs(session)}
                />
              )}
            </main>
          </div>

          {/* Domain Modals */}
          <DocumentModal
            open={docModalOpen}
            doc={editingDoc}
            defaultType={activeDocType}
            defaultOwner={session.user.fullName}
            isAdmin={session.user.role === 'admin'}
            logs={logsList}
            onClose={() => setDocModalOpen(false)}
            onSave={handleSaveDoc}
            onToast={addToast}
          />

          <ComplaintModal
            open={compModalOpen}
            complaint={editingComp}
            nextRefNo={nextComplaintRefNo}
            onClose={() => setCompModalOpen(false)}
            onSave={handleSaveComplaint}
          />

          <UserModal
            open={userModalOpen}
            user={editingUser}
            onClose={() => setUserModalOpen(false)}
            onSave={handleSaveUser}
          />

          {/* Logout Confirmation Modal */}
          {logoutConfirmOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div
                className="fixed inset-0 bg-black/45"
                onClick={() => setLogoutConfirmOpen(false)}
              />
              <div className="relative w-full max-w-sm bg-white rounded-xl border border-[#ebd7c8] shadow-xl p-6 space-y-4">
                <h3 className="text-base font-heading font-semibold text-[#2c1a0e]">
                  ยืนยันออกจากระบบ?
                </h3>
                <p className="text-xs text-[#6b5a50] leading-relaxed">
                  คุณต้องการออกจากระบบบัญชี{' '}
                  <strong className="text-[#2c1a0e]">
                    {session.user.fullName}
                  </strong>{' '}
                  ใช่หรือไม่
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[#e5d2c4] text-xs font-medium text-[#5c493e] hover:bg-[#fff6ef]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmLogout}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                  >
                    ออกจากระบบ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Google Sheet / API Settings Modal (available both before and after login) */}
      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        onClose={() => setSettingsOpen(false)}
        onChanged={handleSettingsChanged}
        onToast={addToast}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
