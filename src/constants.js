// 每个月的点缀色取自 BWIKI 生日日历
export const MONTH_COLOR = {
  1: '#8fe0e6', 2: '#86c4ee', 3: '#c0aee6', 4: '#f5b6ea', 5: '#f7908e', 6: '#ffb1b1',
  7: '#ffbd8f', 8: '#ffd08f', 9: '#f6cc55', 10: '#c6ea8e', 11: '#b3d9aa', 12: '#cfcfcf',
};

// 元素色：COLOR 用在头像底下的光和筛选菱形上，TINT 用在名字上
export const ELEMENT_COLOR = { 火: '#ff7a45', 水: '#4cc2ff', 风: '#33d8c0', 雷: '#c39bff', 冰: '#9be0ff', 岩: '#ffcf5c', 草: '#a6e84a' };
export const ELEMENT_TINT = { 火: '#ffb08a', 水: '#86c9ff', 风: '#7fe3d9', 雷: '#c9a6ff', 冰: '#a8e4ff', 岩: '#ffd98a', 草: '#a9e58a' };
export const ELEMENTS = ['火', '水', '风', '雷', '冰', '岩', '草'];

export const MONTH_NAME = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
export const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const WEEKDAY_SHORT = ['日', '一', '二', '三', '四', '五', '六'];

// 不窄于这个宽度时整页固定为一屏。样式里各处的断点用的是同一个数，改时要一起改。
export const SHELL_QUERY = '(min-width: 1180px)';
