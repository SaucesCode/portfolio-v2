import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { site } from '@/data/site';
import { socialImageSize } from '@/lib/social-image';

export const alt = 'SiaMeal Snap case study: a calorie tracker in development that estimates a meal from a photo or a sentence';

/** The case study's share image: its title beside three of the app's screens. */
export const renderImage = async () => {
  const shot = `data:image/jpeg;base64,${(await readFile(join(process.cwd(), 'public/work/siameal-snap/desktop-poster.jpg'))).toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#fbf6ee', color: '#3a2720', padding: 64, gap: 40 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 420, justifyContent: 'space-between' }}>
          <div style={{ fontSize: 24, fontWeight: 600, color: '#6e5a4e' }}>Case study · in development</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ fontSize: 72, lineHeight: 1, letterSpacing: -3, fontWeight: 700 }}>SiaMeal Snap</div>
            <div style={{ fontSize: 26, lineHeight: 1.3, color: '#6e5a4e' }}>
              Snap a meal or describe it, and check the estimate before it is saved.
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 600 }}>{site.name}</div>
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img elements */}
          <img src={shot} width={608} height={380} alt="" />
        </div>
      </div>
    ),
    socialImageSize,
  );
};
