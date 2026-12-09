import { CARD_CONTENT_TYPE, CARD_SIZE, renderCard } from '../../../social-card';
import { author, title } from './content.mdx';

export const size = CARD_SIZE;
export const contentType = CARD_CONTENT_TYPE;
export const alt = title;

export default function Image() {
  return renderCard({ title, byline: author });
}
