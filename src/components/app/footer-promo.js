import { createElement } from '../foundation/element.js';
import { createCard } from '../containment/card.js';
import { renderProfileDataNode } from '../hltv/profile/data-node.js';

function buildFooterPromo(source) {
  const card = createCard({ className: 'md3f-promo-card' });
  const section = source.matches('.footer-section') ? source : source.querySelector('.footer-section');
  if (section?.classList.contains('footer-shop')) card.dataset.footerModule = 'shop';
  else if (section?.classList.contains('footer-app')) card.dataset.footerModule = 'app';
  const title = section?.querySelector('.footer-section-header');
  if (!title) {
    card.classList.add('md3f-promo-without-image');
    const content = renderProfileDataNode(source, { remaining: 160, images: 8 });
    if (content) card.append(content);
    return card.textContent.trim() || card.querySelector('img,a') ? card : null;
  }
  const copy = createElement('div', 'md3f-promo-copy');
  copy.append(createElement('h2', 'md3f-promo-title', title.textContent.replace(/\s+/g, ' ').trim()));
  const description = section.querySelector('.footer-section-subtext');
  if (description) copy.append(createElement('p', 'md3f-promo-description', description.textContent.replace(/\s+/g, ' ').trim()));
  card.append(copy);
  const illustration = section.querySelector('.footer-img');
  const image = illustration && renderProfileDataNode(illustration, { remaining: 1, images: 1 });
  if (image) { image.classList.add('md3f-promo-illustration'); card.append(image); }
  else card.classList.add('md3f-promo-without-image');
  const actions = createElement('div', 'md3f-promo-actions');
  for (const link of section.querySelectorAll('.footer-section-cta a[href]')) {
    const action = renderProfileDataNode(link, { remaining: 24, images: 2 });
    if (!action) continue;
    action.classList.add(action.querySelector('img') ? 'md3f-store-link' : 'md3f-promo-action');
    actions.append(action);
  }
  if (actions.childElementCount) card.append(actions);
  return card;
}
export { buildFooterPromo };
