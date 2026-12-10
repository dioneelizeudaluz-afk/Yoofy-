function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function protectWithPlaceholders(code, regex, placeholders, tag) {
  let idx = placeholders.length;
  return code.replace(regex, function (match) {
    const ph = '\u0001' + tag + idx + '\u0001';
    placeholders.push({ ph: ph, raw: match });
    idx++;
    return ph;
  });
}

export function highlight(code, lang) {
  if (!code) return '';
  const placeholders = [];
  let out = code;
  out = protectWithPlaceholders(out, /\/\/[^\n]*/g, placeholders, 'C');
  out = protectWithPlaceholders(out, /\/\*[\s\S]*?\*\//g, placeholders, 'C');
  out = protectWithPlaceholders(out, /#[^\n]*/g, placeholders, 'C');
  out = protectWithPlaceholders(out, /"(?:[^"\\]|\\.)*"/g, placeholders, 'S');
  out = protectWithPlaceholders(out, /'(?:[^'\\]|\\.)*'/g, placeholders, 'S');
  out = protectWithPlaceholders(out, /`(?:[^`\\]|\\.)*`/g, placeholders, 'S');
  out = escapeHtml(out);
  if (lang === 'html' || lang === 'xml' || lang === 'svg') {
    out = out.replace(/(&lt;\/?[a-zA-Z][a-zA-Z0-9-]*)/g, '<span class="tok-tag">$1</span>');
  } else {
    out = out.replace(/\b(function|const|let|var|if|else|for|while|return|class|new|import|from|export|default|async|await|try|catch|throw|typeof|this|super|null|undefined|true|false|interface|type|enum|extends|implements|public|private|protected|static|void)\b/g, '<span class="tok-key">$1</span>');
    out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
  }
  for (let i = 0; i < placeholders.length; i++) {
    const p = placeholders[i];
    const cls = p.ph.charAt(1) === 'C' ? 'tok-com' : 'tok-str';
    const safe = escapeHtml(p.raw);
    out = out.split(p.ph).join('<span class="' + cls + '">' + safe + '</span>');
  }
  return out;
}
