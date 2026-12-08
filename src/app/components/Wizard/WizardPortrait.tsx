import type { SpriteManifest } from '@wizard/assets/types';
import manifestJson from '@wizard/assets/wizard.sprites.json';

const manifest: SpriteManifest = manifestJson;

/** His head, hat, and staff gem, in art pixels within a frame. */
const CROP = { x: 6, y: 2, size: 16 };
/** Screen pixels per art pixel; whole numbers keep the pixels crisp. */
const SCALE = 2;

const frame =
  manifest.clips['idle-front']?.[0] ?? manifest.clips['walk-front'][0];

/**
 * The wizard's bust, cropped from his sprite sheet. Reads frame positions
 * from the manifest, so it survives new clips reshuffling the sheet.
 */
export default function WizardPortrait() {
  return (
    <span
      aria-hidden
      className="block [image-rendering:pixelated]"
      style={{
        width: CROP.size * SCALE,
        height: CROP.size * SCALE,
        backgroundImage: `url(${manifest.image})`,
        backgroundSize: `${manifest.width * SCALE}px ${manifest.height * SCALE}px`,
        backgroundPosition: `${-(frame.x + CROP.x) * SCALE}px ${-(frame.y + CROP.y) * SCALE}px`,
      }}
    />
  );
}
