// Tells Bing, and the other engines that share IndexNow, that every page in the live sitemap has
// changed, so they crawl it again soon. Run it after a deploy that changes what pages say:
//   npm run indexnow
// The key is the name of the one 32-character .txt file in public/, which the site serves at its root.
import { readdirSync } from 'node:fs';

const site = 'https://www.saucescode.xyz';
const keyFile = readdirSync('public').find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (!keyFile) throw new Error('No IndexNow key file in public/.');
const key = keyFile.replace('.txt', '');

const served = await fetch(`${site}/${keyFile}`);
if (!served.ok || (await served.text()) !== key) throw new Error(`The live site does not serve ${keyFile} yet; deploy first.`);

const sitemap = await (await fetch(`${site}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${keyFile}`, urlList }),
});
// 200 and 202 both mean accepted; anything else is printed with the engine's reason.
console.log(`IndexNow: ${response.status} for ${urlList.length} URLs`);
if (response.status !== 200 && response.status !== 202) {
  console.error(await response.text());
  process.exit(1);
}
