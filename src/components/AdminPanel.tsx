import React, { useState, useEffect, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, Product, CommunityPost } from '../lib/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { CommunityIcon } from './CommunityIcon';
import { GlowingSpinner } from './GlowingSpinner';
import { 
  Users, 
  BookOpen, 
  MessageSquare, 
  Bell, 
  BellOff,
  Phone,
  Mail,
  Plus, 
  Trash2, 
  Save, 
  X, 
  Loader2, 
  Copy,
  Settings,
  Globe,
  Languages,
  Layout,
  Edit3,
  Eye,
  ShieldAlert,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Search,
  CheckCircle2,
  Clock,
  Bot,
  AlertCircle,
  AlertTriangle,
  Star,
  Lock as LockIcon,
  ShoppingBag,
  Store,
  RefreshCw,
  Layers,
  Palette,
  Menu,
  ArrowUp,
  Image as ImageIcon,
  Check,
  Video,
  PlusCircle,
  BarChart3,
  Send,
  DollarSign,
  CreditCard,
  TrendingUp,
  XCircle,
  Filter,
  Calendar,
  Tag,
  Zap,
  Database,
  Shield,
  ShieldCheck,
  Smartphone,
  Download,
  Monitor,
  Apple,
  ImageOff,
  Home,
  User as UserIcon,
  Play,
  ArrowDown,
  ArrowRight,
  ExternalLink,
  Type,
  LogOut,
  HelpCircle,
  Info,
  Sparkles,
  Heart,
  Package,
  MousePointer2,
  PlayCircle,
  RotateCcw,
  EyeOff,
  MessageSquareQuote,
  Lock,
  Infinity as InfinityIcon,
  FileCode,
  UserPlus,
  Wand2,
  Upload
} from 'lucide-react';
import ImageCropperModal from './ImageCropperModal';
import WhatsAppIcon from './WhatsAppIcon';
import { toast } from '../lib/customToast';
import { useSettings } from '../contexts/SettingsContext';
import { useI18n } from '../contexts/I18nContext';
import { AdminTestimonials } from './AdminTestimonials';
import AdminAiContentCreator from './AdminAiContentCreator';
import { safeParse, safeFetch } from '../lib/utils';
import { dataCache } from '../lib/cache';
import { applyCourseOverrides } from '../lib/courseOverrides';
import { DEFAULT_UNLIMITED_INFO_HTML } from '../constants/defaultUnlimitedHtml';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { languagePresets } from '../constants/languagePresets';
import { ensureValidSupabaseSession, reauthenticateSupabaseSession, isRlsOrAuthError } from '../lib/authSession';

const CourseEditor = lazyWithRetry(() => import('./CourseEditor'));
const CourseViewer = lazyWithRetry(() => import('./CourseViewer'));
const Community = lazyWithRetry(() => import('./Community'));
const PackageEditor = lazyWithRetry(() => import('./PackageEditor'));
const AiCourseFactoryModal = lazyWithRetry(() => import('./AiCourseFactoryModal').then(m => ({ default: m.AiCourseFactoryModal })));
const AiCourseEditModal = lazyWithRetry(() => import('./AiCourseEditModal').then(m => ({ default: m.AiCourseEditModal })));

const CourseAdminCard = ({ course, courseStats, setViewingCourseId, setEditingCourseId, setShowCourseEditor, onDelete, onMove, onAiEdit }: any) => (
  <div 
    onClick={() => { setEditingCourseId(course.id); setShowCourseEditor(true); }}
    className="bg-zinc-900 border border-white/5 rounded-xl overflow-hidden group hover:border-blue-500/50 transition-all flex flex-col w-36 sm:w-44 shrink-0 shadow-2xl cursor-pointer relative"
  >
    <div className="relative aspect-[2/3] overflow-hidden shrink-0">
      {course.cover_url?.trim() ? (
        <img 
          src={course.cover_url.trim()} 
          alt={course.title} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
          referrerPolicy="no-referrer" 
        />
      ) : (
        <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
          <BookOpen className="text-zinc-600" size={24} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />
      
      {/* Barra superior de controles: Botão Editar menor, bem encostado à esquerda e hiper-transparente */}
      <div className="absolute top-1 left-1 right-1 z-20 flex items-center justify-between pointer-events-none">
        {/* Botão de Editar Curso menor, encostado à esquerda e com alta transparência para visualizar a foto atrás */}
        <button 
          type="button"
          onClick={(e) => { 
            e.stopPropagation(); 
            setEditingCourseId(course.id); 
            setShowCourseEditor(true); 
          }}
          className="pointer-events-auto flex items-center gap-1 py-0.5 px-1.5 rounded-md bg-black/20 hover:bg-black/60 active:bg-blue-600/60 text-white/90 hover:text-white backdrop-blur-[1px] border border-white/15 hover:border-blue-400/40 font-bold text-[8.5px] sm:text-[9px] uppercase tracking-tight shadow-sm transition-all active:scale-95 cursor-pointer"
          title="Editar Curso"
        >
          <Edit3 size={10} strokeWidth={2} className="shrink-0 text-white/80" />
          <span>Editar</span>
        </button>

        {/* Botões secundários na fileira da direita (visíveis apenas no hover para deixar apenas o Editar visível) */}
        <div className="pointer-events-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button 
            type="button"
            onClick={(e) => { 
              e.stopPropagation(); 
              onAiEdit?.(course); 
            }}
            className="p-1 bg-black/30 hover:bg-amber-500 text-white/90 hover:text-white rounded backdrop-blur-sm transition-all border border-white/15 shadow-sm active:scale-95 cursor-pointer"
            title="Editar com IA"
          >
            <Sparkles size={10} />
          </button>
          <button 
            type="button"
            onClick={(e) => { 
              e.stopPropagation(); 
              setViewingCourseId(course.id); 
            }}
            className="p-1 bg-black/30 hover:bg-white text-white/90 hover:text-black rounded backdrop-blur-sm transition-all border border-white/15 shadow-sm active:scale-95 cursor-pointer"
            title="Visualizar Grade"
          >
            <Eye size={10} />
          </button>
          <button 
            type="button"
            onClick={(e) => { 
              e.stopPropagation(); 
              onDelete(course.id, course.title, !course.is_bonus && !course.is_free); 
            }}
            className="p-1 bg-black/30 hover:bg-red-600 text-white/90 hover:text-white rounded backdrop-blur-sm transition-all border border-white/15 shadow-sm active:scale-95 cursor-pointer"
            title="Excluir"
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-3 space-y-1 z-10 pointer-events-none">
        <h4 className="font-black text-[10px] sm:text-xs text-white leading-tight line-clamp-2 drop-shadow-md uppercase italic">
          {course.title}
        </h4>
        <div className="text-[8px] font-black text-blue-400 uppercase tracking-tighter drop-shadow-md flex items-center gap-1">
          {course.is_bonus ? 'BÔNUS 🎁' : course.is_free ? 'PRODUTO PRINCIPAL 💎' : 'PREMIUM'}
          {course.is_package_exclusive_bonus && (
             <div className={`${course.is_bonus ? 'bg-purple-600' : 'bg-emerald-600'} p-0.5 rounded shadow-sm border ${course.is_bonus ? 'border-purple-400/50' : 'border-emerald-400/50'}`} title="Liberado via Pacote">
               <LockIcon size={8} className="text-white" />
             </div>
          )}
        </div>
      </div>

      {/* Move arrows (visíveis no hover para não poluir a foto) */}
      <div className="absolute bottom-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); onMove(course.id, 'up'); }}
          className="p-1 bg-black/50 hover:bg-blue-600 text-white rounded backdrop-blur-sm transition-all border border-white/15 shadow-md active:scale-95 cursor-pointer"
          title="Mover para esquerda"
        >
          <ChevronLeft size={12} strokeWidth={2.5} />
        </button>
        <button 
          type="button"
          onClick={(e) => { e.stopPropagation(); onMove(course.id, 'down'); }}
          className="p-1 bg-black/50 hover:bg-blue-600 text-white rounded backdrop-blur-sm transition-all border border-white/15 shadow-md active:scale-95 cursor-pointer"
          title="Mover para direita"
        >
          <ChevronRight size={12} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  </div>
);

interface AdminPanelProps {
  user: User;
}

const SidebarItem = ({ icon, label, active, onClick, badge }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void; badge?: number }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all ${
      active ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-gray-400 hover:text-white hover:bg-white/5'
    }`}
  >
    <div className="flex items-center gap-3">
      {icon}
      <span>{label}</span>
    </div>
    {badge !== undefined && badge > 0 && (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-500 text-white">
        {badge}
      </span>
    )}
  </button>
);

export default function AdminPanel({ user }: AdminPanelProps) {
  const { settings, refreshSettings, applyTheme } = useSettings();
  const { t } = useI18n();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'users' | 'courses' | 'community' | 'notifications' | 'texts' | 'settings' | 'security' | 'pages' | 'vendas' | 'packages' | 'languages' | 'questions' | 'ai_expert' | 'central_produtos' | 'testimonials' | 'ai_content'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const subtab = params.get('subtab');
      const validTabs = ['users', 'courses', 'community', 'notifications', 'texts', 'settings', 'security', 'pages', 'vendas', 'packages', 'languages', 'questions', 'ai_expert', 'central_produtos', 'testimonials', 'ai_content'];
      if (subtab && validTabs.includes(subtab)) {
        return subtab as any;
      }
      const hash = window.location.hash.replace('#', '');
      if (hash && validTabs.includes(hash)) {
        return hash as any;
      }
    }
    return 'central_produtos';
  });

  useEffect(() => {
    const handleUrlChange = () => {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const subtab = params.get('subtab');
        const validTabs = ['users', 'courses', 'community', 'notifications', 'texts', 'settings', 'security', 'pages', 'vendas', 'packages', 'languages', 'questions', 'ai_expert', 'central_produtos', 'testimonials', 'ai_content'];
        if (subtab && validTabs.includes(subtab)) {
          setActiveTab(subtab as any);
        }
        const hash = window.location.hash.replace('#', '');
        if (hash && validTabs.includes(hash)) {
          setActiveTab(hash as any);
        }
      }
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);
  const [activePageTab, setActivePageTab] = useState<'home' | 'community' | 'profile' | 'login' | 'nav' | 'course' | 'lesson' | 'push' | 'pwa' | 'support' | 'access_denied'>('home');
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [coursePackages, setCoursePackages] = useState<any[]>([]);
  const [allPurchases, setAllPurchases] = useState<any[]>([]);
  const [mappedProducts, setMappedProducts] = useState<any[]>(() => {
    const fromSettings = settings?.custom_texts?.hotmart_products_catalog;
    if (Array.isArray(fromSettings) && fromSettings.length > 0) {
      return fromSettings.map((p: any) => ({
        ...p,
        name: p.product_name || p.name || ''
      }));
    }
    return [];
  });
  const [webhookLogs, setWebhookLogs] = useState<any[]>([]);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [productForm, setProductForm] = useState({
    id: '',
    hotmart_product_id: '',
    name: '',
    product_type: 'main_product',
    internal_target_id: '',
    checkout_url: '',
    is_active: true,
    description: ''
  });
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<{ id: string; name: string } | null>(null);
  const [isSyncingProducts, setIsSyncingProducts] = useState(false);
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);
  const [simTestEmail, setSimTestEmail] = useState('');
  const [simTestEvent, setSimTestEvent] = useState('PURCHASE_APPROVED');
  const [simTestProductId, setSimTestProductId] = useState('');
  const [simResult, setSimResult] = useState<any>(null);
  const [selectedWebhookLog, setSelectedWebhookLog] = useState<any | null>(null);
  const [customWebhookInput, setCustomWebhookInput] = useState('');
  const [customWebhookTokenInput, setCustomWebhookTokenInput] = useState('');
  const [showWebhookToken, setShowWebhookToken] = useState(false);
  const [isSavingWebhookUrl, setIsSavingWebhookUrl] = useState(false);
  const [isTestingWebhookUrl, setIsTestingWebhookUrl] = useState(false);
  const [courseStats, setCourseStats] = useState<Record<string, { lessons: number, materials: number }>>({});
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'blocked'>('all');
  const [isUpdatingUserAccess, setIsUpdatingUserAccess] = useState(false);
  const [previewUnlimitedHtmlModal, setPreviewUnlimitedHtmlModal] = useState(false);
  
  // Editor states
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [showCourseEditor, setShowCourseEditor] = useState(false);
  const [manualEditorInitialCourse, setManualEditorInitialCourse] = useState<any | null>(null);
  const [manualEditorInitialModules, setManualEditorInitialModules] = useState<any[] | null>(null);
  const [showAiCourseFactoryModal, setShowAiCourseFactoryModal] = useState(false);
  const [aiEditTargetCourse, setAiEditTargetCourse] = useState<any | null>(null);
  const [showPackageEditor, setShowPackageEditor] = useState(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [viewingCourseId, setViewingCourseId] = useState<string | null>(null);
  const [editingTextKey, setEditingTextKey] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState('');
  const [selectedUserForCourses, setSelectedUserForCourses] = useState<any | null>(null);
  const [userPurchases, setUserPurchases] = useState<string[]>([]);
  const [notificationExclusionCourseId, setNotificationExclusionCourseId] = useState<string | null>(null);
  const [notificationType, setNotificationType] = useState<'in_app' | 'push' | 'both'>('both');
  const [notificationSubTab, setNotificationSubTab] = useState<'send' | 'history'>('send');
  const [unreadTestimonialsCount, setUnreadTestimonialsCount] = useState<number>(0);
  const [notificationTitle, setNotificationTitle] = useState('');
  const [notificationBody, setNotificationBody] = useState('');
  const [sendingNotification, setSendingNotification] = useState(false);
  const [notificationHistory, setNotificationHistory] = useState<any[]>(() => {
    try {
      const cached = localStorage.getItem('admin_notification_history_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [historyCategoryFilter, setHistoryCategoryFilter] = useState<'all' | 'courses' | 'community' | 'general'>('all');
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedBroadcast, setSelectedBroadcast] = useState<any | null>(null);
  const [viewingBroadcastDetails, setViewingBroadcastDetails] = useState<any[]>([]);
  const [broadcastDetailsFilter, setBroadcastDetailsFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [broadcastDetailsSearch, setBroadcastDetailsSearch] = useState('');
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState(false);
  const [bannerPreviewMode, setBannerPreviewMode] = useState<'desktop' | 'mobile'>('mobile');
  const [activeBannerPlatform, setActiveBannerPlatform] = useState<'desktop' | 'mobile'>('desktop');
  const [editingBannerIndex, setEditingBannerIndex] = useState<number>(0);
  const [firebaseStatus, setFirebaseStatus] = useState<{ initialized: boolean, hasServiceAccount: boolean } | null>(null);
  const [pwaImageInputs, setPwaImageInputs] = useState<Record<string, string>>({});
  const [showAddPwaImageUrl, setShowAddPwaImageUrl] = useState<{ deviceId: string, currentUrls: string[], updateFn: (urls: string[]) => void } | null>(null);
  const [pwaUrlInput, setPwaUrlInput] = useState('');
  const [pendingQuestions, setPendingQuestions] = useState<any[]>([]);
  const [questionsFilter, setQuestionsFilter] = useState<'all' | 'unanswered'>('all');
  const [answeringQuestionId, setAnsweringQuestionId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [showQuestionsReauthModal, setShowQuestionsReauthModal] = useState(false);
  const [questionsReauthEmail, setQuestionsReauthEmail] = useState('');
  const [questionsReauthPassword, setQuestionsReauthPassword] = useState('');
  const [showQuestionsReauthPassword, setShowQuestionsReauthPassword] = useState(false);
  const [questionsReauthError, setQuestionsReauthError] = useState('');
  const [isQuestionsReauthLoading, setIsQuestionsReauthLoading] = useState(false);
  const [pendingQuestionsAction, setPendingQuestionsAction] = useState<
    | { type: 'create_persona' }
    | { type: 'delete_question'; questionId: string; studentName: string }
    | null
  >(null);

  const activeQuestions = pendingQuestions;

  // Helper to generate realistic female portraits from randomuser.me (IDs 1-99)
  const getRandomWomanAvatar = (num?: number): string => {
    const id = num !== undefined ? num : (Math.floor(Math.random() * 99) + 1);
    return `https://randomuser.me/api/portraits/women/${id}.jpg`;
  };

  const generateRandomWomanAvatarsPool = (count = 8): string[] => {
    const usedIds = new Set<number>();
    while (usedIds.size < count) {
      usedIds.add(Math.floor(Math.random() * 99) + 1);
    }
    return Array.from(usedIds).map((id) => getRandomWomanAvatar(id));
  };

  const US_FEMALE_PERSONA_NAMES = [
    'Sarah Jenkins',
    'Emily Davis',
    'Jessica Miller',
    'Ashley Wilson',
    'Rachel Taylor',
    'Amanda Clark',
    'Lauren White',
    'Hannah Brooks',
    'Megan Carter',
    'Olivia Bennett',
    'Chloe Parker',
    'Madison Evans',
    'Samantha Reed',
    'Brittany Collins',
    'Kayla Foster',
    'Natalie Morgan',
    'Victoria Adams',
    'Sophia Hayes',
    'Grace Mitchell',
    'Taylor Cooper',
    'Amber Turner',
    'Courtney Phillips',
    'Heather Campbell',
    'Danielle Stewart',
  ];

  const pickRandomUsNames = (count = 5): string[] => {
    const shuffled = [...US_FEMALE_PERSONA_NAMES].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  };

  // Persona Question in Dúvidas
  const [personaAvatarOptions, setPersonaAvatarOptions] = useState<string[]>(() => generateRandomWomanAvatarsPool(8));
  const [personaNameSuggestions, setPersonaNameSuggestions] = useState<string[]>(() => pickRandomUsNames(5));
  const [showPersonaQuestionModal, setShowPersonaQuestionModal] = useState(false);
  const [personaQuestionName, setPersonaQuestionName] = useState('');
  const [personaQuestionAvatar, setPersonaQuestionAvatar] = useState(() => getRandomWomanAvatar());
  const [personaSelectedCourseId, setPersonaSelectedCourseId] = useState('');
  const [personaSelectedChapterId, setPersonaSelectedChapterId] = useState('');
  const [personaQuestionText, setPersonaQuestionText] = useState('');
  const [personaIncludeAnswer, setPersonaIncludeAnswer] = useState(false);
  const [personaAnswerText, setPersonaAnswerText] = useState('');
  const [courseChaptersForPersona, setCourseChaptersForPersona] = useState<Array<{ id: string; title: string; module_title?: string }>>([]);
  const [loadingChaptersForPersona, setLoadingChaptersForPersona] = useState(false);
  const [submittingPersonaQuestion, setSubmittingPersonaQuestion] = useState(false);
  const personaAvatarFileInputRef = useRef<HTMLInputElement>(null);

  const rerollPersonaAvatars = () => {
    const nextPool = generateRandomWomanAvatarsPool(8);
    setPersonaAvatarOptions(nextPool);
    setPersonaQuestionAvatar(nextPool[0]);
  };

  const rerollPersonaNames = () => {
    setPersonaNameSuggestions(pickRandomUsNames(5));
  };

  const loadChaptersForPersonaCourse = async (courseId: string) => {
    if (!courseId) {
      setCourseChaptersForPersona([]);
      setPersonaSelectedChapterId('');
      return;
    }
    setLoadingChaptersForPersona(true);
    try {
      const { data: modulesData, error: modErr } = await supabase
        .from('modules')
        .select('id, title, order_index')
        .eq('course_id', courseId)
        .order('order_index');

      if (modErr) throw modErr;
      const modules = modulesData || [];
      if (modules.length === 0) {
        setCourseChaptersForPersona([]);
        setPersonaSelectedChapterId('');
        return;
      }

      const moduleMap = new Map(modules.map((m: any) => [m.id, m.title]));
      const moduleIds = modules.map((m: any) => m.id);

      const { data: chaptersData, error: chapErr } = await supabase
        .from('chapters')
        .select('id, title, module_id, order_index')
        .in('module_id', moduleIds)
        .order('order_index');

      if (chapErr) throw chapErr;

      const formatted = (chaptersData || []).map((ch: any) => ({
        id: ch.id,
        title: ch.title,
        module_title: moduleMap.get(ch.module_id) || 'Módulo'
      }));

      setCourseChaptersForPersona(formatted);
      if (formatted.length > 0) {
        setPersonaSelectedChapterId(formatted[0].id);
      } else {
        setPersonaSelectedChapterId('');
      }
    } catch (err) {
      console.error('Error loading chapters for persona question:', err);
      toast.error('Erro ao carregar aulas do curso');
    } finally {
      setLoadingChaptersForPersona(false);
    }
  };

  const handlePersonaAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setPersonaQuestionAvatar(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitPersonaQuestion = async () => {
    if (!personaQuestionName.trim()) {
      toast.error('Informe o nome da aluna/persona');
      return;
    }
    if (!personaSelectedChapterId) {
      toast.error('Selecione uma aula para publicar a dúvida');
      return;
    }
    if (!personaQuestionText.trim()) {
      toast.error('Digite a dúvida a ser publicada');
      return;
    }

    setSubmittingPersonaQuestion(true);
    try {
      const validSession = await ensureValidSupabaseSession();
      const token = validSession?.access_token || await getAdminTokenSafe();
      const rawUserId = user?.id || validSession?.user?.id || '';
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawUserId);
      const safeUserId = isUuid ? rawUserId : null;

      const dbPayload: any = {
        chapter_id: personaSelectedChapterId,
        user_id: null,
        user_name: personaQuestionName.trim(),
        user_avatar_url: personaQuestionAvatar.trim() || null,
        question: personaQuestionText.trim(),
        is_read_by_admin: true
      };

      if (personaIncludeAnswer && personaAnswerText.trim()) {
        dbPayload.answer = personaAnswerText.trim();
        dbPayload.answered_at = new Date().toISOString();
        dbPayload.answered_by = safeUserId;
      }

      const apiPayload = {
        ...dbPayload,
        adminEmail: user?.email || 'gabrielchendes@gmail.com'
      };

      let created = false;
      let createdRecord: any = null;
      let lastErrorMessage = '';

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        const apiRes = await safeFetch('/api/v1/admin?action=question-create', {
          method: 'POST',
          headers,
          body: JSON.stringify(apiPayload)
        });
        if (apiRes?.success && apiRes?.data?.id) {
          created = true;
          createdRecord = apiRes.data;
        } else if (apiRes?.error) {
          lastErrorMessage = apiRes.error;
        }
      } catch (apiErr: any) {
        lastErrorMessage = apiErr?.message || '';
        console.warn('[AdminPanel] question-create via API notice:', apiErr);
      }

      if (!created) {
        const { data: insertedRow, error } = await supabase
          .from('chapter_questions')
          .insert(dbPayload)
          .select('*, chapters:chapter_id(title, modules:module_id(courses:course_id(title)))')
          .single();

        if (!error && insertedRow) {
          created = true;
          createdRecord = insertedRow;
        } else if (error) {
          const finalErr = lastErrorMessage || error.message || 'Erro ao publicar dúvida na tabela chapter_questions';
          if (!validSession?.access_token && (isRlsOrAuthError(error) || isRlsOrAuthError(finalErr) || finalErr.includes('403'))) {
            setPendingQuestionsAction({ type: 'create_persona' });
            setQuestionsReauthEmail(user?.email || 'gabrielchendes@gmail.com');
            setQuestionsReauthPassword('');
            setQuestionsReauthError('Sua sessão no Supabase expirou neste navegador. Confirme sua senha para publicar na tabela chapter_questions.');
            setShowQuestionsReauthModal(true);
            return;
          }
          throw new Error(finalErr);
        }
      }

      toast.success('Dúvida publicada com sucesso!');
      setShowPersonaQuestionModal(false);
      setPersonaQuestionText('');
      setPersonaAnswerText('');
      setPersonaIncludeAnswer(false);

      // Refresh strictly from chapter_questions
      const { data: refreshedRows, error: refreshErr } = await supabase
        .from('chapter_questions')
        .select('*, chapters:chapter_id(title, modules:module_id(courses:course_id(title)))')
        .order('created_at', { ascending: false });

      if (!refreshErr && Array.isArray(refreshedRows)) {
        setPendingQuestions(refreshedRows);
      } else if (createdRecord) {
        setPendingQuestions(prev => [createdRecord, ...prev]);
      }
    } catch (err: any) {
      console.error('Error inserting persona question:', err);
      toast.error(err.message || 'Erro ao publicar dúvida');
    } finally {
      setSubmittingPersonaQuestion(false);
    }
  };

  const executeQuestionDelete = async (questionId: string, studentName: string) => {
    try {
      const validSession = await ensureValidSupabaseSession();
      const token = validSession?.access_token || await getAdminTokenSafe();
      const deleteHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (token) {
        deleteHeaders['Authorization'] = `Bearer ${token}`;
      }

      let deleted = false;
      let lastErrorMessage = '';

      try {
        const apiRes = await safeFetch('/api/v1/admin?action=question-delete', {
          method: 'POST',
          headers: deleteHeaders,
          body: JSON.stringify({ id: questionId, adminEmail: user?.email || 'gabrielchendes@gmail.com' })
        });
        if (apiRes?.success) {
          deleted = true;
        } else if (apiRes?.error) {
          lastErrorMessage = apiRes.error;
        }
      } catch (e: any) {
        lastErrorMessage = e?.message || '';
        console.warn('[AdminPanel] question-delete API notice:', e);
      }

      if (!deleted) {
        const { data: deletedRows, error } = await supabase
          .from('chapter_questions')
          .delete()
          .eq('id', questionId)
          .select('id');

        if (error) {
          const finalErr = lastErrorMessage || error.message || 'Erro ao excluir dúvida da tabela chapter_questions';
          if (!validSession?.access_token && (isRlsOrAuthError(error) || isRlsOrAuthError(finalErr) || finalErr.includes('403'))) {
            setPendingQuestionsAction({ type: 'delete_question', questionId, studentName });
            setQuestionsReauthEmail(user?.email || 'gabrielchendes@gmail.com');
            setQuestionsReauthPassword('');
            setQuestionsReauthError('Sua sessão no Supabase expirou neste navegador. Confirme sua senha para excluir da tabela chapter_questions.');
            setShowQuestionsReauthModal(true);
            return;
          }
          throw new Error(finalErr);
        }

        if (Array.isArray(deletedRows) && deletedRows.length > 0) {
          deleted = true;
        } else {
          const { data: stillExists } = await supabase
            .from('chapter_questions')
            .select('id')
            .eq('id', questionId)
            .maybeSingle();

          if (!stillExists) {
            deleted = true;
          } else {
            if (!validSession?.access_token) {
              setPendingQuestionsAction({ type: 'delete_question', questionId, studentName });
              setQuestionsReauthEmail(user?.email || 'gabrielchendes@gmail.com');
              setQuestionsReauthPassword('');
              setQuestionsReauthError('Sua sessão no Supabase expirou neste navegador. Confirme sua senha para excluir da tabela chapter_questions.');
              setShowQuestionsReauthModal(true);
              return;
            }
            throw new Error(lastErrorMessage || 'Exclusão bloqueada por política RLS na tabela chapter_questions.');
          }
        }
      }

      if (deleted) {
        setPendingQuestions(prev => prev.filter(q => q.id !== questionId));
        toast.success('Dúvida excluída com sucesso!');
      }
    } catch (err: any) {
      console.error('[AdminPanel] Error deleting question from chapter_questions:', err);
      toast.error(err?.message || 'Erro ao excluir dúvida da tabela chapter_questions.');
    }
  };

  const handleConfirmQuestionsReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuestionsReauthError('');
    setIsQuestionsReauthLoading(true);
    try {
      const { session, error } = await reauthenticateSupabaseSession(questionsReauthEmail, questionsReauthPassword);
      if (error || !session?.access_token) {
        setQuestionsReauthError(error || 'Não foi possível validar suas credenciais.');
        return;
      }
      const actionToRun = pendingQuestionsAction;
      setPendingQuestionsAction(null);
      setShowQuestionsReauthModal(false);
      setQuestionsReauthPassword('');
      toast.success('Sessão confirmada!');

      if (actionToRun?.type === 'create_persona') {
        await handleSubmitPersonaQuestion();
      } else if (actionToRun?.type === 'delete_question') {
        await executeQuestionDelete(actionToRun.questionId, actionToRun.studentName);
      }
    } finally {
      setIsQuestionsReauthLoading(false);
    }
  };

  const handleDeleteQuestion = (questionId: string, studentName: string) => {
    setConfirmationModal({
      isOpen: true,
      title: 'Excluir Dúvida',
      message: `Tem certeza que deseja excluir permanentemente a dúvida de "${studentName}" da tabela chapter_questions? Esta ação removerá a pergunta e qualquer resposta associada.`,
      type: 'danger',
      confirmText: 'Sim, Excluir Dúvida',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        await executeQuestionDelete(questionId, studentName);
      }
    });
  };

  // Main Product Selling Config states
  const [showMainProductModal, setShowMainProductModal] = useState(false);
  const [mainProductIdInput, setMainProductIdInput] = useState('');
  const [mainPriceInput, setMainPriceInput] = useState('');
  const [mainCheckoutUrlInput, setMainCheckoutUrlInput] = useState('');
  const [savingMainProduct, setSavingMainProduct] = useState(false);

  // Visual Identity Icon Tabs & Preview States
  const [visualIconTab, setVisualIconTab] = useState<'favicon' | 'android' | 'ios'>('favicon');
  const [faviconLoadError, setFaviconLoadError] = useState(false);
  const [androidIconLoadError, setAndroidIconLoadError] = useState(false);
  const [iosIconLoadError, setIosIconLoadError] = useState(false);

  // Official Sales Dashboard states
  const [salesList, setSalesList] = useState<any[]>([]);
  const [salesMetrics, setSalesMetrics] = useState<any>({
    totalRevenue: 0,
    totalCount: 0,
    averageTicket: 0,
    refundCount: 0,
    cancelCount: 0,
    statusDistribution: {},
    topProducts: [],
    paymentTypeDistribution: {}
  });
  const [loadingSales, setLoadingSales] = useState<boolean>(false);

  // Sales Filters
  const [salesStartDate, setSalesStartDate] = useState<string>('');
  const [salesEndDate, setSalesEndDate] = useState<string>('');
  const [salesProductId, setSalesProductId] = useState<string>('all');
  const [salesProductType, setSalesProductType] = useState<string>('all');
  const [salesStatus, setSalesStatus] = useState<string>('all');
  const [salesPaymentType, setSalesPaymentType] = useState<string>('all');
  const [salesSearch, setSalesSearch] = useState<string>('');
  const [salesDatePreset, setSalesDatePreset] = useState<string>('all');
  const [visibleSalesCount, setVisibleSalesCount] = useState<number>(20);

  // Payload detail modal state
  const [selectedSaleDetail, setSelectedSaleDetail] = useState<any | null>(null);

  // Admin password states
  const [adminPassword, setAdminPassword] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // User detail states
  const [userNewPassword, setUserNewPassword] = useState('');
  const [isChangingUserPassword, setIsChangingUserPassword] = useState(false);
  const [isUpdatingUserAi, setIsUpdatingUserAi] = useState(false);

  // User management states
  const [showUserCreator, setShowUserCreator] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('123456');
  const [newUserName, setNewUserName] = useState('');
  const [newUserCountryCode, setNewUserCountryCode] = useState('1');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);
  const [deletingUser, setDeletingUser] = useState(false);

  // View states
  const [view, setView] = useState<'list' | 'user_details'>('list');
  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    type: 'danger' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'danger'
  });

  // Settings local states
  const [localSettings, setLocalSettings] = useState<any>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [draftCustomTexts, setDraftCustomTexts] = useState<Record<string, string>>({});
  const [isSavingPages, setIsSavingPages] = useState(false);

  // IA Expert photo upload states
  const expertAvatarInputRef = useRef<HTMLInputElement>(null);
  const [expertCropperOpen, setExpertCropperOpen] = useState(false);
  const [expertCropperCustomSrc, setExpertCropperCustomSrc] = useState<string | null>(null);
  const [isDraggingExpertAvatar, setIsDraggingExpertAvatar] = useState(false);

  const handleExpertAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    let file: File | null = null;
    if ('dataTransfer' in e) {
      e.preventDefault();
      file = e.dataTransfer.files?.[0] || null;
    } else if ('target' in e && e.target.files) {
      file = e.target.files[0] || null;
    }

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Por favor, selecione um arquivo de imagem válido (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      toast.error('A imagem é muito pesada (máximo 15MB).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setExpertCropperCustomSrc(dataUrl);
      setExpertCropperOpen(true);
    };
    reader.readAsDataURL(file);

    if ('target' in e && e.target && (e.target as HTMLInputElement).value !== undefined) {
      (e.target as HTMLInputElement).value = '';
    }
  };

  const handleRandomExpertPortrait = () => {
    const randomId = Math.floor(Math.random() * 99) + 1;
    const randomUrl = `https://randomuser.me/api/portraits/women/${randomId}.jpg`;
    setDraftCustomTexts(prev => ({ ...prev, 'ai_expert.avatar_url': randomUrl }));
    toast.success(`Foto aleatória de expert aplicada (#${randomId})! Clique em Salvar Alterações.`);
  };

  const handleExpertCropperConfirm = (url: string) => {
    setDraftCustomTexts(prev => ({ ...prev, 'ai_expert.avatar_url': url }));
    setExpertCropperCustomSrc(null);
    setExpertCropperOpen(false);
    toast.success('Foto da IA Expert atualizada! Clique em Salvar Alterações para publicar.');
  };

  const handleSaveMainProduct = async () => {
    try {
      setSavingMainProduct(true);
      const newCustomTexts = {
        ...settings.custom_texts,
        main_product_id: mainProductIdInput.trim(),
        main_price: mainPriceInput.trim(),
        main_checkout_url: mainCheckoutUrlInput.trim(),
      };
      await updateSettings({ 
        custom_texts: newCustomTexts,
        main_course_hotmart_id: mainProductIdInput.trim()
      });
      setShowMainProductModal(false);
    } catch (err: any) {
      toast.error('Erro ao salvar as configurações: ' + err.message);
    } finally {
      setSavingMainProduct(false);
    }
  };

  const fetchSalesData = async (resetPagination = false) => {
    setLoadingSales(true);
    if (resetPagination) {
      setVisibleSalesCount(20);
    }
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const queryParams = new URLSearchParams({
        action: 'sales-list',
        startDate: salesStartDate,
        endDate: salesEndDate,
        productId: salesProductId,
        productType: salesProductType,
        status: salesStatus,
        paymentType: salesPaymentType,
        search: salesSearch
      });

      const headers: Record<string, string> = {
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const res = await safeFetch(`/api/v1/admin?${queryParams.toString()}`, { headers });

      if (res && Array.isArray(res.sales) && res.sales.length > 0) {
        setSalesList(res.sales);
        setSalesMetrics(res.metrics || {});
        return;
      }

      // Fallback direto via Supabase (reconcilia tabela sales + hotmart_events) caso API esteja offline ou vazia
      const [directSalesRes, directEventsRes] = await Promise.allSettled([
        supabase.from('sales').select('*').order('purchase_date', { ascending: false }).limit(2000),
        supabase.from('hotmart_events').select('*').order('processed_at', { ascending: false }).limit(1000)
      ]);

      const salesByTx = new Map<string, any>();
      if (directSalesRes.status === 'fulfilled' && !directSalesRes.value.error && Array.isArray(directSalesRes.value.data)) {
        for (const s of directSalesRes.value.data) {
          const key = String(s?.transaction_id || s?.id || '').trim();
          if (key) salesByTx.set(key, { ...s });
        }
      }

      const mappedByHotmartId = new Map<string, { type: string; name?: string }>();
      for (const p of mappedProducts || []) {
        if (p?.hotmart_product_id) {
          mappedByHotmartId.set(String(p.hotmart_product_id).trim(), {
            type: p.product_type || 'main_product',
            name: p.name
          });
        }
      }

      const evRows =
        directEventsRes.status === 'fulfilled' && !directEventsRes.value.error && Array.isArray(directEventsRes.value.data)
          ? [...directEventsRes.value.data].sort(
              (a, b) => new Date(a?.processed_at || a?.created_at || 0).getTime() - new Date(b?.processed_at || b?.created_at || 0).getTime()
            )
          : [];

      for (const ev of evRows) {
        const stStr = String(ev?.status || '').toLowerCase();
        if (stStr === 'unauthorized_token' || stStr === 'error') continue;
        let payload: any = ev?.payload;
        if (typeof payload === 'string') {
          try { payload = JSON.parse(payload); } catch { payload = {}; }
        }
        payload = payload || {};
        const evUpper = String(ev?.event || payload?.event || payload?.status || '').toUpperCase();
        const isApproval =
          evUpper.includes('APPROVED') || evUpper.includes('COMPLETE') || evUpper.includes('ACTIVATED') ||
          evUpper.includes('APROVAD') || evUpper.includes('COMPLET') ||
          evUpper === 'PURCHASE_OUT_OF_SHOPPING_CART' || evUpper === 'SUBSCRIPTION_RENEWAL';
        const isRefund = evUpper.includes('REFUND') || evUpper.includes('REEMBOLS');
        const isChargeback = evUpper.includes('CHARGEBACK');
        const isCancel = evUpper.includes('CANCEL') || evUpper.includes('PROTEST') || evUpper.includes('EXPIRED') || evUpper.includes('INACTIVE');
        if (!isApproval && !isRefund && !isChargeback && !isCancel) continue;

        const txId = String(payload?.data?.purchase?.transaction || payload?.transaction || ev?.transaction_id || ev?.id || '').trim();
        if (!txId) continue;

        const rawNum = payload?.data?.product?.id ?? payload?.prod ?? payload?.product_id;
        const validNum = rawNum && String(rawNum) !== '0' ? String(rawNum).trim() : '';
        const prodId = validNum || (ev?.hotmart_product_id && ev.hotmart_product_id !== 'N/A' ? String(ev.hotmart_product_id).trim() : '') || String(payload?.data?.product?.ucode || 'main_product');
        const mapped = mappedByHotmartId.get(prodId);
        const prodType = mapped?.type || 'main_product';
        const prodName = String(payload?.data?.product?.name || mapped?.name || `Produto Hotmart (${prodId})`).trim();
        const rawPrice = payload?.data?.purchase?.price?.value ?? payload?.data?.purchase?.full_price?.value ?? payload?.price;
        const amt = rawPrice !== undefined && rawPrice !== null && !isNaN(Number(rawPrice)) ? Number(rawPrice) : (payload?.is_simulation ? 97 : 0);
        const payType = String(payload?.data?.purchase?.payment?.type ?? payload?.payment_type ?? 'PIX').toUpperCase();
        const saleStatus = isRefund ? 'refunded' : isChargeback ? 'chargeback' : isCancel ? 'canceled' : 'approved';
        const rawDate = payload?.data?.purchase?.approved_date || payload?.data?.purchase?.order_date || payload?.creation_date || ev?.processed_at || ev?.created_at;
        let pDate = new Date().toISOString();
        if (rawDate) {
          const d = new Date(typeof rawDate === 'number' || /^\d+$/.test(String(rawDate)) ? Number(rawDate) : String(rawDate));
          if (!isNaN(d.getTime())) pDate = d.toISOString();
        }
        const buyerEmail = String(payload?.data?.buyer?.email || payload?.buyer?.email || ev?.buyer_email || '').trim().toLowerCase();
        const buyerName = String(payload?.data?.buyer?.name || payload?.buyer?.name || (buyerEmail ? buyerEmail.split('@')[0] : 'Comprador Hotmart')).trim();

        const existing = salesByTx.get(txId);
        if (!existing) {
          salesByTx.set(txId, {
            id: ev?.id || txId,
            transaction_id: txId,
            buyer_name: buyerName,
            buyer_email: buyerEmail,
            product_id: prodId,
            product_name: prodName,
            product_type: prodType,
            amount: amt,
            currency: String(payload?.data?.purchase?.price?.currency_value ?? 'BRL').toUpperCase(),
            payment_type: payType,
            status: saleStatus,
            event_type: ev?.event || evUpper,
            purchase_date: pDate,
            raw_payload: payload
          });
        } else if (!isApproval) {
          existing.status = saleStatus;
          existing.event_type = ev?.event || evUpper;
        }
      }

      let combined = Array.from(salesByTx.values()).sort(
        (a, b) => (new Date(b.purchase_date || b.created_at || 0).getTime() || 0) - (new Date(a.purchase_date || a.created_at || 0).getTime() || 0)
      );

      if (salesStartDate) {
        const sMs = new Date(salesStartDate).getTime();
        if (!isNaN(sMs)) combined = combined.filter(s => (new Date(s.purchase_date || s.created_at || 0).getTime() || 0) >= sMs);
      }
      if (salesEndDate) {
        const eMs = new Date(salesEndDate).getTime();
        if (!isNaN(eMs)) combined = combined.filter(s => (new Date(s.purchase_date || s.created_at || 0).getTime() || 0) <= eMs);
      }
      if (salesProductId && salesProductId !== 'all') {
        combined = combined.filter(s => String(s.product_id || '').trim() === String(salesProductId).trim());
      }
      if (salesProductType && salesProductType !== 'all') {
        combined = combined.filter(s => s.product_type === salesProductType);
      }
      if (salesStatus && salesStatus !== 'all') {
        combined = combined.filter(s => s.status === salesStatus);
      }
      if (salesPaymentType && salesPaymentType !== 'all') {
        combined = combined.filter(s => String(s.payment_type || '').toUpperCase() === salesPaymentType.toUpperCase());
      }
      if (salesSearch.trim()) {
        const q = salesSearch.toLowerCase().trim();
        combined = combined.filter(s =>
          s.buyer_email?.toLowerCase().includes(q) ||
          s.buyer_name?.toLowerCase().includes(q) ||
          s.transaction_id?.toLowerCase().includes(q) ||
          s.product_name?.toLowerCase().includes(q)
        );
      }

      if (combined.length > 0 || !res) {
        let grossRevenue = 0;
        let refundedAmount = 0;
        let canceledAmount = 0;
        let chargebackAmount = 0;
        let approvedCount = 0;
        let refundCount = 0;
        let cancelCount = 0;
        let chargebackCount = 0;
        const productStats: Record<string, { name: string; type: string; count: number; total: number }> = {};
        const paymentStats: Record<string, { count: number; total: number }> = {};

        combined.forEach(s => {
          const st = s.status || 'approved';
          const amt = Number(s.amount) || 0;
          if (st === 'approved') {
            grossRevenue += amt;
            approvedCount += 1;
            const pk = s.product_id || s.product_name;
            if (!productStats[pk]) productStats[pk] = { name: s.product_name, type: s.product_type, count: 0, total: 0 };
            productStats[pk].count += 1;
            productStats[pk].total += amt;
            const payk = s.payment_type || 'PIX';
            if (!paymentStats[payk]) paymentStats[payk] = { count: 0, total: 0 };
            paymentStats[payk].count += 1;
            paymentStats[payk].total += amt;
          } else if (st === 'refunded') {
            refundCount += 1;
            refundedAmount += amt;
          } else if (st === 'canceled') {
            cancelCount += 1;
            canceledAmount += amt;
          } else if (st === 'chargeback') {
            chargebackCount += 1;
            chargebackAmount += amt;
          }
        });

        const totalDeductions = refundedAmount + canceledAmount + chargebackAmount;
        const totalRevenue = Math.max(0, grossRevenue - totalDeductions);
        setSalesList(combined);
        setSalesMetrics({
          totalRevenue,
          grossRevenue,
          totalDeductions,
          refundedAmount,
          canceledAmount,
          chargebackAmount,
          totalCount: approvedCount,
          approvedCount,
          averageTicket: approvedCount > 0 ? grossRevenue / approvedCount : 0,
          refundCount,
          cancelCount,
          chargebackCount,
          topProducts: Object.values(productStats).sort((a, b) => b.total - a.total).slice(0, 5),
          paymentTypeDistribution: paymentStats
        });
      } else {
        setSalesList(res.sales || []);
        setSalesMetrics(res.metrics || {});
      }
    } catch (err) {
      console.error('Error fetching sales:', err);
    } finally {
      setLoadingSales(false);
    }
  };

  const applySalesDatePreset = (preset: string) => {
    setSalesDatePreset(preset);
    const now = new Date();
    let start = '';
    let end = '';
    if (preset === 'today') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      end = now.toISOString();
    } else if (preset === '7days') {
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      end = now.toISOString();
    } else if (preset === '30days') {
      start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      end = now.toISOString();
    } else if (preset === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      end = now.toISOString();
    }
    setSalesStartDate(start);
    setSalesEndDate(end);
  };

  const isAdminAuthorized = !settings?.admin_email || user.email?.toLowerCase() === settings?.admin_email?.toLowerCase();

  useEffect(() => {
    if (activeTab === 'notifications') {
      checkFirebaseStatus();
      fetchNotificationHistory();
    }
  }, [activeTab]);

  useEffect(() => {
    const fetchUnreadTestimonials = async () => {
      const deletedSet = new Set<string>();
      try {
        const raw = localStorage.getItem('app_deleted_testimonial_ids');
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) parsed.forEach((id: any) => typeof id === 'string' && deletedSet.add(id));
      } catch {}

      // 1. Prefer API route (already filters deleted IDs across DB + cloud memory)
      try {
        const res = await fetch('/api/v1/testimonials?all=true');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setUnreadTestimonialsCount(data.filter((t: any) => !t.is_read && !deletedSet.has(t.id)).length);
            return;
          }
        }
      } catch (e) {}

      // 2. Fallback to direct query from dedicated testimonials table
      try {
        const { data, error } = await supabase
          .from('testimonials')
          .select('id, is_read')
          .eq('is_read', false);
        if (!error && Array.isArray(data)) {
          setUnreadTestimonialsCount(data.filter((t: any) => !deletedSet.has(t.id)).length);
          return;
        }
      } catch (e) {}

      // 3. Fallback to local cache if offline
      try {
        const local = localStorage.getItem('app_testimonials_cache');
        if (local) {
          const parsed = JSON.parse(local);
          setUnreadTestimonialsCount(parsed.filter((t: any) => !t.is_read && !deletedSet.has(t.id)).length);
        }
      } catch {}
    };
    fetchUnreadTestimonials();
  }, []);

  useEffect(() => {
    if (activeTab === 'vendas') {
      fetchSalesData(true);
    }
  }, [activeTab]);

  const fetchNotificationHistory = async () => {
    setLoadingHistory(true);
    try {
      let { data: { session } } = await supabase.auth.getSession();
      let token = session?.access_token;
      if (!token) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        token = refreshed?.session?.access_token;
      }

      const headers: Record<string, string> = {
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const data = await safeFetch('/api/v1/notifications?action=notification-history', {
        headers
      });

      // Retrieve cached local history
      let localCache: any[] = [];
      try {
        const cachedRaw = localStorage.getItem('admin_notification_history_cache');
        if (cachedRaw) localCache = JSON.parse(cachedRaw) || [];
      } catch {}

      if (Array.isArray(data) && data.length > 0) {
        const map = new Map<string, any>();
        data.forEach((item: any) => { if (item?.id) map.set(item.id, item); });
        localCache.forEach((item: any) => { if (item?.id && !map.has(item.id)) map.set(item.id, item); });
        const merged = Array.from(map.values()).sort(
          (a: any, b: any) => new Date(b.created_at || b.sent_at || 0).getTime() - new Date(a.created_at || a.sent_at || 0).getTime()
        );
        try {
          localStorage.setItem('admin_notification_history_cache', JSON.stringify(merged));
        } catch {}
        setNotificationHistory(merged);
        return;
      }
      
      // Fallback robusto para buscar direto da tabela notification_history
      const { data: directHist, error: directErr } = await supabase
        .from('notification_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (!directErr && directHist && directHist.length > 0) {
        const map = new Map<string, any>();
        directHist.forEach((item: any) => { if (item?.id) map.set(item.id, item); });
        localCache.forEach((item: any) => { if (item?.id && !map.has(item.id)) map.set(item.id, item); });
        const merged = Array.from(map.values()).sort(
          (a: any, b: any) => new Date(b.created_at || b.sent_at || 0).getTime() - new Date(a.created_at || a.sent_at || 0).getTime()
        );
        try {
          localStorage.setItem('admin_notification_history_cache', JSON.stringify(merged));
        } catch {}
        setNotificationHistory(merged);
        return;
      }

      // If remote returned empty or failed, retain local cache so history never vanishes
      if (localCache.length > 0) {
        setNotificationHistory(localCache);
      } else if (Array.isArray(data)) {
        setNotificationHistory(data);
      }
    } catch (e) {
      console.error('Error fetching history:', e);
      try {
        const cachedRaw = localStorage.getItem('admin_notification_history_cache');
        if (cachedRaw) {
          const localCache = JSON.parse(cachedRaw) || [];
          if (localCache.length > 0) {
            setNotificationHistory(localCache);
            return;
          }
        }
        const { data: directHist } = await supabase
          .from('notification_history')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200);
        if (directHist) setNotificationHistory(directHist);
      } catch {}
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchBroadcastDetails = async (broadcast: any) => {
    setSelectedBroadcast(broadcast);
    setBroadcastDetailsFilter('all');
    setBroadcastDetailsSearch('');
    setLoadingDetails(true);
    try {
      let { data: { session } } = await supabase.auth.getSession();
      let token = session?.access_token;
      if (!token) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        token = refreshed?.session?.access_token;
      }

      const headers: Record<string, string> = {
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const data = await safeFetch(`/api/v1/notifications?action=notification-details&id=${broadcast.id}`, {
        headers
      });
      if (Array.isArray(data)) {
        setViewingBroadcastDetails(data);
      } else {
        setViewingBroadcastDetails([]);
      }
    } catch (e) {
      console.error('Error fetching details:', e);
      setViewingBroadcastDetails([]);
    } finally {
      setLoadingDetails(false);
    }
  };

  const checkFirebaseStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const status = await safeFetch('/api/v1/admin?action=info', {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      if (status) setFirebaseStatus(status);
    } catch (e) {
      console.error('Error checking firebase status:', e);
    }
  };

  const handleToggleUserUnlimitedAi = async (targetUser: any) => {
    if (!targetUser?.id) return;
    setIsUpdatingUserAi(true);
    const isUnlocked = Boolean(
      targetUser.has_unlimited_ai || 
      userPurchases.some(p => ['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(String(p).toLowerCase()))
    );
    try {
      await toggleCourseAccess(targetUser.id, 'ai_subscription', isUnlocked);
    } finally {
      setIsUpdatingUserAi(false);
    }
  };

  const handleMoveCourse = async (courseId: string, direction: 'up' | 'down') => {
    // Determine the category of the course to move locally within its filter
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    let categoryCourses: any[] = [];
    if (course.is_bonus) {
      categoryCourses = courses.filter(c => c.is_bonus);
    } else if (course.is_free) {
      categoryCourses = courses.filter(c => !c.is_bonus && c.is_free);
    } else {
      categoryCourses = courses.filter(c => !c.is_bonus && !c.is_free);
    }

    // Sort by order_index primarily
    categoryCourses.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));

    const currentIndex = categoryCourses.findIndex(c => c.id === courseId);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= categoryCourses.length) return;

    // Swap locally
    const updatedCategory = [...categoryCourses];
    [updatedCategory[currentIndex], updatedCategory[targetIndex]] = [updatedCategory[targetIndex], updatedCategory[currentIndex]];

    // Re-assign order_indexes for the whole category to be safe
    const updates = updatedCategory.map((c, idx) => ({
      ...c,
      order_index: idx
    }));

    // Update state optimistically
    const newCourses = courses.map(c => {
      const update = updates.find(u => u.id === c.id);
      return update ? { ...c, order_index: update.order_index } : c;
    });
    setCourses(newCourses);

    try {
      // Use a more robust upsert or just update individual rows to be safe
      // but batch upsert with onConflict is definitely more efficient.
      const { error } = await supabase
        .from('courses')
        .upsert(updates, { onConflict: 'id' });
        
      if (error) throw error;
      toast.success('Ordem atualizada!');
    } catch (err: any) {
      toast.error('Erro ao salvar ordem: ' + err.message);
      fetchData(); // Rollback
    }
  };

  useEffect(() => {
    if (settings && !localSettings) {
      const initialLocal: any = { ...settings };
      
      // Mapeia os nomes do banco para os nomes usados no estado local da UI
      initialLocal.support_whatsapp_home_floating = settings.support_whatsapp_floating_enabled;
      initialLocal.support_type = settings.custom_texts?.['config.support_type'] || settings.support_type || 'floating';
      initialLocal.support_whatsapp_community_floating = settings.support_whatsapp_floating_community_enabled;
      initialLocal.support_whatsapp_profile_floating = settings.support_whatsapp_floating_profile_enabled;
      initialLocal.support_whatsapp_course_floating = settings.support_whatsapp_floating_course_enabled;

      // Carrega configurações de aula do custom_texts
      initialLocal.support_whatsapp_lesson_enabled = settings.custom_texts?.['config.support_whatsapp_lesson_enabled'] === 'true';
      initialLocal.support_email_lesson_enabled = settings.custom_texts?.['config.support_email_lesson_enabled'] === 'true';
      initialLocal.support_whatsapp_lesson_floating = settings.custom_texts?.['config.support_whatsapp_lesson_floating'] === 'true';

      // Configurações da página de preview (padrão true se não definido)
      initialLocal.support_whatsapp_preview_enabled = settings.custom_texts?.['config.support_whatsapp_preview_enabled'] !== 'false';
      initialLocal.support_email_preview_enabled = settings.custom_texts?.['config.support_email_preview_enabled'] !== 'false';
      initialLocal.support_whatsapp_preview_floating = settings.custom_texts?.['config.support_whatsapp_preview_floating'] !== 'false';

      // Configurações da página de login
      initialLocal.support_whatsapp_login_floating = settings.custom_texts?.['config.support_whatsapp_login_floating'] !== undefined
        ? settings.custom_texts['config.support_whatsapp_login_floating'] === 'true'
        : (settings.support_whatsapp_login_floating ?? true);
      initialLocal.support_whatsapp_login_enabled = settings.support_whatsapp_login_enabled ?? true;
      initialLocal.support_email_login_enabled = settings.support_email_login_enabled ?? true;

      // Fallbacks para valores que podem estar nulos no banco mas que a UI espera como booleanos
      initialLocal.support_whatsapp_home_enabled = settings.support_whatsapp_home_enabled ?? true;
      initialLocal.support_email_home_enabled = settings.support_email_home_enabled ?? true;
      initialLocal.support_whatsapp_community_enabled = settings.support_whatsapp_community_enabled ?? true;
      initialLocal.support_email_community_enabled = settings.support_email_community_enabled ?? true;
      initialLocal.support_whatsapp_profile_enabled = settings.support_whatsapp_profile_enabled ?? true;
      initialLocal.support_email_profile_enabled = settings.support_email_profile_enabled ?? true;
      initialLocal.support_whatsapp_course_enabled = settings.support_whatsapp_course_enabled ?? true;
      initialLocal.support_email_course_enabled = settings.support_email_course_enabled ?? true;
      initialLocal.show_course_titles_home = settings.show_course_titles_home ?? (settings.custom_texts?.['config.show_course_titles_home'] === 'true');
      initialLocal.enable_testimonials = settings.enable_testimonials ?? (settings.custom_texts?.['home.enable_testimonials'] !== 'false');
      let resolvedFavicon = settings.favicon_url || settings.custom_texts?.['config.favicon_url'] || '';
      if (resolvedFavicon.includes('LogoMT.png')) {
        resolvedFavicon = resolvedFavicon.replace('LogoMT.png', 'LogoMTiPhone.png');
      }
      let resolvedIos = settings.ios_icon_url || settings.custom_texts?.['config.ios_icon_url'] || '';
      if ((!resolvedIos || resolvedIos.includes('LogoAndroid.png')) && settings.logo_url && settings.logo_url.includes('iPhone')) {
        resolvedIos = settings.logo_url;
      }
      if (!resolvedIos || resolvedIos.includes('LogoAndroid.png')) {
        resolvedIos = 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/Ebooks/BANNER/LogoMTiPhone.png';
      }
      if (!resolvedFavicon || resolvedFavicon.includes('LogoMT.png')) {
        resolvedFavicon = resolvedIos || 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/Ebooks/BANNER/LogoMTiPhone.png';
      }
      let resolvedAndroid = settings.android_icon_url || settings.custom_texts?.['config.android_icon_url'] || settings.pwa_icon_url || 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/Ebooks/BANNER/LogoAndroid.png';

      initialLocal.favicon_url = resolvedFavicon;
      initialLocal.pwa_icon_url = resolvedAndroid;
      initialLocal.android_icon_url = resolvedAndroid;
      initialLocal.ios_icon_url = resolvedIos;
      initialLocal.login_platform_name = settings.login_platform_name || settings.custom_texts?.['auth.platform_name'] || '';

      setLocalSettings(initialLocal);
    }
    
    const defaultEdgeUrl = isSupabaseConfigured && supabase ? (supabase as any).supabaseUrl + '/functions/v1/hotmart-webhook' : '';
    if (settings?.custom_texts?.['hotmart.webhook_url']) {
      setCustomWebhookInput(settings.custom_texts['hotmart.webhook_url']);
    } else if (defaultEdgeUrl && !customWebhookInput) {
      setCustomWebhookInput(defaultEdgeUrl);
    }

    if (settings?.custom_texts?.['hotmart.webhook_token']) {
      setCustomWebhookTokenInput(settings.custom_texts['hotmart.webhook_token']);
    }

    if (settings?.custom_texts && Object.keys(draftCustomTexts).length === 0) {
      setDraftCustomTexts(settings.custom_texts);
    }

    const rawCatalog = (settings?.custom_texts as any)?.hotmart_products_catalog;
    if (Array.isArray(rawCatalog) && rawCatalog.length > 0) {
      setMappedProducts(prev => {
        if (prev.length === 0) {
          return rawCatalog.map((p: any) => ({
            ...p,
            name: p.product_name || p.name || ''
          }));
        }
        return prev;
      });
    }
  }, [settings, localSettings]);

  useEffect(() => {
    fetchData();

    // Fetch unread testimonials count for badge
    const fetchUnreadTestimonials = async () => {
      const deletedSet = new Set<string>();
      try {
        const raw = localStorage.getItem('app_deleted_testimonial_ids');
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) parsed.forEach((id: any) => typeof id === 'string' && deletedSet.add(id));
      } catch {}

      try {
        const res = await fetch('/api/v1/testimonials?all=true');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setUnreadTestimonialsCount(data.filter((t: any) => !t.is_read && !deletedSet.has(t.id)).length);
            return;
          }
        }
      } catch (e) {}
      try {
        const { data, error } = await supabase
          .from('testimonials')
          .select('id, is_read')
          .eq('is_read', false);

        if (!error && Array.isArray(data)) {
          setUnreadTestimonialsCount(data.filter((t: any) => !deletedSet.has(t.id)).length);
        } else {
          const local = localStorage.getItem('app_testimonials_cache');
          if (local) {
            const parsed = JSON.parse(local);
            const unread = parsed.filter((t: any) => !t.is_read && !deletedSet.has(t.id)).length;
            setUnreadTestimonialsCount(unread);
          }
        }
      } catch (e) {}
    };

    fetchUnreadTestimonials();
  }, [activeTab]);

  const fetchCourses = async (showToast: boolean = false) => {
    setLoadingCourses(true);
    try {
      let response = await supabase
        .from('courses')
        .select('*')
        .order('order_index', { ascending: true });
      
      if (response.error && (response.error.code === '42703' || response.error.message?.includes('order_index'))) {
        response = await supabase
          .from('courses')
          .select('*')
          .order('created_at', { ascending: true });
      }

      if (!response.error && response.data) {
        const sorted = [...response.data].sort((a, b) => {
          const orderA = a.order_index ?? 9999;
          const orderB = b.order_index ?? 9999;
          if (orderA !== orderB) return orderA - orderB;
          return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        });
        setCourses(applyCourseOverrides(sorted));
      }

      const { data: chaptersData } = await supabase.from('chapters').select('id, content_type, modules!inner(course_id)');
      if (chaptersData) {
        const stats: Record<string, { lessons: number, materials: number }> = {};
        chaptersData.forEach((ch: any) => {
          const courseId = ch.modules.course_id;
          if (!stats[courseId]) stats[courseId] = { lessons: 0, materials: 0 };
          if (ch.content_type === 'video' || ch.content_type === 'audio' || ch.content_type === 'html' || ch.content_type === 'html_app') stats[courseId].lessons++;
          else stats[courseId].materials++;
        });
        setCourseStats(stats);
      }

      dataCache.invalidate();
      if (showToast) {
        toast.success('Lista de cursos atualizada!');
      }
    } catch (err: any) {
      console.error('Error fetching courses:', err);
      if (showToast) toast.error('Erro ao atualizar cursos');
    } finally {
      setLoadingCourses(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const { data: packagesData, error: packagesError } = await supabase
        .from('course_packages')
        .select('*, package_courses(course_id)')
        .order('created_at', { ascending: false });
      
      if (!packagesError && packagesData) {
        setCoursePackages(packagesData);
        return packagesData;
      }
    } catch (e) {
      console.error('Error fetching packages:', e);
    }
    return [];
  };

  const getAdminTokenSafe = async (): Promise<string | undefined> => {
    try {
      const validSession = await ensureValidSupabaseSession();
      if (validSession?.access_token) {
        return validSession.access_token;
      }
      const { data: { session } } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
      if (session?.access_token) {
        return session.access_token;
      }
      // Check direct localStorage fallback across all known storage keys
      if (typeof window !== 'undefined') {
        const primary = localStorage.getItem('maternidade_premium_auth');
        if (primary) {
          try {
            const parsed = JSON.parse(primary);
            const tok = parsed?.access_token || parsed?.currentSession?.access_token || parsed?.session?.access_token;
            if (tok) return tok;
          } catch {}
        }
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && (key.includes('auth') || key.includes('token') || key.includes('sb-') || key.includes('mt_'))) {
            try {
              const val = localStorage.getItem(key);
              if (val) {
                if (val.startsWith('eyJ')) return val;
                const parsed = JSON.parse(val);
                const tok = parsed?.access_token || parsed?.currentSession?.access_token || parsed?.session?.access_token;
                if (tok) return tok;
              }
            } catch {}
          }
        }
      }
      return undefined;
    } catch {
      return undefined;
    }
  };


  const fetchData = async () => {
    setLoading(true);
    try {
      const tasks: Promise<any>[] = [];

      // Fetch courses (if empty or on courses tab)
      if (courses.length === 0 || activeTab === 'courses') {
        tasks.push(fetchCourses(false));
      }

      // Always keep packages freshly loaded
      tasks.push(fetchPackages());

      // Questions (strictly from chapter_questions)
      if (pendingQuestions.length === 0 || activeTab === 'questions') {
        tasks.push((async () => {
          try {
            const { data: dbData, error: dbErr } = await supabase
              .from('chapter_questions')
              .select('*, chapters:chapter_id(title, modules:module_id(courses:course_id(title)))')
              .order('created_at', { ascending: false });

            if (!dbErr && Array.isArray(dbData)) {
              setPendingQuestions(dbData);
              if (activeTab === 'questions') {
                const unreadIds = dbData
                  .filter((q: any) => q?.id && !q.is_read_by_admin)
                  .map((q: any) => q.id);
                if (unreadIds.length > 0) {
                  try {
                    await supabase.from('chapter_questions').update({ is_read_by_admin: true }).in('id', unreadIds);
                  } catch {}
                }
              }
            } else {
              const token = await getAdminTokenSafe();
              const headers: Record<string, string> = {
                'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
              };
              if (token) headers['Authorization'] = `Bearer ${token}`;
              const apiRes = await safeFetch(
                `/api/v1/admin?action=questions-list${activeTab === 'questions' ? '&markRead=true' : ''}`,
                { headers }
              );
              if (apiRes?.success && Array.isArray(apiRes.questions)) {
                setPendingQuestions(apiRes.questions);
              }
            }
          } catch (e) {
            console.error('Error in fetchQuestions:', e);
          }
        })());
      }

      // Run shared background tasks in parallel
      await Promise.all(tasks);

      // Get session once for tab-specific requests
      const { data: { session } } = await supabase.auth.getSession();

      if (activeTab === 'users') {
        let loadedUsers: any[] = [];
        const adminToken = await getAdminTokenSafe();

        if (adminToken) {
          try {
            const data = await safeFetch('/api/v1/admin?action=users-list', {
              headers: { 'Authorization': `Bearer ${adminToken}` }
            });
            if (data && !data.error && Array.isArray(data) && data.length > 0) {
              loadedUsers = data;
            }
          } catch (e) {
            console.warn('[AdminPanel] Error fetching from users-list API:', e);
          }
        }

        // Guaranteed fallback: If API returned empty, error, or no token was present, query profiles directly from Supabase
        if (loadedUsers.length === 0) {
          try {
            let { data: profiles, error: profErr } = await supabase
              .from('profiles')
              .select('*')
              .order('updated_at', { ascending: false });
            if (profErr || !profiles || profiles.length === 0) {
              const res = await supabase.from('profiles').select('*');
              profiles = res.data || [];
            }

            if (profiles && profiles.length > 0) {
              loadedUsers = profiles;
            }
          } catch (err) {
            console.error('[AdminPanel] Fallback profiles query error:', err);
          }
        }

        // Fallback RPC check for last sign in
        let rpcUsersMap = new Map();
        try {
          const { data: rpcUsers } = await supabase.rpc('get_users_with_last_sign_in');
          if (Array.isArray(rpcUsers)) {
            rpcUsers.forEach((ru: any) => {
              if (ru.id) rpcUsersMap.set(ru.id, ru);
            });
          }
        } catch {}

        let list = (loadedUsers || []).map((p: any) => {
          const rpcUser = rpcUsersMap.get(p.id);
          const isCurrent = session?.user && (session.user.id === p.id || session.user.email?.toLowerCase() === p.email?.toLowerCase());
          const resolvedLast = rpcUser?.last_sign_in_at || p.last_sign_in_at || (isCurrent ? session?.user?.last_sign_in_at : null) || p.updated_at || null;
          const resolvedName = p.full_name || p.user_metadata?.full_name || p.name || '';
          const resolvedPhone = p.phone || p.user_metadata?.phone || '';

          return {
            ...p,
            full_name: resolvedName,
            phone: resolvedPhone,
            last_sign_in_at: resolvedLast,
            has_access: p.has_access !== false,
            has_unlimited_ai: !!p.has_unlimited_ai,
            user_metadata: {
              ...(p.user_metadata || {}),
              full_name: resolvedName,
              phone: resolvedPhone,
              has_unlimited_ai: !!p.has_unlimited_ai,
              has_access: p.has_access !== false
            }
          };
        });
        setAllUsers(list);
      }

      if (activeTab === 'vendas') {
        const adminToken = await getAdminTokenSafe();
        if (adminToken) {
          const data = await safeFetch('/api/v1/admin?action=purchases-list', {
            headers: { 'Authorization': `Bearer ${adminToken}` }
          });
          if (data && !data.error && Array.isArray(data)) {
            setAllPurchases(data);
          } else {
            try {
              const { data: pData } = await supabase.from('purchases').select('*');
              setAllPurchases(pData || []);
            } catch {
              setAllPurchases([]);
            }
          }
        } else {
          try {
            const { data: pData } = await supabase.from('purchases').select('*');
            setAllPurchases(pData || []);
          } catch {
            setAllPurchases([]);
          }
        }
      }

      if (activeTab === 'central_produtos' || mappedProducts.length === 0) {
        await fetchCentralProducts();
      }
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const cleanAndDeduplicateCatalog = (rawList: any[], pkgsList?: any[]) => {
    if (!Array.isArray(rawList)) return [];
    
    const currentPkgs = pkgsList || coursePackages;
    const activePkgIds = new Set((currentPkgs || []).map((p: any) => p.id));
    
    let list = rawList.map(item => ({
      ...item,
      name: item.name || item.product_name || '',
      hotmart_product_id: item.hotmart_product_id ? String(item.hotmart_product_id).trim() : ''
    }));

    // Only filter out packages if we have a known populated list of active packages
    if (currentPkgs && currentPkgs.length > 0) {
      list = list.filter(item => {
        if (item.product_type === 'package') {
          const targetId = item.internal_target_id || item.id;
          if (targetId && activePkgIds.has(targetId)) return true;
          const matched = currentPkgs.some((p: any) => p.title && item.name && item.name.toLowerCase().includes(p.title.toLowerCase()));
          return matched;
        }
        return true;
      });
    }

    const cleanedList: any[] = [];
    const seenPackageTargetIds = new Set<string>();
    const seenCourseTargetIds = new Set<string>();

    // 1. Pick single main_product (prioritizing custom ID over HOTMART_PRODUTO_PRINCIPAL)
    const mainProds = list.filter(p => p.product_type === 'main_product');
    if (mainProds.length > 0) {
      const chosenMain = mainProds.find(p => p.hotmart_product_id && p.hotmart_product_id !== 'HOTMART_PRODUTO_PRINCIPAL') || mainProds[0];
      cleanedList.push(chosenMain);
    }

    // 2. Pick single ai_subscription (prioritizing custom ID over HOTMART_IA_VICTORIA)
    const aiProds = list.filter(p => p.product_type === 'ai_subscription');
    if (aiProds.length > 0) {
      const chosenAi = aiProds.find(p => p.hotmart_product_id && p.hotmart_product_id !== 'HOTMART_IA_VICTORIA') || aiProds[0];
      cleanedList.push(chosenAi);
    }

    // 3. Add all packages (deduplicating strictly by package internal_target_id)
    for (const item of list) {
      if (item.product_type === 'package') {
        const pkgKey = item.internal_target_id || item.id;
        if (!seenPackageTargetIds.has(pkgKey)) {
          seenPackageTargetIds.add(pkgKey);
          cleanedList.push(item);
        }
      }
    }

    // 4. Add all courses (deduplicating strictly by course internal_target_id)
    for (const item of list) {
      if (item.product_type === 'course') {
        const courseKey = item.internal_target_id || item.id;
        if (!seenCourseTargetIds.has(courseKey)) {
          seenCourseTargetIds.add(courseKey);
          cleanedList.push(item);
        }
      }
    }

    // 5. Add any other custom products
    for (const item of list) {
      if (!['main_product', 'ai_subscription', 'package', 'course'].includes(item.product_type)) {
        cleanedList.push(item);
      }
    }

    // Ensure course and package commercial names match exactly with course and package titles, and is_active is true
    for (const p of cleanedList) {
      if (p.product_type === 'course') {
        const c = courses.find((item: any) => item.id === p.internal_target_id || (p.hotmart_product_id && item.hotmart_product_id === p.hotmart_product_id));
        if (c?.title) p.name = c.title;
      } else if (p.product_type === 'package') {
        const pkg = (currentPkgs || coursePackages).find((item: any) => item.id === p.internal_target_id || (p.hotmart_product_id && item.hotmart_product_id === p.hotmart_product_id));
        if (pkg?.title) p.name = pkg.title;
      }
      p.is_active = true;
    }

    // Sanitize names for ai_subscription products
    for (const p of cleanedList) {
      if (p.product_type === 'ai_subscription' || (p.name && p.name.includes('Victoria'))) {
        p.name = p.name
          ? p.name.replace(/IA Victoria VIP \(Ilimitada\)/gi, 'IA Expert VIP (Ilimitada)')
                 .replace(/IA Victoria VIP/gi, 'IA Expert VIP')
                 .replace(/IA Victoria/gi, 'IA Expert')
          : 'IA Expert VIP (Ilimitada)';
      }
    }

    // Sort so 'main_product' is strictly the first item in the catalog
    cleanedList.sort((a: any, b: any) => {
      if (a.product_type === 'main_product') return -1;
      if (b.product_type === 'main_product') return 1;
      return 0;
    });

    if (cleanedList.length === 0 && rawList.length > 0) {
      return rawList.map(item => ({
        ...item,
        name: item.name || item.product_name || '',
        hotmart_product_id: item.hotmart_product_id ? String(item.hotmart_product_id).trim() : ''
      }));
    }

    return cleanedList;
  };

  const fetchCentralProducts = async (showToast = false) => {
    try {
      setIsSyncingProducts(true);
      const { data: { session } } = await supabase.auth.getSession();

      let rawList: any[] = [];
      let eventsRes: any = null;

      // 1. Try backend API endpoint if authenticated session exists
      if (session?.access_token) {
        try {
          const [productsRes, eRes] = await Promise.all([
            safeFetch('/api/v1/admin?action=products-list', {
              headers: { 'Authorization': `Bearer ${session.access_token}` }
            }),
            safeFetch('/api/v1/admin?action=webhook-events-list', {
              headers: { 'Authorization': `Bearer ${session.access_token}` }
            })
          ]);
          if (Array.isArray(productsRes) && productsRes.length > 0) {
            rawList = productsRes;
          }
          eventsRes = eRes;
        } catch (_) {}
      }

      // 2. Direct Supabase Fallback 1: check app_settings.custom_texts.hotmart_products_catalog
      if (rawList.length === 0) {
        try {
          const { data: appSet } = await supabase
            .from('app_settings')
            .select('custom_texts')
            .eq('id', 1)
            .maybeSingle();
          if (Array.isArray(appSet?.custom_texts?.hotmart_products_catalog) && appSet.custom_texts.hotmart_products_catalog.length > 0) {
            rawList = appSet.custom_texts.hotmart_products_catalog;
          }
        } catch (_) {}
      }

      // 3. Dedicated Server Settings Fallback 2: /api/v1/settings
      if (rawList.length === 0) {
        try {
          const sRes = await fetch('/api/v1/settings').then(r => r.json());
          if (Array.isArray(sRes?.custom_texts?.hotmart_products_catalog) && sRes.custom_texts.hotmart_products_catalog.length > 0) {
            rawList = sRes.custom_texts.hotmart_products_catalog;
          }
        } catch (_) {}
      }

      // 4. Memory Settings Context Fallback 3
      if (rawList.length === 0 && Array.isArray(settings?.custom_texts?.hotmart_products_catalog) && settings.custom_texts.hotmart_products_catalog.length > 0) {
        rawList = settings.custom_texts.hotmart_products_catalog;
      }

      // 5. Direct Supabase Fallback 4: check hotmart_products table directly
      if (rawList.length === 0) {
        try {
          const { data: directProds } = await supabase
            .from('hotmart_products')
            .select('*');
          if (Array.isArray(directProds) && directProds.length > 0) {
            rawList = directProds.map((p: any) => ({
              ...p,
              name: p.product_name || p.name || ''
            }));
          }
        } catch (_) {}
      }

      // 6. Synthesis Fallback 5: If still empty, auto-generate catalog from courses, packages, and settings
      if (rawList.length === 0) {
        const synth: any[] = [];
        const mainId = settings?.custom_texts?.['hotmart.main_product_id'] || settings?.custom_texts?.['main_course_hotmart_id'] || '8551374';
        const aiId = settings?.custom_texts?.['hotmart.unlimited_ai_product_id'] || settings?.custom_texts?.['hotmart.ai_product_id'] || '8602155';
        
        synth.push({
          id: 'prod_main_default',
          hotmart_product_id: String(mainId),
          name: 'Produto Principal (Acesso Geral à Plataforma)',
          product_type: 'main_product',
          checkout_url: settings?.custom_texts?.['hotmart.main_checkout_url'] || settings?.custom_texts?.['main_checkout_url'] || 'google.com',
          is_active: true,
          created_at: new Date().toISOString()
        });

        synth.push({
          id: 'prod_ai_default',
          hotmart_product_id: String(aiId),
          name: 'IA Expert VIP (Ilimitada)',
          product_type: 'ai_subscription',
          checkout_url: settings?.custom_texts?.['ai_expert.buy_more_url'] || 'https://www.google.com/',
          is_active: true,
          created_at: new Date().toISOString()
        });

        let liveCourses = courses;
        if (liveCourses.length === 0) {
          try {
            const { data: cData } = await supabase.from('courses').select('*');
            if (cData && cData.length > 0) liveCourses = cData;
          } catch (_) {}
        }

        let livePackages = coursePackages;
        if (livePackages.length === 0) {
          try {
            const { data: pData } = await supabase.from('course_packages').select('*');
            if (pData && pData.length > 0) livePackages = pData;
          } catch (_) {}
        }

        for (const c of liveCourses) {
          if (c.is_free || c.is_bonus) continue;
          synth.push({
            id: 'prod_' + (c.id ? c.id.slice(0, 7) : Math.random().toString(36).substring(2, 9)),
            hotmart_product_id: c.hotmart_product_id ? String(c.hotmart_product_id).trim() : '',
            name: c.title,
            product_type: 'course',
            internal_target_id: c.id,
            checkout_url: (c as any).checkout_url || '',
            is_active: true,
            created_at: new Date().toISOString()
          });
        }

        for (const p of livePackages) {
          synth.push({
            id: 'prod_' + (p.id ? p.id.slice(0, 7) : Math.random().toString(36).substring(2, 9)),
            hotmart_product_id: p.hotmart_product_id ? String(p.hotmart_product_id).trim() : '',
            name: p.title,
            product_type: 'package',
            internal_target_id: p.id,
            checkout_url: p.hotmart_checkout_url || '',
            description: p.description || '',
            is_active: true,
            created_at: new Date().toISOString()
          });
        }

        rawList = synth;
      }

      // Reconcile packages to ensure deleted packages aren't included
      let currentPkgs = coursePackages;
      try {
        const { data: freshPkgs } = await supabase
          .from('course_packages')
          .select('*, package_courses(course_id)');
        if (freshPkgs && freshPkgs.length > 0) {
          setCoursePackages(freshPkgs);
          currentPkgs = freshPkgs;
        }
      } catch (_) {}

      const cleanedList = cleanAndDeduplicateCatalog(rawList, currentPkgs);
      setMappedProducts(cleanedList);

      // Webhook logs handling
      if (eventsRes && !eventsRes.error && Array.isArray(eventsRes)) {
        setWebhookLogs(eventsRes);
      } else {
        try {
          const { data: directLogs } = await supabase
            .from('hotmart_events')
            .select('*')
            .order('processed_at', { ascending: false })
            .limit(100);
          if (directLogs) {
            setWebhookLogs(directLogs);
          }
        } catch (_) {}
      }

      if (showToast) {
        toast.success(`Catálogo de produtos (${cleanedList.length}) e logs atualizados!`);
      }
    } catch (e) {
      console.error('Error loading central products:', e);
      // Emergency context recovery if an uncaught exception occurred
      if (Array.isArray(settings?.custom_texts?.hotmart_products_catalog) && settings.custom_texts.hotmart_products_catalog.length > 0) {
        setMappedProducts(cleanAndDeduplicateCatalog(settings.custom_texts.hotmart_products_catalog));
      }
      if (showToast) toast.error('Erro ao atualizar lista.');
    } finally {
      setIsSyncingProducts(false);
    }
  };

  const handleSaveProduct = async () => {
    const cleanHotmartId = productForm.hotmart_product_id.trim();
    if (!productForm.name.trim()) {
      toast.error('Informe o Nome do Produto.');
      return;
    }

    // Uniqueness validation
    if (cleanHotmartId) {
      const duplicate = mappedProducts.find(
        p => String(p.hotmart_product_id).trim() === cleanHotmartId && p.id !== productForm.id
      );
      if (duplicate) {
        toast.error(`Este ID Hotmart '${cleanHotmartId}' já está cadastrado no produto "${duplicate.name}".`);
        return;
      }
    }

    const previousMappedProducts = [...mappedProducts];
    const isEditing = Boolean(productForm.id);
    const tempId = productForm.id || ('prod_temp_' + Date.now());

    let effectiveName = productForm.name.trim();
    if (productForm.product_type === 'course' && productForm.internal_target_id) {
      const c = courses.find(item => item.id === productForm.internal_target_id);
      if (c?.title) effectiveName = c.title;
    } else if (productForm.product_type === 'package' && productForm.internal_target_id) {
      const p = coursePackages.find(item => item.id === productForm.internal_target_id);
      if (p?.title) effectiveName = p.title;
    }

    const optimisticProduct = {
      id: tempId,
      hotmart_product_id: cleanHotmartId,
      name: effectiveName,
      product_type: productForm.product_type,
      internal_target_id: productForm.internal_target_id || null,
      checkout_url: productForm.checkout_url || null,
      is_active: true,
      description: productForm.description || null,
      updated_at: new Date().toISOString()
    };

    // OPTIMISTIC UPDATE: Update local state immediately!
    if (isEditing) {
      setMappedProducts(prev => prev.map(p => p.id === productForm.id ? optimisticProduct : p));
    } else {
      setMappedProducts(prev => [optimisticProduct, ...prev]);
    }

    // Close modal instantly for seamless UX
    setShowProductModal(false);
    setEditingProduct(null);
    const formToSend = { ...productForm, name: effectiveName, is_active: true };
    setProductForm({
      id: '',
      hotmart_product_id: '',
      name: '',
      product_type: 'main_product',
      internal_target_id: '',
      checkout_url: '',
      is_active: true,
      description: ''
    });

    toast.success(isEditing ? 'Produto atualizado com sucesso!' : 'Novo produto mapeado com sucesso!');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await safeFetch('/api/v1/admin?action=product-save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify(formToSend)
      });

      if (!res || res.error) throw new Error(res?.error || 'Erro ao salvar produto');
      
      // Reconcile saved product if backend returned real ID
      if (res.product && res.product.id) {
        setMappedProducts(prev => prev.map(p => p.id === tempId ? res.product : p));
      }
    } catch (err: any) {
      // Rollback optimistic update on error
      setMappedProducts(previousMappedProducts);
      toast.error('Erro ao sincronizar produto: ' + err.message);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const previousMappedProducts = [...mappedProducts];

    // OPTIMISTIC UPDATE: Remove locally immediately
    setMappedProducts(prev => prev.filter(p => p.id !== productId));
    setDeletingProduct(null);
    toast.success('Produto removido com sucesso!');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await safeFetch('/api/v1/admin?action=product-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ id: productId })
      });

      if (!res || res.error) throw new Error(res?.error || 'Erro ao excluir produto');
    } catch (err: any) {
      // Rollback on error
      setMappedProducts(previousMappedProducts);
      toast.error('Erro ao excluir: ' + err.message);
    }
  };

  const handleSyncProductsMigration = async () => {
    setIsSyncingProducts(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await safeFetch('/api/v1/admin?action=product-sync-migration', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });

      if (!res || res.error) {
        // Fallback to fetchCentralProducts directly
        await fetchCentralProducts(true);
        return;
      }
      if (Array.isArray(res.catalog) && res.catalog.length > 0) {
        setMappedProducts(cleanAndDeduplicateCatalog(res.catalog));
        toast.success(`Sincronização concluída! Catálogo atualizado com ${res.catalog.length} produto(s).`);
      } else {
        await fetchCentralProducts(true);
      }
    } catch (err: any) {
      console.warn('Error in sync products migration, falling back:', err);
      await fetchCentralProducts(true);
    } finally {
      setIsSyncingProducts(false);
    }
  };

  const handleSimulateWebhook = async () => {
    if (!simTestEmail.trim()) {
      toast.error('Informe o e-mail para simulação.');
      return;
    }
    setSimulatingWebhook(true);
    setSimResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const currentToken = customWebhookTokenInput.trim() || settings?.custom_texts?.['hotmart.webhook_token'] || '';
      const currentTargetUrl = customWebhookInput.trim() || settings?.custom_texts?.['hotmart.webhook_url'] || '';

      const res = await safeFetch('/api/v1/admin?action=webhook-simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          buyer_email: simTestEmail.trim(),
          hotmart_product_id: simTestProductId.trim(),
          event_type: simTestEvent,
          webhook_token: currentToken,
          target_url: currentTargetUrl
        })
      });

      if (!res) throw new Error('Erro na simulação');
      setSimResult(res);

      if (res.http_status === 401) {
        toast.error('Aviso de Autenticação Hottok (HTTP 401): O token configurado na Edge Function difere do enviado.');
      } else if (res.success) {
        toast.success('Simulação de webhook executada com sucesso!');
      } else if (res.is_purchases_schema_error || (res.result?.details && String(res.result.details).includes("column of 'purchases'"))) {
        toast.error('Erro de coluna no Supabase: A tabela purchases precisa da coluna status. Veja o comando SQL de correção abaixo.');
      } else {
        const errorMsg = res.result?.details || res.result?.error || res.error || 'Falha ao processar simulação do webhook.';
        toast.error(errorMsg);
      }
      fetchCentralProducts();
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao conectar na URL do Webhook.');
    } finally {
      setSimulatingWebhook(false);
    }
  };

  const handleSaveWebhookUrl = async () => {
    setIsSavingWebhookUrl(true);
    try {
      const cleanUrl = customWebhookInput.trim();
      const cleanToken = customWebhookTokenInput.trim();
      const newCustomTexts = {
        ...(settings?.custom_texts || {}),
        'hotmart.webhook_url': cleanUrl,
        'hotmart.webhook_token': cleanToken
      };
      await updateSettings({ custom_texts: newCustomTexts });
      toast.success('URL e Token do Webhook atualizados com sucesso!');
    } catch (err: any) {
      toast.error('Erro ao salvar configurações do Webhook: ' + err.message);
    } finally {
      setIsSavingWebhookUrl(false);
    }
  };

  const handleResetWebhookUrl = async () => {
    setIsSavingWebhookUrl(true);
    try {
      const defaultUrl = isSupabaseConfigured && supabase ? (supabase as any).supabaseUrl + '/functions/v1/hotmart-webhook' : '';
      setCustomWebhookInput(defaultUrl);
      setCustomWebhookTokenInput('');
      const newCustomTexts = { ...(settings?.custom_texts || {}) };
      delete newCustomTexts['hotmart.webhook_url'];
      delete newCustomTexts['hotmart.webhook_token'];
      await updateSettings({ custom_texts: newCustomTexts });
      toast.success('Configurações do Webhook restauradas para o padrão!');
    } catch (err: any) {
      toast.error('Erro ao restaurar configurações do Webhook: ' + err.message);
    } finally {
      setIsSavingWebhookUrl(false);
    }
  };

  const handleTestWebhookUrl = async () => {
    const defaultUrl = isSupabaseConfigured && supabase ? (supabase as any).supabaseUrl + '/functions/v1/hotmart-webhook' : '';
    const targetUrl = customWebhookInput.trim() || defaultUrl;
    if (!targetUrl) {
      toast.error('Nenhuma URL do Endpoint do Webhook configurada para testar. Por favor, verifique o campo de URL.');
      return;
    }
    setIsTestingWebhookUrl(true);
    try {
      const res = await fetch(targetUrl, { method: 'GET' });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.success(`Endpoint de Webhook Online (HTTP ${res.status}): ${data.service || 'Conexão GET bem-sucedida'}`);
      } else {
        toast.error(`Falha no Endpoint (HTTP ${res.status}). Por favor, verifique se a "URL do Endpoint do Webhook (Hotmart)" está correta.`);
      }
    } catch (err: any) {
      toast.error(`Falha ao conectar na URL: ${err.message}. Por favor, verifique a "URL do Endpoint do Webhook (Hotmart)".`);
    } finally {
      setIsTestingWebhookUrl(false);
    }
  };

  const saveAuthSettings = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const settingsPayload: any = {
        admin_email: localSettings?.admin_email,
        auth_method: localSettings?.auth_method,
        app_url: localSettings?.app_url,
        gtm_id: localSettings?.gtm_id,
        support_whatsapp: localSettings?.support_whatsapp,
        support_email: localSettings?.support_email
      };

      // 1. Direct update with authenticated user session using UPDATE (avoids INSERT RLS policy violation)
      let directSaved = false;
      try {
        const { error: directErr } = await supabase
          .from('app_settings')
          .update(settingsPayload)
          .eq('id', 1);

        if (!directErr) {
          directSaved = true;
        } else {
          console.warn('[AdminPanel] Direct app_settings update warning:', directErr);
        }
      } catch (directEx) {
        console.warn('[AdminPanel] Direct update exception:', directEx);
      }

      // 2. Call backend endpoint for admin password update and server-side synchronization
      const response = await safeFetch('/api/v1/admin?action=update-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          settings: settingsPayload,
          adminPassword: adminPassword || undefined
        })
      });

      if (response && response.error && !directSaved) {
        throw new Error(response.error);
      }
      
      // Safety: Ensure the current user who is performing this action is also an admin in their profile
      if (user?.id) {
        await supabase.from('profiles').update({ is_admin: true }).eq('id', user.id);
      }

      setAdminPassword(''); // Clear after save
      toast.success('Configurações salvas com sucesso!');
      refreshSettings();
    } catch (err: any) {
      console.error('Error saving auth settings:', err);
      toast.error('Erro ao salvar: ' + (err.message || 'Erro desconhecido'));
    }
  };

  const updateSettings = async (newSettings: Partial<any>) => {
    try {
      const payload = { ...newSettings };
      if ('support_type' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...settings?.custom_texts };
        payload.custom_texts['config.support_type'] = payload.support_type;
        delete payload.support_type;
      }

      if ('login_platform_name' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['auth.platform_name'] = payload.login_platform_name || '';
      }

      if ('show_course_titles_home' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.show_course_titles_home'] = String(!!payload.show_course_titles_home);
      }

      if ('show_lesson_play_icon' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.show_lesson_play_icon'] = String(!!payload.show_lesson_play_icon);
      }

      if ('show_lesson_duration' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.show_lesson_duration'] = String(!!payload.show_lesson_duration);
      }

      if ('enable_testimonials' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['home.enable_testimonials'] = String(payload.enable_testimonials !== false);
      }

      if ('pwa_icon_url' in payload) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.pwa_icon_url'] = payload.pwa_icon_url || '';
      }

      if ('android_icon_url' in newSettings) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.android_icon_url'] = newSettings.android_icon_url || '';
      }

      if ('ios_icon_url' in newSettings) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.ios_icon_url'] = newSettings.ios_icon_url || '';
      }
      delete payload.android_icon_url;
      delete payload.ios_icon_url;

      if ('favicon_url' in newSettings) {
        if (!payload.custom_texts) payload.custom_texts = { ...(settings?.custom_texts || {}) };
        payload.custom_texts['config.favicon_url'] = newSettings.favicon_url || '';
      }

      // Garante que a ordem ou dados de depoimentos nunca sejam gravados em app_settings
      if (payload.custom_texts && 'testimonials_order' in payload.custom_texts) {
        delete payload.custom_texts['testimonials_order'];
      }

      // 1. Persist directly to backend API (updates persistent data/app_settings.json and syncs to Supabase)
      const { data: { session } } = await supabase.auth.getSession();
      try {
        await safeFetch('/api/v1/update-settings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || ''}`
          },
          body: JSON.stringify({ settings: payload })
        });
      } catch (apiErr) {
        console.warn('Notice calling /api/v1/update-settings:', apiErr);
      }

      // 2. Also attempt direct client-side Supabase update for realtime subscribers
      try {
        const sbPayload = { ...payload };
        delete sbPayload.android_icon_url;
        delete sbPayload.ios_icon_url;
        delete sbPayload.login_platform_name;
        await supabase
          .from('app_settings')
          .update(sbPayload)
          .eq('id', 1);
      } catch (sbErr) {
        console.warn('Notice on direct Supabase update:', sbErr);
      }

      // 3. Immediately apply theme and dynamic icons to browser DOM in 0ms
      const mergedLiveSettings = {
        ...settings,
        ...newSettings,
        custom_texts: {
          ...(settings?.custom_texts || {}),
          ...(payload.custom_texts || {})
        }
      };
      if (typeof applyTheme === 'function') {
        applyTheme(mergedLiveSettings as any);
      }

      toast.success('Configurações e símbolos atualizados com sucesso!');
      // Notify server to immediately purge cache and stream newest icons
      fetch('/api/v1/clear-cache', { method: 'POST' }).catch(() => {});
      await refreshSettings();
    } catch (err: any) {
      console.error('Error updating settings:', err);
      toast.error('Erro ao atualizar configurações: ' + (err.message || 'Erro desconhecido'));
    }
  };


  const fetchUserPurchases = async (userId: string, targetEmail?: string) => {
    try {
      let token = await getAdminTokenSafe();
      const effectiveEmail = (targetEmail || selectedUserForCourses?.email || '').toLowerCase().trim();
      let response = await safeFetch(`/api/v1/admin?action=purchases-list&userId=${userId}&adminEmail=gabrielchendes@gmail.com`, {
        headers: {
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-admin-email': 'gabrielchendes@gmail.com'
        }
      });

      if (response?.error && (response.error.includes('Session expired') || response.status === 401)) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        if (refreshed?.session?.access_token) {
          response = await safeFetch(`/api/v1/admin?action=purchases-list&userId=${userId}&adminEmail=gabrielchendes@gmail.com`, {
            headers: {
              'Authorization': `Bearer ${refreshed.session.access_token}`,
              'x-admin-email': 'gabrielchendes@gmail.com'
            }
          });
        }
      }
      
      let fetchedProductIds: string[] = [];
      if (response && Array.isArray(response)) {
        fetchedProductIds = response.map((p: any) => p.product_id).filter(Boolean);
      } else {
        // Fallback to client if API fails
        try {
          const { data } = await supabase
            .from('purchases')
            .select('product_id')
            .eq('user_id', userId);
          if (data && Array.isArray(data)) {
            fetchedProductIds = data.map(p => p.product_id).filter(Boolean);
          }
        } catch (_) {}
      }

      // Merge direct Supabase cloud memory manual purchases
      try {
        const { data: memData } = await supabase
          .from('ai_user_memory')
          .select('facts')
          .eq('user_id', '__global_manual_purchases__')
          .maybeSingle();

        if (memData?.facts?.[0] && typeof memData.facts[0] === 'object') {
          const cloudMap = memData.facts[0];
          const checkKeys = [userId?.toLowerCase(), effectiveEmail].filter(Boolean);
          for (const k of checkKeys) {
            const list = cloudMap[k];
            if (Array.isArray(list)) {
              for (const pid of list) {
                if (pid && !fetchedProductIds.includes(pid)) {
                  fetchedProductIds.push(pid);
                }
              }
            }
          }
        }
      } catch (memErr) {
        console.warn('ai_user_memory check note:', memErr);
      }

      setUserPurchases(prev => {
        if (response && Array.isArray(response)) {
          return Array.from(new Set([...fetchedProductIds]));
        }
        return Array.from(new Set([...prev, ...fetchedProductIds]));
      });
    } catch (err) {
      console.error('Error fetching user purchases:', err);
    }
  };

  const toggleUserMainAccess = async (targetUser: any) => {
    if (!targetUser?.id) return;
    const isCurrentlyBlocked = targetUser.has_access === false;
    const newHasAccess = isCurrentlyBlocked ? true : false;
    const userName = targetUser.user_metadata?.full_name || targetUser.email || 'Usuário';

    const executeToggle = async () => {
      setIsUpdatingUserAccess(true);
      try {
        let token = await getAdminTokenSafe();
        const userEmail = targetUser.email;

        let response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            userId: targetUser.id,
            userEmail,
            courseId: 'main_product',
            hasAccess: newHasAccess,
            action: newHasAccess ? 'grant' : 'revoke'
          })
        });

        if (response?.error && (response.error.includes('Session expired') || response.status === 401)) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
          if (refreshed?.session?.access_token) {
            response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${refreshed.session.access_token}`
              },
              body: JSON.stringify({
                userId: targetUser.id,
                userEmail,
                courseId: 'main_product',
                hasAccess: newHasAccess,
                action: newHasAccess ? 'grant' : 'revoke'
              })
            });
          }
        }

        // Direct profile fallback to Supabase to guarantee instantaneous sync
        try {
          await supabase
            .from('profiles')
            .update({ has_access: newHasAccess, updated_at: new Date().toISOString() })
            .eq('id', targetUser.id);
        } catch (e) {
          console.warn('Direct profile update note:', e);
        }

        // Update selected user in view
        setSelectedUserForCourses((prev: any) => (prev && prev.id === targetUser.id ? { ...prev, has_access: newHasAccess } : prev));

        // Update list of users
        setAllUsers((prev: any[]) =>
          prev.map(u => (u.id === targetUser.id || (u.email && userEmail && u.email.toLowerCase() === userEmail.toLowerCase())
            ? { ...u, has_access: newHasAccess }
            : u
          ))
        );

        if (newHasAccess) {
          toast.success(`Acesso principal de "${userName}" liberado com sucesso!`);
        } else {
          toast.warning(`Acesso principal de "${userName}" bloqueado (Inativo).`);
        }
      } catch (err: any) {
        console.error('Error toggling main access:', err);
        toast.error('Erro ao alterar status de acesso: ' + (err.message || 'Erro desconhecido'));
      } finally {
        setIsUpdatingUserAccess(false);
      }
    };

    if (!isCurrentlyBlocked) {
      setConfirmationModal({
        isOpen: true,
        title: 'Bloquear Acesso Principal',
        message: `Tem certeza que deseja bloquear o acesso de "${userName}"? Ao bloquear, o usuário receberá a tela de "Acesso Principal Inativo" e não conseguirá acessar a plataforma.`,
        type: 'danger',
        confirmText: 'Sim, Bloquear Usuário',
        onConfirm: () => {
          executeToggle();
        }
      });
    } else {
      setConfirmationModal({
        isOpen: true,
        title: 'Desbloquear Acesso Principal',
        message: `Deseja reativar o acesso principal de "${userName}" à plataforma? O usuário poderá voltar a acessar seus cursos e conteúdos normalmente.`,
        type: 'info',
        confirmText: 'Sim, Desbloquear Usuário',
        onConfirm: () => {
          executeToggle();
        }
      });
    }
  };

  const toggleCourseAccess = async (userId: string, courseId: string, isUnlocked: boolean, courseTitle?: string) => {
    const executeToggle = async () => {
      try {
        let token = await getAdminTokenSafe();
        const userEmail = selectedUserForCourses?.email;
        
        let response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            'x-admin-email': 'gabrielchendes@gmail.com'
          },
          body: JSON.stringify({
            userId,
            userEmail,
            adminEmail: 'gabrielchendes@gmail.com',
            courseId,
            action: isUnlocked ? 'revoke' : 'grant'
          })
        });

        if (response?.error && (response.error.includes('Session expired') || response.status === 401)) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
          if (refreshed?.session?.access_token) {
            response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${refreshed.session.access_token}`,
                'x-admin-email': 'gabrielchendes@gmail.com'
              },
              body: JSON.stringify({
                userId,
                userEmail,
                adminEmail: 'gabrielchendes@gmail.com',
                courseId,
                action: isUnlocked ? 'revoke' : 'grant'
              })
            });
          }
        }

        const hasAnySuccess = Boolean(
          response?.success ||
          response?.details?.some((r: any) =>
            (typeof r.status === 'string' && r.status.includes('granted')) ||
            r.status === 'already_exists' ||
            r.status === 'skipped_package_fk' ||
            r.status === 'revoked'
          ) || response?.results?.some((r: any) =>
            (typeof r.status === 'string' && r.status.includes('granted')) ||
            r.status === 'already_exists' ||
            r.status === 'skipped_package_fk' ||
            r.status === 'revoked'
          )
        );

        if ((!response || response.error) && !hasAnySuccess) {
          // Direct client-side Supabase attempt for admin
          try {
            if (isUnlocked) {
              await supabase.from('purchases').delete().match({ user_id: userId, product_id: courseId });
            } else {
              await supabase.from('purchases').insert({ user_id: userId, product_id: courseId, status: 'approved' });
            }
          } catch (cErr) {
            console.warn('[AdminPanel] Direct fallback notice:', cErr);
          }
        }


        const isAi = ['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(courseId);

        if (isAi) {
          const newAiStatus = !isUnlocked;
          setSelectedUserForCourses((prev: any) => (prev ? { ...prev, has_unlimited_ai: newAiStatus } : null));
          setAllUsers((prev: any[]) =>
            prev.map(u => (
              u.id === userId || (u.email && userEmail && u.email.toLowerCase() === userEmail.toLowerCase())
                ? { ...u, has_unlimited_ai: newAiStatus }
                : u
            ))
          );
          try {
            localStorage.removeItem(`unlimited_ai_user_${userId}`);
            if (userEmail) {
              localStorage.removeItem(`unlimited_ai_user_${userEmail}`);
            }
          } catch (e) {}
        }

        if (isUnlocked) {
          const courseObj = courses.find(c => c.id === courseId);
          const idsToRemove = [courseId, courseObj?.hotmart_product_id].filter(Boolean);
          // Also remove any packages containing this course from local state
          coursePackages.forEach(pkg => {
            if (pkg.package_courses?.some((pc: any) => pc.course_id === courseId)) {
              if (pkg.id) idsToRemove.push(pkg.id);
              if (pkg.hotmart_product_id) idsToRemove.push(pkg.hotmart_product_id);
            }
          });
          if (isAi) {
            setUserPurchases(prev => prev.filter(id => !['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(id)));
          } else {
            setUserPurchases(prev => prev.filter(id => !idsToRemove.includes(id)));
          }
          toast.success(isAi ? 'Acesso Ilimitado VIP revogado' : 'Curso bloqueado com sucesso');
        } else {
          if (isAi) {
            setUserPurchases(prev => [...new Set([...prev, courseId, 'ai_subscription'])]);
          } else {
            setUserPurchases(prev => [...new Set([...prev, courseId])]);
          }
          toast.success(isAi ? 'Acesso Ilimitado VIP liberado' : 'Curso liberado com sucesso');
        }
        setTimeout(() => fetchUserPurchases(userId, userEmail), 800);
      } catch (err: any) {
        console.error('Toggle access error:', err);
        toast.error('Erro ao alterar acesso: ' + (err.message || 'Erro desconhecido'));
      }
    };

    const isAi = ['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(courseId);
    const resolvedTitle = courseTitle || courses.find(c => c.id === courseId)?.title || 'este curso';

    if (isUnlocked) {
      setConfirmationModal({
        isOpen: true,
        title: isAi ? 'Revogar Acesso Ilimitado VIP' : 'Bloquear Curso Pago',
        message: isAi 
          ? 'Tem certeza que deseja revogar o Plano Ilimitado VIP deste usuário?' 
          : `Tem certeza que deseja bloquear o acesso do usuário ao curso "${resolvedTitle}"?`,
        type: 'danger',
        confirmText: 'Sim, Bloquear',
        onConfirm: () => {
          executeToggle();
        }
      });
    } else {
      executeToggle();
    }
  };

  const hasPackageAccess = (pkg: any) => {
    if (!pkg) return false;
    // Check if direct package ID or hotmart ID is in purchases
    if (userPurchases.includes(pkg.id) || (pkg.hotmart_product_id && userPurchases.includes(pkg.hotmart_product_id))) {
      return true;
    }
    // Check if ALL courses in the package are in purchases
    if (pkg.package_courses && pkg.package_courses.length > 0) {
      return pkg.package_courses.every((pc: any) => userPurchases.includes(pc.course_id));
    }
    return false;
  };

  const togglePackageAccess = async (userId: string, pkg: any, isUnlocked: boolean) => {
    const executeToggle = async () => {
      // ALWAYS use pkg.id (UUID) for internal API calls to ensure valid expansion in the backend
      const productId = pkg.id; 
      const userEmail = selectedUserForCourses?.email;
      try {
        let token = await getAdminTokenSafe();
        
        let response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            'x-admin-email': 'gabrielchendes@gmail.com'
          },
          body: JSON.stringify({
            userId,
            userEmail,
            adminEmail: 'gabrielchendes@gmail.com',
            courseId: productId,
            action: isUnlocked ? 'revoke' : 'grant'
          })
        });

        if (response?.error && (response.error.includes('Session expired') || response.status === 401)) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
          if (refreshed?.session?.access_token) {
            response = await safeFetch('/api/v1/admin?action=user-access-toggle', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${refreshed.session.access_token}`,
                'x-admin-email': 'gabrielchendes@gmail.com'
              },
              body: JSON.stringify({
                userId,
                userEmail,
                adminEmail: 'gabrielchendes@gmail.com',
                courseId: productId,
                action: isUnlocked ? 'revoke' : 'grant'
              })
            });
          }
        }

        const hasAnySuccess = Boolean(
          response?.success ||
          response?.details?.some((r: any) =>
            (typeof r.status === 'string' && r.status.includes('granted')) ||
            r.status === 'already_exists' ||
            r.status === 'skipped_package_fk' ||
            r.status === 'revoked'
          ) || response?.results?.some((r: any) =>
            (typeof r.status === 'string' && r.status.includes('granted')) ||
            r.status === 'already_exists' ||
            r.status === 'skipped_package_fk' ||
            r.status === 'revoked'
          )
        );

        if ((!response || response.error) && !hasAnySuccess) {
          // Direct client-side Supabase attempt for admin
          try {
            const expandedIds = pkg.package_courses?.map((pc: any) => pc.course_id) || [];
            const idsToProcess = Array.from(new Set([productId, ...expandedIds]));
            for (const pid of idsToProcess) {
              if (isUnlocked) {
                await supabase.from('purchases').delete().match({ user_id: userId, product_id: pid });
              } else {
                await supabase.from('purchases').insert({ user_id: userId, product_id: pid, status: 'approved' }).catch(() => {});
              }
            }
          } catch (cErr) {
            console.warn('[AdminPanel] Direct package fallback notice:', cErr);
          }
        }


        if (isUnlocked) {
          const expandedIds = pkg.package_courses?.map((pc: any) => pc.course_id) || [];
          setUserPurchases(prev => prev.filter(id => id !== productId && !expandedIds.includes(id)));
          toast.success('Pacote removido');
        } else {
          // When liberating a package locally, also unlock all its courses if we have the info
          const expandedIds = pkg.package_courses?.map((pc: any) => pc.course_id) || [];
          setUserPurchases(prev => [...new Set([...prev, productId, ...expandedIds])]);
          toast.success('Pacote liberado');
        }
        // Refresh from DB after a small delay to be absolutely sure and sync expanded packages
        setTimeout(() => fetchUserPurchases(userId, userEmail), 1000);
      } catch (err: any) {
        console.error('Toggle package access error:', err);
        toast.error('Erro ao alterar acesso do pacote: ' + (err.message || 'Erro desconhecido'));
      }
    };

    if (isUnlocked) {
      setConfirmationModal({
        isOpen: true,
        title: 'Remover Acesso ao Pacote',
        message: `Tem certeza que deseja remover o acesso do usuário ao pacote "${pkg.title}"?`,
        type: 'danger',
        confirmText: 'Sim, Remover',
        onConfirm: () => {
          executeToggle();
        }
      });
    } else {
      executeToggle();
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserPassword) {
      toast.error('Preencha todos os campos');
      return;
    }

    setCreatingUser(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const data = await safeFetch('/api/v1/admin?action=user-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          email: newUserEmail,
          password: newUserPassword,
          fullName: newUserName,
          phone: `+${newUserCountryCode}${newUserPhone}`
        })
      });

      if (!data || data.error) throw new Error(data?.error || 'Erro ao criar usuário');

      toast.success('Usuário criado com sucesso!');
      setShowUserCreator(false);
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserName('');
      setNewUserCountryCode('1');
      setNewUserPhone('');
      fetchData();
    } catch (err: any) {
      toast.error('Erro ao criar usuário: ' + err.message);
    } finally {
      setCreatingUser(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    // confirm() removed
    setDeletingUser(true);
    try {
      // 1. Tenta deletar de auth.users e profiles diretamente via RPC seguro
      let deletedViaRpc = false;
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('delete_user_complete', {
          target_user_id: userId
        });
        if (!rpcError && rpcData?.success) {
          deletedViaRpc = true;
        }
      } catch (rpcErr) {
        // Fallback para API
      }

      if (!deletedViaRpc) {
        const { data: { session } } = await supabase.auth.getSession();
        const data = await safeFetch(`/api/v1/admin?action=user-delete&id=${userId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${session?.access_token}`
          }
        });

        if (!data || data.error) throw new Error(data?.error || 'Erro ao excluir usuário');
      }

      toast.success('Usuário e conta de autenticação excluídos com sucesso!');
      setSelectedUserForCourses(null);
      fetchData();
    } catch (err: any) {
      toast.error('Erro ao excluir usuário: ' + err.message);
    } finally {
      setDeletingUser(false);
    }
  };

  const generateMagicLink = async (targetEmail: string) => {
    const toastId = toast.loading('Gerando link de acesso...');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await safeFetch('/api/v1/auth?action=user-magic-link', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}` 
        },
        body: JSON.stringify({ email: targetEmail })
      });

      if (response && response.link) {
        await navigator.clipboard.writeText(response.link);
        toast.success('MagicLink Temporário gerado e copiado!', { id: toastId });
      } else {
        const errorMsg = response?.error || 'Erro ao gerar link de acesso';
        toast.error(errorMsg, { id: toastId });
      }
    } catch (err: any) {
      toast.error('Erro: ' + (err.message || 'Falha ao conectar com servidor'), { id: toastId });
    }
  };

  const handleUpdateUserPassword = async () => {
    if (!selectedUserForCourses || !userNewPassword) return;
    
    setIsChangingUserPassword(true);
    const toastId = toast.loading('Alterando senha do usuário...');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await safeFetch('/api/v1/admin?action=user-password-change', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}` 
        },
        body: JSON.stringify({ 
          userId: selectedUserForCourses.id, 
          newPassword: userNewPassword 
        })
      });

      if (response && response.success) {
        toast.success('Senha do usuário alterada com sucesso!', { id: toastId });
        setUserNewPassword('');
      } else {
        toast.error('Erro ao alterar senha: ' + (response?.error || 'Erro desconhecido'), { id: toastId });
      }
    } catch (err: any) {
      toast.error('Erro: ' + err.message, { id: toastId });
    } finally {
      setIsChangingUserPassword(false);
    }
  };

  const handleDeleteCourse = (courseId: string, courseTitle: string = 'este curso', isPaid: boolean = false) => {
    setConfirmationModal({
      isOpen: true,
      title: isPaid ? 'Excluir Curso Pago' : 'Excluir Curso',
      message: isPaid 
        ? `Você tem certeza que deseja excluir o curso pago "${courseTitle}"? Esta ação é irreversível e removerá o acesso ao conteúdo.`
        : `Você tem certeza que deseja excluir o curso "${courseTitle}"? Esta ação é irreversível e removerá a publicação.`,
      type: 'danger',
      confirmText: 'Sim, Excluir Curso',
      cancelText: 'Cancelar',
      onConfirm: async () => {
        // Remove immediately from UI for instant feedback
        setCourses(prev => prev.filter(c => c.id !== courseId));

        try {
          const { error } = await supabase
            .from('courses')
            .delete()
            .eq('id', courseId);

          if (error) throw error;
          
          toast.success('Curso excluído com sucesso!');
        } catch (err: any) {
          toast.error('Erro ao excluir curso: ' + err.message);
          fetchData(); // Rollback if error
        }
      }
    });
  };

  const handleDeletePackage = async (packageId: string) => {
    setCoursePackages(prev => prev.filter(p => p.id !== packageId));
    // Remove imediatamente da Central de Produtos no estado local
    setMappedProducts(prev => prev.filter(p => !(p.product_type === 'package' && (p.internal_target_id === packageId || p.id === packageId))));

    try {
      // 1. Remover dependências em package_courses
      try {
        await supabase
          .from('package_courses')
          .delete()
          .eq('package_id', packageId);
      } catch (_) {}

      // 2. Remover da tabela course_packages
      const { error } = await supabase
        .from('course_packages')
        .delete()
        .eq('id', packageId);

      if (error) throw error;

      // 3. Remove da tabela hotmart_products
      try {
        await supabase
          .from('hotmart_products')
          .delete()
          .or(`internal_target_id.eq.${packageId},id.eq.${packageId}`);
      } catch (_) {}

      // 4. Purga do catálogo salvo no backend
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        await safeFetch('/api/v1/admin?action=package-delete-cleanup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify({ packageId })
        }).catch(() => {});
      }

      await fetchPackages();
      await fetchCentralProducts();
      toast.success('Pacote excluído com sucesso!');
    } catch (err: any) {
      toast.error('Erro ao excluir pacote: ' + err.message);
      fetchData();
    }
  };

  const handleSendNotification = async () => {
    if (!notificationTitle || !notificationBody) {
      toast.error('Preencha o título e a mensagem');
      return;
    }

    setSendingNotification(true);
    try {
      // 1. Get target users
      let { data: usersToNotify, error: userError } = await supabase.from('profiles').select('id');
      if (userError) throw userError;

      if (!usersToNotify || usersToNotify.length === 0) {
        const { data: { session } } = await supabase.auth.getSession();
        const authUsers = await safeFetch('/api/v1/admin?action=users-list', {
          headers: { 'Authorization': `Bearer ${session?.access_token}` }
        });
        if (authUsers && Array.isArray(authUsers)) {
          usersToNotify = authUsers.map(u => ({ id: u.id }));
        }
      }

      if (!usersToNotify || usersToNotify.length === 0) {
        toast.error('Nenhum usuário encontrado para notificar');
        return;
      }

      let finalUserIds = usersToNotify.map(u => u.id);

      // Garante que a conta do administrador faça parte da lista base de usuários a notificar
      if (user?.id && !finalUserIds.includes(user.id)) {
        finalUserIds.push(user.id);
      }

      // 2. Filter by exclusion if needed (trata todos os usuários igualmente, incluindo a conta do admin)
      if (notificationExclusionCourseId) {
        const selectedCourse = courses.find(c => c.id === notificationExclusionCourseId);
        const relevantProductIds = new Set<string>([notificationExclusionCourseId]);
        if (selectedCourse?.hotmart_product_id) {
          relevantProductIds.add(String(selectedCourse.hotmart_product_id));
        }
        (coursePackages || []).forEach((pkg: any) => {
          if (pkg.package_courses?.some((pc: any) => pc.course_id === notificationExclusionCourseId)) {
            if (pkg.id) relevantProductIds.add(String(pkg.id));
            if (pkg.hotmart_product_id) relevantProductIds.add(String(pkg.hotmart_product_id));
          }
        });

        // Buscar lista completa de compras via API administrativa para ignorar limitações de RLS
        let purchasesList: any[] = [];
        try {
          const { data: { session } } = await supabase.auth.getSession();
          const apiPurchases = await safeFetch('/api/v1/admin?action=purchases-list', {
            headers: session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {}
          });
          if (Array.isArray(apiPurchases)) {
            purchasesList = apiPurchases;
          }
        } catch {}

        if (purchasesList.length === 0) {
          try {
            const { data: dbPurchases } = await supabase
              .from('purchases')
              .select('user_id, product_id');
            purchasesList = dbPurchases || [];
          } catch {}
        }

        const excludedUserIdentifiers = new Set<string>();
        purchasesList.forEach((p: any) => {
          if (p.product_id && relevantProductIds.has(String(p.product_id))) {
            if (p.user_id) excludedUserIdentifiers.add(String(p.user_id).toLowerCase());
          }
        });

        // Verificar também se o próprio usuário logado (admin) possui o curso no estado da sessão
        if (user?.id) {
          const adminHasInState = (selectedCourse && userPurchases.includes(selectedCourse.id)) ||
            (selectedCourse?.hotmart_product_id && userPurchases.includes(selectedCourse.hotmart_product_id));
          if (adminHasInState) {
            excludedUserIdentifiers.add(user.id.toLowerCase());
            if (user.email) excludedUserIdentifiers.add(user.email.toLowerCase());
          }
        }

        // Filtrar finalUserIds garantindo que quem possui o curso (por UUID ou e-mail) seja excluído
        finalUserIds = finalUserIds.filter(id => {
          if (excludedUserIdentifiers.has(id.toLowerCase())) return false;
          const userObj = (allUsers || []).find((u: any) => u.id === id) || (user?.id === id ? user : null);
          if (userObj?.email && excludedUserIdentifiers.has(userObj.email.toLowerCase())) return false;
          return true;
        });
      }

      if (finalUserIds.length === 0) {
        toast.error('Nenhum usuário qualificado após aplicar os filtros');
        return;
      }

      // 3. Send through centralized API
      let { data: { session } } = await supabase.auth.getSession();
      let token = session?.access_token;
      if (!token) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        token = refreshed?.session?.access_token;
      }

      // Quando há filtro de exclusão, trata-se de envio direcionado (não broadcast irrestrito)
      const isBroadcast = !notificationExclusionCourseId && !selectedUserForCourses && !searchQuery.trim();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await safeFetch('/api/v1/notifications?action=notification-push', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: notificationTitle,
          body: notificationBody,
          type: notificationType,
          userIds: finalUserIds,
          exclusionCourseId: notificationExclusionCourseId,
          isBroadcast,
          adminEmail: user?.email || 'gabrielchendes@gmail.com'
        })
      });

      if (!response || response.error) throw new Error(response?.error || 'Erro inesperado ao enviar');

      if (notificationType === 'in_app') {
        toast.success(notificationTitle ? `Notificação interna enviada para ${finalUserIds.length} usuária(s)!` : 'Notificação enviada!');
      } else if (notificationType === 'push') {
        const pushRes = response.pushResult;
        if (pushRes && pushRes.usersCount > 0) {
          toast.success(notificationTitle ? `Notificação Push enviada para ${pushRes.usersCount} usuária(s)!` : 'Notificação enviada!');
        } else if (pushRes && pushRes.tokensFound === 0) {
          toast.info(`Nenhuma das usuárias selecionadas possui notificações Push ativas no navegador.`);
        } else if (pushRes && pushRes.reason) {
          toast.warning(`Aviso Push: ${pushRes.reason}`);
        } else {
          toast.success(notificationTitle ? `Notificação enviada para ${finalUserIds.length} usuária(s)!` : 'Notificação enviada!');
        }
      } else {
        toast.success(notificationTitle ? `Notificação enviada para ${finalUserIds.length} usuária(s)!` : 'Notificação enviada!');
      }

      const newHistoryItem = response?.historyItem || {
        id: response?.broadcastId || crypto.randomUUID(),
        title: notificationTitle || 'Notificação',
        body: notificationBody || '',
        target_count: finalUserIds.length,
        read_count: 0,
        status: 'sent',
        type: notificationType,
        created_at: new Date().toISOString()
      };

      try {
        const cachedRaw = localStorage.getItem('admin_notification_history_cache');
        const list = cachedRaw ? JSON.parse(cachedRaw) : [];
        const updated = [newHistoryItem, ...list.filter((x: any) => x.id !== newHistoryItem.id)];
        localStorage.setItem('admin_notification_history_cache', JSON.stringify(updated));
      } catch {}

      setNotificationHistory(prev => [newHistoryItem, ...prev.filter(item => item.id !== newHistoryItem.id)]);
      setNotificationTitle('');
      setNotificationBody('');
      setNotificationExclusionCourseId(null);
      setHistoryCategoryFilter('all');
      setHistorySearchQuery('');
      setNotificationSubTab('history');
      await fetchNotificationHistory();
    } catch (err: any) {
      console.error('Error sending notification:', err);
      toast.error('Erro ao enviar notificação: ' + err.message);
    } finally {
      setSendingNotification(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      let { data: { session } } = await supabase.auth.getSession();
      let token = session?.access_token;
      if (!token) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
        token = refreshed?.session?.access_token;
      }

      const headers: Record<string, string> = {
        'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await safeFetch('/api/v1/notifications?action=notification-clear', {
        method: 'DELETE',
        headers
      });
      
      if (!response || response.error) throw new Error(response?.error || 'Erro ao apagar histórico');
      
      try {
        localStorage.removeItem('admin_notification_history_cache');
      } catch {}

      toast.success('Histórico apagado com sucesso!');
      setNotificationHistory([]);
      setSelectedBroadcast(null);
      setShowClearHistoryConfirm(false);
    } catch (err: any) {
      console.error('Error clearing history:', err);
      toast.error('Ocorreu um erro: ' + err.message);
    }
  };

  const handleUpdateAdminPassword = async () => {
    if (!newAdminPassword || newAdminPassword.length < 4) {
      toast.error(settings.custom_texts?.['admin.security.error_length'] || 'A senha deve ter pelo menos 4 caracteres');
      return;
    }

    if (newAdminPassword !== confirmAdminPassword) {
      toast.error(settings.custom_texts?.['admin.security.error_mismatch'] || 'As senhas não coincidem');
      return;
    }

    setUpdatingPassword(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const data = await safeFetch('/api/v1/auth?action=user-password-set', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}` 
        },
        body: JSON.stringify({ newPassword: newAdminPassword })
      });

      if (!data || data.error) throw new Error(data?.error || 'Erro ao atualizar senha');

      toast.success(settings.custom_texts?.['admin.security.success'] || 'Senha do administrador atualizada com sucesso!');
      setNewAdminPassword('');
      setConfirmAdminPassword('');
    } catch (error: any) {
      toast.error('Erro ao atualizar senha: ' + error.message);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleSaveText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTextKey) return;

    try {
      const newCustomTexts = { 
        ...(settings.custom_texts || {}), 
        [editingTextKey]: editingTextValue 
      };
      
      await updateSettings({ custom_texts: newCustomTexts });
      setEditingTextKey(null);
    } catch (err: any) {
      toast.error('Erro ao salvar texto');
    }
  };

  return (
    <div className="min-h-screen flex overflow-hidden" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 flex flex-col bg-black transition-transform duration-300 ease-in-out
        md:translate-x-0 md:bg-black/40 md:backdrop-blur-xl md:relative
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h1 className="text-xl font-black text-blue-500 italic uppercase tracking-tighter">
            ADMIN<span className="text-white not-italic">PANEL</span>
          </h1>
          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden p-2 text-gray-500 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <SidebarItem 
            icon={<ShoppingBag size={20} />} 
            label="Pacotes" 
            active={activeTab === 'packages'} 
            onClick={() => { setActiveTab('packages'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<BookOpen size={20} />} 
            label="Cursos" 
            active={activeTab === 'courses'} 
            onClick={() => { setActiveTab('courses'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Users size={20} />} 
            label="Usuários" 
            active={activeTab === 'users'} 
            onClick={() => { setActiveTab('users'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<BarChart3 size={20} />} 
            label="Vendas" 
            active={activeTab === 'vendas'} 
            onClick={() => { setActiveTab('vendas'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Store size={20} className="text-amber-400" />} 
            label="Central de Produtos" 
            active={activeTab === 'central_produtos'} 
            onClick={() => { setActiveTab('central_produtos'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Globe size={20} />} 
            label="Páginas" 
            active={activeTab === 'pages'} 
            onClick={() => { setActiveTab('pages'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<HelpCircle size={20} />} 
            label="Dúvidas" 
            active={activeTab === 'questions'} 
            onClick={() => { setActiveTab('questions'); setIsMobileMenuOpen(false); }} 
            badge={activeQuestions.filter(q => !q.is_read_by_admin).length || undefined}
          />
          <SidebarItem 
            icon={<MessageSquare size={20} />} 
            label="Comunidade" 
            active={activeTab === 'community'} 
            onClick={() => { setActiveTab('community'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<MessageSquareQuote size={20} className="text-amber-400" />} 
            label="Depoimentos" 
            active={activeTab === 'testimonials'} 
            onClick={() => { setActiveTab('testimonials'); setIsMobileMenuOpen(false); }} 
            badge={unreadTestimonialsCount > 0 ? unreadTestimonialsCount : undefined}
          />
          <SidebarItem 
            icon={<Wand2 size={20} className="text-purple-400" />} 
            label="Criador IA" 
            active={activeTab === 'ai_content'} 
            onClick={() => { setActiveTab('ai_content'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Bell size={20} />} 
            label="Notificações" 
            active={activeTab === 'notifications'} 
            onClick={() => { setActiveTab('notifications'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Languages size={20} />} 
            label="Idiomas / Textos" 
            active={activeTab === 'languages'} 
            onClick={() => { setActiveTab('languages'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Sparkles size={20} className="text-pink-400" />} 
            label="IA Expert" 
            active={activeTab === 'ai_expert'} 
            onClick={() => { setActiveTab('ai_expert'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<Settings size={20} />} 
            label="Configurações" 
            active={activeTab === 'settings'} 
            onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }} 
          />
          <SidebarItem 
            icon={<LockIcon size={20} />} 
            label="Segurança" 
            active={activeTab === 'security'} 
            onClick={() => { setActiveTab('security'); setIsMobileMenuOpen(false); }} 
          />
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
            <div className="w-10 h-10 rounded-full bg-blue-600/20 flex items-center justify-center text-blue-500 font-bold">
              {user.email?.[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.email}</p>
              <p className="text-[10px] text-gray-500 uppercase font-black">Super Admin</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-white/10 flex items-center justify-between px-4 md:px-8 bg-black/20 shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 text-gray-500 hover:text-white transition-colors"
            >
              <Menu size={20} />
            </button>
            <h2 className="text-lg font-bold text-white capitalize truncate">
              {activeTab === 'texts' ? 'Personalização de Texto' : 
               activeTab === 'packages' ? 'Pacotes' :
               activeTab === 'courses' ? 'Cursos' :
               activeTab === 'users' ? 'Usuários' :
               activeTab === 'vendas' ? 'Vendas' :
               activeTab === 'central_produtos' ? 'Central de Produtos' :
               activeTab === 'pages' ? 'Páginas' :
               activeTab === 'community' ? 'Comunidade' :
               activeTab === 'testimonials' ? 'Depoimentos' :
               activeTab === 'ai_content' ? 'Criador IA (Depoimentos & Comunidade)' :
               activeTab === 'notifications' ? 'Notificações' :
               activeTab === 'languages' ? 'Idiomas / Textos' :
               activeTab === 'ai_expert' ? 'IA Expert' :
               activeTab === 'settings' ? 'Configurações' :
               activeTab === 'security' ? 'Segurança' :
               activeTab === 'questions' ? 'Dúvidas' :
               activeTab}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-xs text-gray-500 font-bold uppercase tracking-widest">
              Painel Administrativo
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <GlowingSpinner size="lg" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="h-full"
              >
                {activeTab === 'questions' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900 border border-white/5 p-6 rounded-3xl">
                      <div>
                        <h3 className="text-xl font-black text-white italic uppercase tracking-tighter leading-none">
                          {t('admin.questions_tab') || 'Gestão de Dúvidas'}
                        </h3>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-widest mt-2">
                          {activeQuestions.filter(q => !q.answer).length} perguntas aguardando resposta
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const nextPool = generateRandomWomanAvatarsPool(8);
                            setPersonaAvatarOptions(nextPool);
                            setPersonaNameSuggestions(pickRandomUsNames(5));
                            setPersonaQuestionName('');
                            setPersonaQuestionAvatar(nextPool[0]);
                            setPersonaQuestionText('');
                            setPersonaIncludeAnswer(false);
                            setPersonaAnswerText('');
                            setShowPersonaQuestionModal(true);
                            if (courses.length > 0) {
                              const initialCourseId = personaSelectedCourseId || courses[0].id;
                              setPersonaSelectedCourseId(initialCourseId);
                              loadChaptersForPersonaCourse(initialCourseId);
                            }
                          }}
                          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-[11px] uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2 active:scale-95 cursor-pointer"
                        >
                          <UserPlus size={15} />
                          Criar Dúvida com Persona
                        </button>

                        <div className="flex bg-black/40 rounded-xl p-1 border border-white/5 gap-1">
                          <button 
                            onClick={() => setQuestionsFilter('all')}
                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                              questionsFilter === 'all' 
                                ? 'bg-blue-600 text-white' 
                                : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            Todas
                          </button>
                          <button 
                            onClick={() => setQuestionsFilter('unanswered')}
                            className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${
                              questionsFilter === 'unanswered' 
                                ? 'bg-blue-600 text-white' 
                                : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            Aguardando Resposta
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-4">
                      {activeQuestions.filter(q => questionsFilter === 'all' || !q.answer).length === 0 ? (
                        <div className="text-center py-20 bg-zinc-900/50 rounded-3xl border border-dashed border-white/10">
                          <HelpCircle size={48} className="mx-auto text-gray-700 mb-4 opacity-20" />
                          <p className="text-gray-500 font-bold italic uppercase tracking-widest text-xs">
                            {questionsFilter === 'unanswered' ? 'Nenhuma dúvida pendente encontrada' : 'Nenhuma dúvida encontrada'}
                          </p>
                        </div>
                      ) : (
                        activeQuestions.filter(q => questionsFilter === 'all' || !q.answer).map((q) => (
                          <motion.div
                            key={q.id}
                            layout
                            className={`bg-zinc-900 border ${q.answer ? 'border-white/5' : 'border-blue-500/30'} rounded-3xl p-6 space-y-4 hover:border-blue-500/50 transition-all`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-gray-600 border border-white/5 overflow-hidden">
                                  {q.user_avatar_url ? <img src={q.user_avatar_url} className="w-full h-full object-cover" /> : <UserIcon size={20} />}
                                </div>
                                <div>
                                  <h4 className="font-bold text-white text-sm">{q.user_name}</h4>
                                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                    {q.chapters?.modules?.courses?.title} • {q.chapters?.title}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest text-right">
                                  {new Date(q.created_at).toLocaleDateString()} {new Date(q.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteQuestion(q.id, q.user_name || 'Aluna');
                                  }}
                                  className="p-2 bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white rounded-xl transition-all border border-red-500/20 active:scale-95 cursor-pointer shadow-sm group/trash"
                                  title="Excluir dúvida"
                                >
                                  <Trash2 size={13} className="group-hover/trash:scale-110 transition-transform" />
                                </button>
                              </div>
                            </div>

                            <div className="bg-black/30 rounded-2xl p-4 border border-white/5">
                              <p className="text-gray-300 text-sm italic">"{q.question}"</p>
                            </div>

                            {answeringQuestionId === q.id ? (
                              <div className="pt-2 space-y-3">
                                <textarea
                                  autoFocus
                                  value={answerText}
                                  onChange={(e) => setAnswerText(e.target.value)}
                                  placeholder={t('admin.reply_placeholder') || "Digite sua resposta aqui..."}
                                  className="w-full bg-black/60 border border-blue-500/50 rounded-2xl p-4 text-white text-sm outline-none focus:border-blue-500 min-h-[120px] shadow-inner"
                                />
                                <div className="flex justify-end gap-3">
                                  <button 
                                    onClick={() => { setAnsweringQuestionId(null); setAnswerText(''); }}
                                    className="px-6 py-2 bg-white/5 hover:bg-white/10 text-gray-400 font-black text-[10px] uppercase tracking-widest rounded-xl transition-all"
                                  >
                                    Cancelar
                                  </button>
                                  <button 
                                    disabled={!answerText.trim() || sendingAnswer}
                                    onClick={async () => {
                                      setSendingAnswer(true);
                                      try {
                                        const validSession = await ensureValidSupabaseSession();
                                        const token = validSession?.access_token || await getAdminTokenSafe();
                                        let answerSaved = false;
                                        let lastAnswerError = '';

                                        try {
                                          const headers: Record<string, string> = {
                                            'Content-Type': 'application/json',
                                            'X-Admin-Email': user?.email || 'gabrielchendes@gmail.com'
                                          };
                                          if (token) headers['Authorization'] = `Bearer ${token}`;
                                          const ansRes = await safeFetch('/api/v1/admin?action=question-answer', {
                                            method: 'POST',
                                            headers,
                                            body: JSON.stringify({
                                              id: q.id,
                                              answer: answerText.trim(),
                                              answered_by: user.id,
                                              adminEmail: user?.email || 'gabrielchendes@gmail.com'
                                            })
                                          });
                                          if (ansRes?.success) {
                                            answerSaved = true;
                                          } else if (ansRes?.error) {
                                            lastAnswerError = ansRes.error;
                                          }
                                        } catch (ansErr: any) {
                                          lastAnswerError = ansErr?.message || '';
                                        }

                                        if (!answerSaved) {
                                          const { data: updatedRow, error } = await supabase
                                            .from('chapter_questions')
                                            .update({ 
                                              answer: answerText.trim(),
                                              answered_at: new Date().toISOString(),
                                              answered_by: user.id,
                                              is_read_by_admin: true
                                            })
                                            .eq('id', q.id)
                                            .select('id')
                                            .maybeSingle();
                                          if (error || !updatedRow) {
                                            throw new Error(lastAnswerError || error?.message || 'Erro ao salvar resposta na tabela chapter_questions');
                                          }
                                        }
                                        
                                        // Notify the student
                                        try {
                                          let { data: { session } } = await supabase.auth.getSession();
                                          if (!session?.access_token) {
                                            const refreshed = await supabase.auth.refreshSession();
                                            session = refreshed.data.session;
                                          }
                                          if (q.user_id) {
                                            console.log('🔔 Notificando aluno sobre resposta...', q.user_id);
                                            const adminEmail = user?.email || 'gabrielchendes@gmail.com';
                                            const headers: Record<string, string> = {
                                              'Content-Type': 'application/json',
                                              'X-Admin-Email': adminEmail
                                            };
                                            if (session?.access_token) {
                                              headers['Authorization'] = `Bearer ${session.access_token}`;
                                            }
                                            const notifyRes = await fetch('/api/v1/notifications?action=notification-push', {
                                              method: 'POST',
                                              headers,
                                              body: JSON.stringify({
                                                title: t('notifications.user_answer') || 'Sua dúvida foi respondida!',
                                                body: answerText.trim().substring(0, 100) + (answerText.length > 100 ? '...' : ''),
                                                userIds: [q.user_id],
                                                skipPush: false,
                                                adminEmail: adminEmail
                                              })
                                            });
                                            
                                            if (!notifyRes.ok) {
                                              const errData = await notifyRes.json().catch(() => ({}));
                                              console.warn('Failed to notify user:', notifyRes.status, errData);
                                            } else {
                                              console.log('✅ Aluno notificado com sucesso');
                                            }
                                          }
                                        } catch (notifyErr) {
                                          console.warn('Error notifying user:', notifyErr);
                                        }

                                        toast.success('Resposta salva!');
                                        setAnsweringQuestionId(null);
                                        setAnswerText('');
                                        // Use fetchData to refresh list
                                        if (typeof fetchData === 'function') fetchData();
                                      } catch (e) {
                                        toast.error('Erro ao salvar resposta');
                                      } finally {
                                        setSendingAnswer(false);
                                      }
                                    }}
                                    className="px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
                                  >
                                    {sendingAnswer ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                    Enviar Resposta
                                  </button>
                                </div>
                              </div>
                            ) : q.answer ? (
                              <div className="space-y-2 pt-2">
                                <div className="flex items-center gap-2 text-green-500 text-[10px] font-black uppercase tracking-widest italic">
                                  <Check size={12} /> Sua Resposta
                                </div>
                                <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4 group/answer relative">
                                  <p className="text-white text-sm whitespace-pre-wrap">{q.answer}</p>
                                  <div className="mt-2 flex justify-end">
                                     <button 
                                      onClick={() => { setAnsweringQuestionId(q.id); setAnswerText(q.answer); }}
                                      className="text-[9px] font-black text-blue-500 hover:text-white uppercase tracking-widest italic opacity-60 hover:opacity-100 transition-opacity"
                                     >
                                      Editar Resposta
                                     </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="pt-2">
                                <button 
                                  onClick={() => { setAnsweringQuestionId(q.id); setAnswerText(''); }}
                                  className="w-full py-3 bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white font-black text-[10px] uppercase tracking-widest rounded-xl transition-all border border-blue-500/20 flex items-center justify-center gap-2"
                                >
                                  <MessageSquare size={14} />
                                  Responder Aluno
                                </button>
                              </div>
                            )}

                          </motion.div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'users' && (
                  <div className="space-y-6">
                    {view === 'list' ? (
                      <>
                        {(() => {
                          const blockedCount = allUsers.filter(u => u.has_access === false).length;
                          const activeCount = allUsers.filter(u => u.has_access !== false).length;

                            const filteredUsers = allUsers.filter(u => {
                              const q = searchQuery.toLowerCase().trim();
                              const matchesSearch = !q || (
                                u.email?.toLowerCase().includes(q) ||
                                u.full_name?.toLowerCase().includes(q) ||
                                u.user_metadata?.full_name?.toLowerCase().includes(q) ||
                                u.phone?.toLowerCase().includes(q) ||
                                u.user_metadata?.phone?.toLowerCase().includes(q)
                              );
                              if (!matchesSearch) return false;

                            if (userStatusFilter === 'blocked') return u.has_access === false;
                            if (userStatusFilter === 'active') return u.has_access !== false;
                            return true;
                          });

                          return (
                            <>
                              {/* Search & Status Filters */}
                              <div className="flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4">
                                <div className="relative flex-1 lg:max-w-md">
                                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                                  <input 
                                    type="text" 
                                    placeholder="Buscar por nome, email ou telefone..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-white placeholder:text-gray-500 focus:border-blue-500 outline-none transition-all text-sm"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  {/* Filter Tabs by Account Access Status */}
                                  <div className="flex items-center bg-zinc-900 border border-white/10 p-1 rounded-xl text-xs">
                                    <button
                                      type="button"
                                      onClick={() => setUserStatusFilter('all')}
                                      className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                                        userStatusFilter === 'all'
                                          ? 'bg-blue-600 text-white shadow-sm'
                                          : 'text-gray-400 hover:text-white'
                                      }`}
                                    >
                                      <span>Todos</span>
                                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/10 font-mono">{allUsers.length}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setUserStatusFilter('active')}
                                      className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                                        userStatusFilter === 'active'
                                          ? 'bg-emerald-600 text-white shadow-sm'
                                          : 'text-gray-400 hover:text-white'
                                      }`}
                                    >
                                      <ShieldCheck size={13} className={userStatusFilter === 'active' ? 'text-white' : 'text-emerald-500'} />
                                      <span>Ativos</span>
                                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/10 font-mono">{activeCount}</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setUserStatusFilter('blocked')}
                                      className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                                        userStatusFilter === 'blocked'
                                          ? 'bg-rose-600 text-white shadow-sm'
                                          : blockedCount > 0
                                            ? 'text-rose-400 hover:text-rose-300 font-black'
                                            : 'text-gray-400 hover:text-white'
                                      }`}
                                    >
                                      <ShieldAlert size={13} className={userStatusFilter === 'blocked' ? 'text-white' : 'text-rose-400'} />
                                      <span>Bloqueados</span>
                                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                                        blockedCount > 0 ? 'bg-rose-500 text-white animate-pulse' : 'bg-white/10 text-gray-400'
                                      }`}>
                                        {blockedCount}
                                      </span>
                                    </button>
                                  </div>

                                  <button 
                                    onClick={() => setShowUserCreator(true)}
                                    className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20 text-xs whitespace-nowrap active:scale-95"
                                  >
                                    <Plus size={18} /> Novo Usuário
                                  </button>
                                </div>
                              </div>

                              {/* Alert banner if there are blocked users and filter is all or blocked */}
                              {blockedCount > 0 && userStatusFilter !== 'active' && (
                                <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-3 px-4 flex items-center justify-between gap-3 text-xs">
                                  <div className="flex items-center gap-2.5 text-rose-300">
                                    <ShieldAlert size={16} className="text-rose-400 shrink-0" />
                                    <span>
                                      <strong>{blockedCount} {blockedCount === 1 ? 'usuário está com o Acesso Principal Inativo' : 'usuários estão com o Acesso Principal Inativo'}</strong> (bloqueados de acessar a plataforma).
                                    </span>
                                  </div>
                                  {userStatusFilter !== 'blocked' && (
                                    <button
                                      type="button"
                                      onClick={() => setUserStatusFilter('blocked')}
                                      className="text-[11px] font-black uppercase tracking-wider text-rose-400 hover:text-rose-200 underline whitespace-nowrap"
                                    >
                                      Ver Bloqueados
                                    </button>
                                  )}
                                </div>
                              )}

                              <div className="bg-zinc-900/50 rounded-2xl border border-white/10 overflow-hidden">
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left min-w-[750px]">
                                  <thead className="bg-white/5 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                                    <tr>
                                      <th className="px-6 py-5">Usuário</th>
                                      <th className="px-6 py-5">Telefone / Email</th>
                                      <th className="px-6 py-5">Notificações (Push)</th>
                                      <th className="px-6 py-5">Último Acesso</th>
                                      <th className="px-6 py-5">Acesso Principal</th>
                                      <th className="px-6 py-5 pr-8 text-right font-black">Ações</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-white/5">
                                    {allUsers.length === 0 ? (
                                      <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500 font-medium">
                                          Nenhum aluno encontrado ou ainda não houveram logins.
                                        </td>
                                      </tr>
                                    ) : filteredUsers.length === 0 ? (
                                      <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500 font-medium tracking-widest italic uppercase text-[10px]">
                                          {userStatusFilter === 'blocked'
                                            ? 'Nenhum usuário bloqueado no momento.'
                                            : userStatusFilter === 'active'
                                              ? 'Nenhum usuário ativo corresponde aos critérios.'
                                              : 'Nenhum usuário corresponde à sua busca.'}
                                        </td>
                                      </tr>
                                    ) : filteredUsers.map((u, i) => {
                                      const isBlocked = u.has_access === false;

                                      return (
                                        <tr 
                                          key={u.id || i} 
                                          className={`transition-colors group ${
                                            isBlocked 
                                              ? 'bg-rose-950/20 hover:bg-rose-950/30 border-l-4 border-l-rose-500' 
                                              : 'hover:bg-white/[0.02]'
                                          }`}
                                        >
                                          {/* User Name & Metadata */}
                                          <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black italic ${
                                                isBlocked
                                                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                                  : 'bg-blue-600/20 text-blue-500'
                                              }`}>
                                                {u.email?.[0]?.toUpperCase() || '?'}
                                              </div>
                                              <div className="flex flex-col">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className={`font-bold text-sm ${isBlocked ? 'text-gray-200' : 'text-white'}`}>
                                                    {u.full_name || u.user_metadata?.full_name || u.name || u.email?.split('@')[0] || 'Sem nome'}
                                                  </span>
                                                  {isBlocked && (
                                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                                      Inativo
                                                    </span>
                                                  )}
                                                  {u.has_unlimited_ai && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black bg-gradient-to-r from-amber-500/20 to-pink-500/20 text-amber-300 border border-amber-500/30">
                                                      <Sparkles size={10} className="text-amber-400" /> VIP
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </td>

                                          {/* Phone / Email */}
                                          <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                              <span className="text-sm font-bold text-gray-300 font-mono tracking-tighter">
                                                {u.phone || u.user_metadata?.phone || <span className="text-gray-700 italic opacity-50 text-[10px]">Não informado</span>}
                                              </span>
                                              <span className="text-[10px] text-gray-500 font-medium truncate max-w-[200px]">{u.email}</span>
                                            </div>
                                          </td>

                                          {/* Push Notification Status */}
                                          <td className="px-6 py-4">
                                            {u.push_enabled ? (
                                              <div className="flex items-center gap-1.5 text-emerald-500 text-[9px] font-black uppercase tracking-widest bg-emerald-500/10 px-2 py-1 rounded-lg w-fit">
                                                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse" />
                                                 Ativo
                                              </div>
                                            ) : (
                                              <div className="flex items-center gap-1.5 text-gray-500 text-[9px] font-black uppercase tracking-widest bg-white/5 px-2 py-1 rounded-lg w-fit">
                                                 <div className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                                                 Inativo
                                              </div>
                                            )}
                                          </td>

                                          {/* Last Access */}
                                          <td className="px-6 py-4 text-xs text-gray-400 font-medium whitespace-nowrap">
                                            {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString('pt-BR') : 'Nunca acessou'}
                                          </td>

                                          {/* Acesso Principal (Account Status) */}
                                          <td className="px-6 py-4">
                                            {isBlocked ? (
                                              <div className="flex flex-col gap-0.5 items-start">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm shadow-rose-950/50">
                                                  <ShieldAlert size={12} className="text-rose-400 shrink-0" />
                                                  Bloqueado
                                                </span>
                                                <span className="text-[9px] font-bold text-rose-400/80 pl-0.5">
                                                  Acesso Inativo
                                                </span>
                                              </div>
                                            ) : (
                                              <div className="flex flex-col gap-0.5 items-start">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                  <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
                                                  Liberado
                                                </span>
                                                <span className="text-[9px] font-medium text-emerald-500/60 pl-0.5">
                                                  Acesso Ativo
                                                </span>
                                              </div>
                                            )}
                                          </td>

                                          {/* Actions */}
                                          <td className="px-6 py-4 text-right pr-8">
                                            <div className="flex justify-end items-center gap-2 text-right">
                                              <button 
                                                 onClick={() => {
                                                   setSelectedUserForCourses(u);
                                                   fetchUserPurchases(u.id, u.email);
                                                   setView('user_details');
                                                 }}
                                                 className="p-2.5 bg-blue-600/10 hover:bg-blue-600 rounded-xl text-blue-500 hover:text-white transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-600/5 hover:shadow-blue-600/20 active:scale-95"
                                              >
                                                <Eye size={14} /> Detalhes
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </>
                    ) : (
                      <div className="space-y-8">
                        <div className="flex items-center justify-between">
                          <button 
                            onClick={() => setView('list')}
                            className="flex items-center gap-2 text-gray-400 hover:text-white transition-all text-sm font-bold"
                          >
                            <X size={20} /> Voltar para Lista
                          </button>
                          <div className="flex items-center gap-3">
                            <div className="flex bg-zinc-900 border border-white/10 rounded-xl overflow-hidden p-1 gap-1">
                              <button 
                                onClick={() => generateMagicLink(selectedUserForCourses.email)}
                                className="flex items-center gap-2 hover:bg-blue-600/20 text-blue-400 px-4 py-2 rounded-lg font-bold transition-all text-[10px] uppercase tracking-widest whitespace-nowrap"
                                title="Válido por 24 horas"
                              >
                                <ExternalLink size={14} /> MagicLink Temporário
                              </button>
                            </div>
                            <button 
                              onClick={() => setConfirmationModal({
                              isOpen: true,
                              title: 'Excluir Usuário',
                              message: 'Tem certeza que deseja excluir permanentemente este usuário e todos os seus dados? Esta ação não pode ser desfeita.',
                              type: 'danger',
                              confirmText: 'Sim, Excluir Usuário',
                              onConfirm: () => {
                                handleDeleteUser(selectedUserForCourses.id);
                                setView('list');
                              }
                            })}
                            disabled={deletingUser}
                            className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-6 py-2.5 rounded-xl font-bold transition-all"
                          >
                            {deletingUser ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                            Excluir Usuário
                          </button>
                        </div>
                      </div>

                      <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-12">
                          <div className="flex items-center gap-6">
                            <div className="w-20 h-20 rounded-full bg-blue-600/20 flex items-center justify-center text-blue-500 font-bold text-3xl">
                              {selectedUserForCourses?.email?.[0].toUpperCase()}
                            </div>
                            <div>
                              <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic">
                                {selectedUserForCourses?.full_name || selectedUserForCourses?.user_metadata?.full_name || selectedUserForCourses?.email?.split('@')[0] || 'Sem nome'}
                              </h3>
                              <div className="flex flex-col gap-1 mt-1">
                                <p className="text-gray-500 font-medium flex items-center gap-2 text-sm"><Mail size={14} className="text-gray-600" /> {selectedUserForCourses?.email}</p>
                                {(selectedUserForCourses?.phone || selectedUserForCourses?.user_metadata?.phone) && (
                                  <p className="text-blue-400 font-mono text-sm flex items-center gap-2"><Phone size={14} className="text-blue-600" /> {selectedUserForCourses.phone || selectedUserForCourses.user_metadata?.phone}</p>
                                )}
                                {(selectedUserForCourses?.city || selectedUserForCourses?.date_of_birth) && (
                                  <div className="flex items-center gap-3 text-xs text-gray-400 mt-0.5">
                                    {selectedUserForCourses?.city && <span className="bg-white/5 px-2 py-0.5 rounded-md">📍 {selectedUserForCourses.city}</span>}
                                    {selectedUserForCourses?.date_of_birth && <span className="bg-white/5 px-2 py-0.5 rounded-md">🎂 {selectedUserForCourses.date_of_birth}</span>}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-4 mt-3">
                                <div className="flex items-center gap-2 text-[10px] font-black text-gray-600 uppercase tracking-widest bg-white/5 px-2 py-1 rounded-lg">
                                  <Clock size={12} /> Último Acesso: {selectedUserForCourses?.last_sign_in_at ? new Date(selectedUserForCourses.last_sign_in_at).toLocaleString('pt-BR') : 'Nunca acessou'}
                                </div>
                                <div className="flex items-center gap-2 text-[10px] font-black text-gray-600 uppercase tracking-widest bg-white/5 px-2 py-1 rounded-lg">
                                  <BookOpen size={12} /> {userPurchases.length} Cursos Liberados
                                </div>
                                <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${selectedUserForCourses?.push_enabled ? 'text-emerald-500 bg-emerald-500/10' : 'text-red-500 bg-red-500/10'}`}>
                                  {selectedUserForCourses?.push_enabled ? (
                                    <><Bell size={12} className="animate-pulse" /> Notificações: Ativas</>
                                  ) : (
                                    <><BellOff size={12} /> Notificações: Inativas</>
                                  )}
                                </div>
                                <div className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg border ${
                                  selectedUserForCourses?.has_access === false 
                                    ? 'text-rose-300 bg-rose-500/20 border-rose-500/40 shadow-lg shadow-rose-950/50 animate-pulse' 
                                    : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                                }`}>
                                  {selectedUserForCourses?.has_access === false ? (
                                    <><ShieldAlert size={13} className="text-rose-400" /> Acesso Principal: Bloqueado (Inativo)</>
                                  ) : (
                                    <><ShieldCheck size={13} className="text-emerald-400" /> Acesso Principal: Ativo (Liberado)</>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-12">
                            {/* Controle do Acesso Principal (Bloqueio / Desbloqueio) */}
                            <div className={`rounded-3xl border p-6 transition-all ${
                              selectedUserForCourses?.has_access === false
                                ? 'bg-gradient-to-r from-rose-950/40 via-red-950/20 to-black/60 border-rose-500/40 shadow-xl shadow-rose-950/30'
                                : 'bg-black/40 border-white/10'
                            }`}>
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                <div className="flex items-start gap-4">
                                  <div className={`p-3 rounded-2xl border ${
                                    selectedUserForCourses?.has_access === false
                                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-400 shadow-inner'
                                      : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                                  }`}>
                                    {selectedUserForCourses?.has_access === false ? (
                                      <ShieldAlert size={26} className="animate-pulse" />
                                    ) : (
                                      <ShieldCheck size={26} />
                                    )}
                                  </div>
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-3 flex-wrap">
                                      <h4 className="font-black text-white text-base">
                                        Acesso Principal à Plataforma
                                      </h4>
                                      {selectedUserForCourses?.has_access === false ? (
                                        <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse">
                                          Bloqueado / Inativo
                                        </span>
                                      ) : (
                                        <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                          Acesso Ativo / Liberado
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-400 max-w-xl leading-relaxed">
                                      {selectedUserForCourses?.has_access === false
                                        ? 'Este usuário está bloqueado e recebe a tela de "Acesso Principal Inativo" ao tentar entrar. Você pode reativar o acesso dele a qualquer momento clicando no botão ao lado.'
                                        : 'O usuário está com o acesso principal liberado e consegue navegar normalmente pelas aulas e conteúdos autorizados.'}
                                    </p>
                                  </div>
                                </div>

                                <div className="shrink-0 flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => toggleUserMainAccess(selectedUserForCourses)}
                                    disabled={isUpdatingUserAccess}
                                    className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg ${
                                      selectedUserForCourses?.has_access === false
                                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20 border border-emerald-400/30'
                                        : 'bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 shadow-rose-500/10'
                                    }`}
                                  >
                                    {isUpdatingUserAccess ? (
                                      <Loader2 size={16} className="animate-spin" />
                                    ) : selectedUserForCourses?.has_access === false ? (
                                      <ShieldCheck size={16} />
                                    ) : (
                                      <ShieldAlert size={16} />
                                    )}
                                    {selectedUserForCourses?.has_access === false
                                      ? 'Desbloquear e Reativar Acesso'
                                      : 'Bloquear Usuário (Suspender Acesso)'}
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Password Management */}
                            <div className="bg-black/40 rounded-3xl border border-white/10 p-6 space-y-4">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-amber-600/20 rounded-lg text-amber-500">
                                  <LockIcon size={20} />
                                </div>
                                <div>
                                  <h4 className="font-bold text-white text-sm">Gestão de Acesso</h4>
                                  <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Alterar senha do usuário</p>
                                </div>
                              </div>
                              
                              <div className="flex flex-col sm:flex-row gap-3">
                                <div className="flex-1">
                                  <input 
                                    type="text" 
                                    placeholder="Mínimo 6 caracteres"
                                    value={userNewPassword}
                                    onChange={(e) => setUserNewPassword(e.target.value)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none transition-all"
                                  />
                                </div>
                                <button 
                                  onClick={handleUpdateUserPassword}
                                  disabled={!userNewPassword || isChangingUserPassword}
                                  className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-amber-600/10"
                                >
                                  {isChangingUserPassword ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                  Alterar Senha do Usuário
                                </button>
                              </div>
                              <p className="text-[9px] text-gray-600 font-bold uppercase italic">
                                * Nota: Recomendamos informar ao usuário sua nova senha após a alteração.
                              </p>
                            </div>

                            {/* IA Expert VIP Management */}
                            <div className="bg-black/40 rounded-3xl border border-white/10 p-6 space-y-4">
                              <div className="flex items-center justify-between flex-wrap gap-4">
                                <div className="flex items-center gap-3">
                                  <div className="p-2.5 bg-pink-600/20 rounded-xl text-pink-400 border border-pink-500/20">
                                    <Sparkles size={20} />
                                  </div>
                                  <div>
                                    {(() => {
                                      const isVipUnlocked = Boolean(
                                        selectedUserForCourses?.has_unlimited_ai || 
                                        userPurchases.some(p => ['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(String(p).toLowerCase()))
                                      );
                                      return (
                                        <div className="flex items-center gap-2">
                                          <h4 className="font-bold text-white text-sm">IA Expert VIP (Ilimitada)</h4>
                                          {isVipUnlocked ? (
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500/20 to-pink-500/20 text-amber-300 border border-amber-500/30">
                                              VIP ILIMITADO ATIVO ✨
                                            </span>
                                          ) : (
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-gray-400 border border-white/10">
                                              Plano Padrão (Com Limite)
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })()}
                                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">Conceda ou revogue acesso ilimitado ao chat da especialista para este usuário.</p>
                                  </div>
                                </div>

                                {(() => {
                                  const isVipUnlocked = Boolean(
                                    selectedUserForCourses?.has_unlimited_ai || 
                                    userPurchases.some(p => ['ai_subscription', 'prod_ai_default', 'hotmart_ia_victoria', 'ia_vip', 'unlimited_ai', 'ai_unlimited'].includes(String(p).toLowerCase()))
                                  );
                                  return (
                                    <button
                                      onClick={() => handleToggleUserUnlimitedAi(selectedUserForCourses)}
                                      disabled={isUpdatingUserAi}
                                      className={`px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 flex items-center gap-2 shadow-lg ${
                                        isVipUnlocked
                                          ? 'bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/20'
                                          : 'bg-gradient-to-r from-amber-500 to-pink-600 hover:from-amber-600 hover:to-pink-700 text-white shadow-pink-500/20'
                                      }`}
                                    >
                                      {isUpdatingUserAi ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                                      {isVipUnlocked ? 'Revogar Acesso Ilimitado VIP' : 'Liberar Acesso Ilimitado VIP'}
                                    </button>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Pacotes / Produtos */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                Pacotes Adquiridos 📦💎
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {coursePackages.filter(pkg => hasPackageAccess(pkg)).map(pkg => {
                                  const isUnlocked = true;
                                  return (
                                    <div key={pkg.id} className="bg-black/40 rounded-2xl border border-white/10 p-4 flex items-center justify-between group hover:border-blue-500/30 transition-all border-blue-500/20">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center text-blue-500">
                                          <ShoppingBag size={20} />
                                        </div>
                                        <div className="min-w-0">
                                          <h5 className="text-xs font-bold text-white truncate max-w-[150px]">{pkg.title}</h5>
                                          <p className="text-[10px] text-gray-600 font-black uppercase">Pacote Completo</p>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => togglePackageAccess(selectedUserForCourses.id, pkg, isUnlocked)}
                                        className="px-4 py-2 rounded-xl text-[10px] font-black transition-all bg-red-500 text-white hover:bg-red-600 active:scale-95 shadow-lg shadow-red-500/20"
                                      >
                                        REMOVER
                                      </button>
                                    </div>
                                  );
                                })}
                                {coursePackages.filter(pkg => !hasPackageAccess(pkg)).map(pkg => {
                                  const isUnlocked = false;
                                  return (
                                    <div key={pkg.id} className="bg-black/40 rounded-2xl border border-white/5 p-4 flex items-center justify-between group hover:border-white/10 transition-all">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-gray-500">
                                          <ShoppingBag size={20} />
                                        </div>
                                        <div className="min-w-0">
                                          <h5 className="text-xs font-bold text-white truncate max-w-[150px]">{pkg.title}</h5>
                                          <p className="text-[10px] text-gray-600 font-black uppercase">Disponível</p>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => togglePackageAccess(selectedUserForCourses.id, pkg, isUnlocked)}
                                        className="px-4 py-2 rounded-xl text-[10px] font-black transition-all bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-lg shadow-blue-600/20"
                                      >
                                        LIBERAR
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Curso Pago Adquiridos */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2">
                                Cursos Pagos Adquiridos 🤑💰
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {courses.filter(c => !c.is_bonus && !c.is_free && (userPurchases.includes(c.id) || (c.hotmart_product_id && userPurchases.includes(c.hotmart_product_id)))).map(course => {
                                  const isUnlocked = true;
                                  
                                  return (
                                    <div key={course.id} className="bg-black/40 rounded-2xl border border-white/5 p-4 flex items-center justify-between group hover:border-white/10 transition-all">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                                          {course.cover_url?.trim() ? (
                                            <img src={course.cover_url.trim()} className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" alt={course.title} />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                                              <BookOpen size={14} />
                                            </div>
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <h5 className="text-xs font-bold text-white truncate max-w-[150px]">{course.title}</h5>
                                          <p className="text-[10px] text-gray-600 font-black uppercase">R$ {(course.price / 100).toFixed(2)}</p>
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-end gap-2">
                                        <button 
                                          onClick={() => toggleCourseAccess(selectedUserForCourses.id, course.id, isUnlocked, course.title)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-black transition-all bg-red-500 text-white hover:bg-red-600 active:scale-95 shadow-lg shadow-red-500/20 cursor-pointer"
                                        >
                                          BLOQUEAR
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                                {courses.filter(c => !c.is_bonus && !c.is_free && (userPurchases.includes(c.id) || (c.hotmart_product_id && userPurchases.includes(c.hotmart_product_id)))).length === 0 && (
                                  <div className="col-span-full py-8 text-center bg-white/5 rounded-2xl border border-dashed border-white/10 text-gray-500 text-xs font-bold">
                                    Nenhum curso pago liberado
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Cursos Pagos Ainda Não Adquiridos */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-black text-red-800 uppercase tracking-widest flex items-center gap-2">
                                Cursos Pagos Ainda Não Adquiridos ⏳
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {courses.filter(c => !c.is_bonus && !c.is_free && !userPurchases.includes(c.id) && (!c.hotmart_product_id || !userPurchases.includes(c.hotmart_product_id))).map(course => {
                                  const isUnlocked = false;
                                  return (
                                    <div key={course.id} className="bg-black/40 rounded-2xl border border-white/5 p-4 flex items-center justify-between group hover:border-white/10 transition-all">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                                          {course.cover_url?.trim() ? (
                                            <img src={course.cover_url.trim()} className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" alt={course.title} />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                                              <BookOpen size={14} />
                                            </div>
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <h5 className="text-xs font-bold text-white truncate max-w-[150px]">{course.title}</h5>
                                          <p className="text-[10px] text-gray-600 font-black uppercase">R$ {(course.price / 100).toFixed(2)}</p>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => toggleCourseAccess(selectedUserForCourses.id, course.id, isUnlocked, course.title)}
                                        className="px-4 py-2 rounded-xl text-[10px] font-black transition-all bg-green-500 text-white hover:bg-green-600 active:scale-95 shadow-lg shadow-green-500/20 cursor-pointer"
                                      >
                                        LIBERAR
                                      </button>
                                    </div>
                                  );
                                })}
                                {courses.filter(c => !c.is_bonus && !c.is_free && !userPurchases.includes(c.id) && (!c.hotmart_product_id || !userPurchases.includes(c.hotmart_product_id))).length === 0 && (
                                  <div className="col-span-full py-8 text-center bg-white/5 rounded-2xl border border-dashed border-white/10 text-gray-500 text-xs font-bold">
                                    Todos os cursos pagos já estão liberados
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Demais Cursos */}
                            <div className="space-y-4">
                              <h4 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                Produtos (Gerais)
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {courses.filter(c => c.is_bonus || c.is_free).sort((a,b) => (a.is_free === b.is_free ? 0 : a.is_free ? -1 : 1)).map(course => {
                                  const isUnlocked = userPurchases.includes(course.id);
                                  return (
                                    <div key={course.id} className="bg-black/40 rounded-2xl border border-white/5 p-4 flex items-center justify-between group hover:border-white/10 transition-all">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-14 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                                          {course.cover_url?.trim() ? (
                                            <img src={course.cover_url.trim()} className="w-full h-full object-cover opacity-50" referrerPolicy="no-referrer" alt={course.title} />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                                              <BookOpen size={14} />
                                            </div>
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <h5 className="text-xs font-bold text-white truncate max-w-[150px]">{course.title}</h5>
                                          <p className="text-[10px] text-gray-600 font-black uppercase">{course.is_bonus ? 'BÔNUS 🎁' : 'PRODUTO PRINCIPAL ✅'}</p>
                                        </div>
                                      </div>
                                      {isUnlocked && (
                                        <div className="px-4 py-2 rounded-xl text-[10px] font-black bg-white/5 text-gray-500">
                                          LIBERADO
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'courses' && (
                  <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Gerenciar Cursos</h3>
                            <p className="text-xs text-gray-400">Organize os produtos principais, bônus e cursos pagos.</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => fetchCourses(true)}
                              disabled={loadingCourses}
                              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border border-white/10 active:scale-95 disabled:opacity-50"
                              title="Atualizar Lista de Cursos"
                            >
                              <RefreshCw size={15} className={loadingCourses ? 'animate-spin text-blue-500' : ''} />
                              <span>{loadingCourses ? 'Atualizando...' : 'Atualizar'}</span>
                            </button>
                            <button
                              onClick={() => setShowAiCourseFactoryModal(true)}
                              className="flex items-center gap-2 bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-600 hover:brightness-110 text-white px-4 sm:px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-rose-500/20 active:scale-95 cursor-pointer"
                            >
                              <Sparkles size={16} />
                              <span>Criar Curso com IA</span>
                            </button>
                            <button 
                              onClick={() => { setEditingCourseId(null); setManualEditorInitialCourse(null); setManualEditorInitialModules(null); setShowCourseEditor(true); }}
                              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg shadow-blue-600/20 active:scale-95 cursor-pointer"
                            >
                              <Plus size={18} /> Criar Curso
                            </button>
                          </div>
                        </div>
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 flex items-center gap-3">
                          <Info size={16} className="text-blue-500 shrink-0" />
                          <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">
                            A ordem definida abaixo através das setas será a mesma exibida na tela de início do usuário. Novos cursos cadastrados são posicionados automaticamente no final da categoria.
                          </p>
                        </div>
                      </div>

                    <div className="space-y-12">
                      {/* Produtos Principais (Free) */}
                      <div className="space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/5 border border-white/5 p-4 rounded-2xl">
                          <h4 className="text-[10px] sm:text-xs font-black text-emerald-800 uppercase tracking-[0.2em] flex items-center gap-2 shrink-0">
                            <Star size={12} className="text-emerald-500" />
                            Produtos Principais 💎
                          </h4>
                          <span className="text-[10px] font-bold text-gray-400">
                            Configuração do Produto Principal gerenciada via Central de Produtos
                          </span>
                        </div>
                        <div className="flex gap-4 overflow-x-auto pb-6 -mx-2 px-2 scrollbar-none">
                          {courses
                            .filter(c => !c.is_bonus && c.is_free)
                            .sort((a, b) => {
                              const orderA = a.order_index ?? 9999;
                              const orderB = b.order_index ?? 9999;
                              if (orderA !== orderB) return orderA - orderB;
                              return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
                            })
                            .map((course) => (
                              <CourseAdminCard key={course.id} course={course} courseStats={courseStats} setViewingCourseId={setViewingCourseId} setEditingCourseId={setEditingCourseId} setShowCourseEditor={setShowCourseEditor} onDelete={handleDeleteCourse} onMove={handleMoveCourse} onAiEdit={setAiEditTargetCourse} />
                            ))}
                        </div>
                      </div>

                      {/* Cursos Bônus (Bonus) */}
                      <div className="space-y-6">
                        <h4 className="text-[10px] sm:text-xs font-black text-blue-600 uppercase tracking-[0.2em] flex items-center gap-2">
                          <Sparkles size={12} className="text-blue-500" />
                          Cursos Bônus 🎁
                        </h4>
                        <div className="flex gap-4 overflow-x-auto pb-6 -mx-2 px-2 scrollbar-none">
                          {courses
                            .filter(c => c.is_bonus)
                            .sort((a, b) => {
                              const orderA = a.order_index ?? 9999;
                              const orderB = b.order_index ?? 9999;
                              if (orderA !== orderB) return orderA - orderB;
                              return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
                            })
                            .map((course) => (
                              <CourseAdminCard key={course.id} course={course} courseStats={courseStats} setViewingCourseId={setViewingCourseId} setEditingCourseId={setEditingCourseId} setShowCourseEditor={setShowCourseEditor} onDelete={handleDeleteCourse} onMove={handleMoveCourse} onAiEdit={setAiEditTargetCourse} />
                            ))}
                        </div>
                      </div>

                      {/* Cursos Pagos (Paid) */}
                      <div className="space-y-6">
                        <h4 className="text-[10px] sm:text-xs font-black text-red-900 uppercase tracking-[0.2em] flex items-center gap-2">
                          <ShoppingBag size={12} className="text-red-500" />
                          Cursos Pagos 💳
                        </h4>
                        <div className="flex gap-4 overflow-x-auto pb-6 -mx-2 px-2 scrollbar-none">
                          {courses
                            .filter(c => !c.is_bonus && !c.is_free)
                            .sort((a, b) => {
                              const orderA = a.order_index ?? 9999;
                              const orderB = b.order_index ?? 9999;
                              if (orderA !== orderB) return orderA - orderB;
                              return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
                            })
                            .map((course) => (
                              <CourseAdminCard key={course.id} course={course} courseStats={courseStats} setViewingCourseId={setViewingCourseId} setEditingCourseId={setEditingCourseId} setShowCourseEditor={setShowCourseEditor} onDelete={handleDeleteCourse} onMove={handleMoveCourse} onAiEdit={setAiEditTargetCourse} />
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'packages' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Gerenciar Pacotes</h3>
                      <button 
                        onClick={() => { setEditingPackageId(null); setShowPackageEditor(true); }}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20"
                      >
                        <Plus size={20} /> Criar Pacote
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {coursePackages.map((pkg) => (
                        <div key={pkg.id} className="bg-zinc-900/40 rounded-3xl border border-white/5 p-6 space-y-4 hover:border-white/10 transition-all group">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-lg font-black text-white uppercase italic tracking-tighter truncate max-w-[200px]">{pkg.title}</h4>
                              <p className="text-[10px] text-blue-500 font-bold uppercase tracking-widest mt-1">ID Hotmart: {pkg.hotmart_product_id || 'Não definido'}</p>
                            </div>
                            <div className="bg-white/5 px-2 py-1 rounded-lg border border-white/5">
                              <span className="text-[10px] font-black text-gray-500 uppercase">{pkg.package_courses?.length || 0} CURSOS</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2 pt-4">
                            <button 
                              onClick={() => { setEditingPackageId(pkg.id); setShowPackageEditor(true); }}
                              className="flex-1 bg-white/5 hover:bg-white/10 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                            >
                              <Edit3 size={14} /> Editar
                            </button>
                            <button 
                              onClick={() => {
                                setConfirmationModal({
                                  isOpen: true,
                                  title: 'Excluir Pacote',
                                  message: 'Tem certeza que deseja excluir este pacote? Isso NÃO excluirá os cursos contidos nele.',
                                  type: 'danger',
                                  confirmText: 'Excluir',
                                  onConfirm: () => handleDeletePackage(pkg.id)
                                });
                              }}
                              className="w-10 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl flex items-center justify-center transition-all"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {coursePackages.length === 0 && (
                        <div className="col-span-full py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                          <ShoppingBag size={48} className="mx-auto mb-4 text-gray-700 opacity-20" />
                          <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Nenhum pacote criado ainda</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                {activeTab === 'community' && (
                  <div className="h-full">
                    <div className="mb-6">
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Gestão da Comunidade</h3>
                      <p className="text-sm text-gray-500">Visualize, comente e importe conversas para a comunidade.</p>
                    </div>
                    <div className="bg-zinc-900/30 rounded-3xl border border-white/5 p-1 h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar">
                      <Suspense fallback={
                        <div className="p-12 flex items-center justify-center">
                          <GlowingSpinner size="md" />
                        </div>
                      }>
                        <Community user={user} isImportMode={true} />
                      </Suspense>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="max-w-4xl space-y-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Central de Notificações</h3>
                        <p className="text-sm text-gray-500">Envie avisos e gerencie o histórico de mensagens.</p>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex p-1 bg-black rounded-xl border border-white/10 w-fit">
                          <button 
                            onClick={() => setNotificationSubTab('send')}
                            className={`px-5 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${notificationSubTab === 'send' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Enviar Nova
                          </button>
                          <button 
                            onClick={() => {
                              setNotificationSubTab('history');
                              fetchNotificationHistory();
                            }}
                            className={`px-5 py-2 rounded-lg text-[10px] font-black transition-all uppercase tracking-widest ${notificationSubTab === 'history' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Histórico
                          </button>
                        </div>

                        {notificationSubTab === 'history' && (
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={fetchNotificationHistory}
                              disabled={loadingHistory}
                              className="flex items-center gap-2 px-4 py-3 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10"
                              title="Atualizar Histórico"
                            >
                              <RefreshCw size={14} className={loadingHistory ? 'animate-spin text-blue-500' : ''} />
                              <span>Atualizar</span>
                            </button>

                            {notificationHistory.length > 0 && (
                              <button 
                                onClick={() => setShowClearHistoryConfirm(true)}
                                className="flex items-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-red-500/20"
                              >
                                <Trash2 size={14} /> Apagar Tudo
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {notificationSubTab === 'send' ? (
                      <div className="max-w-2xl space-y-6">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-6">
                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Título da Notificação</label>
                            <input 
                              type="text" 
                              value={notificationTitle}
                              onChange={e => setNotificationTitle(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                              placeholder="Ex: Nova aula liberada! 🚀"
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Mensagem</label>
                            <textarea 
                              value={notificationBody}
                              onChange={e => setNotificationBody(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none min-h-[100px]"
                              placeholder="Digite o conteúdo da notificação..."
                            />
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Tipo de Envio</label>
                            <div className="flex p-1 bg-black rounded-xl border border-white/10">
                              <button 
                                onClick={() => setNotificationType('in_app')}
                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${notificationType === 'in_app' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                              >
                                INTERNA
                              </button>
                              <button 
                                onClick={() => setNotificationType('push')}
                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${notificationType === 'push' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                              >
                                PUSH
                              </button>
                              <button 
                                onClick={() => setNotificationType('both')}
                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${notificationType === 'both' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                              >
                                AMBAS
                              </button>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-white/5 space-y-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="text-sm font-bold text-white">Filtro de Exclusão (Promoção)</h4>
                                <p className="text-[10px] text-gray-500">Não enviar para quem já possui o curso selecionado.</p>
                              </div>
                            </div>

                            <select 
                              value={notificationExclusionCourseId || ''}
                              onChange={e => setNotificationExclusionCourseId(e.target.value || null)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none text-sm"
                            >
                              <option value="">Enviar para todos (Sem exclusão)</option>
                              {courses.map(c => (
                                <option key={c.id} value={c.id}>Exceto quem tem: {c.title}</option>
                              ))}
                            </select>
                          </div>

                          <button 
                            onClick={handleSendNotification}
                            disabled={sendingNotification}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-3"
                          >
                            {sendingNotification ? <Loader2 className="animate-spin" size={20} /> : (
                              <>
                                <Bell size={20} /> Enviar Agora
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Filters & Search Header */}
                        {notificationHistory.length > 0 && (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-900/40 p-3 rounded-2xl border border-white/5">
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                              {[
                                { id: 'all', label: 'Todas', count: notificationHistory.length },
                                { 
                                  id: 'courses', 
                                  label: '🎓 Aulas & Dúvidas', 
                                  count: notificationHistory.filter(i => {
                                    const text = ((i.title || '') + ' ' + (i.body || '')).toLowerCase();
                                    return text.includes('dúvida') || text.includes('duvida') || text.includes('aula') || text.includes('curso') || text.includes('pergunta') || text.includes('resposta');
                                  }).length 
                                },
                                { 
                                  id: 'community', 
                                  label: '💬 Comunidade', 
                                  count: notificationHistory.filter(i => {
                                    const text = ((i.title || '') + ' ' + (i.body || '')).toLowerCase();
                                    return text.includes('comunidade') || text.includes('post') || text.includes('comentário') || text.includes('comentario');
                                  }).length 
                                },
                                { 
                                  id: 'general', 
                                  label: '📢 Avisos Gerais', 
                                  count: notificationHistory.filter(i => {
                                    const text = ((i.title || '') + ' ' + (i.body || '')).toLowerCase();
                                    const isCourse = text.includes('dúvida') || text.includes('duvida') || text.includes('aula') || text.includes('curso') || text.includes('pergunta') || text.includes('resposta');
                                    const isComm = text.includes('comunidade') || text.includes('post') || text.includes('comentário') || text.includes('comentario');
                                    return !isCourse && !isComm;
                                  }).length 
                                }
                              ].map(tab => (
                                <button
                                  key={tab.id}
                                  onClick={() => setHistoryCategoryFilter(tab.id as any)}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                    historyCategoryFilter === tab.id
                                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                                      : 'bg-black/40 text-gray-400 hover:text-white border border-white/5'
                                  }`}
                                >
                                  <span>{tab.label}</span>
                                  <span className={`px-1.5 py-0.2 rounded-full text-[9px] ${historyCategoryFilter === tab.id ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-500'}`}>
                                    {tab.count}
                                  </span>
                                </button>
                              ))}
                            </div>

                            <div className="relative min-w-[200px] sm:max-w-xs">
                              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                              <input
                                type="text"
                                value={historySearchQuery}
                                onChange={e => setHistorySearchQuery(e.target.value)}
                                placeholder="Buscar no histórico..."
                                className="w-full bg-black/60 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:border-blue-500 outline-none transition-all"
                              />
                            </div>
                          </div>
                        )}

                        {loadingHistory ? (
                          <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/50 rounded-2xl border border-white/10">
                            <GlowingSpinner size="md" color="blue" className="mb-4" />
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Carregando Histórico...</p>
                          </div>
                        ) : notificationHistory.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/50 rounded-2xl border border-white/10 text-center px-6">
                            <Bell size={48} className="text-gray-700 mb-4" />
                            <p className="text-white font-black uppercase text-sm tracking-tight mb-1">Nenhuma notificação enviada ainda</p>
                            <p className="text-gray-500 text-xs max-w-sm mb-6">Quando você enviar avisos aos alunos, o histórico e o relatório de leitura aparecerão aqui em tempo real.</p>
                            <button 
                              onClick={() => setNotificationSubTab('send')}
                              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20"
                            >
                              Enviar Primeira Notificação
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4">
                              {notificationHistory
                                .filter(item => {
                                  // Category filter
                                  const text = ((item.title || '') + ' ' + (item.body || '')).toLowerCase();
                                  const isCourse = text.includes('dúvida') || text.includes('duvida') || text.includes('aula') || text.includes('curso') || text.includes('pergunta') || text.includes('resposta');
                                  const isComm = text.includes('comunidade') || text.includes('post') || text.includes('comentário') || text.includes('comentario');

                                  if (historyCategoryFilter === 'courses' && !isCourse) return false;
                                  if (historyCategoryFilter === 'community' && !isComm) return false;
                                  if (historyCategoryFilter === 'general' && (isCourse || isComm)) return false;

                                  // Search query filter
                                  if (historySearchQuery.trim()) {
                                    const q = historySearchQuery.toLowerCase().trim();
                                    return (item.title || '').toLowerCase().includes(q) || (item.body || '').toLowerCase().includes(q);
                                  }

                                  return true;
                                })
                                .map(item => {
                                const totalTargets = item.target_count || 0;
                                const totalReads = item.read_count || 0;
                                const readPercent = totalTargets > 0 ? Math.round((totalReads / totalTargets) * 100) : 0;

                                const text = ((item.title || '') + ' ' + (item.body || '')).toLowerCase();
                                const isCourse = text.includes('dúvida') || text.includes('duvida') || text.includes('aula') || text.includes('curso') || text.includes('pergunta') || text.includes('resposta');
                                const isComm = text.includes('comunidade') || text.includes('post') || text.includes('comentário') || text.includes('comentario');

                                return (
                                  <div key={item.id} className="bg-zinc-900/50 rounded-2xl border border-white/10 p-6 hover:border-white/20 transition-all group">
                                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                      <div className="space-y-2 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          {/* Type badge */}
                                          <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full ${
                                            item.type === 'push' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                                            item.type === 'in_app' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                                            'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                          }`}>
                                            {item.type === 'both' ? 'PUSH + INTERNA' : (item.type === 'in_app' ? 'INTERNA' : 'PUSH')}
                                          </span>

                                          {/* Category badge */}
                                          {isCourse ? (
                                            <span className="text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                              🎓 AULA / DÚVIDA
                                            </span>
                                          ) : isComm ? (
                                            <span className="text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30">
                                              💬 COMUNIDADE
                                            </span>
                                          ) : (
                                            <span className="text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-zinc-700/40 text-zinc-300 border border-zinc-600/30">
                                              📢 GERAL
                                            </span>
                                          )}

                                          <span className="text-[10px] font-bold text-gray-500 flex items-center gap-1">
                                            <Calendar size={12} className="opacity-60" />
                                            {new Date(item.created_at || item.sent_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                                          </span>
                                        </div>
                                        <h4 className="font-black text-white uppercase tracking-tight text-base">{item.title}</h4>
                                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{item.body}</p>
                                      </div>
                                      
                                      <div className="flex items-center md:flex-col md:items-end justify-between gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                                        <div className="flex items-center gap-3">
                                          <div className="text-center px-3 py-1.5 bg-black/40 rounded-xl border border-white/5 min-w-[70px]">
                                            <p className="text-xs font-black text-white">{totalTargets}</p>
                                            <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">Enviados</p>
                                          </div>
                                          <div className="text-center px-3 py-1.5 bg-black/40 rounded-xl border border-white/5 min-w-[70px]">
                                            <p className="text-xs font-black text-emerald-400">{totalReads} <span className="text-[9px] font-normal text-emerald-500/70">({readPercent}%)</span></p>
                                            <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">Lidos</p>
                                          </div>
                                        </div>

                                        <button 
                                          onClick={() => fetchBroadcastDetails(item)}
                                          className="px-4 py-2 bg-blue-600/10 hover:bg-blue-600 text-blue-400 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 transition-all border border-blue-500/20 shadow-sm"
                                        >
                                          <span>Ver Leituras</span>
                                          <ChevronRight size={13} />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Broadcast Details Modal */}
                    <AnimatePresence>
                      {showClearHistoryConfirm && (
                        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowClearHistoryConfirm(false)}
                            className="absolute inset-0 bg-black/90 backdrop-blur-xl"
                          />
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden p-8 text-center"
                          >
                            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                              <Trash2 size={40} className="text-red-500" />
                            </div>
                            
                            <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-2">Apagar Todo Histórico?</h3>
                            <p className="text-sm text-gray-400 mb-8 leading-relaxed">
                              Esta ação apagará permanentemente todos os registros de notificações enviadas e os dados de leitura. <span className="text-red-500 font-bold">Esta ação não pode ser desfeita.</span>
                            </p>

                            <div className="grid grid-cols-2 gap-3">
                              <button 
                                onClick={() => setShowClearHistoryConfirm(false)}
                                className="py-4 bg-zinc-800 hover:bg-zinc-700 text-white font-black rounded-2xl transition-all uppercase text-[10px] tracking-widest"
                              >
                                Cancelar
                              </button>
                              <button 
                                onClick={handleClearHistory}
                                className="py-4 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl transition-all uppercase text-[10px] tracking-widest shadow-lg shadow-red-600/20"
                              >
                                Sim, Apagar
                              </button>
                            </div>
                          </motion.div>
                        </div>
                      )}

                      {selectedBroadcast && (
                        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setSelectedBroadcast(null)}
                            className="absolute inset-0 bg-black/80 backdrop-blur-md"
                          />
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-3xl bg-zinc-900 border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
                          >
                            {/* Modal Header */}
                            <div className="p-6 md:p-8 border-b border-white/5 bg-white/5 flex items-start justify-between gap-4">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full ${
                                    selectedBroadcast.type === 'push' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                                    selectedBroadcast.type === 'in_app' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                                    'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  }`}>
                                    {selectedBroadcast.type === 'both' ? 'PUSH + INTERNA' : (selectedBroadcast.type === 'in_app' ? 'INTERNA' : 'PUSH')}
                                  </span>
                                  <span className="text-[10px] font-bold text-gray-500">
                                    {new Date(selectedBroadcast.created_at || selectedBroadcast.sent_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                                  </span>
                                </div>
                                <h3 className="text-xl font-black text-white uppercase tracking-tighter">{selectedBroadcast.title}</h3>
                                <p className="text-xs text-gray-400 line-clamp-2">{selectedBroadcast.body}</p>
                              </div>
                              <button 
                                onClick={() => setSelectedBroadcast(null)}
                                className="p-2 hover:bg-white/10 text-gray-400 hover:text-white rounded-full transition-all shrink-0"
                              >
                                <X size={22} />
                              </button>
                            </div>

                            {/* Modal Metrics Banner */}
                            {(() => {
                              const totalCount = viewingBroadcastDetails.length || selectedBroadcast.target_count || 0;
                              const readCount = viewingBroadcastDetails.filter(d => d.is_read).length;
                              const unreadCount = Math.max(0, totalCount - readCount);
                              const rate = totalCount > 0 ? Math.round((readCount / totalCount) * 100) : 0;

                              const filteredDetails = viewingBroadcastDetails.filter(item => {
                                const matchesFilter = 
                                  broadcastDetailsFilter === 'all' ? true :
                                  broadcastDetailsFilter === 'read' ? item.is_read :
                                  !item.is_read;

                                const query = broadcastDetailsSearch.toLowerCase().trim();
                                const matchesSearch = !query || 
                                  (item.profiles?.full_name || '').toLowerCase().includes(query) ||
                                  (item.profiles?.email || '').toLowerCase().includes(query);

                                return matchesFilter && matchesSearch;
                              });

                              return (
                                <>
                                  <div className="px-6 md:px-8 py-4 bg-black/40 border-b border-white/5 space-y-4">
                                    {/* Stats Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                      <div className="bg-zinc-800/60 rounded-xl p-3 border border-white/5">
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Destinatários</p>
                                        <p className="text-lg font-black text-white">{totalCount}</p>
                                      </div>
                                      <div className="bg-zinc-800/60 rounded-xl p-3 border border-white/5">
                                        <p className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest">Lidos</p>
                                        <p className="text-lg font-black text-emerald-400">{readCount}</p>
                                      </div>
                                      <div className="bg-zinc-800/60 rounded-xl p-3 border border-white/5">
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Não Lidos</p>
                                        <p className="text-lg font-black text-gray-300">{unreadCount}</p>
                                      </div>
                                      <div className="bg-zinc-800/60 rounded-xl p-3 border border-white/5">
                                        <p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">Taxa de Leitura</p>
                                        <p className="text-lg font-black text-blue-400">{rate}%</p>
                                      </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                                      <div 
                                        className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                                        style={{ width: `${rate}%` }} 
                                      />
                                    </div>

                                    {/* Controls: Search + Filter Tabs */}
                                    {viewingBroadcastDetails.length > 0 && (
                                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                                        <div className="relative w-full sm:w-64">
                                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                                          <input 
                                            type="text"
                                            value={broadcastDetailsSearch}
                                            onChange={e => setBroadcastDetailsSearch(e.target.value)}
                                            placeholder="Buscar aluno..."
                                            className="w-full pl-9 pr-3 py-2 bg-black border border-white/10 rounded-xl text-xs text-white placeholder-gray-600 focus:border-blue-500 outline-none"
                                          />
                                        </div>

                                        <div className="flex p-1 bg-black rounded-xl border border-white/10 w-full sm:w-auto">
                                          <button 
                                            onClick={() => setBroadcastDetailsFilter('all')}
                                            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${broadcastDetailsFilter === 'all' ? 'bg-zinc-800 text-white' : 'text-gray-500 hover:text-white'}`}
                                          >
                                            Todos ({viewingBroadcastDetails.length})
                                          </button>
                                          <button 
                                            onClick={() => setBroadcastDetailsFilter('read')}
                                            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${broadcastDetailsFilter === 'read' ? 'bg-emerald-600 text-white' : 'text-gray-500 hover:text-white'}`}
                                          >
                                            Lidos ({readCount})
                                          </button>
                                          <button 
                                            onClick={() => setBroadcastDetailsFilter('unread')}
                                            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${broadcastDetailsFilter === 'unread' ? 'bg-zinc-800 text-white' : 'text-gray-500 hover:text-white'}`}
                                          >
                                            Não Lidos ({unreadCount})
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* User List Content */}
                                  <div className="p-6 md:p-8 overflow-y-auto flex-1 custom-scrollbar">
                                    {loadingDetails ? (
                                      <div className="flex flex-col items-center justify-center py-16">
                                        <GlowingSpinner size="md" color="blue" className="mb-4" />
                                        <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Buscando status de leitura...</p>
                                      </div>
                                    ) : selectedBroadcast.type === 'push' && viewingBroadcastDetails.length === 0 ? (
                                      <div className="text-center py-12 px-6 bg-zinc-800/30 rounded-2xl border border-white/5">
                                        <div className="w-16 h-16 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                          <Bell size={32} className="text-orange-500 opacity-60" />
                                        </div>
                                        <p className="text-sm text-white font-bold mb-2">Notificação Exclusiva por Push</p>
                                        <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                                          Esta mensagem foi disparada exclusivamente para os navegadores e celulares cadastrados. Leituras detalhadas ficam disponíveis quando o aviso é enviado no formato <strong>INTERNA</strong> ou <strong>AMBAS</strong>.
                                        </p>
                                      </div>
                                    ) : viewingBroadcastDetails.length === 0 ? (
                                      <div className="text-center py-16">
                                        <p className="text-sm text-gray-400">Nenhum registro de leitura encontrado para este aviso.</p>
                                      </div>
                                    ) : filteredDetails.length === 0 ? (
                                      <div className="text-center py-12">
                                        <p className="text-sm text-gray-400">Nenhum aluno encontrado com este filtro.</p>
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {filteredDetails.map((detail, idx) => (
                                          <div key={idx} className="flex items-center justify-between p-4 bg-black/40 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                                            <div className="flex items-center gap-3">
                                              <div className="w-9 h-9 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-xs font-black text-white shrink-0 overflow-hidden">
                                                {detail.profiles?.avatar_url ? (
                                                  <img 
                                                    src={detail.profiles.avatar_url} 
                                                    alt={detail.profiles?.full_name || ''} 
                                                    className="w-full h-full object-cover" 
                                                    referrerPolicy="no-referrer"
                                                  />
                                                ) : (
                                                  (detail.profiles?.full_name || 'U').charAt(0).toUpperCase()
                                                )}
                                              </div>
                                              <div className="flex flex-col">
                                                <span className="text-sm font-black text-white tracking-tight">
                                                  {detail.profiles?.full_name || 'Aluno'}
                                                </span>
                                                <span className="text-[10px] font-bold text-gray-500">
                                                  {detail.profiles?.email || 'Sem e-mail'}
                                                </span>
                                              </div>
                                            </div>

                                            <div>
                                              {detail.is_read ? (
                                                <div className="flex flex-col items-end">
                                                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                                                    <CheckCircle2 size={12} className="text-emerald-400" /> Lido
                                                  </span>
                                                  {detail.read_at && (
                                                    <span className="text-[8px] font-bold text-gray-500 mt-1">
                                                      {new Date(detail.read_at).toLocaleString('pt-BR')}
                                                    </span>
                                                  )}
                                                </div>
                                              ) : (
                                                <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5 bg-zinc-800/80 px-2.5 py-1 rounded-full border border-white/5">
                                                  <Clock size={12} className="text-gray-500" /> Não Lido
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </>
                              );
                            })()}

                            {/* Modal Footer */}
                            <div className="p-6 bg-black/60 border-t border-white/5">
                              <button 
                                onClick={() => setSelectedBroadcast(null)}
                                className="w-full py-4 bg-zinc-800 hover:bg-zinc-700 text-white font-black rounded-xl transition-all uppercase text-xs tracking-widest"
                              >
                                Fechar
                              </button>
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {activeTab === 'testimonials' && (
                  <div className="max-w-6xl space-y-8 pb-20">
                    <AdminTestimonials 
                      onTestimonialCountChange={(count) => setUnreadTestimonialsCount(count)} 
                    />
                  </div>
                )}

                {activeTab === 'ai_content' && (
                  <div className="max-w-6xl space-y-8 pb-20">
                    <AdminAiContentCreator 
                      courses={courses} 
                      user={user}
                      onNavigateToTab={(tab) => {
                        setActiveTab(tab as any);
                        setIsMobileMenuOpen(false);
                      }} 
                    />
                  </div>
                )}

                {activeTab === 'languages' && (
                  <div className="space-y-8 pb-20">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                      <div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Idiomas e Textos</h3>
                        <p className="text-sm text-gray-500">Configure os padrões de linguagem ou edite textos individualmente.</p>
                      </div>
                    </div>

                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                          <Languages size={20} />
                        </div>
                        <h4 className="font-bold text-white">Padrões de Linguagem</h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                          { id: 'pt', name: 'Português', icon: '🇧🇷' },
                          { id: 'en', name: 'English', icon: '🇺🇸' },
                          { id: 'es', name: 'Español', icon: '🇪🇸' }
                        ].map((lang) => (
                          <button
                            key={lang.id}
                            onClick={async () => {
                              setConfirmationModal({
                                isOpen: true,
                                title: `Mudar para ${lang.name}`,
                                message: `Tem certeza que deseja mudar todos os textos para o padrão em ${lang.name}? Isso substituirá suas edições atuais em textos.`,
                                type: 'info',
                                confirmText: 'Confirmar',
                                onConfirm: async () => {
                                  const newTexts = { 
                                    ...(settings.custom_texts || {}), 
                                    ...languagePresets[lang.id],
                                    'app.language': lang.id 
                                  };
                                  await updateSettings({ custom_texts: newTexts });
                                  setDraftCustomTexts(newTexts);
                                  toast.success(`Textos alterados para ${lang.name}!`);
                                }
                              });
                            }}
                            className="p-6 bg-black/40 border border-white/10 rounded-2xl flex flex-col items-center gap-3 hover:border-blue-500 hover:bg-blue-500/5 transition-all group"
                          >
                            <span className="text-4xl">{lang.icon}</span>
                            <span className="text-sm font-black text-white uppercase tracking-widest">{lang.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-600/20 rounded-lg text-purple-500">
                            <Type size={20} />
                          </div>
                          <h4 className="font-bold text-white">Editor de Textos</h4>
                        </div>
                        <button 
                          onClick={async () => {
                            setIsSavingPages(true);
                            await updateSettings({ custom_texts: draftCustomTexts });
                            setIsSavingPages(false);
                            toast.success('Todos os textos salvos!');
                          }}
                          disabled={isSavingPages}
                          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-xl font-bold transition-all"
                        >
                          {isSavingPages ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                          Salvar Tudo
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Object.keys(languagePresets.pt).map((key) => (
                           <div key={key} className="space-y-2 bg-black/20 p-4 rounded-xl border border-white/5">
                               <div className="flex flex-col space-y-1 mb-1">
                                 <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{key}</label>
                                 <span className="text-[9px] font-medium text-blue-500/80 leading-tight">Padrão: {languagePresets.pt[key]}</span>
                               </div>
                             <textarea 
                               value={draftCustomTexts[key] || settings.custom_texts?.[key] || ''}
                               onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [key]: e.target.value })}
                               className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none min-h-[60px] custom-scrollbar"
                               placeholder={languagePresets.pt[key]}
                             />
                           </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'central_produtos' && (
                  <div className="max-w-6xl space-y-8 pb-20">
                    {/* Header Banner */}
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 bg-zinc-900/80 border border-amber-500/20 p-8 rounded-3xl backdrop-blur-xl relative overflow-hidden">
                      <div className="space-y-2 z-10 max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-400 text-xs font-black uppercase tracking-widest">
                          <Store size={14} /> Arquitetura Centralizada de Vendas
                        </div>
                        <h3 className="text-3xl font-black text-white uppercase tracking-tighter">Central de Produtos & Webhook</h3>
                        <p className="text-sm text-gray-400 leading-relaxed">
                          Cadastre e gerencie todos os IDs de produtos da Hotmart em um único local. A automação via Webhook Edge Function consulta exclusivamente este catálogo para criar/liberar/pausar acessos de forma dinâmica.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 z-10">
                        <button
                          onClick={handleSyncProductsMigration}
                          disabled={isSyncingProducts}
                          className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-500/30 px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg"
                        >
                          {isSyncingProducts ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                          Sincronizar Existentes
                        </button>
                        <button
                          onClick={() => {
                            setEditingProduct(null);
                            setProductForm({
                              id: '',
                              hotmart_product_id: '',
                              name: '',
                              product_type: 'main_product',
                              internal_target_id: '',
                              checkout_url: '',
                              is_active: true,
                              description: ''
                            });
                            setShowProductModal(true);
                          }}
                          className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-black px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-xl hover:scale-105"
                        >
                          <Plus size={18} /> Novo Produto Mapeado
                        </button>
                      </div>
                    </div>

                    {/* Mapped Products Grid */}
                    <div className="bg-zinc-900/50 rounded-3xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-black text-white text-lg uppercase tracking-tight">Catálogo de Produtos Mapeados ({mappedProducts.length})</h4>
                          <p className="text-xs text-gray-400">Produtos que a Hotmart pode enviar via webhook para liberação.</p>
                        </div>
                        <button
                          onClick={() => fetchCentralProducts(true)}
                          disabled={isSyncingProducts}
                          className="p-2.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-amber-400 rounded-xl transition-all border border-white/10 flex items-center gap-2 text-xs font-bold"
                          title="Atualizar lista"
                        >
                          <RefreshCw size={16} className={isSyncingProducts ? "animate-spin text-amber-400" : ""} />
                          <span>Atualizar</span>
                        </button>
                      </div>

                      {mappedProducts.length === 0 ? (
                        <div className="text-center py-12 border border-dashed border-white/10 rounded-2xl bg-black/20 space-y-4">
                          <Store size={40} className="mx-auto text-amber-400/50" />
                          <div className="space-y-1">
                            <p className="text-white font-bold text-sm">Nenhum produto cadastrado na Central</p>
                            <p className="text-xs text-gray-500 max-w-md mx-auto">
                              Clique em "Sincronizar Existentes" para migrar automaticamente os IDs de cursos e pacotes ou cadastre manualmente.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {mappedProducts.map((prod) => {
                            const isMissingId = !prod.hotmart_product_id || 
                                                prod.hotmart_product_id.trim() === '' || 
                                                prod.hotmart_product_id.trim() === 'HOTMART_PRODUTO_PRINCIPAL';
                            return (
                              <div
                                key={prod.id}
                                className={`rounded-2xl p-6 space-y-4 transition-all flex flex-col justify-between ${
                                  isMissingId
                                    ? 'bg-red-950/20 border-2 border-red-500/80 shadow-lg shadow-red-500/25 hover:border-red-400'
                                    : 'bg-black/60 border border-white/10 hover:border-amber-500/40'
                                }`}
                              >
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border ${
                                      prod.product_type === 'main_product' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                                      prod.product_type === 'ai_subscription' ? 'bg-pink-500/10 text-pink-400 border-pink-500/30' :
                                      prod.product_type === 'package' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' :
                                      'bg-blue-500/10 text-blue-400 border-blue-500/30'
                                    }`}>
                                      {prod.product_type === 'main_product' ? 'PRODUTO PRINCIPAL' :
                                       prod.product_type === 'ai_subscription' ? 'ASSINATURA IA EXPERT' :
                                       prod.product_type === 'package' ? 'PACOTE' : 'CURSO'}
                                    </span>
                                  </div>
                                </div>

                                <div>
                                  {(() => {
                                    let resolvedName = prod.name;
                                    if (prod.product_type === 'course') {
                                      const matchingCourse = courses.find(c => c.id === prod.internal_target_id || (prod.hotmart_product_id && c.hotmart_product_id === prod.hotmart_product_id));
                                      if (matchingCourse?.title) resolvedName = matchingCourse.title;
                                    } else if (prod.product_type === 'package') {
                                      const matchingPkg = coursePackages.find(p => p.id === prod.internal_target_id || (prod.hotmart_product_id && p.hotmart_product_id === prod.hotmart_product_id));
                                      if (matchingPkg?.title) resolvedName = matchingPkg.title;
                                    }
                                    return <h5 className="font-black text-white text-base leading-snug">{resolvedName}</h5>;
                                  })()}
                                  <div className="flex flex-wrap items-center gap-2 mt-1">
                                    {prod.hotmart_product_id && prod.hotmart_product_id.trim() !== '' && prod.hotmart_product_id.trim() !== 'HOTMART_PRODUTO_PRINCIPAL' ? (
                                      <span className="text-xs font-mono text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                        ID Hotmart: {prod.hotmart_product_id}
                                      </span>
                                    ) : (
                                      <span className="text-xs font-bold text-red-300 bg-red-500/20 px-2.5 py-1 rounded-lg border border-red-500/50 flex items-center gap-1.5 animate-pulse shadow-sm shadow-red-500/20">
                                        <AlertTriangle size={13} className="text-red-400" />
                                        Cadastrar ID Hotmart (Pendente)
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {prod.description && (
                                  <p className="text-xs text-gray-400 line-clamp-2">{prod.description}</p>
                                )}

                                {prod.product_type === 'package' && (() => {
                                  const pkgData = coursePackages.find(p => p.id === prod.internal_target_id);
                                  const pkgCourseIds = (pkgData?.package_courses || []).map((pc: any) => pc.course_id);
                                  const pkgCourses = courses.filter(c => pkgCourseIds.includes(c.id));
                                  return (
                                    <div className="bg-purple-950/30 border border-purple-500/20 rounded-xl p-3 space-y-1.5">
                                      <div className="flex items-center justify-between text-[11px] font-bold text-purple-300">
                                        <span className="flex items-center gap-1.5"><Layers size={13} /> Cursos Inclusos:</span>
                                        <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 text-[10px] font-mono">{pkgCourses.length} curso(s)</span>
                                      </div>
                                      {pkgCourses.length > 0 ? (
                                        <div className="flex flex-wrap gap-1 mt-1 max-h-24 overflow-y-auto custom-scrollbar">
                                          {pkgCourses.map(c => (
                                            <span key={c.id} className="text-[10px] bg-white/5 border border-white/10 px-2 py-0.5 rounded text-gray-300 truncate max-w-full">
                                              • {c.title}
                                            </span>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-[10px] text-gray-500 italic">Nenhum curso associado a este pacote.</p>
                                      )}
                                    </div>
                                  );
                                })()}

                              <div className="pt-4 border-t border-white/5 flex items-center justify-between gap-3">
                                <button
                                  onClick={() => {
                                    setEditingProduct(prod);
                                    let resolvedName = prod.name || '';
                                    if (prod.product_type === 'course') {
                                      const matchingCourse = courses.find(c => c.id === prod.internal_target_id || (prod.hotmart_product_id && c.hotmart_product_id === prod.hotmart_product_id));
                                      if (matchingCourse?.title) resolvedName = matchingCourse.title;
                                    } else if (prod.product_type === 'package') {
                                      const matchingPkg = coursePackages.find(p => p.id === prod.internal_target_id || (prod.hotmart_product_id && p.hotmart_product_id === prod.hotmart_product_id));
                                      if (matchingPkg?.title) resolvedName = matchingPkg.title;
                                    }
                                    setProductForm({
                                      id: prod.id,
                                      hotmart_product_id: prod.hotmart_product_id || '',
                                      name: resolvedName,
                                      product_type: prod.product_type || 'main_product',
                                      internal_target_id: prod.internal_target_id || '',
                                      checkout_url: prod.checkout_url || '',
                                      is_active: true,
                                      description: prod.description || ''
                                    });
                                    setShowProductModal(true);
                                  }}
                                  className="flex-1 py-2 bg-white/5 hover:bg-white/10 text-white font-bold text-xs rounded-xl transition-all border border-white/10 flex items-center justify-center gap-1.5"
                                >
                                  <Edit3 size={14} /> Editar
                                </button>
                                {prod.product_type !== 'main_product' && (
                                  <button
                                    onClick={() => setDeletingProduct({ id: prod.id, name: prod.name })}
                                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition-all border border-red-500/20"
                                    title="Remover produto"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        </div>
                      )}
                    </div>

                    {/* Quick Webhook Info & Custom URL Box (Abaixo do Catálogo de Produtos) */}
                    <div className="bg-black/40 border border-white/10 rounded-3xl p-6 md:p-8 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-amber-500/10 rounded-2xl text-amber-400 border border-amber-500/20">
                            <Zap size={22} />
                          </div>
                          <div>
                            <h4 className="font-black text-white text-base uppercase tracking-wider">URL do Webhook da Hotmart (Supabase Edge Function)</h4>
                            <p className="text-xs text-gray-400">Configure e edite a URL do endpoint que recebe as notificações de vendas e cancelamentos da Hotmart.</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full self-start sm:self-center">
                          {settings?.custom_texts?.['hotmart.webhook_url'] ? 'URL Personalizada' : 'URL Padrão'}
                        </span>
                      </div>

                      <div className="space-y-5">
                        {/* URL Campo */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-gray-300">
                              URL do Endpoint do Webhook (Hotmart)
                            </label>
                            {settings?.custom_texts?.['hotmart.webhook_url'] && (
                              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                                URL Personalizada
                              </span>
                            )}
                          </div>
                          
                          <div className="relative">
                            <input
                              type="text"
                              value={customWebhookInput}
                              onChange={(e) => setCustomWebhookInput(e.target.value)}
                              placeholder="Ex: https://fhnmpltilhongdofnzbj.supabase.co/functions/v1/hotmart-webhook"
                              className="w-full bg-black/90 border border-white/15 rounded-2xl px-4 py-3.5 text-xs text-amber-300 font-mono focus:border-amber-500 outline-none pr-10 shadow-inner"
                            />
                            {customWebhookInput && (
                              <button
                                onClick={() => setCustomWebhookInput('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white p-1"
                                title="Limpar campo"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Token Hottok Campo */}
                        <div className="space-y-2 pt-3 border-t border-white/10">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-gray-300 flex items-center gap-2">
                              <Lock size={14} className="text-amber-400" />
                              <span>Token Hottok de Segurança da Hotmart</span>
                              <span className="text-[10px] text-gray-400 font-normal hidden sm:inline">(Hotmart -&gt; Ferramentas -&gt; Webhook)</span>
                            </label>
                            {settings?.custom_texts?.['hotmart.webhook_token'] && (
                              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                                <ShieldCheck size={12} /> Token Salvo
                              </span>
                            )}
                          </div>
                          
                          <div className="relative">
                            <input
                              type={showWebhookToken ? 'text' : 'password'}
                              value={customWebhookTokenInput}
                              onChange={(e) => setCustomWebhookTokenInput(e.target.value)}
                              placeholder="Ex: QH9u3LRfb0nqliIJmAtPfHiNB0ftku560d3b84-5836-4f25-bf1c-acf98f6d1b8a"
                              className="w-full bg-black/90 border border-white/15 rounded-2xl px-4 py-3 text-xs text-amber-300 font-mono focus:border-amber-500 outline-none pr-12 shadow-inner"
                            />
                            <button
                              type="button"
                              onClick={() => setShowWebhookToken(!showWebhookToken)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-400 transition-colors p-1"
                              title={showWebhookToken ? "Ocultar Token" : "Mostrar Token"}
                            >
                              {showWebhookToken ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                          </div>

                          <div className="bg-black/50 border border-amber-500/20 rounded-xl p-3 text-[11px] text-gray-300 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-amber-400">
                              <ShieldCheck size={14} />
                              <span>Segurança & Melhores Práticas (Zero Trust):</span>
                            </div>
                            <p className="text-gray-400 leading-relaxed">
                              • Este token é o segredo compartilhado que impede requisições não autorizadas à sua Edge Function.<br />
                              • Em produção, mantenha a chave no Supabase em <b>Edge Functions -&gt; Secrets -&gt; HOTMART_WEBHOOK_TOKEN</b>.<br />
                              • Ao simular aqui no painel, a requisição é autenticada com segurança via servidor Node.js backend.
                            </p>
                          </div>
                        </div>

                        {/* Botões de Ação posicionados ABAIXO da linha do Token */}
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                          <button
                            onClick={handleSaveWebhookUrl}
                            disabled={isSavingWebhookUrl}
                            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-wider px-6 py-3.5 rounded-2xl transition-all shadow-lg disabled:opacity-50"
                            title="Salvar URL e Token no banco de dados"
                          >
                            {isSavingWebhookUrl ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                            <span>Salvar URL e Token</span>
                          </button>

                          <button
                            onClick={handleTestWebhookUrl}
                            disabled={isTestingWebhookUrl}
                            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-500/30 font-bold text-xs uppercase tracking-wider px-5 py-3.5 rounded-2xl transition-all shadow-md disabled:opacity-50"
                            title="Testar requisição GET nesta URL"
                          >
                            {isTestingWebhookUrl ? <Loader2 className="animate-spin text-amber-400" size={16} /> : <Globe size={16} />}
                            <span>Testar Conexão</span>
                          </button>
                        </div>

                        {/* Rodapé Informativo: Exemplos */}
                        <div className="space-y-3 border-t border-white/10 pt-4 text-[11px] text-gray-400">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-emerald-400/90 font-medium">
                              ✓ Compatível com Sandbox e Produção v2.0.0 da Hotmart
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            <div className="bg-black/50 p-3 rounded-xl border border-white/10 text-gray-400 space-y-1">
                              <span className="text-amber-400 font-bold block text-xs">Exemplo do Formato da URL:</span>
                              <code className="text-gray-300 font-mono text-[10px] break-all block bg-black/60 p-1.5 rounded border border-white/5">
                                https://fhnmpltilhongdofnzbj.supabase.co/functions/v1/hotmart-webhook
                              </code>
                            </div>
                            <div className="bg-black/50 p-3 rounded-xl border border-white/10 text-gray-400 space-y-1">
                              <span className="text-amber-400 font-bold block text-xs">Exemplo do Token Hottok:</span>
                              <code className="text-gray-300 font-mono text-[10px] break-all block bg-black/60 p-1.5 rounded border border-white/5">
                                QH9u3LRfb0nqliIJmAtPfHiNB0ftku560d3b84-5836-4f25-bf1c-acf98f6d1b8a
                              </code>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Live Webhook Tester Section */}
                    <div className="bg-zinc-900/50 rounded-3xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                          <Bot size={20} />
                        </div>
                        <div>
                          <h4 className="font-black text-white text-lg uppercase tracking-tight">Simulador de Webhook Live</h4>
                          <p className="text-xs text-gray-400">Teste o envio de compras ou cancelamentos em tempo real sem afetar a Hotmart.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-400">E-mail do Aluno / Comprador</label>
                          <input
                            type="email"
                            value={simTestEmail}
                            onChange={(e) => setSimTestEmail(e.target.value)}
                            placeholder="aluno.teste@email.com"
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-400">Produto a Simular</label>
                          <select
                            value={simTestProductId}
                            onChange={(e) => setSimTestProductId(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                          >
                            <option value="">-- Produto Principal --</option>
                            {mappedProducts.map(p => (
                              <option key={p.id} value={p.hotmart_product_id}>
                                {p.name} (ID: {p.hotmart_product_id})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-400">Tipo de Evento</label>
                          <select
                            value={simTestEvent}
                            onChange={(e) => setSimTestEvent(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                          >
                            <option value="PURCHASE_APPROVED">PURCHASE_APPROVED (Compra Aprovada)</option>
                            <option value="PURCHASE_COMPLETE">PURCHASE_COMPLETE (Compra Completa)</option>
                            <option value="PURCHASE_CANCELED">PURCHASE_CANCELED (Compra Cancelada)</option>
                            <option value="PURCHASE_REFUNDED">PURCHASE_REFUNDED (Reembolso)</option>
                            <option value="PURCHASE_PROTEST">PURCHASE_PROTEST (Protesto / Disputa)</option>
                            <option value="SUBSCRIPTION_CANCELLATION">SUBSCRIPTION_CANCELLATION (Cancelamento de Assinatura)</option>
                            <option value="PURCHASE_CHARGEBACK">PURCHASE_CHARGEBACK (Chargeback)</option>
                            <option value="SUBSCRIPTION_INACTIVE">SUBSCRIPTION_INACTIVE (Assinatura Inativa)</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          onClick={handleSimulateWebhook}
                          disabled={simulatingWebhook}
                          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all"
                        >
                          {simulatingWebhook ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                          Executar Simulação
                        </button>
                      </div>

                      {simResult && (
                        <div className="bg-black/90 border border-white/10 rounded-2xl p-5 space-y-4 font-mono text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-white font-bold uppercase tracking-widest text-xs">Resultado do Disparo HTTP:</span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border uppercase tracking-wider ${
                                simResult.success || simResult.http_status === 200
                                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                  : simResult.http_status === 401
                                  ? 'bg-red-500/20 text-red-400 border-red-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                              }`}>
                                HTTP {simResult.http_status || (simResult.success ? 200 : 500)} {simResult.success ? 'OK' : 'ERRO'}
                              </span>
                            </div>

                            {simResult.simulated_via && (
                              <span className="text-[10px] bg-zinc-800 text-gray-300 px-2.5 py-1 rounded-lg border border-white/10 font-bold">
                                Endpoint: {simResult.simulated_via === 'edge_function_url' ? simResult.target_url : 'Handler Interno de Fallback'}
                              </span>
                            )}
                          </div>

                          {simResult.http_status === 401 && (
                            <div className="bg-red-950/50 border border-red-500/40 rounded-xl p-4 space-y-2 text-xs text-red-200">
                              <div className="flex items-center gap-2 font-bold text-red-400">
                                <AlertTriangle size={16} />
                                <span>Aviso de Autenticação Hottok (HTTP 401)</span>
                              </div>
                              <p className="text-[11px] leading-relaxed text-red-300">
                                A Edge Function do Supabase recusou a requisição porque o token <code className="bg-black/60 px-1 py-0.5 rounded text-amber-300">hottok</code> enviado na simulação ({simResult.sent_hottok || 'SIMULATION_TOKEN'}) não confere com o segredo <code className="bg-black/60 px-1 py-0.5 rounded text-amber-300">HOTMART_WEBHOOK_TOKEN</code> configurado na Edge Function do Supabase.
                              </p>
                              <div className="text-[11px] font-sans bg-black/40 p-2.5 rounded-lg border border-red-500/20 space-y-1">
                                <span className="font-bold text-white">Como resolver em 1 passo:</span>
                                <p>1. Copie o token Hottok exato da Hotmart e cole no campo <b>"Token Hottok de Segurança da Hotmart"</b> acima e clique em <b>"Salvar URL e Token"</b>.</p>
                                <p>2. No painel do Supabase -&gt; Edge Functions -&gt; Secrets, adicione a variável <code className="text-amber-300 font-mono">HOTMART_WEBHOOK_TOKEN</code> com esse mesmo valor.</p>
                              </div>
                            </div>
                          )}

                          {/* Erro de coluna status na tabela purchases */}
                          {(!simResult.success || (simResult.http_status && simResult.http_status >= 400)) && (simResult.is_purchases_schema_error || String(simResult.result?.details || '').includes("column of 'purchases'") || (String(simResult.result?.details || '').includes("purchases") && String(simResult.result?.details || '').includes("status"))) && (
                            <div className="bg-amber-950/40 border border-amber-500/50 rounded-2xl p-5 space-y-3 text-xs text-amber-200">
                              <div className="flex items-center gap-2 font-bold text-amber-400 text-sm">
                                <AlertTriangle size={18} />
                                <span>Ação Necessária no Supabase: Coluna 'status' ausente na tabela 'purchases'</span>
                              </div>
                              <p className="text-[11px] leading-relaxed text-gray-300">
                                O Supabase retornou o erro <code className="bg-black/60 px-1 py-0.5 rounded text-amber-300 font-mono">PGRST204: Could not find the 'status' column of 'purchases' in the schema cache</code>. A tabela <code className="bg-black/60 px-1 py-0.5 rounded text-amber-300 font-mono">purchases</code> no seu banco de dados precisa ter a coluna <code className="bg-black/60 px-1 py-0.5 rounded text-amber-300 font-mono">status</code> para registrar as compras aprovadas.
                              </p>
                              <div className="bg-black/70 border border-amber-500/30 rounded-xl p-3.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-amber-300">Execute este comando no SQL Editor do Supabase:</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText("ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved';");
                                      toast.success("Comando SQL copiado com sucesso!");
                                    }}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-black font-black text-[11px] rounded-lg transition-all"
                                  >
                                    <Copy size={12} /> Copiar SQL
                                  </button>
                                </div>
                                <code className="text-emerald-400 font-mono text-xs block select-all p-2 bg-black/60 rounded border border-white/5">
                                  ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved';
                                </code>
                              </div>
                              <div className="text-[11px] text-gray-400 font-sans space-y-1 bg-black/30 p-3 rounded-xl border border-white/5">
                                <p className="font-bold text-white">Como aplicar a correção em 30 segundos:</p>
                                <p>1. Acesse o painel do Supabase do seu projeto &gt; <b>SQL Editor</b>.</p>
                                <p>2. Cole o comando <code className="text-amber-300 font-mono">ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'approved';</code>.</p>
                                <p>3. Clique no botão <b>RUN</b>. Em seguida, clique novamente em <b>Executar Simulação</b> aqui no painel.</p>
                              </div>
                            </div>
                          )}

                          {(!simResult.success || (simResult.http_status && simResult.http_status >= 400)) && simResult.http_status !== 401 && !simResult.is_purchases_schema_error && !String(simResult.result?.details || '').includes("column of 'purchases'") && !(String(simResult.result?.details || '').includes("purchases") && String(simResult.result?.details || '').includes("status")) && (
                            <div className="bg-red-950/50 border border-red-500/40 rounded-xl p-4 space-y-2 text-xs text-red-200">
                              <div className="flex items-center gap-2 font-bold text-red-400">
                                <AlertTriangle size={16} />
                                <span>{simResult.error || simResult.result?.error || 'Falha ao processar simulação do webhook'}</span>
                              </div>
                              {simResult.result?.details && (
                                <p className="text-[11px] leading-relaxed text-red-300 font-mono bg-black/40 p-2.5 rounded-lg border border-red-500/20">
                                  {simResult.result.details}
                                </p>
                              )}
                              <div className="text-[11px] font-sans bg-black/40 p-2.5 rounded-lg border border-red-500/20 space-y-1">
                                <span className="font-bold text-amber-300">Ação Recomendada:</span>
                                <p>• Verifique a "URL do Endpoint do Webhook (Hotmart)" configurada.</p>
                                <p>• Certifique-se de que a Edge Function do Supabase foi implantada e possui as variáveis de ambiente necessárias configuradas.</p>
                              </div>
                            </div>
                          )}

                          {simResult.sent_payload && (
                            <div className="space-y-1">
                              <span className="text-amber-400 font-bold text-[10px] uppercase tracking-wider">Payload POST Enviado (Formato Hotmart v2.0.0):</span>
                              <pre className="text-gray-300 bg-black/60 p-3 rounded-xl border border-white/5 overflow-x-auto whitespace-pre-wrap max-h-48 custom-scrollbar">
                                {JSON.stringify(simResult.sent_payload, null, 2)}
                              </pre>
                            </div>
                          )}

                          <div className="space-y-1">
                            <span className="text-emerald-400 font-bold text-[10px] uppercase tracking-wider">Resposta do Servidor (Body):</span>
                            <pre className="text-gray-300 bg-black/60 p-3 rounded-xl border border-white/5 overflow-x-auto whitespace-pre-wrap max-h-48 custom-scrollbar">
                              {JSON.stringify(simResult.result || simResult, null, 2)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Webhook Events Audit Log */}
                    <div className="bg-zinc-900/50 rounded-3xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-black text-white text-lg uppercase tracking-tight">Logs de Eventos Recebidos ({webhookLogs.length})</h4>
                          <p className="text-xs text-gray-400">Histórico detalhado para auditoria e controle de idempotência.</p>
                        </div>
                        <button
                          onClick={() => fetchCentralProducts(true)}
                          disabled={isSyncingProducts}
                          className="p-2.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-amber-400 rounded-xl transition-all border border-white/10 flex items-center gap-2 text-xs font-bold"
                          title="Atualizar logs"
                        >
                          <RefreshCw size={16} className={isSyncingProducts ? "animate-spin text-amber-400" : ""} />
                          <span>Atualizar</span>
                        </button>
                      </div>

                      {webhookLogs.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-8 border border-white/5 rounded-2xl">
                          Nenhum log de webhook registrado até o momento.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs text-gray-300">
                            <thead className="bg-black/60 text-gray-500 uppercase font-black text-[10px] tracking-widest">
                              <tr>
                                <th className="p-4">Data/Hora</th>
                                <th className="p-4">Comprador</th>
                                <th className="p-4">Evento</th>
                                <th className="p-4">ID Produto</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 text-right">Ação</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {webhookLogs.map((log) => (
                                <tr 
                                  key={log.id} 
                                  onClick={() => setSelectedWebhookLog(log)}
                                  className="hover:bg-white/5 transition-colors cursor-pointer group"
                                  title="Clique para ver o payload completo deste evento"
                                >
                                  <td className="p-4 font-mono text-gray-400">
                                    {new Date(log.processed_at || log.created_at).toLocaleString('pt-BR')}
                                  </td>
                                  <td className="p-4 font-bold text-white group-hover:text-amber-400 transition-colors">
                                    {log.buyer_email}
                                  </td>
                                  <td className="p-4">
                                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] border ${
                                      log.event.includes('APPROVED') || log.event.includes('COMPLETE') 
                                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                                        : log.event.includes('REFUND') || log.event.includes('CANCEL') || log.event.includes('CHARGEBACK') || log.event.includes('PROTEST') || log.event.includes('INACTIVE')
                                        ? 'bg-red-500/20 text-red-300 border-red-500/30' 
                                        : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                                    }`}>
                                      {log.event}
                                    </span>
                                  </td>
                                  <td className="p-4 font-mono text-amber-300">{log.hotmart_product_id || 'N/A'}</td>
                                  <td className="p-4">
                                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] border ${
                                      log.status === 'processed'
                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                                    }`}>
                                      {log.status}
                                    </span>
                                  </td>
                                  <td className="p-4 text-right">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedWebhookLog(log);
                                      }}
                                      className="px-3 py-1.5 bg-white/5 hover:bg-amber-500/20 text-gray-400 hover:text-amber-300 border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all"
                                    >
                                      Ver JSON
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Modal de Detalhes do Log do Webhook */}
                      {selectedWebhookLog && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
                          <div className="bg-zinc-900 border border-white/10 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
                            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-black/40">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${
                                    selectedWebhookLog.event.includes('APPROVED') || selectedWebhookLog.event.includes('COMPLETE')
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                      : 'bg-red-500/20 text-red-300 border-red-500/30'
                                  }`}>
                                    {selectedWebhookLog.event}
                                  </span>
                                  <span className="text-xs text-gray-400 font-mono">
                                    {new Date(selectedWebhookLog.processed_at || selectedWebhookLog.created_at).toLocaleString('pt-BR')}
                                  </span>
                                </div>
                                <h3 className="text-lg font-bold text-white">
                                  {selectedWebhookLog.buyer_email}
                                </h3>
                              </div>
                              <button
                                onClick={() => setSelectedWebhookLog(null)}
                                className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
                              >
                                <X size={20} />
                              </button>
                            </div>

                            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-black/50 p-4 rounded-2xl border border-white/5 text-xs">
                                <div>
                                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-bold">Transação</span>
                                  <span className="font-mono text-white font-bold">{selectedWebhookLog.transaction_id || 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-bold">ID Hotmart</span>
                                  <span className="font-mono text-amber-400 font-bold">{selectedWebhookLog.hotmart_product_id || 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-bold">Status</span>
                                  <span className="font-bold text-emerald-400 uppercase">{selectedWebhookLog.status}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-bold">Data Processamento</span>
                                  <span className="font-mono text-gray-300 text-[11px]">
                                    {new Date(selectedWebhookLog.processed_at).toLocaleTimeString('pt-BR')}
                                  </span>
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                                    Payload JSON Recebido da Hotmart
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(JSON.stringify(selectedWebhookLog.payload || {}, null, 2));
                                      toast.success('Payload JSON copiado para a área de transferência!');
                                    }}
                                    className="px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all"
                                  >
                                    <Copy size={12} /> Copiar JSON
                                  </button>
                                </div>
                                <pre className="bg-black/90 p-4 rounded-2xl border border-white/10 text-xs font-mono text-amber-300 overflow-x-auto whitespace-pre-wrap max-h-80 custom-scrollbar">
                                  {JSON.stringify(selectedWebhookLog.payload || {}, null, 2)}
                                </pre>
                              </div>
                            </div>

                            <div className="p-4 border-t border-white/10 bg-black/40 flex justify-end">
                              <button
                                onClick={() => setSelectedWebhookLog(null)}
                                className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                              >
                                Fechar
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'ai_expert' && (
                  <div className="max-w-5xl space-y-8 pb-20">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                          <Sparkles className="text-pink-500" size={28} /> IA Expert & Prompt
                        </h3>
                        <p className="text-sm text-gray-400 mt-1">
                          Configure a base de conhecimento, o contexto do sistema, a foto da especialista e todas as variáveis exibidas no chat da IA.
                        </p>
                      </div>

                      <button
                        onClick={async () => {
                          setIsSavingPages(true);
                          await updateSettings({ custom_texts: draftCustomTexts });
                          await refreshSettings();
                          setIsSavingPages(false);
                          toast.success('Configurações da IA salvas com sucesso!');
                        }}
                        disabled={isSavingPages}
                        className="flex items-center gap-2 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-pink-600/20 shrink-0"
                      >
                        {isSavingPages ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                        Salvar Alterações
                      </button>
                    </div>

                    {/* Section 0: Status Global da Função IA Expert */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-emerald-500/20 rounded-xl text-emerald-400 border border-emerald-500/30">
                            <Bot size={22} />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-base">Status da Função IA Expert</h4>
                            <p className="text-xs text-gray-500">Ative ou desative a função de IA Expert (Ask Victoria) para todas as alunas no app.</p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={(draftCustomTexts['ai_expert.enabled'] ?? settings.custom_texts?.['ai_expert.enabled']) !== 'false'}
                            onChange={(e) => setDraftCustomTexts({
                              ...draftCustomTexts,
                              'ai_expert.enabled': e.target.checked ? 'true' : 'false'
                            })}
                            className="sr-only peer"
                          />
                          <div className="w-12 h-6.5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                      </div>
                      <p className="text-xs text-gray-400">
                        {(draftCustomTexts['ai_expert.enabled'] ?? settings.custom_texts?.['ai_expert.enabled']) !== 'false' 
                          ? '✅ A aba e o botão "Ask Victoria" estão visíveis para as alunas.' 
                          : '🚫 A função está desativada e oculta em todo o aplicativo.'}
                      </p>
                    </div>

                    {/* Section 1: Perfil da Expert */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                        <div className="p-2.5 bg-pink-500/20 rounded-xl text-pink-400 border border-pink-500/30">
                          <UserIcon size={22} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base">Perfil e Identidade da Expert</h4>
                          <p className="text-xs text-gray-500">Altere o nome, cargo e foto de perfil exibidos para as alunas.</p>
                        </div>
                      </div>

                      <div className="space-y-2 pb-2">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Nome da Aba no Menu (Botão Clicável da Aluna)</label>
                        <input
                          type="text"
                          value={draftCustomTexts['ai_expert.tab_name'] ?? settings.custom_texts?.['ai_expert.tab_name'] ?? 'Ask Victoria'}
                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.tab_name': e.target.value })}
                          className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-pink-500 outline-none"
                          placeholder="Ex: Ask Victoria"
                        />
                        <p className="text-[11px] text-gray-500">Nome exibido no botão da barra de navegação inferior e cabeçalho para a aluna clicar (Padrão: Ask Victoria).</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Nome da Expert</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.name'] ?? settings.custom_texts?.['ai_expert.name'] ?? 'Victoria'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.name': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-pink-500 outline-none"
                            placeholder="Ex: Victoria"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Cargo / Subtítulo</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.subtitle'] ?? settings.custom_texts?.['ai_expert.subtitle'] ?? 'Psychologist & Relationship Expert'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.subtitle': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-pink-500 outline-none"
                            placeholder="Ex: Psychologist & Relationship Expert"
                          />
                        </div>
                      </div>

                      <div className="space-y-4 pt-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">
                            Foto de Perfil da Expert (Proporção 1:1)
                          </label>
                          <span className="text-[10px] font-bold text-pink-400 bg-pink-500/10 px-2.5 py-0.5 rounded-full border border-pink-500/20">
                            Proporção 1:1 Quadrada (Avatar)
                          </span>
                        </div>

                        {/* Hidden file input */}
                        <input
                          type="file"
                          ref={expertAvatarInputRef}
                          accept="image/*"
                          className="hidden"
                          onChange={handleExpertAvatarFileChange}
                        />

                        <div className="flex flex-col sm:flex-row items-center gap-6 bg-black/40 p-5 rounded-2xl border border-white/10">
                          {/* Avatar preview & dropzone */}
                          <div 
                            onDragOver={(e) => { e.preventDefault(); setIsDraggingExpertAvatar(true); }}
                            onDragLeave={() => setIsDraggingExpertAvatar(false)}
                            onDrop={(e) => {
                              setIsDraggingExpertAvatar(false);
                              handleExpertAvatarFileChange(e);
                            }}
                            onClick={() => expertAvatarInputRef.current?.click()}
                            className={`relative w-24 h-24 rounded-3xl overflow-hidden bg-black border-2 border-dashed cursor-pointer group shrink-0 shadow-xl transition-all ${
                              isDraggingExpertAvatar 
                                ? 'border-pink-500 bg-pink-500/20 scale-105' 
                                : 'border-pink-500/40 hover:border-pink-400'
                            }`}
                            title="Clique para fazer upload ou arraste uma foto"
                          >
                            <img
                              src={draftCustomTexts['ai_expert.avatar_url']?.trim() || settings.custom_texts?.['ai_expert.avatar_url']?.trim() || 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp'}
                              alt="Preview da Expert"
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp';
                              }}
                            />
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 transition-opacity p-1 backdrop-blur-xs text-white">
                              <Upload size={16} className="text-pink-400" />
                              <span className="text-[8px] font-black uppercase tracking-wider text-center">Trocar Foto</span>
                            </div>
                          </div>

                          {/* Action Buttons & Direct URL */}
                          <div className="flex-1 w-full space-y-3">
                            <div className="flex flex-wrap gap-2.5">
                              <button
                                type="button"
                                onClick={() => expertAvatarInputRef.current?.click()}
                                className="px-4 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-pink-900/30 active:scale-95 transition-all cursor-pointer"
                              >
                                <Upload size={14} /> Fazer Upload da Foto (1:1)
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setExpertCropperCustomSrc(null);
                                  setExpertCropperOpen(true);
                                }}
                                className="px-3.5 py-2.5 bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                                title="Ajustar enquadramento e zoom"
                              >
                                <ImageIcon size={14} className="text-pink-400" /> Ajustar / Recortar
                              </button>

                              <button
                                type="button"
                                onClick={handleRandomExpertPortrait}
                                className="px-3.5 py-2.5 bg-gradient-to-r from-purple-500/10 to-pink-500/10 hover:from-purple-500/20 hover:to-pink-500/20 text-pink-300 border border-pink-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                                title="Gerar foto feminina aleatória de randomuser.me"
                              >
                                <Sparkles size={14} className="text-pink-400" /> Foto Aleatória (Women)
                              </button>

                              {(draftCustomTexts['ai_expert.avatar_url'] || settings.custom_texts?.['ai_expert.avatar_url']) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraftCustomTexts(prev => ({ ...prev, 'ai_expert.avatar_url': 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp' }));
                                    toast.success('Foto padrão restaurada! Salve as alterações.');
                                  }}
                                  className="px-3 py-2.5 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 rounded-xl text-xs font-medium transition-all cursor-pointer"
                                  title="Restaurar foto padrão"
                                >
                                  Restaurar Padrão
                                </button>
                              )}
                            </div>

                            <div className="space-y-1">
                              <input
                                type="text"
                                value={draftCustomTexts['ai_expert.avatar_url'] ?? settings.custom_texts?.['ai_expert.avatar_url'] ?? 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.avatar_url': e.target.value })}
                                className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs font-mono focus:border-pink-500 outline-none"
                                placeholder="https://sua-imagem.com/foto-expert.png ou selecione acima..."
                              />
                              <p className="text-[10px] text-gray-500">Faça upload do computador/celular, gere uma foto aleatória ou cole um link de imagem (JPG, PNG ou WebP).</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Contexto & Base de Conhecimento Grande */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                        <div className="p-2.5 bg-blue-500/20 rounded-xl text-blue-400 border border-blue-500/30">
                          <Sparkles size={22} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base">Contexto Grande & Base de Conhecimento da IA (System Prompt)</h4>
                          <p className="text-xs text-gray-500">
                            Insira o contexto detalhado, diretrizes de atendimento psicológico, tom de voz, regras e metodologia. A IA seguirá este guia estritamente durante os atendimentos.
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <textarea
                          rows={16}
                          value={draftCustomTexts['ai_expert.system_prompt'] ?? settings.custom_texts?.['ai_expert.system_prompt'] ?? ''}
                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.system_prompt': e.target.value })}
                          className="w-full bg-black border border-white/10 rounded-2xl p-5 text-white text-xs md:text-sm font-mono leading-relaxed focus:border-pink-500 outline-none custom-scrollbar"
                          placeholder={`You are Victoria, a highly empathetic, wise, and supportive relationship expert and psychologist...\n\nCONSULTATION GUIDELINES:\n1. Maintain a warm, encouraging, safe, and empathetic tone in American English.\n2. Ask insightful questions to help the user reflect and gain clarity...\n3. Methodology: Focus on healthy communication, emotional intelligence, and practical next steps.`}
                        />
                        <p className="text-[11px] text-gray-500 italic">
                          💡 Note: If left blank, the AI Expert uses the built-in American English relationship coaching guidelines.
                        </p>
                      </div>
                    </div>

                    {/* Section 3: Mensagens & Digitando */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                        <div className="p-2.5 bg-purple-500/20 rounded-xl text-purple-400 border border-purple-500/30">
                          <MessageSquare size={22} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base">Mensagem de Boas-Vindas e Digitando</h4>
                          <p className="text-xs text-gray-500">Edite os textos do indicador de digitação e mensagens de boas-vindas exibidas no chat.</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Texto de Digitando</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.typing_indicator'] ?? settings.custom_texts?.['ai_expert.typing_indicator'] ?? `${draftCustomTexts['ai_expert.name'] ?? settings.custom_texts?.['ai_expert.name'] ?? 'Victoria'} is typing...`}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.typing_indicator': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-pink-500 outline-none"
                            placeholder="Ex: Victoria is typing..."
                          />
                          <p className="text-[11px] text-gray-500">Aparece enquanto a IA está gerando a resposta.</p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Texto do Campo de Digitar (Placeholder)</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.input_placeholder'] ?? settings.custom_texts?.['ai_expert.input_placeholder'] ?? `Ask ${draftCustomTexts['ai_expert.name'] ?? settings.custom_texts?.['ai_expert.name'] ?? 'Victoria'}...`}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.input_placeholder': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-pink-500 outline-none"
                            placeholder="Ex: Ask Victoria..."
                          />
                          <p className="text-[11px] text-gray-500">Texto exibido na caixa de digitação antes de digitar a pergunta.</p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Mensagem Inicial de Boas-Vindas</label>
                          <textarea
                            rows={5}
                            value={draftCustomTexts['ai_expert.welcome_message'] ?? settings.custom_texts?.['ai_expert.welcome_message'] ?? ''}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.welcome_message': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl p-4 text-white text-sm focus:border-pink-500 outline-none"
                            placeholder={`Hello, {name}! ❤️ I’m Victoria Hayes, your Relationship Expert.\n\nWhatever is happening between you and him, you don’t have to figure it out alone.\n\nTell me what’s going on — what he said, what he did, how things have changed, or what you’re hoping will happen.\n\nI’m here to help with whatever you need, and together, we’ll figure out what’s happening and what to do next. 💕`}
                          />
                        </div>

                        {/* Quick Prompts Section with Toggle */}
                        <div className="space-y-3 pt-4 border-t border-white/10">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">Sugestões de Perguntas Rápidas</label>
                              <p className="text-xs text-gray-500">Por padrão vem desabilitado. Se ativado, exibe botões com sugestões para a aluna no início do chat.</p>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={(draftCustomTexts['ai_expert.enable_quick_prompts'] ?? settings.custom_texts?.['ai_expert.enable_quick_prompts']) === 'true'}
                                onChange={(e) => setDraftCustomTexts({
                                  ...draftCustomTexts,
                                  'ai_expert.enable_quick_prompts': e.target.checked ? 'true' : 'false'
                                })}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                            </label>
                          </div>

                          {(draftCustomTexts['ai_expert.enable_quick_prompts'] ?? settings.custom_texts?.['ai_expert.enable_quick_prompts']) === 'true' && (
                            <div className="space-y-2 pt-2">
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Lista de Perguntas Rápidas (Uma por linha)</label>
                              <textarea
                                rows={4}
                                value={draftCustomTexts['ai_expert.quick_prompts'] ?? settings.custom_texts?.['ai_expert.quick_prompts'] ?? ''}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.quick_prompts': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-2xl p-4 text-white text-sm focus:border-pink-500 outline-none"
                                placeholder={`How to improve communication with my partner?\nWays to rebuild trust after a disagreement\nHow to set healthy emotional boundaries`}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Section 4: Tempo de Resposta e Ritmo Humano */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-amber-500/20 rounded-xl text-amber-400 border border-amber-500/30">
                            <Clock size={22} />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-base">Tempo de Resposta & Ritmo de Digitação Humana</h4>
                            <p className="text-xs text-gray-500">Configure o tempo que a IA leva para responder de acordo com o tamanho da resposta, ou ative a resposta imediata.</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setDraftCustomTexts({
                              ...draftCustomTexts,
                              'ai_expert.typing_speed_short': '9',
                              'ai_expert.typing_speed_medium': '16',
                              'ai_expert.typing_speed_long': '30',
                              'ai_expert.fast_response_mode': 'false',
                            });
                            toast.success('Padrões restaurados (9s, 16s, 30s)! Clique em Salvar Alterações.');
                          }}
                          className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer self-start sm:self-auto"
                          title="Restaurar Tempos Padrão"
                        >
                          <RotateCcw size={14} />
                          <span>Restaurar Padrões</span>
                        </button>
                      </div>

                      {/* Checkbox: Responder o mais rápido possível */}
                      <div className="flex items-center justify-between gap-4 p-4 sm:p-5 bg-gradient-to-r from-amber-500/10 via-black/40 to-black/40 rounded-2xl border border-amber-500/20">
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-amber-500/20 rounded-lg text-amber-400 shrink-0 mt-0.5">
                            <Zap size={18} />
                          </div>
                          <div>
                            <label className="text-sm font-bold text-white block cursor-pointer">
                              Responder o mais rápido possível (Modo Instantâneo)
                            </label>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Ao marcar esta opção, a IA responde imediatamente assim que o texto for gerado, sem simular o tempo de digitação humana.
                            </p>
                            <span className="inline-block mt-2 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/5 text-amber-300 border border-amber-500/20">
                              {(draftCustomTexts['ai_expert.fast_response_mode'] ?? settings.custom_texts?.['ai_expert.fast_response_mode']) === 'true'
                                ? '⚡ Modo Rápido Ativo (Entrega Imediata)'
                                : '🕒 Simulação Humana Ativa (Respeita os segundos abaixo)'}
                            </span>
                          </div>
                        </div>

                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={(draftCustomTexts['ai_expert.fast_response_mode'] ?? settings.custom_texts?.['ai_expert.fast_response_mode']) === 'true'}
                            onChange={(e) => setDraftCustomTexts({
                              ...draftCustomTexts,
                              'ai_expert.fast_response_mode': e.target.checked ? 'true' : 'false'
                            })}
                            className="sr-only peer"
                          />
                          <div className="w-12 h-6.5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                        </label>
                      </div>

                      {/* Configuração dos Tempos por Extensão de Resposta */}
                      <div className={`space-y-4 transition-opacity duration-200 ${(draftCustomTexts['ai_expert.fast_response_mode'] ?? settings.custom_texts?.['ai_expert.fast_response_mode']) === 'true' ? 'opacity-50 pointer-events-none' : ''}`}>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                          {/* Respostas Curtas */}
                          <div className="p-4 bg-black/40 rounded-2xl border border-white/10 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-black text-gray-300 uppercase tracking-wider block">
                                Respostas Curtas
                              </label>
                              <span className="text-[10px] text-pink-400 font-semibold bg-pink-500/10 px-2 py-0.5 rounded-full border border-pink-500/20">
                                ~250 caracteres
                              </span>
                            </div>
                            <div className="relative">
                              <input
                                type="number"
                                min={1}
                                max={120}
                                value={draftCustomTexts['ai_expert.typing_speed_short'] ?? settings.custom_texts?.['ai_expert.typing_speed_short'] ?? '9'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.typing_speed_short': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-amber-500 outline-none pr-12 font-semibold"
                                placeholder="9"
                              />
                              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                                seg
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 leading-tight">
                              Padrão: <strong>9 segundos totais</strong>. Para perguntas simples e respostas breves.
                            </p>
                          </div>

                          {/* Respostas Médias */}
                          <div className="p-4 bg-black/40 rounded-2xl border border-white/10 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-black text-gray-300 uppercase tracking-wider block">
                                Respostas Médias
                              </label>
                              <span className="text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                ~700 caracteres
                              </span>
                            </div>
                            <div className="relative">
                              <input
                                type="number"
                                min={1}
                                max={180}
                                value={draftCustomTexts['ai_expert.typing_speed_medium'] ?? settings.custom_texts?.['ai_expert.typing_speed_medium'] ?? '16'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.typing_speed_medium': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-amber-500 outline-none pr-12 font-semibold"
                                placeholder="16"
                              />
                              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                                seg
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 leading-tight">
                              Padrão: <strong>16 segundos totais</strong>. Para orientações de 1 a 2 parágrafos.
                            </p>
                          </div>

                          {/* Respostas Longas */}
                          <div className="p-4 bg-black/40 rounded-2xl border border-white/10 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-black text-gray-300 uppercase tracking-wider block">
                                Respostas Longas
                              </label>
                              <span className="text-[10px] text-purple-400 font-semibold bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                                ~1.500 a 2.000 chars
                              </span>
                            </div>
                            <div className="relative">
                              <input
                                type="number"
                                min={1}
                                max={240}
                                value={draftCustomTexts['ai_expert.typing_speed_long'] ?? settings.custom_texts?.['ai_expert.typing_speed_long'] ?? '30'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.typing_speed_long': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-amber-500 outline-none pr-12 font-semibold"
                                placeholder="30"
                              />
                              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                                seg
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 leading-tight">
                              Padrão: <strong>30 segundos totais</strong>. Para análises completas e aconselhamento aprofundado.
                            </p>
                          </div>
                        </div>

                        <div className="p-3 bg-amber-500/5 border border-amber-500/15 rounded-xl text-xs text-amber-200/80 leading-relaxed">
                          💡 <strong>Como funciona:</strong> A contagem de tempo ocorre exclusivamente no navegador da aluna. O processamento na Vercel termina em 2 a 4 segundos, garantindo 100% de segurança contra limites e custos extras.
                        </div>
                      </div>
                    </div>

                    {/* Section 5: Limite de Mensagens */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                        <div className="p-2.5 bg-rose-500/20 rounded-xl text-rose-400 border border-rose-500/30">
                          <Clock size={22} />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-base">Limite de Mensagens do Chat</h4>
                          <p className="text-xs text-gray-500">Configure se a aluna terá um número restrito de mensagens que pode enviar para a IA Expert.</p>
                        </div>
                      </div>

                      <div className="space-y-5">
                        <div className="flex items-center justify-between gap-4 p-4 bg-black/40 rounded-2xl border border-white/5">
                          <div>
                            <label className="text-sm font-bold text-white block">Ativar Limite de Mensagens</label>
                            <p className="text-xs text-gray-500">Quando ativado, bloqueia novas perguntas assim que a aluna atingir o limite configurado.</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={(draftCustomTexts['ai_expert.enable_message_limit'] ?? settings.custom_texts?.['ai_expert.enable_message_limit']) === 'true'}
                              onChange={(e) => setDraftCustomTexts({
                                ...draftCustomTexts,
                                'ai_expert.enable_message_limit': e.target.checked ? 'true' : 'false'
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                          </label>
                        </div>

                        {(draftCustomTexts['ai_expert.enable_message_limit'] ?? settings.custom_texts?.['ai_expert.enable_message_limit']) === 'true' && (
                          <div className="space-y-5 pt-2 animate-fadeIn">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Quantidade de Mensagens Permitidas</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={draftCustomTexts['ai_expert.max_messages_count'] ?? settings.custom_texts?.['ai_expert.max_messages_count'] ?? '3'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.max_messages_count': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                  placeholder="Ex: 3"
                                />
                                <p className="text-[11px] text-gray-500">Número de perguntas que a aluna pode fazer no período.</p>
                              </div>

                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Frequência de Renovação do Limite</label>
                                <select
                                  value={draftCustomTexts['ai_expert.limit_frequency'] ?? settings.custom_texts?.['ai_expert.limit_frequency'] ?? 'daily'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.limit_frequency': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none appearance-none"
                                >
                                  <option value="daily">Por Dia (Diário - Reseta a cada 24 horas)</option>
                                  <option value="weekly">Por Semana (Semanal - Reseta a cada 7 dias)</option>
                                  <option value="monthly">Por Mês (Mensal - Reseta a cada 30 dias)</option>
                                  <option value="lifetime">Única Vez (Total absoluto acumulado)</option>
                                </select>
                                <p className="text-[11px] text-gray-500">Determina com que frequência a contagem é reiniciada.</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Título do Alerta de Limite</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['ai_expert.limit_reached_title'] ?? settings.custom_texts?.['ai_expert.limit_reached_title'] ?? 'Message Limit Reached'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.limit_reached_title': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                  placeholder="Ex: Message Limit Reached"
                                />
                                <p className="text-[11px] text-gray-500">Título exibido no quadro de limite atingido.</p>
                              </div>

                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Texto do Botão de Compra de Cotas</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['ai_expert.buy_more_button_text'] ?? settings.custom_texts?.['ai_expert.buy_more_button_text'] ?? 'Upgrade to Unlimited Monthly'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.buy_more_button_text': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                  placeholder="Ex: Upgrade to Unlimited Monthly"
                                />
                                <p className="text-[11px] text-gray-500">Rótulo do botão para adquirir mais mensagens.</p>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Link do Checkout do Plano Ilimitado VIP (URL)</label>
                              <input
                                type="url"
                                value={draftCustomTexts['ai_expert.buy_more_url'] ?? settings.custom_texts?.['ai_expert.buy_more_url'] ?? ''}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.buy_more_url': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                placeholder="Ex: https://checkout.seu-gateway.com/mensalidade-victoria-ilimitada"
                              />
                              <p className="text-[11px] text-gray-500">Cole aqui o link do checkout (Hotmart, Kiwify, etc.) para venda da mensalidade ilimitada da IA.</p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Benefício 1 do Card VIP (Texto)</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['ai_expert.benefit_1'] ?? settings.custom_texts?.['ai_expert.benefit_1'] ?? 'Unlimited messages 24 hours a day, 7 days a week'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.benefit_1': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                  placeholder="Ex: Unlimited messages 24 hours a day, 7 days a week"
                                />
                                <p className="text-[11px] text-gray-500">Primeiro item de benefício exibido no modal de upgrade.</p>
                              </div>

                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Benefício 2 do Card VIP (Texto)</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['ai_expert.benefit_2'] ?? settings.custom_texts?.['ai_expert.benefit_2'] ?? 'Instant access with zero commitments'}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.benefit_2': e.target.value })}
                                  className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                  placeholder="Ex: Instant access with zero commitments"
                                />
                                <p className="text-[11px] text-gray-500">Segundo item de benefício exibido no modal de upgrade.</p>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Texto no Campo de Digitação (Quando Bloqueado)</label>
                              <input
                                type="text"
                                value={draftCustomTexts['ai_expert.input_disabled_placeholder'] ?? settings.custom_texts?.['ai_expert.input_disabled_placeholder'] ?? 'Message limit reached for this period.'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.input_disabled_placeholder': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                                placeholder="Ex: Message limit reached for this period."
                              />
                              <p className="text-[11px] text-gray-500">Texto de marca d'água exibido dentro da caixa de digitação quando o limite for atingido.</p>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Mensagem Exibida ao Atingir o Limite</label>
                              <textarea
                                rows={3}
                                value={draftCustomTexts['ai_expert.limit_reached_message'] ?? settings.custom_texts?.['ai_expert.limit_reached_message'] ?? 'You have reached your message limit for this period. Upgrade your plan or try again later.'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.limit_reached_message': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-2xl p-4 text-white text-sm focus:border-rose-500 outline-none"
                                placeholder="Ex: You have reached your message limit for this period. Upgrade your plan or try again later."
                              />
                              <p className="text-[11px] text-gray-500">Alerta e instrução exibidos no chat quando a aluna atinge o limite máximo.</p>
                            </div>

                            <div className="space-y-2">
                              <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Mensagem Padrão de Erro no Chat</label>
                              <textarea
                                rows={2}
                                value={draftCustomTexts['ai_expert.error_message'] ?? settings.custom_texts?.['ai_expert.error_message'] ?? 'Sorry, I am unable to respond right now. Please try again shortly.'}
                                onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.error_message': e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-2xl p-4 text-white text-sm focus:border-rose-500 outline-none"
                                placeholder="Ex: Sorry, I am unable to respond right now. Please try again shortly."
                              />
                              <p className="text-[11px] text-gray-500">Mensagem amigável exibida caso ocorra alguma falha na conexão com a IA (substitui avisos técnicos).</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Section 5: Página Explicativa do Plano Ilimitado (HTML Customizado) */}
                    <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 md:p-8 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-gradient-to-br from-amber-500/20 to-pink-500/20 rounded-xl text-amber-400 border border-amber-500/30">
                            <InfinityIcon size={22} />
                          </div>
                          <div>
                            <h4 className="font-bold text-white text-base">Página Explicativa do Plano Ilimitado (HTML)</h4>
                            <p className="text-xs text-gray-500">Cadastre a página explicativa que será aberta ao clicar no ícone de Mensagens Ilimitadas ou no botão 'Saiba Mais'.</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setDraftCustomTexts({
                                ...draftCustomTexts,
                                'ai_expert.unlimited_html': DEFAULT_UNLIMITED_INFO_HTML
                              });
                              toast.success('Modelo HTML padrão restaurado! Não se esqueça de clicar em Salvar Alterações.');
                            }}
                            className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold transition-all cursor-pointer"
                            title="Restaurar Modelo HTML Padrão"
                          >
                            <RotateCcw size={14} />
                            <span>Restaurar Padrão</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPreviewUnlimitedHtmlModal(true)}
                            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-500/20 to-pink-500/20 hover:from-amber-500/30 hover:to-pink-500/30 text-white border border-white/20 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                            title="Pré-visualizar como a página será exibida para o usuário"
                          >
                            <Eye size={14} />
                            <span>Visualizar Página</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Título da Modal / Janela Explicativa</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.unlimited_modal_title'] ?? settings.custom_texts?.['ai_expert.unlimited_modal_title'] ?? 'How the Unlimited Plan Works • Ask Victoria'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.unlimited_modal_title': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                            placeholder="Ex: How the Unlimited Plan Works • Ask Victoria"
                          />
                          <p className="text-[11px] text-gray-500">Título exibido na barra superior ao abrir a explicação do plano.</p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Texto do Botão no Alerta de Limite</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.learn_more_button_text'] ?? settings.custom_texts?.['ai_expert.learn_more_button_text'] ?? 'How Unlimited Works • Learn More'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.learn_more_button_text': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                            placeholder="Ex: How Unlimited Works • Learn More"
                          />
                          <p className="text-[11px] text-gray-500">Texto do botão de 'Saiba Mais' exibido quando o limite de mensagens for atingido.</p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Rótulo do Botão no Topo do Chat (Desktop)</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.unlimited_btn_label'] ?? settings.custom_texts?.['ai_expert.unlimited_btn_label'] ?? 'Unlimited'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.unlimited_btn_label': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                            placeholder="Ex: Unlimited"
                          />
                          <p className="text-[11px] text-gray-500">Texto exibido ao lado do ícone infinito no topo do chat (telas médias/grandes).</p>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest">Tooltip / Descrição do Ícone</label>
                          <input
                            type="text"
                            value={draftCustomTexts['ai_expert.unlimited_btn_tooltip'] ?? settings.custom_texts?.['ai_expert.unlimited_btn_tooltip'] ?? 'Get Unlimited Messages'}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.unlimited_btn_tooltip': e.target.value })}
                            className="w-full bg-black border border-white/10 rounded-2xl px-4 py-3.5 text-white text-sm focus:border-rose-500 outline-none"
                            placeholder="Ex: Get Unlimited Messages"
                          />
                          <p className="text-[11px] text-gray-500">Texto exibido ao passar o mouse por cima do ícone no topo do chat.</p>
                        </div>
                      </div>

                      {/* HTML Code Editor */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                            <FileCode size={14} className="text-amber-400" />
                            Código HTML da Página Explicativa
                          </label>
                          <span className="text-[11px] text-gray-400">
                            Aceita HTML5, CSS inline (&lt;style&gt;) e JavaScript
                          </span>
                        </div>
                        <div className="relative border border-white/10 rounded-2xl overflow-hidden focus-within:border-amber-500/60 transition-colors bg-black">
                          <textarea
                            rows={16}
                            value={draftCustomTexts['ai_expert.unlimited_html'] ?? settings.custom_texts?.['ai_expert.unlimited_html'] ?? DEFAULT_UNLIMITED_INFO_HTML}
                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'ai_expert.unlimited_html': e.target.value })}
                            className="w-full bg-black font-mono text-xs sm:text-sm text-gray-200 p-4 outline-none resize-y leading-relaxed"
                            placeholder="<!DOCTYPE html><html>...</html>"
                            spellCheck={false}
                          />
                        </div>
                        <p className="text-[11px] text-gray-500">
                          Dica: Você pode usar links ou botões com <code className="text-amber-400">href="{settings?.custom_texts?.['ai_expert.buy_more_url'] || 'URL_DO_CHECKOUT'}"</code> ou disparar <code className="text-amber-400">window.parent.postMessage(&#123; type: 'purchase' &#125;, '*')</code> para abrir o link de checkout configurado.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'settings' && (
                  <div className="max-w-4xl space-y-8 pb-20">
                    <div>
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Configurações Gerais</h3>
                      <p className="text-sm text-gray-500">Controle o comportamento global da sua plataforma.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* URL Settings */}
                      <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-6 space-y-6">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                            <Globe size={20} />
                          </div>
                          <h4 className="font-bold text-white">Domínio e Fluxo</h4>
                        </div>
                        
                        <div className="space-y-4">
                          <div className="space-y-2 pt-2">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest text-blue-500 italic">URL do Aplicativo</label>
                            <div className="relative group">
                              <input 
                                type="text" 
                                value={localSettings?.app_url || ''}
                                onChange={(e) => setLocalSettings({ ...localSettings, app_url: e.target.value })}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none pr-10"
                                placeholder="https://missingtrigger.vercel.app"
                              />
                              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                                <Globe size={14} />
                              </div>
                            </div>
                            <p className="text-[10px] text-gray-600">Usada para gerar links de acesso mágicos e redirecionamentos. Certifique-se de incluir o https://</p>
                          </div>

                          <div className="space-y-4 pt-4 border-t border-white/5">
                            <h5 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Rastreamento e Analytics</h5>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest opacity-70">Google Tag Manager</label>
                                <div className="relative group">
                                  <input 
                                    type="text" 
                                    value={localSettings?.gtm_id || ''}
                                    onChange={(e) => setLocalSettings({ ...localSettings, gtm_id: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-10 py-2.5 text-sm text-white focus:border-blue-500 outline-none transition-all font-mono"
                                    placeholder="GTM-XXXXXXX"
                                  />
                                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors">
                                    <Globe size={14} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4 pt-4 border-t border-white/5">
                            <h5 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Informações de Suporte</h5>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest opacity-70">Número WhatsApp (Ex: 5511999999999)</label>
                                <div className="relative group">
                                  <input 
                                    type="text" 
                                    value={localSettings?.support_whatsapp || ''}
                                    onChange={(e) => setLocalSettings({ ...localSettings, support_whatsapp: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-10 py-2.5 text-sm text-white focus:border-green-500 outline-none transition-all"
                                    placeholder="5511999999999"
                                  />
                                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-green-500 transition-colors">
                                    <WhatsAppIcon size={14} />
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest opacity-70">E-mail de Suporte</label>
                                <div className="relative group">
                                  <input 
                                    type="text" 
                                    value={localSettings?.support_email || ''}
                                    onChange={(e) => setLocalSettings({ ...localSettings, support_email: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-10 py-2.5 text-sm text-white focus:border-blue-500 outline-none transition-all"
                                    placeholder="suporte@exemplo.com"
                                  />
                                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors">
                                    <Mail size={14} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={saveAuthSettings}
                            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                          >
                            <Save size={16} />
                            Salvar Configurações
                          </button>
                        </div>
                      </div>

                      {/* Global Branding Settings */}
                      <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-6 space-y-6">
                        <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-amber-500/20 rounded-lg text-amber-500">
                              <Palette size={20} />
                            </div>
                            <div>
                              <h4 className="font-bold text-white">Identidade Visual Global</h4>
                              <p className="text-xs text-gray-400">Favicon do navegador, ícone do aplicativo mobile (PWA) e paleta de cores</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-4">
                          {/* Nome da Aplicação e Nome Curto (PWA / Mobile) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-black/40 rounded-xl border border-white/5">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                  <Smartphone size={13} className="text-blue-400" />
                                  Nome da Aplicação / PWA
                                </label>
                                <span className="text-[10px] text-gray-500 font-mono">Principal</span>
                              </div>
                              <input 
                                type="text" 
                                value={localSettings?.app_name || ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setLocalSettings({ ...localSettings, app_name: val });
                                  setDraftCustomTexts({ ...draftCustomTexts, 'config.pwa_app_name': val });
                                }}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-blue-500 outline-none transition-all placeholder:text-gray-600"
                                placeholder="Nome oficial do App (ex: Missing Trigger)"
                              />
                              <p className="text-[11px] text-gray-400 leading-relaxed">
                                Nome exibido no topo do navegador, no diálogo de instalação e nos cabeçalhos da plataforma.
                              </p>
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                  <Smartphone size={13} className="text-emerald-400" />
                                  Nome na Tela de Início (Mobile)
                                </label>
                                <span className="text-[10px] text-emerald-400/80 font-mono">Android & iOS</span>
                              </div>
                              <input 
                                type="text" 
                                value={draftCustomTexts['config.app_short_name'] !== undefined ? draftCustomTexts['config.app_short_name'] : (settings?.custom_texts?.['config.app_short_name'] || localSettings?.app_name || '')}
                                onChange={(e) => {
                                  setDraftCustomTexts({ ...draftCustomTexts, 'config.app_short_name': e.target.value });
                                }}
                                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-emerald-500 outline-none transition-all placeholder:text-gray-600"
                                placeholder="Nome curto do ícone (ex: Missing Trigger)"
                              />
                              <p className="text-[11px] text-gray-400 leading-relaxed">
                                Nome exibido abaixo do ícone na tela inicial do celular Android e iPhone. Evita cortes indesejados ou sufixos como &quot;1 x 1&quot;.
                              </p>
                            </div>
                          </div>

                          {/* Abas para separar Favicon, Ícone Android e Ícone iPhone */}
                          <div className="space-y-3">
                            <label className="text-xs font-black text-gray-400 uppercase tracking-widest block">Ícones da Aplicação</label>
                            <div className="flex bg-black/60 p-1 rounded-xl border border-white/10 gap-1 flex-wrap sm:flex-nowrap">
                              <button
                                type="button"
                                onClick={() => setVisualIconTab('favicon')}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-all min-w-[120px] ${
                                  visualIconTab === 'favicon'
                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <Globe size={14} />
                                <span>Favicon (Aba)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setVisualIconTab('android')}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-all min-w-[120px] ${
                                  visualIconTab === 'android'
                                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <Smartphone size={14} />
                                <span>Ícone Android (App)</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setVisualIconTab('ios')}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-xs font-bold transition-all min-w-[120px] ${
                                  visualIconTab === 'ios'
                                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/20'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                              >
                                <Apple size={14} />
                                <span>Ícone iPhone (iOS)</span>
                              </button>
                            </div>

                            {/* Conteúdo da Aba com Preview ao lado */}
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 bg-black/40 rounded-xl border border-white/5 items-start">
                              {/* Lado Esquerdo: Campo de URL e Instruções */}
                              <div className="lg:col-span-7 space-y-3">
                                {visualIconTab === 'favicon' && (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Globe size={13} className="text-blue-400" />
                                        Favicon da Aba do Navegador
                                      </label>
                                      {localSettings?.favicon_url && (
                                        <a
                                          href={localSettings.favicon_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                                        >
                                          Abrir link <ExternalLink size={11} />
                                        </a>
                                      )}
                                    </div>
                                    <input 
                                      type="url" 
                                      value={localSettings?.favicon_url || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setLocalSettings({ ...localSettings, favicon_url: val });
                                        setDraftCustomTexts({ ...draftCustomTexts, 'config.favicon_url': val });
                                        setFaviconLoadError(false);
                                      }}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-blue-500 outline-none transition-all placeholder:text-gray-600"
                                      placeholder="https://exemplo.com/favicon.png"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Este ícone é exibido estritamente na aba de todos os navegadores (Chrome, Safari, Edge, Firefox) ao lado do título da página e nos favoritos, sobrepondo o padrão do sistema.
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Proporção 1:1 (Quadrada)
                                      </span>
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Recomendado: 32x32, 64x64 ou 128x128px (.png, .ico, .svg)
                                      </span>
                                      {localSettings?.android_icon_url && localSettings.android_icon_url !== localSettings.favicon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.android_icon_url;
                                            setLocalSettings({ ...localSettings, favicon_url: val });
                                            setDraftCustomTexts({ ...draftCustomTexts, 'config.favicon_url': val });
                                            setFaviconLoadError(false);
                                          }}
                                          className="text-[10px] text-emerald-400 hover:text-emerald-300 underline ml-auto"
                                        >
                                          Copiar do Android
                                        </button>
                                      )}
                                      {localSettings?.ios_icon_url && localSettings.ios_icon_url !== localSettings.favicon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.ios_icon_url;
                                            setLocalSettings({ ...localSettings, favicon_url: val });
                                            setDraftCustomTexts({ ...draftCustomTexts, 'config.favicon_url': val });
                                            setFaviconLoadError(false);
                                          }}
                                          className="text-[10px] text-purple-400 hover:text-purple-300 underline"
                                        >
                                          Copiar do iPhone
                                        </button>
                                      )}
                                    </div>
                                  </>
                                )}

                                {visualIconTab === 'android' && (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Smartphone size={13} className="text-emerald-400" />
                                        Ícone do App Android (Google Chrome / PWA)
                                      </label>
                                      {localSettings?.android_icon_url && (
                                        <a
                                          href={localSettings.android_icon_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
                                        >
                                          Abrir link <ExternalLink size={11} />
                                        </a>
                                      )}
                                    </div>
                                    <input 
                                      type="url" 
                                      value={localSettings?.android_icon_url || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setLocalSettings({ 
                                          ...localSettings, 
                                          android_icon_url: val,
                                          pwa_icon_url: val || localSettings?.pwa_icon_url
                                        });
                                        setDraftCustomTexts({
                                          ...draftCustomTexts,
                                          'config.android_icon_url': val,
                                          'config.pwa_icon_url': val
                                        });
                                        setAndroidIconLoadError(false);
                                      }}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-emerald-500 outline-none transition-all placeholder:text-gray-600"
                                      placeholder="https://exemplo.com/icone-android-512.png"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Este ícone é exibido exclusivamente nos smartphones Android ao instalar o aplicativo via Google Chrome (Web App Manifest), tela de abertura (Splash Screen) e gaveta de apps.
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Padrão Android PWA 512x512px
                                      </span>
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Formatos: .png, .webp (ícone adaptável/maskable)
                                      </span>
                                      {localSettings?.favicon_url && localSettings.favicon_url !== localSettings.android_icon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.favicon_url;
                                            setLocalSettings({ 
                                              ...localSettings, 
                                              android_icon_url: val,
                                              pwa_icon_url: val
                                            });
                                            setDraftCustomTexts({
                                              ...draftCustomTexts,
                                              'config.android_icon_url': val,
                                              'config.pwa_icon_url': val
                                            });
                                            setAndroidIconLoadError(false);
                                          }}
                                          className="text-[10px] text-amber-400 hover:text-amber-300 underline ml-auto"
                                        >
                                          Copiar do Favicon
                                        </button>
                                      )}
                                      {localSettings?.ios_icon_url && localSettings.ios_icon_url !== localSettings.android_icon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.ios_icon_url;
                                            setLocalSettings({ 
                                              ...localSettings, 
                                              android_icon_url: val,
                                              pwa_icon_url: val
                                            });
                                            setDraftCustomTexts({
                                              ...draftCustomTexts,
                                              'config.android_icon_url': val,
                                              'config.pwa_icon_url': val
                                            });
                                            setAndroidIconLoadError(false);
                                          }}
                                          className="text-[10px] text-purple-400 hover:text-purple-300 underline"
                                        >
                                          Copiar do iPhone
                                        </button>
                                      )}
                                    </div>
                                  </>
                                )}

                                {visualIconTab === 'ios' && (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Apple size={13} className="text-purple-400" />
                                        Ícone do App iPhone & iPad (Apple Touch Icon)
                                      </label>
                                      {localSettings?.ios_icon_url && (
                                        <a
                                          href={localSettings.ios_icon_url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors"
                                        >
                                          Abrir link <ExternalLink size={11} />
                                        </a>
                                      )}
                                    </div>
                                    <input 
                                      type="url" 
                                      value={localSettings?.ios_icon_url || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setLocalSettings({ ...localSettings, ios_icon_url: val });
                                        setDraftCustomTexts({ ...draftCustomTexts, 'config.ios_icon_url': val });
                                        setIosIconLoadError(false);
                                      }}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:border-purple-500 outline-none transition-all placeholder:text-gray-600"
                                      placeholder="https://exemplo.com/icone-iphone-apple-touch.png"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Este ícone é exibido exclusivamente no iPhone e iPad ao adicionar à tela de início no Safari (Apple Touch Icon). O iOS aplica automaticamente as bordas arredondadas e efeito de brilho suave.
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Padrão iOS 180x180 ou 512x512px
                                      </span>
                                      <span className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded border border-white/10">
                                        Quadrado sólido (sem cantos arredondados transparentes)
                                      </span>
                                      {localSettings?.favicon_url && localSettings.favicon_url !== localSettings.ios_icon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.favicon_url;
                                            setLocalSettings({ ...localSettings, ios_icon_url: val });
                                            setDraftCustomTexts({ ...draftCustomTexts, 'config.ios_icon_url': val });
                                            setIosIconLoadError(false);
                                          }}
                                          className="text-[10px] text-amber-400 hover:text-amber-300 underline ml-auto"
                                        >
                                          Copiar do Favicon
                                        </button>
                                      )}
                                      {localSettings?.android_icon_url && localSettings.android_icon_url !== localSettings.ios_icon_url && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const val = localSettings.android_icon_url;
                                            setLocalSettings({ ...localSettings, ios_icon_url: val });
                                            setDraftCustomTexts({ ...draftCustomTexts, 'config.ios_icon_url': val });
                                            setIosIconLoadError(false);
                                          }}
                                          className="text-[10px] text-emerald-400 hover:text-emerald-300 underline"
                                        >
                                          Copiar do Android
                                        </button>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>

                              {/* Lado Direito: Preview da imagem em tempo real de acordo com a plataforma */}
                              <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-zinc-950/80 rounded-xl border border-white/10 min-h-[180px] text-center relative overflow-hidden">
                                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-bold text-gray-400 uppercase tracking-wider">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                  Preview ao Vivo
                                </div>

                                {visualIconTab === 'favicon' && (
                                  <div className="w-full flex flex-col items-center gap-3 pt-2">
                                    {/* Simulação da aba do navegador */}
                                    <div className="w-full max-w-[240px] bg-zinc-900 border border-white/15 rounded-t-lg overflow-hidden shadow-md">
                                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-950 border-b border-white/10">
                                        <div className="w-2 h-2 rounded-full bg-red-500/80" />
                                        <div className="w-2 h-2 rounded-full bg-yellow-500/80" />
                                        <div className="w-2 h-2 rounded-full bg-green-500/80" />
                                        <span className="text-[9px] text-gray-500 ml-1 font-mono">Aba Navegador</span>
                                      </div>
                                      <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800 text-left">
                                        {localSettings?.favicon_url && !faviconLoadError ? (
                                          <img 
                                            src={localSettings.favicon_url} 
                                            alt="Favicon preview" 
                                            className="w-4 h-4 object-contain rounded-sm flex-shrink-0"
                                            referrerPolicy="no-referrer"
                                            onError={() => setFaviconLoadError(true)}
                                          />
                                        ) : (
                                          <Globe size={14} className="text-gray-400 flex-shrink-0" />
                                        )}
                                        <span className="text-[11px] text-gray-200 font-medium truncate flex-1">
                                          {localSettings?.app_name || settings?.app_name || 'Maternidade'}
                                        </span>
                                        <X size={10} className="text-gray-500 flex-shrink-0" />
                                      </div>
                                    </div>

                                    {/* Caixa ampliada do Favicon */}
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 rounded-lg bg-black border border-white/10 flex items-center justify-center p-2 shadow-inner">
                                        {localSettings?.favicon_url && !faviconLoadError ? (
                                          <img 
                                            src={localSettings.favicon_url} 
                                            alt="Favicon ampliado" 
                                            className="w-full h-full object-contain"
                                            referrerPolicy="no-referrer"
                                            onError={() => setFaviconLoadError(true)}
                                          />
                                        ) : (
                                          <Globe size={22} className="text-gray-600" />
                                        )}
                                      </div>
                                      <div className="text-left text-[10px]">
                                        {faviconLoadError ? (
                                          <span className="text-red-400 font-semibold block">Erro ao carregar URL</span>
                                        ) : localSettings?.favicon_url ? (
                                          <>
                                            <span className="text-emerald-400 font-semibold block">URL do Favicon OK</span>
                                            <span className="text-gray-500 block">Exibido na aba da página</span>
                                          </>
                                        ) : (
                                          <>
                                            <span className="text-gray-400 font-semibold block">Sem favicon</span>
                                            <span className="text-gray-600 block">Insira a URL ao lado</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {visualIconTab === 'android' && (
                                  <div className="w-full flex flex-col items-center gap-2 pt-2">
                                    {/* Simulação do Ícone no Android (Adaptive Squircle com sombra suave) */}
                                    <div className="flex flex-col items-center">
                                      <div className="w-16 h-16 rounded-[28%] bg-zinc-900 border border-emerald-500/30 shadow-xl shadow-emerald-500/10 flex items-center justify-center overflow-hidden p-0 relative transition-transform hover:scale-105">
                                        {localSettings?.android_icon_url && !androidIconLoadError ? (
                                          <img 
                                            src={localSettings.android_icon_url} 
                                            alt="Ícone Android preview" 
                                            className="w-full h-full object-cover"
                                            referrerPolicy="no-referrer"
                                            onError={() => setAndroidIconLoadError(true)}
                                          />
                                        ) : (
                                          <Smartphone size={28} className="text-emerald-500/70" />
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/10 pointer-events-none" />
                                      </div>
                                      <span className="text-[11px] text-gray-200 font-medium mt-1.5 max-w-[120px] truncate">
                                        {localSettings?.app_name || settings?.app_name || 'Maternidade'}
                                      </span>
                                    </div>

                                    <div className="text-[10px] mt-1">
                                      {androidIconLoadError ? (
                                        <span className="text-red-400 font-semibold">Erro ao carregar ícone do Android</span>
                                      ) : localSettings?.android_icon_url ? (
                                        <span className="text-emerald-400 font-semibold">Pronto para instalação no Android (PWA)</span>
                                      ) : (
                                        <span className="text-gray-500">Insira a URL do ícone de 512x512</span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {visualIconTab === 'ios' && (
                                  <div className="w-full flex flex-col items-center gap-2 pt-2">
                                    {/* Simulação do Ícone no iPhone / Apple Touch Icon */}
                                    <div className="flex flex-col items-center">
                                      <div className="w-16 h-16 rounded-[22.5%] bg-zinc-900 border border-purple-500/30 shadow-2xl shadow-purple-500/15 flex items-center justify-center overflow-hidden p-0 relative transition-transform hover:scale-105">
                                        {localSettings?.ios_icon_url && !iosIconLoadError ? (
                                          <img 
                                            src={localSettings.ios_icon_url} 
                                            alt="Ícone iPhone preview" 
                                            className="w-full h-full object-cover"
                                            referrerPolicy="no-referrer"
                                            onError={() => setIosIconLoadError(true)}
                                          />
                                        ) : (
                                          <Apple size={28} className="text-purple-400/80" />
                                        )}
                                        {/* Gloss highlight estilo iOS clássico */}
                                        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/20 pointer-events-none" />
                                      </div>
                                      <span className="text-[11px] text-gray-200 font-medium mt-1.5 max-w-[120px] truncate tracking-tight">
                                        {localSettings?.app_name || settings?.app_name || 'Maternidade'}
                                      </span>
                                    </div>

                                    <div className="text-[10px] mt-1">
                                      {iosIconLoadError ? (
                                        <span className="text-red-400 font-semibold">Erro ao carregar ícone do iPhone</span>
                                      ) : localSettings?.ios_icon_url ? (
                                        <span className="text-purple-400 font-semibold">Pronto para a Tela de Início do iPhone</span>
                                      ) : (
                                        <span className="text-gray-500">Insira a URL do ícone do iPhone</span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-4 pt-2 border-t border-white/5">
                            <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Cores da Plataforma</label>
                            <div className="flex flex-wrap gap-3 items-center">
                              {[
                                { name: 'Vermelho', primary: '#ef4444', secondary: '#b91c1c' },
                                { name: 'Azul', primary: '#3b82f6', secondary: '#1d4ed8' },
                                { name: 'Verde', primary: '#10b981', secondary: '#047857' },
                                { name: 'Roxo', primary: '#8b5cf6', secondary: '#6d28d9' },
                                { name: 'Laranja', primary: '#f97316', secondary: '#c2410c' },
                              ].map((color) => (
                                <button
                                  key={color.primary}
                                  onClick={() => setLocalSettings({ 
                                    ...localSettings, 
                                    primary_color: color.primary,
                                    secondary_color: color.secondary
                                  })}
                                  className={`w-8 h-8 rounded-lg border-2 transition-all ${localSettings?.primary_color === color.primary ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                                  style={{ backgroundColor: color.primary }}
                                />
                              ))}
                              <div className="flex items-center gap-2 ml-2 p-1.5 bg-black/40 rounded-lg border border-white/10">
                                <Palette size={14} className="text-gray-500" />
                                <input 
                                  type="color" 
                                  value={localSettings?.primary_color || '#3b82f6'}
                                  onChange={(e) => setLocalSettings({ ...localSettings, primary_color: e.target.value, secondary_color: e.target.value })}
                                  className="w-6 h-6 rounded bg-transparent border-0 cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2">
                             <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Cor de Fundo</label>
                             <div className="flex flex-wrap gap-2 items-center">
                               {[
                                 { name: 'Original', color: '#0f0f0f' },
                                 { name: 'Black', color: '#000000' },
                                 { name: 'Dark', color: '#1a1a1a' },
                                 { name: 'Night', color: '#020617' },
                                 { name: 'Deep', color: '#0f172a' },
                               ].map((bg) => (
                                 <button
                                   key={bg.color}
                                   onClick={() => setLocalSettings({ ...localSettings, background_color: bg.color })}
                                   className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all ${localSettings?.background_color === bg.color ? 'bg-white text-black border-white' : 'bg-white/5 text-gray-400 border-white/10'}`}
                                   style={{ backgroundColor: localSettings?.background_color === bg.color ? '#fff' : bg.color }}
                                 >
                                   {bg.name}
                                 </button>
                               ))}
                             </div>
                          </div>
                      
                          <button 
                            onClick={async () => {
                              setIsSavingSettings(true);
                              const shortNameVal = draftCustomTexts['config.app_short_name'] !== undefined
                                ? draftCustomTexts['config.app_short_name']
                                : (localSettings?.app_name || '');
                              let favVal = localSettings?.favicon_url || '';
                              if (favVal.includes('LogoMT.png')) {
                                favVal = favVal.replace('LogoMT.png', 'LogoMTiPhone.png');
                              }
                              let iosVal = localSettings?.ios_icon_url || '';
                              if (!iosVal && localSettings?.logo_url && localSettings.logo_url.includes('iPhone')) {
                                iosVal = localSettings.logo_url;
                              }
                              const androidVal = localSettings?.android_icon_url || localSettings?.pwa_icon_url || '';
                              await updateSettings({ 
                                app_name: localSettings?.app_name || '',
                                favicon_url: favVal,
                                pwa_icon_url: androidVal,
                                android_icon_url: androidVal,
                                ios_icon_url: iosVal,
                                primary_color: localSettings?.primary_color,
                                secondary_color: localSettings?.secondary_color,
                                background_color: localSettings?.background_color,
                                support_whatsapp: localSettings?.support_whatsapp,
                                support_email: localSettings?.support_email,
                                gtm_id: localSettings?.gtm_id,
                                custom_texts: {
                                  ...settings.custom_texts,
                                  ...draftCustomTexts,
                                  'config.favicon_url': favVal,
                                  'config.android_icon_url': androidVal,
                                  'config.ios_icon_url': iosVal,
                                  'config.pwa_icon_url': androidVal,
                                  'config.app_short_name': shortNameVal,
                                  'config.pwa_app_name': localSettings?.app_name || ''
                                }
                              });
                              setIsSavingSettings(false);
                            }}
                            disabled={isSavingSettings}
                            className="w-full mt-2 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20"
                          >
                            {isSavingSettings ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                            Salvar Identidade Global
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {activeTab === 'pages' && (
                  <div className="space-y-8 pb-20">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                      <div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Edição de Páginas</h3>
                        <p className="text-sm text-gray-500">Personalize o conteúdo e visual de cada página.</p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
                        <div className="flex p-1 bg-black rounded-xl border border-white/10 overflow-x-auto w-full sm:w-auto scrollbar-none">
                          <button 
                            onClick={() => setActivePageTab('login')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'login' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            LOGIN
                          </button>
                          <button 
                            onClick={() => setActivePageTab('home')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'home' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Início
                          </button>
                          <button 
                            onClick={() => setActivePageTab('course')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'course' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Cursos
                          </button>
                          <button 
                            onClick={() => setActivePageTab('lesson')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'lesson' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Aulas
                          </button>
                          <button 
                            onClick={() => setActivePageTab('community')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'community' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Comunidade
                          </button>
                          <button 
                            onClick={() => setActivePageTab('profile')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'profile' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Perfil
                          </button>
                          <button 
                            onClick={() => setActivePageTab('nav')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'nav' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Navegação
                          </button>
                          <button 
                            onClick={() => setActivePageTab('support')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'support' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            Suporte
                          </button>
                          <button 
                            onClick={() => setActivePageTab('push')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'push' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            NOTIFICAÇÕES
                          </button>
                          <button 
                            onClick={() => setActivePageTab('pwa')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${activePageTab === 'pwa' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            PWA
                          </button>
                          <button 
                            onClick={() => setActivePageTab('access_denied')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${activePageTab === 'access_denied' ? 'bg-rose-600 text-white' : 'text-gray-500 hover:text-white'}`}
                          >
                            <ShieldAlert size={12} className={activePageTab === 'access_denied' ? 'text-white' : 'text-rose-400'} />
                            Acesso Inativo
                          </button>
                        </div>
                        <button 
                          onClick={async () => {
                            setIsSavingPages(true);
                            
                            // Coleta todas as alterações
                            const updates: any = { 
                              custom_texts: {
                                ...settings.custom_texts,
                                ...draftCustomTexts
                              }
                            };

                            if (localSettings?.app_name !== undefined) {
                              updates.app_name = localSettings.app_name;
                              updates.custom_texts['config.pwa_app_name'] = localSettings.app_name;
                              if (draftCustomTexts['config.app_short_name'] !== undefined) {
                                updates.custom_texts['config.app_short_name'] = draftCustomTexts['config.app_short_name'];
                              }
                            }
                            if (localSettings?.favicon_url) {
                              let f = localSettings.favicon_url;
                              if (f.includes('LogoMT.png')) f = f.replace('LogoMT.png', 'LogoMTiPhone.png');
                              updates.favicon_url = f;
                              updates.custom_texts['config.favicon_url'] = f;
                            }
                            if (localSettings?.android_icon_url) {
                              updates.android_icon_url = localSettings.android_icon_url;
                              updates.pwa_icon_url = localSettings.android_icon_url;
                              updates.custom_texts['config.android_icon_url'] = localSettings.android_icon_url;
                              updates.custom_texts['config.pwa_icon_url'] = localSettings.android_icon_url;
                            }
                            if (localSettings?.ios_icon_url) {
                              updates.ios_icon_url = localSettings.ios_icon_url;
                              updates.custom_texts['config.ios_icon_url'] = localSettings.ios_icon_url;
                            }

                            // Se estiver na aba login, inclui configurações específicas da página de login
                            if (activePageTab === 'login') {
                              const platformName = localSettings?.login_platform_name !== undefined 
                                ? localSettings.login_platform_name 
                                : (draftCustomTexts['auth.platform_name'] !== undefined ? draftCustomTexts['auth.platform_name'] : (settings.login_platform_name || settings.custom_texts?.['auth.platform_name'] || ''));
                              updates.login_platform_name = platformName;
                              updates.custom_texts['auth.platform_name'] = platformName;
                              updates.login_display_type = localSettings.login_display_type;
                              updates.login_install_button_pulsing = localSettings.login_install_button_pulsing;
                              updates.logo_url = localSettings.logo_url;
                              updates.logo_height = localSettings.logo_height;

                              if (draftCustomTexts['auth.title_color'] !== undefined) {
                                updates.custom_texts['auth.title_color'] = draftCustomTexts['auth.title_color'];
                              }
                              if (draftCustomTexts['auth.title_font_size'] !== undefined) {
                                updates.custom_texts['auth.title_font_size'] = draftCustomTexts['auth.title_font_size'];
                              }
                              if (draftCustomTexts['auth.disclaimer'] !== undefined) {
                                updates.custom_texts['auth.disclaimer'] = draftCustomTexts['auth.disclaimer'];
                              }
                              if (draftCustomTexts['auth.subtitle'] !== undefined) {
                                updates.custom_texts['auth.subtitle'] = draftCustomTexts['auth.subtitle'];
                              }
                            }

                            if (activePageTab === 'support') {
                              updates.custom_texts['config.support_type'] = localSettings.support_type || 'floating';
                              updates.support_whatsapp_home_enabled = localSettings.support_whatsapp_home_enabled;
                              updates.support_email_home_enabled = localSettings.support_email_home_enabled;
                              updates.support_whatsapp_floating_enabled = localSettings.support_whatsapp_home_floating;
                              
                              updates.support_whatsapp_community_enabled = localSettings.support_whatsapp_community_enabled;
                              updates.support_email_community_enabled = localSettings.support_email_community_enabled;
                              updates.support_whatsapp_floating_community_enabled = localSettings.support_whatsapp_community_floating;
                              
                              updates.support_whatsapp_profile_enabled = localSettings.support_whatsapp_profile_enabled;
                              updates.support_email_profile_enabled = localSettings.support_email_profile_enabled;
                              updates.support_whatsapp_floating_profile_enabled = localSettings.support_whatsapp_profile_floating;

                              updates.support_whatsapp_course_enabled = localSettings.support_whatsapp_course_enabled;
                              updates.support_email_course_enabled = localSettings.support_email_course_enabled;
                              updates.support_whatsapp_floating_course_enabled = localSettings.support_whatsapp_course_floating;

                              // As configurações de 'aula' (lesson) não existem na tabela app_settings,
                              // vamos salvá-las no custom_texts para evitar erro de schema.
                              updates.custom_texts['config.support_whatsapp_lesson_enabled'] = localSettings.support_whatsapp_lesson_enabled ? 'true' : 'false';
                              updates.custom_texts['config.support_email_lesson_enabled'] = localSettings.support_email_lesson_enabled ? 'true' : 'false';
                              updates.custom_texts['config.support_whatsapp_lesson_floating'] = localSettings.support_whatsapp_lesson_floating ? 'true' : 'false';

                              updates.custom_texts['config.support_whatsapp_preview_enabled'] = localSettings.support_whatsapp_preview_enabled ? 'true' : 'false';
                              updates.custom_texts['config.support_email_preview_enabled'] = localSettings.support_email_preview_enabled ? 'true' : 'false';
                              updates.custom_texts['config.support_whatsapp_preview_floating'] = localSettings.support_whatsapp_preview_floating ? 'true' : 'false';

                              // Configurações da página de Login
                              updates.support_whatsapp_login_enabled = !!localSettings.support_whatsapp_login_enabled;
                              updates.support_email_login_enabled = !!localSettings.support_email_login_enabled;
                              updates.show_support_login = !!(localSettings.support_whatsapp_login_enabled || localSettings.support_email_login_enabled);
                              updates.custom_texts['config.support_whatsapp_login_floating'] = localSettings.support_whatsapp_login_floating ? 'true' : 'false';
                            }

                            await updateSettings(updates);
                            setIsSavingPages(false);
                            toast.success('Alterações salvas com sucesso!');
                          }}
                          disabled={isSavingPages}
                          className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-green-600/20"
                        >
                          {isSavingPages ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                          SALVAR ALTERAÇÕES
                        </button>
                      </div>
                    </div>
                        {activePageTab === 'login' && (
                          <div className="space-y-8">
                            {/* Customização da Página de Login */}
                            <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                                    <LockIcon size={20} />
                                  </div>
                                  <div className="">
                                    <h4 className="font-bold text-white">Customização da Página de Login</h4>
                                    <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mt-0.5">Aparência, Textos e Mensagens de Erro</p>
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                                <div className="space-y-6">
                                  {/* 1. Estilo Botão Instalar */}
                                  <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Estilo Botão Instalar (Login)</label>
                                    <div className="flex p-1 bg-black rounded-xl border border-white/10 font-sans">
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_install_button_pulsing: 'pulsing' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_install_button_pulsing === 'pulsing' || localSettings?.login_install_button_pulsing === true ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        SUBINDO E DESCENDO
                                      </button>
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_install_button_pulsing: 'static' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_install_button_pulsing === 'static' || localSettings?.login_install_button_pulsing === false ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        ESTÁTICO
                                      </button>
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_install_button_pulsing: 'hidden' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_install_button_pulsing === 'hidden' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        NÃO APARECER
                                      </button>
                                    </div>
                                  </div>

                                  {/* 2. Exibição no Login */}
                                  <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Exibição no Login</label>
                                    <div className="flex p-1 bg-black rounded-xl border border-white/10 font-sans">
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_display_type: 'title' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_display_type === 'title' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        SÓ TÍTULO
                                      </button>
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_display_type: 'logo' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_display_type === 'logo' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        SÓ LOGO
                                      </button>
                                      <button 
                                        onClick={() => setLocalSettings({ ...localSettings, login_display_type: 'both' })}
                                        className={`flex-1 py-1.5 rounded-lg text-bold text-[10px] transition-all ${localSettings?.login_display_type === 'both' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                      >
                                        AMBOS
                                      </button>
                                    </div>
                                  </div>

                                  {/* 3. Logo (URL) */}
                                  <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Logo (URL)</label>
                                    <input 
                                      type="text" 
                                      value={localSettings?.logo_url || ''}
                                      onChange={(e) => setLocalSettings({ ...localSettings, logo_url: e.target.value })}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                                    />
                                  </div>

                                  {/* 4. Tamanho do Logo */}
                                  <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Tamanho do Logo (Altura em px)</label>
                                    <div className="flex items-center gap-4 p-4 bg-black/40 rounded-xl border border-white/5">
                                      <input 
                                        type="range" 
                                        min="20" 
                                        max="300"
                                        value={localSettings?.logo_height || 64}
                                        onChange={(e) => setLocalSettings({ ...localSettings, logo_height: parseInt(e.target.value) })}
                                        className="flex-1 accent-blue-500"
                                      />
                                      <span className="text-sm font-black text-white w-16 text-center tabular-nums">{localSettings?.logo_height || 64}px</span>
                                    </div>
                                  </div>

                                  {/* 5. Nome da Plataforma */}
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Nome da Plataforma</label>
                                      <span className="text-[10px] text-blue-400 font-mono">Exclusivo da Página de Login</span>
                                    </div>
                                    <input 
                                      type="text" 
                                      value={localSettings?.login_platform_name !== undefined 
                                        ? localSettings.login_platform_name 
                                        : (draftCustomTexts['auth.platform_name'] !== undefined 
                                            ? draftCustomTexts['auth.platform_name'] 
                                            : (settings.login_platform_name || settings.custom_texts?.['auth.platform_name'] || ''))}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setLocalSettings({ ...localSettings, login_platform_name: val });
                                        setDraftCustomTexts({ ...draftCustomTexts, 'auth.platform_name': val });
                                      }}
                                      placeholder="Nome da plataforma exclusivo para a tela de login"
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Nome específico exibido no título da tela de login. Salvo em variável separada, sem alterar o Nome da Aplicação / PWA da Identidade Visual Global.
                                    </p>
                                  </div>

                                  {/* 6. Cor da Letra do Nome da Plataforma */}
                                  <div className="space-y-2">
                                    <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Cor da Letra do Nome da Plataforma</label>
                                    <div className="flex flex-wrap items-center gap-3 p-3 bg-black/60 rounded-xl border border-white/10">
                                      <div className="flex items-center gap-2">
                                        <input 
                                          type="color" 
                                          value={draftCustomTexts['auth.title_color'] || settings.custom_texts?.['auth.title_color'] || '#ffffff'}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'auth.title_color': e.target.value })}
                                          className="w-9 h-9 rounded-lg bg-transparent border border-white/20 cursor-pointer p-0.5"
                                        />
                                        <input 
                                          type="text" 
                                          value={draftCustomTexts['auth.title_color'] !== undefined ? draftCustomTexts['auth.title_color'] : (settings.custom_texts?.['auth.title_color'] || '#ffffff')}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'auth.title_color': e.target.value })}
                                          placeholder="#ffffff"
                                          className="w-24 bg-black border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white uppercase font-mono focus:border-blue-500 outline-none"
                                        />
                                      </div>

                                      <div className="flex flex-wrap gap-1.5 items-center ml-auto">
                                        {[
                                          { name: 'Branco', color: '#ffffff' },
                                          { name: 'Dourado', color: '#f59e0b' },
                                          { name: 'Rosa / Rose', color: '#f43f5e' },
                                          { name: 'Primária', color: localSettings?.primary_color || settings.primary_color || '#ef4444' },
                                          { name: 'Esmeralda', color: '#10b981' },
                                          { name: 'Azul Céu', color: '#38bdf8' },
                                          { name: 'Púrpura', color: '#a855f7' },
                                        ].map((preset) => {
                                          const currentColor = (draftCustomTexts['auth.title_color'] || settings.custom_texts?.['auth.title_color'] || '#ffffff').toLowerCase();
                                          const isSelected = currentColor === preset.color.toLowerCase();
                                          return (
                                            <button
                                              key={preset.name + preset.color}
                                              type="button"
                                              title={preset.name}
                                              onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'auth.title_color': preset.color })}
                                              className={`w-6 h-6 rounded-md border transition-all cursor-pointer ${isSelected ? 'border-white scale-110 shadow-md ring-2 ring-white/30' : 'border-white/20 hover:scale-105 opacity-80 hover:opacity-100'}`}
                                              style={{ backgroundColor: preset.color }}
                                            />
                                          );
                                        })}
                                        <button
                                          type="button"
                                          onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'auth.title_color': '#ffffff' })}
                                          className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-md text-[10px] text-gray-400 hover:text-white transition-colors cursor-pointer"
                                          title="Redefinir para Branco Padrão"
                                        >
                                          Padrão
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Reordered custom_texts fields */}
                                  {[
                                    { key: 'auth.subtitle', label: 'Subtítulo do Login' },
                                    { key: 'auth.email', label: 'Label do E-mail' },
                                    { key: 'auth.password', label: 'Label da Senha' },
                                    { key: 'auth.login', label: 'Texto do Botão' },
                                    { key: 'auth.support_box', label: 'Título da Caixa de Suporte' },
                                    { key: 'auth.support_description', label: 'Descrição do Suporte', type: 'textarea' },
                                    { key: 'auth.whatsapp_label', label: 'Label do WhatsApp' },
                                    { key: 'auth.email_label', label: 'Label do E-mail Suporte' },
                                    { key: 'auth.disclaimer', label: 'Disclaimer (Rodapé)', type: 'textarea' },
                                    { key: 'auth.fill_this_field', label: 'Mensagem: Fill in this field' },
                                    { key: 'auth.invalid_email', label: 'Mensagem: E-mail inválido' },
                                    { key: 'auth.restricted_access', label: 'Título: Acesso Restrito' },
                                    { key: 'auth.restricted_access_msg', label: 'Mensagem de Acesso Restrito' },
                                    { key: 'auth.admin_identified', label: 'Mensagem: Acesso Administrativo', type: 'textarea' },
                                    { key: 'auth.verify_access', label: 'Botão: Verificar Acesso Adm' },
                                    { key: 'auth.user_not_found', label: 'Erro: Usuário não encontrado' },
                                    { key: 'auth.invalid_response', label: 'Erro: Falha no Servidor' },
                                    { key: 'auth.credentials_error', label: 'Erro: Credenciais Inválidas' },
                                    { key: 'auth.generic_error', label: 'Erro: Genérico' },
                                  ].map(field => (
                                    <div key={field.key} className="space-y-2">
                                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                      {field.type === 'textarea' ? (
                                        <textarea 
                                          value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.en[field.key] || '')}
                                          placeholder={languagePresets.en[field.key] || field.label}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none min-h-[80px]"
                                        />
                                      ) : (
                                        <input 
                                          type="text" 
                                          value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.en[field.key] || '')}
                                          placeholder={languagePresets.en[field.key] || field.label}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>

                                {/* Preview Area */}
                                <div className="space-y-6">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest text-center block">Preview Completo da Página de Login</label>
                                  <div className="rounded-[3rem] border-8 border-zinc-800 p-4 min-h-[750px] relative overflow-hidden shadow-2xl mx-auto max-w-[320px] pointer-events-none select-none" 
                                       style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                    
                                    {/* Background blur element like in the real login */}
                                    <div className="absolute inset-0 blur-3xl rounded-full opacity-20" style={{ backgroundColor: `${localSettings?.primary_color || settings.primary_color}` }} />

                                    <div className="relative z-10 flex flex-col items-center gap-6 h-full pt-10">
                                       {/* PWA Install Button Preview */}
                                       {(localSettings.login_install_button_pulsing !== 'hidden') && (
                                         <div 
                                           className={`w-full max-w-[240px] p-[1.2px] rounded-xl shadow-md ${(localSettings.login_install_button_pulsing === 'pulsing' || localSettings.login_install_button_pulsing === true) ? 'animate-float-smooth' : ''}`}
                                           style={{
                                             background: 'linear-gradient(135deg, #fbbf24 0%, #ffffff 50%, #f43f5e 100%)'
                                           }}
                                         >
                                           <div 
                                             className="w-full px-3 py-1.5 rounded-[11px] flex items-center justify-center gap-2.5 border border-amber-300/25 relative overflow-hidden"
                                             style={{
                                               background: 'linear-gradient(135deg, #2a2012 0%, #3c2e19 50%, #22190d 100%)'
                                             }}
                                           >
                                             <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/60 to-transparent pointer-events-none" />
                                             <div className="relative w-5 h-5 rounded-md bg-[#0f111c] border border-amber-300/70 shadow-[0_0_8px_rgba(251,191,36,0.4)] flex items-center justify-center shrink-0">
                                               <Smartphone size={10} className="text-white" />
                                               <div 
                                                 className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full flex items-center justify-center text-black"
                                                 style={{ background: 'linear-gradient(135deg, #fef08a 0%, #fbbf24 100%)' }}
                                               >
                                                 <Download size={4.5} strokeWidth={3.5} />
                                               </div>
                                             </div>
                                             <div className="flex flex-col text-left min-w-0">
                                               <span className="text-[7.5px] font-black uppercase tracking-wider text-white truncate">
                                                 {(draftCustomTexts['pwa.install_app'] || settings.custom_texts?.['pwa.install_app'] || languagePresets.pt['pwa.install_app'] || 'Instalar App').replace(/^[\p{Emoji}\p{Extended_Pictographic}\s]+/u, '').trim() || 'Instalar App'}
                                               </span>
                                               <span className="text-[6px] text-zinc-300 font-medium truncate leading-tight">
                                                 {draftCustomTexts['pwa.tap_to_add'] || settings.custom_texts?.['pwa.tap_to_add'] || languagePresets.pt['pwa.tap_to_add'] || 'Toque para adicionar à tela de início'}
                                               </span>
                                             </div>
                                           </div>
                                         </div>
                                       )}

                                       <div className="w-full bg-black/40 backdrop-blur-xl rounded-2xl border border-white/10 p-6 space-y-6">
                                         <div className="text-center">
                                           {(localSettings?.login_display_type === 'logo' || localSettings?.login_display_type === 'both') && localSettings?.logo_url ? (
                                             <img 
                                               src={localSettings.logo_url} 
                                               style={{ height: `${(localSettings?.logo_height || 64) / 2}px` }}
                                               className="mx-auto mb-4 object-contain" 
                                               referrerPolicy="no-referrer" 
                                             />
                                           ) : null}
                                            {(localSettings?.login_display_type === 'title' || localSettings?.login_display_type === 'both') && (
                                              <h2 className="text-base font-extrabold text-white tracking-tight mb-1 text-center">
                                                {localSettings?.login_platform_name || draftCustomTexts['auth.platform_name'] || settings.login_platform_name || settings.custom_texts?.['auth.platform_name'] || localSettings?.app_name || settings.app_name || 'Missing Trigger'}
                                              </h2>
                                            )}
                                           <p className="text-[9px] text-gray-400 mt-0.5 font-medium tracking-[0.12em] uppercase">
                                             {draftCustomTexts['auth.subtitle'] || settings.custom_texts?.['auth.subtitle'] || languagePresets.en['auth.subtitle']}
                                           </p>
                                         </div>

                                         <div className="space-y-3">
                                           <div className="w-full h-10 bg-white/5 border border-white/10 rounded-xl flex items-center px-4 text-[10px] text-gray-600 text-left">
                                             {draftCustomTexts['auth.email'] || settings.custom_texts?.['auth.email'] || languagePresets.en['auth.email'] || 'Email'}
                                           </div>
                                           <div className="w-full h-10 bg-white/5 border border-white/10 rounded-xl flex items-center px-4 text-[10px] text-gray-600 text-left">
                                             {draftCustomTexts['auth.password'] || settings.custom_texts?.['auth.password'] || languagePresets.en['auth.password'] || 'Password'}
                                           </div>
                                           <div className="w-full h-10 rounded-xl flex items-center justify-center text-[10px] font-black text-white uppercase tracking-widest shadow-xl" style={{ backgroundColor: localSettings?.primary_color || settings.primary_color }}>
                                             {draftCustomTexts['auth.login'] || settings.custom_texts?.['auth.login'] || languagePresets.en['auth.login'] || 'Sign In'}
                                             <ArrowRight size={14} className="ml-2" />
                                           </div>
                                         </div>

                                         <div className="pt-4 border-t border-white/5">
                                           <p className="text-[8px] text-gray-500 font-bold uppercase tracking-widest mb-3 text-center">
                                             {draftCustomTexts['auth.support_box'] || settings.custom_texts?.['auth.support_box'] || languagePresets.en['auth.support_box'] || 'Support'}
                                           </p>
                                           <div className="grid grid-cols-2 gap-2">
                                             <div className="flex items-center justify-center gap-1.5 py-2 bg-green-500/10 border border-green-500/20 rounded-lg text-green-500 text-[8px] font-black uppercase">
                                               <WhatsAppIcon size={10} /> {draftCustomTexts['auth.whatsapp_label'] || settings.custom_texts?.['auth.whatsapp_label'] || languagePresets.en['auth.whatsapp_label'] || 'WhatsApp'}
                                             </div>
                                             <div className="flex items-center justify-center gap-1.5 py-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-500 text-[8px] font-black uppercase">
                                               <Mail size={10} /> {draftCustomTexts['auth.email_label'] || settings.custom_texts?.['auth.email_label'] || languagePresets.en['auth.email_label'] || 'Email'}
                                             </div>
                                           </div>
                                         </div>
                                       </div>

                                       <div className="mt-auto px-4 pb-4">
                                         <p className="text-[8px] text-gray-600 text-center leading-tight">
                                           {draftCustomTexts['auth.disclaimer'] || settings.custom_texts?.['auth.disclaimer'] || languagePresets.en['auth.disclaimer'] || 'By signing in, you agree to our Terms of Use and Privacy Policy.'}
                                         </p>
                                       </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                    {activePageTab === 'nav' && (
                      <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                              <Languages size={20} />
                            </div>
                            <h4 className="font-bold text-white">Textos Gerais e Navegação</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              <h5 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Navegação</h5>
                              {[
                                { key: 'nav.home', label: 'Menu Início' },
                                { key: 'nav.community', label: 'Menu Comunidade' },
                                { key: 'nav.profile', label: 'Menu Perfil' },
                                { key: 'nav.admin', label: 'Botão Admin' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}

                              <h5 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mt-8 mb-4">Botões Globais</h5>
                              {[
                                { key: 'global.save', label: 'Botão Salvar' },
                                { key: 'global.cancel', label: 'Botão Cancelar' },
                                { key: 'global.delete', label: 'Botão Excluir' },
                                { key: 'global.back', label: 'Botão Voltar' },
                                { key: 'global.logout', label: 'Botão Sair' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="space-y-6">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview da Barra de App</label>
                              <div className="p-8 rounded-3xl border border-white/10 flex items-center justify-center" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="w-full max-w-[300px] bg-black/80 backdrop-blur-xl border border-white/10 rounded-2xl h-16 flex items-center justify-around px-4">
                                  <div className="flex flex-col items-center gap-1 text-blue-500">
                                    <Home size={18} />
                                    <span className="text-[8px] font-bold uppercase">{draftCustomTexts['nav.home'] || 'Início'}</span>
                                  </div>
                                  <div className="flex flex-col items-center gap-1 text-gray-500">
                                    <CommunityIcon size={18} />
                                    <span className="text-[8px] font-bold uppercase">{draftCustomTexts['nav.community'] || 'Comunidade'}</span>
                                  </div>
                                  <div className="flex flex-col items-center gap-1 text-gray-500">
                                    <UserIcon size={18} />
                                    <span className="text-[8px] font-bold uppercase">{draftCustomTexts['nav.profile'] || 'Perfil'}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'home' && (
                      <div className="space-y-8">
                        {/* 1. Opção Exibir Nome dos Cursos no Início */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center justify-between flex-wrap gap-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                                <Type size={20} />
                              </div>
                              <div>
                                <h4 className="font-bold text-white">Exibir Nome dos Cursos no Início</h4>
                                <p className="text-xs text-gray-400">
                                  Escolha se o nome dos cursos deve aparecer nos cards da tela inicial.
                                </p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={async () => {
                                setIsSavingSettings(true);
                                await updateSettings({ 
                                  show_course_titles_home: localSettings?.show_course_titles_home === true
                                });
                                setIsSavingSettings(false);
                              }}
                              disabled={isSavingSettings}
                              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg shadow-blue-600/20 cursor-pointer"
                            >
                              {isSavingSettings ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                              Salvar Configuração
                            </button>
                          </div>

                          <div className="flex items-center justify-between p-6 bg-zinc-900/30 border border-white/5 rounded-2xl flex-wrap gap-4">
                            <div className="space-y-1">
                              <h6 className="text-sm font-bold text-white uppercase italic tracking-tighter">
                                Exibir Nome do Curso
                              </h6>
                              <p className="text-[10px] text-gray-500 font-bold uppercase italic tracking-widest leading-relaxed">
                                {localSettings?.show_course_titles_home 
                                  ? 'Os nomes dos cursos estão VISÍVEIS na tela início.' 
                                  : 'Os nomes dos cursos estão OCULTOS na tela início (Padrão).'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setLocalSettings({ 
                                  ...localSettings, 
                                  show_course_titles_home: !localSettings?.show_course_titles_home
                                });
                              }}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
                                localSettings?.show_course_titles_home ? 'bg-blue-600' : 'bg-zinc-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  localSettings?.show_course_titles_home ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {/* Depoimentos na Home */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-6">
                          <div className="flex items-center justify-between flex-wrap gap-4">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-amber-500/20 rounded-lg text-amber-400">
                                <Sparkles size={20} />
                              </div>
                              <div>
                                <h4 className="font-bold text-white">Card & Botões de Depoimentos na Home</h4>
                                <p className="text-xs text-gray-400">
                                  Permite que as alunas enviem seus depoimentos e vejam histórias inspiradoras no final da tela inicial.
                                </p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={async () => {
                                setIsSavingSettings(true);
                                await updateSettings({ 
                                  enable_testimonials: localSettings?.enable_testimonials !== false,
                                  custom_texts: {
                                    ...settings.custom_texts,
                                    ...draftCustomTexts
                                  }
                                });
                                setIsSavingSettings(false);
                              }}
                              disabled={isSavingSettings}
                              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-black px-6 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
                            >
                              {isSavingSettings ? <Loader2 className="animate-spin text-black" size={18} /> : <Save size={18} />}
                              Salvar Configuração
                            </button>
                          </div>

                          <div className="flex items-center justify-between p-6 bg-zinc-900/30 border border-white/5 rounded-2xl flex-wrap gap-4">
                            <div className="space-y-1">
                              <h6 className="text-sm font-bold text-white uppercase italic tracking-tighter">
                                Exibir Card de Depoimentos na Home
                              </h6>
                              <p className="text-[10px] text-gray-500 font-bold uppercase italic tracking-widest leading-relaxed">
                                {localSettings?.enable_testimonials !== false
                                  ? 'O botão de depoimentos está HABILITADO na tela início (Padrão).' 
                                  : 'O botão de depoimentos está DESABILITADO na tela início.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setLocalSettings({ 
                                  ...localSettings, 
                                  enable_testimonials: localSettings?.enable_testimonials === false ? true : false
                                });
                              }}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none cursor-pointer ${
                                localSettings?.enable_testimonials !== false ? 'bg-amber-500' : 'bg-zinc-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  localSettings?.enable_testimonials !== false ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Text Customization for Testimonial Card and Buttons */}
                          <div className="pt-4 border-t border-white/5 space-y-5">
                            <h6 className="text-xs font-black text-gray-400 uppercase tracking-widest">
                              Personalização dos Textos e Botões
                            </h6>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Título Principal</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['home.testimonial_title'] !== undefined ? draftCustomTexts['home.testimonial_title'] : (settings.custom_texts?.['home.testimonial_title'] || 'Share Your Results')}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'home.testimonial_title': e.target.value })}
                                  placeholder="Share Your Results"
                                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:border-amber-400 outline-none"
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Subtítulo / Descrição</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['home.testimonial_subtitle'] !== undefined ? draftCustomTexts['home.testimonial_subtitle'] : (settings.custom_texts?.['home.testimonial_subtitle'] || 'Share your story and how this course helped you write a new chapter. Your story inspires our entire community!')}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'home.testimonial_subtitle': e.target.value })}
                                  placeholder="Share your story and how this course helped..."
                                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:border-amber-400 outline-none"
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Texto do Botão Principal (Enviar Depoimento)</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['home.testimonial_button'] !== undefined ? draftCustomTexts['home.testimonial_button'] : (settings.custom_texts?.['home.testimonial_button'] || 'Share my Results')}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'home.testimonial_button': e.target.value })}
                                  placeholder="Share my Results"
                                  className="w-full bg-black/50 border border-amber-500/30 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:border-amber-400 outline-none"
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">Texto do Botão Secundário (Ver Histórias)</label>
                                <input
                                  type="text"
                                  value={draftCustomTexts['home.read_testimonials_button'] !== undefined ? draftCustomTexts['home.read_testimonials_button'] : (settings.custom_texts?.['home.read_testimonials_button'] || 'Read Success Stories From Other Women')}
                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'home.read_testimonials_button': e.target.value })}
                                  placeholder="Read Success Stories From Other Women"
                                  className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-600 focus:border-amber-400 outline-none"
                                />
                              </div>
                            </div>

                            {/* Live Buttons Preview */}
                            <div className="p-5 rounded-2xl bg-black/40 border border-white/5 space-y-3 mt-4 text-center">
                              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Pré-visualização dos Botões</p>
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-black uppercase tracking-widest mx-auto">
                                <Heart size={11} className="text-amber-400 fill-amber-400 shrink-0" />
                                <span>{draftCustomTexts['home.testimonial_tag'] || settings.custom_texts?.['home.testimonial_tag'] || 'REAL STORIES'}</span>
                              </div>
                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-lg mx-auto">
                                <div className="flex-1 min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-zinc-950 font-black text-xs uppercase tracking-wider border border-amber-200/80 shadow-md">
                                  <span className="truncate">{draftCustomTexts['home.testimonial_button'] || settings.custom_texts?.['home.testimonial_button'] || 'Share my Results'}</span>
                                  <ArrowRight size={14} className="shrink-0" />
                                </div>
                                <div className="flex-1 min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-zinc-900 text-white font-black text-xs uppercase tracking-wider border border-white/15">
                                  <Heart size={14} className="text-amber-400 fill-amber-400 shrink-0" />
                                  <span className="truncate">{draftCustomTexts['home.read_testimonials_button'] || settings.custom_texts?.['home.read_testimonials_button'] || 'Read Success Stories From Other Women'}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 2. Banner Rotativo Premium */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                                <Layout size={20} />
                              </div>
                              <h4 className="font-bold text-white">Banner Rotativo Premium</h4>
                            </div>
                            <button 
                              onClick={async () => {
                                setIsSavingSettings(true);
                                await updateSettings({ 
                                  banner_images: localSettings.banner_images,
                                  banner_images_mobile: localSettings.banner_images_mobile || [],
                                  banner_interval: localSettings.banner_interval,
                                  banner_config: localSettings.banner_config,
                                  banner_config_mobile: localSettings.banner_config_mobile,
                                  banner_sync: localSettings.banner_sync !== false
                                });
                                setIsSavingSettings(false);
                              }}
                              disabled={isSavingSettings}
                              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20"
                            >
                              {isSavingSettings ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                              Salvar Configurações
                            </button>
                          </div>

                          <div className="flex items-center justify-between p-6 bg-zinc-900/30 border border-white/5 rounded-2xl flex-wrap gap-4">
                            <div className="space-y-1">
                              <h6 className="text-sm font-bold text-white uppercase italic tracking-tighter">Vincular Dispositivos</h6>
                              <p className="text-[10px] text-gray-500 font-bold uppercase italic tracking-widest leading-relaxed">
                                Quando ativado, as mesmas imagens serão usadas para Desktop e Celular.
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                const newSync = !(localSettings.banner_sync !== false);
                                setLocalSettings({ 
                                  ...localSettings, 
                                  banner_sync: newSync
                                });
                                if (newSync) {
                                  setActiveBannerPlatform('desktop');
                                  setBannerPreviewMode('desktop');
                                }
                              }}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                                (localSettings.banner_sync !== false) ? 'bg-blue-600' : 'bg-zinc-700'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  (localSettings.banner_sync !== false) ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              <div className="space-y-4">
                                <div className="flex justify-between items-center bg-black/20 p-2 rounded-xl border border-white/5">
                                  <div className="flex gap-2">
                                    <button 
                                      onClick={() => {
                                        setActiveBannerPlatform('desktop');
                                        setBannerPreviewMode('desktop');
                                      }}
                                      className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeBannerPlatform === 'desktop' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white'}`}
                                    >
                                      Desktop
                                    </button>
                                    <button 
                                      onClick={() => {
                                        setActiveBannerPlatform('mobile');
                                        setBannerPreviewMode('mobile');
                                      }}
                                      className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeBannerPlatform === 'mobile' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white'} ${localSettings.banner_sync !== false ? 'opacity-50 cursor-not-allowed' : ''}`}
                                      disabled={localSettings.banner_sync !== false}
                                      title={localSettings.banner_sync !== false ? 'Desative "Vincular Dispositivos" para editar o celular separadamente' : ''}
                                    >
                                      Celular
                                    </button>
                                  </div>
                                  <button 
                                    onClick={() => {
                                      const isMobile = activeBannerPlatform === 'mobile' && localSettings.banner_sync === false;
                                      const imagesKey = isMobile ? 'banner_images_mobile' : 'banner_images';
                                      const configKey = isMobile ? 'banner_config_mobile' : 'banner_config';
                                      
                                      const newImages = [...(localSettings?.[imagesKey] || []), ''];
                                      const newConfig = [...(localSettings?.[configKey] || [])];
                                      newConfig.push({ scale: 100, x: 50, y: 50, stretch: true });
                                      setLocalSettings({ ...localSettings, [imagesKey]: newImages, [configKey]: newConfig });
                                    }}
                                    className="text-xs font-bold text-blue-500 hover:text-blue-600 flex items-center gap-1"
                                  >
                                    <Plus size={14} /> Adicionar
                                  </button>
                                </div>
                                
                                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                  {(() => {
                                    const isMobile = activeBannerPlatform === 'mobile' && localSettings.banner_sync === false;
                                    const images = isMobile ? (localSettings?.banner_images_mobile || []) : (localSettings?.banner_images || []);
                                    const configs = isMobile ? (localSettings?.banner_config_mobile || []) : (localSettings?.banner_config || []);

                                    return images.map((url: string, index: number) => (
                                    <div key={index} className="space-y-3 p-4 bg-black/40 rounded-2xl border border-white/5 relative group">
                                      <div className="flex gap-2">
                                        <div className="flex flex-col gap-1 pr-2 border-r border-white/5">
                                          <button 
                                            onClick={() => {
                                              if (index === 0) return;
                                              const newImages = [...images];
                                              const newConfig = [...configs];
                                              [newImages[index], newImages[index-1]] = [newImages[index-1], newImages[index]];
                                              [newConfig[index], newConfig[index-1]] = [newConfig[index-1], newConfig[index]];
                                              if (isMobile) {
                                                setLocalSettings({ ...localSettings, banner_images_mobile: newImages, banner_config_mobile: newConfig });
                                              } else {
                                                setLocalSettings({ ...localSettings, banner_images: newImages, banner_config: newConfig });
                                              }
                                            }}
                                            className={`p-1 hover:bg-white/10 rounded-lg transition-all ${index === 0 ? 'opacity-20 cursor-not-allowed' : 'text-blue-500'}`}
                                            title="Subir"
                                          >
                                            <ArrowUp size={14} />
                                          </button>
                                          <button 
                                            onClick={() => {
                                              if (index === images.length - 1) return;
                                              const newImages = [...images];
                                              const newConfig = [...configs];
                                              [newImages[index], newImages[index+1]] = [newImages[index+1], newImages[index]];
                                              [newConfig[index], newConfig[index+1]] = [newConfig[index+1], newConfig[index]];
                                              if (isMobile) {
                                                setLocalSettings({ ...localSettings, banner_images_mobile: newImages, banner_config_mobile: newConfig });
                                              } else {
                                                setLocalSettings({ ...localSettings, banner_images: newImages, banner_config: newConfig });
                                              }
                                            }}
                                            className={`p-1 hover:bg-white/10 rounded-lg transition-all ${index === localSettings.banner_images.length - 1 ? 'opacity-20 cursor-not-allowed' : 'text-blue-500'}`}
                                            title="Descer"
                                          >
                                            <ArrowDown size={14} />
                                          </button>
                                        </div>

                                        <div className="flex-1 space-y-2">
                                          <div className="relative group/input">
                                            <input 
                                              type="text" 
                                              value={url}
                                              onFocus={() => setEditingBannerIndex(index)}
                                              onChange={(e) => {
                                                const newImages = [...images];
                                                newImages[index] = e.target.value;
                                                if (isMobile) {
                                                  setLocalSettings({ ...localSettings, banner_images_mobile: newImages });
                                                } else {
                                                  setLocalSettings({ ...localSettings, banner_images: newImages });
                                                }
                                              }}
                                              className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:border-blue-500 outline-none transition-all pr-12"
                                              placeholder="URL da imagem..."
                                            />
                                            <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-20 pointer-events-none group-focus-within/input:opacity-100 transition-opacity">
                                              <ArrowRight size={14} className="text-blue-500" />
                                            </div>
                                          </div>
                                          <div className="relative group/link">
                                            <input 
                                              type="text" 
                                              value={configs?.[index]?.link || ''}
                                              onFocus={() => setEditingBannerIndex(index)}
                                              onChange={(e) => {
                                                const newConfig = [...configs];
                                                if (!newConfig[index]) newConfig[index] = { scale: 100, x: 50, y: 50, stretch: true };
                                                newConfig[index].link = e.target.value;
                                                if (isMobile) {
                                                  setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                                } else {
                                                  setLocalSettings({ ...localSettings, banner_config: newConfig });
                                                }
                                              }}
                                              className="w-full bg-black/60 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:border-blue-500 outline-none transition-all pl-10"
                                              placeholder="Link de redirecionamento (Ex: https://...)"
                                            />
                                            <div className="absolute left-3 top-1/2 -translate-y-1/2 opacity-20">
                                              <ExternalLink size={14} className="text-gray-400 group-focus-within/link:text-blue-500 transition-colors" />
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                          <button 
                                            onClick={() => {
                                              const newImages = images.filter((_: any, i: number) => i !== index);
                                              const newConfig = configs.filter((_: any, i: number) => i !== index);
                                              if (isMobile) {
                                                setLocalSettings({ ...localSettings, banner_images_mobile: newImages, banner_config_mobile: newConfig });
                                              } else {
                                                setLocalSettings({ ...localSettings, banner_images: newImages, banner_config: newConfig });
                                              }
                                            }}
                                            className="p-3 text-red-500 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20"
                                            title="Excluir Lâmina"
                                          >
                                            <Trash2 size={16} />
                                          </button>
                                        </div>
                                      </div>

                                      <div className="flex flex-col gap-2">
                                        <button 
                                          onClick={() => setEditingBannerIndex(index)}
                                          className={`w-full p-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${editingBannerIndex === index ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-black/20 text-gray-500 hover:text-white border border-white/5 font-semibold transition-all'}`}
                                          title="Editar no Preview"
                                        >
                                          <Eye size={14} />
                                          <span className="text-[10px] font-black uppercase whitespace-nowrap tracking-widest leading-none">VER IMAGEM NO PREVIEW</span>
                                        </button>
                                      </div>

                                      {url && (
                                          <div className={`space-y-3 pt-2 border-t border-white/5 ${configs?.[index]?.stretch ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
                                            {configs?.[index]?.stretch && (
                                              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 backdrop-blur-[2px] rounded-2xl">
                                                <div className="flex flex-col items-center gap-2">
                                                  <Layout size={20} className="text-blue-500" />
                                                  <span className="text-[10px] font-black uppercase text-white tracking-[0.2em]">Modo Foto 100% Ativo</span>
                                                  <button 
                                                    onClick={() => {
                                                      const newConfig = [...configs];
                                                      if (newConfig[index]) newConfig[index].stretch = false;
                                                      if (isMobile) {
                                                        setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                                      } else {
                                                        setLocalSettings({ ...localSettings, banner_config: newConfig });
                                                      }
                                                    }}
                                                    className="px-4 py-1.5 bg-blue-600 rounded-full text-[8px] font-black uppercase text-white hover:bg-blue-500 transition-all pointer-events-auto"
                                                  >
                                                    Habilitar Ajustes Profissionais
                                                  </button>
                                                </div>
                                              </div>
                                            )}
                                            <div className="grid grid-cols-3 gap-2">
                                            <div className="space-y-1">
                                              <div className="flex justify-between text-[8px] font-black uppercase text-gray-500 tracking-widest">
                                                <span>Zoom</span>
                                                <span>{(configs?.[index]?.scale || 100)}%</span>
                                              </div>
                                              <input 
                                                type="range" min="100" max="250" step="1"
                                                value={configs?.[index]?.scale || 100}
                                                onChange={(e) => {
                                                  const newConfig = [...configs];
                                                  if (!newConfig[index]) newConfig[index] = { scale: 100, x: 50, y: 50 };
                                                  newConfig[index].scale = parseInt(e.target.value);
                                                  if (isMobile) {
                                                    setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                                  } else {
                                                    setLocalSettings({ ...localSettings, banner_config: newConfig });
                                                  }
                                                }}
                                                className="w-full accent-blue-500 h-1 bg-black rounded-lg appearance-none cursor-pointer"
                                              />
                                            </div>
                                            <div className="space-y-1">
                                              <div className="flex justify-between text-[8px] font-black uppercase text-gray-500 tracking-widest">
                                                <span>Posição X</span>
                                                <span>{(configs?.[index]?.x || 50)}%</span>
                                              </div>
                                              <input 
                                                type="range" min="0" max="100" step="1"
                                                value={configs?.[index]?.x || 50}
                                                onChange={(e) => {
                                                  const newConfig = [...configs];
                                                  if (!newConfig[index]) newConfig[index] = { scale: 100, x: 50, y: 50 };
                                                  newConfig[index].x = parseInt(e.target.value);
                                                  if (isMobile) {
                                                    setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                                  } else {
                                                    setLocalSettings({ ...localSettings, banner_config: newConfig });
                                                  }
                                                }}
                                                className="w-full accent-blue-500 h-1 bg-black rounded-lg appearance-none cursor-pointer"
                                              />
                                            </div>
                                            <div className="space-y-1">
                                              <div className="flex justify-between text-[8px] font-black uppercase text-gray-500 tracking-widest">
                                                <span>Posição Y</span>
                                                <span>{(configs?.[index]?.y || 50)}%</span>
                                              </div>
                                              <input 
                                                type="range" min="0" max="100" step="1"
                                                value={configs?.[index]?.y || 50}
                                                onChange={(e) => {
                                                  const newConfig = [...configs];
                                                  if (!newConfig[index]) newConfig[index] = { scale: 100, x: 50, y: 50 };
                                                  newConfig[index].y = parseInt(e.target.value);
                                                  if (isMobile) {
                                                    setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                                  } else {
                                                    setLocalSettings({ ...localSettings, banner_config: newConfig });
                                                  }
                                                }}
                                                className="w-full accent-blue-500 h-1 bg-black rounded-lg appearance-none cursor-pointer"
                                              />
                                            </div>
                                          </div>
                                          
                                          <button 
                                            onClick={() => {
                                              const isMobile = activeBannerPlatform === 'mobile' && localSettings.banner_sync === false;
                                              const configs = isMobile ? (localSettings.banner_config_mobile || []) : (localSettings.banner_config || []);
                                              const newConfig = [...configs];
                                              if (!newConfig[index]) newConfig[index] = { scale: 100, x: 50, y: 50, stretch: true };
                                              newConfig[index].stretch = !newConfig[index].stretch;
                                              // If stretching, reset zoom and position
                                              if (newConfig[index].stretch) {
                                                newConfig[index].scale = 100;
                                                newConfig[index].x = 50;
                                                newConfig[index].y = 50;
                                              }
                                              if (isMobile) {
                                                setLocalSettings({ ...localSettings, banner_config_mobile: newConfig });
                                              } else {
                                                setLocalSettings({ ...localSettings, banner_config: newConfig });
                                              }
                                            }}
                                            className={`w-full p-2.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all mt-2 ${configs?.[index]?.stretch ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/40' : 'bg-white/5 text-gray-500 border-white/10 hover:bg-white/10 hover:border-blue-500/30'}`}
                                          >
                                            <Layout size={14} />
                                            <span className="text-[10px] font-black uppercase whitespace-nowrap tracking-widest leading-none">Imagem tamanho original, clique para editar</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  ));
                                })()}
                                </div>
                              </div>

                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Tempo de Rotação (Segundos)</label>
                                <div className="flex items-center gap-4">
                                  <input 
                                    type="number" 
                                    step="0.1"
                                    min="0.1"
                                    value={+(localSettings?.banner_interval / 1000).toFixed(1) || 5.0}
                                    onChange={(e) => setLocalSettings({ ...localSettings, banner_interval: Math.round(parseFloat(e.target.value) * 1000) || 5000 })}
                                    className="w-32 bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none font-mono"
                                    placeholder="5.0"
                                  />
                                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em] italic">Segundos</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-6">
                              <div className="flex items-center justify-between">
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview em Tempo Real</label>
                                <div className="flex bg-black p-1 rounded-lg border border-white/5">
                                  <button 
                                    onClick={() => setBannerPreviewMode('desktop')}
                                    className={`px-3 py-1.5 rounded-md text-[8px] font-black uppercase flex items-center gap-1.5 transition-all ${bannerPreviewMode === 'desktop' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                  >
                                    <Monitor size={12} /> Desktop
                                  </button>
                                  <button 
                                    onClick={() => setBannerPreviewMode('mobile')}
                                    className={`px-3 py-1.5 rounded-md text-[8px] font-black uppercase flex items-center gap-1.5 transition-all ${bannerPreviewMode === 'mobile' ? 'bg-blue-600 text-white' : 'text-gray-500'}`}
                                  >
                                    <Smartphone size={12} /> Mobile
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-center p-4 bg-black/40 rounded-3xl border border-white/5 min-h-[500px]">
                                {bannerPreviewMode === 'mobile' ? (
                                  /* Mobile Frame (iPhone-like) */
                                  <div className="relative w-[280px] h-[580px] bg-zinc-900 rounded-[3rem] border-[8px] border-zinc-800 shadow-2xl overflow-hidden ring-1 ring-white/10 shrink-0">
                                    {/* Speaker/Notch */}
                                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-800 rounded-b-2xl z-30" />
                                    
                                    {/* App Layout Simulation */}
                                    <div className="absolute inset-0 bg-bg-main overflow-hidden pb-20">
                                      {/* Banner Container */}
                                      <div className="relative w-full h-[65%] bg-zinc-800 overflow-hidden group">
                                        
                                        {/* Overlay Header (Sino, Nome, Sair) - Injected inside the banner container per user request */}
                                        <div className="absolute top-0 left-0 right-0 h-16 flex items-center px-4 justify-between z-30 pointer-events-none">
                                          <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-zinc-900/40 backdrop-blur-md border border-white/10 flex items-center justify-center overflow-hidden">
                                              <UserIcon size={16} className="text-white/40" />
                                            </div>
                                            <div className="flex flex-col">
                                              <span className="text-[10px] font-black italic tracking-tighter text-white uppercase italic drop-shadow-lg leading-none">{user.email?.split('@')[0] || 'Usuária'}</span>
                                            </div>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <div className="w-8 h-8 flex items-center justify-center text-white bg-black/20 backdrop-blur-md rounded-full border border-white/5"><Bell size={14} /></div>
                                            <div className="w-8 h-8 flex items-center justify-center text-white bg-red-500/20 backdrop-blur-md rounded-full border border-red-500/20"><X size={14} /></div>
                                          </div>
                                        </div>

                                        {(() => {
                                          const isMobilePreview = bannerPreviewMode === 'mobile' && localSettings.banner_sync === false;
                                          const previewImages = isMobilePreview ? (localSettings.banner_images_mobile || []) : (localSettings.banner_images || []);
                                          const previewConfigs = isMobilePreview ? (localSettings.banner_config_mobile || []) : (localSettings.banner_config || []);
                                          const currentConfig = previewConfigs[editingBannerIndex ?? 0];

                                          return previewImages.length > 0 ? (
                                          <>
                                            {/* Translucent Drag Overlay */}
                                            {!currentConfig?.stretch && (
                                              <div 
                                                className="absolute inset-0 z-10 cursor-move"
                                                onPointerDown={(e) => {
                                                  const target = e.currentTarget as HTMLDivElement;
                                                  target.setPointerCapture(e.pointerId);
                                                  (target as any)._panStart = { 
                                                    x: e.clientX, 
                                                    y: e.clientY,
                                                    startX: currentConfig?.x || 50,
                                                    startY: currentConfig?.y || 50
                                                  };
                                                }}
                                                onPointerMove={(e) => {
                                                  if (!(e.currentTarget as any)._panStart) return;
                                                  const start = (e.currentTarget as any)._panStart;
                                                  const dx = e.clientX - start.x;
                                                  const dy = e.clientY - start.y;
                                                  
                                                  const idx = editingBannerIndex ?? 0;
                                                  const newConfigs = [...previewConfigs];
                                                  if (!newConfigs[idx]) newConfigs[idx] = { scale: 100, x: 50, y: 50 };
                                                  
                                                  const scale = (newConfigs[idx].scale || 100) / 100;
                                                  // Sensitivity updated for 65% height
                                                  newConfigs[idx].x = Math.max(0, Math.min(100, start.startX - (dx / (1.5 * 280 / scale)) * 100));
                                                  newConfigs[idx].y = Math.max(0, Math.min(100, start.startY - (dy / (1.5 * (580 * 0.65) / scale)) * 100));
                                                  
                                                  if (isMobilePreview) {
                                                    setLocalSettings({ ...localSettings, banner_config_mobile: newConfigs });
                                                  } else {
                                                    setLocalSettings({ ...localSettings, banner_config: newConfigs });
                                                  }
                                                }}
                                                onPointerUp={(e) => {
                                                  (e.currentTarget as any)._panStart = null;
                                                  e.currentTarget.releasePointerCapture(e.pointerId);
                                                }}
                                              />
                                            )}
                                            <motion.img 
                                              src={previewImages[editingBannerIndex ?? 0] || 'https://images.unsplash.com/photo-1555252333-9f8e92e65ee9'} 
                                              style={{ 
                                                objectFit: currentConfig?.stretch ? 'fill' : 'cover',
                                                width: '100%',
                                                height: '100%',
                                                scale: currentConfig?.stretch ? 1 : (currentConfig?.scale || 100) / 100,
                                                objectPosition: currentConfig?.stretch ? 'center' : `${currentConfig?.x || 50}% ${currentConfig?.y || 50}%`,
                                                transformOrigin: 'center center'
                                              }}
                                              className="transition-all duration-75 select-none"
                                              referrerPolicy="no-referrer"
                                            />
                                            {/* Drag hint overlay */}
                                            {!currentConfig?.stretch && (
                                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                <div className="bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
                                                  <Zap size={10} className="text-yellow-400" />
                                                  <span className="text-[8px] font-black uppercase text-white tracking-widest leading-none italic">Arraste para Enquadrar</span>
                                                </div>
                                              </div>
                                            )}
                                          </>
                                        ) : (
                                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 opacity-20">
                                            <ImageOff size={32} />
                                            <p className="text-[8px] font-black uppercase">Sem Imagem</p>
                                          </div>
                                        );
                                      })()}
                                        <div className="absolute inset-0 bg-gradient-to-t from-bg-main via-transparent to-transparent opacity-90 pointer-events-none" />
                                        <div className="absolute inset-0 bg-gradient-to-b from-bg-main/60 via-transparent to-transparent pointer-events-none" />
                                      </div>

                                      {/* Content simulation (Fixed, no scroll) */}
                                      <div className="p-6 space-y-6">
                                        <div className="flex gap-4 overflow-hidden">
                                          {[1,2,3].map(i => (
                                            <div key={i} className="w-32 h-44 rounded-xl bg-zinc-800/50 shrink-0 border border-white/5" />
                                          ))}
                                        </div>
                                        <div className="space-y-3">
                                          <div className="w-2/3 h-3 bg-zinc-800/50 rounded-full" />
                                          <div className="w-full h-1.5 bg-zinc-800/20 rounded-full" />
                                          <div className="w-5/6 h-1.5 bg-zinc-800/20 rounded-full" />
                                        </div>
                                      </div>
                                    </div>
                                    
                                    {/* Bottom Indicator */}
                                    <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-white/20 rounded-full" />
                                  </div>
                                ) : (
                                  /* Desktop Frame (Laptop-like) */
                                  <div className="w-full max-w-[850px] space-y-2 shrink-0">
                                    <div className="relative aspect-video bg-zinc-900 rounded-2xl border-[12px] border-zinc-800 shadow-2xl overflow-hidden ring-1 ring-white/10">
                                      {/* Web Browser UI */}
                                      <div className="h-8 bg-zinc-800 flex items-center px-4 gap-2 z-30 relative">
                                        <div className="flex gap-1.5">
                                          <div className="w-2 h-2 rounded-full bg-red-500/40" />
                                          <div className="w-2 h-2 rounded-full bg-amber-500/40" />
                                          <div className="w-2 h-2 rounded-full bg-green-500/40" />
                                        </div>
                                        <div className="flex-1 h-5 bg-black/20 rounded-md mx-4" />
                                      </div>

                                      <div className="absolute inset-0 mt-8 bg-bg-main overflow-hidden flex flex-col">
                                        {/* Site Navigation Overlay */}
                                        <div className="h-16 flex items-center px-12 justify-between z-30 absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent">
                                          <div className="flex items-center gap-8">
                                            <div className="flex gap-8 items-center">
                                              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">Início</div>
                                              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">Comunidade</div>
                                              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">Perfil</div>
                                            </div>
                                          </div>
                                          <div className="flex gap-6 items-center">
                                            <Bell size={18} className="text-white/40" />
                                            <div className="flex items-center gap-3 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 backdrop-blur-md">
                                              <div className="w-6 h-6 rounded-full bg-blue-500 overflow-hidden flex items-center justify-center border border-primary/30">
                                                <UserIcon size={12} className="text-white" />
                                              </div>
                                              <span className="text-[10px] font-bold tracking-tight text-white uppercase italic truncate max-w-[100px] leading-none">NOME USUÁRIO</span>
                                            </div>
                                            <div className="flex items-center gap-2 bg-white/5 hover:bg-red-500/10 px-3 py-1.5 rounded-full border border-white/5 transition-all">
                                              <LogOut size={14} className="text-red-500/60" />
                                              <span className="text-[10px] font-black text-white/40 uppercase leading-none">Sair</span>
                                            </div>
                                          </div>
                                        </div>

                                        {/* The Banner (exactly 75% height of frame) */}
                                        <div className="relative w-full h-[75%] bg-zinc-800 overflow-hidden group">
                                          {(() => {
                                            const isDesktopPreview = bannerPreviewMode === 'desktop' || localSettings.banner_sync !== false;
                                            const previewImages = isDesktopPreview ? (localSettings.banner_images || []) : (localSettings.banner_images_mobile || []);
                                            const previewConfigs = isDesktopPreview ? (localSettings.banner_config || []) : (localSettings.banner_config_mobile || []);
                                            const currentConfig = previewConfigs[editingBannerIndex ?? 0];

                                            return previewImages.length > 0 ? (
                                              <>
                                                {/* Drag Overlay */}
                                                {!currentConfig?.stretch && (
                                                  <div 
                                                    className="absolute inset-0 z-10 cursor-move"
                                                    onPointerDown={(e) => {
                                                      const target = e.currentTarget as HTMLDivElement;
                                                      target.setPointerCapture(e.pointerId);
                                                      (target as any)._panStart = { 
                                                        x: e.clientX, 
                                                        y: e.clientY,
                                                        startX: currentConfig?.x || 50,
                                                        startY: currentConfig?.y || 50
                                                      };
                                                    }}
                                                    onPointerMove={(e) => {
                                                      if (!(e.currentTarget as any)._panStart) return;
                                                      const start = (e.currentTarget as any)._panStart;
                                                      const dx = e.clientX - start.x;
                                                      const dy = e.clientY - start.y;
                                                      
                                                      const idx = editingBannerIndex ?? 0;
                                                      const newConfigs = [...previewConfigs];
                                                      if (!newConfigs[idx]) newConfigs[idx] = { scale: 100, x: 50, y: 50 };
                                                      
                                                      const scale = (newConfigs[idx].scale || 100) / 100;
                                                      newConfigs[idx].x = Math.max(0, Math.min(100, start.startX - (dx / (1.5 * 850 / scale)) * 100));
                                                      newConfigs[idx].y = Math.max(0, Math.min(100, start.startY - (dy / (1.5 * 450 * 0.75 / scale)) * 100));
                                                      
                                                      if (bannerPreviewMode === 'desktop' || localSettings.banner_sync !== false) {
                                                        setLocalSettings({ ...localSettings, banner_config: newConfigs });
                                                      } else {
                                                        setLocalSettings({ ...localSettings, banner_config_mobile: newConfigs });
                                                      }
                                                    }}
                                                    onPointerUp={(e) => {
                                                      (e.currentTarget as any)._panStart = null;
                                                      e.currentTarget.releasePointerCapture(e.pointerId);
                                                    }}
                                                  />
                                                )}
                                                <motion.img 
                                                  src={previewImages[editingBannerIndex ?? 0] || 'https://images.unsplash.com/photo-1555252333-9f8e92e65ee9'} 
                                                  style={{ 
                                                    objectFit: currentConfig?.stretch ? 'fill' : 'cover',
                                                    width: '100%',
                                                    height: '100%',
                                                    scale: currentConfig?.stretch ? 1 : (currentConfig?.scale || 100) / 100,
                                                    objectPosition: currentConfig?.stretch ? 'center' : `${currentConfig?.x || 50}% ${currentConfig?.y || 50}%`,
                                                    transformOrigin: 'center center'
                                                  }}
                                                  className="transition-all duration-75 select-none"
                                                  referrerPolicy="no-referrer"
                                                />
                                                {!currentConfig?.stretch && (
                                                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                                    <div className="bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10 flex items-center gap-2">
                                                      <Zap size={12} className="text-yellow-400" />
                                                      <span className="text-[10px] font-black uppercase text-white tracking-widest leading-none italic">Arraste para Enquadrar</span>
                                                    </div>
                                                  </div>
                                                )}
                                              </>
                                            ) : (
                                              <div className="w-full h-full flex flex-col items-center justify-center gap-2 opacity-20">
                                                <ImageOff size={32} />
                                                <p className="text-xs font-black uppercase">Sem Imagem</p>
                                              </div>
                                            );
                                          })()}
                                          <div className="absolute inset-0 bg-gradient-to-t from-bg-main via-transparent to-transparent opacity-90" />
                                          <div className="absolute inset-0 bg-gradient-to-b from-bg-main/40 via-transparent to-transparent" />
                                        </div>

                                        {/* Content Area (Fixed) */}
                                        <div className="px-12 py-12 grid grid-cols-4 gap-8 overflow-hidden">
                                          {[1,2,3,4].map(i => (
                                            <div key={i} className="aspect-[3/4] rounded-2xl bg-zinc-800/50 border border-white/5" />
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="w-1/3 h-2 bg-zinc-800 mx-auto rounded-b-xl" />
                                    <div className="w-1/2 h-1 bg-zinc-800/40 mx-auto rounded-full" />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 3. Textos do Início */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/20 rounded-lg text-primary">
                              <ShoppingBag size={20} />
                            </div>
                            <h4 className="font-bold text-white">Textos do Início</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              {[
                                { key: 'dashboard.courses_paid', label: 'Título Cursos Pagos' },
                                { key: 'dashboard.courses_free', label: 'Título Produto Principal' },
                                { key: 'dashboard.courses_bonus', label: 'Título Cursos Bônus' },
                                { key: 'badge.locked', label: 'Badge Curso Bloqueado' },
                                { key: 'cta.unlock', label: 'Botão Curso Bloqueado' },
                                { key: 'badge.new', label: 'Badge Começar (Não Iniciado)' },
                                { key: 'cta.new', label: 'Botão Começar (Não Iniciado)' },
                                { key: 'badge.in_progress', label: 'Badge Em Andamento' },
                                { key: 'cta.in_progress', label: 'Botão Retomar Aula' },
                                { key: 'badge.completed', label: 'Badge Concluído' },
                                { key: 'cta.completed', label: 'Botão Assistir Novamente' },
                                { key: 'course.progresso', label: 'Label de Progresso' },
                                { key: 'course.exclusive_content', label: 'Texto Conteúdo Exclusivo' },
                                { key: 'dashboard.resume_label', label: 'Texto Retomar Aula (Topo)' },
                                { key: 'gamification.ranking_label', label: 'Texto Botão Ranking' },
                                { key: 'gamification.level_up', label: 'Texto Level Up' },
                                { key: 'gamification.level_short', label: 'Prefixo de Nível (Ex: Lvl, Nível)' },
                                { key: 'gamification.modal_title', label: 'Título Modal Nível (variável {level})' },
                                { key: 'gamification.progress_label', label: 'Texto Subtítulo Modal (variável {progress})' },
                                { key: 'gamification.next_achievement', label: 'Texto Próxima Conquista' },
                                { key: 'gamification.continue_journey', label: 'Texto Botão Continuar' },
                                { key: 'gamification.level_0_label', label: 'Label Nível 0' },
                                { key: 'gamification.level_1_label', label: 'Label Nível 1' },
                                { key: 'gamification.level_2_label', label: 'Label Nível 2' },
                                { key: 'gamification.level_3_label', label: 'Label Nível 3' },
                                { key: 'gamification.level_4_label', label: 'Label Nível 4' },
                                { key: 'gamification.level_5_label', label: 'Label Nível 5' },
                                { key: 'gamification.level_0_req', label: 'Objetivo Nível 0' },
                                { key: 'gamification.level_1_req', label: 'Objetivo Nível 1' },
                                { key: 'gamification.level_2_req', label: 'Objetivo Nível 2' },
                                { key: 'gamification.level_3_req', label: 'Objetivo Nível 3' },
                                { key: 'gamification.level_4_req', label: 'Objetivo Nível 4' },
                                { key: 'gamification.level_5_req', label: 'Objetivo Nível 5' },
                                { key: 'dashboard.empty_locked', label: 'Mensagem Sem Cursos' },
                                { key: 'dashboard.empty_all_unlocked', label: 'Mensagem Todos Liberados' },
                                { key: 'dashboard.loading_error', label: 'Erro: Carregar Conteúdos' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={languagePresets.pt[field.key] || field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="space-y-6">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview das Vitrines</label>
                              <div className="p-6 rounded-3xl border border-white/10 space-y-8 h-full overflow-hidden min-h-[400px]" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="space-y-3">
                                  <h5 className="text-xs font-black text-white uppercase italic tracking-tighter">
                                    {draftCustomTexts['dashboard.courses_paid'] || 'Meus Cursos'}
                                  </h5>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div className="aspect-[2/3] bg-white/5 rounded-lg" />
                                    <div className="aspect-[2/3] bg-white/5 rounded-lg" />
                                    <div className="aspect-[2/3] bg-white/5 rounded-lg" />
                                  </div>
                                </div>
                                <div className="space-y-3 opacity-40">
                                  <h5 className="text-[10px] font-black text-white uppercase italic tracking-tighter">
                                    {draftCustomTexts['dashboard.courses_free'] || 'Produtos Principais'}
                                  </h5>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div className="aspect-[2/3] bg-white/5 rounded-lg border border-white/5" />
                                    <div className="aspect-[2/3] bg-white/5 rounded-lg border border-white/5" />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'support' && (
                      <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-green-500/20 rounded-lg text-green-500">
                                <MessageSquare size={20} />
                              </div>
                              <h4 className="font-bold text-white tracking-tight italic uppercase">Configurações de Suporte</h4>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 text-zinc-100">
                            <div className="space-y-8">
                              <div className="space-y-4">
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest leading-none">Informações de Contato</label>
                                <div className="p-6 bg-blue-500/5 border border-blue-500/20 rounded-2xl flex items-start gap-4">
                                  <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500 shrink-0">
                                    <Info size={16} />
                                  </div>
                                  <div className="space-y-1">
                                    <p className="text-sm font-bold text-white leading-tight">Gestão Centralizada</p>
                                    <p className="text-xs text-blue-500/80 leading-relaxed font-medium">As informações de contato (WhatsApp e E-mail) agora são alteradas na aba <strong>Configurações Gerais</strong> para maior segurança e praticidade.</p>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-4">
                                <div className="space-y-1">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest leading-none">Páginas de Exibição</label>
                                  <p className="text-[10px] font-bold text-zinc-500 italic">Selecione o que deve aparecer em cada página</p>
                                </div>
                                
                                <div className="grid grid-cols-1 gap-3">
                                  {[
                                    { id: 'login', label: 'Página de Login' },
                                    { id: 'home', label: 'Página de Início' },
                                    { id: 'course', label: 'Página de Cursos' },
                                    { id: 'lesson', label: 'Página de Aula' },
                                    { id: 'community', label: 'Página Comunidade' },
                                    { id: 'profile', label: 'Página Perfil' },
                                    { id: 'preview', label: 'Página Preview de Compra' }
                                  ].map(page => (
                                    <div key={page.id} className="p-4 bg-black/30 rounded-2xl border border-white/5 flex flex-col gap-4 group">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                          <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                                          <span className="text-xs font-bold text-zinc-300 uppercase tracking-tight group-hover:text-white transition-colors">{page.label}</span>
                                        </div>
                                      </div>
                                      
                                      <div className="flex flex-wrap gap-2">
                                        <button
                                          onClick={() => setLocalSettings({ ...localSettings, [`support_whatsapp_${page.id}_floating`]: !localSettings[`support_whatsapp_${page.id}_floating`] })}
                                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border ${localSettings?.[`support_whatsapp_${page.id}_floating`] ? 'bg-green-500 text-white border-green-600 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-white/5 border-white/5 text-zinc-600 hover:text-zinc-400'}`}
                                        >
                                          <MousePointer2 size={12} /> WHATS FLUTUANTE
                                        </button>
                                        <button
                                          onClick={() => setLocalSettings({ ...localSettings, [`support_whatsapp_${page.id}_enabled`]: !localSettings[`support_whatsapp_${page.id}_enabled`] })}
                                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border ${localSettings?.[`support_whatsapp_${page.id}_enabled`] ? 'bg-green-500/10 border-green-500/30 text-green-500' : 'bg-white/5 border-white/5 text-zinc-600 hover:text-zinc-400'}`}
                                        >
                                          <MessageSquare size={12} /> WHATS
                                        </button>
                                        <button
                                          onClick={() => setLocalSettings({ ...localSettings, [`support_email_${page.id}_enabled`]: !localSettings[`support_email_${page.id}_enabled`] })}
                                          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border ${localSettings?.[`support_email_${page.id}_enabled`] ? 'bg-blue-500/10 border-blue-500/30 text-blue-500' : 'bg-white/5 border-white/5 text-zinc-600 hover:text-zinc-400'}`}
                                        >
                                          <Mail size={12} /> EMAIL
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="space-y-8">
                               <div className="space-y-4">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest leading-none">Textos e Rótulos</label>
                                  <div className="space-y-4">
                                    {[
                                      { key: 'auth.support_box', label: 'Título da Caixa' },
                                      { key: 'auth.support_description', label: 'Texto Descritivo', type: 'textarea' },
                                      { key: 'auth.whatsapp_label', label: 'Rótulo WhatsApp' },
                                      { key: 'auth.email_label', label: 'Rótulo Email' }
                                    ].map(field => (
                                      <div key={field.key} className="space-y-2">
                                        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest leading-none">{field.label}</label>
                                        {field.type === 'textarea' ? (
                                          <textarea 
                                            value={draftCustomTexts[field.key] || settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || ''}
                                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-300 focus:border-blue-500 outline-none h-24 resize-none transition-all"
                                            placeholder={field.label}
                                          />
                                        ) : (
                                          <input 
                                            type="text" 
                                            value={draftCustomTexts[field.key] || settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || ''}
                                            onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                            className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-zinc-300 focus:border-blue-500 outline-none transition-all"
                                            placeholder={field.label}
                                          />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                               </div>

                               <div className="space-y-4">
                                 <label className="text-xs font-black text-gray-500 uppercase tracking-widest leading-none">Preview em Tempo Real</label>
                                 <div className="p-8 rounded-[3rem] border border-white/10 flex flex-col items-center justify-center space-y-6 relative overflow-hidden h-[340px] shadow-2xl" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                   <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16" />
                                   <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -ml-16 -mb-16" />
                                   
                                   <div className="relative space-y-2 text-center">
                                      <h6 className="text-2xl font-black text-white italic uppercase tracking-tighter leading-none">
                                        {draftCustomTexts['auth.support_box'] || settings.custom_texts?.['auth.support_box'] || 'Precisa de Suporte?'}
                                      </h6>
                                      <p className="text-[10px] text-zinc-500 font-bold max-w-[220px] mx-auto leading-relaxed">
                                        {draftCustomTexts['auth.support_description'] || settings.custom_texts?.['auth.support_description'] || 'Equipe pronta para te ajudar com qualquer dúvida ou problema.'}
                                      </p>
                                   </div>

                                   <div className="relative flex flex-col gap-2 w-full max-w-[160px]">
                                      <div className="w-full py-3 bg-green-500/10 border border-green-500/20 rounded-2xl text-[8px] font-black text-green-500 text-center uppercase tracking-[0.2em] shadow-lg shadow-green-500/5 transition-all">
                                        {draftCustomTexts['auth.whatsapp_label'] || settings.custom_texts?.['auth.whatsapp_label'] || 'WHATSAPP'}
                                      </div>
                                      <div className="w-full py-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl text-[8px] font-black text-blue-500 text-center uppercase tracking-[0.2em] shadow-lg shadow-blue-500/5 opacity-50 transition-all">
                                        {draftCustomTexts['auth.email_label'] || settings.custom_texts?.['auth.email_label'] || 'EMAIL'}
                                      </div>
                                   </div>

                                   <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-20">
                                      <div className="w-1 h-1 rounded-full bg-white" />
                                      <div className="w-8 h-1 rounded-full bg-white/20" />
                                      <div className="w-1 h-1 rounded-full bg-white" />
                                   </div>
                                 </div>
                               </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'course' && (
                      <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-500">
                              <BookOpen size={20} />
                            </div>
                            <h4 className="font-bold text-white">Visualizador de Cursos</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              {[
                                { key: 'course.progress', label: 'Label de Progresso' },
                                { key: 'course.your_progress', label: 'Label Mini Progresso' },
                                { key: 'course.lessons', label: 'Label Aulas' },
                                { key: 'course.content', label: 'Label Conteúdo' },
                                { key: 'course.no_media', label: 'Texto Sem Mídia' },
                                { key: 'course.lesson_completed', label: 'Alerta de Aula Concluída' },
                                { key: 'course.lesson_unmarked', label: 'Alerta de Aula Não Concluída' },
                                { key: 'course.prev_lesson', label: 'Botão Aula Anterior' },
                                { key: 'course.next_lesson', label: 'Botão Próxima Aula' },
                                { key: 'course.complete_lesson_btn', label: 'Botão de Concluir' },
                                { key: 'course.lesson_completed_btn', label: 'Botão Concluído' },
                                { key: 'course.end_label', label: 'Texto Fim (Navegação)' },
                                { key: 'course.materials', label: 'Título Materiais' },
                                { key: 'course.schedule_title', label: 'Título Cronograma' },
                                { key: 'course.module', label: 'Texto do Módulo' },
                                { key: 'course.completed', label: 'Status: Concluído' },
                                { key: 'course.continue', label: 'Status: Continuar' },
                                { key: 'course.start', label: 'Status: Começar' },
                                { key: 'course.support_description', label: 'Texto de Suporte (Box)' },
                                { key: 'course.not_found', label: 'Erro: Não Encontrado' },
                                { key: 'course.loading_error', label: 'Erro: Carregar Aula' },
                                { key: 'course.progress_error', label: 'Erro: Atualizar Progresso' },
                                { key: 'course.video_lesson', label: 'Tag: Videoaula' },
                                { key: 'course.pdf_material', label: 'Tag: Material PDF' },
                                { key: 'course.reading', label: 'Tag: Leitura' },
                                { key: 'course.view_fullscreen', label: 'Botão Fullscreen (Aula PDF)' },
                                { key: 'course.questions_title', label: 'Título Dúvidas' },
                                { key: 'course.question_placeholder', label: 'Placeholder Dúvida' },
                                { key: 'course.send_question', label: 'Botão Enviar Dúvida' },
                                { key: 'course.no_questions', label: 'Texto Sem Dúvidas' },
                                { key: 'course.waiting_answer', label: 'Status: Aguardando Resposta' },
                                { key: 'course.answered_at', label: 'Status: Respondido em' },
                                { key: 'course.admin_answer', label: 'Label: Resposta do Expert' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="space-y-6">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview de Navegação de Aula</label>
                              <div className="p-8 rounded-3xl border border-white/10 flex flex-col items-center justify-center gap-6" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="w-full h-32 bg-white/5 rounded-xl flex items-center justify-center">
                                  <Play className="text-white/20" size={32} />
                                </div>
                                <div className="w-full border-t border-white/10 pt-6 flex justify-between">
                                  <div className="flex items-center gap-2 text-[10px] font-bold text-gray-600 uppercase">
                                    <ChevronLeft size={16} /> {draftCustomTexts['course.prev_lesson'] || settings.custom_texts?.['course.prev_lesson'] || languagePresets.pt['course.prev_lesson']}
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] font-bold text-blue-500 uppercase">
                                    {draftCustomTexts['course.next_lesson'] || settings.custom_texts?.['course.next_lesson'] || languagePresets.pt['course.next_lesson']} <ChevronRight size={16} />
                                  </div>
                                </div>
                                <div className="w-full space-y-2">
                                   <p className="text-[10px] font-black text-white italic uppercase">{draftCustomTexts['course.materials'] || settings.custom_texts?.['course.materials'] || languagePresets.pt['course.materials']}</p>
                                   <div className="h-10 bg-white/5 rounded-lg border border-dashed border-white/10" />
                                </div>
                              </div>

                              <div className="mt-8 pt-8 border-t border-white/10 space-y-4">
                                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-white uppercase italic">Auto-concluir Aula ao Abrir PDF</p>
                                    <p className="text-[10px] text-gray-500">Marca a aula como completa automaticamente ao abrir o fullscreen no PDF.</p>
                                  </div>
                                  <button 
                                    onClick={() => updateSettings({ course_pdf_auto_complete_fullscreen: !settings.course_pdf_auto_complete_fullscreen })}
                                    className={`w-12 h-6 rounded-full transition-all relative ${settings.course_pdf_auto_complete_fullscreen ? 'bg-blue-600' : 'bg-zinc-700'}`}
                                  >
                                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.course_pdf_auto_complete_fullscreen ? 'right-1' : 'left-1'}`} />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-white uppercase italic">Símbolo do Play nas Aulas</p>
                                    <p className="text-[10px] text-gray-500">Exibe o ícone central de play nas miniaturas das aulas. Desativado por padrão.</p>
                                  </div>
                                  <button 
                                    onClick={() => updateSettings({ show_lesson_play_icon: !settings.show_lesson_play_icon })}
                                    className={`w-12 h-6 rounded-full transition-all relative ${settings.show_lesson_play_icon ? 'bg-blue-600' : 'bg-zinc-700'}`}
                                  >
                                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.show_lesson_play_icon ? 'right-1' : 'left-1'}`} />
                                  </button>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-white/5">
                                  <div className="space-y-1">
                                    <p className="text-xs font-black text-white uppercase italic">Tempo de Duração (Min) nas Aulas</p>
                                    <p className="text-[10px] text-gray-500">Exibe a etiqueta com a duração em minutos na miniatura da aula. Desativado por padrão.</p>
                                  </div>
                                  <button 
                                    onClick={() => updateSettings({ show_lesson_duration: !settings.show_lesson_duration })}
                                    className={`w-12 h-6 rounded-full transition-all relative ${settings.show_lesson_duration ? 'bg-blue-600' : 'bg-zinc-700'}`}
                                  >
                                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.show_lesson_duration ? 'right-1' : 'left-1'}`} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'lesson' && (
                      <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-500/20 rounded-lg text-purple-500">
                              <PlayCircle size={20} />
                            </div>
                            <h4 className="font-bold text-white">Configuração da Página de Aula</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                               <div className="p-6 bg-blue-500/5 border border-blue-500/20 rounded-2xl flex items-start gap-4">
                                  <div className="p-2 bg-blue-500/20 rounded-lg text-blue-500 shrink-0">
                                    <Info size={16} />
                                  </div>
                                  <div className="space-y-1">
                                    <p className="text-sm font-bold text-white leading-tight">Configurações de Aula</p>
                                    <p className="text-xs text-blue-500/80 leading-relaxed font-medium">As principais customizações da página de aula (textos de progresso, botões de navegação, etc) são compartilhadas com a aba <strong>Cursos</strong>.</p>
                                  </div>
                               </div>

                               <h5 className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">Opções da Aula</h5>
                               {[
                                 { key: 'course.questions_title', label: 'Título da Seção de Dúvidas' },
                                 { key: 'course.question_placeholder', label: 'Placeholder de Nova Dúvida' },
                                 { key: 'course.send_question', label: 'Texto do Botão Enviar' },
                                 { key: 'course.admin_answer', label: 'Texto Resposta do Expert' }
                               ].map(field => (
                                 <div key={field.key} className="space-y-2">
                                   <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                   <input 
                                     type="text" 
                                     value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                     placeholder={field.label}
                                     onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                     className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                   />
                                 </div>
                               ))}
                            </div>

                            <div className="space-y-6">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview Area</label>
                              <div className="rounded-[2.5rem] border border-white/10 p-8 flex flex-col shadow-2xl space-y-6 min-h-[400px] relative overflow-hidden" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                 <div className="w-full h-40 bg-zinc-800 rounded-2xl flex items-center justify-center border border-white/5">
                                    <Play size={32} className="text-white/10" />
                                 </div>
                                 <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                       <div className="h-4 w-32 bg-white/10 rounded-full" />
                                       <div className="h-8 w-24 bg-blue-600 rounded-xl" />
                                    </div>
                                    <div className="space-y-2">
                                       <div className="h-2 w-full bg-white/5 rounded-full" />
                                       <div className="h-2 w-3/4 bg-white/5 rounded-full" />
                                    </div>
                                 </div>
                                 <div className="pt-6 border-t border-white/5 space-y-4">
                                    <h6 className="text-[10px] font-black text-white uppercase italic">{draftCustomTexts['course.questions_title'] || 'Dúvidas sobre a Aula'}</h6>
                                    <div className="h-10 bg-black/40 rounded-xl border border-white/10 px-4 flex items-center text-[10px] text-gray-600">
                                       {draftCustomTexts['course.question_placeholder'] || 'Qual é a sua dúvida?'}
                                    </div>
                                 </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'community' && (
                      <div className="space-y-8">
                        {/* Community Text Editor */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                              <MessageSquare size={20} />
                            </div>
                            <h4 className="font-bold text-white">Customização da Comunidade</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              {[
                                { key: 'community.input_placeholder', label: 'Placeholder de Nova Postagem' },
                                { key: 'community.like', label: 'Texto Curtir' },
                                { key: 'community.comment_placeholder', label: 'Placeholder Comentar' },
                                { key: 'community.add_photo', label: 'Botão Adicionar Foto' },
                                { key: 'community.send_reply', label: 'Botão Enviar Resposta' },
                                { key: 'community.post_sent', label: 'Toast: Post Enviado' },
                                { key: 'community.post_updated', label: 'Toast: Post Atualizado' },
                                { key: 'community.edit_post', label: 'Título Modal Editar' },
                                { key: 'community.delete_post', label: 'Texto Excluir Post' },
                                { key: 'community.delete_post_confirm', label: 'Confirmação Excluir Post' },
                                { key: 'community.delete_success', label: 'Toast: Post Excluído' },
                                { key: 'community.delete_error', label: 'Toast: Erro Excluir Post' },
                                { key: 'community.load_more', label: 'Botão Carregar mais' },
                                { key: 'community.loading_posts', label: 'Texto Carregando (Comunidade)' },
                                { key: 'community.comment_delete_success', label: 'Toast: Comentário Excluído' },
                                { key: 'community.comment_delete_error', label: 'Toast: Erro Excluir Comentário' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}

                              <div className="space-y-2">
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest text-primary italic">Formato da Data</label>
                                <div className="relative group">
                                  <select 
                                    value={draftCustomTexts['community.date_format'] !== undefined ? draftCustomTexts['community.date_format'] : (settings.custom_texts?.['community.date_format'] || 'd MMM, HH:mm')}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'community.date_format': e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none appearance-none cursor-pointer transition-all hover:border-white/20"
                                  >
                                    <option value="d MMM, HH:mm">d MMM, HH:mm (Português - Ex: 6 Mai, 14:30)</option>
                                    <option value="d 'de' MMMM, HH:mm">d de MMMM, HH:mm (Português - Ex: 6 de Maio, 14:30)</option>
                                    <option value="MMM d, h:mm a">MMM d, h:mm a (Inglês - Ex: May 6, 2:30 PM)</option>
                                    <option value="MMMM d, h:mm a">MMMM d, h:mm a (Inglês - Ex: May 6, 2:30 PM)</option>
                                    <option value="d 'de' MMM, HH:mm">d de MMM, HH:mm (Espanhol - Ex: 6 de May, 14:30)</option>
                                    <option value="dd/MM/yyyy HH:mm">dd/MM/yyyy HH:mm (Universal - Ex: 06/05/2026 14:30)</option>
                                    <option value="MM/dd/yyyy h:mm a">MM/dd/yyyy h:mm a (EUA - Ex: 05/06/2026 2:30 PM)</option>
                                    <option value="HH:mm, d MMM">HH:mm, d MMM (Alternativo - Ex: 14:30, 6 Mai)</option>
                                  </select>
                                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 group-hover:text-blue-500 transition-colors">
                                    <ChevronDown size={16} />
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-4">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview da Comunidade</label>
                              <div className="rounded-3xl border border-white/10 p-8 space-y-6 text-center shadow-2xl" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="space-y-1">
                                  <h3 className="text-lg font-black text-white uppercase tracking-tighter italic">
                                    {draftCustomTexts['community.title'] || settings.custom_texts?.['community.title'] || languagePresets.pt['community.title']}
                                  </h3>
                                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-relaxed">
                                    {draftCustomTexts['community.subtitle'] || settings.custom_texts?.['community.subtitle'] || languagePresets.pt['community.subtitle']}
                                  </p>
                                </div>
                                <div className="p-5 bg-white/5 border border-white/10 rounded-2xl space-y-4 shadow-xl">
                                  <div className="flex gap-3">
                                    <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 shrink-0" />
                                    <div className="flex-1 p-3 bg-black/40 rounded-xl text-gray-500 text-[10px] font-bold uppercase tracking-wider text-left border border-white/5">
                                      {draftCustomTexts['community.input_placeholder'] || settings.custom_texts?.['community.input_placeholder'] || languagePresets.pt['community.input_placeholder']}
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                    <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/5">
                                      <ImageIcon size={12} className="text-blue-500" />
                                      <span className="text-[8px] font-black uppercase text-white tracking-widest">
                                        {draftCustomTexts['community.add_photo'] || settings.custom_texts?.['community.add_photo'] || languagePresets.pt['community.add_photo']}
                                      </span>
                                    </div>
                                    <div className="px-5 py-1.5 bg-blue-600 rounded-full text-[8px] font-black uppercase text-white tracking-widest shadow-lg shadow-blue-500/20">
                                      {draftCustomTexts['community.post'] || settings.custom_texts?.['community.post'] || languagePresets.pt['community.post']}
                                    </div>
                                  </div>
                                </div>
                                <div className="space-y-3 opacity-40">
                                  <div className="h-24 bg-zinc-900 border border-white/5 rounded-2xl p-4 space-y-2">
                                     <div className="flex gap-2">
                                       <div className="w-8 h-8 rounded-full bg-white/5" />
                                       <div className="w-20 h-2 bg-white/10 rounded-full" />
                                     </div>
                                     <div className="w-full h-1 bg-white/5 rounded-full" />
                                     <div className="w-3/4 h-1 bg-white/5 rounded-full" />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'profile' && (
                      <div className="space-y-8">
                        {/* Profile Text Editor */}
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                              <UserIcon size={20} />
                            </div>
                            <h4 className="font-bold text-white">Customização do Perfil</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              {[
                                { key: 'profile.title', label: 'Título da Página' },
                                { key: 'profile.subtitle', label: 'Subtítulo' },
                                { key: 'profile.save_changes', label: 'Botão Salvar Alterações' },
                                { key: 'profile.change_password', label: 'Botão Alterar Senha' },
                                { key: 'profile.info_title', label: 'Título Info Usuário' },
                                { key: 'profile.avatar_success', label: 'Toast Foto Sucesso' },
                                { key: 'profile.push_title', label: 'Título Push (Perfil)' },
                                { key: 'profile.push_description', label: 'Descrição Push (Perfil)', type: 'textarea' },
                                { key: 'profile.status_permission', label: 'Label Permissão Push' },
                                { key: 'profile.permission_granted', label: 'Status: CONCEDIDA' },
                                { key: 'profile.permission_denied', label: 'Status: NEGADA' },
                                { key: 'profile.permission_default', label: 'Status: PENDENTE' },
                                { key: 'profile.install_pwa_title', label: 'Título Erro (Instalação)' },
                                { key: 'profile.install_pwa_description', label: 'Descrição Erro (Instalação)', type: 'textarea' },
                                { key: 'profile.install_pwa_button', label: 'Botão Instalar (Perfil)' },
                                { key: 'profile.update_error', label: 'Erro: Atualizar Perfil' },
                                { key: 'profile.avatar_error', label: 'Erro: Upload Avatar' },
                                { key: 'profile.password_error', label: 'Erro: Atualizar Senha' },
                                { key: 'global.logging_out', label: 'Aviso: Saindo da Conta' },
                                { key: 'global.logout_error', label: 'Erro: Sair da Conta' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  {field.type === 'textarea' ? (
                                    <textarea 
                                      value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                      placeholder={field.label}
                                      onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none min-h-[100px]"
                                    />
                                  ) : (
                                    <input 
                                      type="text" 
                                      value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                      placeholder={field.label}
                                      onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                    />
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="space-y-4">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview do Perfil</label>
                              <div className="rounded-[2.5rem] border border-white/10 p-8 flex flex-col items-center shadow-2xl space-y-8 min-h-[400px] relative overflow-hidden" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-blue-500/10 to-transparent" />
                                
                                <div className="relative mt-4">
                                  <div className="w-24 h-24 rounded-full border-4 border-blue-500/30 bg-zinc-900 flex items-center justify-center overflow-hidden shadow-2xl">
                                    <UserIcon className="text-white/20" size={40} />
                                  </div>
                                  <div className="absolute bottom-1 right-1 p-2 bg-blue-600 rounded-full border-2 border-zinc-950 shadow-lg">
                                    <ImageIcon size={12} className="text-white" />
                                  </div>
                                </div>

                                <div className="text-center space-y-2">
                                  <h3 className="text-xl font-black text-white uppercase tracking-tighter italic">
                                    {draftCustomTexts['profile.title'] || settings.custom_texts?.['profile.title'] || languagePresets.pt['profile.title']}
                                  </h3>
                                  <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-relaxed">
                                    {draftCustomTexts['profile.subtitle'] || settings.custom_texts?.['profile.subtitle'] || languagePresets.pt['profile.subtitle']}
                                  </p>
                                </div>

                                <div className="w-full h-px bg-white/5" />

                                <div className="w-full space-y-4">
                                  <div className="p-4 bg-white/5 border border-white/5 rounded-2xl space-y-3">
                                    <div className="flex items-center gap-3 text-blue-500 font-black text-[10px] tracking-widest uppercase italic">
                                      <div className="p-1.5 bg-blue-500/20 rounded-lg">
                                        <UserIcon size={14} />
                                      </div>
                                      {draftCustomTexts['profile.info_title'] || settings.custom_texts?.['profile.info_title'] || languagePresets.pt['profile.info_title']}
                                    </div>
                                    <div className="space-y-2 mt-1">
                                      <div className="h-6 bg-black/40 rounded-lg border border-white/5" />
                                      <div className="h-6 bg-black/40 rounded-lg border border-white/5" />
                                    </div>
                                  </div>

                                  <div className="p-4 bg-white/5 border border-white/5 rounded-2xl flex items-center justify-between">
                                    <div className="flex items-center gap-3 text-white/40 font-black text-[10px] tracking-widest uppercase italic">
                                      <div className="p-1.5 bg-white/5 rounded-lg">
                                        <Bell size={14} />
                                      </div>
                                      {draftCustomTexts['profile.push_title'] || settings.custom_texts?.['profile.push_title'] || languagePresets.pt['profile.push_title']}
                                    </div>
                                    <div className="w-10 h-5 bg-blue-600/20 rounded-full relative">
                                      <div className="absolute right-1 top-1 w-3 h-3 bg-blue-500 rounded-full" />
                                    </div>
                                  </div>
                                </div>

                                <div className="w-full pt-4">
                                   <div className="w-full py-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-center gap-2">
                                      <LogOut size={12} className="text-red-500" />
                                      <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Sair da Conta</span>
                                   </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'push' && (
                       <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                              <Bell size={20} />
                            </div>
                            <h4 className="font-bold text-white">Configuração de Notificações</h4>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                            <div className="space-y-6">
                              <h5 className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2">Modal Push (Primeiro Login)</h5>
                              {[
                                { key: 'push.title', label: 'Título do Modal' },
                                { key: 'push.description', label: 'Descrição do Modal', type: 'textarea' },
                                { key: 'push.allow', label: 'Botão Ativar' },
                                { key: 'push.deny', label: 'Botão Agora Não' },
                                { key: 'push.success', label: 'Toast Sucesso' },
                                { key: 'push.new_notification', label: 'Título Notificação Local' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  {field.type === 'textarea' ? (
                                    <textarea 
                                      value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                      placeholder={field.label}
                                      onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none min-h-[100px]"
                                    />
                                  ) : (
                                    <input 
                                      type="text" 
                                      value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                      placeholder={field.label}
                                      onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                    />
                                  )}
                                </div>
                              ))}

                              <h5 className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2 mt-8">Painel Lateral (Sininho)</h5>
                              {[
                                { key: 'notifications.title', label: 'Título do Painel' },
                                { key: 'notifications.clear_all', label: 'Botão Limpar Tudo' },
                                { key: 'notifications.close', label: 'Botão Fechar Painel' },
                                { key: 'notifications.mark_as_read', label: 'Texto Marcar como Lida' },
                                { key: 'notifications.empty', label: 'Título Quando Vazio' },
                                { key: 'notifications.empty_desc', label: 'Descrição Quando Vazio' }
                              ].map(field => (
                                <div key={field.key} className="space-y-2">
                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                  <input 
                                    type="text" 
                                    value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                    placeholder={field.label}
                                    onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="space-y-6">
                              <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview do Modal</label>
                              <div className="rounded-[2.5rem] border border-white/10 p-8 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px] relative overflow-hidden shadow-2xl" style={{ backgroundColor: localSettings?.background_color || settings.background_color || '#0f0f0f' }}>
                                <div className="absolute top-0 left-0 w-full h-1 bg-blue-600" />
                                <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-blue-600/20 rotate-3">
                                  <Bell className="text-blue-500" size={28} />
                                </div>
                                <h3 className="text-xl font-black text-white uppercase tracking-tighter italic">
                                  {draftCustomTexts['push.title'] || settings.custom_texts?.['push.title'] || languagePresets.pt['push.title']}
                                </h3>
                                <p className="text-[10px] text-gray-500 font-medium">
                                  {draftCustomTexts['push.description'] || settings.custom_texts?.['push.description'] || languagePresets.pt['push.description']}
                                </p>
                                <div className="w-full space-y-2">
                                  <div className="w-full py-4 bg-blue-600 rounded-xl text-[10px] font-black text-white uppercase tracking-widest italic">
                                    {draftCustomTexts['push.allow'] || settings.custom_texts?.['push.allow'] || languagePresets.pt['push.allow']}
                                  </div>
                                  <div className="w-full py-2 text-[8px] text-gray-600 font-bold uppercase tracking-widest">
                                    {draftCustomTexts['push.deny'] || settings.custom_texts?.['push.deny'] || languagePresets.pt['push.deny']}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activePageTab === 'pwa' && (
                      <div className="space-y-8">
                        <div className="bg-zinc-900/50 rounded-[40px] border border-white/10 p-10 space-y-16">
                          <div className="space-y-12">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            <div className="lg:col-span-2 space-y-4">
                                <div className="space-y-1">
                                  <h4 className="text-xl font-black text-white uppercase italic tracking-tighter">PWA (Instalação)</h4>
                                </div>

                                {/* Configuração de Nome do Aplicativo no PWA */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-black/40 rounded-2xl border border-white/5 pt-4">
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Smartphone size={13} className="text-blue-400" />
                                        Nome do Aplicativo (PWA)
                                      </label>
                                      <span className="text-[10px] text-gray-500 font-mono">Geral</span>
                                    </div>
                                    <input 
                                      type="text" 
                                      value={localSettings?.app_name || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setLocalSettings({ ...localSettings, app_name: val });
                                        setDraftCustomTexts({ ...draftCustomTexts, 'config.pwa_app_name': val });
                                      }}
                                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                                      placeholder="Nome do Aplicativo (ex: Missing Trigger)"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Nome principal exibido na instalação e nos navegadores.
                                    </p>
                                  </div>

                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <label className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                        <Smartphone size={13} className="text-emerald-400" />
                                        Nome na Tela de Início (Mobile)
                                      </label>
                                      <span className="text-[10px] text-emerald-400 font-mono">Android & iOS</span>
                                    </div>
                                    <input 
                                      type="text" 
                                      value={draftCustomTexts['config.app_short_name'] !== undefined ? draftCustomTexts['config.app_short_name'] : (settings?.custom_texts?.['config.app_short_name'] || localSettings?.app_name || '')}
                                      onChange={(e) => {
                                        setDraftCustomTexts({ ...draftCustomTexts, 'config.app_short_name': e.target.value });
                                      }}
                                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-emerald-500 outline-none"
                                      placeholder="Nome do ícone (ex: Missing Trigger)"
                                    />
                                    <p className="text-[11px] text-gray-400 leading-relaxed">
                                      Nome exibido abaixo do ícone no Android e iPhone. Evita cortes indesejados (&quot;1 x 1&quot;).
                                    </p>
                                  </div>
                                </div>

                                {/* Configuração de Ícones no PWA (Sincronizado com Identidade Visual) */}
                                <div className="space-y-3 p-4 bg-black/40 rounded-2xl border border-white/5">
                                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                                    <h5 className="text-xs font-black text-gray-300 uppercase tracking-widest flex items-center gap-1.5">
                                      <Globe size={13} className="text-blue-400" />
                                      Ícones da Aplicação (Favicon, Android e iOS)
                                    </h5>
                                    <span className="text-[10px] text-emerald-400 font-mono">100% Dinâmico</span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                                    {/* Favicon */}
                                    <div className="space-y-1.5">
                                      <label className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                                        <Globe size={12} className="text-blue-400" />
                                        Favicon (Aba)
                                      </label>
                                      <input 
                                        type="url" 
                                        value={localSettings?.favicon_url || ''}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setLocalSettings({ ...localSettings, favicon_url: val });
                                          setDraftCustomTexts({ ...draftCustomTexts, 'config.favicon_url': val });
                                          setFaviconLoadError(false);
                                        }}
                                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                                        placeholder="https://.../favicon.png"
                                      />
                                    </div>

                                    {/* Android */}
                                    <div className="space-y-1.5">
                                      <label className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                                        <Smartphone size={12} className="text-emerald-400" />
                                        Ícone Android (512x512)
                                      </label>
                                      <input 
                                        type="url" 
                                        value={localSettings?.android_icon_url || ''}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setLocalSettings({ 
                                            ...localSettings, 
                                            android_icon_url: val,
                                            pwa_icon_url: val || localSettings?.pwa_icon_url
                                          });
                                          setDraftCustomTexts({ 
                                            ...draftCustomTexts, 
                                            'config.android_icon_url': val,
                                            'config.pwa_icon_url': val
                                          });
                                          setAndroidIconLoadError(false);
                                        }}
                                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-emerald-500 outline-none"
                                        placeholder="https://.../icon-android.png"
                                      />
                                    </div>

                                    {/* iPhone */}
                                    <div className="space-y-1.5">
                                      <label className="text-[11px] font-bold text-gray-400 flex items-center gap-1">
                                        <Apple size={12} className="text-purple-400" />
                                        Ícone iPhone (Apple Touch)
                                      </label>
                                      <input 
                                        type="url" 
                                        value={localSettings?.ios_icon_url || ''}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setLocalSettings({ ...localSettings, ios_icon_url: val });
                                          setDraftCustomTexts({ ...draftCustomTexts, 'config.ios_icon_url': val });
                                          setIosIconLoadError(false);
                                        }}
                                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-purple-500 outline-none"
                                        placeholder="https://.../icon-iphone.png"
                                      />
                                    </div>
                                  </div>
                                  <p className="text-[10px] text-gray-500 leading-relaxed pt-1">
                                    Os ícones cadastrados acima são aplicados em tempo real na aba do navegador, no Web Manifest de instalação do Android e no atalho do iPhone.
                                  </p>
                                </div>
                                <div className="space-y-4 pt-4 border-t border-white/5">
                                  <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                      <h5 className="text-sm font-bold text-white">Botão de Instalação na Login</h5>
                                      <p className="text-xs text-gray-500">Exibir o botão de instalar no topo da tela de autenticação.</p>
                                    </div>
                                    <button
                                      onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'pwa.enable_button': draftCustomTexts['pwa.enable_button'] === 'false' ? 'true' : 'false' })}
                                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                                        (draftCustomTexts['pwa.enable_button'] !== 'false') ? 'bg-primary' : 'bg-zinc-700'
                                      }`}
                                    >
                                      <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                          (draftCustomTexts['pwa.enable_button'] !== 'false') ? 'translate-x-6' : 'translate-x-1'
                                        }`}
                                      />
                                    </button>
                                  </div>
                                </div>

                                <div className="space-y-6">
                                  <h5 className="text-[10px] font-black text-gray-500 uppercase tracking-widest border-b border-white/5 pb-2 mt-4">Textos Globais do Modal</h5>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {[
                                      { key: 'pwa.install_app', label: 'Texto do Botão Flutuante (Login)' },
                                      { key: 'pwa.tap_to_add', label: 'Texto Secundário do Botão (Login)' },
                                      { key: 'pwa.install_title', label: 'Título do Modal' },
                                      { key: 'pwa.mobile_header', label: 'Título Auxiliar (Versão Celular)' },
                                      { key: 'pwa.install_desc', label: 'Descrição Principal' },
                                      { key: 'pwa.install_button', label: 'Botão Instalar Agora' },
                                      { key: 'pwa.already_installed', label: 'Botão Já Instalei' }
                                    ].map(field => (
                                      <div key={field.key} className="space-y-2">
                                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                                        <input 
                                          type="text" 
                                          value={draftCustomTexts[field.key] !== undefined ? draftCustomTexts[field.key] : (settings.custom_texts?.[field.key] || languagePresets.pt[field.key] || '')}
                                          placeholder={field.label}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [field.key]: e.target.value })}
                                          className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none"
                                        />
                                      </div>
                                    ))}
                                    <div className="space-y-2">
                                      <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Tempo de Auto-Slide (Segundos)</label>
                                      <div className="flex items-center gap-4">
                                        <input 
                                          type="number" 
                                          min="1"
                                          max="60"
                                          value={draftCustomTexts['pwa.auto_slide_interval'] !== undefined ? draftCustomTexts['pwa.auto_slide_interval'] : (settings.custom_texts?.['pwa.auto_slide_interval'] || '3')}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'pwa.auto_slide_interval': e.target.value })}
                                          className="w-full bg-zinc-900 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none placeholder:text-zinc-700"
                                        />
                                        <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest shrink-0">segundos</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-6">
                                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Preview do Botão</label>
                                <div className="p-8 rounded-[2.5rem] bg-zinc-950 border border-white/5 flex flex-col items-center justify-center space-y-8 relative overflow-hidden shadow-2xl h-full">
                                  <div className="absolute top-0 left-0 right-0 h-16 flex items-center justify-center border-b border-white/5 bg-zinc-900/50 backdrop-blur-md">
                                    { (draftCustomTexts['pwa.enable_button'] !== 'false') && (
                                        <button className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-[10px] font-black text-primary uppercase tracking-widest italic animate-pulse">
                                          <Smartphone size={12} />
                                          {draftCustomTexts['pwa.install_app'] || settings.custom_texts?.['pwa.install_app'] || languagePresets.pt['pwa.install_app']}
                                        </button>
                                    )}
                                  </div>
                                  <div className="text-center space-y-4 opacity-20 w-full">
                                     <div className="w-3/4 h-8 bg-white/10 rounded-xl mx-auto" />
                                     <div className="w-1/2 h-3 bg-white/5 rounded-full mx-auto" />
                                  </div>
                                </div>
                              </div>
                            </div>

                          <div className="space-y-12">
                                <div className="space-y-16">
                                 
                                 {[
                                   { 
                                     id: 'ios', 
                                    label: 'Apple iOS (Safari)', 
                                    icon: (
                                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.1 2.48-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.31-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.89 1.22-2.11 1.09-3.33-1.04.04-2.3.7-3.05 1.57-.67.77-1.26 2.02-1.11 3.21 1.15.09 2.33-.56 3.07-1.45z"/>
                                      </svg>
                                    ),
                                    titleKey: 'pwa.ios_label',
                                    stepsKey: 'pwa.steps.ios',
                                    imageKey: 'pwa.carousel.ios'
                                  },
                                  { 
                                    id: 'android', 
                                    label: 'Android (Chrome)', 
                                    icon: (
                                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M12 11c-2.4 0-4.6.4-6.3 1.2L4.4 10c-.1-.2-.4-.3-.6-.2-.2.1-.3.4-.2.6l1.3 2.3c-.1.1-.1.2-.1.3C2.4 14.5.5 17.3.5 20.5h23c0-3.2-1.9-6-4.4-7.5l1.3-2.3c.1-.2 0-.5-.2-.6-.2-.1-.5 0-.6.2l-1.3 2.2C16.6 11.4 14.4 11 12 11zm-5 7c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm10 0c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1z" />
                                      </svg>
                                    ),
                                    titleKey: 'pwa.android_label',
                                    stepsKey: 'pwa.steps.android',
                                    imageKey: 'pwa.carousel.android'
                                  },
                                  { 
                                    id: 'desktop', 
                                    label: 'Desktop (Computador)', 
                                    icon: <Monitor size={16} />,
                                    titleKey: 'pwa.desktop_label',
                                    stepsKey: 'pwa.steps.desktop',
                                    imageKey: 'pwa.carousel.desktop'
                                  }
                                ].map(device => {
                                  const isSynced = (draftCustomTexts['pwa.sync_images'] !== 'false');
                                  const currentUrls = (draftCustomTexts[device.imageKey] || '').split(',').filter(Boolean);
                                  const updateUrls = (urls: string[]) => {
                                    const newUrlsStr = urls.join(',');
                                    if (isSynced) {
                                      setDraftCustomTexts({ 
                                        ...draftCustomTexts, 
                                        'pwa.carousel.ios': newUrlsStr,
                                        'pwa.carousel.android': newUrlsStr,
                                        'pwa.carousel.desktop': newUrlsStr
                                      });
                                    } else {
                                      setDraftCustomTexts({ ...draftCustomTexts, [device.imageKey]: newUrlsStr });
                                    }
                                  };

                                  const currentSteps = (() => {
                                    let raw = draftCustomTexts[device.stepsKey] !== undefined ? draftCustomTexts[device.stepsKey] : (settings.custom_texts?.[device.stepsKey] || languagePresets.pt[device.stepsKey] || '[]');
                                    
                                    const oldDefault = '["Toque no ícone de compartilhar", "Selecione \\"Adicionar à Tela de Início\\""]';
                                    if (device.id === 'ios' && (raw === oldDefault || raw === oldDefault.replace(/\\\\"/g, '"'))) {
                                      raw = languagePresets.pt[device.stepsKey];
                                    }

                                    try { return JSON.parse(raw); } catch { return []; }
                                  })();

                                  const updateSteps = (steps: string[]) => {
                                    setDraftCustomTexts({ ...draftCustomTexts, [device.stepsKey]: JSON.stringify(steps) });
                                  };

                                  const displayMode = draftCustomTexts['pwa.display_mode'] || 'mobile';

                                  return (
                                    <div key={device.id} className="space-y-8 p-8 bg-zinc-900 border border-white/5 rounded-3xl relative overflow-hidden group/device">
                                      <div className="flex items-center justify-between gap-6 flex-wrap">
                                        <div className="flex items-center gap-3">
                                          <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                                            {device.icon}
                                          </div>
                                          <div>
                                            <h6 className="font-bold text-white text-lg uppercase tracking-tight italic underline decoration-primary decoration-4 underline-offset-8 decoration-dotted leading-none">{device.label}</h6>
                                          </div>
                                        </div>

                                        {device.id === 'desktop' && (
                                          <div className="flex items-center gap-4">
                                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">Modo de Exibição</span>
                                            <div className="flex bg-black p-1 rounded-xl border border-white/5 shadow-inner">
                                              <button
                                                onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'pwa.display_mode': 'mobile' })}
                                                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                                  displayMode === 'mobile' ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-gray-500 hover:text-white'
                                                }`}
                                              >
                                                Celular
                                              </button>
                                              <button
                                                onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'pwa.display_mode': 'desktop' })}
                                                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                                  displayMode === 'desktop' ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-gray-500 hover:text-white'
                                                }`}
                                              >
                                                Desktop
                                              </button>
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                      {device.id === 'desktop' && displayMode === 'mobile' && (
                                        <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 animate-in fade-in slide-in-from-top-4 duration-500">
                                          <p className="text-xs text-primary/80 font-bold uppercase italic tracking-tighter leading-relaxed">
                                            Neste modo, usuários em computadores verão as instruções de instalação para iOS e Android simultaneamente, incentivando a instalação no celular. As configurações abaixo (Desktop) estão desativadas.
                                          </p>
                                        </div>
                                      )}

                                      {(device.id !== 'desktop' || displayMode === 'desktop') && (
                                        <div className="grid grid-cols-1 gap-12 animate-in fade-in slide-in-from-top-4 duration-500 pt-8 border-t border-white/5">
                                          <div className="space-y-12">
                                            {/* Header and Steps */}
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-zinc-900/50 p-6 rounded-2xl border border-white/5">
                                              <div className="space-y-4">
                                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest block">Cabeçalho do Modal</label>
                                                <input 
                                                  type="text" 
                                                  value={draftCustomTexts[device.titleKey] !== undefined ? draftCustomTexts[device.titleKey] : (settings.custom_texts?.[device.titleKey] || languagePresets.pt[device.titleKey] || '')}
                                                  onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, [device.titleKey]: e.target.value })}
                                                  className="w-full bg-black border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none focus:ring-1 focus:ring-primary/50"
                                                />
                                              </div>

                                              <div className="space-y-4">
                                                <div className="flex items-center justify-between">
                                                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Instruções de Instalação</label>
                                                  <button 
                                                    onClick={() => updateSteps([...currentSteps, ''])}
                                                    className="p-1 px-2.5 bg-primary/10 border border-primary/20 rounded-md text-[10px] font-black text-primary uppercase tracking-widest italic"
                                                  >
                                                    + ADD PASSO
                                                  </button>
                                                </div>
                                                <div className="space-y-3">
                                                  {currentSteps.map((step: string, index: number) => (
                                                    <div key={index} className="flex gap-2 group/step">
                                                      <div className="w-10 h-10 bg-zinc-800 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 border border-white/5 italic">
                                                        {index + 1}º
                                                      </div>
                                                      <input 
                                                        type="text" 
                                                        value={step}
                                                        onChange={(e) => {
                                                          const newSteps = [...currentSteps];
                                                          newSteps[index] = e.target.value;
                                                          updateSteps(newSteps);
                                                        }}
                                                        className="flex-1 bg-zinc-800 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:border-primary outline-none"
                                                      />
                                                      <button 
                                                        onClick={() => {
                                                          const newSteps = currentSteps.filter((_: any, i: number) => i !== index);
                                                          updateSteps(newSteps);
                                                        }}
                                                        className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-colors shrink-0"
                                                      >
                                                        <Trash2 size={16} />
                                                      </button>
                                                    </div>
                                                  ))}
                                                </div>
                                              </div>
                                            </div>

                                            {/* Carousel Images Section - Larger and stretched */}
                                            <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-8">
                                              <div className="flex items-center justify-between flex-wrap gap-6">
                                                <div className="space-y-2">
                                                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest block">Imagens do Carrossel (9:16)</label>
                                                  <p className="text-[10px] text-gray-600 font-bold uppercase italic tracking-tighter">Use links diretos de imagens (.jpg, .png)</p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                  <button 
                                                    onClick={() => {
                                                      setPwaUrlInput('');
                                                      setShowAddPwaImageUrl({ 
                                                        deviceId: device.id, 
                                                        currentUrls: currentUrls,
                                                        updateFn: updateUrls
                                                      });
                                                    }}
                                                    className="h-12 px-8 bg-primary rounded-xl text-xs font-black text-white uppercase tracking-widest italic shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 shrink-0"
                                                  >
                                                    <Plus size={20} /> ADICIONAR IMAGEM
                                                  </button>
                                                </div>
                                              </div>
                                              
                                              <div className="flex gap-8 overflow-x-auto pb-8 scrollbar-thin scrollbar-thumb-white/10 snap-x snap-mandatory min-h-[720px] px-2">
                                                {currentUrls.map((url: string, index: number) => (
                                                  <div key={index} className="relative group shrink-0 w-96 h-[680px] bg-black rounded-[2.5rem] border border-white/10 overflow-hidden snap-center shadow-2xl transition-transform hover:scale-[1.02]">
                                                    <img src={url} className="w-full h-full object-contain" referrerPolicy="no-referrer" alt="" />
                                                    <div className="absolute inset-0 bg-black/90 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-6 p-6">
                                                      <div className="flex gap-3">
                                                        <button 
                                                          onClick={() => {
                                                            if (index === 0) return;
                                                            const newUrls = [...currentUrls];
                                                            [newUrls[index-1], newUrls[index]] = [newUrls[index], newUrls[index-1]];
                                                            updateUrls(newUrls);
                                                          }}
                                                          className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white disabled:opacity-20 transition-all"
                                                          disabled={index === 0}
                                                        >
                                                          <ChevronLeft size={24} />
                                                        </button>
                                                        <button 
                                                          onClick={() => {
                                                            if (index === currentUrls.length - 1) return;
                                                            const newUrls = [...currentUrls];
                                                            [newUrls[index], newUrls[index+1]] = [newUrls[index+1], newUrls[index]];
                                                            updateUrls(newUrls);
                                                          }}
                                                          className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-white disabled:opacity-20 transition-all"
                                                          disabled={index === currentUrls.length - 1}
                                                        >
                                                          <ChevronRight size={24} />
                                                        </button>
                                                      </div>
                                                      <button 
                                                        onClick={() => {
                                                          const newUrls = currentUrls.filter((_: any, i: number) => i !== index);
                                                          updateUrls(newUrls);
                                                        }}
                                                        className="w-full py-4 bg-red-500/80 hover:bg-red-500 rounded-2xl text-white shadow-lg shadow-red-500/20 font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3"
                                                      >
                                                        <Trash2 size={20} /> REMOVER
                                                      </button>
                                                    </div>
                                                    <div className="absolute top-4 left-4 bg-primary px-4 py-1.5 rounded-xl text-[11px] font-black text-black italic tracking-tighter uppercase shadow-lg shadow-primary/20">{index + 1}º</div>
                                                  </div>
                                                ))}
                                                {currentUrls.length === 0 && (
                                                  <div className="flex-1 min-h-[400px] rounded-[3rem] border-2 border-dashed border-white/5 flex flex-col items-center justify-center gap-6 opacity-30">
                                                    <div className="p-6 bg-white/5 rounded-full">
                                                      <Plus size={48} />
                                                    </div>
                                                    <span className="italic font-bold uppercase text-sm tracking-widest">Nenhuma captura adicionada</span>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                    {activePageTab === 'access_denied' && (
                      <div className="space-y-8 pb-12">
                        {(() => {
                          const defaultBadge = 'Access Temporarily Paused';
                          const defaultTitle = 'Main Access Inactive';
                          const defaultMessage = 'Your subscription or main membership has been canceled, refunded, or expired on Hotmart.';
                          const defaultBenefitsTitle = 'Your account and progress are safe!';
                          const defaultBenefitsText = 'Once you renew your subscription with your registered email, all your access, lesson progress, and certificates will be instantly reactivated.';
                          const defaultCta = 'Renew Subscription';
                          const defaultLogout = 'Log Out';

                          const currentBadge = draftCustomTexts['access_denied_badge'] !== undefined 
                            ? draftCustomTexts['access_denied_badge'] 
                            : (settings.custom_texts?.['access_denied_badge'] || defaultBadge);

                          const currentTitle = draftCustomTexts['access_denied_title'] !== undefined 
                            ? draftCustomTexts['access_denied_title'] 
                            : (settings.custom_texts?.['access_denied_title'] || defaultTitle);

                          const currentMessage = draftCustomTexts['access_denied_message'] !== undefined 
                            ? draftCustomTexts['access_denied_message'] 
                            : (settings.custom_texts?.['access_denied_message'] || defaultMessage);

                          const currentBenefitsTitle = draftCustomTexts['access_denied_benefits_title'] !== undefined 
                            ? draftCustomTexts['access_denied_benefits_title'] 
                            : (settings.custom_texts?.['access_denied_benefits_title'] || defaultBenefitsTitle);

                          const currentBenefitsText = draftCustomTexts['access_denied_benefits_text'] !== undefined 
                            ? draftCustomTexts['access_denied_benefits_text'] 
                            : (settings.custom_texts?.['access_denied_benefits_text'] || defaultBenefitsText);

                          const currentCta = draftCustomTexts['access_denied_cta'] !== undefined 
                            ? draftCustomTexts['access_denied_cta'] 
                            : (settings.custom_texts?.['access_denied_cta'] || defaultCta);

                          const currentLogout = draftCustomTexts['access_denied_logout'] !== undefined 
                            ? draftCustomTexts['access_denied_logout'] 
                            : (settings.custom_texts?.['access_denied_logout'] || defaultLogout);

                          const currentCheckoutUrl = draftCustomTexts['access_denied_checkout_url'] !== undefined 
                            ? draftCustomTexts['access_denied_checkout_url'] 
                            : (settings.custom_texts?.['access_denied_checkout_url'] || '');

                          const handleResetDefaults = () => {
                            setDraftCustomTexts(prev => ({
                              ...prev,
                              'access_denied_badge': defaultBadge,
                              'access_denied_title': defaultTitle,
                              'access_denied_message': defaultMessage,
                              'access_denied_benefits_title': defaultBenefitsTitle,
                              'access_denied_benefits_text': defaultBenefitsText,
                              'access_denied_cta': defaultCta,
                              'access_denied_logout': defaultLogout,
                              'access_denied_checkout_url': ''
                            }));
                            toast.info('Textos restaurados para o padrão em inglês (link em branco).');
                          };

                          return (
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
                              {/* Left Column: Form Editor */}
                              <div className="xl:col-span-7 space-y-8">
                                <div className="bg-zinc-900/60 rounded-3xl border border-white/10 p-6 sm:p-8 space-y-8">
                                  {/* Header inside tab */}
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                                    <div className="flex items-center gap-3">
                                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl">
                                        <ShieldAlert size={24} />
                                      </div>
                                      <div>
                                        <h4 className="text-xl font-black text-white uppercase tracking-tight">
                                          Tela de Acesso Inativo
                                        </h4>
                                        <p className="text-xs text-gray-400">
                                          Textos e link de renovação da tela exibida quando a aluna está bloqueada.
                                        </p>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={handleResetDefaults}
                                      className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[11px] font-bold text-gray-300 hover:text-white transition-all flex items-center gap-1.5 self-start sm:self-auto"
                                    >
                                      <RotateCcw size={13} />
                                      Padrão em Inglês
                                    </button>
                                  </div>

                                  {/* Seção 1: Textos */}
                                  <div className="space-y-6">
                                    <div className="flex items-center gap-2 text-xs font-black text-rose-400 uppercase tracking-widest">
                                      <Type size={14} />
                                      <span>Conteúdo e Textos (Padrão em Inglês)</span>
                                    </div>

                                    {/* Tag / Badge */}
                                    <div className="space-y-2">
                                      <div className="flex justify-between items-center">
                                        <label className="text-xs font-black text-gray-300 uppercase tracking-wider">
                                          Tag / Selo Superior
                                        </label>
                                        <span className="text-[10px] text-gray-500 font-mono">access_denied_badge</span>
                                      </div>
                                      <input
                                        type="text"
                                        value={currentBadge}
                                        onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_badge': e.target.value })}
                                        placeholder="Ex: Access Temporarily Paused"
                                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-rose-500 outline-none transition-all"
                                      />
                                    </div>

                                    {/* Título Principal */}
                                    <div className="space-y-2">
                                      <div className="flex justify-between items-center">
                                        <label className="text-xs font-black text-gray-300 uppercase tracking-wider">
                                          Título Principal
                                        </label>
                                        <span className="text-[10px] text-gray-500 font-mono">access_denied_title</span>
                                      </div>
                                      <input
                                        type="text"
                                        value={currentTitle}
                                        onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_title': e.target.value })}
                                        placeholder="Ex: Main Access Inactive"
                                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-rose-500 outline-none transition-all font-bold"
                                      />
                                    </div>

                                    {/* Mensagem / Descrição */}
                                    <div className="space-y-2">
                                      <div className="flex justify-between items-center">
                                        <label className="text-xs font-black text-gray-300 uppercase tracking-wider">
                                          Mensagem Explicativa
                                        </label>
                                        <span className="text-[10px] text-gray-500 font-mono">access_denied_message</span>
                                      </div>
                                      <textarea
                                        rows={3}
                                        value={currentMessage}
                                        onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_message': e.target.value })}
                                        placeholder="Ex: Your subscription or main membership has been canceled, refunded, or expired on Hotmart."
                                        className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-rose-500 outline-none transition-all resize-y leading-relaxed"
                                      />
                                    </div>

                                    {/* Card de Benefícios / Segurança */}
                                    <div className="p-4 bg-black/30 rounded-2xl border border-white/5 space-y-4">
                                      <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
                                        <Sparkles size={14} />
                                        <span>Caixa de Segurança dos Dados da Conta</span>
                                      </div>

                                      <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-gray-400">
                                          Título do Aviso
                                        </label>
                                        <input
                                          type="text"
                                          value={currentBenefitsTitle}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_benefits_title': e.target.value })}
                                          placeholder="Ex: Your account and progress are safe!"
                                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-amber-400 outline-none"
                                        />
                                      </div>

                                      <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                          <label className="text-[11px] font-bold text-gray-400">
                                            Texto Explicativo
                                          </label>
                                          <span className="text-[9px] text-gray-500">Dica: use {"{email}"} para inserir o e-mail da aluna</span>
                                        </div>
                                        <textarea
                                          rows={3}
                                          value={currentBenefitsText}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_benefits_text': e.target.value })}
                                          placeholder="Ex: Once you renew your subscription with your registered email..."
                                          className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-amber-400 outline-none resize-y leading-relaxed"
                                        />
                                      </div>
                                    </div>

                                    {/* Botões: CTA e Logout */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                      <div className="space-y-2">
                                        <label className="text-xs font-black text-gray-300 uppercase tracking-wider">
                                          Texto do Botão de Renovar (CTA)
                                        </label>
                                        <input
                                          type="text"
                                          value={currentCta}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_cta': e.target.value })}
                                          placeholder="Ex: Renew Subscription"
                                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-rose-500 outline-none"
                                        />
                                      </div>

                                      <div className="space-y-2">
                                        <label className="text-xs font-black text-gray-300 uppercase tracking-wider">
                                          Texto do Botão de Sair (Logout)
                                        </label>
                                        <input
                                          type="text"
                                          value={currentLogout}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_logout': e.target.value })}
                                          placeholder="Ex: Log Out"
                                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-rose-500 outline-none"
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  {/* Seção 2: Link de Renovação (Hotmart Checkout) */}
                                  <div className="space-y-6 pt-6 border-t border-white/10">
                                    <div className="flex items-center gap-2 text-xs font-black text-rose-400 uppercase tracking-widest">
                                      <ExternalLink size={14} />
                                      <span>Link de Renovação da Assinatura (Checkout Hotmart)</span>
                                    </div>

                                    {/* Opção em branco para colocar o link */}
                                    <div className="bg-black/40 rounded-2xl border border-white/10 p-5 space-y-4">
                                      <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                          <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                                            <ExternalLink size={13} className="text-rose-400" />
                                            Link de Checkout / Renovação:
                                          </label>
                                          <span className="text-[10px] text-gray-500 font-mono">access_denied_checkout_url</span>
                                        </div>
                                        <input
                                          type="url"
                                          value={currentCheckoutUrl}
                                          onChange={(e) => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_checkout_url': e.target.value })}
                                          placeholder="https://pay.hotmart.com/SEU_CHECKOUT_AQUI"
                                          className="w-full bg-black/60 border border-white/15 focus:border-rose-500 rounded-xl px-4 py-3 text-sm text-white outline-none font-mono transition-all placeholder:text-gray-600"
                                        />
                                        <p className="text-[11px] text-gray-400 leading-relaxed">
                                          Cole aqui o link do checkout da Hotmart para renovação da assinatura. Caso esteja em branco e o usuário clicar no botão de renovar, aparecerá uma mensagem em inglês solicitando que ele entre em contato com o suporte (<span className="text-amber-400 font-medium">Please contact our support team...</span>).
                                        </p>
                                      </div>

                                      {/* Status / Confirmação do Link */}
                                      <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                                        <div className="flex items-center gap-2">
                                          <span className="font-bold text-gray-400">Status do link:</span>
                                          {currentCheckoutUrl.trim() ? (
                                            <span className="font-mono text-emerald-400 truncate max-w-xs">{currentCheckoutUrl.trim()}</span>
                                          ) : (
                                            <span className="text-amber-400/90 italic">Em branco (o botão acionará aviso de suporte em inglês)</span>
                                          )}
                                        </div>
                                        {currentCheckoutUrl.trim() && (
                                          <button
                                            type="button"
                                            onClick={() => setDraftCustomTexts({ ...draftCustomTexts, 'access_denied_checkout_url': '' })}
                                            className="text-gray-500 hover:text-rose-400 font-bold transition-all underline self-start sm:self-auto text-[10px]"
                                          >
                                            Limpar link
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Right Column: Live Interactive Preview */}
                              <div className="xl:col-span-5 space-y-4 xl:sticky xl:top-6">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                    <Eye size={14} className="text-rose-400" />
                                    Pré-visualização em Tempo Real
                                  </span>
                                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">
                                    Modo Aluna
                                  </span>
                                </div>

                                {/* Mockup Container */}
                                <div className="bg-gradient-to-b from-zinc-950 via-black to-zinc-950 border border-white/10 rounded-3xl p-6 sm:p-7 relative overflow-hidden shadow-2xl">
                                  {/* Ambient Glow */}
                                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-rose-500/20 blur-[90px] rounded-full pointer-events-none" />

                                  <div className="relative z-10 text-center space-y-5">
                                    {/* Icon */}
                                    <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto text-rose-400 shadow-inner">
                                      <ShieldAlert size={32} />
                                    </div>

                                    {/* Badge, Title & Message */}
                                    <div className="space-y-2">
                                      <span className="inline-block px-3 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-full text-[9px] font-black uppercase tracking-widest">
                                        {currentBadge}
                                      </span>
                                      <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                                        {currentTitle}
                                      </h3>
                                      <p className="text-xs text-gray-300 leading-relaxed max-w-sm mx-auto">
                                        {currentMessage}
                                      </p>
                                    </div>

                                    {/* Benefits Box */}
                                    <div className="bg-black/60 border border-white/10 rounded-2xl p-4 text-left space-y-1.5 text-xs">
                                      <div className="flex items-center gap-2 text-amber-300 font-bold text-[11px]">
                                        <Sparkles size={14} />
                                        <span>{currentBenefitsTitle}</span>
                                      </div>
                                      <p className="text-gray-400 text-[10px] leading-relaxed">
                                        {currentBenefitsText.replace('{email}', 'aluna@exemplo.com')}
                                      </p>
                                    </div>

                                    {/* Buttons Mockup */}
                                    <div className="space-y-2.5 pt-2">
                                      {currentCheckoutUrl.trim() ? (
                                        <a
                                          href={currentCheckoutUrl.trim()}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => {
                                            if (!currentCheckoutUrl.trim().startsWith('http')) {
                                              e.preventDefault();
                                              toast.info('Configure um link válido começando com https://');
                                            }
                                          }}
                                          className="w-full py-3.5 bg-gradient-to-r from-rose-600 via-pink-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
                                        >
                                          <span>{currentCta}</span>
                                          <ExternalLink size={14} />
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            toast.info('Please contact our support team to renew your subscription.', {
                                              description: `Support contact: ${settings?.support_email || 'atendimento@suporte.com'}`,
                                              duration: 6000
                                            });
                                          }}
                                          className="w-full py-3.5 bg-gradient-to-r from-rose-600 via-pink-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                          <span>{currentCta}</span>
                                          <ExternalLink size={14} />
                                        </button>
                                      )}

                                      <div className="w-full py-2.5 bg-white/5 text-gray-400 font-bold text-[11px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-2">
                                        <LogOut size={12} />
                                        <span>{currentLogout} (aluna@exemplo.com)</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                    </div>
                )}

                {activeTab === 'vendas' && (
                  <div className="space-y-8 pb-20">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-900/60 border border-white/10 p-6 rounded-3xl">
                      <div>
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
                            <DollarSign size={24} />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black text-white uppercase tracking-tight">Gestão Oficial de Vendas</h3>
                            <p className="text-xs text-gray-400">Fonte oficial de todas as vendas e transações em tempo real via Webhook da Hotmart.</p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => fetchSalesData(false)}
                        disabled={loadingSales}
                        className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-emerald-600/20 cursor-pointer"
                      >
                        <RefreshCw size={16} className={loadingSales ? 'animate-spin' : ''} />
                        Atualizar Vendas
                      </button>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Metric 1 */}
                      <div className="bg-zinc-900/50 border border-emerald-500/20 rounded-2xl p-5 space-y-3 relative overflow-hidden">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Total Vendido</span>
                          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                            <TrendingUp size={18} />
                          </div>
                        </div>
                        <div className="text-2xl font-black text-emerald-400">
                          R$ {(salesMetrics.totalRevenue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <p className="text-[10px] font-semibold">
                          {(salesMetrics.totalDeductions || (salesMetrics.refundedAmount || 0) + (salesMetrics.canceledAmount || 0)) > 0 ? (
                            <span className="text-emerald-400/90 font-bold">
                              Líquido: subtraídos R$ {Number(salesMetrics.totalDeductions || (salesMetrics.refundedAmount || 0) + (salesMetrics.canceledAmount || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} de estornos/canc.
                            </span>
                          ) : (
                            <span className="text-gray-500">Receita líquida total aprovada</span>
                          )}
                        </p>
                      </div>

                      {/* Metric 2 */}
                      <div className="bg-zinc-900/50 border border-blue-500/20 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Qtd. de Vendas</span>
                          <div className="p-2 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
                            <ShoppingBag size={18} />
                          </div>
                        </div>
                        <div className="text-2xl font-black text-blue-400">
                          {salesMetrics.totalCount || 0}
                        </div>
                        <p className="text-[10px] text-gray-500 font-semibold">Transações aprovadas registradas</p>
                      </div>

                      {/* Metric 3 */}
                      <div className="bg-zinc-900/50 border border-purple-500/20 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Ticket Médio</span>
                          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
                            <CreditCard size={18} />
                          </div>
                        </div>
                        <div className="text-2xl font-black text-purple-400">
                          R$ {(salesMetrics.averageTicket || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <p className="text-[10px] text-gray-500 font-semibold">Média por compra aprovada</p>
                      </div>

                      {/* Metric 4 */}
                      <div className="bg-zinc-900/50 border border-red-500/20 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">Estornos / Canc.</span>
                          <div className="p-2 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
                            <XCircle size={18} />
                          </div>
                        </div>
                        <div className="text-2xl font-black text-red-400 flex items-baseline gap-1.5 flex-wrap">
                          <span>{(salesMetrics.refundCount || 0) + (salesMetrics.cancelCount || 0)}</span>
                          {(salesMetrics.totalDeductions || (salesMetrics.refundedAmount || 0) + (salesMetrics.canceledAmount || 0)) > 0 && (
                            <span className="text-xs font-bold text-red-400/80">
                              (-R$ {Number(salesMetrics.totalDeductions || (salesMetrics.refundedAmount || 0) + (salesMetrics.canceledAmount || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-500 font-semibold">
                          {salesMetrics.refundCount || 0} reembolsadas / {salesMetrics.cancelCount || 0} canceladas
                        </p>
                      </div>
                    </div>

                    {/* Filter Bar */}
                    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                        <div className="flex items-center gap-2 text-white font-bold text-sm uppercase tracking-wider">
                          <Filter size={16} className="text-amber-500" />
                          <span>Filtros Avançados de Vendas</span>
                        </div>

                        {/* Date Presets */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[
                            { id: 'all', label: 'Todo o Período' },
                            { id: 'today', label: 'Hoje' },
                            { id: '7days', label: 'Últimos 7 Dias' },
                            { id: '30days', label: 'Últimos 30 Dias' },
                            { id: 'month', label: 'Este Mês' },
                          ].map(p => (
                            <button
                              key={p.id}
                              onClick={() => applySalesDatePreset(p.id)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                                salesDatePreset === p.id
                                  ? 'bg-amber-500 text-black shadow-md shadow-amber-500/20 font-black'
                                  : 'bg-zinc-800 text-gray-400 hover:text-white border border-white/5'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {/* Start Date */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                            <Calendar size={12} /> Data Início
                          </label>
                          <input
                            type="date"
                            value={salesStartDate ? salesStartDate.split('T')[0] : ''}
                            onChange={(e) => {
                              setSalesDatePreset('custom');
                              setSalesStartDate(e.target.value ? new Date(e.target.value).toISOString() : '');
                            }}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          />
                        </div>

                        {/* End Date */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                            <Calendar size={12} /> Data Fim
                          </label>
                          <input
                            type="date"
                            value={salesEndDate ? salesEndDate.split('T')[0] : ''}
                            onChange={(e) => {
                              setSalesDatePreset('custom');
                              setSalesEndDate(e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : '');
                            }}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          />
                        </div>

                        {/* Product Filter */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                            <Tag size={12} /> Produto
                          </label>
                          <select
                            value={salesProductId}
                            onChange={(e) => setSalesProductId(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="all">Todos os Produtos</option>
                            {mappedProducts.map(p => (
                              <option key={p.id} value={p.hotmart_product_id}>
                                {p.name} ({p.hotmart_product_id})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Product Type */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Tipo de Produto</label>
                          <select
                            value={salesProductType}
                            onChange={(e) => setSalesProductType(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="all">Todos os Tipos</option>
                            <option value="main_product">Produto Principal</option>
                            <option value="ai_subscription">Assinatura IA</option>
                            <option value="course">Curso Individual</option>
                            <option value="package">Pacote de Cursos</option>
                          </select>
                        </div>

                        {/* Status */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Status</label>
                          <select
                            value={salesStatus}
                            onChange={(e) => setSalesStatus(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="all">Todos os Status</option>
                            <option value="approved">Aprovada</option>
                            <option value="refunded">Reembolsada</option>
                            <option value="canceled">Cancelada</option>
                            <option value="chargeback">Chargeback</option>
                          </select>
                        </div>

                        {/* Payment Type */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Pagamento</label>
                          <select
                            value={salesPaymentType}
                            onChange={(e) => setSalesPaymentType(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                          >
                            <option value="all">Todos os Métodos</option>
                            <option value="PIX">PIX</option>
                            <option value="CREDIT_CARD">Cartão de Crédito</option>
                            <option value="BANK_SLIP">Boleto Bancário</option>
                          </select>
                        </div>
                      </div>

                      {/* Search Bar, OK/Filter Button & Clear Button */}
                      <div className="flex flex-col sm:flex-row gap-3 pt-2">
                        <div className="flex-1 relative">
                          <Search size={16} className="absolute left-3 top-3 text-gray-500" />
                          <input
                            type="text"
                            value={salesSearch}
                            onChange={(e) => setSalesSearch(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                fetchSalesData(true);
                              }
                            }}
                            placeholder="Buscar por nome do aluno, e-mail ou código HP... (pressione Enter ou OK)"
                            className="w-full bg-black border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white focus:border-amber-500 outline-none"
                          />
                        </div>

                        {/* Botão de OK / Aplicar Filtros com destaque */}
                        <button
                          type="button"
                          onClick={() => fetchSalesData(true)}
                          disabled={loadingSales}
                          className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-95 text-black px-6 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 cursor-pointer shrink-0"
                          title="Aplicar todos os filtros selecionados"
                        >
                          {loadingSales ? (
                            <Loader2 size={15} className="animate-spin text-black" />
                          ) : (
                            <Check size={15} strokeWidth={3} className="text-black" />
                          )}
                          <span>Aplicar Filtros (OK)</span>
                        </button>

                        {(salesStartDate || salesEndDate || salesProductId !== 'all' || salesProductType !== 'all' || salesStatus !== 'all' || salesPaymentType !== 'all' || salesSearch || salesDatePreset !== 'all') && (
                          <button
                            type="button"
                            onClick={() => {
                              setSalesStartDate('');
                              setSalesEndDate('');
                              setSalesProductId('all');
                              setSalesProductType('all');
                              setSalesStatus('all');
                              setSalesPaymentType('all');
                              setSalesSearch('');
                              setSalesDatePreset('all');
                              setTimeout(() => fetchSalesData(true), 50);
                            }}
                            className="bg-zinc-800 hover:bg-zinc-700 text-gray-300 border border-white/10 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shrink-0 cursor-pointer"
                          >
                            Limpar Filtros
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Analytics Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Top Products */}
                      <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <BarChart3 size={18} className="text-emerald-400" />
                          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Produtos Mais Vendidos (Faturamento)</h4>
                        </div>

                        {salesMetrics.topProducts && salesMetrics.topProducts.length > 0 ? (
                          <div className="space-y-3">
                            {salesMetrics.topProducts.map((p: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between bg-black/40 p-3 rounded-xl border border-white/5">
                                <div className="flex items-center gap-3">
                                  <span className={`w-6 h-6 flex items-center justify-center rounded-lg font-black text-xs ${
                                    idx === 0 ? 'bg-amber-500 text-black' : idx === 1 ? 'bg-gray-300 text-black' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-zinc-800 text-gray-400'
                                  }`}>
                                    #{idx + 1}
                                  </span>
                                  <div>
                                    <span className="text-xs font-bold text-white block">{p.name}</span>
                                    <span className="text-[10px] text-gray-500 uppercase tracking-wider">{p.count} venda(s) realizada(s)</span>
                                  </div>
                                </div>
                                <span className="text-sm font-black text-emerald-400">
                                  R$ {p.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500 py-4 text-center">Nenhum dado de vendas aprovadas no período.</p>
                        )}
                      </div>

                      {/* Payment Method Distribution */}
                      <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6 space-y-4">
                        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                          <CreditCard size={18} className="text-purple-400" />
                          <h4 className="font-bold text-white text-sm uppercase tracking-wider">Métodos de Pagamento Utilizados</h4>
                        </div>

                        {salesMetrics.paymentTypeDistribution && Object.keys(salesMetrics.paymentTypeDistribution).length > 0 ? (
                          <div className="space-y-4">
                            {Object.entries(salesMetrics.paymentTypeDistribution).map(([method, data]: [string, any]) => {
                              const pct = salesMetrics.totalCount ? Math.round((data.count / salesMetrics.totalCount) * 100) : 0;
                              return (
                                <div key={method} className="space-y-1.5">
                                  <div className="flex justify-between items-center text-xs">
                                    <span className="font-bold text-white uppercase">{method === 'CREDIT_CARD' ? 'Cartão de Crédito' : method === 'BANK_SLIP' ? 'Boleto Bancário' : method}</span>
                                    <span className="text-gray-400 font-mono">{data.count} vendas ({pct}%) - R$ {data.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                  </div>
                                  <div className="w-full bg-black rounded-full h-2 overflow-hidden border border-white/5">
                                    <div
                                      className="bg-purple-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-500 py-4 text-center">Nenhum método registrado no período.</p>
                        )}
                      </div>
                    </div>

                    {/* Sales Table */}
                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 overflow-hidden space-y-2">
                      <div className="p-4 border-b border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
                            Listagem de Transações
                          </span>
                          <span className="text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                            Exibindo {Math.min(visibleSalesCount, salesList.length)} de {salesList.length}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fetchSalesData(false)}
                            disabled={loadingSales}
                            className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-gray-300 hover:text-white rounded-lg border border-white/10 transition-all cursor-pointer"
                            title="Atualizar lista"
                          >
                            <RefreshCw size={14} className={loadingSales ? 'animate-spin' : ''} />
                          </button>
                          {loadingSales && <Loader2 className="animate-spin text-emerald-400" size={16} />}
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-[900px]">
                          <thead>
                            <tr className="border-b border-white/10 bg-white/5">
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Data / Hora</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Transação (HP)</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Aluno / Comprador</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Produto</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Método</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Valor</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                              <th className="px-5 py-3.5 text-[11px] font-black text-gray-400 uppercase tracking-widest text-center">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {salesList.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                                  Nenhuma venda encontrada com os filtros selecionados.
                                </td>
                              </tr>
                            ) : (
                              salesList.slice(0, visibleSalesCount).map((sale) => {
                                const isAppr = sale.status === 'approved';
                                const isRef = sale.status === 'refunded';
                                const isCanc = sale.status === 'canceled';

                                return (
                                  <tr key={sale.id || sale.transaction_id} className="hover:bg-white/5 transition-colors">
                                    <td className="px-5 py-4 whitespace-nowrap text-xs text-gray-300 font-medium">
                                      {new Date(sale.purchase_date || sale.created_at).toLocaleDateString('pt-BR', {
                                        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                      })}
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                      <span className="font-mono text-[11px] bg-black/60 px-2.5 py-1 rounded-lg border border-white/10 text-amber-300 font-bold">
                                        {sale.transaction_id || 'N/A'}
                                      </span>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-white">{sale.buyer_name || 'Aluno'}</span>
                                        <span className="text-[10px] text-gray-400 font-mono">{sale.buyer_email}</span>
                                      </div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <div className="flex flex-col">
                                        <span className="text-xs font-bold text-gray-200">{sale.product_name}</span>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                          <span className="text-[10px] bg-zinc-800 text-gray-400 px-2 py-0.5 rounded border border-white/5 font-semibold">
                                            ID: {sale.product_id}
                                          </span>
                                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase ${
                                            sale.product_type === 'main_product' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                                            sale.product_type === 'ai_subscription' ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30' :
                                            'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                          }`}>
                                            {sale.product_type === 'main_product' ? 'Principal' : sale.product_type === 'ai_subscription' ? 'IA VIP' : 'Curso'}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                      <span className="text-[11px] font-bold text-gray-300 uppercase bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                                        {sale.payment_type === 'CREDIT_CARD' ? 'Cartão' : sale.payment_type === 'BANK_SLIP' ? 'Boleto' : sale.payment_type || 'PIX'}
                                      </span>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                      <span className={`text-sm font-black ${isAppr ? 'text-emerald-400' : 'text-gray-500 line-through'}`}>
                                        R$ {Number(sale.amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </span>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap">
                                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border uppercase tracking-wider ${
                                        isAppr ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                                        isRef ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                                        isCanc ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                                        'bg-amber-500/20 text-amber-400 border-amber-500/30'
                                      }`}>
                                        {isAppr ? 'Aprovada' : isRef ? 'Reembolsada' : isCanc ? 'Cancelada' : sale.status}
                                      </span>
                                    </td>
                                    <td className="px-5 py-4 whitespace-nowrap text-center">
                                      <button
                                        onClick={() => setSelectedSaleDetail(sale)}
                                        className="p-2 bg-zinc-800 hover:bg-zinc-700 text-gray-300 hover:text-white rounded-xl border border-white/10 transition-all"
                                        title="Ver Payload e Detalhes do Webhook"
                                      >
                                        <Eye size={16} />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Paginação de 20 em 20 com botão de atualizar e carregar mais 20 */}
                      <div className="p-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 bg-black/40">
                        <div className="text-xs text-gray-400">
                          Exibindo <span className="font-bold text-white">{Math.min(visibleSalesCount, salesList.length)}</span> de <span className="font-bold text-white">{salesList.length}</span> transações
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fetchSalesData(false)}
                            disabled={loadingSales}
                            className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-600 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition-all border border-white/10 cursor-pointer"
                            title="Atualizar lista de vendas"
                          >
                            <RefreshCw size={13} className={loadingSales ? 'animate-spin' : ''} />
                            <span>Atualizar</span>
                          </button>

                          {visibleSalesCount < salesList.length && (
                            <button
                              type="button"
                              onClick={() => setVisibleSalesCount(prev => prev + 20)}
                              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                            >
                              <span>Carregar Mais 20 Transações (+20)</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Payload Audit Modal */}
                    {selectedSaleDetail && (
                      <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
                        <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
                          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/40">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                                <DollarSign size={20} />
                              </div>
                              <div>
                                <h4 className="font-bold text-white text-base">Detalhes da Venda & Webhook Payload</h4>
                                <p className="text-xs text-gray-400 font-mono">Transação: {selectedSaleDetail.transaction_id}</p>
                              </div>
                            </div>
                            <button
                              onClick={() => setSelectedSaleDetail(null)}
                              className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/10"
                            >
                              <X size={20} />
                            </button>
                          </div>

                          <div className="p-6 overflow-y-auto space-y-6">
                            {/* Summary Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                              <div className="bg-black/50 p-3 rounded-xl border border-white/5">
                                <span className="text-gray-500 text-[10px] block font-bold uppercase">Aluno</span>
                                <span className="text-white font-bold block">{selectedSaleDetail.buyer_name}</span>
                                <span className="text-gray-400 text-[11px] font-mono">{selectedSaleDetail.buyer_email}</span>
                              </div>
                              <div className="bg-black/50 p-3 rounded-xl border border-white/5">
                                <span className="text-gray-500 text-[10px] block font-bold uppercase">Produto</span>
                                <span className="text-white font-bold block">{selectedSaleDetail.product_name}</span>
                                <span className="text-amber-400 text-[11px] font-mono">ID Hotmart: {selectedSaleDetail.product_id}</span>
                              </div>
                              <div className="bg-black/50 p-3 rounded-xl border border-white/5 col-span-2 sm:col-span-1">
                                <span className="text-gray-500 text-[10px] block font-bold uppercase">Valor & Status</span>
                                <span className="text-emerald-400 font-black text-sm block">R$ {Number(selectedSaleDetail.amount || 0).toFixed(2)}</span>
                                <span className="text-gray-400 text-[10px] uppercase font-bold">{selectedSaleDetail.status} ({selectedSaleDetail.payment_type})</span>
                              </div>
                            </div>

                            {/* Raw Payload JSON */}
                            <div className="space-y-2">
                              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">
                                Payload Original do Webhook Hotmart (JSON Audit)
                              </span>
                              <pre className="bg-black p-4 rounded-2xl border border-white/10 font-mono text-[11px] text-amber-200/90 overflow-x-auto max-h-72">
                                {JSON.stringify(selectedSaleDetail.raw_payload || selectedSaleDetail, null, 2)}
                              </pre>
                            </div>
                          </div>

                          <div className="p-4 border-t border-white/10 bg-black/40 flex justify-end">
                            <button
                              onClick={() => setSelectedSaleDetail(null)}
                              className="bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                            >
                              Fechar
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'security' && (
                    <div className="max-w-2xl space-y-8 pb-20">
                    <div>
                      <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Segurança</h3>
                      <p className="text-sm text-gray-500">Gerencie suas configurações de segurança.</p>
                    </div>

                    {/* Default Login Method */}
                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500">
                          <LockIcon size={20} />
                        </div>
                        <h4 className="font-bold text-white tracking-tight">Método de Login Padrão</h4>
                      </div>

                      <div className="space-y-4">
                        <p className="text-xs text-gray-500 font-medium">Defina se o acesso padrão será com ou sem senha.</p>
                        <div className="flex p-1 bg-black rounded-xl border border-white/10">
                          <button 
                            onClick={() => setLocalSettings({ ...localSettings, auth_method: 'passwordless' })}
                            className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all ${localSettings?.auth_method === 'passwordless' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white'}`}
                          >
                            SEM SENHA
                          </button>
                          <button 
                            onClick={() => setLocalSettings({ ...localSettings, auth_method: 'password' })}
                            className={`flex-1 py-2.5 rounded-lg text-xs font-black transition-all ${localSettings?.auth_method === 'password' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-white'}`}
                          >
                            COM SENHA
                          </button>
                        </div>
                        
                        <button
                          onClick={saveAuthSettings}
                          className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-black py-4 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 border border-white/5 mt-2"
                        >
                          <Save size={16} />
                          SALVAR MÉTODO DE LOGIN
                        </button>
                      </div>
                    </div>

                    {/* Change My Password (Current Admin) */}
                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-600/20 rounded-lg text-purple-500">
                          <UserIcon size={20} />
                        </div>
                        <h4 className="font-bold text-white tracking-tight">Alterar Minha Senha</h4>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Nova Senha Pessoal</label>
                          <div className="relative">
                            <input 
                              type="password" 
                              value={newAdminPassword}
                              onChange={e => setNewAdminPassword(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none pr-10"
                              placeholder="Digite a nova senha..."
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600">
                              <LockIcon size={14} />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Confirmar Nova Senha</label>
                          <div className="relative">
                            <input 
                              type="password" 
                              value={confirmAdminPassword}
                              onChange={e => setConfirmAdminPassword(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none pr-10"
                              placeholder="Confirme a nova senha..."
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600">
                              <CheckCircle2 size={14} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={async () => {
                          if (newAdminPassword.length < 6) {
                            toast.error('A senha deve ter pelo menos 6 caracteres');
                            return;
                          }
                          if (newAdminPassword !== confirmAdminPassword) {
                            toast.error('As senhas não coincidem');
                            return;
                          }
                          
                          setUpdatingPassword(true);
                          try {
                            const { error } = await supabase.auth.updateUser({ password: newAdminPassword });
                            if (error) throw error;
                            
                            toast.success('Sua senha foi atualizada com sucesso!');
                            setNewAdminPassword('');
                            setConfirmAdminPassword('');
                          } catch (error: any) {
                            console.error('Password update error:', error);
                            toast.error('Erro ao atualizar senha: ' + (error.message || 'Erro desconhecido'));
                          } finally {
                            setUpdatingPassword(false);
                          }
                        }}
                        disabled={updatingPassword}
                        className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-black py-4 rounded-xl transition-all shadow-lg flex items-center justify-center gap-3 active:scale-95 border border-white/5"
                      >
                        {updatingPassword ? <Loader2 className="animate-spin" size={20} /> : (
                          <>
                            <Save size={20} /> ATUALIZAR MINHA SENHA
                          </>
                        )}
                      </button>
                    </div>

                    {/* Master Admin Settings */}
                    <div className="bg-zinc-900/50 rounded-2xl border border-white/10 p-8 space-y-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-amber-600/20 rounded-lg text-amber-500">
                          <Shield size={20} />
                        </div>
                        <h4 className="font-bold text-white tracking-tight">E-mail e Senha Master</h4>
                      </div>

                      <div className="space-y-6">
                        {/* Master Email */}
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">E-mail Super Admin (Mestre)</label>
                          <div className="relative group">
                            <input 
                              type="email" 
                              value={localSettings?.admin_email || ''}
                              onChange={(e) => setLocalSettings({ ...localSettings, admin_email: e.target.value })}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none pr-10"
                              placeholder="admin@seudominio.com"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                              <Mail size={14} />
                            </div>
                          </div>
                        </div>

                        {/* Master Password */}
                        <div className="space-y-2">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Senha Super Admin (Mestre)</label>
                          <div className="relative group">
                            <input 
                              type="password" 
                              value={adminPassword}
                              onChange={(e) => setAdminPassword(e.target.value)}
                              className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-blue-500 outline-none pr-10"
                              placeholder="Digite para alterar a senha master"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500">
                              <LockIcon size={14} />
                            </div>
                          </div>
                        </div>
                        
                        <button
                          onClick={saveAuthSettings}
                          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                        >
                          <Save size={16} />
                          SALVAR ACESSO MESTRE
                        </button>
                      </div>
                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Course Editor Modal */}
      {showCourseEditor && (
        <Suspense fallback={
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100]">
            <GlowingSpinner size="lg" />
          </div>
        }>
          <CourseEditor 
            courseId={editingCourseId && editingCourseId !== 'undefined' && editingCourseId !== 'null' ? editingCourseId : undefined} 
            packages={coursePackages}
            initialCourseData={manualEditorInitialCourse || undefined}
            initialModulesData={manualEditorInitialModules || undefined}
            onClose={() => {
              setShowCourseEditor(false);
              setEditingCourseId(null);
              setManualEditorInitialCourse(null);
              setManualEditorInitialModules(null);
              fetchCourses(false);
              fetchData();
            }} 
          />
        </Suspense>
      )}

      {/* AI Course Factory Modal */}
      {showAiCourseFactoryModal && (
        <Suspense fallback={null}>
          <AiCourseFactoryModal
            isOpen={showAiCourseFactoryModal}
            onClose={() => setShowAiCourseFactoryModal(false)}
            packages={coursePackages}
            onCourseCreated={(_newCourseId) => {
              fetchCourses(true);
              fetchData();
            }}
            onOpenManualEditor={(data) => {
              setEditingCourseId(null);
              setManualEditorInitialCourse(data.course);
              setManualEditorInitialModules(data.modules);
              setShowCourseEditor(true);
            }}
          />
        </Suspense>
      )}

      {/* AI Surgical Course Edit Modal */}
      {aiEditTargetCourse && (
        <Suspense fallback={null}>
          <AiCourseEditModal
            isOpen={Boolean(aiEditTargetCourse)}
            onClose={() => setAiEditTargetCourse(null)}
            scope="course"
            targetTitle={aiEditTargetCourse?.title}
            currentData={aiEditTargetCourse}
            onApplyChanges={async (modifiedData) => {
              if (!aiEditTargetCourse?.id) return;
              const updatePayload: any = {};
              if (modifiedData.title !== undefined) updatePayload.title = modifiedData.title;
              if (modifiedData.subtitle !== undefined) updatePayload.subtitle = modifiedData.subtitle;
              if (modifiedData.description !== undefined) updatePayload.description = modifiedData.description;
              if (modifiedData.benefits !== undefined) updatePayload.benefits = modifiedData.benefits;
              if (modifiedData.preview_title !== undefined) updatePayload.preview_title = modifiedData.preview_title;
              if (modifiedData.preview_subtitle !== undefined) updatePayload.preview_subtitle = modifiedData.preview_subtitle;
              if (modifiedData.preview_rich_text !== undefined) updatePayload.preview_rich_text = modifiedData.preview_rich_text;
              if (modifiedData.category !== undefined) updatePayload.category = modifiedData.category;

              const { error } = await supabase
                .from('courses')
                .update(updatePayload)
                .eq('id', aiEditTargetCourse.id);

              if (error) throw error;
              dataCache.invalidate('courses_list');
              dataCache.invalidate('admin_courses');
              fetchCourses(true);
            }}
          />
        </Suspense>
      )}

      {/* Main Product Global Selling Options Modal */}
      {showMainProductModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-[#16161a] border border-white/10 rounded-[32px] p-8 shadow-2xl space-y-6">
            <div className="space-y-2 text-center">
              <h3 className="text-sm font-black text-white uppercase tracking-widest">Configuração do Produto Principal</h3>
              <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider leading-relaxed">
                Configure os dados de venda para os produtos principais. Esta configuração é única para todos os cursos marcados como "Produto Principal".
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Preço do Produto Principal (Opcional)</label>
                <input
                  type="text"
                  value={(() => {
                    const numericValue = parseInt(mainPriceInput.replace(/\D/g, '')) || 0;
                    return (numericValue / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
                  })()}
                  onChange={e => {
                    const rawDigits = e.target.value.replace(/\D/g, '');
                    setMainPriceInput(rawDigits);
                  }}
                  placeholder="Ex: 197,00"
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none font-bold text-center transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">ID do Produto Hotmart (Webhook)</label>
                <input
                  type="text"
                  value={mainProductIdInput}
                  onChange={e => setMainProductIdInput(e.target.value)}
                  placeholder="Ex: 2381203"
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-white focus:border-emerald-500 outline-none font-mono text-center transition-all"
                />
                <p className="text-[8px] text-gray-600 uppercase font-black ml-1">
                  ID usado no webhook da Hotmart para liberar todos os produtos principais para a aluna.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest ml-1">Link de Check-out (Opcional)</label>
                <input
                  type="text"
                  value={mainCheckoutUrlInput}
                  onChange={e => setMainCheckoutUrlInput(e.target.value)}
                  placeholder="https://pay.hotmart.com/..."
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-[10px] text-gray-300 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowMainProductModal(false)}
                className="flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={savingMainProduct}
                onClick={handleSaveMainProduct}
                className="flex-1 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-all cursor-pointer"
              >
                {savingMainProduct ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPackageEditor && (
        <Suspense fallback={
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100]">
            <GlowingSpinner size="lg" />
          </div>
        }>
          <PackageEditor
            packageId={editingPackageId}
            courses={courses}
            onClose={() => {
              setShowPackageEditor(false);
              setEditingPackageId(null);
              fetchPackages();
              fetchCentralProducts();
              fetchData();
            }}
            onSave={async () => {
              setShowPackageEditor(false);
              setEditingPackageId(null);
              await fetchPackages();
              await fetchCentralProducts();
              fetchData();
            }}
          />
        </Suspense>
      )}

      {/* Course Viewer Modal (Professor Mode) */}
      {viewingCourseId && (
        <Suspense fallback={
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100]">
            <GlowingSpinner size="lg" />
          </div>
        }>
          <CourseViewer 
            courseId={viewingCourseId}
            userId={user.id}
            isProfessor={true}
            onClose={() => setViewingCourseId(null)}
          />
        </Suspense>
      )}

      {/* Text Editor Modal */}
      {editingTextKey && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <h3 className="font-bold text-white">Personalizar Texto</h3>
              <button onClick={() => setEditingTextKey(null)} className="text-gray-500 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleSaveText} className="p-6 space-y-4">
              <div className="space-y-2 opacity-50">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Chave (Key)</label>
                <input 
                  type="text" 
                  value={editingTextKey}
                  readOnly
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none cursor-not-allowed"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Valor (Texto)</label>
                <textarea 
                  value={editingTextValue}
                  onChange={e => setEditingTextValue(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none min-h-[120px]"
                  placeholder="Digite o texto personalizado..."
                  required
                />
                <p className="text-[10px] text-gray-500">Dica: Use variáveis como {'{nome_aluno}'} para textos dinâmicos.</p>
              </div>
              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-600/20"
              >
                Salvar Texto
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* User Creator Modal */}
      {showUserCreator && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-zinc-900 border border-white/10 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <h3 className="font-bold text-white">Cadastrar Novo Usuário</h3>
              <button onClick={() => setShowUserCreator(false)} className="text-gray-500 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Nome Completo</label>
                <input 
                  type="text" 
                  value={newUserName}
                  onChange={e => setNewUserName(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                  placeholder="Nome do aluno"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">E-mail</label>
                <input 
                  type="email" 
                  value={newUserEmail}
                  onChange={e => setNewUserEmail(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                  placeholder="email@exemplo.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Telefone</label>
                <div className="flex gap-2">
                  <div className="w-20 space-y-1">
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-600 text-xs font-bold">+</span>
                      <input 
                        type="text" 
                        value={newUserCountryCode}
                        onChange={e => setNewUserCountryCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className="w-full bg-black border border-white/10 rounded-xl pl-5 pr-2 py-3 text-white focus:border-blue-500 outline-none text-center text-sm font-bold"
                        placeholder="00"
                      />
                    </div>
                    <p className="text-[8px] text-gray-600 font-black uppercase text-center">Cód. País</p>
                  </div>
                  <div className="flex-1 space-y-1">
                    <input 
                      type="text" 
                      value={newUserPhone}
                      onChange={e => setNewUserPhone(e.target.value.replace(/\D/g, ''))}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none text-sm font-bold"
                      placeholder="Telefone com código de área"
                    />
                    <p className="text-[8px] text-gray-600 font-black uppercase font-bold">Telefone com código de área</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Senha Inicial</label>
                <input 
                  type="password" 
                  value={newUserPassword}
                  onChange={e => setNewUserPassword(e.target.value)}
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                  placeholder="••••••••"
                  required
                />
              </div>
              <button 
                type="submit"
                disabled={creatingUser}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
              >
                {creatingUser ? <Loader2 className="animate-spin" size={20} /> : <Plus size={20} />}
                Cadastrar Usuário
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Action Confirmation Modal */}
      {createPortal(
        <AnimatePresence>
          {confirmationModal.isOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
              onClick={() => setConfirmationModal(prev => ({ ...prev, isOpen: false }))}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden"
              >
                {/* Background decorative elements */}
                <div className={`absolute top-0 left-0 w-full h-1.5 ${confirmationModal.type === 'danger' ? 'bg-red-500' : 'bg-blue-500'}`} />
                <div className={`absolute -top-24 -right-24 w-64 h-64 rounded-full blur-[100px] ${confirmationModal.type === 'danger' ? 'bg-red-500/10' : 'bg-blue-500/10'}`} />
                
                <div className="relative z-10 space-y-6">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${confirmationModal.type === 'danger' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'}`}>
                    {confirmationModal.type === 'danger' ? <Trash2 size={28} /> : <AlertCircle size={28} />}
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter leading-none">{confirmationModal.title}</h3>
                    <p className="text-sm text-gray-400 font-medium leading-relaxed">{confirmationModal.message}</p>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      onClick={() => setConfirmationModal(prev => ({ ...prev, isOpen: false }))}
                      className="flex-1 py-4 px-6 bg-white/5 hover:bg-white/10 text-gray-400 font-bold rounded-2xl transition-all border border-white/5 active:scale-95 text-xs uppercase tracking-wider"
                    >
                      {confirmationModal.cancelText || 'Cancelar'}
                    </button>
                    <button
                      onClick={() => {
                        confirmationModal.onConfirm();
                        setConfirmationModal(prev => ({ ...prev, isOpen: false }));
                      }}
                      className={`flex-1 py-4 px-6 text-white font-black rounded-2xl transition-all shadow-xl uppercase tracking-tighter active:scale-95 text-xs ${
                        confirmationModal.type === 'danger' 
                          ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' 
                          : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                      }`}
                    >
                      {confirmationModal.confirmText || 'Confirmar'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Custom PWA URL Modal */}
      <AnimatePresence>
        {showAddPwaImageUrl && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddPwaImageUrl(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[32px] shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent" />
              
              <div className="p-8 pb-4">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-black text-white uppercase italic tracking-tighter">Adicionar Captura</h3>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Insira o link da imagem para o carrossel</p>
                  </div>
                  <button 
                    onClick={() => setShowAddPwaImageUrl(null)}
                    className="p-2 hover:bg-white/5 rounded-full text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-primary uppercase tracking-[0.2em] ml-1">Link Direto da Imagem</label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-500 group-focus-within:text-primary transition-colors">
                        <ImageIcon size={18} />
                      </div>
                      <input 
                        autoFocus
                        type="text"
                        placeholder="https://exemplo.com/imagem.jpg"
                        value={pwaUrlInput}
                        onChange={(e) => setPwaUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && pwaUrlInput.trim()) {
                            const val = pwaUrlInput.trim();
                            showAddPwaImageUrl.updateFn([...showAddPwaImageUrl.currentUrls, val]);
                            setPwaUrlInput('');
                            setShowAddPwaImageUrl(null);
                          }
                        }}
                        className="w-full bg-black border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white text-sm focus:border-primary outline-none transition-all placeholder:text-gray-700 shadow-inner"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => setShowAddPwaImageUrl(null)}
                      className="flex-1 px-6 py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                    >
                      Cancelar
                    </button>
                    <button 
                      disabled={!pwaUrlInput.trim()}
                      onClick={() => {
                        const val = pwaUrlInput.trim();
                        showAddPwaImageUrl.updateFn([...showAddPwaImageUrl.currentUrls, val]);
                        setPwaUrlInput('');
                        setShowAddPwaImageUrl(null);
                      }}
                      className="flex-1 px-6 py-4 bg-primary text-black rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-20 disabled:grayscale disabled:scale-100"
                    >
                      Adicionar Captura
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product Mapping Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-zinc-900 border border-white/10 rounded-3xl max-w-xl w-full p-8 space-y-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <Store className="text-amber-400" size={24} />
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  {editingProduct ? 'Editar Produto Hotmart' : 'Mapear Novo Produto Hotmart'}
                </h3>
              </div>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-2 text-gray-500 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 transition-all"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">ID do Produto Hotmart</label>
                <input
                  type="text"
                  value={productForm.hotmart_product_id}
                  onChange={(e) => setProductForm({ ...productForm, hotmart_product_id: e.target.value })}
                  placeholder="Ex: 3892019 (Deixe em branco se for cadastrar depois)"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none font-mono"
                />
                <p className="text-[10px] text-gray-500">ID numérico da Hotmart. Se deixado em branco, o produto será marcado com o aviso &quot;Cadastrar ID Hotmart (Pendente)&quot;.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Tipo do Produto *</label>
                  <select
                    value={productForm.product_type}
                    onChange={(e) => {
                      const newType = e.target.value as any;
                      let defaultName = '';
                      if (newType === 'main_product') defaultName = 'Produto Principal (Acesso Geral à Plataforma)';
                      if (newType === 'ai_subscription') defaultName = 'IA Expert VIP (Ilimitada)';
                      setProductForm({
                        ...productForm,
                        product_type: newType,
                        internal_target_id: '',
                        name: defaultName,
                        is_active: true
                      });
                    }}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                  >
                    <option value="main_product">PRODUTO PRINCIPAL (Acesso Geral à Plataforma)</option>
                    <option value="course">CURSO INDIVIDUAL PAGO</option>
                    <option value="package">PACOTE DE CURSOS / OFERTA ESPECIAL</option>
                    <option value="ai_subscription">ASSINATURA IA (Uso Ilimitado)</option>
                  </select>
                </div>

                {productForm.product_type === 'course' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      Curso Correspondente *
                    </label>
                    <select
                      value={productForm.internal_target_id}
                      onChange={(e) => {
                        const selectedCourse = courses.find(c => c.id === e.target.value);
                        setProductForm({
                          ...productForm,
                          internal_target_id: e.target.value,
                          name: selectedCourse ? selectedCourse.title : '',
                          hotmart_product_id: selectedCourse?.hotmart_product_id || productForm.hotmart_product_id,
                          checkout_url: selectedCourse?.checkout_url || productForm.checkout_url,
                          is_active: true
                        });
                      }}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                    >
                      <option value="">Selecione um curso...</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {productForm.product_type === 'package' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">
                      Pacote de Cursos Correspondente *
                    </label>
                    <select
                      value={productForm.internal_target_id}
                      onChange={(e) => {
                        const selectedPkg = coursePackages.find(p => p.id === e.target.value);
                        setProductForm({
                          ...productForm,
                          internal_target_id: e.target.value,
                          name: selectedPkg ? selectedPkg.title : '',
                          hotmart_product_id: selectedPkg?.hotmart_product_id || productForm.hotmart_product_id,
                          checkout_url: selectedPkg?.hotmart_checkout_url || productForm.checkout_url,
                          is_active: true
                        });
                      }}
                      className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                    >
                      <option value="">Selecione um pacote...</option>
                      {coursePackages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.title} ({pkg.package_courses?.length || 0} cursos)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Nome do Produto *</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  disabled={productForm.product_type === 'course' || productForm.product_type === 'package'}
                  placeholder={
                    productForm.product_type === 'course' ? 'Selecione o Curso Correspondente acima' :
                    productForm.product_type === 'package' ? 'Selecione o Pacote Correspondente acima' :
                    'Ex: Acesso Geral Plataforma ou Curso Completo'
                  }
                  className={`w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none ${
                    (productForm.product_type === 'course' || productForm.product_type === 'package') ? 'opacity-90 bg-zinc-950 text-amber-300 font-bold cursor-not-allowed' : ''
                  }`}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Link de Checkout (Opcional)</label>
                <input
                  type="text"
                  value={productForm.checkout_url}
                  onChange={(e) => setProductForm({ ...productForm, checkout_url: e.target.value })}
                  placeholder="https://pay.hotmart.com/..."
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300 uppercase tracking-wider">Descrição / Observações Internas (Opcional)</label>
                <input
                  type="text"
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Ex: Oferta de Black Friday"
                  className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-amber-500 outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={savingProduct}
                onClick={handleSaveProduct}
                className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-black bg-amber-400 hover:bg-amber-300 disabled:opacity-50 transition-all flex items-center gap-2 shadow-lg shadow-amber-400/20"
              >
                {savingProduct ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Pré-visualização da Página HTML da IA Expert */}
      {previewUnlimitedHtmlModal && (
        <div className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6">
          <div className="bg-[#090d16] border border-white/20 w-full h-[95vh] max-w-4xl rounded-3xl flex flex-col overflow-hidden shadow-2xl relative">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-black/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-gradient-to-br from-amber-500/20 to-pink-500/20 rounded-xl text-amber-400 border border-amber-500/30">
                  <InfinityIcon size={18} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm sm:text-base leading-tight">
                    Pré-visualização: {draftCustomTexts['ai_expert.unlimited_modal_title'] ?? settings.custom_texts?.['ai_expert.unlimited_modal_title'] ?? 'How the Unlimited Plan Works'}
                  </h3>
                  <p className="text-[11px] text-gray-400">Assim é como suas alunas verão a página explicativa</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewUnlimitedHtmlModal(false)}
                className="p-2 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
                title="Fechar"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 w-full h-full overflow-hidden bg-[#090d16]">
              <iframe
                title="Pré-visualização HTML"
                srcDoc={(draftCustomTexts['ai_expert.unlimited_html'] ?? settings.custom_texts?.['ai_expert.unlimited_html'] ?? DEFAULT_UNLIMITED_INFO_HTML) || DEFAULT_UNLIMITED_INFO_HTML}
                className="w-full h-full border-none"
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-forms allow-top-navigation"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Criar Dúvida como Persona */}
      {showPersonaQuestionModal && (
        <div className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-[#0e131f] border border-white/20 w-full max-w-2xl rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl relative my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <UserPlus size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white italic uppercase tracking-tight">
                    Criar Pergunta como Persona
                  </h3>
                  <p className="text-xs text-gray-400">
                    Simule uma aluna enviando uma dúvida real em uma aula específica
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPersonaQuestionModal(false)}
                className="p-2 hover:bg-white/10 rounded-xl text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {/* Persona Identity */}
            <div className="space-y-4 bg-black/40 border border-white/5 rounded-2xl p-4">
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block">
                1. Identidade da Aluna (Persona)
              </label>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* Avatar Preview */}
                <div 
                  className="relative w-16 h-16 rounded-full bg-zinc-800 border-2 border-blue-500/40 overflow-hidden shrink-0 flex items-center justify-center cursor-pointer group shadow-lg"
                  onClick={() => personaAvatarFileInputRef.current?.click()}
                  title="Clique para trocar imagem"
                >
                  {personaQuestionAvatar ? (
                    <img 
                      src={personaQuestionAvatar} 
                      alt="Persona" 
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getRandomWomanAvatar(1);
                      }}
                    />
                  ) : (
                    <UserIcon size={24} className="text-gray-400" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <ImageIcon size={18} className="text-white" />
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2">
                  <input
                    type="text"
                    value={personaQuestionName}
                    onChange={(e) => setPersonaQuestionName(e.target.value)}
                    placeholder="Nome da aluna (Ex: Sarah Jenkins)"
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:border-blue-500 outline-none"
                  />
                  
                  {/* Quick Names (US English) */}
                  <div className="flex flex-wrap gap-1.5 items-center">
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Sugestões:</span>
                    {personaNameSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setPersonaQuestionName(sug)}
                        className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-[10px] font-medium text-gray-300 rounded-md border border-white/5 transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={rerollPersonaNames}
                      className="px-2 py-0.5 bg-blue-500/10 hover:bg-blue-500/20 text-[10px] font-bold text-blue-400 rounded-md border border-blue-500/20 transition-colors cursor-pointer flex items-center gap-1"
                      title="Sortear novos nomes americanos"
                    >
                      <RefreshCw size={10} />
                      Sortear mais
                    </button>
                  </div>
                </div>
              </div>

              {/* Avatar Presets & Upload */}
              <div className="space-y-1.5 pt-2 border-t border-white/5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Avatares Aleatórios (RandomUser)</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={rerollPersonaAvatars}
                      className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-lg border border-emerald-500/20 transition-colors"
                    >
                      <RefreshCw size={11} />
                      Sortear mais
                    </button>
                    <button
                      type="button"
                      onClick={() => personaAvatarFileInputRef.current?.click()}
                      className="text-[10px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                    >
                      <ImageIcon size={12} />
                      Enviar foto do dispositivo
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {personaAvatarOptions.map((avUrl, idx) => (
                    <button
                      key={`${avUrl}-${idx}`}
                      type="button"
                      onClick={() => setPersonaQuestionAvatar(avUrl)}
                      className={`w-9 h-9 rounded-full overflow-hidden border-2 shrink-0 transition-transform cursor-pointer ${
                        personaQuestionAvatar === avUrl ? 'border-blue-500 scale-105 ring-2 ring-blue-500/30' : 'border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={avUrl} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
                <input
                  type="file"
                  ref={personaAvatarFileInputRef}
                  onChange={handlePersonaAvatarFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>

            {/* Course & Chapter Selector */}
            <div className="space-y-4 bg-black/40 border border-white/5 rounded-2xl p-4">
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block">
                2. Onde a Dúvida será Publicada?
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Curso</span>
                  <select
                    value={personaSelectedCourseId}
                    onChange={(e) => {
                      const cId = e.target.value;
                      setPersonaSelectedCourseId(cId);
                      loadChaptersForPersonaCourse(cId);
                    }}
                    className="w-full bg-black border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs focus:border-blue-500 outline-none"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Aula / Lição</span>
                    {loadingChaptersForPersona && <GlowingSpinner size="xs" color="blue" />}
                  </div>
                  <select
                    value={personaSelectedChapterId}
                    onChange={(e) => setPersonaSelectedChapterId(e.target.value)}
                    disabled={loadingChaptersForPersona || courseChaptersForPersona.length === 0}
                    className="w-full bg-black border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs focus:border-blue-500 outline-none disabled:opacity-50"
                  >
                    {courseChaptersForPersona.length === 0 ? (
                      <option value="">Nenhuma aula encontrada</option>
                    ) : (
                      courseChaptersForPersona.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.module_title ? `[${ch.module_title}] ` : ''}{ch.title}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            </div>

            {/* Question */}
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-wider text-gray-400 block">
                3. Pergunta da Aluna
              </label>
              <textarea
                rows={3}
                value={personaQuestionText}
                onChange={(e) => setPersonaQuestionText(e.target.value)}
                placeholder="Ex: No minuto 04:20 você explica sobre a comunicação assertiva, como aplico isso no meu caso?"
                className="w-full bg-black border border-white/10 rounded-xl p-3.5 text-white text-sm focus:border-blue-500 outline-none leading-relaxed"
              />
            </div>

            {/* Pre-Answer Option */}
            <div className="bg-black/30 border border-white/5 rounded-2xl p-4 space-y-3">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={personaIncludeAnswer}
                  onChange={(e) => setPersonaIncludeAnswer(e.target.checked)}
                  className="w-4 h-4 rounded bg-black border-white/20 text-blue-500 focus:ring-blue-500"
                />
                <span className="text-xs font-bold text-white">
                  Já incluir resposta da Expert ({settings?.custom_texts?.['ai_expert.name'] || 'Victoria'})?
                </span>
              </label>

              {personaIncludeAnswer && (
                <div className="pt-2 space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2 text-primary text-[10px] font-black uppercase tracking-wider">
                    <CheckCircle2 size={12} />
                    Resposta assinada por {settings?.custom_texts?.['ai_expert.name'] || 'Victoria'}
                  </div>
                  <textarea
                    rows={4}
                    value={personaAnswerText}
                    onChange={(e) => setPersonaAnswerText(e.target.value)}
                    placeholder="Digite a resposta completa da Expert..."
                    className="w-full bg-black/60 border border-primary/40 rounded-xl p-3.5 text-white text-sm focus:border-primary outline-none leading-relaxed"
                  />
                  <p className="text-[11px] text-gray-500">
                    Se preenchida, a resposta aparecerá imediatamente na aula com o nome e foto da Expert configurados na aba IA Expert.
                  </p>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowPersonaQuestionModal(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={submittingPersonaQuestion || !personaQuestionName.trim() || !personaQuestionText.trim() || !personaSelectedChapterId}
                onClick={handleSubmitPersonaQuestion}
                className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 transition-all flex items-center gap-2 shadow-lg shadow-blue-600/25 active:scale-95 cursor-pointer"
              >
                {submittingPersonaQuestion ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                Publicar Dúvida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Cropper Modal for IA Expert Avatar */}
      <ImageCropperModal
        isOpen={expertCropperOpen}
        onClose={() => {
          setExpertCropperOpen(false);
          setExpertCropperCustomSrc(null);
        }}
        aspectRatio={1}
        title="Foto da IA Expert (Proporção 1:1 Quadrada)"
        initialImageSrc={
          expertCropperCustomSrc || 
          draftCustomTexts['ai_expert.avatar_url']?.trim() || 
          settings.custom_texts?.['ai_expert.avatar_url']?.trim() || 
          'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp'
        }
        allowUpload={true}
        onConfirm={handleExpertCropperConfirm}
      />

      {showQuestionsReauthModal && createPortal(
        <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmQuestionsReauth}
            className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Lock size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider text-white">Confirmar Sessão Admin</h4>
                  <p className="text-xs text-gray-400">Para gravar/excluir na tabela chapter_questions</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQuestionsReauthModal(false)}
                className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5"
              >
                <X size={18} />
              </button>
            </div>

            {questionsReauthError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
                {questionsReauthError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  E-mail Admin
                </label>
                <input
                  type="email"
                  required
                  value={questionsReauthEmail}
                  onChange={(e) => setQuestionsReauthEmail(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <input
                    type={showQuestionsReauthPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={questionsReauthPassword}
                    onChange={(e) => setQuestionsReauthPassword(e.target.value)}
                    placeholder="Digite sua senha de administrador"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-white outline-none focus:border-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowQuestionsReauthPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs font-bold"
                  >
                    {showQuestionsReauthPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowQuestionsReauthModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isQuestionsReauthLoading}
                className="px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-primary hover:bg-primary-hover disabled:opacity-50 flex items-center gap-2"
              >
                {isQuestionsReauthLoading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                Confirmar e Continuar
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
