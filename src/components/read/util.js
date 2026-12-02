import projects from '../../data/projects.json';
import notes from '../../data/notes.json';
import publications from '../../data/publications.json';

// Shared helpers for the Read-mode pages (research, publications, notes, CV).

export const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
export const noteBySlug = new Map(notes.map((n) => [n.slug, n]));

// Resolve a list of slugs against a lookup, silently skipping any that don't exist.
export const resolve = (slugs = [], map) =>
  slugs
    .map((s) => {
      const hit = map.get(s);
      if (!hit && import.meta.env.DEV) console.warn(`[data] no entry for slug "${s}"`);
      return hit;
    })
    .filter(Boolean);

export const notesByDate = [...notes].sort((a, b) => (a.date < b.date ? 1 : -1));

export const pubsForArea = (title) =>
  publications.filter((p) => (p.researchArea || []).some((a) => a.toLowerCase() === title.toLowerCase()));

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function wordCount(md = '') {
  return md
    .replace(/[#>*_`|[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

// ~200 words a minute for technical prose.
export const readingMinutes = (md) => Math.max(1, Math.round(wordCount(md) / 200));

// Notes open with an h1/h2 that repeats the page title; the page already sets it.
export const stripLeadingTitle = (md = '') => md.replace(/^\s*#{1,2} [^\n]*\n+/, '');

export function formatDay(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMonth(value) {
  if (!value) return '';
  if (!/^\d{4}-\d{2}$/.test(value)) return value; // "Present", "2022", "2026 (Expected)"
  const [y, m] = value.split('-').map(Number);
  return new Date(y, m - 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

// Authors as written, with "..." (unlisted co-authors) shown as "et al.".
export function authorList(authors = []) {
  const named = authors.filter((a) => a && a.trim() !== '...');
  return { named, more: named.length < authors.length };
}

// A citation built only from fields that exist in the data.
export function buildCitation(pub) {
  if (pub.bibtex) return pub.bibtex;
  const { named, more } = authorList(pub.authors);
  const bibAuthors = named
    .map((a) => {
      const parts = a.trim().split(/\s+/);
      return parts.length > 1 ? `${parts.at(-1)}, ${parts.slice(0, -1).join(' ')}` : a;
    })
    .concat(more ? ['others'] : [])
    .join(' and ');
  const last = (named[0] || 'anon').trim().split(/\s+/).at(-1).toLowerCase().replace(/[^a-z]/g, '');
  const word = (pub.title.toLowerCase().match(/[a-z]{4,}/g) || ['paper']).find((w) => !['with', 'from', 'that', 'this', 'into'].includes(w));
  const status = pub.status?.toLowerCase();
  const note =
    status === 'submitted' && pub.venue
      ? `Submitted to ${pub.venue}`
      : status === 'in preparation'
        ? 'In preparation'
        : pub.status || '';
  const published = status === 'published' || status === 'accepted';
  const type = published ? (pub.type?.toLowerCase().includes('conference') ? 'inproceedings' : 'article') : 'unpublished';
  const fields = [
    ['title', `{${pub.title}}`],
    bibAuthors && ['author', `{${bibAuthors}}`],
    published && pub.venue && [type === 'inproceedings' ? 'booktitle' : 'journal', `{${pub.venue}}`],
    pub.year && ['year', `{${pub.year}}`],
    note && !published && ['note', `{${note}}`],
  ].filter(Boolean);
  const pad = Math.max(...fields.map(([k]) => k.length));
  return `@${type}{${last}${pub.year || ''}${word},\n${fields.map(([k, v]) => `  ${k.padEnd(pad)} = ${v}`).join(',\n')}\n}`;
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function scrollToId(id, reduce) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
