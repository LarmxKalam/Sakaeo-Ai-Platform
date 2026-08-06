import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatMessage, DistrictName, KnowledgeItem } from '../types';
import { SAKAEO_SUGGESTED_PROMPTS } from '../data/sakaeoKnowledge';
import { SourceCitationCard } from './SourceCitationCard';
import { speakText, stopSpeaking, isSpeaking } from '../utils/speech';
import {
  Menu,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
  Compass,
  MapPin,
  BookOpen,
  ArrowDown,
  Trash2,
  Share2,
  AlertCircle,
  AlertTriangle,
  X,
  ThumbsUp,
  ThumbsDown,
  Navigation,
  Camera
} from 'lucide-react';

interface ChatCanvasProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onSendMessage: (text: string) => void;
  onRegenerate: () => void;
  onClearMessages: () => void;
  districtFilter: DistrictName | 'all';
  onSelectDistrictFilter: (district: DistrictName | 'all') => void;
  onToggleMobileSidebar: () => void;
  onOpenTripPlanner: () => void;
  onOpenKnowledgeBase: () => void;
  onOpenMap: (place?: KnowledgeItem) => void;
  onOpenPhotoGallery?: () => void;
}

export const ChatCanvas: React.FC<ChatCanvasProps> = ({
  messages,
  isStreaming,
  onSendMessage,
  onRegenerate,
  onClearMessages,
  districtFilter,
  onSelectDistrictFilter,
  onToggleMobileSidebar,
  onOpenTripPlanner,
  onOpenKnowledgeBase,
  onOpenMap,
  onOpenPhotoGallery,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState<boolean>(false);
  const [userScrolledUp, setUserScrolledUp] = useState<boolean>(false);
  const [feedbackState, setFeedbackState] = useState<Record<string, 'up' | 'down'>>({});
  const [isBetaBannerDismissed, setIsBetaBannerDismissed] = useState<boolean>(false);

  // Auto-scroll to bottom during message arrival unless user scrolled up
  useEffect(() => {
    if (!userScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isStreaming, userScrolledUp]);

  // Handle scroll events
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 120;
    setShowScrollBottomBtn(!isNearBottom);
    setUserScrolledUp(!isNearBottom);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setUserScrolledUp(false);
    setShowScrollBottomBtn(false);
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(id);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleToggleSpeech = (id: string, text: string) => {
    if (speakingMessageId === id) {
      stopSpeaking();
      setSpeakingMessageId(null);
    } else {
      stopSpeaking();
      const started = speakText(
        text,
        () => setSpeakingMessageId(id),
        () => setSpeakingMessageId(null),
        () => setSpeakingMessageId(null)
      );
      if (!started) {
        setSpeakingMessageId(null);
      }
    }
  };

  const handleFeedback = (msgId: string, type: 'up' | 'down') => {
    setFeedbackState(prev => ({
      ...prev,
      [msgId]: prev[msgId] === type ? undefined : type
    }));
  };

  return (
    <div id="chat-canvas-container" className="flex-1 flex flex-col h-full overflow-hidden bg-[#0b0d0e] text-[#ececec] relative">
      {/* Top Header Bar */}
      <header
        id="chat-header-bar"
        className="h-14 px-6 border-b border-[#2f2f2f] flex items-center justify-between gap-2 shrink-0 bg-[#0b0d0e]/80 backdrop-blur-md z-10"
      >
        <div className="flex items-center gap-2.5">
          {/* Mobile Sidebar Hamburger */}
          <button
            id="mobile-sidebar-toggle-btn"
            onClick={onToggleMobileSidebar}
            className="lg:hidden p-2 rounded-lg text-[#888] hover:text-[#ececec] hover:bg-[#212121] transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Active Model / System Badge */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#171717] text-xs font-semibold text-[#ececec] border border-[#2f2f2f]">
              <Sparkles className="w-3.5 h-3.5 text-[#10a37f]" />
              <span>Sakaeo Local Guide</span>
              <span className="text-[10px] text-[#10a37f] font-normal">
                (Gemini 2.5 Flash + RAG)
              </span>
            </div>

            {districtFilter !== 'all' && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#212121] text-[#10a37f] text-xs font-medium border border-[#2f2f2f]">
                <MapPin className="w-3 h-3 text-rose-400" />
                อ.{districtFilter}
              </span>
            )}
          </div>
        </div>

        {/* Right Top Quick Action Launchers */}
        <div className="flex items-center gap-1.5">
          <button
            id="top-trip-planner-btn"
            onClick={onOpenTripPlanner}
            title="วางแผนทริปท่องเที่ยว"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#999] hover:text-[#ececec] hover:bg-[#212121] transition-colors cursor-pointer border border-transparent hover:border-[#2f2f2f]"
          >
            <Compass className="w-4 h-4 text-[#10a37f]" />
            <span className="hidden md:inline">วางแผนทริป</span>
          </button>

          <button
            id="top-map-btn"
            onClick={() => onOpenMap()}
            title="เปิดแผนที่ 9 อำเภอ"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#999] hover:text-[#ececec] hover:bg-[#212121] transition-colors cursor-pointer border border-transparent hover:border-[#2f2f2f]"
          >
            <MapPin className="w-4 h-4 text-rose-400" />
            <span className="hidden md:inline">แผนที่ & พิกัด</span>
          </button>

          <button
            id="top-kb-btn"
            onClick={onOpenKnowledgeBase}
            title="ดูฐานข้อมูลจริง 9 อำเภอ"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#999] hover:text-[#ececec] hover:bg-[#212121] transition-colors cursor-pointer border border-transparent hover:border-[#2f2f2f]"
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline">ฐานข้อมูล</span>
          </button>

          {onOpenPhotoGallery && (
            <button
              id="top-gallery-btn"
              onClick={onOpenPhotoGallery}
              title="ดูแกลเลอรีภาพถ่ายจริง จ.สระแก้ว"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#999] hover:text-[#ececec] hover:bg-[#212121] transition-colors cursor-pointer border border-transparent hover:border-[#2f2f2f]"
            >
              <Camera className="w-4 h-4 text-emerald-400" />
              <span className="hidden md:inline">ภาพถ่ายจริง</span>
            </button>
          )}

          {messages.length > 0 && (
            <button
              id="top-clear-chat-btn"
              onClick={() => {
                if (confirm('คุณต้องการล้างข้อความในบทสนทนานี้หรือไม่?')) {
                  onClearMessages();
                }
              }}
              title="ล้างข้อความในแชทนี้"
              className="p-2 text-[#888] hover:text-rose-400 rounded-lg hover:bg-[#212121] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Red Warning Notice Banner: Beta Version Testing */}
      {!isBetaBannerDismissed && (
        <div
          id="beta-version-warning-banner"
          role="alert"
          className="bg-rose-950/80 border-b border-rose-500/40 text-rose-200 px-4 py-2.5 text-xs flex items-center justify-between gap-3 shrink-0 shadow-md backdrop-blur-sm z-10 animate-in fade-in duration-200"
        >
          <div className="flex items-center gap-2.5 min-w-0 max-w-4xl">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-rose-200">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-300 font-bold text-[10px] tracking-wider border border-rose-500/50 shrink-0">
                BETA VERSION
              </span>
              <span className="font-semibold text-[11px] sm:text-xs text-rose-100">
                ⚠️ ข้อความแจ้งเตือน: ระบบกำลังอยู่ในกระบวนการทดสอบ Beta Version อาจพบข้อผิดพลาดเเละข้อมูลที่ไม่ถูกต้องในบางฟีเจอร์
              </span>
            </div>
          </div>
          <button
            id="dismiss-beta-banner-btn"
            onClick={() => setIsBetaBannerDismissed(true)}
            title="ปิดการแจ้งเตือนนี้"
            className="p-1 rounded text-rose-400/80 hover:text-rose-200 hover:bg-rose-900/50 transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div
        id="messages-scroll-container"
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6"
      >
        {messages.length === 0 ? (
          /* ================= Empty State Hero ================= */
          <div id="chat-hero-empty-state" className="max-w-3xl mx-auto my-auto text-center py-8 px-4 animate-in fade-in duration-300">
            {/* Guide Emblem */}
            <div className="w-14 h-14 rounded-2xl bg-[#10a37f] flex items-center justify-center text-white mx-auto mb-4 shadow-xl">
              <Sparkles className="w-7 h-7" />
            </div>

            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#ececec] mb-2">
              Sakaeo AI Local Guide
            </h2>
            <p className="text-sm text-[#888] max-w-lg mx-auto mb-5 leading-relaxed">
              ผู้ช่วยข้อมูลและวางแผนท่องเที่ยวจังหวัดสระแก้วอัจฉริยะ ครอบคลุมทั้ง 9 อำเภอ
              เชื่อมโยงฐานข้อมูลสถานที่จริง พิกัด GPS อาหารญวน แหล่งช้อปปิ้ง และ Unseen
            </p>

            {/* Red Warning Card in Hero */}
            <div
              id="hero-beta-warning-card"
              className="mb-8 p-3.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-3 text-left max-w-xl mx-auto shadow-sm"
            >
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <div>
                <div className="font-bold text-rose-300 flex items-center gap-1.5 text-[11px] uppercase tracking-wider mb-0.5">
                  <span>ข้อความแจ้งเตือนสถานะระบบ</span>
                  <span className="px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-200 text-[10px] font-semibold border border-rose-500/50">
                    BETA
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs text-rose-100 font-medium leading-relaxed">
                  ระบบกำลังอยู่ในกระบวนการทดสอบ Beta Version อาจพบข้อผิดพลาดเเละข้อมูลที่ไม่ถูกต้องในบางฟีเจอร์
                </div>
              </div>
            </div>

            {/* Suggested Prompt Cards Grid */}
            <div className="text-left mb-4">
              <span className="text-xs font-bold text-[#666] uppercase tracking-wider block mb-3 text-center">
                คำถามแนะนำยอดนิยม:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
                {SAKAEO_SUGGESTED_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    id={`hero-prompt-card-${idx}`}
                    onClick={() => onSendMessage(item.prompt)}
                    className="p-3.5 rounded-xl bg-[#171717] hover:bg-[#212121] border border-[#2f2f2f] hover:border-[#10a37f]/50 text-left transition-all group flex items-start gap-3 shadow-sm cursor-pointer"
                  >
                    <span className="text-xl shrink-0 mt-0.5">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-[#ececec] group-hover:text-[#10a37f] transition-colors">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[#888] line-clamp-1 mt-0.5">
                        {item.prompt}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* ================= Message Stream View ================= */
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const isLast = index === messages.length - 1;
              const isStreamingMessage = isLast && isStreaming && !isUser;

              return (
                <div
                  key={msg.id || index}
                  id={`message-bubble-${msg.id || index}`}
                  className={`flex gap-3 md:gap-4 ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in duration-150`}
                >
                  {/* Assistant Avatar */}
                  {!isUser && (
                    <div className="w-8 h-8 rounded-lg bg-[#10a37f] flex items-center justify-center text-white shrink-0 mt-1 shadow-sm">
                      <Bot className="w-4 h-4" />
                    </div>
                  )}

                  {/* Message Content Container */}
                  <div
                    className={`max-w-[85%] md:max-w-[80%] rounded-2xl p-4 transition-all ${
                      isUser
                        ? 'bg-[#212121] text-[#ececec] border border-[#2f2f2f] rounded-tr-xs shadow-md'
                        : 'bg-[#171717] text-[#ececec] rounded-tl-xs border border-[#2f2f2f] shadow-sm'
                    }`}
                  >
                    {/* Message Body */}
                    {isUser ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : (
                      <div className="prose prose-invert max-w-none text-sm leading-7 break-words text-[#ececec]">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            table: ({ node, ...props }) => (
                              <div className="overflow-x-auto my-3 rounded-lg border border-[#2f2f2f]">
                                <table className="min-w-full text-xs divide-y divide-[#2f2f2f]" {...props} />
                              </div>
                            ),
                            th: ({ node, ...props }) => (
                              <th className="px-3 py-2 bg-[#212121] font-semibold text-[#ececec] text-left border border-[#2f2f2f]" {...props} />
                            ),
                            td: ({ node, ...props }) => (
                              <td className="px-3 py-2 text-[#ccc] border border-[#2f2f2f]" {...props} />
                            ),
                            a: ({ node, ...props }) => (
                              <a className="text-[#10a37f] underline font-medium hover:opacity-80" target="_blank" rel="noopener noreferrer" {...props} />
                            ),
                            code: ({ node, className, children, ...props }) => (
                              <code className="px-1.5 py-0.5 rounded bg-[#0b0d0e] text-emerald-400 font-mono text-xs border border-[#2f2f2f]" {...props}>
                                {children}
                              </code>
                            ),
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>

                        {/* Streaming cursor indicator */}
                        {isStreamingMessage && (
                          <span className="inline-block w-2 h-4 ml-1 bg-[#10a37f] animate-pulse align-middle" />
                        )}

                        {/* Grounded Sources Citation Card */}
                        {msg.sources && msg.sources.length > 0 && !isStreamingMessage && (
                          <SourceCitationCard
                            sources={msg.sources}
                            confidenceScore={msg.confidenceScore}
                            category={msg.category}
                            lastUpdated={msg.lastUpdated}
                            onSelectPlace={(place) => onOpenMap(place)}
                          />
                        )}
                      </div>
                    )}

                    {/* Assistant Message Actions Toolbar */}
                    {!isUser && !isStreamingMessage && (
                      <div className="mt-3 pt-2 border-t border-[#2f2f2f] flex items-center justify-between gap-2 text-xs text-[#888]">
                        <div className="flex items-center gap-1">
                          {/* Copy */}
                          <button
                            id={`copy-msg-btn-${msg.id}`}
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            title="คัดลอกข้อความ"
                            className="p-1.5 rounded hover:bg-[#212121] text-[#888] hover:text-[#ececec] transition-colors"
                          >
                            {copiedMessageId === msg.id ? (
                              <Check className="w-3.5 h-3.5 text-[#10a37f]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Text to Speech */}
                          <button
                            id={`tts-msg-btn-${msg.id}`}
                            onClick={() => handleToggleSpeech(msg.id, msg.content)}
                            title={speakingMessageId === msg.id ? 'หยุดอ่าน' : 'อ่านออกเสียง (ภาษาไทย)'}
                            className={`p-1.5 rounded transition-colors ${
                              speakingMessageId === msg.id
                                ? 'bg-[#10a37f]/20 text-[#10a37f]'
                                : 'hover:bg-[#212121] text-[#888] hover:text-[#ececec]'
                            }`}
                          >
                            {speakingMessageId === msg.id ? (
                              <VolumeX className="w-3.5 h-3.5 text-[#10a37f] animate-pulse" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Regenerate on latest assistant message */}
                          {isLast && (
                            <button
                              id="regenerate-last-msg-btn"
                              onClick={onRegenerate}
                              title="สร้างคำตอบใหม่ (Regenerate)"
                              className="p-1.5 rounded hover:bg-[#212121] text-[#888] hover:text-[#10a37f] transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Thumbs Up / Down Feedback */}
                        <div className="flex items-center gap-1">
                          <button
                            id={`thumb-up-btn-${msg.id}`}
                            onClick={() => handleFeedback(msg.id, 'up')}
                            title="ข้อมูลมีประโยชน์"
                            className={`p-1.5 rounded transition-colors ${
                              feedbackState[msg.id] === 'up'
                                ? 'text-[#10a37f]'
                                : 'text-[#888] hover:text-[#ececec]'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`thumb-down-btn-${msg.id}`}
                            onClick={() => handleFeedback(msg.id, 'down')}
                            title="ข้อมูลยังไม่ตรงใจ"
                            className={`p-1.5 rounded transition-colors ${
                              feedbackState[msg.id] === 'down'
                                ? 'text-rose-400'
                                : 'text-[#888] hover:text-[#ececec]'
                            }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* User Avatar */}
                  {isUser && (
                    <div className="w-8 h-8 rounded-lg bg-[#4a5568] flex items-center justify-center text-white font-bold text-xs shrink-0 mt-1">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottomBtn && (
        <button
          id="scroll-to-bottom-floating-btn"
          onClick={scrollToBottom}
          className="absolute bottom-20 right-8 p-2.5 rounded-full bg-[#171717] border border-[#2f2f2f] hover:bg-[#212121] text-[#ececec] shadow-lg transition-all z-20 cursor-pointer animate-in fade-in duration-200"
          title="เลื่อนลงล่างสุด"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
