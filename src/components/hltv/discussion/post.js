import { dataAnchor } from '../../navigation/link.js';
import { createElement } from '../../foundation/element.js';
import { allowReadingContent } from '../../../core/browser-translation.js';

function addClass(node, name) {
  if (node && !node.classList.contains(name)) node.classList.add(name);
}
function updateText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
function decorateDiscussionPost(post, byId, parentId) {
  post.dataset.sourcePost = post.id;
  post.tabIndex = -1;
  const box = post.querySelector(':scope > .standard-box') || post;
  addClass(box, 'md3-discussion-box');
  const parts = [
    ['.forum-topbar', 'md3-discussion-meta'], ['.replyNum', 'md3-discussion-number'],
    ['.authorAnchor', 'md3-discussion-author'], ['.forum-middle', 'md3-discussion-body'],
    ['.forum-bottombar', 'md3-discussion-footer'], ['.fan-con', 'md3-discussion-fan'],
  ];
  for (const [selector, name] of parts) addClass(box.querySelector(selector), name);
  const meta = box.querySelector('.md3-discussion-meta');
  if (meta) {
    const badges = Array.from(meta.querySelectorAll('.badges'));
    badges.forEach(node => addClass(node, 'md3-discussion-badges'));
    // Native badge separators are decorative text nodes, not author content.
    for (const container of [meta, ...badges]) for (const node of container.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && /^[\s|]+$/.test(node.nodeValue)) node.nodeValue = '';
    }
  }
  let footer = box.querySelector('.md3-discussion-footer');
  if (!footer) { footer = createElement('div', 'forum-bottombar md3-discussion-footer'); box.append(footer); }
  const author = box.querySelector('.md3-discussion-author')?.textContent.trim() || 'Guest';
  let avatar = box.querySelector(':scope > .md3-discussion-avatar');
  if (!avatar) {
    avatar = createElement('span', 'md3-discussion-avatar');
    avatar.setAttribute('aria-hidden', 'true');
    box.prepend(avatar);
  }
  updateText(avatar, Array.from(author)[0].toLocaleUpperCase());
  avatar.dataset.tone = ['primary', 'secondary', 'tertiary'][Array.from(author).reduce((sum, char) => sum + char.codePointAt(0), 0) % 3];
  const time = box.querySelector('.time');
  if (time && meta && time.parentElement !== meta) meta.append(time);
  const fan = box.querySelector('.md3-discussion-fan');
  if (fan && fan.parentElement !== footer) footer.append(fan);
  for (const link of fan?.querySelectorAll('a[href^="/player/"],a[href^="/team/"]') || []) {
    if (link.textContent.trim() || link.querySelector('img')) continue;
    link.textContent = link.pathname.startsWith('/team/') ? 'Team profile' : 'Player profile';
  }
  for (const link of box.querySelectorAll('.forumgallerypicture a.thumb[href]')) {
    if (!link.hasAttribute('aria-label')) link.setAttribute('aria-label', link.querySelector('img')?.alt || 'Open gallery photo');
  }
  box.querySelectorAll('.forum-topbar .flag').forEach(node => addClass(node, 'md3-discussion-flag'));
  box.querySelectorAll('.forum-middle img').forEach(node => addClass(node, 'md3-discussion-image'));
  const parentPost = byId.get(parentId);
  post.style.setProperty('--md3-discussion-depth', parentPost ? '1' : '0');
  let reply = box.querySelector(':scope > .md3-discussion-parent');
  if (parentPost && parentPost !== post) {
    if (!reply) {
      reply = dataAnchor('#' + parentId, 'md3-discussion-parent');
      const body = box.querySelector('.forum-middle');
      if (body) body.before(reply); else box.append(reply);
    }
    let label = reply.querySelector('.md3-discussion-quote-author');
    if (!label) {
      reply.replaceChildren();
      label = createElement('span', 'md3-discussion-quote-author');
      reply.append(label, createElement('span', 'md3-discussion-quote-text'));
    }
    updateText(label, '↳ ' + (parentPost.querySelector('.authorAnchor')?.textContent.trim() || 'comment') + ' · ' + (parentPost.querySelector('.replyNum')?.textContent.trim() || ''));
    const text = parentPost.querySelector('.forum-middle')?.textContent.replace(/\s+/g, ' ').trim() || '';
    updateText(reply.querySelector('.md3-discussion-quote-text'), text.length > 160 ? text.slice(0, 157) + '…' : text);
    reply.setAttribute('aria-label', 'Reply to ' + label.textContent.slice(2) + ': ' + text.slice(0, 160));
    if (reply.getAttribute('href') !== '#' + parentId) reply.setAttribute('href', '#' + parentId);
  } else reply?.remove();
  const prose = new Set(box.querySelectorAll('.md3-discussion-body, .md3-discussion-quote-text'));
  for (const node of prose) node.translate = true;
  allowReadingContent(post, prose);
  box.querySelectorAll('.plus-button[data-plus-count]').forEach(vote => {
    addClass(vote, 'md3-discussion-vote');
    const disabled = vote.classList.contains('disable');
    vote.setAttribute('role', 'button');
    vote.setAttribute('aria-disabled', String(disabled));
    vote.tabIndex = disabled ? -1 : 0;
    vote.setAttribute('aria-label', `${disabled ? 'Log in to upvote' : 'Upvote comment'}, ${vote.getAttribute('data-plus-count')} upvotes`);
  });
}
export { decorateDiscussionPost };
