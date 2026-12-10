export function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffH = Math.floor((now.getTime() - d.getTime()) / 3600000);
  if (diffH < 1) return 'agora';
  if (diffH < 24) return diffH + 'h atras';
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return diffD + 'd atras';
  return d.toLocaleDateString('pt-PT', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(1) + ' GB';
}

export function fileExt(name) {
  const parts = name.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

export function isBinaryExt(ext) {
  const list = ['png','jpg','jpeg','gif','webp','svg','ico','bmp','mp4','webm','mov','mp3','wav','pdf','zip','woff','woff2','ttf','otf'];
  return list.indexOf(ext) !== -1;
}

export function extToLanguage(ext) {
  const map = {
    js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript',
    ts: 'typescript', tsx: 'typescript',
    json: 'json', html: 'html', htm: 'html', css: 'css', scss: 'css',
    md: 'markdown', py: 'python', sh: 'shell', bash: 'shell',
    yml: 'yaml', yaml: 'yaml', svg: 'xml', xml: 'xml'
  };
  return map[ext] || 'plaintext';
}

export function textToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function base64ToText(b64) {
  const clean = (b64 || '').replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function arrayBufferToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    const sub = bytes.subarray(i, i + chunk);
    binary += String.fromCharCode.apply(null, Array.from(sub));
  }
  return btoa(binary);
}

export function encodePath(p) {
  return p.split('/').map(encodeURIComponent).join('/');
}
