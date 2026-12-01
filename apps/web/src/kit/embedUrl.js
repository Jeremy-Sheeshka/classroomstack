// The Embed tool takes the link a teacher has (an edit link, a sharing link, a watch link) and shows
// the version made for showing inside another page. Some sites need sharing turned on first; `note`
// names the help to show (widgets.embed.notes.<note>). Only http(s) addresses are allowed.

/** { kind, url, note? } for a pasted link, or null if it isn't a web address. */
export function embedUrl(input) {
  let raw = (input || '').trim();
  if (!raw) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'https://' + raw;
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, '');
  const path = u.pathname;
  let m;

  if (host === 'docs.google.com') {
    if ((m = /^\/presentation\/d\/(e\/[\w-]+|[\w-]+)/.exec(path))) return { kind: 'slides', url: `https://docs.google.com/presentation/d/${m[1]}/embed?start=false&loop=false&delayms=5000` };
    if ((m = /^\/document\/d\/(e\/[\w-]+|[\w-]+)/.exec(path))) return { kind: 'doc', url: m[1].startsWith('e/') ? `https://docs.google.com/document/d/${m[1]}/pub?embedded=true` : `https://docs.google.com/document/d/${m[1]}/preview` };
    if ((m = /^\/spreadsheets\/d\/(e\/[\w-]+|[\w-]+)/.exec(path))) return { kind: 'sheet', url: m[1].startsWith('e/') ? `https://docs.google.com/spreadsheets/d/${m[1]}/pubhtml?widget=true` : `https://docs.google.com/spreadsheets/d/${m[1]}/preview` };
    if ((m = /^\/forms\/d\/(e\/[\w-]+|[\w-]+)/.exec(path))) return { kind: 'form', url: `https://docs.google.com/forms/d/${m[1]}/viewform?embedded=true` };
  }
  if (host === 'drive.google.com') {
    if ((m = /^\/file\/d\/([\w-]+)/.exec(path))) return { kind: 'drive', url: `https://drive.google.com/file/d/${m[1]}/preview` };
    if ((m = /^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/.exec(path))) return { kind: 'drive-folder', url: `https://drive.google.com/embeddedfolderview?id=${m[1]}#grid` };
    const id = u.searchParams.get('id');
    if (id && /^\/open/.test(path)) return { kind: 'drive', url: `https://drive.google.com/file/d/${id}/preview` };
  }
  if (host === 'canva.com' && (m = /^\/design\/([\w-]+)\/([\w-]+)\/(view|watch)/.exec(path))) {
    return { kind: 'canva', url: `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed` };
  }
  if (host === 'canva.com' && /^\/design\//.test(path)) return { kind: 'canva', url: u.href, note: 'canvaShare' };
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const list = u.searchParams.get('list');
    const v = u.searchParams.get('v') || ((m = /^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(path)) && m[1]);
    if (v) return { kind: 'youtube', url: `https://www.youtube-nocookie.com/embed/${v}${startOf(u)}` };
    if (list) return { kind: 'youtube', url: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}` };
  }
  if (host === 'youtu.be' && (m = /^\/([\w-]{6,})/.exec(path))) return { kind: 'youtube', url: `https://www.youtube-nocookie.com/embed/${m[1]}${startOf(u)}` };
  if (host === 'vimeo.com' && (m = /^\/(\d+)/.exec(path))) return { kind: 'vimeo', url: `https://player.vimeo.com/video/${m[1]}` };
  if (host === 'open.spotify.com' && (m = /^\/(?:intl-[a-z]+\/)?(?:embed\/)?(playlist|album|track|episode|show|artist)\/(\w+)/.exec(path))) return { kind: 'spotify', url: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
  if (host === 'music.apple.com' || host === 'embed.music.apple.com') return { kind: 'apple-music', url: `https://embed.music.apple.com${path}${u.search}` };
  if (host === 'soundcloud.com' || host === 'on.soundcloud.com') return { kind: 'soundcloud', url: `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://${host}${path}`)}&visual=true` };
  if (host === 'onedrive.live.com' || host === '1drv.ms' || host.endsWith('.sharepoint.com') || host === 'office.com' || host.endsWith('.officeapps.live.com')) {
    return /\/embed|action=embedview|em=2/.test(u.href) ? { kind: 'office', url: u.href } : { kind: 'office', url: u.href, note: 'officeEmbed' };
  }
  return { kind: 'web', url: u.href };
}

function startOf(u) {
  const t = u.searchParams.get('t') || u.searchParams.get('start');
  if (!t) return '';
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(t);
  if (!m) return '';
  const s = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return s ? `?start=${s}` : '';
}
