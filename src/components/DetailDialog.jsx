import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { birthdayDate, chineseDate, isoDate, rarityText } from '../dates.js';
import { reduceMotion } from '../motion.js';
import { prefetchImage } from '../prefetch.js';
import Artwork from './Artwork.jsx';
import CharacterSprite from './CharacterSprite.jsx';
import Corners from './Corners.jsx';
import './DetailDialog.css';

// 关闭动画的时长，和样式里 pop-out 的一致
const CLOSE_MS = 150;
// 弹窗下沿至少离屏幕底这么远
const BOTTOM_GAP = 16;
// 弹窗最高到窗口高度的这个比例，并且不超过 MAX_HEIGHT
const MAX_RATIO = 0.92;
const MAX_HEIGHT = 1000;

/**
 * 角色详情：历年的官方生日贺图、配文和生日邮件。
 * 弹窗的高度就是当前这一年内容的高度，在屏幕上居中。
 * 打开时按当时的内容居中，并把上沿定住：之后换年份，弹窗变高变矮都只动下沿，头部不动；
 * 下沿最多长到离屏幕底一小段，再长就在里面的内容区滚动。
 */
export default function DetailDialog({ character, today, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const closeTimer = useRef(0);
  const [closing, setClosing] = useState(false);
  // 弹窗上沿的位置和这时允许的最大高度，按角色记；为空表示还没量，按样式里的规则居中
  const [anchor, setAnchor] = useState(null);

  // 关闭先播一小段退场动画，播完再真正收起
  const requestClose = useCallback(() => {
    if (closing) return;
    if (reduceMotion) {
      onClose();
      return;
    }
    setClosing(true);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(onClose, CLOSE_MS);
  }, [closing, onClose]);

  // character 从空变成有：打开弹窗，按内容居中后定住上沿，焦点落在关闭按钮上；从有变成空：关掉
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (character) {
      setClosing(false);
      clearTimeout(closeTimer.current);
      if (!dialog.open) dialog.showModal();
      // 上一个角色的位置还挂着：先撤掉，等重新渲染后按新角色居中再量
      if (anchor && anchor.name !== character.name) {
        setAnchor(null);
        return;
      }
      if (!anchor) {
        // 这时弹窗还没定位置，按内容垂直居中：高度量出来，上沿在哪就知道了
        const view = window.innerHeight;
        const top = Math.max(BOTTOM_GAP, Math.round((view - dialog.offsetHeight) / 2));
        const maxHeight = Math.max(200, Math.min(Math.round(view * MAX_RATIO), MAX_HEIGHT, view - top - BOTTOM_GAP));
        setAnchor((prev) => (prev && prev.top === top && prev.maxHeight === maxHeight ? prev : { name: character.name, top, maxHeight }));
      }
      closeRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
      setAnchor(null);
    }
  }, [character, anchor]);

  // 窗口大小变了就按当前内容重新居中一次，然后再把上沿定住
  useEffect(() => {
    const recenter = () => setAnchor((prev) => (prev ? null : prev));
    window.addEventListener('resize', recenter);
    return () => window.removeEventListener('resize', recenter);
  }, []);

  const className = ['detail'];
  if (closing) className.push('is-closing');

  return (
    <dialog
      className={className.join(' ')}
      ref={dialogRef}
      style={anchor ? { top: anchor.top, bottom: 'auto', margin: '0 auto', maxHeight: anchor.maxHeight } : undefined}
      aria-labelledby="detail-title"
      // 关闭的几种方式都直接告诉上层：按钮和遮罩走 onClick，Esc 走 cancel（同步触发）。
      // 浏览器自己的 close 事件要等一个任务才派发，不靠它。
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        // 事件目标正是弹窗本身，说明点在了它外面的遮罩上
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className="frame frame--tight">
        <Corners />
        <div className="panel">{character && <DetailContent key={character.name} character={character} today={today} closeRef={closeRef} onClose={requestClose} />}</div>
      </div>
    </dialog>
  );
}

function DetailContent({ character, today, closeRef, onClose }) {
  const scrollRef = useRef(null);
  // 默认看最近的有记录的一年
  const latest = [...character.years].reverse().find((y) => y.art || y.mail);
  const [year, setYear] = useState(latest?.year ?? null);
  const record = character.years.find((y) => y.year === year);
  const [month, day] = character.birthday.split('-').map(Number);
  // 各年里只要有一年有贺图，贺图就固定占左边一格；一年都没有的角色不留这一格
  const hasArt = character.years.some((y) => y.art);

  // 生日、元素、星级、实装日期各是一项，窄屏下整项换行
  const facts = [
    `生日 ${month} 月 ${day} 日`,
    character.element ? `${character.element}元素` : '',
    rarityText(character),
    character.releaseDate ? `实装于 ${chineseDate(character.releaseDate)}` : '',
  ].filter(Boolean);

  return (
    <>
      <div className="detail-head">
        <CharacterSprite character={character} />
        <div>
          <h2 id="detail-title">{character.name}</h2>
          <p className="meta">
            {facts.map((fact) => (
              <span key={fact} className="part">
                {fact}
              </span>
            ))}
          </p>
        </div>
        <button ref={closeRef} type="button" className="icon-btn close" aria-label="关闭详情" onClick={onClose}>
          <svg aria-hidden="true">
            <use href="#i-close" />
          </svg>
        </button>
      </div>
      <div className="detail-scroll" ref={scrollRef}>
        {character.years.length > 0 && (
          <div className="years" role="group" aria-label="选择年份">
            {character.years.map((y, index) => (
              <button
                key={y.year}
                type="button"
                className="pill"
                style={{ '--i': index }}
                aria-pressed={y.year === year}
                onClick={() => {
                  if (y.year === year) return;
                  setYear(y.year);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                onPointerEnter={() => prefetchImage(y.artSrc)}
                onFocus={() => prefetchImage(y.artSrc)}
              >
                {y.year} 年
              </button>
            ))}
          </div>
        )}
        <div className="d-body">
          {record ? (
            <>
              {hasArt ? (
                <div className="art">
                  {/* 贺图换年份时不重新挂载：旧图留到新图加载完再淡入换掉 */}
                  {record.art ? (
                    <Artwork record={record} character={character} />
                  ) : (
                    // 这里不写 key：旁边按年份重挂的配文已经用了年份做 key，两个兄弟元素不能重名，否则切换年份后这句会留在页面上
                    <p className="absent">这一年没有查到官方生日贺图。</p>
                  )}
                  <div className="caption" key={record.year}>
                    {record.art &&
                      record.caption.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    {(record.artist || record.cvRead) && (
                      <p className="artist">
                        {record.artist && <span>画师：{record.artist}</span>}
                        {record.cvRead && <CvReadLink reading={record.cvRead} />}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                // 一年都没有贺图的角色不留贺图那一格；那一年要是有配音演员读信的视频，入口放在这句话下面
                <p className="absent" key="no-art">
                  这一年没有查到官方生日贺图。
                  {record.cvRead && <CvReadLink reading={record.cvRead} />}
                </p>
              )}
              {/* 邮件按年份重新挂载，换年份时淡入一次 */}
              <section className="mail" key={record.year}>
                {record.mail ? (
                  <>
                    <h3>生日邮件《{record.mail.title}》</h3>
                    <p className="meta">
                      <span>发件人：{record.mail.sender}</span>
                      <span>{chineseDate(record.mail.date)}</span>
                    </p>
                    <div className="body">
                      {record.mail.paragraphs.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                    {record.mail.rewards.length > 0 && (
                      <ul className="rewards">
                        {record.mail.rewards.map(([name, count]) => (
                          <li key={name}>{count ? `${name} ×${count}` : name}</li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <>
                    <h3>生日邮件</h3>
                    <p className="absent">没有查到这一年的生日邮件记录。</p>
                  </>
                )}
              </section>
            </>
          ) : (
            <p className="absent">{notYetText(character, today)}</p>
          )}
        </div>
      </div>
    </>
  );
}

/** 这一年有配音演员读生日信的视频时的入口，放在画师旁边，点了在新标签页打开 B 站的视频 */
function CvReadLink({ reading }) {
  return (
    <a
      className="cv-read"
      href={reading.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`去 B 站看${reading.uploader}读这一年的生日信`}
      aria-label={`CV读信，在新标签页打开 B 站视频，${reading.uploader}读这一年的生日信`}
    >
      <svg aria-hidden="true">
        <use href="#i-play" />
      </svg>
      CV读信
    </a>
  );
}

/** 还没有任何一年记录的角色：说清楚是实装晚于生日，还是今年的生日还没到 */
function notYetText(character, today) {
  const year = today.getFullYear();
  const birthday = chineseDate(isoDate(birthdayDate(character, year)));
  const released = character.releaseDate ? chineseDate(character.releaseDate) : '';
  if (character.releaseDate?.startsWith(String(year)) && character.releaseDate > isoDate(birthdayDate(character, year))) {
    return `已实装（${released}），实装晚于当年的生日 ${birthday}，第一份生日贺图与邮件要等到 ${year + 1} 年。`;
  }
  if (birthdayDate(character, year) > today) return `${released ? `已实装（${released}），` : ''}今年的生日 ${birthday} 还没到。`;
  return '还没有查到生日贺图与邮件记录。';
}
