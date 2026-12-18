// 额度块前端渲染 / 倒计时逻辑回归测试（无需浏览器）。
// 运行：node tests\test_quota_ui.js
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '..', 'webui', 'app.js'), 'utf8');

function slice(startMarker, endMarker, fromIndex = 0) {
  const start = src.indexOf(startMarker, fromIndex);
  const end = src.indexOf(endMarker, start);
  assert(start >= 0 && end > start, `markers not found: ${startMarker}`);
  return src.slice(start, end);
}

const formatDateSrc = slice('function formatDate(iso) {', 'const QUOTA_STALE_TEXT');
const quotaSrc = slice('const QUOTA_STALE_TEXT', 'function formatBytes(bytes) {');

const formatDate = new Function(`${formatDateSrc}; return formatDate;`)();
const api = new Function(
  'formatDate',
  `
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  let fakeNodes = [];
  const $$ = () => fakeNodes;
  ${quotaSrc}
  return {
    quotaBlockMarkup,
    quotaResetText,
    quotaResetMarkup,
    refreshQuotaCountdowns,
    parseTimeMs,
    setNodes: (nodes) => { fakeNodes = nodes; }
  };
  `
)(formatDate);

// 模板不再带 AI / LLM 标签（国内/国外 + 订阅/按量 保留）
assert(!src.includes("tags: ['AI'"), 'template tags should not include AI');
assert(!src.includes("'LLM'"), 'template tags should not include LLM');
assert(src.includes("tags: ['国内', '订阅']"), 'cn subscription template tags should remain');
assert(src.includes("tags: ['国外', '按量']"), 'global payg template tags should remain');

const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();

// 1) 完整额度块：更新时间 + 重置时间 + 倒计时
const html = api.quotaBlockMarkup({
  checked_at: '2026-12-18T06:32:00.000Z',
  quota: [
    { label: '5 小时窗口', value: '剩余 70%（已用 30%）', status: 'valid', resets_at: iso(now + (2 * 60 + 15) * 60000 + 20000) },
    { label: '周窗口', value: '剩余 0%（已用 100%）', status: 'warning', resets_at: iso(now + (3 * 1440 + 4 * 60) * 60000 + 20000) },
    { label: '月额度', value: '剩余 50%（已用 50%）', status: 'valid', resets_at: iso(now - 60000) },
    { label: '可用余额', value: '¥10.00', status: 'valid' }
  ]
});
assert(html.includes('额度与余额'), 'missing title');
assert(html.includes('额度更新于 '), 'missing updated time');
assert(html.includes('test-quota-updated'), 'missing updated class');
assert(html.includes('重置于 '), 'missing reset line');
assert(html.includes('还剩 2 小时 15 分'), `missing 5h countdown: ${html}`);
assert(html.includes('还剩 3 天 4 小时'), `missing weekly countdown: ${html}`);
assert(html.includes('已到重置时间，重新检查后更新'), 'missing stale text');
assert(html.includes('test-quota-reset stale'), 'missing stale class');
const balanceRow = html.split('test-quota-row')[4] || '';
assert(!balanceRow.includes('test-quota-reset'), 'balance row should not have reset line');
assert(html.includes('剩余 0%（已用 100%）'), 'missing value');

// 2) 没有额度时不渲染块
assert.strictEqual(api.quotaBlockMarkup({ checked_at: 'x', quota: [] }), '');
assert.strictEqual(api.quotaBlockMarkup({ quota: null }), '');

// 3) 倒计时格式边界
assert(api.quotaResetText(iso(now + 30000)).endsWith('· 还剩不到 1 分钟'), api.quotaResetText(iso(now + 30000)));
assert(api.quotaResetText(iso(now + 45 * 60000 + 5000)).endsWith('· 还剩 45 分钟'), api.quotaResetText(iso(now + 45 * 60000 + 5000)));
assert(api.quotaResetText(iso(now - 1)).endsWith('· 已到重置时间，重新检查后更新'));
assert.strictEqual(api.quotaResetText(''), '');
assert.strictEqual(api.quotaResetMarkup('bad-date'), '');

// 4) 30 秒刷新逻辑：从倒计时变为已到重置时间
let node = {
  dataset: { resetsAt: iso(now + 150000) },
  classes: new Set(),
  textContent: '',
  classList: {
    toggle(name, on) {
      if (on) node.classes.add(name);
      else node.classes.delete(name);
    }
  }
};
api.setNodes([node]);
api.refreshQuotaCountdowns();
assert(node.textContent.includes('还剩 2 分钟'), node.textContent);
assert(!node.classes.has('stale'));

node.dataset.resetsAt = iso(now - 1000);
api.refreshQuotaCountdowns();
assert(node.textContent.includes('已到重置时间，重新检查后更新'), node.textContent);
assert(node.classes.has('stale'));

// 5) parseTimeMs 支持秒/毫秒/ISO
assert.strictEqual(api.parseTimeMs('1790709437300'), 1790709437300);
assert.strictEqual(api.parseTimeMs('1790709437'), 1790709437000);
assert.strictEqual(api.parseTimeMs('2026-11-23T00:00:00.000Z'), Date.parse('2026-11-23T00:00:00.000Z'));
assert(Number.isNaN(api.parseTimeMs(null)));

console.log('frontend quota helper tests passed');
