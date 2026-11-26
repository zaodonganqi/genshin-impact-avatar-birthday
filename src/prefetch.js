// 页面里哪些图片已经取回来、哪些正在取。组件据此决定要不要先显示占位。
const keyOf = (url) => new URL(url, window.location.href).href;
const loaded = new Set();
const pending = new Set();

export const isImageLoaded = (url) => loaded.has(keyOf(url));

export const markImageLoaded = (url) => {
  if (url) loaded.add(keyOf(url));
};

/** 提前把图片取回来。已经取回或正在取的不重复请求。 */
export function prefetchImage(url) {
  if (!url) return;
  const key = keyOf(url);
  if (loaded.has(key) || pending.has(key)) return;
  pending.add(key);
  const image = new Image();
  image.onload = () => {
    loaded.add(key);
    pending.delete(key);
  };
  image.onerror = () => pending.delete(key);
  image.src = url;
}
