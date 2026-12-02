import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Safely parses a JSON string, returning null if parsing fails or value is invalid.
 */
export function safeParse(value: any) {
  try {
    if (!value || value === "undefined" || typeof value !== 'string') {
      return null;
    }
    return JSON.parse(value);
  } catch (err) {
    return null;
  }
}

export async function safeFetch(url: string, options: RequestInit = {}, retries = 1): Promise<any> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      const text = await response.text();

      if (!response.ok) {
        try {
          const errorJson = JSON.parse(text);
          return { error: errorJson.error || `API Error ${response.status}: ${text.substring(0, 50)}`, status: response.status };
        } catch (e) {
          return { error: `API Error ${response.status}`, status: response.status };
        }
      }

      if (!text || text === "undefined") {
        return null;
      }

      const trimmed = text.trim();
      if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html') || trimmed.startsWith('<head')) {
        return { error: 'Server returned HTML instead of JSON', isHtml: true };
      }

      try {
        return JSON.parse(text);
      } catch (err) {
        return { error: 'Server response is not valid JSON' };
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || err?.name === 'TimeoutError' || (err?.message && (err.message.includes('timed out') || err.message.includes('aborted')))) {
        return { error: 'Request aborted or timed out', isTimeout: true };
      }
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 600));
        continue;
      }
      console.warn('[safeFetch] Request notice:', url, err?.message || err);
      return { error: 'Server connection notice: ' + (err?.message || 'Failed to fetch') };
    }
  }
  return { error: 'Network request failed' };
}

/**
 * Orders a list of items based on a predefined array of IDs.
 * Items present in orderedIds appear first in that exact sequence;
 * any unlisted items are preserved after the ordered items.
 */
export function applyTestimonialOrder<T extends { id: string; created_at?: string }>(items: T[], orderedIds?: string[] | null): T[] {
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return items;
  }
  const idMap = new Map(items.map(t => [t.id, t]));
  const orderedList: T[] = [];
  let maxOrderedTime = 0;

  orderedIds.forEach(id => {
    const item = idMap.get(id);
    if (item) {
      orderedList.push(item);
      const ts = item.created_at ? new Date(item.created_at).getTime() : 0;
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

  return [...newerUnlisted, ...orderedList, ...olderUnlisted];
}

