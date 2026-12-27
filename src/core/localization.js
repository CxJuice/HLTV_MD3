import { language, watchLanguage } from './language.js';
import { labels } from './zh-cn.js';
import { chineseRegion } from '../data/regions.js';
import { forecastChinese } from '../components/hltv/ranking/forecast-zh.js';

const lookup = new Map(Object.entries(labels).map(([key, value]) => [key.toLowerCase(), value]));
const names = {
  match: '场比赛', result: '条赛果', event: '项赛事', player: '名选手', team: '支战队',
  map: '张地图', round: '个回合', row: ' 行', story: '篇新闻', photo: '张照片', comment: '条评论',
  reply: '条回复', point: '分', year: '年', month: '个月', week: '周', day: '天',
  hour: '小时', minute: '分钟', second: '秒', viewer: '名观众', stream: '个直播',
  discussion: '条讨论', 'latest move': '条转会', 'recent match': '场近期比赛', 'starred match': '场星级比赛'
};
const isMonth = text => /^\d{1,2}月$/.test(lookup.get(text.toLowerCase()));

// Repeated badges and counters share a result. Keep the cache small and
// independent of the DOM so old pages can be collected after navigation.
const shortLabels = new Map();
const hasLetters = /[a-z]/i;
const label = value => lookup.get(value.toLowerCase());
export function chineseLabel(raw) {
  if (!hasLetters.test(raw)) return raw;
  const cached = shortLabels.get(raw);
  if (cached !== undefined) return cached;
  const trimmed = raw.trim();
  const text = trimmed.replace(/\s+/g, ' ');
  if (text.length > 250) return raw;
  const translated = translateLabel(text);
  const output = translated && trimmed !== raw ? raw.replace(trimmed, () => translated) : translated || raw;
  if (raw.length <= 64) {
    if (shortLabels.size >= 512) shortLabels.clear();
    shortLabels.set(raw, output);
  }
  return output;
}

// Only match complete interface strings. Never replace a word inside a name.
function translateLabel(text) {
  const count = text.match(/^Showing ([\d,]+) of ([\d,]+) rows$/i);
  if (count) return '已显示 ' + count[1] + ' 行，共 ' + count[2] + ' 行';
  const streams = text.match(/^Show all ([\d,]+) streams$/i);
  if (streams) return '显示全部 ' + streams[1] + ' 个直播';
  const episodes = text.match(/^Show more episodes \(([\d,]+)\)$/i);
  if (episodes) return '显示更多节目（剩余 ' + episodes[1] + ' 期）';
  const transfers = text.match(/^([\d,]+) transfers on this page$/i);
  if (transfers) return '本页共 ' + transfers[1] + ' 条转会记录';
  let result = label(text);
  let m;
  if (!result) {
    if ((m = text.match(/^(Lineup statistics|Team stats) · (.+)$/i))) {
      result = (/^Lineup/i.test(m[1]) ? '阵容统计' : '战队统计') + ' · ' + (label(m[2]) || m[2]);
    } else if ((m = text.match(/^max ([\d,]+)$/i))) {
      result = '最多 ' + m[1];
    } else if ((m = text.match(/^([\d,]+) players? with fewer than (\d+) rounds? in this selection (?:is|are) hidden$/i))) {
      result = '已隐藏在当前条件下不足 ' + m[2] + ' 回合的 ' + m[1] + ' 名选手';
    } else if ((m = text.match(/^([0-5]) kills?$/i))) {
      result = m[1] + ' 次击杀';
    } else if ((m = text.match(/^(.+): too few maps under this filter$/))) {
      result = m[1] + ' 在当前筛选条件下的地图数不足';
    } else if ((m = text.match(/^Based on ([\d,]+) maps?$/i))) {
      result = '基于 ' + m[1] + ' 张地图';
    } else if ((m = text.match(/^1 on ([1-5])( clutches)?$/i))) {
      result = '1 对 ' + m[1] + (m[2] ? ' 残局' : '');
    } else if ((m = text.match(/^Map stats for (.+)$/i))) {
      result = m[1] + ' 地图数据';
    } else if ((m = text.match(/^Heatmap based on ([\d,]+) kills?\.?$/i))) {
      result = '热力图基于 ' + m[1] + ' 次击杀';
    } else if ((m = text.match(/^(.+?)(:|…|\.{3}| \([\d,]+\)| [·•] [\d,]+)$/))) {
      const base = label(m[1]);
      if (base) result = base + (m[2] === ':' ? '：' : m[2]);
    } else if ((m = text.match(/^(\d+) results? selected\.$/))) {
      result = '已确定 ' + m[1] + ' 场赛果';
    } else if ((m = text.match(/^(Win|Loss) → (\d+:\d+)$/))) {
      result = label(m[1]) + ' → ' + m[2];
    } else if ((m = text.match(/^(\d+:\d+) · (Advance|Eliminated)$/))) {
      result = m[1] + ' · ' + label(m[2]);
    } else if ((m = text.match(/^vs top (\d+) opponents$/i))) {
      result = '对阵前 ' + m[1] + ' 名';
    } else if ((m = text.match(/^(\d{1,2}) ([A-Za-z]{3,4}) – (\d{1,2}) ([A-Za-z]{3,4}) (\d{4})$/)) &&
        isMonth(m[2].slice(0, 3)) && isMonth(m[4].slice(0, 3))) {
      result = m[5] + '年' + label(m[2].slice(0, 3)) + m[1] + '日 – ' + label(m[4].slice(0, 3)) + m[3] + '日';
    } else if ((m = text.match(/^Starts in (\d+)d (\d+)h (\d+)m$/))) {
      result = '距开赛 ' + m[1] + ' 天 ' + m[2] + ' 小时 ' + m[3] + ' 分';
    } else if ((m = text.match(/^Show all (\d+) matches$/))) {
      result = '查看全部 ' + m[1] + ' 场比赛';
    } else if ((m = text.match(/^(\d+) W · (\d+) L$/))) {
      result = m[1] + ' 胜 · ' + m[2] + ' 负';
    } else if ((m = text.match(/^Watch on (.+) ↗$/))) {
      result = '前往 ' + m[1] + ' 观看 ↗';
    } else if ((m = text.match(/^([\d,]+) possibilit(?:y|ies)$/i))) {
      result = m[1] + ' 次机会';
    } else if ((m = text.match(/^(\d{4}) rankings$/i))) {
      result = m[1] + ' 年排名';
    } else if ((m = text.match(/^(?:(\d+) of )?(\d+) event points?$/i))) {
      result = (m[1] ? m[1] + ' / ' : '') + m[2] + ' 个事件点';
    } else if ((m = text.match(/^([\d,]+) ((?:latest |recent |starred )?[a-z]+)( ago)?$/i))) {
      const unit = m[2].toLowerCase().replace(/ies$/, 'y').replace(/matches$/, 'match').replace(/s$/, '');
      if (Object.hasOwn(names, unit)) result = m[1] + names[unit] + (m[3] ? '前' : '');
    } else if ((m = text.match(/^(\d+) live, (\d+) upcoming, (\d+) just finished$/i))) {
      result = '进行中 ' + m[1] + '，即将开始 ' + m[2] + '，刚刚结束 ' + m[3];
    } else if ((m = text.match(/^(\d+)(?:st|nd|rd|th)$/))) {
      result = '第' + m[1] + '名';
    } else if ((m = text.match(/^\((\d+) maps?\)$/i))) {
      result = '（' + m[1] + ' 张地图）';
    } else if ((m = text.match(/^Show (\d+) more$/))) {
      result = '再显示 ' + m[1] + ' 条';
    } else if ((m = text.match(/^(\d+) of (\d+) rows$/))) {
      result = m[1] + ' / ' + m[2] + ' 行';
    } else if ((m = text.match(/^(\d+) of (\d+) comments$/))) {
      result = '已显示 ' + m[1] + ' / ' + m[2] + ' 条评论';
    } else if ((m = text.match(/^(\d+) shown · (\d+) of (\d+) loaded$/))) {
      result = '显示 ' + m[1] + ' 条 · 已加载 ' + m[2] + ' / ' + m[3] + ' 条';
    } else if ((m = text.match(/^(Show|Hide) (\d+) repl(?:y|ies)$/i))) {
      result = label(m[1]) + ' ' + m[2] + ' 条回复';
    } else if ((m = text.match(/^won with ([\d.]+%) of the votes$/i))) {
      result = '以 ' + m[1] + ' 的得票率胜出';
    } else if ((m = text.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) - (\d{4})-(\d{2})-(\d{2})$/i))) {
      result = m[2] + '年' + Number(m[3]) + '月' + Number(m[4]) + '日 ' + label(m[1]);
    } else if ((m = text.match(/^Matches for you · (.+)$/i))) {
      result = '推荐比赛 · ' + m[1];
    } else if ((m = text.match(/^Group ([A-H]) (Winners' Match|Elimination Match|Decider Match)$/i))) {
      result = m[1].toUpperCase() + ' 组' + label(m[2]);
    } else if ((m = text.match(/^(?:(Upper Bracket|Lower Bracket) )?(Opening Round|Quarter-final|Semi-final|Final|Round of (\d+)|Round (\d+))(?: #(\d+))?$/i)) && (m[1] || m[5])) {
      const round = m[3] ? m[3] + ' 强赛' : m[4] ? '第 ' + m[4] + ' 轮' : label(m[2]);
      result = (m[1] ? label(m[1]) : '') + round + (m[5] ? ' · 第 ' + m[5] + ' 场' : '');
    } else if ((m = text.match(/^(Results|Matches) for ([A-Za-z]+) (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/)) && isMonth(m[2])) {
      result = (m[4] ? m[4] + '年' : '') + label(m[2]) + Number(m[3]) + '日' + label(m[1]);
    } else if ((m = text.match(/^([\d,]+ [-–] [\d,]+) of ([\d,]+)$/))) {
      result = m[1] + '，共 ' + m[2] + ' 条';
    } else if ((m = text.match(/^\(Past (\d+) months? [•·] (\d+) maps?\)$/i))) {
      result = '（近 ' + m[1] + ' 个月 · ' + m[2] + ' 张地图）';
    } else if ((m = text.match(/^Complete statistics for (.+)$/))) {
      result = m[1] + ' 的完整数据';
    } else if ((m = text.match(/^(.+)'s inventory$/))) {
      result = m[1] + ' 的库存';
    } else if ((m = text.match(/^Team photos of (.+)$/))) {
      result = m[1] + ' 战队照片';
    } else if ((m = text.match(/^All photos of players for (.+)$/))) {
      result = m[1] + ' 选手的全部照片';
    } else if ((m = text.match(/^Best of ([135]) \((LAN|Online)\)(.*)$/i))) {
      const stage = m[3].replace(/^\s*\*\s*/, '');
      result = label('Best of ' + m[1]) + '（' + label(m[2]) + '）' + (stage ? ' · ' + chineseLabel(stage) : '');
    } else if ((m = text.match(/^Group ([A-H]) (lower|upper) bracket round (\d+)$/i))) {
      result = m[1] + ' 组' + label(m[2] + ' bracket') + '第 ' + m[3] + ' 轮';
    } else if ((m = text.match(/^(.+) starts · (\d+%)$/i))) {
      result = m[1] + ' 先手 · ' + m[2];
    } else if ((m = text.match(/^(.+) (removes|picks|removed|picked) ([\w-]+)$/i))) {
      result = m[1] + (/^pick/i.test(m[2]) ? ' 选择 ' : ' 禁用 ') + m[3];
    } else if ((m = text.match(/^([\w-]+) (?:is |was )?left over$/i))) {
      result = m[1] + ' 留作决胜图';
    } else if ((m = text.match(/^(.+) played in (\d+%) of simulations$/i))) {
      result = '有 ' + m[2] + ' 的模拟结果为 ' + m[1].replace(/, | and /g, '、');
    } else if ((m = text.match(/^Stage (\d+) (group [A-H] .+ match)$/i))) {
      result = '第 ' + m[1] + ' 阶段 · ' + chineseLabel(m[2]);
    } else if ((m = text.match(/^Account · (.+?)( · Unread)?$/))) {
      result = '账号 · ' + m[1] + (m[2] ? ' · 未读' : '');
    } else if ((m = text.match(/^(Round|Map|Day|Page|Stage|Group|Season) #?(\d+|[A-H])$/i))) {
      const unit = { round:'回合', map:'张地图', day:'天', page:'页', stage:'阶段', group:'组', season:'赛季' }[m[1].toLowerCase()];
      result = (/^\d/.test(m[2]) ? '第' : '') + m[2] + unit;
    } else if ((m = text.match(/^([A-Za-z]+) (\d{4})$/)) && isMonth(m[1])) {
      result = m[2] + '年' + label(m[1]);
    } else if ((m = text.match(/^(\d{1,2})(?:st|nd|rd|th)? (?:of )?([A-Za-z]+)(?: (\d{4}))?( · \d{1,2}:\d{2})?$/)) && isMonth(m[2])) {
      result = (m[3] ? m[3] + '年' : '') + label(m[2]) + Number(m[1]) + '日' + (m[4] || '');
    } else if ((m = text.match(/^([a-z]+) (\d{1,2})(?:st|nd|rd|th)?(?: – ([a-z]+) (\d{1,2})(?:st|nd|rd|th)?)?$/i)) && isMonth(m[1]) && (!m[3] || isMonth(m[3]))) {
      result = label(m[1]) + Number(m[2]) + '日' + (m[3] ? ' – ' + label(m[3]) + Number(m[4]) + '日' : '');
    } else if ((m = text.match(/^(.+) overview$/i)) && label(m[1])) {
      result = label(m[1]) + '概览';
    } else if ((m = text.match(/^Picks for (.+)$/))) {
      result = m[1] + ' 的预测';
    } else if ((m = text.match(/^The (\d{4}) Player of the Year rankings$/))) {
      result = m[1] + ' 年度最佳选手排名';
    } else if ((m = text.match(/^Think you can do better than (.+)\?$/))) {
      result = '你能比 ' + m[1] + ' 猜得更准吗？';
    } else if ((m = text.match(/^PREDICT HLTV'S TOP 20 PLAYERS OF (\d{4}) AND WIN SKINS$/i))) {
      result = '预测 HLTV ' + m[1] + ' 年度前 20 选手，赢取皮肤';
    } else if ((m = text.match(/^HLTV: Top 20 (\d{4}) Prediction Contest Rules$/i))) {
      result = 'HLTV ' + m[1] + ' 年度前 20 选手预测活动规则';
    } else if ((m = text.match(/^(.+ of the Year) (\d{4})(?: - Community Voting| by (.+))$/i)) && label(m[1])) {
      result = m[2] + ' ' + label(m[1]) + ' · ' + (m[3] || '社区投票');
    }
  }
  return result;
}

const surfaces = '[data-hltv-md3-ui="true"],[id^="hltv-md3-"][id$="-root"],#hltv-md3-appbar,#hltv-md3-navigation-bar,#hltv-md3-back-to-top,#hltv-md3-navigation-loading,#hltv-md3-startup-cover';
const preserve = [
  '#hltv-md3-theme-settings', 'script', 'style', 'svg', 'code', 'pre', 'textarea',
  '[contenteditable]:not([contenteditable="false"])', '[translate="no"]:not([data-md3-interface])', 'option:not([value])',
  // Preserve the complete betting surface, including generic labels such as
  // "Analytics" and "Overview" that should still be translated elsewhere.
  '[data-md3-betting-page]', '[data-md3-betting]', '#hltv-md3-match-betting',
  '.md3m-event-name', '.md3m-analytics', '.match-analytics-btn', '.bc-betting-site', '.betting-section',
  '.betting-container', '.betting-odds', '.odds-container', '.odds-table', '.bonus-code-block',
  '.bettingCat', '.betCat', '[data-category="bettingCat"]', '[data-category="betCat"]',
  '[class^="live-odds-"]', '[class*=" live-odds-"]',
  '[href="#betting"]', '[href="#hltv-md3-match-betting"]',
  '[href*="/betting/" i]', '[href$="/betting" i]', '[href*="/betting?" i]', '[href*="/betting#" i]',
  '[href*="/casino-hub" i]', '[href$="/casino" i]', '[href*="/casino/" i]',
  '[href*="/odds/" i]', '[href$="/odds" i]', '[href*="/apostas" i]', '[href*="/forums/search?forum=betting" i]',
  '.md3-discussion-body', '.md3-discussion-author', '.md3-discussion-quote-text', '.md3-discussion-quote-author',
  '.md3-article-author', '.md3-article-summary', '.md3-article-body p:not(.md3a-related-story)',
  '.news-vote-option-name', '.prediction-footer li', '.leaderboard-row .player',
  '[class*="-nickname"]', '[class*="-username"]', '[class*="-player-name"]', '[class*="-team-name"]:not(.md3md-map-team-name)',
  '.stats-table td a[href^="/stats/players/"]', '.stats-table td a[href^="/stats/teams/"]',
  '.stats-table th.attribute-col', '.md3c-heat-player strong', '.md3c-heat-team > header h3',
  'a[href*="/player/"]:not(.md3n-player-card,.md3p-team-player-card,.md3ts-profile)', 'a[href*="/team/"]:not(.md3md-team,.stats-top-menu-item,.vrs-mover)', '#popupsettings .nav-popup-header a.right',
  '.md3p-title', '.md3p-real-name', '.md3p-team-player-identity', '.md3-account-name',
  '.md3n-player-name', '.md3-discussion-parent', '.forum-middle', '.authorAnchor'
].join(',');
const attributes = ['aria-label', 'data-aria-label', 'title', 'placeholder', 'label', 'aria-description', 'aria-valuetext'];
const hasLabels = attributes.map(attr => '[' + attr + ']').join(',');

// Static instructions in HLTV's prediction widget. Leave arbitrary prose,
// scoring data, prize names and the official rules intact.
function predictionCopy(text) {
  if (text.startsWith('Another year is almost done, and we are about to rank the 20 best players')) {
    return '年度盘点即将开始。HLTV 将评选出今年表现最出色的 20 位 CS 选手，你还有几周时间提交预测。';
  }
  if (text.startsWith('Pick your 20 players, put them in order,')) {
    return '选出 20 位选手并按名次排列。榜单将每天揭晓一位选手，看看你能猜中多少。第一名的人选，你心里应该已经有数了吧？';
  }
  if (text.startsWith('If there is a tie, we draw the winner at random.')) return '如有并列，将随机抽取获奖者。';
  if (text.startsWith('Think you have cracked our code? Share your list')) {
    return '对你的预测有信心？把榜单分享到社交平台并标记 HLTV。';
  }
  const deadline = text.match(/^You can create, edit and lock in your predictions until ([A-Za-z]+) (\d{1,2})(?:st|nd|rd|th)? (\d{4}) at (\d{1,2}:\d{2} [A-Z]+)\. After that the countdown/);
  if (deadline && isMonth(deadline[1])) {
    return '你可以在 ' + deadline[3] + '年' + lookup.get(deadline[1].toLowerCase()) + deadline[2] + '日 ' + deadline[4] + ' 前创建、修改并锁定预测。倒计时开始后将无法再修改。';
  }
  return null;
}
const originals = new WeakMap();
const ratingLabels = new Map([['Good', '优秀'], ['Okay', '一般'], ['Poor', '偏低'], ['Avg.', '平均']]);
const valveEventLabels = new Map([['Both', '全部赛事'], ['Ranked', '排名赛'], ['Unranked', '非排名赛']]);

// Track the actual source per node, including whitespace and casing. A live
// scoreboard or a React update can replace it between language switches.
function localize(node, key, value, enabled, write, forecast = false) {
  if (!value || typeof value !== 'string') return;
  let fields = originals.get(node);
  const last = fields?.get(key);
  if (enabled && last?.output === value) return;
  const source = last?.output === value ? last.source : value;
  let output = enabled ? chineseLabel(source) : source;
  if (enabled && key === 'text' && node.parentElement?.classList.contains('md3-country-name')) {
    output = chineseRegion(source);
  }
  if (enabled && key === 'text' && source.trim() === 'Score' && node.parentElement?.classList.contains('attribute-score-col')) {
    output = '能力分';
  }
  if (enabled && key === 'text' && source.trim() === 'Success' && node.parentElement?.classList.contains('flash-success')) {
    output = '每颗致盲人数';
  }
  if (enabled && key === 'text' && (source === 'Multi-kill' || source === 'Pistol') && node.parentElement?.closest('.stats-filter-chip')) {
    output = source === 'Pistol' ? '手枪局' : '多杀';
  }
  if (enabled && key === 'text' && source.trim() === 'Season' && node.parentElement?.closest('.stats-filter-chip:has([data-chip-value="Season"]), .maps-navigation, .statsMapPlayed')) {
    output = source;
  }
  if (enabled && key === 'label' && source.endsWith(' weapon') && node.classList.contains('md3c-select')) {
    output = source.slice(0, -7) + ' 的武器';
  }
  if (enabled && key === 'text' && (source === 'Op.' || source === 'duels') && node.parentElement?.classList.contains('pro-opDuels')) {
    output = source === 'Op.' ? '首杀' : '首死';
  }
  if (enabled && key === 'text' && source === 'on' && node.parentElement?.classList.contains('bombPlant')) output = ' 对 ';

  if (forecast && enabled && hasLetters.test(source)) {
    const copy = forecastChinese(source.trim());
    if (copy) output = source.replace(source.trim(), () => copy);
  }
  if (enabled && key === 'text' && /^Round \d+$/.test(source) && node.parentElement?.classList.contains('md3ed-swiss-round-title')) {
    output = '第' + source.slice(6) + '轮';
  }
  if (enabled && key === 'text' && ratingLabels.has(source.trim()) && node.parentElement?.closest('.player-summary-stat-box')) {
    output = source.replace(source.trim(), ratingLabels.get(source.trim()));
  }
  if (enabled && key === 'text' && source.trim() === 'Both' && node.parentElement?.closest('.stats-filter-chip:has([data-chip-value="CS2"]), .filter-column-content:has(> a[href*="csVersion=CS2"])')) {
    output = source.replace('Both', '全部版本');
  }
  if (enabled && key === 'text' && valveEventLabels.has(source.trim()) && node.parentElement?.closest('.md3so-valve')) {
    output = source.replace(source.trim(), valveEventLabels.get(source.trim()));
  }
  if (enabled && key === 'text' && /^\s*Top \d+\s*$/.test(source) && node.parentElement?.closest('.stats-filter-chip, #stats-sidebar')) {
    output = source.replace('Top ', '前 ');
  }
  if (enabled && key === 'text' && (source === 'Event' || source === 'Match type') && node.parentElement?.classList.contains('stats-filter-chip-label')) {
    output = source === 'Event' ? '赛事类型' : '比赛阶段';
  }
  if (enabled && key === 'text' && (source === 'From' || source === 'To') && node.parentElement?.closest('.stats-time-field')) {
    output = source === 'From' ? '开始日期' : '结束日期';
  }
  if (enabled && key === 'text' && /^\s*\d+ years?\s*$/.test(source) && node.parentElement?.classList.contains('player-summary-stat-box-left-player-age')) {
    output = source.replace(/ years?/, '岁');
  }
  if (enabled && key === 'text' && source.endsWith(' stats') && node.parentElement?.matches('.md3md-compare-links a')) {
    output = source.slice(0, -6) + ' 的数据';
  }
  if (enabled && source === 'Ranked' && key === 'text' && node.parentElement?.classList.contains('md3m-filter-section-title')) {
    output = '排名状态';
  }
  if (enabled && output === source && key === 'text' && source.length > 40 &&
      node.parentElement?.closest('.prediction-header-section p')) {
    const copy = predictionCopy(source.trim().replace(/\s+/g, ' '));
    if (copy) output = source.replace(source.trim(), () => copy);
  }
  if (output !== source) {
    if (!fields) originals.set(node, fields = new Map());
    fields.set(key, { source, output });
  } else fields?.delete(key);
  if (output !== value) write(output);
}

function translateAttribute(node, attr, enabled) {
  const value = node.getAttribute(attr);
  if (value) localize(node, attr, value, enabled, output => node.setAttribute(attr, output));
}

function translateNode(node, enabled, forecast = enabled && !!node.parentElement?.closest('.md3ve')) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (!enabled && !originals.has(node)) return;
    localize(node, 'text', node.data, enabled, value => { node.data = value; }, forecast);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.matches(preserve)) return;
  forecast ||= enabled && node.classList.contains('md3ve');
  if (forecast && node.classList.contains('vrs-team-details') && node.classList.contains('hidden')) return;
  if (enabled || originals.has(node)) {
    if (node.matches(hasLabels)) {
      for (const attr of attributes) translateAttribute(node, attr, enabled);
    }
    if (node.localName.startsWith('md-')) {
      for (const prop of ['label', 'placeholder', 'supportingText', 'displayText']) {
        if (!(prop in node) || node.hasAttribute(prop)) continue;
        localize(node, prop, node[prop], enabled, value => { node[prop] = value; });
      }
    }
  }
  for (let child = node.firstChild; child; child = child.nextSibling) translateNode(child, enabled, forecast);
}

// A newly inserted panel may also have dozens of descendants in the same
// mutation batch. Visit each subtree once, even across nested UI roots.
function translateRoots(scope, enabled) {
  for (const root of scope.querySelectorAll(surfaces)) {
    if (!root.parentElement?.closest(surfaces) && !root.closest(preserve)) translateNode(root, enabled);
  }
}

export function installLocalization() {
  let active;
  const observer = new MutationObserver(records => {
    const pending = new Set();
    const changed = new Map();
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE || (node.nodeType === Node.TEXT_NODE && hasLetters.test(node.data))) pending.add(node);
        }
      } else if (record.type === 'attributes' && record.attributeName !== 'data-hltv-md3-ui') {
        const node = record.target;
        const attr = record.attributeName;
        const value = node.getAttribute(attr);
        const fields = originals.get(node);
        if (fields?.get(attr)?.output === value) continue;
        if (!value || !hasLetters.test(value)) {
          fields?.delete(attr);
          continue;
        }
        if (!changed.has(node)) changed.set(node, new Set());
        changed.get(node).add(attr);
      } else if (record.type === 'characterData') {
        const node = record.target;
        if (originals.get(node)?.get('text')?.output === node.data) continue;
        if (!hasLetters.test(node.data)) {
          originals.delete(node);
          continue;
        }
        pending.add(node);
      } else pending.add(record.target);
    }
    const covered = node => {
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        if (pending.has(parent)) return true;
      }
      return false;
    };
    for (const node of pending) {
      if (!node.isConnected || covered(node)) continue;
      const parent = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
      if (!parent) continue;
      if (parent.closest(surfaces)) {
        if (!parent.closest(preserve)) translateNode(node, true);
      } else if (node.nodeType === Node.ELEMENT_NODE && node.childElementCount) {
        translateRoots(node, true);
      }
    }
    // Tooltips, scores and accessible labels change frequently. A title change
    // on a container does not require translating its children again.
    let lastParent;
    let inside;
    for (const [node, attrs] of changed) {
      if (!node.isConnected || pending.has(node) || (pending.size && covered(node))) continue;
      // Only reuse ancestor checks for siblings in this mutation batch.
      const parent = node.parentElement;
      if (parent !== lastParent) {
        lastParent = parent;
        inside = parent?.closest(surfaces) && !parent.closest(preserve);
      }
      if (!inside && (!node.matches(surfaces) || parent?.closest(preserve))) continue;
      if (node.matches(preserve)) continue;
      for (const attr of attrs) translateAttribute(node, attr, true);
    }
  });
  watchLanguage(() => {
    const locale = language();
    if (locale === active) return;
    observer.disconnect();
    document.documentElement.dataset.hltvMd3Language = locale;
    document.documentElement.lang = locale;
    const enabled = locale === 'zh-CN';
    if (enabled || active) {
      translateRoots(document, enabled);
    }
    active = locale;
    if (enabled) observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: [...attributes, 'data-hltv-md3-ui']
    });
  });
}
