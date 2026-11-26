// 日期与生日的计算，全是纯函数：需要的“今天”“所选元素”都由参数传入。
export const isLeap = (y) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);

const pad = (n) => String(n).padStart(2, '0');
export const dateKey = (month, day) => `${pad(month)}-${pad(day)}`;

/** 角色列表按生日（“月-日”）归组 */
export function indexByBirthday(characters) {
  const byDate = new Map();
  for (const c of characters) {
    if (!byDate.has(c.birthday)) byDate.set(c.birthday, []);
    byDate.get(c.birthday).push(c);
  }
  return byDate;
}

/** 角色在某一年的生日；2 月 29 日出生的在平年过 2 月 28 日 */
export function birthdayDate(character, year) {
  const [month, day] = character.birthday.split('-').map(Number);
  return new Date(year, month - 1, month === 2 && day === 29 && !isLeap(year) ? 28 : day);
}

/** 某一年这一天过生日的角色；平年的 2 月 28 日连同 2 月 29 日出生的一起 */
export function bornOn(byDate, month, day, year) {
  const list = [...(byDate.get(dateKey(month, day)) || [])];
  if (month === 2 && day === 28 && !isLeap(year)) list.push(...(byDate.get('02-29') || []));
  return list;
}

/** 没选元素时全部通过；选了就只留所选元素的角色 */
export const passes = (character, elements) => !elements.size || elements.has(character.element);

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysUntil = (date, today) => Math.round((startOfDay(date) - startOfDay(today)) / 86400000);

/** 还没到的生日，按还有几天分组，由近到远 */
export function upcomingGroups(characters, elements, today, limit) {
  const year = today.getFullYear();
  const groups = new Map();
  for (const c of characters) {
    if (!passes(c, elements)) continue;
    let date = birthdayDate(c, year);
    if (date < startOfDay(today)) date = birthdayDate(c, year + 1);
    const days = daysUntil(date, today);
    if (days <= 0) continue;
    if (!groups.has(days)) groups.set(days, { days, date, items: [] });
    groups.get(days).items.push(c);
  }
  const byBirthday = (a, b) => a.birthday.localeCompare(b.birthday) || a.name.localeCompare(b.name, 'zh');
  return [...groups.values()]
    .map((group) => ({ ...group, items: [...group.items].sort(byBirthday) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, limit);
}

export const monthCount = (characters, month) => characters.reduce((n, c) => n + (Number(c.birthday.slice(0, 2)) === month ? 1 : 0), 0);

/** 有贺图或邮件的最近一年 */
export const latestYear = (character) => [...character.years].reverse().find((y) => y.art || y.mail) || null;

export const rarityText = (character) => (character.rarity ? character.rarity.replace('星', ' 星') : '');

/** Date → 2020-09-15 */
export const isoDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** 2020-09-15 → 2020 年 9 月 15 日 */
export function chineseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}
