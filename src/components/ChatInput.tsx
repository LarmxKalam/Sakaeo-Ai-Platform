import React, { useState, useRef, useEffect } from 'react';
import { DistrictName } from '../types';
import { SAKAEO_SUGGESTED_PROMPTS } from '../data/sakaeoKnowledge';
import { Send, Square, Mic, MicOff, Sparkles, X, CornerDownLeft } from 'lucide-react';

interface ChatInputProps {
  onSendMessage: (text: string) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  districtFilter: DistrictName | 'all';
  onClearDistrictFilter: () => void;
  showSuggestions?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  isStreaming,
  onStopStreaming,
  districtFilter,
  onClearDistrictFilter,
  showSuggestions = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-grow textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [inputText]);

  // Handle Speech Recognition
  const toggleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('เบราว์เซอร์ของคุณยังไม่รองรับการพิมพ์ด้วยเสียง (Speech Recognition)');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'th-TH';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputText(prev => (prev ? prev + ' ' + transcript : transcript));
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (e) {
      console.error('Failed to start speech recognition', e);
      setIsListening(false);
    }
  };

  const handleSend = () => {
    if (isStreaming) {
      onStopStreaming();
      return;
    }

    if (!inputText.trim()) return;

    onSendMessage(inputText.trim());
    setInputText('');

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div id="chat-input-wrapper" className="w-full max-w-3xl mx-auto px-4 pb-4 pt-0 bg-gradient-to-t from-[#0b0d0e] via-[#0b0d0e] to-transparent">
      {/* Quick Suggestion Chips (when in active chat) */}
      {showSuggestions && !isStreaming && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-2 scrollbar-none no-scrollbar">
          {SAKAEO_SUGGESTED_PROMPTS.slice(0, 6).map((item, idx) => (
            <button
              key={idx}
              id={`quick-chip-prompt-${idx}`}
              onClick={() => onSendMessage(item.prompt)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#171717] hover:bg-[#212121] text-[#999] hover:text-[#ececec] border border-[#2f2f2f] text-xs transition-colors cursor-pointer"
            >
              <span>{item.icon}</span>
              <span>{item.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Input Box */}
      <div className="relative flex flex-col w-full bg-[#171717] rounded-2xl border border-[#2f2f2f] shadow-2xl focus-within:border-[#10a37f] transition-all">
        {/* District Filter Pill (if selected) */}
        {districtFilter !== 'all' && (
          <div className="px-3 pt-2.5 flex items-center gap-1.5 text-xs text-[#10a37f]">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#212121] font-medium border border-[#2f2f2f]">
              <Sparkles className="w-3 h-3 text-[#10a37f]" />
              โฟกัสอำเภอ: {districtFilter}
              <button
                id="clear-district-tag-btn"
                onClick={onClearDistrictFilter}
                className="ml-1 text-[#888] hover:text-[#ececec]"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          </div>
        )}

        {/* Textarea */}
        <textarea
          id="main-chat-textarea"
          ref={textareaRef}
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="ถามข้อมูลท่องเที่ยว อาหาร ที่พัก ปราสาทสด๊กก็อกธม หรือให้ AI จัดทริปสระแก้ว..."
          rows={1}
          className="w-full bg-transparent px-4 pt-3.5 pb-2 text-[#ececec] placeholder-[#666] text-sm resize-none focus:outline-none max-h-44 min-h-[48px]"
        />

        {/* Action Toolbar */}
        <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
          {/* Voice Input Button */}
          <div className="flex items-center gap-1">
            <button
              id="voice-speech-input-btn"
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'กำลังฟังเสียง... (คลิกเพื่อหยุด)' : 'พิมพ์ด้วยเสียงพูดภาษาไทย'}
              className={`p-2 rounded-lg transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30'
                  : 'text-[#888] hover:text-[#ececec] hover:bg-[#212121]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {isListening && (
              <span className="text-xs text-rose-400 font-medium animate-pulse">
                กำลังฟังเสียงภาษาไทย...
              </span>
            )}
          </div>

          {/* Right Action (Send or Stop) */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block text-[11px] text-[#666]">
              <kbd className="px-1 py-0.5 bg-[#212121] text-[#888] rounded border border-[#2f2f2f] text-[10px]">
                Enter
              </kbd>{' '}
              เพื่อส่ง
            </span>

            {isStreaming ? (
              <button
                id="stop-streaming-btn"
                onClick={onStopStreaming}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#212121] hover:bg-[#2a2a2a] border border-[#2f2f2f] text-[#ececec] text-xs font-medium transition-all shadow-sm cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current text-rose-400" />
                <span>หยุดสร้าง</span>
              </button>
            ) : (
              <button
                id="send-message-btn"
                onClick={handleSend}
                disabled={!inputText.trim()}
                className={`p-2 rounded-lg text-white transition-all cursor-pointer ${
                  inputText.trim()
                    ? 'bg-[#10a37f] hover:bg-[#0e906f] active:scale-95 shadow-md shadow-[#10a37f]/20'
                    : 'bg-[#212121] text-[#555] border border-[#2f2f2f] cursor-not-allowed'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-2 text-center text-[10px] text-[#666]">
        Sakaeo AI Local Guide อ้างอิงข้อมูลจริง 9 อำเภอ • โปรดตรวจสอบเวลาทำการและข้อกำหนดก่อนออกเดินทาง
      </div>
    </div>
  );
};
