import { CARD_CONTENT_TYPE, CARD_SIZE, renderCard } from './social-card';
import { SITE } from './site';

export const size = CARD_SIZE;
export const contentType = CARD_CONTENT_TYPE;
export const alt = `${SITE.name}, with a pixel art wizard holding a glowing staff`;

export default function Image() {
  return renderCard({ title: SITE.name, subtitle: SITE.description });
}
