import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatCanvas } from './components/ChatCanvas';
import { ChatInput } from './components/ChatInput';
import { TripPlannerModal } from './components/TripPlannerModal';
import { KnowledgeBaseModal } from './components/KnowledgeBaseModal';
import { SakaeoMapModal } from './components/SakaeoMapModal';
import { PhotoGalleryModal } from './components/PhotoGalleryModal';
import { ChatSession, ChatMessage, DistrictName, KnowledgeItem } from './types';
import { streamClientGroundedChat } from './utils/clientAiService';
import {
  createNewSession,
  loadStoredSessions,
  saveStoredSessions,
  loadActiveSessionId,
  saveActiveSessionId,
  loadStoredTheme,
  saveStoredTheme,
} from './utils/storage';

export function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [districtFilter, setDistrictFilter] = useState<DistrictName | 'all'>('all');
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Modals state
  const [isTripPlannerOpen, setIsTripPlannerOpen] = useState<boolean>(false);
  const [isKnowledgeBaseOpen, setIsKnowledgeBaseOpen] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState<boolean>(false);
  const [galleryInitialPlaceId, setGalleryInitialPlaceId] = useState<string | undefined>(undefined);
  const [selectedMapPlace, setSelectedMapPlace] = useState<KnowledgeItem | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Initialize theme & load sessions from storage on mount
  useEffect(() => {
    const savedTheme = loadStoredTheme();
    setTheme(savedTheme);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const loadedSessions = loadStoredSessions();
    if (loadedSessions.length > 0) {
      setSessions(loadedSessions);
      const savedActiveId = loadActiveSessionId();
      if (savedActiveId && loadedSessions.some(s => s.id === savedActiveId)) {
        setActiveSessionId(savedActiveId);
        const active = loadedSessions.find(s => s.id === savedActiveId);
        if (active?.districtFilter) setDistrictFilter(active.districtFilter);
      } else {
        setActiveSessionId(loadedSessions[0].id);
        if (loadedSessions[0]?.districtFilter) setDistrictFilter(loadedSessions[0].districtFilter);
      }
    } else {
      const initial = createNewSession('all');
      setSessions([initial]);
      setActiveSessionId(initial.id);
      saveStoredSessions([initial]);
      saveActiveSessionId(initial.id);
    }
  }, []);

  // Save sessions to localStorage whenever sessions state changes
  useEffect(() => {
    if (sessions.length > 0) {
      saveStoredSessions(sessions);
    }
  }, [sessions]);

  // Global Keyboard Shortcuts (⌘K for new chat)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        handleNewChat(districtFilter);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [districtFilter]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || sessions[0];

  const handleToggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    saveStoredTheme(newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleNewChat = (district: DistrictName | 'all' = 'all') => {
    if (isStreaming) handleStopStreaming();
    const newSession = createNewSession(district);
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    saveActiveSessionId(newSession.id);
  };

  const handleSelectSession = (id: string) => {
    if (isStreaming) handleStopStreaming();
    setActiveSessionId(id);
    saveActiveSessionId(id);
    const target = sessions.find(s => s.id === id);
    if (target?.districtFilter) {
      setDistrictFilter(target.districtFilter);
    }
  };

  const handleDeleteSession = (id: string) => {
    setSessions(prev => {
      const next = prev.filter(s => s.id !== id);
      if (next.length === 0) {
        const fresh = createNewSession(districtFilter);
        setActiveSessionId(fresh.id);
        saveActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(next[0].id);
        saveActiveSessionId(next[0].id);
      }
      return next;
    });
  };

  const handleRenameSession = (id: string, newTitle: string) => {
    setSessions(prev =>
      prev.map(s => (s.id === id ? { ...s, title: newTitle, updatedAt: Date.now() } : s))
    );
  };

  const handleTogglePinSession = (id: string) => {
    setSessions(prev =>
      prev.map(s => (s.id === id ? { ...s, pinned: !s.pinned } : s))
    );
  };

  const handleClearAllSessions = () => {
    if (isStreaming) handleStopStreaming();
    const fresh = createNewSession('all');
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    saveActiveSessionId(fresh.id);
    saveStoredSessions([fresh]);
  };

  const handleClearCurrentMessages = () => {
    if (!activeSession) return;
    if (isStreaming) handleStopStreaming();
    setSessions(prev =>
      prev.map(s => (s.id === activeSession.id ? { ...s, messages: [], updatedAt: Date.now() } : s))
    );
  };

  const handleSelectDistrictFilter = (district: DistrictName | 'all') => {
    setDistrictFilter(district);
    if (activeSession) {
      setSessions(prev =>
        prev.map(s => (s.id === activeSession.id ? { ...s, districtFilter: district } : s))
      );
    }
  };

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !activeSession || isStreaming) return;

    const userMessageId = 'msg_user_' + Date.now();
    const assistantMessageId = 'msg_ast_' + Date.now();

    const userMessage: ChatMessage = {
      id: userMessageId,
      role: 'user',
      content: text.trim(),
      timestamp: Date.now(),
    };

    const initialAssistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    // Calculate auto session title from first user query
    let updatedTitle = activeSession.title;
    if (activeSession.messages.length === 0 || activeSession.title === 'บทสนทนาใหม่') {
      updatedTitle = text.slice(0, 30) + (text.length > 30 ? '...' : '');
    }

    const newMessagesList = [...activeSession.messages, userMessage, initialAssistantMessage];

    setSessions(prev =>
      prev.map(s =>
        s.id === activeSession.id
          ? {
              ...s,
              title: updatedTitle,
              messages: newMessagesList,
              updatedAt: Date.now(),
            }
          : s
      )
    );

    setIsStreaming(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      let apiSucceeded = false;
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [...activeSession.messages, userMessage],
            districtFilter,
          }),
          signal: controller.signal,
        });

        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let streamedContent = '';
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data: ')) {
                try {
                  const data = JSON.parse(trimmed.slice(6));

                  if (data.type === 'chunk') {
                    streamedContent += data.text;
                    setSessions(prev =>
                      prev.map(s => {
                        if (s.id !== activeSession.id) return s;
                        const msgs = s.messages.map(m => {
                          if (m.id === assistantMessageId) {
                            return { ...m, content: streamedContent };
                          }
                          return m;
                        });
                        return { ...s, messages: msgs, updatedAt: Date.now() };
                      })
                    );
                  } else if (data.type === 'done') {
                    setSessions(prev =>
                      prev.map(s => {
                        if (s.id !== activeSession.id) return s;
                        const msgs = s.messages.map(m => {
                          if (m.id === assistantMessageId) {
                            return {
                              ...m,
                              content: streamedContent || data.fullText,
                              sources: data.sources || [],
                              confidenceScore: data.confidenceScore || 98,
                              category: data.category || 'attraction',
                              lastUpdated: data.lastUpdated || new Date().toISOString().split('T')[0],
                            };
                          }
                          return m;
                        });
                        return { ...s, messages: msgs, updatedAt: Date.now() };
                      })
                    );
                    apiSucceeded = true;
                  } else if (data.type === 'error') {
                    console.warn('Backend returned SSE error:', data.error);
                  }
                } catch (e: any) {
                  console.warn('Error parsing SSE chunk:', e);
                }
              }
            }
          }
        }
      } catch (fetchErr: any) {
        if (fetchErr.name === 'AbortError') throw fetchErr;
        console.warn('Backend /api/chat not reachable or failed, using client-side grounded guide engine:', fetchErr);
      }

      // If backend API did not complete (e.g. Vercel static deployment, missing backend, or network error), use client engine
      if (!apiSucceeded) {
        let clientStreamedContent = '';
        await streamClientGroundedChat({
          userQuery: text.trim(),
          districtFilter,
          signal: controller.signal,
          onChunk: (chunk: string) => {
            clientStreamedContent += chunk;
            setSessions(prev =>
              prev.map(s => {
                if (s.id !== activeSession.id) return s;
                const msgs = s.messages.map(m => {
                  if (m.id === assistantMessageId) {
                    return { ...m, content: clientStreamedContent };
                  }
                  return m;
                });
                return { ...s, messages: msgs, updatedAt: Date.now() };
              })
            );
          },
          onDone: (result) => {
            setSessions(prev =>
              prev.map(s => {
                if (s.id !== activeSession.id) return s;
                const msgs = s.messages.map(m => {
                  if (m.id === assistantMessageId) {
                    return {
                      ...m,
                      content: clientStreamedContent || result.fullText,
                      sources: result.sources,
                      confidenceScore: result.confidenceScore,
                      category: result.category,
                      lastUpdated: result.lastUpdated,
                    };
                  }
                  return m;
                });
                return { ...s, messages: msgs, updatedAt: Date.now() };
              })
            );
          }
        });
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Stream generation was aborted by user');
      } else {
        console.error('Chat stream failed:', err);
        setSessions(prev =>
          prev.map(s => {
            if (s.id !== activeSession.id) return s;
            const msgs = s.messages.map(m => {
              if (m.id === assistantMessageId) {
                return {
                  ...m,
                  content:
                    m.content ||
                    '⚠️ ขออภัยค่ะ/ครับ เกิดข้อผิดพลาดในการเชื่อมต่อกับ AI กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือลองส่งคำถามใหม่อีกครั้ง',
                };
              }
              return m;
            });
            return { ...s, messages: msgs, updatedAt: Date.now() };
          })
        );
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const handleRegenerate = () => {
    if (!activeSession || activeSession.messages.length === 0 || isStreaming) return;
    const lastUserMessage = [...activeSession.messages].reverse().find(m => m.role === 'user');
    if (!lastUserMessage) return;

    // Remove the last assistant message
    setSessions(prev =>
      prev.map(s => {
        if (s.id !== activeSession.id) return s;
        const filteredMsgs = s.messages.filter(m => m.role !== 'assistant' || m.id !== s.messages[s.messages.length - 1]?.id);
        return { ...s, messages: filteredMsgs };
      })
    );

    // Resend user prompt
    handleSendMessage(lastUserMessage.content);
  };

  const handleOpenMapWithPlace = (place?: KnowledgeItem) => {
    setSelectedMapPlace(place || null);
    setIsMapOpen(true);
  };

  const handleOpenPhotoGallery = (placeId?: string) => {
    setGalleryInitialPlaceId(placeId);
    setIsPhotoGalleryOpen(true);
  };

  return (
    <div id="sakaeo-app-root" className="flex h-screen w-screen overflow-hidden bg-[#0b0d0e] text-[#ececec] font-sans antialiased">
      {/* Open WebUI styled Sidebar */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
        onTogglePinSession={handleTogglePinSession}
        onClearAllSessions={handleClearAllSessions}
        currentDistrictFilter={districtFilter}
        onSelectDistrictFilter={handleSelectDistrictFilter}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
        onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
        onOpenMap={() => handleOpenMapWithPlace()}
        onOpenPhotoGallery={() => handleOpenPhotoGallery()}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Chat Interface */}
      <main id="main-content-area" className="flex-1 flex flex-col h-full min-w-0 overflow-hidden relative">
        <ChatCanvas
          messages={activeSession?.messages || []}
          isStreaming={isStreaming}
          onSendMessage={handleSendMessage}
          onRegenerate={handleRegenerate}
          onClearMessages={handleClearCurrentMessages}
          districtFilter={districtFilter}
          onSelectDistrictFilter={handleSelectDistrictFilter}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(true)}
          onOpenTripPlanner={() => setIsTripPlannerOpen(true)}
          onOpenKnowledgeBase={() => setIsKnowledgeBaseOpen(true)}
          onOpenMap={place => handleOpenMapWithPlace(place)}
          onOpenPhotoGallery={() => handleOpenPhotoGallery()}
        />

        {/* Input Bar */}
        <ChatInput
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={handleStopStreaming}
          districtFilter={districtFilter}
          onClearDistrictFilter={() => handleSelectDistrictFilter('all')}
          showSuggestions={(activeSession?.messages || []).length > 0}
        />
      </main>

      {/* Modals */}
      <TripPlannerModal
        isOpen={isTripPlannerOpen}
        onClose={() => setIsTripPlannerOpen(false)}
        onApplyPlanToChat={planPrompt => handleSendMessage(planPrompt)}
      />

      <KnowledgeBaseModal
        isOpen={isKnowledgeBaseOpen}
        onClose={() => setIsKnowledgeBaseOpen(false)}
        onAskAboutPlace={prompt => handleSendMessage(prompt)}
        onOpenPhotoGallery={placeId => handleOpenPhotoGallery(placeId)}
      />

      <SakaeoMapModal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onSelectPlaceToChat={prompt => handleSendMessage(prompt)}
        selectedPlace={selectedMapPlace}
      />

      <PhotoGalleryModal
        isOpen={isPhotoGalleryOpen}
        onClose={() => setIsPhotoGalleryOpen(false)}
        onSelectPlaceToChat={prompt => handleSendMessage(prompt)}
        onOpenMapPlace={place => {
          handleOpenMapWithPlace(place);
          setIsPhotoGalleryOpen(false);
        }}
        initialPlaceId={galleryInitialPlaceId}
      />
    </div>
  );
}

export default App;
