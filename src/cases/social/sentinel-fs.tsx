import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { site } from '@/data/site';
import { socialImageSize } from '@/lib/social-image';

export const alt = 'SentinelFS case study: an offline Windows file organizer that sorts downloads by where they came from';

/** The case study's share image: its title beside the app sorting a folder. */
export const renderImage = async () => {
  const shot = `data:image/jpeg;base64,${(await readFile(join(process.cwd(), 'public/work/sentinel-fs/desktop-poster.jpg'))).toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#111214', color: '#eceef2', padding: 64, gap: 48 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 420, justifyContent: 'space-between' }}>
          <div style={{ fontSize: 24, fontWeight: 600, color: '#a4a9b4' }}>Case study</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ fontSize: 76, lineHeight: 1, letterSpacing: -3, fontWeight: 700 }}>SentinelFS</div>
            <div style={{ fontSize: 26, lineHeight: 1.3, color: '#a4a9b4' }}>
              Sorts downloads by where they came from. Offline, and every move can be undone.
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 600 }}>{site.name}</div>
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img elements */}
          <img src={shot} width={608} height={380} alt="" style={{ borderRadius: 8, border: '1px solid #2e3138' }} />
        </div>
      </div>
    ),
    socialImageSize,
  );
};
