const express = require('express');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const path = require('path');

const app = express();
const db = new Database(path.join(__dirname, 'users.db'));
const siteRoot = path.join(__dirname, '..');
const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const sessionDuration = 12 * 60 * 60 * 1000;

app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )
`);

function createSessionToken(userId) {
  const expiresAt = Date.now() + sessionDuration;
  const payload = `${userId}.${expiresAt}`;
  const signature = crypto.createHmac('sha256', sessionSecret).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

function getAuthenticatedUser(req) {
  const authCookie = (req.headers.cookie || '')
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith('auth='));
  if (!authCookie) return null;

  const [userId, expiresAt, signature, ...extraParts] = authCookie.slice(5).split('.');
  if (extraParts.length || !/^\d+$/.test(userId) || !/^\d+$/.test(expiresAt) || !/^[a-f\d]{64}$/i.test(signature)) {
    return null;
  }

  const payload = `${userId}.${expiresAt}`;
  const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest();
  const received = Buffer.from(signature, 'hex');
  if (Date.now() >= Number(expiresAt) || !crypto.timingSafeEqual(received, expected)) return null;

  return db.prepare('SELECT id FROM users WHERE id = ?').get(Number(userId)) || null;
}

app.use((req, res, next) => {
  const isSitePage = req.path === '/' || path.extname(req.path) === '.html';
  if (!isSitePage || req.path === '/login.html') return next();
  if (!getAuthenticatedUser(req)) return res.redirect('/login.html');
  next();
});

app.use('/server', (req, res) => res.sendStatus(404));
app.use((req, res, next) => {
  if (/\.(?:php|sql|db|sqlite|sqlite3)$/i.test(req.path)) return res.sendStatus(404);
  next();
});
app.use(express.static(siteRoot));

app.post('/api/signup', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const insert = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    insert.run(username.trim(), hashedPassword);
    res.status(201).json({ message: 'Account created!' });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Username already taken' });
    }
    throw err;
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  const user = db.prepare('SELECT id, password FROM users WHERE username = ?').get(username.trim());
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });

  res.cookie('auth', createSessionToken(user.id), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: sessionDuration,
    path: '/'
  });
  res.json({ message: 'Login successful' });
});

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
app.listen(port, host, () => console.log(`Server running on http://${host}:${port}`));