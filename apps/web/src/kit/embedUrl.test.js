// W6-19: a teacher pastes the link they have (a sharing link, an edit link, a watch link) and the
// Embed tool shows the embeddable version, or says how to share it so it can be shown.
import { describe, it, expect } from 'vitest';
import { embedUrl } from './embedUrl.js';

describe('embedUrl', () => {
  it('Google Slides: the embed view, from an edit, present or published link', () => {
    expect(embedUrl('https://docs.google.com/presentation/d/1AbC_d-E/edit#slide=id.p1')).toMatchObject({ kind: 'slides', url: 'https://docs.google.com/presentation/d/1AbC_d-E/embed?start=false&loop=false&delayms=5000' });
    expect(embedUrl('https://docs.google.com/presentation/d/1AbC/present?usp=sharing').url).toBe('https://docs.google.com/presentation/d/1AbC/embed?start=false&loop=false&delayms=5000');
    expect(embedUrl('https://docs.google.com/presentation/d/e/2PACX-1vQ/pub?start=false').url).toBe('https://docs.google.com/presentation/d/e/2PACX-1vQ/embed?start=false&loop=false&delayms=5000');
  });
  it('Google Docs, Sheets, Drive files and Forms', () => {
    expect(embedUrl('https://docs.google.com/document/d/1Doc/edit?usp=sharing')).toMatchObject({ kind: 'doc', url: 'https://docs.google.com/document/d/1Doc/preview' });
    expect(embedUrl('https://docs.google.com/spreadsheets/d/1Sh/edit#gid=0')).toMatchObject({ kind: 'sheet', url: 'https://docs.google.com/spreadsheets/d/1Sh/preview' });
    expect(embedUrl('https://drive.google.com/file/d/1Fi/view?usp=drive_link')).toMatchObject({ kind: 'drive', url: 'https://drive.google.com/file/d/1Fi/preview' });
    expect(embedUrl('https://docs.google.com/forms/d/e/1FAIpQL/viewform?usp=sf_link')).toMatchObject({ kind: 'form', url: 'https://docs.google.com/forms/d/e/1FAIpQL/viewform?embedded=true' });
    expect(embedUrl('https://drive.google.com/drive/folders/1Fo')).toMatchObject({ kind: 'drive-folder', url: 'https://drive.google.com/embeddedfolderview?id=1Fo#grid' });
  });
  it('Canva: the design\'s view link, with embed added', () => {
    expect(embedUrl('https://www.canva.com/design/DAF123abc/xyz789/view?utm_content=DAF&utm_source=link')).toMatchObject({ kind: 'canva', url: 'https://www.canva.com/design/DAF123abc/xyz789/view?embed' });
    const edit = embedUrl('https://www.canva.com/design/DAF123abc/edit');
    expect(edit.kind).toBe('canva');
    expect(edit.note).toBe('canvaShare');
  });
  it('YouTube and Vimeo: the player (YouTube without cookies)', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s')).toMatchObject({ kind: 'youtube', url: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42' });
    expect(embedUrl('https://youtu.be/dQw4w9WgXcQ').url).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(embedUrl('https://www.youtube.com/playlist?list=PLabc').url).toBe('https://www.youtube-nocookie.com/embed/videoseries?list=PLabc');
    expect(embedUrl('https://vimeo.com/76979871')).toMatchObject({ kind: 'vimeo', url: 'https://player.vimeo.com/video/76979871' });
  });
  it('music services: their own players (the Music tool streams playlists with these)', () => {
    expect(embedUrl('https://open.spotify.com/playlist/37i9dQZF1DX8NTLI2TtZa6?si=abc')).toEqual({ kind: 'spotify', url: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX8NTLI2TtZa6' });
    expect(embedUrl('https://open.spotify.com/intl-fr/album/1DFixLWuPkv3KT3TnV35m3').url).toBe('https://open.spotify.com/embed/album/1DFixLWuPkv3KT3TnV35m3');
    expect(embedUrl('https://music.apple.com/ca/playlist/pure-focus/pl.u-abc')).toEqual({ kind: 'apple-music', url: 'https://embed.music.apple.com/ca/playlist/pure-focus/pl.u-abc' });
    expect(embedUrl('https://soundcloud.com/artist/track-name').url).toBe('https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fartist%2Ftrack-name&visual=true');
  });
  it('Microsoft Office online: kept, with how to get an embed link', () => {
    const r = embedUrl('https://onedrive.live.com/edit.aspx?resid=ABC');
    expect(r).toMatchObject({ kind: 'office', note: 'officeEmbed' });
    expect(embedUrl('https://onedrive.live.com/embed?resid=ABC&authkey=x').note).toBeUndefined();
  });
  it('anything else on https stays as it is; other schemes are refused', () => {
    expect(embedUrl('https://example.org/activity')).toEqual({ kind: 'web', url: 'https://example.org/activity' });
    expect(embedUrl('  example.org/page ').url).toBe('https://example.org/page');
    expect(embedUrl('javascript:alert(1)')).toBeNull();
    expect(embedUrl('ftp://example.org')).toBeNull();
    expect(embedUrl('')).toBeNull();
  });
});
