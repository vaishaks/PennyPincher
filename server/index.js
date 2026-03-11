import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import chokidar from 'chokidar';
import { processAllFiles, processFile } from './pipeline.js';

const app = express();
app.use(express.json());

const PORT = 3001;
const RAW_DATA_DIR = path.join(import.meta.dirname, '../raw_data');
const CACHE_DIR = path.join(import.meta.dirname, '../.cache');
const OVERRIDES_PATH = path.join(CACHE_DIR, 'overrides.json');

let state = { files: [], transactions: [] };
let sseClients = [];

function loadOverrides() {
  try {
    return JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function saveOverrides(overrides) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(OVERRIDES_PATH, JSON.stringify(overrides, null, 2));
}

function applyOverrides(transactions) {
  const overrides = loadOverrides();
  return transactions.map((tx) => {
    const key = `${tx.date}|${tx.merchant.toLowerCase().trim()}|${tx.amount}`;
    const override = overrides[key];
    if (!override) return tx;
    return {
      ...tx,
      category: override.category ?? tx.category,
      sharedFlag: override.notShared
        ? { isShared: false, confidence: null, reason: 'User dismissed', mySharePercent: 100 }
        : override.mySharePercent != null
          ? { ...tx.sharedFlag, mySharePercent: override.mySharePercent }
          : tx.sharedFlag,
    };
  });
}

async function initialize() {
  console.log('Parsing PDF statements...');
  state = await processAllFiles(RAW_DATA_DIR, CACHE_DIR);
  console.log(`Loaded ${state.files.length} files, ${state.transactions.length} transactions`);
}

function notifyClients() {
  for (const res of sseClients) {
    res.write(`data: ${JSON.stringify({ type: 'update' })}\n\n`);
  }
}

app.get('/api/transactions', (req, res) => {
  const transactions = applyOverrides(state.transactions);
  res.json({ transactions, files: state.files });
});

app.get('/api/files', (req, res) => {
  res.json({ files: state.files });
});

app.get('/api/summary', (req, res) => {
  const transactions = applyOverrides(state.transactions).filter((t) => !t.isCredit);

  const categoryTotals = {};
  const categoryAdjusted = {};
  for (const tx of transactions) {
    const cat = tx.category;
    categoryTotals[cat] = (categoryTotals[cat] || 0) + tx.amount;
    const share = tx.sharedFlag?.mySharePercent ?? 100;
    categoryAdjusted[cat] = (categoryAdjusted[cat] || 0) + (tx.amount * share / 100);
  }

  const monthlyTotals = {};
  const monthlyAdjusted = {};
  for (const tx of transactions) {
    const month = tx.date.slice(0, 7);
    monthlyTotals[month] = (monthlyTotals[month] || 0) + tx.amount;
    const share = tx.sharedFlag?.mySharePercent ?? 100;
    monthlyAdjusted[month] = (monthlyAdjusted[month] || 0) + (tx.amount * share / 100);
  }

  const merchantTotals = {};
  for (const tx of transactions) {
    const m = tx.merchant.split(/\s{2,}/)[0].trim();
    merchantTotals[m] = (merchantTotals[m] || 0) + tx.amount;
  }
  const topMerchants = Object.entries(merchantTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([merchant, total]) => ({ merchant, total }));

  res.json({ categoryTotals, categoryAdjusted, monthlyTotals, monthlyAdjusted, topMerchants });
});

app.post('/api/overrides', (req, res) => {
  const { key, override } = req.body;
  const overrides = loadOverrides();
  overrides[key] = { ...overrides[key], ...override };
  saveOverrides(overrides);
  res.json({ ok: true });
});

app.post('/api/insights', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your-key-here') {
    return res.status(400).json({ error: 'ANTHROPIC_API_KEY not configured' });
  }

  const transactions = applyOverrides(state.transactions).filter((t) => !t.isCredit);

  const categoryTotals = {};
  for (const tx of transactions) {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  }
  const totalSpent = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort();

  const prompt = `Analyze this spending data and provide 5-7 specific, actionable insights.

Total spent: $${totalSpent.toFixed(2)} over ${months.length} months (${months[0]} to ${months[months.length - 1]})

Category breakdown:
${Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).map(([cat, total]) => `- ${cat}: $${total.toFixed(2)}`).join('\n')}

Top merchants:
${getTopMerchants(transactions, 15).map(({ merchant, total, count }) => `- ${merchant}: $${total.toFixed(2)} (${count} transactions)`).join('\n')}

Respond with a JSON array of objects: [{ "title": "...", "insight": "...", "icon": "emoji" }]`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await response.json();
    const text = data.content?.[0]?.text || '';
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    const insights = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    res.json({ insights });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budget', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your-key-here') {
    return res.status(400).json({ error: 'ANTHROPIC_API_KEY not configured' });
  }

  const transactions = applyOverrides(state.transactions).filter((t) => !t.isCredit);

  const categoryTotals = {};
  for (const tx of transactions) {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  }
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort();
  const numMonths = months.length || 1;

  const prompt = `Based on this spending data, create a monthly budget recommendation.

Monthly averages by category (over ${numMonths} months):
${Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).map(([cat, total]) => `- ${cat}: $${(total / numMonths).toFixed(2)}/mo (total: $${total.toFixed(2)})`).join('\n')}

Respond with JSON: { "categories": [{ "category": "...", "actual": number, "recommended": number, "variance": number }], "healthScore": number (1-10), "savingsTarget": number, "summary": "..." }`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    const data = await response.json();
    const text = data.content?.[0]?.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const budget = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    res.json({ budget });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export', (req, res) => {
  const transactions = applyOverrides(state.transactions);
  const purchases = transactions.filter((t) => !t.isCredit);

  const categoryTotals = {};
  for (const tx of purchases) {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  }

  const categoryAdjusted = {};
  for (const tx of purchases) {
    const share = tx.sharedFlag?.mySharePercent ?? 100;
    categoryAdjusted[tx.category] = (categoryAdjusted[tx.category] || 0) + (tx.amount * share / 100);
  }

  const monthlyTotals = {};
  const monthlyAdjusted = {};
  for (const tx of purchases) {
    const month = tx.date.slice(0, 7);
    monthlyTotals[month] = (monthlyTotals[month] || 0) + tx.amount;
    const share = tx.sharedFlag?.mySharePercent ?? 100;
    monthlyAdjusted[month] = (monthlyAdjusted[month] || 0) + (tx.amount * share / 100);
  }

  const sharedExpenses = purchases
    .filter((t) => t.sharedFlag?.isShared)
    .map((t) => ({
      date: t.date, merchant: t.merchant, amount: t.amount,
      myShare: t.amount * (t.sharedFlag.mySharePercent ?? 50) / 100,
      mySharePercent: t.sharedFlag.mySharePercent ?? 50,
    }));

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename=pennypincher-export.json');
  res.json({
    exportDate: new Date().toISOString(),
    files: state.files,
    transactions,
    categoryTotals,
    categoryAdjusted,
    monthlyTotals,
    monthlyAdjusted,
    sharedExpenses,
  });
});

app.get('/api/watch', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  sseClients.push(res);
  req.on('close', () => {
    sseClients = sseClients.filter((c) => c !== res);
  });
});

function getTopMerchants(transactions, limit) {
  const map = {};
  for (const tx of transactions) {
    const m = tx.merchant.split(/\s{2,}/)[0].trim();
    if (!map[m]) map[m] = { merchant: m, total: 0, count: 0 };
    map[m].total += tx.amount;
    map[m].count++;
  }
  return Object.values(map).sort((a, b) => b.total - a.total).slice(0, limit);
}

initialize().then(() => {
  const watcher = chokidar.watch(path.join(RAW_DATA_DIR, '*.pdf'), {
    ignoreInitial: true,
  });
  watcher.on('add', async (filePath) => {
    console.log(`New file detected: ${path.basename(filePath)}`);
    state = await processAllFiles(RAW_DATA_DIR, CACHE_DIR);
    notifyClients();
  });

  app.listen(PORT, () => {
    console.log(`PennyPincher API running on http://localhost:${PORT}`);
  });
});
