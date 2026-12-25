import { benchmark, getInfo } from './GeistMonoHighlightModule';
import type {
  BenchmarkCaseResult,
  BenchmarkCorpusItem,
  BenchmarkSuiteResult,
  ShapeOptions,
} from './GeistMonoHighlight.types';

const SMALL_SNIPPET = `// Geist Mono Highlight — OpenType COLR/CPAL syntax highlighting
export async function fetchUser(id: string): Promise<User | null> {
  const res = await fetch(\`/api/users/\${id}\`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  return (await res.json()) as User;
}`;

const MEDIUM_SNIPPET = `/*
 * Multi-line block comment: exercises cross-line GSUB rlig backtracking
 * across the entire HarfBuzz buffer with zero JavaScript tokenization.
 */
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TTLCache<K, V> {
  private readonly store = new Map<K, CacheEntry<V>>();
  private readonly ttlMs: number;

  constructor(ttlMs = 30_000) {
    this.ttlMs = ttlMs;
  }

  get(key: K): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: K, value: V): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}`;

function repeatToApproxChars(block: string, targetChars: number): string {
  const parts: string[] = [];
  let len = 0;
  let i = 0;
  while (len < targetChars) {
    const chunk = `// Section ${++i}\n${block}\n`;
    parts.push(chunk);
    len += chunk.length;
  }
  return parts.join('').slice(0, targetChars);
}

export const BENCHMARK_CORPUS: BenchmarkCorpusItem[] = [
  {
    id: 'tiny',
    label: 'Tiny (~100 chars)',
    description: 'Single function — live keystroke latency',
    iterations: 40,
    warmup: 5,
    code: `const sum = (a: number, b: number) => a + b;\nconsole.log("result =", sum(20, 22));`,
  },
  {
    id: 'small',
    label: 'Small (~200 chars)',
    description: 'Typical code snippet card',
    iterations: 30,
    warmup: 5,
    code: SMALL_SNIPPET,
  },
  {
    id: 'medium',
    label: 'Medium (~700 chars)',
    description: 'Full class with multi-line block comment',
    iterations: 20,
    warmup: 4,
    code: MEDIUM_SNIPPET,
  },
  {
    id: 'large',
    label: 'Large (~2.4k chars)',
    description: 'Multi-screen file (~75 lines)',
    iterations: 10,
    warmup: 2,
    code: repeatToApproxChars(MEDIUM_SNIPPET, 2400),
  },
  {
    id: 'max',
    label: 'Max (~8k chars)',
    description: 'Near GSUB 8,160-glyph backtracking ceiling',
    iterations: 5,
    warmup: 1,
    code: repeatToApproxChars(MEDIUM_SNIPPET, 8000),
  },
];

const JS_TOKEN_RE =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\b(?:async|await|class|const|constructor|export|function|if|import|interface|let|new|null|private|readonly|return|this|undefined|var|void)\b|\b\d[\d_.]*\b)/g;

export function benchmarkJsTokenizer(
  code: string,
  iterations: number
): { medianMs: number; tokenCount: number } {
  const safeIterations = Math.max(1, Math.floor(iterations) || 1);
  const samples: number[] = [];
  let tokenCount = 0;

  for (let w = 0; w < 3; w++) {
    JS_TOKEN_RE.lastIndex = 0;
    while (JS_TOKEN_RE.exec(code) !== null) {
      // warmup
    }
  }

  for (let i = 0; i < safeIterations; i++) {
    const t0 = performance.now();
    JS_TOKEN_RE.lastIndex = 0;
    let count = 0;
    while (JS_TOKEN_RE.exec(code) !== null) {
      count++;
    }
    const t1 = performance.now();
    samples.push(t1 - t0);
    tokenCount = count;
  }

  samples.sort((a, b) => a - b);
  const mid = Math.floor(samples.length / 2);
  const medianMs =
    samples.length % 2 === 1
      ? samples[mid]
      : 0.5 * (samples[mid - 1] + samples[mid]);
  return { medianMs, tokenCount };
}

export async function runBenchmarkSuite(
  options: ShapeOptions & {
    onProgress?: (completed: number, total: number, current: BenchmarkCaseResult) => void;
  }
): Promise<BenchmarkSuiteResult> {
  const { onProgress, ...shapeOptions } = options;
  const info = getInfo();
  const suiteStart = performance.now();
  const cases: BenchmarkCaseResult[] = [];

  for (let i = 0; i < BENCHMARK_CORPUS.length; i++) {
    const item = BENCHMARK_CORPUS[i];
    const nativeRes = await benchmark(item.code, {
      ...shapeOptions,
      iterations: item.iterations,
      warmup: item.warmup,
    });
    const jsRes = benchmarkJsTokenizer(item.code, Math.max(10, item.iterations));
    const caseResult: BenchmarkCaseResult = {
      ...nativeRes,
      id: item.id,
      label: item.label,
      description: item.description,
      jsBaselineMedianMs: jsRes.medianMs,
      jsBaselineTokens: jsRes.tokenCount,
    };
    cases.push(caseResult);
    onProgress?.(i + 1, BENCHMARK_CORPUS.length, caseResult);
  }

  return {
    platform: info.platform,
    harfbuzzVersion: info.harfbuzzVersion,
    fontFamily: options.fontFamily,
    fontVariationSettings: options.fontVariationSettings,
    fontPalette: options.fontPalette,
    totalSuiteMs: performance.now() - suiteStart,
    cases,
  };
}
