import { useEffect, useRef, useState } from 'react';
import { MONTH_COLOR, MONTH_NAME } from '../constants.js';
import { monthCount } from '../dates.js';
import Gem from './Gem.jsx';
import './MonthPicker.css';

/** 方向键在十二格里移动，首尾相接；上下一次跨一行。Home、End 跳到一月、十二月。 */
const KEY_STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };

/**
 * 月份选择：一个按钮，点开是十二个月的格子，每格写着当月有几位角色过生日。
 * 两侧的圆按钮是上一个月、下一个月。
 */
export default function MonthPicker({ month, today, counts, onChange }) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const thisMonth = today.getMonth() + 1;
  const year = today.getFullYear();

  const close = (returnFocus) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  // 打开时把焦点放到当前月；点了弹层外面就收起
  useEffect(() => {
    if (!open) return;
    popoverRef.current?.querySelector(`[data-month="${month}"]`)?.focus();
    const onPointerDown = (e) => {
      if (!pickerRef.current.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [open, month]);

  const step = (delta) => {
    close(false);
    onChange(((month - 1 + delta + 12) % 12) + 1);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    const tile = e.target.closest('.tile');
    if (!tile) return;
    const tiles = [...tile.parentElement.children];
    const target =
      e.key === 'Home' ? tiles[0] : e.key === 'End' ? tiles[tiles.length - 1] : tiles[(tiles.indexOf(tile) + KEY_STEPS[e.key] + tiles.length) % tiles.length];
    if (!target) return;
    e.preventDefault();
    target.focus();
  };

  return (
    <div className={`picker${open ? ' is-open' : ''}`} ref={pickerRef} onKeyDown={onKeyDown}>
      <button type="button" className="icon-btn" aria-label="上一个月" onClick={() => step(-1)}>
        <svg aria-hidden="true">
          <use href="#i-arrow-l" />
        </svg>
      </button>
      <button
        ref={triggerRef}
        type="button"
        className="trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <Gem />
        {/* 槽位的宽度由一段看不见的“十二月”定：换月份时按钮不会忽宽忽窄，旁边的箭头和人数也就不会跳 */}
        <span className="month-slot">
          <span className="month-sizer" aria-hidden="true">
            {year} 年 {MONTH_NAME[MONTH_NAME.length - 1]}
          </span>
          {/* 月份文字每次换月都是新的一段，进来时原地淡入 */}
          <span key={month} className="month-label">
            {year} 年 {MONTH_NAME[month - 1]}
          </span>
        </span>
        {/* 不在本月时标签看不见但占着位置，按钮的宽度不随它变 */}
        <span className={`now-tag${month === thisMonth ? '' : ' is-off'}`} aria-hidden={month !== thisMonth}>
          本月
        </span>
        <svg className="chev" aria-hidden="true">
          <use href="#i-chevron" />
        </svg>
      </button>
      <button type="button" className="icon-btn" aria-label="下一个月" onClick={() => step(1)}>
        <svg aria-hidden="true">
          <use href="#i-arrow-r" />
        </svg>
      </button>
      <div
        className="popover"
        role="dialog"
        aria-label="选择月份"
        inert={!open}
        ref={popoverRef}
        onBlur={(e) => {
          // 焦点离开弹层就收起它。React 的 onBlur 在元素或它里面的任何东西失焦时都会触发，
          // 所以要看清楚焦点是不是还在弹层里面。
          if (!e.currentTarget.contains(e.relatedTarget)) close(false);
        }}
      >
        <div className="tiles">
          {MONTH_NAME.map((name, index) => {
            const value = index + 1;
            return (
              <button
                key={name}
                type="button"
                data-month={value}
                className={`tile${value === thisMonth ? ' is-now' : ''}`}
                style={{ '--month-dot': MONTH_COLOR[value] }}
                aria-pressed={value === month}
                aria-label={`${name}，${counts[index]} 位角色过生日${value === thisMonth ? '，本月' : ''}`}
                onClick={() => {
                  close(true);
                  onChange(value);
                }}
              >
                <span className="tile-month">{value} 月</span>
                <span className="tile-note">{counts[index]} 位</span>
              </button>
            );
          })}
        </div>
        {month !== thisMonth && (
          <button
            type="button"
            className="pill back"
            onClick={() => {
              close(true);
              onChange(thisMonth);
            }}
          >
            回到本月
          </button>
        )}
      </div>
    </div>
  );
}
