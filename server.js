import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

app.use('/assets', express.static(path.join(__dirname, 'assets'), { dotfiles: 'ignore' }));

const staticFiles = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/app.js', 'app.js'],
  ['/sound.js', 'sound.js'],
]);

for (const [route, file] of staticFiles) {
  app.get(route, (_req, res) => {
    res.sendFile(path.join(__dirname, file));
  });
}

app.use((req, res) => {
  if (req.method === 'GET' && !path.extname(req.path)) {
    res.sendFile(path.join(__dirname, 'index.html'));
    return;
  }
  res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
