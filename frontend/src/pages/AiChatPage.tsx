import { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import { useChatSessions } from '../hooks/useChatSessions';
import { useOpenRouterModels } from '../hooks/useOpenRouterModels';
import { useChatStreaming } from '../hooks/useChatStreaming';
import { ChatSidebar } from '../components/aichat/layout/ChatSidebar';
import { ChatHeader } from '../components/aichat/layout/ChatHeader';
import { ArtifactDrawer } from '../components/aichat/layout/ArtifactDrawer';
import type { ArtifactData } from '../components/aichat/layout/ArtifactDrawer';
import { MessageFeed } from '../components/aichat/messages/MessageFeed';
import { PromptInputBar } from '../components/aichat/input/PromptInputBar';
import { ImageStudioModal } from '../components/aichat/input/ImageStudioModal';
import type { ImageStudioConfig } from '../components/aichat/input/ImageStudioModal';
import { ModelSearchModal } from '../components/aichat/modals/ModelSearchModal';
import { ApiKeySettingsModal } from '../components/aichat/modals/ApiKeySettingsModal';
import { ClearConfirmModal } from '../components/aichat/modals/ClearConfirmModal';
import { DepartmentTaskKitModal } from '../components/aichat/modals/DepartmentTaskKitModal';
import { SandboxGraduationModal } from '../components/aichat/modals/SandboxGraduationModal';
import {
  ModelArenaView,
  type ArenaSlotState,
  ARENA_AVAILABLE_MODELS,
} from '../components/aichat/arena/ModelArenaView';
import { AI_SKILLS } from '../components/aichat/input/QuickToolChips';
import type { ChatAttachment } from '../lib/chat-files';
import { processChatFile } from '../lib/chat-files';
import { fetchUserWorklogContext } from '../lib/worklog-context';
import type { WorklogSummaryContext } from '../lib/worklog-context';
import { scanPii } from '../lib/pii-masker';
import {
  recordSandboxPrompt,
  recordModelVote,
} from '../lib/sandbox-telemetry';
import type { DepartmentTaskKit } from '../lib/department-task-kits';

export default function AiChatPage() {
  const { showToast } = useNotification();
  const { theme, toggleTheme } = useTheme();

  // API Key Management (Local-First)
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('openrouter_chat_api_key') || '');

  // Hooks
  const {
    sessions,
    activeSessionId,
    activeSession,
    createSession,
    selectSession,
    deleteSession,
    togglePinSession,
    clearAllSessions,
    updateSessionMessages,
  } = useChatSessions(showToast);

  const {
    selectedModel,
    setSelectedModel,
    thinkingLevel,
    setThinkingLevel,
    fetchedModels,
    isLoadingModels,
    refreshModels,
    favoriteModelIds,
    favoriteModelsList,
    toggleFavoriteModel,
    activeModelInfo,
  } = useOpenRouterModels(showToast);

  const { isGenerating, abortGeneration, executeChatStream } = useChatStreaming(showToast);

  // Input & Tools State
  const [input, setInput] = useState<string>('');
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState<boolean>(false);
  const [webSearch, setWebSearch] = useState<boolean>(false);
  const [isDrawMode, setIsDrawMode] = useState<boolean>(false);
  const [activeSkillId, setActiveSkillId] = useState<string>('none');
  const [worklogContextData, setWorklogContextData] = useState<WorklogSummaryContext | null>(null);

  // Layout & Drawers State
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [activeArtifact, setActiveArtifact] = useState<ArtifactData | null>(null);
  const [isArtifactDrawerOpen, setIsArtifactDrawerOpen] = useState<boolean>(false);

  // Modals State
  const [isModelSearchOpen, setIsModelSearchOpen] = useState<boolean>(false);
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState<boolean>(false);
  const [isImageStudioOpen, setIsImageStudioOpen] = useState<boolean>(false);
  const [clearModalType, setClearModalType] = useState<'history' | 'key' | null>(null);
  const [isTaskKitModalOpen, setIsTaskKitModalOpen] = useState<boolean>(false);
  const [isGraduationModalOpen, setIsGraduationModalOpen] = useState<boolean>(false);

  // Arena & Sandbox State
  const navigate = useNavigate();
  const [isArenaMode, setIsArenaMode] = useState<boolean>(false);
  const [arenaLayoutMode, setArenaLayoutMode] = useState<'dual' | 'tri'>('tri');
  const [isArenaGenerating, setIsArenaGenerating] = useState<boolean>(false);
  const [arenaSlots, setArenaSlots] = useState<ArenaSlotState[]>([
    {
      id: 'slot_1',
      modelId: 'anthropic/claude-3.7-sonnet',
      modelName: 'Claude Sonnet 5.5 / 3.7',
      provider: 'anthropic',
      content: '',
      status: 'idle',
    },
    {
      id: 'slot_2',
      modelId: 'google/gemini-2.5-flash',
      modelName: 'Gemini 3.8 / 2.5 Flash',
      provider: 'google',
      content: '',
      status: 'idle',
    },
    {
      id: 'slot_3',
      modelId: 'deepseek/deepseek-chat',
      modelName: 'DeepSeek V4 / V3 Flash',
      provider: 'deepseek',
      content: '',
      status: 'idle',
    },
  ]);

  // PII Scanner Result
  const piiScanResult = useMemo(() => scanPii(input), [input]);

  const handleMaskPii = useCallback(() => {
    if (piiScanResult.hasPii) {
      setInput(piiScanResult.maskedText);
      showToast(`🔒 Masking ข้อมูลส่วนบุคคล ${piiScanResult.matchesCount} จุดเรียบร้อยแล้ว`, 'success');
    }
  }, [piiScanResult, showToast]);

  // Image Studio Config
  const [imageStudioConfig, setImageStudioConfig] = useState<ImageStudioConfig>({
    engine: (localStorage.getItem('openrouter_draw_engine') as 'flux_cf' | 'openrouter') || 'openrouter',
    modelId: localStorage.getItem('openrouter_image_model') || 'google/gemini-3.1-flash-image',
    ratio: '1:1',
    style: 'none',
    intent: 'illustration',
  });

  const handleUpdateImageConfig = (newCfg: Partial<ImageStudioConfig>) => {
    setImageStudioConfig((prev) => {
      const next = { ...prev, ...newCfg };
      if (newCfg.engine) localStorage.setItem('openrouter_draw_engine', newCfg.engine);
      if (newCfg.modelId) localStorage.setItem('openrouter_image_model', newCfg.modelId);
      return next;
    });
  };

  const handleSaveApiKey = (newKey: string) => {
    setApiKey(newKey);
    localStorage.setItem('openrouter_chat_api_key', newKey);
    showToast('บันทึก OpenRouter API Key สำเร็จ!', 'success');
  };

  const handleClearApiKey = () => {
    setApiKey('');
    localStorage.removeItem('openrouter_chat_api_key');
    showToast('ลบ OpenRouter API Key เรียบร้อยแล้ว', 'success');
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast('คัดลอกข้อความแล้ว', 'success');
  };

  // Open Canvas Artifact Preview
  const handleOpenInCanvas = (content: string, title?: string) => {
    const isImg = content.startsWith('http') || content.startsWith('data:image');
    setActiveArtifact({
      id: `art_${Date.now()}`,
      type: isImg ? 'image' : 'document',
      title: title || (isImg ? 'Image Canvas' : 'Document View'),
      content,
      timestamp: new Date().toISOString(),
    });
    setIsArtifactDrawerOpen(true);
  };

  // File Upload Handler
  const handlePickFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setIsProcessingFiles(true);
    try {
      const next: ChatAttachment[] = [...pendingAttachments];
      for (const file of Array.from(fileList).slice(0, 5)) {
        if (next.length >= 5) {
          showToast('แนบได้สูงสุด 5 ไฟล์ต่อข้อความ', 'warning');
          break;
        }
        try {
          const att = await processChatFile(file);
          next.push(att);
        } catch (err: unknown) {
          const e = err as { message?: string };
          showToast(`${file.name}: ${e?.message || 'อ่านไฟล์ไม่สำเร็จ'}`, 'error');
        }
      }
      setPendingAttachments(next);
      if (next.length > pendingAttachments.length) {
        showToast(`แนบไฟล์แล้ว ${next.length - pendingAttachments.length} รายการ`, 'success');
      }
    } finally {
      setIsProcessingFiles(false);
    }
  };

  const handleRemoveAttachment = (id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  // Superpower: Fetch real user worklogs from Supabase
  const handleFetchWorklogContext = async () => {
    showToast('กำลังดึงประวัติ Worklog ของคุณจากฐานข้อมูล...', 'info');
    const result = await fetchUserWorklogContext('this_week');
    if (result && result.totalEntries > 0) {
      setWorklogContextData(result);
      showToast(`ดึงข้อมูลสำเร็จ: ${result.totalEntries} รายการ (${result.totalHours.toFixed(1)} ชม.)`, 'success');
    } else {
      showToast('ไม่พบข้อมูล Worklog สัปดาห์นี้ หรือยังไม่ได้ล็อกอิน', 'warning');
    }
  };

  // One-click generate image from message
  const handleGenerateImageFromText = (text: string) => {
    const clean = text
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
      .replace(/```[\s\S]*?```/g, '[code]')
      .trim();
    if (!clean) return;

    setIsDrawMode(true);
    setInput(clean.slice(0, 160));
    setIsImageStudioOpen(true);
  };

  // Arena Model Slot Update Handlers
  const handleUpdateSlotModel = useCallback((slotIndex: number, modelId: string) => {
    const found = ARENA_AVAILABLE_MODELS.find((m) => m.id === modelId);
    setArenaSlots((prev) =>
      prev.map((slot, idx) =>
        idx === slotIndex
          ? {
              ...slot,
              modelId,
              modelName: found?.name || modelId,
              provider: found?.provider || 'anthropic',
              content: '',
              status: 'idle',
              errorMessage: undefined,
              hasVoted: false,
            }
          : slot
      )
    );
  }, []);

  const handleVoteWinner = useCallback(
    (slotIndex: number) => {
      const slot = arenaSlots[slotIndex];
      if (!slot) return;
      recordModelVote(slot.modelId, slot.provider);
      setArenaSlots((prev) =>
        prev.map((s, idx) => (idx === slotIndex ? { ...s, hasVoted: true } : s))
      );
      showToast(`🏆 บันทึกคะแนนโหวตให้ ${slot.modelName} เรียบร้อยแล้ว!`, 'success');
    },
    [arenaSlots, showToast]
  );

  const handleApplyBattlePreset = useCallback(
    (presetKey: 'speed_budget' | 'flagship_heavy' | 'math_reasoning') => {
      if (presetKey === 'speed_budget') {
        setArenaSlots([
          { id: 'slot_1', modelId: 'google/gemini-2.5-flash', modelName: 'Gemini 3.8 / 2.5 Flash', provider: 'google', content: '', status: 'idle' },
          { id: 'slot_2', modelId: 'deepseek/deepseek-chat', modelName: 'DeepSeek V4 / V3 Flash', provider: 'deepseek', content: '', status: 'idle' },
          { id: 'slot_3', modelId: 'anthropic/claude-3.5-haiku', modelName: 'Claude Haiku 5.5 / 3.5', provider: 'anthropic', content: '', status: 'idle' },
        ]);
        showToast('ปรับสังเวียนเป็นสูตร: ⚡ ความเร็วสุดประหยัด', 'info');
      } else if (presetKey === 'flagship_heavy') {
        setArenaSlots([
          { id: 'slot_1', modelId: 'anthropic/claude-3.7-sonnet', modelName: 'Claude Sonnet 5.5 / 3.7', provider: 'anthropic', content: '', status: 'idle' },
          { id: 'slot_2', modelId: 'openai/gpt-4o', modelName: 'GPT-4o (เรือธง)', provider: 'openai', content: '', status: 'idle' },
          { id: 'slot_3', modelId: 'deepseek/deepseek-r1', modelName: 'DeepSeek R1 (คิดลึก)', provider: 'deepseek', content: '', status: 'idle' },
        ]);
        showToast('ปรับสังเวียนเป็นสูตร: 🏆 เรือธงรอบด้าน', 'info');
      } else if (presetKey === 'math_reasoning') {
        setArenaSlots([
          { id: 'slot_1', modelId: 'deepseek/deepseek-r1', modelName: 'DeepSeek R1 (คิดลึก)', provider: 'deepseek', content: '', status: 'idle' },
          { id: 'slot_2', modelId: 'openai/o3-mini', modelName: 'OpenAI o3-mini', provider: 'openai', content: '', status: 'idle' },
          { id: 'slot_3', modelId: 'anthropic/claude-3.7-sonnet', modelName: 'Claude Sonnet 5.5 / 3.7', provider: 'anthropic', content: '', status: 'idle' },
        ]);
        showToast('ปรับสังเวียนเป็นสูตร: 🧮 ตรวจงบ & คิดเลข', 'info');
      }
    },
    [showToast]
  );

  const handleSelectTaskKit = useCallback(
    (task: DepartmentTaskKit) => {
      setInput(task.prompt);
      handleApplyBattlePreset(task.suggestedArenaPreset);
      setIsTaskKitModalOpen(false);
      setIsArenaMode(true);
      showToast(`โหลดโจทย์ประจำฝ่าย "${task.deptName}" เข้าสังเวียนแล้ว`, 'success');
    },
    [handleApplyBattlePreset, showToast]
  );

  const handleGraduateToForm = useCallback(() => {
    navigate('/enterprise-ai?tab=request&source=sandbox');
    showToast('นำสถิติการทดลองไปกรอกแบบฟอร์มขอใช้งาน AIเรียบร้อยแล้ว', 'success');
  }, [navigate, showToast]);

  const handleExecuteArena = useCallback(
    async (promptText: string) => {
      if (!promptText.trim()) return;
      if (!apiKey.trim()) {
        showToast('กรุณากรอก OpenRouter API Key ก่อนเริ่มประลองโมเดล', 'warning');
        setIsApiKeyModalOpen(true);
        return;
      }

      const activeSlotCount = arenaLayoutMode === 'dual' ? 2 : 3;
      const targetSlots = arenaSlots.slice(0, activeSlotCount);

      setIsArenaGenerating(true);

      // Set active slots to streaming status
      setArenaSlots((prev) =>
        prev.map((slot, idx) =>
          idx < activeSlotCount
            ? {
                ...slot,
                status: 'streaming',
                content: '',
                latencyMs: undefined,
                tokenCount: undefined,
                costBaht: undefined,
                errorMessage: undefined,
                hasVoted: false,
              }
            : slot
        )
      );

      // Clear prompt input
      setInput('');

      // Run parallel calls
      const executeOneSlot = async (slotIdx: number, slot: ArenaSlotState) => {
        const startTime = Date.now();
        try {
          const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey.trim()}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://worklog.enterprise.local',
              'X-Title': 'Worklog Enterprise AI Hub',
            },
            body: JSON.stringify({
              model: slot.modelId,
              messages: [{ role: 'user', content: promptText }],
            }),
          });

          const latencyMs = Date.now() - startTime;

          if (!resp.ok) {
            const errBody = await resp.text();
            let errMsg = `เกิดข้อผิดพลาด (${resp.status})`;
            try {
              const parsed = JSON.parse(errBody);
              if (parsed.error?.message) errMsg = parsed.error.message;
            } catch {
              // Raw text
            }
            setArenaSlots((prev) =>
              prev.map((s, idx) =>
                idx === slotIdx ? { ...s, status: 'error', errorMessage: errMsg, latencyMs } : s
              )
            );
            return;
          }

          const json = await resp.json();
          const responseText = json.choices?.[0]?.message?.content || 'ไม่มีคำตอบ';
          const promptTokens = json.usage?.prompt_tokens || Math.round(promptText.length / 3);
          const completionTokens = json.usage?.completion_tokens || Math.round(responseText.length / 3);
          const totalTokens = promptTokens + completionTokens;

          // Estimate Cost in THB
          let costPer1k = 0.003;
          if (slot.provider === 'deepseek') costPer1k = 0.0003;
          else if (slot.provider === 'google') costPer1k = 0.0005;
          else if (slot.provider === 'openai') costPer1k = 0.005;
          else if (slot.provider === 'anthropic') costPer1k = 0.008;

          const costBaht = (totalTokens / 1000) * costPer1k * 35.5;

          // Record telemetry
          recordSandboxPrompt(slot.modelId, totalTokens, costBaht);

          setArenaSlots((prev) =>
            prev.map((s, idx) =>
              idx === slotIdx
                ? {
                    ...s,
                    status: 'completed',
                    content: responseText,
                    latencyMs,
                    tokenCount: totalTokens,
                    costBaht: Number(costBaht.toFixed(4)),
                  }
                : s
            )
          );
        } catch (err: unknown) {
          const latencyMs = Date.now() - startTime;
          const msg = err instanceof Error ? err.message : 'Network error';
          setArenaSlots((prev) =>
            prev.map((s, idx) =>
              idx === slotIdx ? { ...s, status: 'error', errorMessage: msg, latencyMs } : s
            )
          );
        }
      };

      await Promise.all(targetSlots.map((s, idx) => executeOneSlot(idx, s)));
      setIsArenaGenerating(false);
    },
    [apiKey, arenaLayoutMode, arenaSlots, showToast]
  );

  // Send Message Handler
  const handleSendMessage = useCallback(
    (customText?: string, forceDraw?: boolean) => {
      const textToSend = (customText !== undefined ? customText : input).trim();
      const currentAttachments = [...pendingAttachments];

      if (!textToSend && currentAttachments.length === 0) return;
      if (isGenerating || isProcessingFiles || isArenaGenerating) return;

      // When in Arena Mode: Route to parallel Arena execution
      if (isArenaMode) {
        handleExecuteArena(textToSend);
        return;
      }

      const drawing = forceDraw !== undefined ? forceDraw : isDrawMode;

      // API Key check
      if ((!drawing || imageStudioConfig.engine === 'openrouter') && !apiKey.trim()) {
        showToast('กรุณากรอก OpenRouter API Key ก่อนเริ่มใช้งาน', 'warning');
        setIsApiKeyModalOpen(true);
        return;
      }

      // Ensure active session
      let targetSessionId = activeSessionId;
      if (!targetSessionId || sessions.length === 0) {
        targetSessionId = createSession(textToSend || currentAttachments[0]?.name);
      }

      const userDisplay =
        textToSend || (currentAttachments.length ? `📎 แนบ ${currentAttachments.map((a) => a.name).join(', ')}` : '');

      const userMsg = {
        role: 'user' as const,
        content: userDisplay,
        timestamp: new Date().toISOString(),
        attachmentMeta: currentAttachments.map((a) => ({
          name: a.name,
          kind: a.kind,
          summary: a.summary,
        })),
      };

      const assistantPlaceholder = {
        role: 'assistant' as const,
        content: drawing ? '⏳ กำลังสร้างรูปภาพ...' : webSearch ? '🌐 กำลังค้นหาเว็บและเรียบเรียงคำตอบ...' : 'กำลังพิมพ์...',
        timestamp: new Date().toISOString(),
      };

      // Update session with user msg + assistant placeholder
      updateSessionMessages(targetSessionId, (prev) => {
        return [...prev, userMsg, assistantPlaceholder];
      });

      // Clear input & pending attachments
      setInput('');
      setPendingAttachments([]);

      const activeSkill = AI_SKILLS.find((s) => s.id === activeSkillId);

      const existingHistory = activeSession ? activeSession.messages : [];

      executeChatStream(
        targetSessionId,
        textToSend,
        existingHistory,
        {
          apiKey,
          selectedModel,
          thinkingLevel,
          webSearch,
          activeSkillSystemPrompt: activeSkill?.systemPrompt,
          worklogContextMarkdown: worklogContextData?.markdownSummary,
          attachments: currentAttachments,
          isDrawMode: drawing,
          drawEngine: imageStudioConfig.engine,
          drawModelId: imageStudioConfig.modelId,
          drawRatio: imageStudioConfig.ratio,
          drawStyle: imageStudioConfig.style,
          drawIntent: imageStudioConfig.intent,
          drawSourceText: textToSend,
        },
        (updater) => {
          updateSessionMessages(targetSessionId!, updater);
        },
        () => {
          // Finished
        }
      );
    },
    [
      input,
      pendingAttachments,
      isGenerating,
      isProcessingFiles,
      isArenaGenerating,
      isArenaMode,
      handleExecuteArena,
      isDrawMode,
      imageStudioConfig,
      apiKey,
      activeSessionId,
      sessions,
      createSession,
      updateSessionMessages,
      activeSkillId,
      activeSession,
      executeChatStream,
      selectedModel,
      thinkingLevel,
      webSearch,
      worklogContextData,
      showToast,
    ]
  );

  // Regenerate last assistant response
  const handleRegenerateLast = () => {
    if (!activeSession || activeSession.messages.length < 2 || isGenerating || isArenaGenerating) return;
    const msgs = activeSession.messages;
    const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user');
    if (lastUserIdx === -1) return;

    const lastUserMsg = msgs[lastUserIdx];
    // Remove messages after lastUserIdx
    updateSessionMessages(activeSession.id, () => msgs.slice(0, lastUserIdx));
    handleSendMessage(lastUserMsg.content);
  };

  const handleEditPrompt = (content: string) => {
    setInput(content);
  };

  const activePlaceholder = isArenaMode
    ? 'พิมพ์คำถามหรือโจทย์ทดสอบเพื่อส่งให้โมเดลทั้ง 3 ประลองพร้อมกัน...'
    : AI_SKILLS.find((s) => s.id === activeSkillId)?.placeholder;

  const isEmptyState = !isArenaMode && (!activeSession || activeSession.messages.length === 0);

  const suggestedPrompts = [
    {
      title: 'สรุปงานประจำสัปดาห์จาก Worklog',
      subtitle: 'ดึงข้อมูลการลงเวลาของฉันมาเรียบเรียงเป็นรายงาน',
      isWorklog: true,
      prompt: 'ช่วยสรุปบันทึกการทำงาน Worklog ของฉันในรอบสัปดาห์นี้ให้เป็นรายงานผลงานประจำวันแบบมืออาชีพ',
    },
    {
      title: 'ช่วยวางแผนงานโครงการ (Agile PM)',
      subtitle: 'แตกเป้าหมายโครงการเป็น Sub-tasks พร้อมประเมินความเสี่ยง',
      prompt: 'ช่วยวางแผนแตกงานย่อย (Sub-tasks) สำหรับโครงการ: [ระบุชื่อโครงการ] พร้อมประเมินระยะเวลาและลำดับความสำคัญ',
    },
    {
      title: 'สร้างภาพ Infographic ภาษาไทย',
      subtitle: 'ออกแบบภาพสรุปข้อมูลสำหรับนำเสนอผู้บริหาร',
      isDraw: true,
      prompt: 'A modern clean corporate infographic poster summarizing AI benefits with clean layout, pastel colors, 8k',
    },
    {
      title: 'ตรวจสอบโค้ดหรือคำสั่ง SQL',
      subtitle: 'หาจุดผิดพลาดและแนะนำวิธีปรับปรุงประสิทธิภาพ',
      prompt: 'ช่วยตรวจสอบโค้ด/คำสั่ง SQL ต่อไปนี้ว่ามีจุดผิดพลาดหรือสามารถ Optimize ให้เร็วขึ้นได้อย่างไร: [วางโค้ดที่นี่]',
    },
  ];

  const piiBanner = piiScanResult.hasPii ? (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 mb-2">
      <div className="p-2.5 sm:p-3 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 min-w-0">
          <ShieldAlert size={16} className="shrink-0 text-amber-500" />
          <span className="font-bold truncate">
            ตรวจพบข้อมูลส่วนบุคคล ({piiScanResult.matchesCount} จุด:{' '}
            {piiScanResult.detectedTypes
              .map((t) =>
                t === 'thai_id'
                  ? 'บัตร ปชช.'
                  : t === 'bank_account'
                  ? 'บัญชีธนาคาร'
                  : t === 'phone'
                  ? 'เบอร์โทร'
                  : 'อีเมล'
              )
              .join(', ')}
            ) ตามระเบียบ WI-PI-AI-001
          </span>
        </div>
        <button
          type="button"
          onClick={handleMaskPii}
          className="px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
        >
          <ShieldCheck size={12} />
          <span>Mask ข้อมูลอัตโนมัติ</span>
        </button>
      </div>
    </div>
  ) : null;

  const promptBarProps = {
    input,
    setInput,
    isGenerating: isGenerating || isArenaGenerating,
    onSendMessage: () => handleSendMessage(),
    onAbortGeneration: () => {
      abortGeneration();
      setIsArenaGenerating(false);
    },
    attachments: pendingAttachments,
    onPickFiles: handlePickFiles,
    onRemoveAttachment: handleRemoveAttachment,
    isProcessingFiles,
    webSearch,
    onToggleWebSearch: () => setWebSearch((v) => !v),
    isDrawMode,
    onToggleDrawMode: () => setIsDrawMode((v) => !v),
    onOpenImageStudio: () => setIsImageStudioOpen(true),
    hasWorklogContext: !!worklogContextData,
    onFetchWorklogContext: handleFetchWorklogContext,
    onClearWorklogContext: () => {
      setWorklogContextData(null);
      showToast('ยกเลิกการแนบข้อมูล Worklog แล้ว', 'info');
    },
    activeSkillId,
    onSelectSkill: setActiveSkillId,
    placeholder: activePlaceholder,
  };

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-theme-bg-page text-theme-text relative">
      {/* LEFT COLUMN: Collapsible Sidebar */}
      <ChatSidebar
        isOpen={isSidebarOpen}
        onToggleOpen={() => setIsSidebarOpen((v) => !v)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={selectSession}
        onCreateNewChat={() => createSession()}
        onDeleteSession={(id, e) => {
          e.stopPropagation();
          deleteSession(id);
        }}
        onTogglePinSession={togglePinSession}
        onOpenClearModal={(type) => setClearModalType(type)}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenTaskKitsModal={() => setIsTaskKitModalOpen(true)}
        onOpenGraduationModal={() => setIsGraduationModalOpen(true)}
        onBackToWorklog={() => navigate('/dashboard')}
        hasApiKey={!!apiKey.trim()}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* CENTER COLUMN: Chat Stream & Prompt Bar */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Minimal Header */}
        <ChatHeader
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={() => setIsSidebarOpen((v) => !v)}
          onOpenMobileHistory={() => setIsMobileSidebarOpen(true)}
          onCreateNewChat={() => createSession()}
          onBackToWorklog={() => navigate('/dashboard')}
          activeModelInfo={activeModelInfo}
          selectedModel={selectedModel}
          onSelectModel={setSelectedModel}
          favoriteModelsList={favoriteModelsList}
          thinkingLevel={thinkingLevel}
          onChangeThinkingLevel={setThinkingLevel}
          onOpenModelSearch={() => setIsModelSearchOpen(true)}
          hasArtifacts={!!activeArtifact}
          isArtifactDrawerOpen={isArtifactDrawerOpen}
          onToggleArtifactDrawer={() => setIsArtifactDrawerOpen((v) => !v)}
          isArenaMode={isArenaMode}
          onToggleArenaMode={() => setIsArenaMode((v) => !v)}
        />

        {isEmptyState ? (
          /* Centered Empty State (Open WebUI / ChatGPT style) */
          <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-3 sm:px-4 pb-12 custom-scrollbar">
            <div className="w-full max-w-3xl flex flex-col items-center space-y-5">
              {/* Centered Model Identity */}
              <div className="flex items-center gap-3 text-center">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md">
                  <Sparkles size={18} />
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-theme-text tracking-tight">
                  {activeModelInfo.name}
                </h1>
              </div>

              {/* Unobtrusive API Key Notice */}
              {!apiKey.trim() && (
                <div className="w-full max-w-3xl px-3 sm:px-4">
                  <div className="px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Zap size={15} className="text-amber-500 shrink-0" />
                      <span className="truncate">ยังไม่ได้ตั้งค่า OpenRouter API Key สำหรับเริ่มต้นแชท</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsApiKeyModalOpen(true)}
                      className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs shrink-0 transition-colors cursor-pointer"
                    >
                      ตั้งค่าคีย์
                    </button>
                  </div>
                </div>
              )}

              {piiBanner}

              {/* Centered Composer */}
              <div className="w-full">
                <PromptInputBar {...promptBarProps} popoverDirection="down" />
              </div>

              {/* Lightweight Suggested Prompts */}
              <div className="w-full max-w-3xl px-4 sm:px-6 pt-1 space-y-1.5">
                <div className="text-xs font-medium text-theme-text-muted flex items-center gap-1.5 px-2">
                  <Sparkles size={12} className="text-indigo-500" />
                  <span>แนะนำ (Suggested)</span>
                </div>
                <div className="space-y-0.5">
                  {suggestedPrompts.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (item.isWorklog) {
                          handleFetchWorklogContext();
                          handleSendMessage(item.prompt);
                        } else {
                          handleSendMessage(item.prompt, item.isDraw);
                        }
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-theme-surface-secondary/70 transition-colors cursor-pointer group"
                    >
                      <div className="text-[13px] font-medium text-theme-text group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {item.title}
                      </div>
                      <div className="text-xs text-theme-text-muted">{item.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Active Chat or Arena Stream + Bottom-Docked Composer */
          <>
            {isArenaMode ? (
              <ModelArenaView
                slots={arenaSlots}
                layoutMode={arenaLayoutMode}
                onChangeLayoutMode={setArenaLayoutMode}
                onUpdateSlotModel={handleUpdateSlotModel}
                onVoteWinner={handleVoteWinner}
                onApplyBattlePreset={handleApplyBattlePreset}
                onOpenTaskKitsModal={() => setIsTaskKitModalOpen(true)}
                onOpenGraduationModal={() => setIsGraduationModalOpen(true)}
                isGenerating={isArenaGenerating}
              />
            ) : (
              <MessageFeed
                messages={activeSession ? activeSession.messages : []}
                isStreaming={isGenerating}
                hasApiKey={!!apiKey.trim()}
                onSendQuickPrompt={handleSendMessage}
                onCopyText={handleCopyText}
                onRegenerateLast={handleRegenerateLast}
                onEditPrompt={handleEditPrompt}
                onGenerateImageFromText={handleGenerateImageFromText}
                onOpenInCanvas={handleOpenInCanvas}
                onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
                onFetchWorklogSummary={() => {
                  handleFetchWorklogContext();
                  handleSendMessage(
                    'ช่วยสรุปประวัติการลงเวลา Worklog ของฉันในรอบสัปดาห์นี้ให้เป็นรายงานผลงานประจำวันแบบมืออาชีพ'
                  );
                }}
              />
            )}

            {piiBanner}
            <PromptInputBar {...promptBarProps} popoverDirection="up" />
          </>
        )}
      </div>

      {/* RIGHT COLUMN: Artifact / Canvas Side Drawer */}
      <ArtifactDrawer
        isOpen={isArtifactDrawerOpen}
        onClose={() => setIsArtifactDrawerOpen(false)}
        artifact={activeArtifact}
      />

      {/* MODALS */}
      {/* Department Benchmark Task Kit Modal */}
      <DepartmentTaskKitModal
        isOpen={isTaskKitModalOpen}
        onClose={() => setIsTaskKitModalOpen(false)}
        onSelectTaskKit={handleSelectTaskKit}
      />

      {/* Sandbox Telemetry & FM-001 Graduation Modal */}
      <SandboxGraduationModal
        isOpen={isGraduationModalOpen}
        onClose={() => setIsGraduationModalOpen(false)}
        onGraduateToForm={handleGraduateToForm}
      />

      {/* Model Search Modal */}
      <ModelSearchModal
        isOpen={isModelSearchOpen}
        onClose={() => setIsModelSearchOpen(false)}
        models={fetchedModels}
        isLoading={isLoadingModels}
        onRefresh={refreshModels}
        onSelectModel={setSelectedModel}
        favoriteModelIds={favoriteModelIds}
        onToggleFavorite={toggleFavoriteModel}
      />

      {/* API Key Settings Modal */}
      <ApiKeySettingsModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        onClearApiKey={handleClearApiKey}
      />

      {/* Image Studio Config Modal */}
      <ImageStudioModal
        isOpen={isImageStudioOpen}
        onClose={() => setIsImageStudioOpen(false)}
        config={imageStudioConfig}
        onChangeConfig={handleUpdateImageConfig}
        hasApiKey={!!apiKey.trim()}
      />

      {/* Custom Confirm Clear Modal (AGENTS.md rule: NO native browser alerts/confirms) */}
      <ClearConfirmModal
        isOpen={clearModalType !== null}
        type={clearModalType}
        onClose={() => setClearModalType(null)}
        onConfirm={() => {
          if (clearModalType === 'history') {
            clearAllSessions();
          } else if (clearModalType === 'key') {
            handleClearApiKey();
          }
        }}
      />
    </div>
  );
}
