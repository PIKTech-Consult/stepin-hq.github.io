import type { ImageMetadata } from 'astro';

// CMS image fields store paths like "/images/foo.jpg" (Decap `public_folder`),
// while the files live in src/assets/images/ (Decap `media_folder`) so Astro can
// resize and convert them at build time. This maps one to the other.
const images = import.meta.glob<ImageMetadata>(
  '/src/assets/images/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' },
);

const SUPPORTED = /\.(jpe?g|png|webp|avif|gif)$/i;

export function cmsImage(path: string): ImageMetadata {
  const name = path.split('/').pop() ?? '';
  if (!SUPPORTED.test(name)) {
    throw new Error(
      `CMS image "${path}" has an unsupported format. ` +
        'Use JPG, PNG or WebP (iPhone HEIC photos must be exported as JPG), ' +
        'then re-upload it in the CMS.',
    );
  }
  const image = images[`/src/assets/images/${name}`];
  if (!image) {
    throw new Error(
      `CMS image "${path}" was not found in src/assets/images/. ` +
        'Upload it through the CMS or add the file to that folder.',
    );
  }
  return image;
}
