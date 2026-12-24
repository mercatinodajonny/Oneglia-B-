# Porta i colori chiari scritti a mano sui colori del tema (scuro) di Golazo.
import re,sys
M=[(r'#(?:fff|FFF|ffffff|FFFFFF)\b','var(--gz-card)'),(r'\bwhite\b(?=[;}\s!])','var(--gz-card)'),
(r'#(?:F2F2F7|f2f2f7|F5F6F8|f5f6f8|F6F7F9|F8F9FB|FAFAFA|fafafa)\b','var(--gz-bg)'),
(r'#(?:EEF0F3|eef0f3|F1F2F4|F3F4F6|f3f4f6|F7F8FA|EFF1F4)\b','var(--gz-fill)'),
(r'#(?:E4E7EC|e4e7ec|F0F1F3|f0f1f3|E5E7EB|e5e7eb|E5E5EA|D1D5DB|DDE1E6)\b','var(--gz-line)'),
(r'#(?:14181F|111827|1F2937|0F172A)\b','var(--gz-ink)'),(r'#(?:3A414B|3A414C|4B5563|374151)\b','var(--gz-ink2)'),
(r'#(?:5F6773|6b7280|6B7280|6E7681|64748B)\b','var(--gz-muted)'),(r'#(?:9CA3AF|9ca3af|AEB4BD)\b','var(--gz-faint)'),
(r'#(?:0F7B3F|0f7b3f)\b','var(--gz-green)'),(r'#(?:0A5C2E)\b','var(--gz-green-dk)'),(r'#(?:E6F4EC|E7F3EC|e7f3ec|ECF8F1|F3FAF6)\b','var(--gz-green-bg)'),
(r'#(?:C8102E|c8102e)\b','var(--gz-red-tx)'),(r'#(?:FBE9EC|FDECEF|FEF2F2)\b','var(--gz-red-bg)'),
(r'#(?:A15C07|8A5A00)\b','var(--gz-amber-tx)'),(r'#(?:FFF3DF|FDF4D8|FFFBEB)\b','var(--gz-amber-bg)')]
def conv(css):
  for a,b in M: css=re.sub(a,b,css)
  return css
for f in sys.argv[1:]:
  s=open(f).read()
  if f.endswith('.html'):
    s=re.sub(r'(<style[^>]*>)(.*?)(</style>)',lambda m:m.group(1)+conv(m.group(2))+m.group(3),s,flags=re.S)
  else: s=conv(s)
  open(f,'w').write(s)
# seconda passata generica: sfondi chiari, bordi chiari, testi scuri
def lum(h):
  h=h.lstrip('#');h=''.join(c*2 for c in h) if len(h)==3 else h[:6]
  r,g,b=(int(h[i:i+2],16) for i in (0,2,4));return (0.299*r+0.587*g+0.114*b)/255
def conv2(css):
  css=re.sub(r'(background(?:-color)?:\s*)(#[0-9a-fA-F]{3,6})\b',lambda m:m.group(1)+('var(--gz-fill)' if lum(m.group(2))>.82 else m.group(2)),css)
  css=re.sub(r'(background(?:-color)?:\s*)rgba\(255,\s*255,\s*255,\s*\.(?:[6-9]\d*)\)',lambda m:m.group(1)+'var(--gz-bar)',css)
  css=re.sub(r'(border(?:-[a-z]+)?:[^;}]*?)(#[0-9a-fA-F]{3,6})\b',lambda m:m.group(1)+('var(--gz-line)' if lum(m.group(2))>.8 else m.group(2)),css)
  css=re.sub(r'((?<![-\w])color:\s*)(#[0-9a-fA-F]{3,6})\b',lambda m:m.group(1)+('var(--gz-ink)' if lum(m.group(2))<.2 else m.group(2)),css)
  return css
for f in sys.argv[1:]:
  s=open(f).read()
  if f.endswith('.html'):
    s=re.sub(r'(<style[^>]*>)(.*?)(</style>)',lambda m:m.group(1)+conv2(m.group(2))+m.group(3),s,flags=re.S)
  else: s=conv2(s)
  open(f,'w').write(s)
