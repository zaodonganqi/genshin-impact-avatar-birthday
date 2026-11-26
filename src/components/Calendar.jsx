import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ELEMENT_COLOR, ELEMENT_TINT, MONTH_NAME, SHELL_QUERY, WEEKDAY_SHORT } from '../constants.js';
import { bornOn, isLeap, latestYear, monthCount, passes } from '../dates.js';
import { reduceMotion } from '../motion.js';
import { prefetchImage } from '../prefetch.js';
import CharacterSprite from './CharacterSprite.jsx';
import Corners from './Corners.jsx';
import MonthPicker from './MonthPicker.jsx';
import './Calendar.css';

const SPRITE_MIN = 28;
// 下面几个数都是比例，不写死像素：格子多宽，里面的东西就按比例多大。
// 一格里头像以外的高度（上下留白、头像的内边距、名字一行，再多留几像素余量），记的是基准格宽时的像素数
const SPRITE_RESERVE = 44;
// 基准格宽：1366×768 的窗口里一格的宽度。格子比它宽时，文字、留白、头像按同一个比例放大；窄了不缩小
const REF_CELL_WIDTH = 126;
const SCALE_MAX = 1.6;
// 头像最大到格宽的这个比例；同一天两人并排时占的宽度是头像的多少倍（两人也要放得下）
const SPRITE_OF_CELL = 0.75;
const PAIR_SPAN = 0.78 * 2 - 0.42;
// 一行最高到格宽的这个倍数，再高格子上半截就空了。月历的总高度按常见的五行算，不随月份的行数变
const ROW_RATIO = 1.2;
const BASE_ROWS = 5;
// 换月份时旧的格子先用这么久淡出，然后新的格子原地淡入
const LEAVE_MS = 110;

/** 这个月的格子要几行：放得下就五行，放不下才六行 */
function rowsInMonth(month, year) {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  return Math.ceil((firstWeekday + days) / 7);
}

/** 一个月的格子：本月每一天，前后补上邻月的日期，把每一行填满 */
function monthCells(byDate, month, year) {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const previousDays = new Date(year, month - 1, 0).getDate();
  const cells = [];
  for (let day = previousDays - firstWeekday + 1; day <= previousDays; day++) {
    cells.push({ key: `prev-${day}`, day, outside: true });
  }
  for (let day = 1; day <= days; day++) {
    cells.push({ key: `day-${day}`, day, people: bornOn(byDate, month, day, year) });
  }
  for (let day = 1; cells.length < rowsInMonth(month, year) * 7; day++) {
    cells.push({ key: `next-${day}`, day, outside: true });
  }
  return cells;
}

const prefetchArtwork = (character) => prefetchImage(latestYear(character)?.artSrc);

export default function Calendar({ characters, byDate, month, onChangeMonth, elements, onSelect, today }) {
  const year = today.getFullYear();
  const gridRef = useRef(null);
  const fitRef = useRef(null);
  // 宽屏时由脚本定三样：托盘的高度、里面头像的大小、格子里文字和留白的放大比例（--k）；窄屏为空，用样式里的默认值
  const [fit, setFit] = useState(null);
  // 格子里实际显示的月份，以及它是不是正在淡出
  const [shown, setShown] = useState({ month, leaving: false });
  const rows = rowsInMonth(shown.month, year);
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  // 换月份：旧格子先淡出一小会儿，新的再原地淡入。面板、表头和右栏都不动。
  useEffect(() => {
    if (month === shown.month) {
      if (shown.leaving) setShown({ month, leaving: false });
      return undefined;
    }
    if (reduceMotion) {
      setShown({ month, leaving: false });
      return undefined;
    }
    setShown({ month: shown.month, leaving: true });
    const timer = setTimeout(() => setShown({ month, leaving: false }), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [month]);

  // 宽屏时定两件事：托盘的高度，和里面头像的大小。
  // 可用的高度从整页的版式里量（月历和右栏这一行的高度，减去托盘上下的固定部分），不从托盘自己身上量，
  // 这样托盘的高度定了之后不会反过来影响下一次的测量。
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const board = grid.closest('.board');
    const page = grid.closest('.page');
    const fit = () => {
      if (!window.matchMedia(SHELL_QUERY).matches) {
        setFit(null);
        return;
      }
      const tray = getComputedStyle(grid);
      const cells = grid.firstElementChild;
      const cellsStyle = getComputedStyle(cells);
      const padY = parseFloat(tray.paddingTop) + parseFloat(tray.paddingBottom);
      const rowGap = parseFloat(cellsStyle.rowGap) || 0;
      const columnGap = parseFloat(cellsStyle.columnGap) || 0;
      // 一格的宽度，用不含滚动条的宽度算
      const cellWidth = (grid.clientWidth - parseFloat(tray.paddingLeft) - parseFloat(tray.paddingRight) - columnGap * 6) / 7;
      // 格子里的东西按格宽放大，比例写在样式变量 --k 里，这里的留白跟着同一个比例
      const scale = Math.min(SCALE_MAX, Math.max(1, cellWidth / REF_CELL_WIDTH));
      const reserve = SPRITE_RESERVE * scale;
      // 头像最大能到多大：单人不超格宽的一个比例，两人并排也放得下
      const widest = Math.min(cellWidth * SPRITE_OF_CELL, (cellWidth - 16 * scale) / PAIR_SPAN);
      // 一行最高到“最大的头像加留白再多一点”，也不超过格宽的一个倍数；托盘最高到按五行算出来的高度
      const rowMax = Math.min(cellWidth * ROW_RATIO, widest + reserve + 12 * scale);
      const tallest = rowMax * BASE_ROWS + rowGap * (BASE_ROWS - 1) + padY;
      const pageStyle = getComputedStyle(page);
      // 月历和右栏这一行能用的高度：整页的高度减去上面一行标题、行间距和上下内边距
      const rowHeight =
        page.clientHeight -
        page.firstElementChild.offsetHeight -
        (parseFloat(pageStyle.rowGap) || 0) -
        parseFloat(pageStyle.paddingTop) -
        parseFloat(pageStyle.paddingBottom);
      // 托盘上下固定要占的高度。上面一段（内外边距、表头、星期）量托盘顶边到外框顶边的距离；
      // 下面一段只有内外边距，直接取样式里的值。不能量外框底边：窗口变矮时旧的高托盘会溢出被压小的外框，那样量出来的数是错的
      const frameStyle = getComputedStyle(board);
      const panelStyle = getComputedStyle(grid.parentElement);
      const chrome =
        grid.getBoundingClientRect().top -
        board.getBoundingClientRect().top +
        (parseFloat(frameStyle.paddingBottom) || 0) +
        (parseFloat(panelStyle.paddingBottom) || 0);
      const height = Math.max(0, Math.min(rowHeight - chrome, tallest));
      const row = (height - padY - rowGap * (rowsRef.current - 1)) / rowsRef.current;
      const sprite = Math.max(SPRITE_MIN, Math.min(widest, Math.floor(row - reserve)));
      const k = Math.round(scale * 1000) / 1000;
      setFit((prev) => (prev && prev.sprite === sprite && prev.height === height && prev.k === k ? prev : { sprite, height, k }));
    };
    fitRef.current = fit;
    fit();
    const observer = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
    observer?.observe(page);
    observer?.observe(board);
    window.addEventListener('resize', fit);
    return () => {
      fitRef.current = null;
      observer?.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);

  // 五行的月份换成六行的（或反过来），托盘的高度不变但每行变了，重新定一次头像大小
  useLayoutEffect(() => {
    fitRef.current?.();
  }, [rows]);

  const counts = useMemo(() => MONTH_NAME.map((_, index) => monthCount(characters, index + 1)), [characters]);
  const cells = useMemo(() => monthCells(byDate, shown.month, year), [byDate, shown.month, year]);
  const filtering = elements.size > 0;
  const total = cells.reduce((n, cell) => n + (cell.people?.length ?? 0), 0);
  const shownCount = cells.reduce((n, cell) => n + (cell.people?.filter((c) => passes(c, elements)).length ?? 0), 0);

  const boardClass = ['board', 'frame'];
  if (fit) boardClass.push('is-fit');
  if (filtering) boardClass.push('is-filtering');

  return (
    <section
      className={boardClass.join(' ')}
      aria-labelledby="board-title"
      style={fit ? { '--cell-sprite': `${fit.sprite}px`, '--tray-h': `${fit.height}px`, '--k': fit.k } : undefined}
    >
      <h2 className="sr-only" id="board-title">
        生日月历
      </h2>
      <Corners />
      <div className="panel">
        <div className="board-head">
          <MonthPicker month={month} today={today} counts={counts} onChange={onChangeMonth} />
          {/* 人数至少占两位数的宽度：从“11 位”换到“9 位”时，月份按钮和箭头的位置不变 */}
          <span className="count">
            {filtering ? (
              <>
                <b className="num">{shownCount}</b> 位符合<span className="of">共 {total} 位</span>
              </>
            ) : (
              <>
                <span className="num">{total}</span> 位角色
              </>
            )}
          </span>
        </div>
        <div className="weekdays" aria-hidden="true">
          {WEEKDAY_SHORT.map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <div className="grid" ref={gridRef}>
          {/* 每个月份是一组新挂载的格子，进场动画靠这一点触发 */}
          <div className="cells" key={shown.month} data-leaving={shown.leaving ? 'true' : 'false'}>
            {cells.map((cell) => (
              <DayCell key={cell.key} cell={cell} month={shown.month} today={today} elements={elements} onSelect={onSelect} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function DayCell({ cell, month, today, elements, onSelect }) {
  if (cell.outside) {
    return (
      <div className="day is-outside" aria-hidden="true">
        <span className="day-num">{cell.day}</span>
      </div>
    );
  }

  const weekday = new Date(today.getFullYear(), month - 1, cell.day).getDay();
  const isToday = month === today.getMonth() + 1 && cell.day === today.getDate();
  const className = ['day'];
  if (weekday === 0 || weekday === 6) className.push('is-weekend');
  if (isToday) className.push('is-today');

  return (
    <div className={className.join(' ')} role="group" aria-label={`${month} 月 ${cell.day} 日${isToday ? '（今天）' : ''}`}>
      <span className="day-num">{cell.day}</span>
      {isToday && <span className="today-tag">今天</span>}
      {cell.people.length > 0 && (
        <>
          <div className="stack">
            {cell.people.map((character) => (
              <CharacterChip
                key={character.name}
                character={character}
                month={month}
                day={cell.day}
                today={today}
                elements={elements}
                onSelect={onSelect}
              />
            ))}
          </div>
          <div className="names">
            {cell.people.map((character) => (
              <span key={character.name} style={{ '--name-tint': ELEMENT_TINT[character.element] || 'var(--text)' }}>
                {character.name}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** 格子里的一个角色：头像底下有一圈元素色的光。被筛掉的角色只作陪衬，不可点也不进 Tab 顺序。 */
function CharacterChip({ character, month, day, today, elements, onSelect }) {
  const match = passes(character, elements);
  // 平年把 2 月 29 日出生的角色标在 28 日，读给屏幕时说清楚
  const shifted = character.birthday === '02-29' && month === 2 && day === 28 && !isLeap(today.getFullYear());
  const label = shifted ? '生日 2 月 29 日，平年标在 2 月 28 日' : `${MONTH_NAME[month - 1]}${day} 日生日`;

  return (
    <button
      type="button"
      className={`chips${match ? ' is-match' : ''}`}
      disabled={!match}
      title={character.name}
      aria-label={`${character.name}，${label}`}
      style={{ '--el': ELEMENT_COLOR[character.element] || '#5865f2' }}
      onClick={() => onSelect(character.name)}
      onPointerEnter={() => prefetchArtwork(character)}
      onFocus={() => prefetchArtwork(character)}
    >
      <CharacterSprite character={character} />
    </button>
  );
}
