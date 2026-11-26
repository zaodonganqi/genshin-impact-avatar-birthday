import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SHELL_QUERY, WEEKDAY } from '../constants.js';
import { latestYear, upcomingGroups } from '../dates.js';
import { prefetchImage } from '../prefetch.js';
import CharacterSprite from './CharacterSprite.jsx';
import Corners from './Corners.jsx';
import Gem from './Gem.jsx';
import './UpcomingList.css';

const MIN_ROWS = 3;
const MAX_ROWS = 10;
const ROW_HEIGHT = 44;

export default function UpcomingList({ characters, elements, today, onSelect }) {
  const listRef = useRef(null);
  const [limit, setLimit] = useState(6);

  // 宽屏时列表占满右栏剩下的高度，能放几条就显示几条。
  // 列表的高度同样由版面决定、与显示几条无关，所以不会来回打架。
  useLayoutEffect(() => {
    const list = listRef.current;
    const fit = () =>
      setLimit(window.matchMedia(SHELL_QUERY).matches ? Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.floor(list.clientHeight / ROW_HEIGHT))) : 6);
    fit();
    const observer = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
    observer?.observe(list);
    window.addEventListener('resize', fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  const groups = useMemo(() => upcomingGroups(characters, elements, today, limit), [characters, elements, today, limit]);

  return (
    <section className="frame upcoming-card" aria-labelledby="next-title">
      <Corners />
      <div className="panel">
        <h2 id="next-title">
          <Gem color="var(--month)" />
          接下来的生日
        </h2>
        <ul className="upcoming" ref={listRef}>
          {groups.map((group, index) => (
            <Row key={group.days} group={group} index={index} onSelect={onSelect} />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 一行。进场延迟在挂载时定下，之后列表变长变短都不会让已有的行重新播一遍 */
function Row({ group, index, onSelect }) {
  const delay = useRef(index * 45);
  return (
    <li className="upcoming-row" style={{ animationDelay: `${delay.current}ms` }}>
      <span className="when">
        <b>
          {group.date.getMonth() + 1} 月 {group.date.getDate()} 日
        </b>
        <small>{WEEKDAY[group.date.getDay()]}</small>
      </span>
      <span className="who">
        {group.items.map((c) => (
          <button
            key={c.name}
            type="button"
            className="mini"
            aria-label={`${c.name}，${group.days} 天后生日`}
            onClick={() => onSelect(c.name)}
            onPointerEnter={() => prefetchImage(latestYear(c)?.artSrc)}
            onFocus={() => prefetchImage(latestYear(c)?.artSrc)}
          >
            <CharacterSprite character={c} />
            <span className="name">{c.name}</span>
          </button>
        ))}
      </span>
      <span className="in">{group.days} 天后</span>
    </li>
  );
}
