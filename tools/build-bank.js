'use strict';

/**
 * 把 bank/*.json 的 6 个板块题库合并成 public/questions.json。
 * 用法：node tools/build-bank.js
 * 校验不过直接退出码 1，避免脏数据进到线上。
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BANK_DIR = path.join(ROOT, 'bank');
const OUT = path.join(ROOT, 'public', 'questions.json');

const BOARDS = ['兄弟底色', '日常混迹', '交情江湖', '成长旧账', '未来去向', '整活脑洞'];

const SUBS = {
  兄弟底色: ['世界怎么运转', '什么最重要', '怎么看自己', '脾气和毛病', '底线在哪'],
  日常混迹: ['作息', '吃什么', '游戏和娱乐', '怎么花钱', '酒桌和聚会', '身体状态'],
  交情江湖: ['义气', '借钱还钱', '怎么说话', '边界和隐私', '吵架怎么和', '信任'],
  成长旧账: ['小时候', '家里那摊子', '学校里', '栽过的跟头', '糗事和秘密'],
  未来去向: ['去哪座城', '工作和钱', '成家这事', '家里的事', '万一出事', '老了以后'],
  整活脑洞: ['假设题', '快问快答', '排序题']
};

const FORBIDDEN = ['恋人', '情侣', '男朋友', '女朋友', '恋爱', 'TA'];
const DEPTHS = ['L1', 'L2', 'L3', 'L4'];
const SENS = ['普通', '敏感'];

const errors = [];
const warns = [];
const seenText = new Map();
const seenOptions = new Map();

function norm(s) {
  return String(s || '').replace(/[\s，。？！、,.?!：:；;“”"'（）()「」《》—…·]/g, '');
}

function checkQuestion(q, file, i) {
  const where = file + '#' + (i + 1);
  const okStrings = (arr, min, max, label) => {
    if (!Array.isArray(arr)) return errors.push(where + ' ' + label + ' 不是数组');
    arr.forEach((v) => {
      if (typeof v !== 'string' || !v.trim()) errors.push(where + ' ' + label + ' 有空值');
      else if (v.length < min || v.length > max) errors.push(where + ' ' + label + ' 长度异常(' + v.length + '): ' + v);
    });
    if (new Set(arr).size !== arr.length) errors.push(where + ' ' + label + ' 有重复项');
  };

  if (!BOARDS.includes(q.board)) errors.push(where + ' 未知板块: ' + q.board);
  if (!(SUBS[q.board] || []).includes(q.sub)) errors.push(where + ' 未知子类: ' + q.board + '/' + q.sub);
  if (!DEPTHS.includes(q.depth)) errors.push(where + ' 未知难度: ' + q.depth);
  if (!SENS.includes(q.sens)) errors.push(where + ' 未知敏感度: ' + q.sens);
  if (typeof q.text !== 'string' || q.text.length < 10 || q.text.length > 40) {
    errors.push(where + ' 题干长度异常(' + (q.text || '').length + '): ' + q.text);
  }

  if (q.type === 'choice') {
    okStrings(q.options, 2, 12, 'options');
    if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(where + ' options 必须 4 个');
    if ('items' in q) errors.push(where + ' choice 不应带 items');
  } else if (q.type === 'rank') {
    okStrings(q.items, 2, 10, 'items');
    if (!Array.isArray(q.items) || q.items.length < 4 || q.items.length > 5) {
      errors.push(where + ' items 必须 4–5 个');
    }
    if ('options' in q) errors.push(where + ' rank 不应带 options');
    const quoted = (q.text.match(/「([^」]+)」/) || [])[1];
    if (!quoted) warns.push(where + ' 排序题题干没有「」列举: ' + q.text);
    else {
      const listed = quoted.split('、').map((s) => s.trim());
      if (listed.join('|') !== q.items.join('|')) {
        warns.push(where + ' 题干列举与 items 不一致: ' + listed.join('|') + ' vs ' + q.items.join('|'));
      }
    }
  } else {
    errors.push(where + ' 未知题型: ' + q.type);
  }

  for (const w of FORBIDDEN) {
    if (String(q.text).includes(w)) errors.push(where + ' 出现禁用词「' + w + '」');
    const pool = q.type === 'rank' ? q.items : q.options;
    (pool || []).forEach((o) => {
      if (String(o).includes(w)) errors.push(where + ' 选项出现禁用词「' + w + '」: ' + o);
    });
  }

  const key = norm(q.text);
  if (seenText.has(key)) errors.push(where + ' 题干与 ' + seenText.get(key) + ' 重复: ' + q.text);
  else seenText.set(key, where);

  const optKey = norm((q.type === 'rank' ? q.items : q.options).join('|'));
  if (seenOptions.has(optKey) && seenOptions.get(optKey) !== key) {
    warns.push(where + ' 选项组合与 ' + seenOptions.get(optKey) + ' 相同');
  } else {
    seenOptions.set(optKey, key);
  }
}

function main() {
  if (!fs.existsSync(BANK_DIR)) {
    console.error('缺少 bank/ 目录');
    process.exit(1);
  }

  const files = fs.readdirSync(BANK_DIR).filter((f) => f.endsWith('.json')).sort();
  const byBoard = new Map();

  files.forEach((file) => {
    let list;
    try {
      list = JSON.parse(fs.readFileSync(path.join(BANK_DIR, file), 'utf8'));
    } catch (e) {
      errors.push(file + ' JSON 解析失败: ' + e.message);
      return;
    }
    if (!Array.isArray(list)) {
      errors.push(file + ' 顶层必须是数组');
      return;
    }
    list.forEach((q, i) => {
      checkQuestion(q, file, i);
      if (!byBoard.has(q.board)) byBoard.set(q.board, []);
      byBoard.get(q.board).push(q);
    });
  });

  // 板块顺序、数量
  const missing = BOARDS.filter((b) => !byBoard.has(b));
  if (missing.length) errors.push('缺少板块: ' + missing.join('、'));
  for (const b of byBoard.keys()) {
    if (!BOARDS.includes(b)) errors.push('多出的板块: ' + b);
  }

  if (errors.length) {
    console.error('校验失败 ' + errors.length + ' 条：');
    errors.slice(0, 60).forEach((e) => console.error('  ✗ ' + e));
    if (errors.length > 60) console.error('  … 其余省略');
    process.exit(1);
  }

  const questions = [];
  let n = 0;
  for (const board of BOARDS) {
    for (const q of byBoard.get(board)) {
      n += 1;
      let text = q.text.trim();
      // 选择题统一以问号收尾，读起来更像在问你
      if (q.type === 'choice' && !/[？?！!。…」]$/.test(text)) text += '？';
      const out = {
        id: 'Q' + String(n).padStart(4, '0'),
        type: q.type,
        board: q.board,
        sub: q.sub,
        depth: q.depth,
        sens: q.sens,
        text
      };
      if (q.type === 'rank') out.items = q.items;
      else out.options = q.options;
      questions.push(out);
    }
  }

  fs.writeFileSync(OUT, JSON.stringify({ boards: BOARDS, questions }, null, 0) + '\n', 'utf8');

  // 统计
  const stat = {};
  for (const board of BOARDS) {
    const list = questions.filter((q) => q.board === board);
    stat[board] = {
      题数: list.length,
      四选一: list.filter((q) => q.type === 'choice').length,
      排序: list.filter((q) => q.type === 'rank').length,
      敏感: list.filter((q) => q.sens === '敏感').length,
      子类: [...new Set(list.map((q) => q.sub))].length
    };
  }
  console.log('已写出 ' + OUT);
  console.log('总题数: ' + questions.length);
  console.table(stat);
  const depths = {};
  questions.forEach((q) => (depths[q.depth] = (depths[q.depth] || 0) + 1));
  console.log('难度分布:', depths);
  if (warns.length) {
    console.log('提示 ' + warns.length + ' 条（不阻断）：');
    warns.slice(0, 20).forEach((w) => console.log('  ! ' + w));
  }
}

main();
