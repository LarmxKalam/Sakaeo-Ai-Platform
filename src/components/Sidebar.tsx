import React, { useState } from 'react';
import { ChatSession, DistrictName } from '../types';
import { SAKAEO_DISTRICTS } from '../data/sakaeoKnowledge';
import {
  Plus,
  MessageSquare,
  Search,
  Trash2,
  Edit2,
  Check,
  X,
  Pin,
  PinOff,
  Compass,
  MapPin,
  BookOpen,
  Sun,
  Moon,
  Download,
  RotateCcw,
  Sparkles,
  Layers,
  ChevronRight,
  Filter,
  Camera
} from 'lucide-react';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onNewChat: (district?: DistrictName | 'all') => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
  onTogglePinSession: (id: string) => void;
  onClearAllSessions: () => void;
  currentDistrictFilter: DistrictName | 'all';
  onSelectDistrictFilter: (district: DistrictName | 'all') => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenTripPlanner: () => void;
  onOpenKnowledgeBase: () => void;
  onOpenMap: () => void;
  onOpenPhotoGallery?: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
  onTogglePinSession,
  onClearAllSessions,
  currentDistrictFilter,
  onSelectDistrictFilter,
  theme,
  onToggleTheme,
  onOpenTripPlanner,
  onOpenKnowledgeBase,
  onOpenMap,
  onOpenPhotoGallery,
  isMobileOpen,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitleText, setEditTitleText] = useState('');
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Group sessions by date
  const now = Date.now();
  const ONE_DAY = 24 * 60 * 60 * 1000;

  const filteredSessions = sessions.filter(s =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.messages.some(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const pinnedSessions = filteredSessions.filter(s => s.pinned);
  const unpinnedSessions = filteredSessions.filter(s => !s.pinned);

  const todaySessions = unpinnedSessions.filter(s => now - s.updatedAt < ONE_DAY);
  const yesterdaySessions = unpinnedSessions.filter(s => now - s.updatedAt >= ONE_DAY && now - s.updatedAt < 2 * ONE_DAY);
  const weekSessions = unpinnedSessions.filter(s => now - s.updatedAt >= 2 * ONE_DAY && now - s.updatedAt < 7 * ONE_DAY);
  const olderSessions = unpinnedSessions.filter(s => now - s.updatedAt >= 7 * ONE_DAY);

  const startEditing = (s: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(s.id);
    setEditTitleText(s.title);
  };

  const saveEditing = (id: string, e: React.MouseEvent | React.FormEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (editTitleText.trim()) {
      onRenameSession(id, editTitleText.trim());
    }
    setEditingSessionId(null);
  };

  const cancelEditing = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(null);
  };

  const handleExportChats = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(sessions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `sakaeo-ai-chats-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const renderSessionItem = (s: ChatSession) => {
    const isActive = s.id === activeSessionId;
    const isEditing = s.id === editingSessionId;

    return (
      <div
        key={s.id}
        id={`session-item-${s.id}`}
        onClick={() => {
          onSelectSession(s.id);
          onCloseMobile();
        }}
        className={`group relative flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all cursor-pointer select-none mb-1 ${
          isActive
            ? 'bg-[#212121] text-[#ececec] font-medium border border-[#2f2f2f]'
            : 'text-[#999] hover:bg-[#212121] hover:text-[#ececec]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
          {s.pinned ? (
            <Pin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#10a37f]' : 'text-[#666]'}`} />
          )}

          {isEditing ? (
            <form onSubmit={(e) => saveEditing(s.id, e)} className="flex items-center gap-1 flex-1 min-w-0" onClick={e => e.stopPropagation()}>
              <input
                id={`edit-session-input-${s.id}`}
                type="text"
                value={editTitleText}
                onChange={e => setEditTitleText(e.target.value)}
                autoFocus
                className="w-full bg-[#0b0d0e] border border-[#10a37f] rounded px-1.5 py-0.5 text-xs text-[#ececec] focus:outline-none"
              />
              <button
                id={`save-session-name-btn-${s.id}`}
                type="button"
                onClick={(e) => saveEditing(s.id, e)}
                className="p-1 hover:text-[#10a37f] text-[#888]"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                id={`cancel-session-name-btn-${s.id}`}
                type="button"
                onClick={cancelEditing}
                className="p-1 hover:text-rose-400 text-[#888]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <span className="truncate text-xs tracking-tight">{s.title || 'บทสนทนาใหม่'}</span>
          )}
        </div>

        {!isEditing && (
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              id={`pin-session-btn-${s.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePinSession(s.id);
              }}
              title={s.pinned ? 'ยกเลิกการปักหมุด' : 'ปักหมุด'}
              className="p-1 text-[#888] hover:text-amber-400 rounded hover:bg-[#2f2f2f]"
            >
              {s.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
            </button>
            <button
              id={`rename-session-btn-${s.id}`}
              onClick={(e) => startEditing(s, e)}
              title="เปลี่ยนชื่อ"
              className="p-1 text-[#888] hover:text-[#10a37f] rounded hover:bg-[#2f2f2f]"
            >
              <Edit2 className="w-3 h-3" />
            </button>
            <button
              id={`delete-session-btn-${s.id}`}
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('คุณต้องการลบบทสนทนานี้หรือไม่?')) {
                  onDeleteSession(s.id);
                }
              }}
              title="ลบแชท"
              className="p-1 text-[#888] hover:text-rose-400 rounded hover:bg-[#2f2f2f]"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          id="sidebar-mobile-backdrop"
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        id="app-sidebar"
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 w-72 bg-[#171717] border-r border-[#2f2f2f] text-[#ececec] flex flex-col transition-transform duration-200 ease-in-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header Branding */}
        <div className="p-4 border-b border-[#2f2f2f]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#10a37f] flex items-center justify-center text-white font-bold shadow-md">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400">
                    Sakaeo AI
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-rose-500/20 text-rose-300 uppercase border border-rose-500/40">
                    BETA
                  </span>
                </h1>
                <p className="text-[11px] text-[#888]">
                  ผู้ช่วยเที่ยว 9 อำเภอสระแก้ว
                </p>
              </div>
            </div>

            <button
              id="sidebar-mobile-close-btn"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-[#888] hover:text-[#ececec] rounded-lg hover:bg-[#212121]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            id="new-chat-sidebar-btn"
            onClick={() => {
              onNewChat(currentDistrictFilter);
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-[#2f2f2f] hover:bg-[#212121] active:scale-[0.99] text-[#ececec] transition-colors text-sm font-medium cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Plus className="w-4 h-4 text-[#10a37f]" />
              <span>เริ่มแชทใหม่</span>
            </span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] bg-[#212121] rounded text-[#888] border border-[#2f2f2f]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Feature Launchers */}
        <div className="px-3 py-2 border-b border-[#2f2f2f] space-y-1">
          <button
            id="open-trip-planner-btn"
            onClick={() => {
              onOpenTripPlanner();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#999] hover:bg-[#212121] hover:text-[#ececec] transition-colors text-left"
          >
            <span className="flex items-center gap-2">
              <Compass className="w-3.5 h-3.5 text-[#10a37f]" />
              <span>วางแผนทริปท่องเที่ยว (AI Planner)</span>
            </span>
            <ChevronRight className="w-3 h-3 text-[#666]" />
          </button>

          <button
            id="open-map-btn"
            onClick={() => {
              onOpenMap();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#999] hover:bg-[#212121] hover:text-[#ececec] transition-colors text-left"
          >
            <span className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-rose-400" />
              <span>แผนที่ 9 อำเภอ & จุดพิกัด</span>
            </span>
            <ChevronRight className="w-3 h-3 text-[#666]" />
          </button>

          <button
            id="open-knowledge-base-btn"
            onClick={() => {
              onOpenKnowledgeBase();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#999] hover:bg-[#212121] hover:text-[#ececec] transition-colors text-left"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span>ฐานข้อมูลสระแก้ว (40+ พิกัดจริง)</span>
            </span>
            <ChevronRight className="w-3 h-3 text-[#666]" />
          </button>

          {onOpenPhotoGallery && (
            <button
              id="open-photo-gallery-btn"
              onClick={() => {
                onOpenPhotoGallery();
                onCloseMobile();
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#999] hover:bg-[#212121] hover:text-[#ececec] transition-colors text-left"
            >
              <span className="flex items-center gap-2">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                <span>แกลเลอรีภาพถ่ายจริง (Verified)</span>
              </span>
              <ChevronRight className="w-3 h-3 text-[#666]" />
            </button>
          )}
        </div>

        {/* District Filter Quick Selector */}
        <div className="px-3 py-2 border-b border-[#2f2f2f]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#666] uppercase tracking-wider flex items-center gap-1">
              <Filter className="w-3 h-3 text-[#888]" />
              เลือกโฟกัสอำเภอ
            </span>
            {currentDistrictFilter !== 'all' && (
              <button
                id="reset-district-filter-btn"
                onClick={() => onSelectDistrictFilter('all')}
                className="text-[10px] text-[#10a37f] hover:underline"
              >
                ดูทั้งหมด
              </button>
            )}
          </div>

          <select
            id="district-filter-select"
            value={currentDistrictFilter}
            onChange={(e) => onSelectDistrictFilter(e.target.value as DistrictName | 'all')}
            className="w-full text-xs py-1.5 px-2.5 rounded-lg bg-[#212121] border border-[#2f2f2f] text-[#ececec] focus:outline-none focus:border-[#10a37f]"
          >
            <option value="all">🗺 ทั้งหมด (ทั้ง 9 อำเภอในสระแก้ว)</option>
            {SAKAEO_DISTRICTS.map(d => (
              <option key={d.name} value={d.name}>
                📍 อ.{d.name} ({d.nameEn})
              </option>
            ))}
          </select>
        </div>

        {/* Search Input for Chats */}
        <div className="p-3 pb-1">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#666]" />
            <input
              id="sidebar-chat-search-input"
              type="text"
              placeholder="ค้นหาประวัติการแชท..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#212121] border border-[#2f2f2f] text-xs text-[#ececec] placeholder-[#666] focus:outline-none focus:border-[#10a37f]"
            />
          </div>
        </div>

        {/* Chat History List */}
        <div id="chat-history-scroll-list" className="flex-1 overflow-y-auto px-2 py-2 space-y-3">
          {filteredSessions.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#666]">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              {searchQuery ? 'ไม่พบบทสนทนาที่ค้นหา' : 'ยังไม่มีประวัติการสนทนา'}
            </div>
          ) : (
            <>
              {/* Pinned Section */}
              {pinnedSessions.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#666] px-3 py-1 uppercase tracking-wider flex items-center gap-1">
                    <Pin className="w-2.5 h-2.5 text-amber-400" />
                    ปักหมุดไว้
                  </div>
                  {pinnedSessions.map(renderSessionItem)}
                </div>
              )}

              {/* Today */}
              {todaySessions.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#666] px-3 py-1 uppercase tracking-wider">
                    วันนี้
                  </div>
                  {todaySessions.map(renderSessionItem)}
                </div>
              )}

              {/* Yesterday */}
              {yesterdaySessions.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#666] px-3 py-1 uppercase tracking-wider">
                    เมื่อวานนี้
                  </div>
                  {yesterdaySessions.map(renderSessionItem)}
                </div>
              )}

              {/* Previous 7 days */}
              {weekSessions.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#666] px-3 py-1 uppercase tracking-wider">
                    7 วันที่ผ่านมา
                  </div>
                  {weekSessions.map(renderSessionItem)}
                </div>
              )}

              {/* Older */}
              {olderSessions.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold text-[#666] px-3 py-1 uppercase tracking-wider">
                    ก่อนหน้านี้
                  </div>
                  {olderSessions.map(renderSessionItem)}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer User Profile & Actions */}
        <div className="p-4 border-t border-[#2f2f2f] bg-[#171717]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#10a37f] flex items-center justify-center text-xs font-bold text-white shadow-sm">
                SK
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-[#ececec] truncate">Sakaeo Explorer</div>
                <div className="text-[10px] text-[#666]">Local Guide Pro</div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {/* Export Chats */}
              <button
                id="export-chats-btn"
                onClick={handleExportChats}
                title="ส่งออกประวัติแชท (JSON)"
                className="p-1.5 text-[#888] hover:text-[#ececec] rounded-lg hover:bg-[#212121]"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              {/* Clear All Chats */}
              {isConfirmingClear ? (
                <div className="flex items-center gap-1">
                  <button
                    id="confirm-clear-chats-btn"
                    onClick={() => {
                      onClearAllSessions();
                      setIsConfirmingClear(false);
                    }}
                    className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px]"
                  >
                    ลบทั้งหมด
                  </button>
                  <button
                    id="cancel-clear-chats-btn"
                    onClick={() => setIsConfirmingClear(false)}
                    className="p-0.5 text-[#888]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  id="init-clear-chats-btn"
                  onClick={() => setIsConfirmingClear(true)}
                  title="ลบแชททั้งหมด"
                  className="p-1.5 text-[#888] hover:text-rose-400 rounded-lg hover:bg-[#212121]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="text-[10px] text-[#666] text-center flex items-center justify-center gap-1 pt-1 border-t border-[#2f2f2f]/60">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10a37f]"></span>
            <span>Grounded Knowledge Base (40+ สถานที่จริง)</span>
          </div>
        </div>
      </aside>
    </>
  );
};
