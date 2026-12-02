// Placeholder profile links stay hidden until real values exist.
const PLACEHOLDERS = [/orcid\.org\/0000-0000-0000-0000/i, /^https?:\/\/(www\.)?researchgate\.net\/?$/i];

export const isRealLink = (url) => !!url && !PLACEHOLDERS.some((re) => re.test(url));

export const realSocials = (list) => list.filter((s) => isRealLink(s.url));
