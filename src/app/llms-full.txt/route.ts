import { fullKnowledge } from '@/lib/full-knowledge';
import { getBaseUrl } from '@/lib/seo';

// llms.txt with every case study in full (https://llmstxt.org), built from the same content as the
// pages so it never drifts from them.
export const dynamic = 'force-static';

export function GET() {
  return new Response(fullKnowledge(getBaseUrl()), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
