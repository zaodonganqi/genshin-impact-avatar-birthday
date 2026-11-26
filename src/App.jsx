import { useLayoutEffect, useMemo, useState } from 'react';
import Calendar from './components/Calendar.jsx';
import DetailDialog from './components/DetailDialog.jsx';
import Sky from './components/Sky.jsx';
import TodayCard from './components/TodayCard.jsx';
import TopBar from './components/TopBar.jsx';
import UpcomingList from './components/UpcomingList.jsx';
import { MONTH_COLOR } from './constants.js';
import { indexByBirthday } from './dates.js';
import { usePreloadSprites } from './motion.js';
import './App.css';

export default function App({ data }) {
  // “今天”整个页面只取一次，切换月份、筛选时都不变
  const today = useMemo(() => new Date(), []);
  const characters = data.characters;
  const byDate = useMemo(() => indexByBirthday(characters), [characters]);
  const byName = useMemo(() => new Map(characters.map((c) => [c.name, c])), [characters]);
  const tallies = useMemo(
    () =>
      characters.reduce(
        (sum, c) => {
          for (const y of c.years) {
            if (y.art) sum.art++;
            if (y.mail) sum.mail++;
          }
          return sum;
        },
        { art: 0, mail: 0 },
      ),
    [characters],
  );

  const [month, setMonth] = useState(today.getMonth() + 1);
  const [elements, setElements] = useState(() => new Set());
  // 正在看详情的角色名；为空表示弹窗关着
  const [selected, setSelected] = useState(null);

  // 当月的点缀色：月份按钮的菱形、周末格子的淡染、表头的分隔线都用它
  useLayoutEffect(() => {
    document.documentElement.style.setProperty('--month', MONTH_COLOR[month]);
  }, [month]);

  // 闲下来以后把其他月份的头像也取回来，切月份时就是现成的
  usePreloadSprites(characters, month);

  const toggleElement = (name) =>
    setElements((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <>
      <Sky />
      <div className="page">
        <TopBar characters={characters} tallies={tallies} elements={elements} onToggleElement={toggleElement} />
        <div className="layout">
          <Calendar
            characters={characters}
            byDate={byDate}
            month={month}
            onChangeMonth={setMonth}
            elements={elements}
            onSelect={setSelected}
            today={today}
          />
          <aside className="side">
            <TodayCard characters={characters} byDate={byDate} elements={elements} today={today} onSelect={setSelected} />
            <UpcomingList characters={characters} elements={elements} today={today} onSelect={setSelected} />
            <p className="credit">
              生日日期与邮件中文整理自 BWIKI，贺图与配文来自米游社官方账号，Q 版头像是游戏内的聊天表情。仅供个人学习使用，素材版权归米哈游所有。
            </p>
          </aside>
        </div>
      </div>
      <DetailDialog character={selected ? byName.get(selected) : null} today={today} onClose={() => setSelected(null)} />
    </>
  );
}
