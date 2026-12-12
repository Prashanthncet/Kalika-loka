/**
 * Letter-by-letter comparison for Spell Bee: a minimal edit alignment (Levenshtein) between what the
 * learner typed and the right spelling. Each column is one of:
 *   same    the letter is right
 *   sub     a wrong letter was typed where `want` belongs
 *   extra   a letter was typed that should not be there
 *   missing a letter of the word was left out
 */
export type SpellCol = { kind: "same" | "sub" | "extra" | "missing"; got: string; want: string };

export function alignSpelling(typed: string, word: string): SpellCol[] {
  const a = [...typed.trim()];
  const b = [...word];
  const eq = (x: string, y: string) => x.toLowerCase() === y.toLowerCase();
  const n = a.length;
  const m = b.length;
  const d: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
  const out: SpellCol[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && eq(a[i - 1], b[j - 1]) && d[i][j] === d[i - 1][j - 1]) {
      out.push({ kind: "same", got: a[i - 1], want: b[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + 1) {
      out.push({ kind: "sub", got: a[i - 1], want: b[j - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || d[i][j] === d[i][j - 1] + 1)) {
      out.push({ kind: "missing", got: "", want: b[j - 1] });
      j--;
    } else {
      out.push({ kind: "extra", got: a[i - 1], want: "" });
      i--;
    }
  }
  return out.reverse();
}
