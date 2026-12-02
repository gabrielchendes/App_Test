import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { ChapterQuestion } from '../types/lms';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import { Send, User as UserIcon, Loader2, MessageSquare, ShieldCheck, CheckCircle2, Lock, X, Eye, EyeOff } from 'lucide-react';
import { GlowingSpinner } from './GlowingSpinner';
import { toast } from '../lib/customToast';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { ptBR, enUS, es } from 'date-fns/locale';
import { safeFetch } from '../lib/utils';
import {
  ensureValidSupabaseSession,
  getPersistedUserEmail,
  reauthenticateSupabaseSession,
  isRlsOrAuthError
} from '../lib/authSession';

interface ChapterQuestionsProps {
  chapterId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string;
  isProfessor?: boolean;
}

export default function ChapterQuestions({ chapterId, userId: initialUserId, userName: initialUserName, userAvatarUrl: initialAvatar, isProfessor = false }: ChapterQuestionsProps) {
  const { t } = useI18n();
  const { settings } = useSettings();
  const [questions, setQuestions] = useState<ChapterQuestion[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showReauthModal, setShowReauthModal] = useState(false);
  const [reauthEmail, setReauthEmail] = useState('');
  const [reauthPassword, setReauthPassword] = useState('');
  const [showReauthPassword, setShowReauthPassword] = useState(false);
  const [reauthError, setReauthError] = useState('');
  const [isReauthenticating, setIsReauthenticating] = useState(false);
  const [pendingQuestionText, setPendingQuestionText] = useState<string | null>(null);
  
  // Real user data from session/profile
  const [userData, setUserData] = useState({
    id: initialUserId,
    name: initialUserName,
    avatar: initialAvatar
  });

  const getPersistedStudent = () => {
    try {
      const raw = localStorage.getItem('mt_persistent_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.id || parsed.email)) {
          return {
            id: parsed.id as string | undefined,
            email: parsed.email as string | undefined,
            name: (parsed.user_metadata?.full_name || parsed.user_metadata?.name || parsed.full_name || parsed.email?.split('@')[0]) as string | undefined,
            avatar: (parsed.user_metadata?.avatar_url || parsed.user_metadata?.picture || parsed.avatar_url) as string | undefined
          };
        }
      }
    } catch {}
    return null;
  };

  useEffect(() => {
    async function getRealProfile() {
      try {
        const persisted = getPersistedStudent();
        const validSession = await ensureValidSupabaseSession();
        const sessionUser = validSession?.user;
        const targetUserId = sessionUser?.id || persisted?.id || initialUserId;

        let profileName = '';
        let profileAvatar = '';
        if (targetUserId) {
          try {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, avatar_url')
              .eq('id', targetUserId)
              .maybeSingle();
            if (profile?.full_name) profileName = profile.full_name;
            if (profile?.avatar_url) profileAvatar = profile.avatar_url;
          } catch {}
        }

        const fallbackName =
          (initialUserName && initialUserName !== 'Aluno' && initialUserName !== 'Você' ? initialUserName : '') ||
          persisted?.name ||
          initialUserName ||
          'Aluna';

        setUserData({
          id: targetUserId,
          name: profileName || sessionUser?.user_metadata?.full_name || sessionUser?.email?.split('@')[0] || fallbackName,
          avatar: profileAvatar || sessionUser?.user_metadata?.avatar_url || persisted?.avatar || initialAvatar
        });
      } catch (err) {
        console.warn('Silent note: Could not load user profile in ChapterQuestions, using props fallback', err);
      }
    }
    getRealProfile();
  }, [initialUserId, initialUserName, initialAvatar]);

  useEffect(() => {
    fetchQuestions();

    const channel = supabase
      .channel(`chapter_questions_${chapterId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chapter_questions', filter: `chapter_id=eq.${chapterId}` },
        () => fetchQuestions()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [chapterId]);

  const fetchQuestions = async () => {
    try {
      const { data, error } = await supabase
        .from('chapter_questions')
        .select('*')
        .eq('chapter_id', chapterId)
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === '42P01') {
          console.warn('Questions table not found. Please run the SQL setup in SUPABASE_SETUP.md');
        } else {
          console.warn('Note fetching chapter_questions:', error);
        }
      } else if (Array.isArray(data)) {
        setQuestions(data);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setLoading(false);
    }
  };

  const notifyAdmin = async (type: 'question', content: string) => {
    try {
      const validSession = await ensureValidSupabaseSession();
      const persisted = getPersistedStudent();
      const studentName =
        (userData.name && userData.name !== 'Aluno' && userData.name !== 'Você' ? userData.name : '') ||
        validSession?.user?.user_metadata?.full_name ||
        persisted?.name ||
        validSession?.user?.email?.split('@')[0] ||
        'Aluna';
      const title = '❓ Nova dúvida na Aula';
      const cleanSnippet = content.trim().substring(0, 100) + (content.length > 100 ? '...' : '');
      const body = `${studentName} perguntou: "${cleanSnippet}"`;
      
      console.log('🔔 [ChapterQuestions] Disparando notificação PUSH para o Admin:', { title, body, chapterId });

      safeFetch('/api/v1/notifications?action=notify-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(validSession?.access_token ? { 'Authorization': `Bearer ${validSession.access_token}` } : {})
        },
        body: JSON.stringify({
          title,
          body,
          data: {
            type: 'chapter_question',
            url: '/?tab=admin&subtab=questions',
            chapterId
          }
        })
      }).catch(e => console.warn('[ChapterQuestions] Erro ao notificar admin:', e));
    } catch (e) {
      console.warn('Notice notifying admin:', e);
    }
  };

  const submitQuestionCore = async (questionText: string) => {
    const validSession = await ensureValidSupabaseSession();
    const persisted = getPersistedStudent();
    const currentUserId = validSession?.user?.id || userData.id || persisted?.id || initialUserId;
    const currentUserEmail = validSession?.user?.email || persisted?.email || getPersistedUserEmail();
    const currentUserName =
      (userData.name && userData.name !== 'Aluno' && userData.name !== 'Você' ? userData.name : '') ||
      validSession?.user?.user_metadata?.full_name ||
      persisted?.name ||
      (currentUserEmail ? currentUserEmail.split('@')[0] : '') ||
      'Aluna';

    if (!currentUserId && !currentUserEmail) {
      setPendingQuestionText(questionText);
      setReauthEmail(currentUserEmail || 'gabrielchendes@gmail.com');
      setReauthPassword('');
      setReauthError('Sessão expirada. Entre com seu e-mail e senha para enviar sua dúvida.');
      setShowReauthModal(true);
      return;
    }

    let saved = false;
    let lastErrorMessage = '';

    // 1. Try direct authenticated Supabase insert when a live JWT session exists
    if (validSession?.access_token && currentUserId) {
      const { error } = await supabase.from('chapter_questions').insert({
        chapter_id: chapterId,
        user_id: currentUserId,
        user_name: currentUserName,
        user_avatar_url: userData.avatar || persisted?.avatar || null,
        question: questionText
      });

      if (!error) {
        saved = true;
      } else {
        lastErrorMessage = error.message || '';
        console.warn('[ChapterQuestions] Direct insert fallback via backend API:', error.message);
      }
    }

    // 2. Fallback via backend API (requires SUPABASE_SERVICE_ROLE_KEY or valid Bearer JWT)
    if (!saved) {
      const apiRes = await safeFetch('/api/v1/admin?action=student-question-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(validSession?.access_token ? { 'Authorization': `Bearer ${validSession.access_token}` } : {})
        },
        body: JSON.stringify({
          chapter_id: chapterId,
          user_id: currentUserId,
          user_email: currentUserEmail,
          user_name: currentUserName,
          user_avatar_url: userData.avatar || persisted?.avatar || null,
          question: questionText
        })
      });

      if (apiRes?.success) {
        saved = true;
      } else {
        const rawErr = apiRes?.error || lastErrorMessage || '';
        const isPermissionBlock =
          apiRes?.status === 403 ||
          apiRes?.status === 401 ||
          rawErr.includes('403') ||
          isRlsOrAuthError(rawErr);

        if (isPermissionBlock && !validSession?.access_token) {
          setPendingQuestionText(questionText);
          setReauthEmail(currentUserEmail || 'gabrielchendes@gmail.com');
          setReauthPassword('');
          setReauthError('Sua sessão no Supabase expirou neste navegador. Confirme sua senha para gravar na tabela chapter_questions.');
          setShowReauthModal(true);
          return;
        }

        const friendlyError = isPermissionBlock
          ? (rawErr && !rawErr.startsWith('API Error')
              ? rawErr
              : 'Permissão negada ao gravar na tabela chapter_questions (RLS 42501 / SUPABASE_SERVICE_ROLE_KEY ausente).')
          : (rawErr || 'Erro ao salvar sua dúvida na tabela chapter_questions.');
        console.warn('[ChapterQuestions] Question save blocked:', friendlyError);
        toast.error(friendlyError);
        return;
      }
    }

    toast.success(t('course.question_sent') || 'Dúvida enviada com sucesso!');
    notifyAdmin('question', questionText).catch(err => console.warn('Notification failed:', err));
    setNewQuestion('');
    setPendingQuestionText(null);
    fetchQuestions();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const questionText = newQuestion.trim();
    if (!questionText || sending) return;

    setSending(true);
    try {
      await submitQuestionCore(questionText);
    } catch (error: any) {
      console.warn('[ChapterQuestions] Error sending question:', error?.message || error);
      toast.error(error?.message || 'Erro ao enviar dúvida');
    } finally {
      setSending(false);
    }
  };

  const handleConfirmReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    setReauthError('');
    setIsReauthenticating(true);
    try {
      const { session, error } = await reauthenticateSupabaseSession(reauthEmail, reauthPassword);
      if (error || !session?.access_token) {
        setReauthError(error || 'Não foi possível validar suas credenciais.');
        return;
      }
      setShowReauthModal(false);
      setReauthPassword('');
      toast.success('Sessão confirmada! Enviando sua dúvida...');
      const textToSend = (pendingQuestionText || newQuestion).trim();
      if (textToSend) {
        setSending(true);
        try {
          await submitQuestionCore(textToSend);
        } finally {
          setSending(false);
        }
      }
    } finally {
      setIsReauthenticating(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const locales: Record<string, any> = { ptBR, enUS, es };
      const locale = locales[t('community.locale') || 'ptBR'] || ptBR;
      const formatStr = t('community.date_format') || "d 'de' MMM, HH:mm";
      return format(new Date(dateString), formatStr, { locale });
    } catch (e) {
      return dateString;
    }
  };

  const expertName = settings?.custom_texts?.['ai_expert.name'] || 'Victoria';
  const expertAvatar = (settings?.custom_texts?.['ai_expert.avatar_url'] && settings.custom_texts['ai_expert.avatar_url'].trim())
    ? settings.custom_texts['ai_expert.avatar_url'].trim()
    : 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp';

  return (
    <div className="w-full space-y-8 mt-12 mb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center gap-3 border-b border-white/5 pb-4">
        <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
          <MessageSquare size={20} />
        </div>
        <h3 className="text-xl font-black uppercase italic tracking-tighter text-white">
          {t('course.questions_title') || 'Dúvidas sobre a Aula'}
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="bg-zinc-900 border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
        
        <textarea
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder={t('course.question_placeholder') || 'Qual é a sua dúvida?'}
          className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-white placeholder:text-gray-600 focus:border-primary/50 outline-none transition-all min-h-[100px] text-sm relative z-10"
        />
        
        <div className="flex justify-end relative z-10">
          <button
            type="submit"
            disabled={!newQuestion.trim() || sending}
            className="flex items-center gap-2 px-8 py-3 bg-primary hover:bg-primary-hover text-white font-black rounded-xl text-xs transition-all active:scale-95 disabled:opacity-50 shadow-lg shadow-primary/20"
          >
            {sending ? <GlowingSpinner size="xs" color="white" /> : <Send size={16} />}
            {t('course.send_question') || 'ENVIAR DÚVIDA'}
          </button>
        </div>
      </form>

      <div className="space-y-6">
        {loading ? (
          <div className="flex justify-center py-10">
            <GlowingSpinner size="md" />
          </div>
        ) : questions.length === 0 ? (
          <div className="text-center py-12 bg-white/5 rounded-3xl border border-dashed border-white/10">
            <p className="text-gray-500 font-medium italic">
              {t('course.no_questions') || 'Nenhuma dúvida enviada ainda.'}
            </p>
          </div>
        ) : (
          questions.map((q) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={q.id}
              className="bg-zinc-900/50 border border-white/5 rounded-3xl p-6 space-y-4 hover:border-white/10 transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-gray-500 border border-white/5 overflow-hidden shrink-0">
                    {q.user_avatar_url ? (
                      <img src={q.user_avatar_url} alt={q.user_name} className="w-full h-full object-cover" />
                    ) : (
                      <UserIcon size={20} />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm tracking-tight">{q.user_name}</h4>
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">{formatDate(q.created_at)}</p>
                  </div>
                </div>
                {!q.answer && (
                  <div className="px-3 py-1 bg-yellow-500/10 text-yellow-500 text-[9px] font-black uppercase tracking-widest rounded-full border border-yellow-500/20 italic">
                    {t('course.waiting_answer') || 'Aguardando Resposta'}
                  </div>
                )}
              </div>

              <div className="bg-black/30 rounded-2xl p-4">
                <p className="text-gray-300 text-sm leading-relaxed">{q.question}</p>
              </div>

              <AnimatePresence>
                {q.answer && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pt-4 border-t border-white/5 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/30 overflow-hidden shrink-0 shadow-md">
                        <img
                          src={expertAvatar}
                          alt={expertName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://fhnmpltilhongdofnzbj.supabase.co/storage/v1/object/public/contents/Victoria.webp';
                          }}
                        />
                      </div>
                      <h4 className="font-bold text-red-500 text-sm tracking-tight">{expertName}</h4>
                    </div>
                    <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-4">
                      <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">
                        {q.answer}
                      </p>
                      <div className="mt-2 flex items-center justify-end gap-2 text-[9px] font-black text-red-500/40 uppercase tracking-widest italic">
                        <CheckCircle2 size={10} />
                        {t('course.answered_at') || 'Respondido em'} {formatDate(q.answered_at || q.updated_at)}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>

      {showReauthModal && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReauth}
            className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Lock size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black uppercase tracking-wider text-white">Confirmar Sessão</h4>
                  <p className="text-xs text-gray-400">Para gravar sua dúvida em chapter_questions</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReauthModal(false)}
                className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-white/5"
              >
                <X size={18} />
              </button>
            </div>

            {reauthError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-300">
                {reauthError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  required
                  value={reauthEmail}
                  onChange={(e) => setReauthEmail(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary/50"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <input
                    type={showReauthPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={reauthPassword}
                    onChange={(e) => setReauthPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-white outline-none focus:border-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowReauthPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    {showReauthPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowReauthModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isReauthenticating}
                className="px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-primary hover:bg-primary-hover disabled:opacity-50 flex items-center gap-2"
              >
                {isReauthenticating ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                Confirmar e Enviar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
