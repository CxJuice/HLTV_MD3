const copy = new Map(Object.entries({
  'Show the ranking without simulation': '查看未模拟排名',
  'Simulate upcoming matches': '模拟后续比赛',
  'How this forecast works': '预测方法',
  'Updated a minute ago': '1 分钟前更新',
  'Updated an hour ago': '1 小时前更新',
  'Updated just now': '刚刚更新',
  'Valve ranking of Counter-Strike Teams': 'Valve 战队排名规则',
  "Ranking follows Valve's model for ranking Counter-Strike teams.": '本榜单采用 Valve 的 CS 战队排名模型。',
  'How is the ranking calculated?': '排名如何计算？',
  'The ranking takes into account the accomplishments of teams starting from the chosen date (in Copenhagen timezone), inclusive of that day and extending back over the previous six months.': '以哥本哈根时间为准，统计截至所选日期（含当天）过去六个月内的战队成绩。',
  'What if…': '设定赛果',
  'Pick results and see every chance with them': '选择赛果，查看各队获邀概率的变化',
  'The table assumes your picks': '已按你选择的赛果计算',
  'Event winners': '赛事冠军',
  'Any winner': '不限冠军',
  'Either': '不限胜方',
  'Show chances': '查看获邀概率',
  'Clear': '清除选择',
  'Since yesterday': '较昨日变化',
  'then → now': '昨日 → 当前',
  'today → projected': '当前 → 预测',
  'On the rise': '预计上升',
  'Slipping': '预计下降',
  "No matches of their own: others' results moved it": '本队未参赛，变化来自其他战队的赛果',
  "Rivals' older results expire": '对手的历史成绩过期',
  'Older results expire': '历史成绩过期',
  'Gains in the matches ahead': '后续比赛预计带来积分增长',
  'Rivals gain more in the matches ahead': '对手预计获得更多积分',
  'Events that decide it': '关键赛事',
  'Else': '其他名次',
  'Invite chances': '获邀概率',
  'Qualify %': '获邀概率',
  'Without declines': '不计递补',
  'Projected rank': '预测排名',
  'How often the team got an invite across the simulated seasons.': '战队在所有模拟赛季中获得邀请的比例。',
  "How often the team ranked into a spot itself, before any team above it turned its invite down or broke up. Qualify % adds the spots passed down to it: the gap between the two is what others' declines give it.": '仅靠自身排名获得邀请的概率，不计排名靠前的队伍拒绝邀请或解散后空出的名额。与获邀概率的差值即递补带来的机会。',
  'Where the team finishes in the invite order: half the simulations end better, half worse. "Usually" is the range of 8 in 10 simulations.': '邀请顺位的中位数。常见范围涵盖 80% 的模拟结果。',
  'Where they finish in the invite order': '邀请顺位分布',
  'Invited': '获邀', 'Not invited': '未获邀', 'Not qualified': '未入围',
  'Projected points': '预测积分', 'Invite line': '邀请分数线', 'Safe at': '稳妥分数', 'Margin': '分差',
  'Standing': '排名', 'If nobody plays again': '不再进行比赛', 'Projected': '预测排名', 'Most often': '最常见排名',
  'How strong we rate them': '战队实力评估', 'Strength rank': '实力排名', 'VRS rank': 'VRS 排名',
  'Strength': '实力', 'vs top 10': '对阵前十', 'Invite chance by day': '每日获邀概率',
  'Finish': '名次', 'How often': '出现概率', 'Invite chance': '获邀概率', 'If won': '若获胜', 'If lost': '若落败',
  'HLTV Team profile': '战队资料', 'VRS ranking details': 'VRS 排名详情', 'Link to this team': '战队定位链接',
  'How good are these chances?': '历史预测准确度', 'Chance shown': '预测概率区间',
  'Average shown': '平均预测概率', 'Actually invited': '实际获邀率',
  'Their invite is all but certain: nothing ahead moves it much.': '该战队几乎确定获邀，后续比赛对结果影响很小。',
  'The teams above, strongest first. The simulation plays every match from these strengths: a fit to the last 18 months\' maps that follows each team\'s form month by month, with a rebuilt roster rated by its players. Invites still go by VRS points, so a team rated well above its VRS rank tends to climb in the simulated seasons, and one rated below it to slip.': '按实力由高到低排列。模拟根据过去 18 个月的地图成绩逐月估算战队状态，重组阵容按选手实力评估。邀请仍取决于 VRS 积分，因此实力排名高于 VRS 排名的战队在模拟中更可能上升，反之则更可能下降。'
}));

const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const date = (month, day) => (months.indexOf(month.slice(0, 3)) + 1) + '月' + day + '日';
const rank = value => value.replace(/(\d+)(?:st|nd|rd|th)/g, '$1');

// Limit ambiguous labels such as "Finish" and "Clear" to the event forecast.
export function forecastChinese(text) {
  if (copy.has(text)) return copy.get(text);
  let m;
  if ((m = text.match(/^\(([\d,]+) Valve points\)(.*)$/))) return 'VRS 积分 ' + m[1] + m[2];
  if ((m = text.match(/^(\w{3}) (\d+) · (\$[\d,]+)$/))) return date(m[1], m[2]) + ' · ' + m[3];
  if ((m = text.match(/^(\d+)(?:st|nd|rd|th) \((.+%)\)$/))) return '第' + m[1] + '名（' + m[2] + '）';
  if ((m = text.match(/^(.+%) now, about the same as (.+%) a week ago$/))) return '当前为 ' + m[1] + '，与一周前的 ' + m[2] + ' 基本持平';
  if ((m = text.match(/^vs (.+)$/))) return '对阵 ' + m[1];
  if ((m = text.match(/^(.+) ranking on ([A-Z][a-z]+) (\d+)\w*, (\d{4})$/))) {
    return m[1] + ' · ' + m[4] + '年' + date(m[2], m[3]) + '邀请排名';
  }
  if ((m = text.match(/^Every team's chance of an invite, from ([\d,]+) simulated seasons \(([\d,]+) upcoming matches each\) played out to (\w+) (\d+)/))) {
    return '模拟至 ' + date(m[3], m[4]) + '，共 ' + m[1] + ' 个赛季，每个赛季包含 ' + m[2] + ' 场后续比赛。尚未公布的参赛队伍按排名选取。排名靠前的战队若拒绝邀请，名额将顺延，但主动拒绝不会降低该队自身的获邀概率。';
  }
  if ((m = text.match(/^This ranking is our prediction of how the (.+) invitations will look like\. The ranking is looking (\d+) months back from (\w+) (\d+)/))) {
    return '按 ' + date(m[3], m[4]) + ' 前 ' + m[2] + ' 个月的成绩预测 ' + m[1] + ' 的邀请名单。已计入积分时间衰减和截止前会结束的在办赛事。同一俱乐部若有多支战队入围，仅保留排名最高的一支。';
  }
  if ((m = text.match(/^None of the (\d+) spots is settled yet: (\d+) teams have a real chance\.$/))) return m[1] + ' 个名额均未确定，仍有 ' + m[2] + ' 支战队有机会获邀。';
  if ((m = text.match(/^Updated (\d+) (minute|hour|day)s? ago$/))) return m[1] + ({minute:' 分钟',hour:' 小时',day:' 天'})[m[2]] + '前更新';
  if ((m = text.match(/^(\w+) (\d+)(?:st|nd|rd|th), (\d+:\d+)$/))) return date(m[1], m[2]) + ' ' + m[3];
  if ((m = text.match(/^Edit picks \((\d+)\)$/))) return '修改赛果（' + m[1] + '）';
  if ((m = text.match(/^Assuming: (.+) — ([\d,]+) of ([\d,]+) simulated seasons\.$/))) return '假设 ' + m[1].replaceAll(' beat ', ' 战胜 ') + '，共 ' + m[3] + ' 个模拟赛季，其中 ' + m[2] + ' 个符合条件。';
  if ((m = text.match(/^(.+) win$/))) return m[1] + ' 获胜';
  if ((m = text.match(/^Top (\d+)$/i))) return '前 ' + m[1] + ' 名';
  if ((m = text.match(/^usually (\d+\w+)(?:–(\d+\w+)| or lower)$/))) return '通常第 ' + rank(m[1]) + (m[2] ? '–' + rank(m[2]) + ' 名' : ' 名或更低');
  if ((m = text.match(/^(\d+\w+–\d+\w+)$/))) return '第 ' + rank(m[1]) + ' 名';
  if ((m = text.match(/^No single event, match or rival moves their chance much from (.+)\.$/))) return '目前获邀概率为 ' + m[1] + '，单个赛事、比赛或对手对其影响较小。';
  if ((m = text.match(/^(.+) decides most: (.+) if they finish (.+), (.+) if (.+)\.$/))) return '影响最大的是 ' + m[1] + '。若获第 ' + rank(m[3]) + ' 名，获邀概率为 ' + m[2] + '，若获第 ' + rank(m[5]) + ' 名则为 ' + m[4] + '。';
  if ((m = text.match(/^Invite chance (.+) however they finish$/))) return '无论名次如何，获邀概率均为 ' + m[1];
  if ((m = text.match(/^Starts (\w+) (\d+)\w* · (\$[\d,]+)(?: · plays in (\d+%) of seasons)?$/))) return date(m[1], m[2]) + '开赛 · ' + m[3] + (m[4] ? ' · 参赛概率 ' + m[4] : '');
  if ((m = text.match(/^We replayed (\d+) past invite lists from (\d+) and (\d+), hiding every result from (\d+) to (\d+) weeks before each cutoff,/))) return '回测了 ' + m[2] + ' 年和 ' + m[3] + ' 年的 ' + m[1] + ' 份邀请名单，隐藏截止前 ' + m[4] + ' 至 ' + m[5] + ' 周的赛果，比较当时的预测概率和实际获邀情况。';
  return null;
}
