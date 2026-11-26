import { useState } from 'react';
import { isImageLoaded, markImageLoaded } from '../prefetch.js';

const unique = (list) => list.filter((value, index) => value && list.indexOf(value) === index);

/**
 * 贺图。换年份时旧图先留着，等新图加载完再淡入盖上去，中间不会出现空白。
 * 外层按新图的长宽比先留好位置，所以图到之前版面也不会跳。
 */
export default function Artwork({ record, character }) {
  const [kept, setKept] = useState(null);

  return (
    <div className={`art-frame${kept ? ' has-kept' : ''}`} style={record.artRatio ? { aspectRatio: String(record.artRatio) } : undefined}>
      {kept && <img className="art-kept" src={kept} alt="" aria-hidden="true" />}
      <ArtImage key={record.year} record={record} character={character} onReady={setKept} />
    </div>
  );
}

/** 当前年份的图：图床缩放版，失败换图床原图，再失败换本地备份。加载完淡入，并告诉外层把它留作“上一张”。 */
function ArtImage({ record, character, onReady }) {
  const sources = unique([record.artSrc, record.artUrl, record.art]);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(() => isImageLoaded(sources[0]));

  if (attempt >= sources.length) return null;

  return (
    <img
      className={`art-current${ready ? ' is-ready' : ''}`}
      src={sources[attempt]}
      alt={`${character.name} ${record.year} 年的官方生日贺图`}
      decoding="async"
      onLoad={(e) => {
        markImageLoaded(e.currentTarget.src);
        setReady(true);
        onReady(e.currentTarget.src);
      }}
      onError={() => setAttempt(attempt + 1)}
    />
  );
}
