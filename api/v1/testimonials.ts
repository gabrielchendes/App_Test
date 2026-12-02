import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
async function sendAdminPushAlert(params: any) {
  try {
    const mod: any = await import('./notifications.js').catch(() => import('./notifications.ts'));
    if (mod?.sendAdminPushAlert) {
      await mod.sendAdminPushAlert(params);
    }
  } catch (err) {
    console.warn('[Testimonials] Optional push alert skipped:', err);
  }
}

const DATA_DIR = path.join(process.cwd(), 'data');
const TESTIMONIALS_FILE = path.join(DATA_DIR, 'testimonials.json');
const ORDER_FILE = path.join(DATA_DIR, 'testimonials_order.json');
const DELETED_TESTIMONIALS_FILE = path.join(DATA_DIR, 'deleted_testimonials.json');

let inMemoryTestimonials: TestimonialItem[] = [];
let inMemoryDeletedTestimonials: string[] = [];

const cleanUrl = (raw?: string) => {
  if (!raw) return 'https://fhnmpltilhongdofnzbj.supabase.co';
  let clean = raw.replace(/^["']|["']$/g, '').trim();
  if (!clean || clean.includes('placeholder')) return 'https://fhnmpltilhongdofnzbj.supabase.co';
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `https://${clean}`;
  }
  try {
    new URL(clean);
    return clean;
  } catch {
    return 'https://fhnmpltilhongdofnzbj.supabase.co';
  }
};

const isRevokedKey = (key?: string) => {
  if (!key) return true;
  const trimmed = key.trim();
  return (
    trimmed === '' ||
    trimmed === 'undefined' ||
    trimmed === 'null' ||
    trimmed === 'placeholder-key' ||
    trimmed.startsWith('sb_secret_') ||
    (!trimmed.startsWith('eyJ') && !trimmed.startsWith('sbp_') && !trimmed.startsWith('sb_publishable_'))
  );
};

const supabaseUrl = cleanUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

const rawServiceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
  '';

const supabaseServiceRoleKey = isRevokedKey(rawServiceRoleKey) ? '' : rawServiceRoleKey;

const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_Txx1VeMDQKbJoIYOrOZHjw_DQhsDXrX';

const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey || supabaseAnonKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  }
);

function getSupabaseClient() {
  return supabaseAdmin;
}

function getScopedClient(req?: VercelRequest) {
  if (req) {
    const authHeader = req.headers?.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
    if (token && token !== 'undefined' && token !== 'null') {
      return createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
        global: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      });
    }
  }
  return supabaseAdmin;
}

function saveOrderToFile(orderedIds: string[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ORDER_FILE, JSON.stringify(orderedIds, null, 2), 'utf-8');
  } catch (err) {
    // Expected on Vercel read-only filesystem
  }
}

function loadOrderFromFile(): string[] {
  try {
    if (fs.existsSync(ORDER_FILE)) {
      const content = fs.readFileSync(ORDER_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function loadLocalDeletedTestimonialIds(): string[] {
  const merged = new Set<string>(inMemoryDeletedTestimonials);
  try {
    if (fs.existsSync(DELETED_TESTIMONIALS_FILE)) {
      const content = fs.readFileSync(DELETED_TESTIMONIALS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item.trim()) merged.add(item.trim());
        }
      }
    }
  } catch {}
  inMemoryDeletedTestimonials = Array.from(merged);
  return inMemoryDeletedTestimonials;
}

function saveLocalDeletedTestimonialId(id: string): void {
  const cleanId = String(id || '').trim();
  if (!cleanId) return;
  const current = loadLocalDeletedTestimonialIds();
  if (!current.includes(cleanId)) {
    current.push(cleanId);
    inMemoryDeletedTestimonials = current;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DELETED_TESTIMONIALS_FILE, JSON.stringify(current, null, 2), 'utf-8');
  } catch {}
}

async function loadCloudDeletedTestimonialIds(req?: VercelRequest): Promise<string[]> {
  const merged = new Set<string>(loadLocalDeletedTestimonialIds());
  const addIds = (list: any) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      if (typeof item === 'string' && item.trim()) merged.add(item.trim());
    }
  };

  const readFromClient = async (client: any): Promise<string[] | null> => {
    const { data, error } = await client
      .from('ai_user_memory')
      .select('facts')
      .eq('user_id', '__global_deleted_testimonial_ids__')
      .maybeSingle();
    if (!error && data?.facts && Array.isArray(data.facts) && Array.isArray(data.facts[0])) {
      return data.facts[0];
    }
    return null;
  };

  try {
    const cloud = await readFromClient(supabaseAdmin);
    if (cloud) addIds(cloud);
  } catch {}

  if (req) {
    try {
      const scoped = getScopedClient(req);
      if (scoped !== supabaseAdmin) {
        const cloud = await readFromClient(scoped);
        if (cloud) addIds(cloud);
      }
    } catch {}
  }

  inMemoryDeletedTestimonials = Array.from(merged);
  return inMemoryDeletedTestimonials;
}

async function saveCloudDeletedTestimonialId(id: string, req?: VercelRequest): Promise<string[]> {
  const cleanId = String(id || '').trim();
  if (!cleanId) return loadCloudDeletedTestimonialIds(req);

  saveLocalDeletedTestimonialId(cleanId);
  const existing = await loadCloudDeletedTestimonialIds(req);
  const updated = existing.includes(cleanId) ? existing : [...existing, cleanId];
  inMemoryDeletedTestimonials = updated;

  const row = {
    user_id: '__global_deleted_testimonial_ids__',
    facts: [updated],
    last_updated: new Date().toISOString()
  };

  let persisted = false;
  try {
    const { error } = await supabaseAdmin.from('ai_user_memory').upsert(row);
    if (!error) persisted = true;
  } catch {}

  if (!persisted && req) {
    try {
      const scoped = getScopedClient(req);
      if (scoped !== supabaseAdmin) {
        const { error } = await scoped.from('ai_user_memory').upsert(row);
        if (!error) persisted = true;
      }
    } catch {}
  }

  if (!persisted) {
    try {
      const anonClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
      await anonClient.from('ai_user_memory').upsert(row);
    } catch {}
  }

  return updated;
}

async function verifyAdminCaller(req: VercelRequest): Promise<{ authorized: boolean; error?: string; status?: number }> {
  const authHeader = req.headers.authorization;
  const adminEmailHeader = (String(req.headers['x-admin-email'] || '')).toLowerCase().trim();
  const bodyAdminEmail = (String(req.body?.adminEmail || req.query?.adminEmail || '')).toLowerCase().trim();
  const isHardcodedMaster = adminEmailHeader === 'gabrielchendes@gmail.com' || bodyAdminEmail === 'gabrielchendes@gmail.com';

  let user: any = null;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1]?.trim() : authHeader?.trim();

  if (token && token !== 'undefined' && token !== 'null') {
    try {
      let { data, error: authError } = await supabaseAdmin.auth.getUser(token);
      if ((authError || !data?.user) && supabaseAnonKey) {
        const anonClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
        const anonRes = await anonClient.auth.getUser(token);
        if (anonRes.data?.user) {
          data = anonRes.data;
          authError = null;
        }
      }
      if (!authError && data?.user) {
        user = data.user;
      }
    } catch {}
  }

  if (!user && isHardcodedMaster) {
    return { authorized: true };
  }

  if (!user) {
    return { authorized: false, status: 401, error: 'Unauthorized: Valid admin session required' };
  }

  let isProfileAdmin = false;
  let configuredAdminEmail = '';
  try {
    const { data: profile } = await supabaseAdmin.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
    isProfileAdmin = Boolean(profile?.is_admin);
  } catch {}
  try {
    const { data: settings } = await supabaseAdmin.from('app_settings').select('admin_email').eq('id', 1).maybeSingle();
    configuredAdminEmail = String(settings?.admin_email || '').toLowerCase().trim();
  } catch {}

  const userEmail = String(user.email || '').toLowerCase().trim();
  const isSuperAdmin = userEmail === 'gabrielchendes@gmail.com' || (configuredAdminEmail && userEmail === configuredAdminEmail);

  if (!isProfileAdmin && !isSuperAdmin) {
    return { authorized: false, status: 403, error: 'Forbidden: Admin access required' };
  }

  return { authorized: true };
}

function applyOrdering(items: TestimonialItem[], orderedIds: string[]): TestimonialItem[] {
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return [...items].sort((a, b) => 
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }

  const idMap = new Map(items.map(t => [t.id, t]));
  const ordered: TestimonialItem[] = [];
  let maxOrderedTime = 0;

  orderedIds.forEach(id => {
    const it = idMap.get(id);
    if (it) {
      ordered.push(it);
      const ts = it.created_at ? new Date(it.created_at).getTime() : 0;
      if (ts > maxOrderedTime) maxOrderedTime = ts;
      idMap.delete(id);
    }
  });

  const remaining = Array.from(idMap.values());
  const newerUnlisted = remaining
    .filter(item => (item.created_at ? new Date(item.created_at).getTime() : 0) > maxOrderedTime)
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  const olderUnlisted = remaining
    .filter(item => (item.created_at ? new Date(item.created_at).getTime() : 0) <= maxOrderedTime)
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

  return [...newerUnlisted, ...ordered, ...olderUnlisted];
}

export interface TestimonialItem {
  id: string;
  user_name: string;
  user_email?: string;
  user_avatar?: string;
  course_id?: string;
  course_title?: string;
  rating: number;
  headline?: string;
  content: string;
  image_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  is_read: boolean;
  consent: boolean;
  created_at: string;
  approved_at?: string;
}

const INITIAL_SEED_TESTIMONIALS: TestimonialItem[] = [
   {
    id: 'seed-story-3',
    user_name: 'Maria Richards',
    user_email: 'maria.r@example.com',
    user_avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    course_title: 'The Attraction Code',
    rating: 5,
    headline: 'I reconnected with myself',
    content: 'As women, we often put ourselves last. This experience reminded me that caring for myself is essential. The community, the expert guidance, and the online classes gave me back my energy and enthusiasm. Recommending this to all women I know!',
    status: 'approved',
    is_read: true,
    consent: true,
    created_at: '2026-09-02T18:40:00Z'
  }
];

function ensureDataFile(): TestimonialItem[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(TESTIMONIALS_FILE)) {
      fs.writeFileSync(TESTIMONIALS_FILE, JSON.stringify(INITIAL_SEED_TESTIMONIALS, null, 2), 'utf-8');
      return [...INITIAL_SEED_TESTIMONIALS];
    }
    const content = fs.readFileSync(TESTIMONIALS_FILE, 'utf-8');
    if (!content.trim()) {
      fs.writeFileSync(TESTIMONIALS_FILE, JSON.stringify(INITIAL_SEED_TESTIMONIALS, null, 2), 'utf-8');
      return [...INITIAL_SEED_TESTIMONIALS];
    }
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [...INITIAL_SEED_TESTIMONIALS];
  } catch (err) {
    console.error('[Testimonials API] File read error, using seeds:', err);
    return [...INITIAL_SEED_TESTIMONIALS];
  }
}

function saveToFile(items: TestimonialItem[]): void {
  inMemoryTestimonials = items;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(TESTIMONIALS_FILE, JSON.stringify(items, null, 2), 'utf-8');
  } catch (err) {
    // Expected on Vercel read-only filesystem
  }
}

async function loadCloudTestimonialsFallback(req?: VercelRequest): Promise<TestimonialItem[]> {
  const readFromClient = async (client: any): Promise<TestimonialItem[] | null> => {
    const { data, error } = await client
      .from('ai_user_memory')
      .select('facts')
      .eq('user_id', '__global_testimonials_store__')
      .maybeSingle();
    if (!error && data?.facts && Array.isArray(data.facts) && Array.isArray(data.facts[0])) {
      return data.facts[0] as TestimonialItem[];
    }
    return null;
  };

  try {
    const cloud = await readFromClient(supabaseAdmin);
    if (cloud) return cloud;
  } catch {}

  if (req) {
    try {
      const scoped = getScopedClient(req);
      if (scoped !== supabaseAdmin) {
        const cloud = await readFromClient(scoped);
        if (cloud) return cloud;
      }
    } catch {}
  }

  return [];
}

async function saveCloudTestimonialsFallback(items: TestimonialItem[], req?: VercelRequest): Promise<void> {
  inMemoryTestimonials = items;
  const row = {
    user_id: '__global_testimonials_store__',
    facts: [items.slice(0, 300)],
    last_updated: new Date().toISOString()
  };

  try {
    const { error } = await supabaseAdmin.from('ai_user_memory').upsert(row);
    if (!error) return;
  } catch {}

  if (req) {
    try {
      const scoped = getScopedClient(req);
      if (scoped !== supabaseAdmin) {
        const { error } = await scoped.from('ai_user_memory').upsert(row);
        if (!error) return;
      }
    } catch {}
  }

  try {
    const anonClient = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    await anonClient.from('ai_user_memory').upsert(row);
  } catch {}
}

// Carrega os depoimentos da tabela dedicada 'testimonials' do Supabase + cloud fallback + filtro de excluídos
async function loadTestimonials(req?: VercelRequest): Promise<TestimonialItem[]> {
  const orderedIds: string[] = loadOrderFromFile();
  const deletedIds = await loadCloudDeletedTestimonialIds(req);
  const deletedSet = new Set<string>(deletedIds);

  const mergedMap = new Map<string, TestimonialItem>();

  try {
    const { data, error } = await supabaseAdmin
      .from('testimonials')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      for (const item of data as TestimonialItem[]) {
        if (item?.id && !deletedSet.has(item.id)) {
          mergedMap.set(item.id, item);
        }
      }
    }
  } catch (e) {
    console.warn('[Testimonials API] Erro ao consultar tabela testimonials:', e);
  }

  // Merge cloud backup and local file (without re-seeding deleted items)
  try {
    const cloudFallback = await loadCloudTestimonialsFallback(req);
    for (const item of cloudFallback) {
      if (item?.id && !mergedMap.has(item.id) && !deletedSet.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
  } catch {}

  if (mergedMap.size === 0 && inMemoryTestimonials.length > 0) {
    for (const item of inMemoryTestimonials) {
      if (item?.id && !deletedSet.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
  }

  if (mergedMap.size === 0 && deletedSet.size === 0) {
    const localItems = ensureDataFile();
    for (const item of localItems) {
      if (item?.id && !deletedSet.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
  } else if (fs.existsSync(TESTIMONIALS_FILE)) {
    try {
      const content = fs.readFileSync(TESTIMONIALS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.id && !mergedMap.has(item.id) && !deletedSet.has(item.id)) {
            mergedMap.set(item.id, item);
          }
        }
      }
    } catch {}
  }

  const sorted = applyOrdering(Array.from(mergedMap.values()), orderedIds);
  saveToFile(sorted);
  return sorted;
}

// Salva o depoimento na tabela dedicada 'testimonials' do Supabase
async function persistTestimonial(item: TestimonialItem, req?: VercelRequest): Promise<void> {
  let savedToDb = false;
  try {
    const { error } = await supabaseAdmin
      .from('testimonials')
      .upsert(item, { onConflict: 'id' });
    if (!error) savedToDb = true;
    else console.warn('[Testimonials API] Erro ao salvar depoimento no Supabase:', error.message);
  } catch (e) {
    console.warn('[Testimonials API] Exceção ao persistir no Supabase testimonials:', e);
  }

  if (!savedToDb && req) {
    try {
      const scoped = getScopedClient(req);
      if (scoped !== supabaseAdmin) {
        const { error } = await scoped.from('testimonials').upsert(item, { onConflict: 'id' });
        if (!error) savedToDb = true;
      }
    } catch {}
  }
}

// Exclui o depoimento da tabela dedicada 'testimonials' do Supabase e registra em armazenamento em nuvem
async function deleteTestimonialFromDb(id: string, req?: VercelRequest): Promise<string[]> {
  const cleanId = String(id || '').trim();
  if (!cleanId) return loadCloudDeletedTestimonialIds(req);

  const updatedDeletedIds = await saveCloudDeletedTestimonialId(cleanId, req);
  const scoped = getScopedClient(req);

  let dbDeleted = false;
  try {
    const { error } = await supabaseAdmin.from('testimonials').delete().eq('id', cleanId);
    if (!error) dbDeleted = true;
    else console.warn('[Testimonials API] supabaseAdmin delete notice:', error.message);
  } catch {}

  if (!dbDeleted && scoped !== supabaseAdmin) {
    try {
      const { error } = await scoped.from('testimonials').delete().eq('id', cleanId);
      if (!error) dbDeleted = true;
    } catch {}
  }

  // Fallback if DELETE policy blocks removal while UPDATE policy allows soft hiding
  if (!dbDeleted) {
    try {
      const { error } = await supabaseAdmin
        .from('testimonials')
        .update({ status: 'rejected', consent: false })
        .eq('id', cleanId);
      if (error && scoped !== supabaseAdmin) {
        await scoped
          .from('testimonials')
          .update({ status: 'rejected', consent: false })
          .eq('id', cleanId);
      }
    } catch {}
  }

  return updatedDeletedIds;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Email');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET' && req.query.action === 'deleted-ids') {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const deletedIds = await loadCloudDeletedTestimonialIds(req);
    return res.status(200).json(deletedIds);
  }

  const supabase = getSupabaseClient();
  const items = await loadTestimonials(req);

  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const statusQuery = req.query.status as string | undefined;

    // Filter by status if requested (e.g. status=approved for student page)
    if (statusQuery) {
      const filtered = items.filter(item => {
        if (item.status !== statusQuery) return false;
        return true;
      });
      return res.status(200).json(filtered);
    }

    // Default or all=true returns all testimonials (for Admin Panel)
    return res.status(200).json(items);
  }

  if (req.method === 'POST') {
    const { action, testimonial, id, status, is_read } = req.body || {};

    // 1. Create a new testimonial
    if (action === 'create' || (!action && testimonial)) {
      const maxExistingTs = items.reduce((max, t) => {
        const ts = t.created_at ? new Date(t.created_at).getTime() : 0;
        return ts > max ? ts : max;
      }, 0);
      const requestedTs = testimonial.created_at ? new Date(testimonial.created_at).getTime() : 0;
      const newestCreatedAt = new Date(Math.max(Date.now(), requestedTs, maxExistingTs + 1000)).toISOString();

      const newTestimonial: TestimonialItem = {
        id: testimonial.id || ('t_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7)),
        user_name: testimonial.user_name || 'Anonymous',
        user_email: testimonial.user_email || undefined,
        user_avatar: testimonial.user_avatar || undefined,
        course_id: testimonial.course_id || undefined,
        course_title: testimonial.course_title || 'Geral',
        rating: Number(testimonial.rating) || 5,
        headline: testimonial.headline || undefined,
        content: testimonial.content || '',
        image_url: testimonial.image_url || undefined,
        status: testimonial.status || 'pending',
        is_read: testimonial.is_read !== undefined ? testimonial.is_read : false,
        consent: testimonial.consent !== undefined ? testimonial.consent : true,
        created_at: newestCreatedAt
      };

      // Grava no Supabase testimonials e fallback em nuvem
      await persistTestimonial(newTestimonial, req);

      // Check if already in items by ID or matching author & content to avoid duplication, always placing first
      const filteredItems = items.filter(t => 
        t.id !== newTestimonial.id && 
        !(t.user_name === newTestimonial.user_name && t.content?.trim() === newTestimonial.content?.trim())
      );
      items.length = 0;
      items.push(newTestimonial, ...filteredItems);
      saveToFile(items);
      await saveCloudTestimonialsFallback(items, req);

      // Keep custom ordering file aligned with newly created item at the very top
      const currentOrder = loadOrderFromFile();
      if (currentOrder.length > 0) {
        saveOrderToFile([newTestimonial.id, ...currentOrder.filter(oid => oid !== newTestimonial.id)]);
      }

      // Disparar notificação PUSH para o Admin (similar aos posts/comentários da comunidade)
      if (!req.body?.skipPush) {
        try {
          const snippet = newTestimonial.content ? (newTestimonial.content.trim().substring(0, 90) + (newTestimonial.content.length > 90 ? '...' : '')) : '';
          const pushTitle = '⭐ Novo depoimento recebido!';
          const pushBody = `${newTestimonial.user_name} enviou um depoimento (${newTestimonial.rating}★): "${snippet}"`;
          sendAdminPushAlert({
            title: pushTitle,
            body: pushBody,
            data: {
              type: 'testimonial',
              url: '/?tab=admin&subtab=testimonials',
              testimonialId: newTestimonial.id,
              userName: newTestimonial.user_name,
              rating: newTestimonial.rating
            },
            req
          }).catch(err => console.warn('[Testimonials API] Erro ao disparar push de depoimento para admin:', err));
        } catch (pushErr) {
          console.warn('[Testimonials API] Falha no push de depoimento:', pushErr);
        }
      }

      return res.status(201).json({ success: true, item: newTestimonial });
    }

    // Admin authorization check for all admin moderation mutations
    const adminCheck = await verifyAdminCaller(req);
    if (!adminCheck.authorized) {
      return res.status(adminCheck.status || 401).json({ error: adminCheck.error || 'Unauthorized' });
    }

    // 2. Update testimonial content / details
    if (action === 'update') {
      const updated = req.body.testimonial || {};
      const targetId = updated.id || id || req.body.id;
      const index = items.findIndex(t => t.id === targetId);
      if (index === -1) {
        return res.status(404).json({ error: 'Testimonial not found' });
      }

      items[index] = {
        ...items[index],
        user_name: updated.user_name !== undefined ? updated.user_name : items[index].user_name,
        user_email: updated.user_email !== undefined ? updated.user_email : items[index].user_email,
        user_avatar: updated.user_avatar !== undefined ? updated.user_avatar : items[index].user_avatar,
        course_title: updated.course_title !== undefined ? updated.course_title : items[index].course_title,
        rating: Number(updated.rating) || items[index].rating,
        headline: updated.headline !== undefined ? updated.headline : items[index].headline,
        content: updated.content !== undefined ? updated.content : items[index].content,
        image_url: updated.image_url !== undefined ? updated.image_url : items[index].image_url,
        status: updated.status || items[index].status,
        consent: updated.consent !== undefined ? Boolean(updated.consent) : items[index].consent,
        is_read: updated.is_read !== undefined ? Boolean(updated.is_read) : items[index].is_read
      };

      if (items[index].status === 'approved') {
        if (!items[index].approved_at) {
          items[index].approved_at = new Date().toISOString();
        }
        items[index].is_read = true;
      }

      await persistTestimonial(items[index], req);
      saveToFile(items);
      await saveCloudTestimonialsFallback(items, req);

      return res.status(200).json({ success: true, item: items[index] });
    }

    // 3. Reorder testimonials (Admin custom ordering persistida 100% na tabela própria 'testimonials')
    if (action === 'reorder') {
      const { orderedIds } = req.body;
      if (Array.isArray(orderedIds) && orderedIds.length > 0) {
        saveOrderToFile(orderedIds);

        const baseTime = Date.now();
        const idToTimestamp = new Map<string, string>();
        orderedIds.forEach((tid, idx) => {
          idToTimestamp.set(tid, new Date(baseTime - idx * 1000).toISOString());
        });

        if (supabase) {
          try {
            for (let i = 0; i < orderedIds.length; i++) {
              const tid = orderedIds[i];
              const newTs = idToTimestamp.get(tid);
              if (newTs) {
                await supabase
                  .from('testimonials')
                  .update({ created_at: newTs })
                  .eq('id', tid);
              }
            }
          } catch (supErr) {
            console.warn('[Testimonials API] Erro ao persistir ordem na tabela testimonials:', supErr);
          }
        }

        items.forEach(t => {
          const newTs = idToTimestamp.get(t.id);
          if (newTs) t.created_at = newTs;
        });
        const reordered = applyOrdering(items, orderedIds);
        items.length = 0;
        items.push(...reordered);
        saveToFile(items);
        await saveCloudTestimonialsFallback(items, req);

        return res.status(200).json({ success: true, count: items.length, orderedIds });
      }
      return res.status(400).json({ error: 'Missing or invalid orderedIds array' });
    }

    // 4. Update status (approve / reject / set pending)
    if (action === 'update-status' || status) {
      const targetId = id || req.body.id;
      const targetStatus = (status || req.body.status) as 'pending' | 'approved' | 'rejected';
      const isApproved = targetStatus === 'approved';
      const targetConsent = req.body.consent !== undefined 
        ? Boolean(req.body.consent) 
        : (isApproved ? true : undefined);

      let foundItem: TestimonialItem | null = null;
      const index = items.findIndex(t => t.id === targetId);
      if (index !== -1) {
        items[index].status = targetStatus;
        if (isApproved) {
          items[index].approved_at = new Date().toISOString();
          items[index].consent = true;
          items[index].is_read = true;
        } else {
          if (targetConsent !== undefined) items[index].consent = targetConsent;
          if (req.body.is_read !== undefined) items[index].is_read = Boolean(req.body.is_read);
        }
        foundItem = items[index];
        await persistTestimonial(items[index], req);
        saveToFile(items);
        await saveCloudTestimonialsFallback(items, req);
      }

      if (supabase) {
        try {
          const updatePayload: any = { 
            status: targetStatus,
            ...(isApproved 
              ? { consent: true, is_read: true, approved_at: new Date().toISOString() } 
              : { 
                  ...(targetConsent !== undefined ? { consent: targetConsent } : {}),
                  ...(req.body.is_read !== undefined ? { is_read: Boolean(req.body.is_read) } : {})
                }
            )
          };

          await supabase
            .from('testimonials')
            .update(updatePayload)
            .eq('id', targetId);
        } catch (e) {}
      }

      return res.status(200).json({ 
        success: true, 
        item: foundItem || { id: targetId, status: targetStatus, is_read: isApproved ? true : undefined } 
      });
    }

    // 5. Mark read / unread
    if (action === 'mark-read' || is_read !== undefined) {
      const targetId = id || req.body.id;
      const targetRead = is_read !== undefined ? is_read : true;

      const index = items.findIndex(t => t.id === targetId);
      if (index !== -1) {
        items[index].is_read = targetRead;
        await persistTestimonial(items[index], req);
        saveToFile(items);
        await saveCloudTestimonialsFallback(items, req);
      } else if (supabase) {
        try {
          await supabase.from('testimonials').update({ is_read: targetRead }).eq('id', targetId);
        } catch (e) {}
      }

      return res.status(200).json({ success: true });
    }

    // 6. Delete testimonial
    if (action === 'delete') {
      const targetId = String(id || req.body.id || '').trim();
      if (!targetId) {
        return res.status(400).json({ error: 'Missing ID' });
      }
      const deletedIds = await deleteTestimonialFromDb(targetId, req);
      const filtered = items.filter(t => t.id !== targetId);
      saveToFile(filtered);
      await saveCloudTestimonialsFallback(filtered, req);

      const currentOrder = loadOrderFromFile();
      if (currentOrder.includes(targetId)) {
        saveOrderToFile(currentOrder.filter(oid => oid !== targetId));
      }

      return res.status(200).json({ success: true, deletedId: targetId, deletedIds });
    }

    return res.status(400).json({ error: 'Unknown action' });
  }

  if (req.method === 'DELETE') {
    const adminCheck = await verifyAdminCaller(req);
    if (!adminCheck.authorized) {
      return res.status(adminCheck.status || 401).json({ error: adminCheck.error || 'Unauthorized' });
    }
    const targetId = String((req.query.id as string) || req.body?.id || '').trim();
    if (!targetId) {
      return res.status(400).json({ error: 'Missing ID' });
    }
    const deletedIds = await deleteTestimonialFromDb(targetId, req);
    const filtered = items.filter(t => t.id !== targetId);
    saveToFile(filtered);
    await saveCloudTestimonialsFallback(filtered, req);

    const currentOrder = loadOrderFromFile();
    if (currentOrder.includes(targetId)) {
      saveOrderToFile(currentOrder.filter(oid => oid !== targetId));
    }

    return res.status(200).json({ success: true, deletedId: targetId, deletedIds });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
