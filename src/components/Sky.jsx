import { useEffect, useRef, useState } from 'react';
import './Sky.css';

/** 夜空画布：固定铺满可视区域，页面在它上面滚动。按 CSS 尺寸取宽高，位图才不会被拉伸。 */
function drawSky(canvas) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || window.innerWidth;
  const h = canvas.clientHeight || window.innerHeight;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio, ratio);

  // 底色从样式变量里读，和页面骨架里写的那段渐变一致（三个色定在 tokens.css）；读不到时用写在这儿的
  const theme = getComputedStyle(document.documentElement);
  const token = (name, fallback) => theme.getPropertyValue(name).trim() || fallback;
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, token('--bg-top', '#151856'));
  base.addColorStop(0.55, token('--bg-mid', '#1c2184'));
  base.addColorStop(1, token('--bg-bottom', '#282ea4'));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // 一团柔光：rgb 写成“红,绿,蓝”，外圈淡成同一种颜色的透明，中途不会发灰
  const cloud = (x, y, r, rgb, alpha) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // 几团柔和的光：顶部中央蓝紫，右上淡紫，左上一点粉；底部中间偏右一团蓝紫把下半截提亮，左下薄荷绿。
  // 右下角不放：那里有右栏底下的一行小字
  const big = Math.max(w, h);
  cloud(w * 0.5, h * 0.02, big * 0.5, '88,101,242', 0.32);
  cloud(w * 0.95, h * 0.2, big * 0.38, '155,107,255', 0.24);
  cloud(w * 0.04, h * 0.04, big * 0.3, '235,69,158', 0.14);
  cloud(w * 0.6, h * 1.04, big * 0.42, '88,101,242', 0.2);
  cloud(w * 0.03, h * 0.9, big * 0.36, '53,237,126', 0.12);

  // 固定种子的随机数：每次重绘星星位置都一样
  let seed = 20261126;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const count = Math.round((w * h) / 9000);
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 0.3 + rand() * rand() * 1.4;
    const a = 0.2 + rand() * 0.65;
    const warm = rand();
    ctx.fillStyle = warm > 0.86 ? `rgba(255,226,196,${a})` : warm < 0.2 ? `rgba(206,214,255,${a})` : `rgba(255,255,255,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
    if (r > 1.35) {
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.55})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x - r * 4, y);
      ctx.lineTo(x + r * 4, y);
      ctx.moveTo(x, y - r * 4);
      ctx.lineTo(x, y + r * 4);
      ctx.stroke();
    }
  }
}

// 固定种子的随机数，模块加载时算一次
const seeded = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

// 二十几颗会眨的亮星，位置每次打开都一样
const TWINKLES = (() => {
  const rand = seeded(20261127);
  return Array.from({ length: 26 }, (_, id) => ({
    id,
    left: 2 + rand() * 96,
    top: 2 + rand() * 96,
    size: 2 + Math.round(rand() * 1.5),
    duration: 2.6 + rand() * 2,
    delay: rand() * 4,
  }));
})();

// 散落在背景上的星芒和纸屑：细十字、四角星、迷你方块和小点，照 Discord 官网首屏的样子。
// 位置、大小、颜色用固定种子生成；其中一部分会缓缓地亮一下暗一下
const DECOR = (() => {
  const rand = seeded(20261128);
  const make = (kind, count, props) =>
    Array.from({ length: count }, (_, id) => {
      const item = props();
      return { kind, id, left: 1 + rand() * 98, top: 1 + rand() * 98, spin: Math.round(rand() * 90), pulse: rand() < 0.4, duration: 3.2 + rand() * 3.2, delay: rand() * 5, ...item };
    });
  const papers = ['lavender', 'blush', 'mint', 'blurple'];
  return [
    ...make('plus', 24, () => ({ size: 9 + Math.round(rand() * 11), color: 'star', opacity: 0.35 + rand() * 0.4 })),
    ...make('spark', 14, () => ({ size: 12 + Math.round(rand() * 14), color: 'star', opacity: 0.5 + rand() * 0.45 })),
    ...make('bit', 110, () => ({
      round: rand() < 0.45,
      size: 2.5 + rand() * 3,
      color: papers[Math.floor(rand() * papers.length)],
      opacity: 0.35 + rand() * 0.4,
    })),
  ];
})();

// 几个很大的细圈，圆心在画面边上，只露出里面的一截。大小按画面长边的百分比算
const RINGS = [
  { left: 9, top: 14, size: 34 },
  { left: 97, top: 58, size: 40 },
  { left: 26, top: 101, size: 26 },
];

export default function Sky() {
  const ref = useRef(null);
  // 画布画好以后才淡入：页面骨架自带的底色先顶着，不会先暗一下再亮起来
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const draw = () => {
      drawSky(canvas);
      setDrawn(true);
    };
    let timer = 0;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => drawSky(canvas), 180);
    };
    draw();
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <>
      <canvas id="sky" className={drawn ? 'is-drawn' : undefined} aria-hidden="true" ref={ref} />
      <div className="decor" aria-hidden="true">
        {RINGS.map((ring, index) => (
          <span
            key={index}
            className="decor-ring"
            style={{ left: `${ring.left}%`, top: `${ring.top}%`, width: `${ring.size}vmax`, height: `${ring.size}vmax` }}
          />
        ))}
        {DECOR.map((item) => (
          <span
            key={`${item.kind}-${item.id}`}
            className={`decor-item is-${item.kind}${item.round ? ' is-round' : ''}${item.pulse ? ' is-pulse' : ''}`}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              width: item.size,
              height: item.size,
              color: item.color === 'star' ? 'var(--text)' : `var(--confetti-${item.color})`,
              '--o': item.opacity.toFixed(2),
              '--spin': `${item.spin}deg`,
              animationDuration: `${item.duration.toFixed(2)}s`,
              animationDelay: `${item.delay.toFixed(2)}s`,
            }}
          />
        ))}
      </div>
      <div className="twinkles" aria-hidden="true">
        {TWINKLES.map((star) => (
          <span
            key={star.id}
            className="twinkle"
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: star.size,
              height: star.size,
              animationDuration: `${star.duration.toFixed(2)}s`,
              animationDelay: `${star.delay.toFixed(2)}s`,
            }}
          />
        ))}
      </div>
    </>
  );
}
