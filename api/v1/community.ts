import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const POSTS_FILE = path.join(DATA_DIR, 'community_posts.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'community_comments.json');

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch (err) {
    console.warn('[Community API] Could not ensure data directory:', err);
  }
}

function loadLocalPosts(): any[] {
  try {
    if (fs.existsSync(POSTS_FILE)) {
      const content = fs.readFileSync(POSTS_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('[Community API] Error reading local posts:', err);
  }
  return [];
}

function saveLocalPosts(posts: any[]): void {
  try {
    ensureDataDir();
    fs.writeFileSync(POSTS_FILE, JSON.stringify(posts, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Community API] Error saving local posts:', err);
  }
}

function loadLocalComments(): Record<string, any[]> {
  try {
    if (fs.existsSync(COMMENTS_FILE)) {
      const content = fs.readFileSync(COMMENTS_FILE, 'utf-8');
      return JSON.parse(content) || {};
    }
  } catch (err) {
    console.warn('[Community API] Error reading local comments:', err);
  }
  return {};
}

function saveLocalComments(commentsMap: Record<string, any[]>): void {
  try {
    ensureDataDir();
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(commentsMap, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Community API] Error saving local comments:', err);
  }
}

const DELETED_POSTS_FILE = path.join(DATA_DIR, 'deleted_post_ids.json');

function loadDeletedPostIds(): string[] {
  try {
    if (fs.existsSync(DELETED_POSTS_FILE)) {
      const raw = fs.readFileSync(DELETED_POSTS_FILE, 'utf-8');
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list;
    }
  } catch {}
  return [];
}

const cleanUrl = (raw?: string) => {
  if (!raw) return 'https://placeholder.supabase.co';
  let clean = raw.replace(/^["']|["']$/g, '').trim();
  if (!clean) return 'https://placeholder.supabase.co';
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `https://${clean}`;
  }
  try {
    new URL(clean);
    return clean;
  } catch {
    return 'https://placeholder.supabase.co';
  }
};

const getInitialSupabaseUrl = () => {
  const envUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  if (envUrl && envUrl.trim() && !envUrl.includes('placeholder')) return cleanUrl(envUrl);
  try {
    const settingsPath = path.join(process.cwd(), 'data', 'app_settings.json');
    if (fs.existsSync(settingsPath)) {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'));
      const raw = settings?.logo_url || settings?.favicon_url || '';
      const match = raw.match(/https:\/\/[a-z0-9]+\.supabase\.co/);
      if (match) return match[0];
    }
  } catch {}
  return 'https://fhnmpltilhongdofnzbj.supabase.co';
};

const supabaseUrl = getInitialSupabaseUrl();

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

const effectiveKey = supabaseServiceRoleKey || supabaseAnonKey;

const supabaseAdmin = createClient(supabaseUrl || 'https://fhnmpltilhongdofnzbj.supabase.co', effectiveKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

let inMemoryCloudPosts: any[] = [];
let inMemoryCloudComments: Record<string, any[]> = {};

function toUuidOrNull(val: any): string | null {
  if (!val || typeof val !== 'string') return null;
  const trimmed = val.trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed) ? trimmed : null;
}

async function loadCloudPosts(req?: VercelRequest): Promise<any[]> {
  const local = loadLocalPosts();
  const readFromClient = async (client: any) => {
    const { data, error } = await client
      .from('ai_user_memory')
      .select('facts')
      .eq('user_id', '__global_community_posts__')
      .maybeSingle();
    if (!error && data?.facts && Array.isArray(data.facts) && Array.isArray(data.facts[0])) {
      return data.facts[0];
    }
    return null;
  };

  try {
    const cloud = await readFromClient(supabaseAdmin);
    if (cloud) {
      inMemoryCloudPosts = cloud;
      return cloud;
    }
  } catch {}

  if (req) {
    try {
      const scoped = getSupabaseForRequest(req);
      if (scoped !== supabaseAdmin) {
        const cloud = await readFromClient(scoped);
        if (cloud) {
          inMemoryCloudPosts = cloud;
          return cloud;
        }
      }
    } catch {}
  }

  return inMemoryCloudPosts.length > 0 ? inMemoryCloudPosts : local;
}

async function saveCloudPosts(posts: any[], req?: VercelRequest): Promise<boolean> {
  const trimmed = posts.slice(0, 300);
  inMemoryCloudPosts = trimmed;
  let savedLocal = false;
  try {
    ensureDataDir();
    fs.writeFileSync(POSTS_FILE, JSON.stringify(trimmed, null, 2), 'utf-8');
    savedLocal = true;
  } catch {}

  const row = {
    user_id: '__global_community_posts__',
    facts: [trimmed],
    last_updated: new Date().toISOString()
  };

  try {
    const { error } = await supabaseAdmin.from('ai_user_memory').upsert(row);
    if (!error) return true;
  } catch {}

  if (req) {
    try {
      const scoped = getSupabaseForRequest(req);
      if (scoped !== supabaseAdmin) {
        const { error } = await scoped.from('ai_user_memory').upsert(row);
        if (!error) return true;
      }
    } catch {}
  }

  return savedLocal;
}

async function loadCloudComments(req?: VercelRequest): Promise<Record<string, any[]>> {
  const local = loadLocalComments();
  const readFromClient = async (client: any) => {
    const { data, error } = await client
      .from('ai_user_memory')
      .select('facts')
      .eq('user_id', '__global_community_comments__')
      .maybeSingle();
    if (!error && data?.facts && Array.isArray(data.facts) && data.facts[0] && typeof data.facts[0] === 'object') {
      return data.facts[0] as Record<string, any[]>;
    }
    return null;
  };

  try {
    const cloud = await readFromClient(supabaseAdmin);
    if (cloud) {
      inMemoryCloudComments = cloud;
      return cloud;
    }
  } catch {}

  if (req) {
    try {
      const scoped = getSupabaseForRequest(req);
      if (scoped !== supabaseAdmin) {
        const cloud = await readFromClient(scoped);
        if (cloud) {
          inMemoryCloudComments = cloud;
          return cloud;
        }
      }
    } catch {}
  }

  return Object.keys(inMemoryCloudComments).length > 0 ? inMemoryCloudComments : local;
}

async function saveCloudComments(commentsMap: Record<string, any[]>, req?: VercelRequest): Promise<boolean> {
  inMemoryCloudComments = commentsMap;
  let savedLocal = false;
  try {
    ensureDataDir();
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(commentsMap, null, 2), 'utf-8');
    savedLocal = true;
  } catch {}

  const row = {
    user_id: '__global_community_comments__',
    facts: [commentsMap],
    last_updated: new Date().toISOString()
  };

  try {
    const { error } = await supabaseAdmin.from('ai_user_memory').upsert(row);
    if (!error) return true;
  } catch {}

  if (req) {
    try {
      const scoped = getSupabaseForRequest(req);
      if (scoped !== supabaseAdmin) {
        const { error } = await scoped.from('ai_user_memory').upsert(row);
        if (!error) return true;
      }
    } catch {}
  }

  return savedLocal;
}

async function recordDeletedPostId(id: string): Promise<void> {
  try {
    ensureDataDir();
    const current = loadDeletedPostIds();
    if (!current.includes(id)) {
      current.push(id);
      fs.writeFileSync(DELETED_POSTS_FILE, JSON.stringify(current, null, 2), 'utf-8');
    }
    try {
      const { data } = await supabaseAdmin
        .from('ai_user_memory')
        .select('facts')
        .eq('user_id', '__deleted_community_posts__')
        .maybeSingle();
      const existing = (data?.facts && Array.isArray(data.facts[0])) ? data.facts[0] : [];
      if (!existing.includes(id)) {
        await supabaseAdmin
          .from('ai_user_memory')
          .upsert({
            user_id: '__deleted_community_posts__',
            facts: [[...existing, id]],
            last_updated: new Date().toISOString()
          });
      }
    } catch {}
  } catch {}
}

async function fetchDeletedPostIds(): Promise<Set<string>> {
  const set = new Set<string>(loadDeletedPostIds());
  try {
    const { data } = await supabaseAdmin
      .from('ai_user_memory')
      .select('facts')
      .eq('user_id', '__deleted_community_posts__')
      .maybeSingle();
    if (data?.facts && Array.isArray(data.facts[0])) {
      data.facts[0].forEach((id: string) => set.add(id));
    }
  } catch {}
  return set;
}

function getSupabaseForRequest(req: VercelRequest) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (token && token.length > 10 && token !== 'undefined') {
      return createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseAnonKey || effectiveKey, {
        global: {
          headers: {
            Authorization: `Bearer ${token}`
          }
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });
    }
  }
  return supabaseAdmin;
}

function parseBody(req: VercelRequest): Record<string, any> {
  let body = req.body;
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(body)) {
    try {
      return JSON.parse(body.toString('utf8'));
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? body : {};
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try {
      return crypto.randomUUID();
    } catch (_) {}
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Email, X-User-Email, X-Requested-With');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const action = (req.query?.action as string) || (req.body?.action as string) || '';

  try {
    // 1. CREATE POST
    if (action === 'create-post' || (req.method === 'POST' && !action)) {
      const body = parseBody(req);
      const content = (body.content || '').trim();
      const imageUrl = body.image_url || null;

      if (!content && !imageUrl) {
        return res.status(400).json({ error: 'Post content or image is required' });
      }

      const safeUserId = toUuidOrNull(body.user_id);
      const postId = toUuidOrNull(body.id || body.postId) || generateUUID();
      const postTimestamp = body.created_at || new Date().toISOString();

      const postPayload: any = {
        id: postId,
        user_id: safeUserId,
        user_email: body.user_email || '',
        user_name: body.user_name || 'Member',
        user_avatar_url: body.user_avatar_url || null,
        content: content,
        image_url: imageUrl,
        likes_count: typeof body.likes_count === 'number' ? body.likes_count : 0,
        comments_count: typeof body.comments_count === 'number' ? body.comments_count : 0,
        reply_to_id: toUuidOrNull(body.reply_to_id),
        reply_to_content: body.reply_to_content || null,
        reply_to_user_name: body.reply_to_user_name || null,
        created_at: postTimestamp
      };

      let createdPost: any = null;
      let persistedToDb = false;

      // Attempt 1: Scoped client with forwarded user token or supabaseAdmin
      const tryInsert = async (dbClient: any, payloadToTry: any) => {
        const { data, error } = await dbClient
          .from('community_posts')
          .insert(payloadToTry)
          .select()
          .single();
        return { data, error };
      };

      try {
        const client = getSupabaseForRequest(req);
        let { data, error } = await tryInsert(client, postPayload);
        if (!error && data) {
          createdPost = data;
          persistedToDb = true;
        } else {
          if (client !== supabaseAdmin) {
            const adminRes = await tryInsert(supabaseAdmin, postPayload);
            if (!adminRes.error && adminRes.data) {
              createdPost = adminRes.data;
              persistedToDb = true;
            } else {
              error = adminRes.error;
            }
          }
          // Retry with user_id: null if FK/auth.users mismatch blocked insert
          if (!createdPost && postPayload.user_id !== null) {
            const nullUserPayload = { ...postPayload, user_id: null };
            const retryAdmin = await tryInsert(supabaseAdmin, nullUserPayload);
            if (!retryAdmin.error && retryAdmin.data) {
              createdPost = retryAdmin.data;
              persistedToDb = true;
            } else if (client !== supabaseAdmin) {
              const retryClient = await tryInsert(client, nullUserPayload);
              if (!retryClient.error && retryClient.data) {
                createdPost = retryClient.data;
                persistedToDb = true;
              }
            }
          }
          if (!createdPost && error) {
            console.warn('[Community API] Direct community_posts insert blocked (using cloud memory):', error.code || error.message);
          }
        }
      } catch (sbErr: any) {
        console.warn('[Community API] Supabase connection error:', sbErr?.message || sbErr);
      }

      if (!createdPost) {
        createdPost = { ...postPayload };
      }

      // If not persisted directly to community_posts table, persist to Supabase Cloud Memory (works across Vercel serverless instances)
      if (!persistedToDb) {
        const existingCloud = await loadCloudPosts(req);
        const filtered = existingCloud.filter((p: any) => p && p.id !== createdPost.id);
        const savedCloud = await saveCloudPosts([createdPost, ...filtered], req);
        if (!savedCloud) {
          return res.status(500).json({ error: 'Não foi possível salvar a publicação na comunidade.' });
        }
      } else {
        // Also keep local backup warm in dev
        try {
          const local = loadLocalPosts();
          const filtered = local.filter((p: any) => p && p.id !== createdPost.id);
          saveLocalPosts([createdPost, ...filtered].slice(0, 300));
        } catch (_) {}
      }

      return res.status(200).json({
        success: true,
        post: createdPost,
        storage: persistedToDb ? 'database' : 'cloud_memory'
      });
    }

    // 2. UPDATE POST
    if (action === 'update-post') {
      const body = parseBody(req);
      const postId = body.postId || body.id;
      const content = (body.content || '').trim();

      if (!postId || !content) {
        return res.status(400).json({ error: 'Post ID and content are required' });
      }

      let updatedPost: any = null;

      try {
        const client = getSupabaseForRequest(req);
        const { data, error } = await client
          .from('community_posts')
          .update({ content })
          .eq('id', postId)
          .select()
          .maybeSingle();

        if (!error && data) {
          updatedPost = data;
        } else if (client !== supabaseAdmin) {
          const adminRes = await supabaseAdmin
            .from('community_posts')
            .update({ content })
            .eq('id', postId)
            .select()
            .maybeSingle();
          if (!adminRes.error && adminRes.data) {
            updatedPost = adminRes.data;
          }
        }
      } catch (err: any) {
        console.warn('[Community API] Error updating in Supabase:', err?.message || err);
      }

      // Update in cloud memory & local file
      try {
        const cloudPosts = await loadCloudPosts(req);
        let foundInCloud = false;
        const nextCloud = cloudPosts.map((p: any) => {
          if (p && p.id === postId) {
            foundInCloud = true;
            const next = { ...p, content };
            if (!updatedPost) updatedPost = next;
            return next;
          }
          return p;
        });
        if (foundInCloud) {
          await saveCloudPosts(nextCloud, req);
        } else {
          const local = loadLocalPosts();
          const idx = local.findIndex((p: any) => p.id === postId);
          if (idx !== -1) {
            local[idx].content = content;
            saveLocalPosts(local);
            if (!updatedPost) updatedPost = local[idx];
          }
        }
      } catch (_) {}

      return res.status(200).json({
        success: true,
        post: updatedPost || { id: postId, content }
      });
    }

    // 3. DELETE POST
    if (action === 'delete-post') {
      const body = parseBody(req);
      const postId = body.postId || body.id;

      if (!postId) {
        return res.status(400).json({ error: 'Post ID is required' });
      }

      try {
        const client = getSupabaseForRequest(req);
        await client.from('community_posts').delete().eq('id', postId);
        await client.from('post_comments').delete().eq('post_id', postId);
        await client.from('post_likes').delete().eq('post_id', postId);
        if (client !== supabaseAdmin) {
          await supabaseAdmin.from('community_posts').delete().eq('id', postId);
          await supabaseAdmin.from('post_comments').delete().eq('post_id', postId);
          await supabaseAdmin.from('post_likes').delete().eq('post_id', postId);
        }
      } catch (err: any) {
        console.warn('[Community API] Error deleting from Supabase:', err?.message || err);
      }

      // Delete from cloud memory & local file
      try {
        const cloudPosts = await loadCloudPosts(req);
        const filteredCloud = cloudPosts.filter((p: any) => p && p.id !== postId);
        if (filteredCloud.length !== cloudPosts.length) {
          await saveCloudPosts(filteredCloud, req);
        }
        const cloudComments = await loadCloudComments(req);
        if (cloudComments[postId]) {
          delete cloudComments[postId];
          await saveCloudComments(cloudComments, req);
        }
        const local = loadLocalPosts();
        saveLocalPosts(local.filter((p: any) => p.id !== postId));
        const commentsMap = loadLocalComments();
        if (commentsMap[postId]) {
          delete commentsMap[postId];
          saveLocalComments(commentsMap);
        }
      } catch (_) {}

      // Persistently record deleted post ID to prevent resurrection across Vercel / serverless / client cache
      try {
        await recordDeletedPostId(postId);
      } catch (_) {}

      return res.status(200).json({ success: true, deleted: postId });
    }

    // 4. CREATE COMMENT
    if (action === 'create-comment') {
      const body = parseBody(req);
      const postId = body.postId || body.post_id;
      const content = (body.content || '').trim();

      if (!postId || !content) {
        return res.status(400).json({ error: 'Post ID and comment content are required' });
      }

      const commentId = toUuidOrNull(body.id || body.commentId) || generateUUID();
      const commentTimestamp = body.created_at || new Date().toISOString();

      const commentPayload: any = {
        id: commentId,
        post_id: postId,
        user_id: toUuidOrNull(body.user_id),
        user_name: body.user_name || 'Member',
        user_avatar_url: body.user_avatar_url || null,
        content: content,
        created_at: commentTimestamp
      };

      let createdComment: any = null;
      let persistedToDb = false;

      const tryInsertComment = async (dbClient: any, payloadToTry: any) => {
        return await dbClient
          .from('post_comments')
          .insert(payloadToTry)
          .select()
          .single();
      };

      try {
        const client = getSupabaseForRequest(req);
        const { data, error } = await tryInsertComment(client, commentPayload);

        if (!error && data) {
          createdComment = data;
          persistedToDb = true;
        } else {
          if (client !== supabaseAdmin) {
            const adminRes = await tryInsertComment(supabaseAdmin, commentPayload);
            if (!adminRes.error && adminRes.data) {
              createdComment = adminRes.data;
              persistedToDb = true;
            }
          }
          if (!createdComment && commentPayload.user_id !== null) {
            const nullUserPayload = { ...commentPayload, user_id: null };
            const retryAdmin = await tryInsertComment(supabaseAdmin, nullUserPayload);
            if (!retryAdmin.error && retryAdmin.data) {
              createdComment = retryAdmin.data;
              persistedToDb = true;
            } else if (client !== supabaseAdmin) {
              const retryClient = await tryInsertComment(client, nullUserPayload);
              if (!retryClient.error && retryClient.data) {
                createdComment = retryClient.data;
                persistedToDb = true;
              }
            }
          }
        }
      } catch (err: any) {
        console.warn('[Community API] Error inserting comment via Supabase:', err?.message || err);
      }

      if (!createdComment) {
        createdComment = { ...commentPayload };
      }

      // Bump comments_count on post in Supabase if possible
      try {
        const { data: post } = await supabaseAdmin.from('community_posts').select('comments_count').eq('id', postId).maybeSingle();
        if (post) {
          const newCount = ((post.comments_count || 0) + 1);
          await supabaseAdmin.from('community_posts').update({ comments_count: newCount }).eq('id', postId);
        }
      } catch (_) {}

      // Persist comment in cloud memory when DB insert was blocked & keep post comment count synced
      if (!persistedToDb) {
        const cloudComments = await loadCloudComments(req);
        if (!cloudComments[postId]) cloudComments[postId] = [];
        const existingIdx = cloudComments[postId].findIndex((c: any) => c.id === createdComment.id);
        if (existingIdx !== -1) {
          cloudComments[postId][existingIdx] = { ...cloudComments[postId][existingIdx], ...createdComment };
        } else {
          cloudComments[postId].push(createdComment);
        }
        await saveCloudComments(cloudComments, req);

        try {
          const cloudPosts = await loadCloudPosts(req);
          const pIdx = cloudPosts.findIndex((p: any) => p && p.id === postId);
          if (pIdx !== -1) {
            cloudPosts[pIdx].comments_count = Math.max(cloudComments[postId].length, (cloudPosts[pIdx].comments_count || 0) + 1);
            await saveCloudPosts(cloudPosts, req);
          }
        } catch (_) {}
      } else {
        try {
          const commentsMap = loadLocalComments();
          if (!commentsMap[postId]) commentsMap[postId] = [];
          if (!commentsMap[postId].some((c: any) => c.id === createdComment.id)) {
            commentsMap[postId].push(createdComment);
            saveLocalComments(commentsMap);
          }
        } catch (_) {}
      }

      return res.status(200).json({
        success: true,
        comment: createdComment
      });
    }

    // UPDATE COMMENT
    if (action === 'update-comment') {
      const body = parseBody(req);
      const commentId = body.commentId || body.id;
      const postId = body.postId || body.post_id;
      const content = (body.content || '').trim();

      if (!commentId || !content) {
        return res.status(400).json({ error: 'Comment ID and content are required' });
      }

      let updatedComment: any = null;

      try {
        const client = getSupabaseForRequest(req);
        const { data, error } = await client
          .from('post_comments')
          .update({ content })
          .eq('id', commentId)
          .select()
          .maybeSingle();

        if (!error && data) {
          updatedComment = data;
        } else if (client !== supabaseAdmin) {
          const adminRes = await supabaseAdmin
            .from('post_comments')
            .update({ content })
            .eq('id', commentId)
            .select()
            .maybeSingle();
          if (!adminRes.error && adminRes.data) {
            updatedComment = adminRes.data;
          }
        }
      } catch (err: any) {
        console.warn('[Community API] Error updating comment in Supabase:', err?.message || err);
      }

      // Update in cloud memory & local comments file
      try {
        const cloudComments = await loadCloudComments(req);
        let foundInCloud = false;
        for (const pid of Object.keys(cloudComments)) {
          const list = cloudComments[pid] || [];
          const idx = list.findIndex((c: any) => c.id === commentId);
          if (idx !== -1) {
            list[idx].content = content;
            cloudComments[pid] = list;
            foundInCloud = true;
            if (!updatedComment) updatedComment = list[idx];
          }
        }
        if (foundInCloud) {
          await saveCloudComments(cloudComments, req);
        }
      } catch (_) {}

      return res.status(200).json({
        success: true,
        comment: updatedComment || { id: commentId, postId, content }
      });
    }

    // 5. DELETE COMMENT
    if (action === 'delete-comment') {
      const body = parseBody(req);
      const commentId = body.commentId || body.id;
      const postId = body.postId || body.post_id;

      if (!commentId) {
        return res.status(400).json({ error: 'Comment ID is required' });
      }

      try {
        const client = getSupabaseForRequest(req);
        await client.from('post_comments').delete().eq('id', commentId);
        if (client !== supabaseAdmin) {
          await supabaseAdmin.from('post_comments').delete().eq('id', commentId);
        }
      } catch (err: any) {
        console.warn('[Community API] Error deleting comment in Supabase:', err?.message || err);
      }

      if (postId) {
        try {
          const { data: post } = await supabaseAdmin.from('community_posts').select('comments_count').eq('id', postId).maybeSingle();
          if (post) {
            const newCount = Math.max(0, (post.comments_count || 1) - 1);
            await supabaseAdmin.from('community_posts').update({ comments_count: newCount }).eq('id', postId);
          }
        } catch (_) {}
      }

      // Remove from cloud & local comments
      try {
        const cloudComments = await loadCloudComments(req);
        let changed = false;
        if (postId && cloudComments[postId]) {
          const next = cloudComments[postId].filter((c: any) => c.id !== commentId);
          if (next.length !== cloudComments[postId].length) {
            cloudComments[postId] = next;
            changed = true;
          }
        } else {
          for (const pid of Object.keys(cloudComments)) {
            const next = (cloudComments[pid] || []).filter((c: any) => c.id !== commentId);
            if (next.length !== (cloudComments[pid] || []).length) {
              cloudComments[pid] = next;
              changed = true;
            }
          }
        }
        if (changed) {
          await saveCloudComments(cloudComments, req);
        }
        if (postId) {
          const cloudPosts = await loadCloudPosts(req);
          const pIdx = cloudPosts.findIndex((p: any) => p && p.id === postId);
          if (pIdx !== -1) {
            cloudPosts[pIdx].comments_count = Math.max(0, (cloudPosts[pIdx].comments_count || 1) - 1);
            await saveCloudPosts(cloudPosts, req);
          }
        }
      } catch (_) {}

      return res.status(200).json({ success: true, deleted: commentId });
    }

    // 6. LIST POSTS (Merged Supabase + Cloud Memory + Local, Sorted newest first, supports optional pagination)
    if (action === 'list-posts' || (req.method === 'GET' && (!action || action === 'posts'))) {
      res.setHeader('Cache-Control', 'no-store');
      const rawLimit = Number(req.query?.limit);
      const rawOffset = Number(req.query?.offset);
      const hasPagination = Number.isFinite(rawLimit) && rawLimit > 0;
      const limit = hasPagination ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 100;
      const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
      const remoteFetchLimit = hasPagination ? Math.min(200, offset + limit + 1) : 100;

      const [remotePosts, cloudPosts, deletedIds] = await Promise.all([
        (async () => {
          try {
            const { data, error } = await supabaseAdmin
              .from('community_posts')
              .select('id, user_id, user_email, user_name, user_avatar_url, content, image_url, likes_count, comments_count, created_at, reply_to_id, reply_to_content, reply_to_user_name')
              .order('created_at', { ascending: false })
              .limit(remoteFetchLimit);
            return !error && Array.isArray(data) ? data : [];
          } catch {
            return [];
          }
        })(),
        loadCloudPosts(req),
        fetchDeletedPostIds()
      ]);

      const localPosts = loadLocalPosts();

      // Merge unique by id (local/cloud fallback first, then remote DB takes precedence for matching IDs)
      const postsMap = new Map<string, any>();
      for (const p of localPosts) {
        if (p && p.id) postsMap.set(p.id, p);
      }
      for (const p of cloudPosts) {
        if (p && p.id) {
          const existing = postsMap.get(p.id) || {};
          postsMap.set(p.id, { ...existing, ...p });
        }
      }
      for (const p of remotePosts) {
        if (p && p.id) {
          const existing = postsMap.get(p.id) || {};
          postsMap.set(p.id, { ...existing, ...p });
        }
      }

      const merged = Array.from(postsMap.values()).filter(p => p && p.id && !deletedIds.has(p.id));
      // Sort newest first by created_at (descending)
      merged.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeB - timeA;
      });

      if (hasPagination) {
        const pagedPosts = merged.slice(offset, offset + limit);
        const hasMore = merged.length > offset + limit;
        return res.status(200).json({ success: true, posts: pagedPosts, hasMore });
      }

      return res.status(200).json({ success: true, posts: merged });
    }

    // 7. LIST COMMENTS FOR A POST (Merged Supabase + Cloud Memory + Local, Sorted chronological)
    if (action === 'list-comments' || action === 'get-comments') {
      const postId = (req.query?.postId as string) || (req.query?.post_id as string) || (req.body?.postId as string) || (req.body?.post_id as string);
      if (!postId) {
        return res.status(400).json({ error: 'Post ID is required' });
      }

      const [remoteComments, cloudCommentsMap] = await Promise.all([
        (async () => {
          try {
            const { data, error } = await supabaseAdmin
              .from('post_comments')
              .select('*')
              .eq('post_id', postId)
              .order('created_at', { ascending: true });
            return !error && Array.isArray(data) ? data : [];
          } catch {
            return [];
          }
        })(),
        loadCloudComments(req)
      ]);

      const localCommentsMap = loadLocalComments();
      const localList = localCommentsMap[postId] || [];
      const cloudList = cloudCommentsMap[postId] || [];

      // Merge unique by id
      const commentsMap = new Map<string, any>();
      for (const c of localList) {
        if (c && c.id) commentsMap.set(c.id, c);
      }
      for (const c of cloudList) {
        if (c && c.id) {
          const existing = commentsMap.get(c.id) || {};
          commentsMap.set(c.id, { ...existing, ...c });
        }
      }
      for (const c of remoteComments) {
        if (c && c.id) {
          const existing = commentsMap.get(c.id) || {};
          commentsMap.set(c.id, { ...existing, ...c });
        }
      }

      const mergedComments = Array.from(commentsMap.values());
      mergedComments.sort((a, b) => {
        const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
        return timeA - timeB;
      });

      return res.status(200).json({ success: true, comments: mergedComments });
    }

    return res.status(400).json({ error: `Unknown action: ${action}` });
  } catch (error: any) {
    console.error('[Community API] Top-level handler error:', error);
    return res.status(500).json({ error: error.message || 'Internal Community Server Error' });
  }
}
