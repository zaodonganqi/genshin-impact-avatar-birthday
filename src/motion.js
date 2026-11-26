import { useEffect, useState } from 'react';
import { prefetchImage } from './prefetch.js';

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 数字从 0 数到目标值，进场时用一次。系统开了“减少动态效果”就直接显示结果。 */
export function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    if (reduceMotion) return undefined;
    let frame = 0;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

const monthDistance = (birthday, month) => {
  const delta = Math.abs(Number(birthday.slice(0, 2)) - month);
  return Math.min(delta, 12 - delta);
};

/**
 * 页面闲下来以后，把其余月份的头像也取回来，离当前月越近越先取。
 * 之后切月份时头像是现成的，不会先出现一圈占位的圆点。
 */
export function usePreloadSprites(characters, month) {
  useEffect(() => {
    const others = characters.filter((c) => Number(c.birthday.slice(0, 2)) !== month).sort((a, b) => monthDistance(a.birthday, month) - monthDistance(b.birthday, month));
    let index = 0;
    let timer = 0;
    const pump = () => {
      // 每次取几张就歇一会儿，不跟页面正在用的图片抢带宽
      for (let i = 0; i < 4 && index < others.length; i++, index++) prefetchImage(others[index].spriteUrl);
      if (index < others.length) timer = setTimeout(pump, 350);
    };
    timer = setTimeout(pump, 1500);
    return () => clearTimeout(timer);
  }, [characters, month]);
}
