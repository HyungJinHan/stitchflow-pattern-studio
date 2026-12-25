/**
 * 기호 도안 내보내기 (PNG · PDF · SVG).
 *
 * 화면의 도안 SVG 는 CSS 모듈 클래스와 테마 변수(--ink 등)로 색을 칠한다. 파일로 꺼내면 그 CSS 가 따라가지 않으므로
 * 계산된 스타일을 요소마다 속성으로 옮겨 적고, 다크 모드여도 종이에 맞게 라이트 테마 색으로 바꿔 내보낸다.
 */

/** 메모 선 아이콘 (lucide notebook-pen 경로) */
const MEMO_ICON = ['M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4', 'M2 6h4', 'M2 10h4', 'M2 14h4', 'M2 18h4', 'M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z'];

/** 라이트 테마 색 (globals.css :root 와 같게 유지) */
const LIGHT: Record<string, string> = {
  '--ink': '#1e293b',
  '--guide': '#cbd5e1',
  '--seam': '#ef4444',
  '--accent': '#2563eb',
  '--muted': '#64748b',
  '--ok': '#059669',
  '--new': '#a855f7',
  '--warn': '#d97706',
};
const PAPER = '#ffffff';

const STYLE_PROPS = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'opacity',
  'font-size',
  'font-weight',
  'font-style',
  'font-family',
  'text-anchor',
  'dominant-baseline',
  'display',
  'visibility',
] as const;

export interface ExportMeta {
  /** 작품 제목 */
  title: string;
  /** 파츠 이름 */
  part: string;
  /** 제목 아래 한 줄 (모양 · 단 수 · 콧수 등) */
  info: string;
  /** 아래쪽 범례 한 줄 */
  legend: string;
  /** 워터마크 (없으면 글자 서명만) */
  watermark?: HTMLImageElement | null;
  /** 서술형 도안의 «#» 메모 줄 — 도식에 기호로 안 그려지는 동작이라 그림 아래 «📝 메모» 칸에 싣는다 (문의 #70) */
  memos?: string[];
}

/** 글을 최대 너비에 맞게 줄바꿈 (한글은 낱말 사이 공백이 없어도 글자 단위로 자른다) */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const ch of Array.from(text)) {
    if (line && ctx.measureText(line + ch).width > maxW) {
      out.push(line);
      line = ch.trim() ? ch : '';
    } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

/** 워터마크 배치: 도안 뒤 가운데에 아주 연하게 + 오른쪽 아래에 작게 (서명) */
export const WATERMARK_STYLE = {
  /** 가운데 큰 워터마크 투명도 — 기호가 잘 읽히도록 아주 연하게 */
  centerOpacity: 0.07,
  /** 가운데 워터마크 너비 (도안 너비 대비) */
  centerWidth: 0.7,
  /** 오른쪽 아래 서명 투명도 · 높이(px) */
  signOpacity: 0.8,
  signHeight: 26,
} as const;

function drawFit(ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, cy: number, maxW: number, maxH: number) {
  const k = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

/** 어떤 색 표기든 getComputedStyle 이 돌려주는 rgb(...) 표기로 맞춘다 */
function normalizeColor(value: string, probe: HTMLElement): string {
  probe.style.color = '';
  probe.style.color = value;
  return getComputedStyle(probe).color;
}

/** 현재 테마의 색 → 라이트 테마 색 대응표 */
function themeColorMap(): Map<string, string> {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const root = getComputedStyle(document.documentElement);
  const map = new Map<string, string>();
  for (const [name, light] of Object.entries(LIGHT)) {
    const current = root.getPropertyValue(name).trim();
    if (current) map.set(normalizeColor(current, probe), normalizeColor(light, probe));
  }
  probe.remove();
  return map;
}

/** 화면의 도안을 독립된 SVG 문서로 복제 (스타일 인라인 · 라이트 색 · 편집용 요소 제거) */
export function standaloneSvg(src: SVGSVGElement): SVGSVGElement {
  const clone = src.cloneNode(true) as SVGSVGElement;
  const colors = themeColorMap();
  const recolor = (v: string) => colors.get(v) ?? v;

  const from = [src, ...Array.from(src.querySelectorAll('*'))];
  const to = [clone, ...Array.from(clone.querySelectorAll('*'))];
  from.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const out = to[i] as SVGElement;
    for (const prop of STYLE_PROPS) {
      let v = cs.getPropertyValue(prop);
      if (!v) continue;
      if (prop === 'fill' || prop === 'stroke') v = recolor(v);
      out.setAttribute(prop, v);
    }
    // currentColor 를 쓰는 기호(StitchGlyph)를 위해 color 도 옮긴다
    out.setAttribute('color', recolor(cs.color));
    out.removeAttribute('class');
  });

  // 편집 전용 요소(끼워넣기 +, 새 단 점선, 마우스 설명, 커서 단 강조)와 투명한 클릭 영역은 뺀다
  const removed = new Set<Element>();
  from.forEach((el, i) => {
    const cls = el.getAttribute('class') ?? '';
    if (/insert|newRound|hit|focus/.test(cls) || el.tagName.toLowerCase() === 'title') {
      removed.add(el);
      to[i].remove();
    }
  });

  // 남은 그림만 감싸도록 viewBox 를 줄인다 (편집용 여백 제거)
  const box = contentBox(src, from, removed);
  if (box) {
    const m = 12;
    clone.setAttribute('viewBox', `${box.x - m} ${box.y - m} ${box.w + m * 2} ${box.h + m * 2}`);
  }

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.removeAttribute('style');
  clone.setAttribute('style', `background:${PAPER}`);
  return clone;
}

const SHAPES = new Set(['path', 'line', 'polyline', 'polygon', 'circle', 'ellipse', 'rect', 'text']);

/** 화면에 보이는 도형들의 범위 (SVG 좌표). 변환(transform)이 걸린 기호도 꼭짓점을 옮겨 계산한다 */
function contentBox(svg: SVGSVGElement, els: Element[], removed: Set<Element>) {
  const rootInv = svg.getScreenCTM()?.inverse();
  if (!rootInv) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const el of els) {
    if (!SHAPES.has(el.tagName.toLowerCase())) continue;
    let skip = false;
    for (let p: Element | null = el; p && p !== svg; p = p.parentElement) if (removed.has(p)) skip = true;
    if (skip) continue;
    const g = el as SVGGraphicsElement;
    const ctm = g.getScreenCTM();
    if (!ctm) continue;
    const b = g.getBBox();
    if (!b.width && !b.height) continue;
    const m = rootInv.multiply(ctm);
    for (const [px, py] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
      const pt = new DOMPoint(px, py).matrixTransform(m);
      x0 = Math.min(x0, pt.x); y0 = Math.min(y0, pt.y); x1 = Math.max(x1, pt.x); y1 = Math.max(y1, pt.y);
    }
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

function svgUrl(svg: SVGSVGElement): string {
  const text = new XMLSerializer().serializeToString(svg);
  return URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('도안 이미지를 만들지 못했습니다.'));
    img.src = url;
  });
}

/**
 * 제목 · 정보 줄 · 도안 · 범례를 한 장으로 그린 캔버스.
 * 글자는 캔버스가 브라우저 글꼴로 그리므로 한글이 깨지지 않는다 (PDF 도 이 그림을 넣는다).
 */
async function renderSheet(src: SVGSVGElement, meta: ExportMeta, scale: number): Promise<HTMLCanvasElement> {
  const svg = standaloneSvg(src);
  // 종이(흰 바탕)는 캔버스가 칠한다 — SVG 바탕을 남기면 그 뒤의 워터마크를 가린다
  svg.removeAttribute('style');
  const [, , vw, vh] = (svg.getAttribute('viewBox') ?? '0 0 400 400').split(/\s+/).map(Number);
  // 작은 도안도 읽을 만한 크기로 (긴 변 최소 640px)
  const fit = Math.max(1, 640 / Math.max(vw, vh));
  const cw = vw * fit;
  const ch = vh * fit;
  svg.setAttribute('width', String(cw));
  svg.setAttribute('height', String(ch));

  const pad = 32;
  const head = 72;
  const foot = 36;
  const width = Math.max(cw + pad * 2, 520);
  const font = getComputedStyle(document.body).fontFamily;

  // 메모 칸: 제목 한 줄 + 메모 줄 (너비에 맞춰 줄바꿈). 메모가 없으면 칸을 만들지 않는다
  const memoFont = `italic 600 12.5px ${font}`;
  const memoLh = 19;
  const measure = document.createElement('canvas').getContext('2d');
  let memoRows: string[][] = [];
  if (measure && meta.memos?.length) {
    measure.font = memoFont;
    memoRows = meta.memos.map((m) => wrapText(measure, m, width - pad * 2 - 18));
  }
  const memoCount = memoRows.reduce((n, r) => n + r.length, 0);
  const memoH = memoCount ? 14 + 20 + memoCount * memoLh : 0;
  const height = head + ch + memoH + foot + pad;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이 브라우저에서는 이미지를 만들 수 없습니다.');
  ctx.scale(scale, scale);

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = LIGHT['--ink'];
  ctx.font = `700 20px ${font}`;
  ctx.fillText(`${meta.title} · ${meta.part}`, pad, pad + 14, width - pad * 2);
  ctx.fillStyle = LIGHT['--muted'];
  ctx.font = `400 13px ${font}`;
  ctx.fillText(meta.info, pad, pad + 38, width - pad * 2);

  if (meta.watermark) {
    ctx.save();
    ctx.globalAlpha = WATERMARK_STYLE.centerOpacity;
    drawFit(ctx, meta.watermark, width / 2, head + ch / 2, cw * WATERMARK_STYLE.centerWidth, ch * WATERMARK_STYLE.centerWidth);
    ctx.restore();
  }

  const url = svgUrl(svg);
  try {
    const img = await loadImage(url);
    ctx.drawImage(img, (width - cw) / 2, head, cw, ch);
  } finally {
    URL.revokeObjectURL(url);
  }

  if (memoCount) {
    let y = head + ch + 14 + 14;
    ctx.fillStyle = LIGHT['--warn'];
    ctx.font = `700 13px ${font}`;
    // 메모 선 아이콘 (lucide notebook-pen) — 이모지 대신 글자 색으로
    if (typeof Path2D !== 'undefined') {
      ctx.save();
      ctx.translate(pad, y - 12);
      ctx.scale(14 / 24, 14 / 24);
      ctx.strokeStyle = LIGHT['--warn'];
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const d of MEMO_ICON) ctx.stroke(new Path2D(d));
      ctx.restore();
    }
    ctx.fillText('메모', pad + 20, y);
    ctx.font = memoFont;
    for (const rows of memoRows) {
      rows.forEach((row, i) => {
        y += memoLh;
        if (i === 0) ctx.fillText('•', pad + 4, y);
        ctx.fillText(row, pad + 18, y);
      });
    }
  }

  ctx.font = `400 11px ${font}`;
  ctx.fillStyle = LIGHT['--seam'];
  ctx.fillText(meta.legend, pad, height - 16);
  if (meta.watermark) {
    const wm = meta.watermark;
    const sh = WATERMARK_STYLE.signHeight;
    const sw = Math.min((wm.naturalWidth / wm.naturalHeight) * sh, width * 0.35);
    ctx.save();
    ctx.globalAlpha = WATERMARK_STYLE.signOpacity;
    drawFit(ctx, wm, width - pad - sw / 2, height - 16 - sh / 2 + 4, sw, sh);
    ctx.restore();
  } else {
    ctx.fillStyle = LIGHT['--muted'];
    ctx.textAlign = 'right';
    ctx.fillText('뜨개노트', width - pad, height - 16);
  }
  return canvas;
}

function download(href: string, filename: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** 파일 이름에 쓸 수 없는 글자 정리 */
export function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim() || '도안';
}

export async function exportPng(src: SVGSVGElement, meta: ExportMeta, filename: string) {
  const canvas = await renderSheet(src, meta, 3);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('PNG 를 만들지 못했습니다.');
  const url = URL.createObjectURL(blob);
  download(url, `${filename}.png`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportPdf(src: SVGSVGElement, meta: ExportMeta, filename: string) {
  const [{ jsPDF }, canvas] = await Promise.all([import('jspdf'), renderSheet(src, meta, 3)]);
  const landscape = canvas.width > canvas.height * 1.15;
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const margin = 12;
  const k = Math.min((pw - margin * 2) / canvas.width, (ph - margin * 2) / canvas.height);
  const w = canvas.width * k;
  const h = canvas.height * k;
  doc.addImage(canvas.toDataURL('image/png'), 'PNG', (pw - w) / 2, margin, w, h);
  doc.setProperties({ title: `${meta.title} · ${meta.part}` });
  doc.save(`${filename}.pdf`);
}

export function exportSvg(src: SVGSVGElement, filename: string) {
  const url = svgUrl(standaloneSvg(src));
  download(url, `${filename}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
