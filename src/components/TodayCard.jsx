import { bornOn, latestYear, passes, rarityText, upcomingGroups } from '../dates.js';
import { prefetchImage } from '../prefetch.js';
import CharacterSprite from './CharacterSprite.jsx';
import Corners from './Corners.jsx';
import Gem from './Gem.jsx';
import './TodayCard.css';

/** 今日生日：只放头像、名字、日期和入口，贺图配文进详情里看整段 */
export default function TodayCard({ characters, byDate, elements, today, onSelect }) {
  const bornToday = bornOn(byDate, today.getMonth() + 1, today.getDate(), today.getFullYear());
  const list = bornToday.filter((c) => passes(c, elements));

  return (
    <section className="frame" aria-labelledby="today-title">
      <Corners />
      <div className="panel">
        <h2 id="today-title">
          <Gem color="var(--mint)" />
          今日生日
        </h2>
        {list.length > 0 ? (
          list.map((c) => <Hero key={c.name} character={c} today={today} onSelect={onSelect} />)
        ) : (
          <EmptyToday filteredOut={bornToday.length > 0} characters={characters} elements={elements} today={today} onSelect={onSelect} />
        )}
      </div>
    </section>
  );
}

function Hero({ character, today, onSelect }) {
  // 日期、元素、星级各是一项，窄了就整项换行
  const facts = [`${today.getMonth() + 1} 月 ${today.getDate()} 日`, character.element ? `${character.element}元素` : '', rarityText(character)];

  return (
    <div className="today-hero">
      <span className="halo">
        <CharacterSprite character={character} />
      </span>
      <div className="today-text">
        <p className="who">{character.name}</p>
        <p className="when">
          {facts.filter(Boolean).map((fact) => (
            <span key={fact} className="part">
              {fact}
            </span>
          ))}
        </p>
      </div>
      <button
        type="button"
        className="plaque"
        onClick={() => onSelect(character.name)}
        onPointerEnter={() => prefetchImage(latestYear(character)?.artSrc)}
        onFocus={() => prefetchImage(latestYear(character)?.artSrc)}
      >
        <Gem />
        贺图与邮件
      </button>
    </div>
  );
}

/** 今天没人过生日，或者今天过生日的角色被筛掉了：说清楚原因，并指向最近的一个 */
function EmptyToday({ filteredOut, characters, elements, today, onSelect }) {
  const group = upcomingGroups(characters, elements, today, 1)[0];
  const next = group?.items[0];

  return (
    <div className="today-empty">
      <p>{filteredOut ? '今天过生日的角色不属于所选元素。' : '今天没有角色过生日。'}</p>
      {next && (
        <>
          <p>
            最近过生日的是<strong>{next.name}</strong>，{group.days} 天后的 {group.date.getMonth() + 1} 月 {group.date.getDate()} 日。
          </p>
          <button type="button" className="pill" onClick={() => onSelect(next.name)}>
            查看{next.name}
          </button>
        </>
      )}
    </div>
  );
}
