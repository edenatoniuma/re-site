import { createAsciiFx, type AsciiFx } from 'ascii-fx';

/**
 * 首页头部的字符场与文章封面。
 * 图源全部由代码画出，再交给 ascii-fx 转成字符；失败时容器自己的 CSS 背景就是兜底。
 */

// 标志几何，与 public/favicon.svg 一致：128 单位的坐标里，一个圆角方框加 RE 两个字母。
const MARK_R = 'M28 93V35H42a14 14 0 0 1 0 28H28M42 63L56 93';
const MARK_E = 'M106 35H80V93H106M80 64H100';

type Kind = 'trace' | 'release' | 'pipeline' | 'tenant';

// 封面是 16:9
const W = 1600;
const H = 900;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cssVar(el: HTMLElement, name: string, fallback: string): string {
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  return value || fallback;
}

function makeCanvas(width: number, height: number, bg: string) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = bg;
    g.fillRect(0, 0, width, height);
  }
  return { canvas, g };
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function drawCover(kind: Kind, seed: number, bg: string, accent: string, light: string) {
  const { canvas, g } = makeCanvas(W, H, bg);
  if (!g) return canvas;
  const rnd = mulberry32(seed * 7919 + 13);
  const alpha = () => {
    g.globalAlpha = 0.75 + rnd() * 0.25;
  };

  if (kind === 'trace') {
    // 一次任务的时间线：每行一段，起点和长度各不相同
    g.fillStyle = light;
    g.fillRect(80, 40, 8, H - 80);
    for (let i = 0; i < 18; i += 1) {
      const y = 46 + i * 45;
      const start = 150 + rnd() * 420;
      const length = 300 + rnd() * 1000;
      alpha();
      g.fillStyle = i % 4 === 0 ? light : accent;
      g.fillRect(start, y, length, 30);
      g.globalAlpha = 1;
      g.fillStyle = light;
      g.fillRect(start - 34, y, 20, 30);
    }
  } else if (kind === 'release') {
    // 蓝绿两条泳道，中间一根切换线
    const switchX = 640 + rnd() * 320;
    g.fillStyle = light;
    for (let y = 60; y < H - 60; y += 44) {
      g.fillRect(switchX, y, 9, 26);
    }
    for (let i = 0; i < 7; i += 1) {
      const x = 90 + i * 220;
      if (x + 170 < switchX) {
        alpha();
        g.fillStyle = accent;
        g.fillRect(x, 200, 170, 170);
      } else if (x > switchX + 40) {
        alpha();
        g.fillStyle = light;
        g.fillRect(x, 530, 170, 170);
      }
    }
    g.globalAlpha = 1;
  } else if (kind === 'pipeline') {
    // 四个阶段，每个阶段若干张卡片
    for (let c = 0; c < 4; c += 1) {
      const x = 100 + c * 375;
      for (let r = 0; r < 5; r += 1) {
        const y = 50 + r * 165;
        alpha();
        g.fillStyle = c === 3 ? light : accent;
        roundRect(g, x, y, 300, 120, 18);
        g.fill();
      }
      g.globalAlpha = 1;
      if (c < 3) {
        g.fillStyle = light;
        g.fillRect(x + 312, 100, 50, 12);
      }
    }
  } else {
    // 一层层嵌套的隔离边界
    for (let i = 0; i < 4; i += 1) {
      const inset = 60 + i * 72;
      g.strokeStyle = i % 2 === 0 ? accent : light;
      g.lineWidth = 13;
      roundRect(g, inset, inset * 0.8, W - inset * 2, H - inset * 1.6, 36);
      g.stroke();
    }
    for (let i = 0; i < 14; i += 1) {
      alpha();
      g.fillStyle = i % 3 === 0 ? light : accent;
      g.fillRect(430 + rnd() * 700, 280 + rnd() * 340, 140 + rnd() * 160, 70);
    }
    g.globalAlpha = 1;
  }

  return canvas;
}

function drawHeroMark(bg: string, ink: string) {
  // 头部很扁，画布按接近它的比例画，fit: cover 时上下不会被裁掉
  const width = 2400;
  const height = 600;
  const { canvas, g } = makeCanvas(width, height, bg);
  if (!g) return canvas;
  const size = 380;
  g.save();
  g.translate(width - size - 220, (height - size) / 2);
  g.scale(size / 128, size / 128);
  g.strokeStyle = ink;
  g.lineWidth = 14;
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  // 方框只描边：底色和头部背景一样，填实了也看不见
  roundRect(g, 11, 11, 106, 106, 19);
  g.stroke();
  g.stroke(new Path2D(MARK_R));
  g.stroke(new Path2D(MARK_E));
  g.restore();
  return canvas;
}

/**
 * 字符层是 z-index: -1，上面盖着容器自己的盒子，指针事件到不了 canvas。
 * 把容器上的指针事件转发过去：库只用 clientX / clientY 换算位置，文字照常可选。
 */
function relayPointer(host: HTMLElement, canvas: HTMLCanvasElement) {
  const relay = (type: string) => (event: PointerEvent) => {
    canvas.dispatchEvent(
      new PointerEvent(type, {
        clientX: event.clientX,
        clientY: event.clientY,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        buttons: event.buttons,
      }),
    );
  };

  (['pointermove', 'pointerup', 'pointerleave'] as const).forEach((type) => {
    host.addEventListener(type, relay(type));
  });
}

function mountCover(el: HTMLElement): AsciiFx {
  const kind = (el.dataset.kind ?? 'trace') as Kind;
  const seed = Number(el.dataset.seed ?? 1);
  const host = el.parentElement ?? el;
  const bg = cssVar(host, '--cover-a', '#141110');
  const accent = cssVar(host, '--cover-b', '#e2562b');

  return createAsciiFx(el, {
    source: drawCover(kind, seed, bg, accent, '#f4efe6'),
    charset: 'standard',
    cellSize: 14,
    color: 'color',
    dither: 'none',
    contrast: 1.5,
    brightness: 0.1,
    interaction: 'repel',
    radius: 170,
    strength: 1.2,
    fit: 'cover',
  });
}

function mountHero(el: HTMLElement): AsciiFx {
  return createAsciiFx(el, {
    source: drawHeroMark('#141110', '#e2562b'),
    charset: 'blocks',
    cellSize: 12,
    color: 'mono',
    foreground: '#e2562b',
    background: '#141110',
    dither: 'none',
    interaction: 'repel',
    radius: 160,
    strength: 1.4,
    fps: 30,
    fit: 'cover',
  });
}

const mounts: Array<[string, (el: HTMLElement) => AsciiFx]> = [
  ['hero', mountHero],
  ['cover', mountCover],
];

mounts.forEach(([name, mount]) => {
  document.querySelectorAll<HTMLElement>(`[data-fx="${name}"]`).forEach((el) => {
    try {
      const fx = mount(el);
      relayPointer(el.parentElement ?? el, fx.canvas);
    } catch (error) {
      console.warn(`[ascii-fx] ${name} 渲染失败，保留 CSS 兜底`, error);
    }
  });
});
