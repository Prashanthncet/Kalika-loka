/** Word-by-word diff for dictation. Case and punctuation do not count; spelling does. */
export type DiffOp = { type: "ok"; word: string } | { type: "missing"; word: string } | { type: "extra"; typed: string } | { type: "wrong"; word: string; typed: string };

const tokens = (s: string) => s.replace(/[’‘]/g, "'").split(/\s+/).filter((t) => key(t));
const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9']/g, "").replace(/^'+|'+$/g, "");

export function diffWords(target: string, typed: string) {
  const a = tokens(target);
  const b = tokens(typed);
  const ka = a.map(key);
  const kb = b.map(key);
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = ka[i] === kb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);

  const raw: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && ka[i] === kb[j]) raw.push({ type: "ok", word: a[i++] }), j++;
    else if (j < b.length && (i >= a.length || dp[i][j + 1] > dp[i + 1][j])) raw.push({ type: "extra", typed: b[j++] });
    else raw.push({ type: "missing", word: a[i++] });
  }

  // Pair up runs of missing + extra between two matches as substitutions ("wrong").
  const ops: DiffOp[] = [];
  for (let k = 0; k < raw.length; ) {
    if (raw[k].type === "ok") {
      ops.push(raw[k++]);
      continue;
    }
    const missing: string[] = [];
    const extra: string[] = [];
    while (k < raw.length && raw[k].type !== "ok") {
      const op = raw[k++];
      if (op.type === "missing") missing.push(op.word);
      else if (op.type === "extra") extra.push(op.typed);
    }
    const n = Math.max(missing.length, extra.length);
    for (let m = 0; m < n; m++) {
      if (m < missing.length && m < extra.length) ops.push({ type: "wrong", word: missing[m], typed: extra[m] });
      else if (m < missing.length) ops.push({ type: "missing", word: missing[m] });
      else ops.push({ type: "extra", typed: extra[m] });
    }
  }
  const correct = ops.filter((o) => o.type === "ok").length;
  return { ops, correct, total: a.length, perfect: correct === a.length && ops.every((o) => o.type === "ok") };
}
