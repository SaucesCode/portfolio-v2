// A stand-in for GitHub's public contributions page, for tests only. It serves a captured copy of
// the owner's page, so the homepage's graph renders the same markup GitHub sends.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const page = readFileSync(new URL('./github-contributions.html', import.meta.url), 'utf8');

createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/users/SaucesCode/contributions') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(page);
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('not found');
}).listen(3093, '127.0.0.1');
