import { socialImages } from '@/cases/social';
import { socialImageSize } from '@/lib/social-image';

export const contentType = 'image/png';

export function generateImageMetadata({ params }: { params: { slug: string } }) {
  return [{ id: 'card', alt: socialImages[params.slug]?.alt ?? '', size: socialImageSize, contentType }];
}

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return socialImages[slug].renderImage();
}
