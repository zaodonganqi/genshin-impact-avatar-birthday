import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { isImageLoaded, markImageLoaded } from '../prefetch.js';

const unique = (list) => list.filter((value, index) => value && list.indexOf(value) === index);

/**
 * 角色的 Q 版头像：先取图床地址，加载失败再退到本地备份，两处都失败就只剩名字。
 * 已经取回来的图直接显示，不再先出占位再淡入；第一次加载的图到位后淡入。
 * 不用浏览器的懒加载：页面不在前台时懒加载不会触发，头像会一直不出现。
 */
export default function CharacterSprite({ character }) {
  const sources = useMemo(() => unique([character.spriteUrl, character.icon]), [character]);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState(() => (sources.length && isImageLoaded(sources[0]) ? 'ready' : 'loading'));
  const imgRef = useRef(null);

  // 浏览器缓存里已有的图，挂载时就已经是完整的，不用等 load 事件
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (img && status === 'loading' && img.complete && img.naturalWidth > 0) {
      markImageLoaded(img.getAttribute('src'));
      setStatus('ready');
    }
  }, [status]);

  if (index >= sources.length) return <span className="sprite-box is-broken" />;

  return (
    <span className={`sprite-box is-${status}`}>
      <img
        ref={imgRef}
        className="sprite"
        src={sources[index]}
        alt=""
        decoding="async"
        onLoad={(e) => {
          markImageLoaded(e.currentTarget.src);
          setStatus('ready');
        }}
        onError={() => (index + 1 < sources.length ? setIndex(index + 1) : setStatus('broken'))}
      />
    </span>
  );
}
