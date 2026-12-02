import { Fragment, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Link2 } from 'lucide-react';
import CopyButton from './read/CopyButton';
import { slugify, scrollToId } from './read/util';
import './read/read.css';

const MATH_MARK = '⁣math:';

/* ---------- TeX, made readable without a math engine ---------- */

const SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ',
  tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Gamma: 'Γ', Delta: 'Δ',
  Theta: 'Θ', Lambda: 'Λ', Pi: 'Π', Sigma: 'Σ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  nabla: '∇', partial: '∂', cdot: '·', times: '×', sum: '∑', prod: '∏', int: '∫', infty: '∞',
  in: '∈', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', approx: '≈', sim: '∼', propto: '∝',
  to: '→', rightarrow: '→', leftarrow: '←', mid: '|', ldots: '…', cdots: '⋯', pm: '±',
  log: 'log', exp: 'exp', min: 'min', max: 'max', arg: 'arg', argmax: 'argmax', argmin: 'argmin',
  left: '', right: '', quad: '  ', qquad: '    ', ',': ' ', ';': ' ', '!': '',
};
const BLACKBOARD = { E: '𝔼', R: 'ℝ', N: 'ℕ', Z: 'ℤ', P: 'ℙ', Q: 'ℚ' };

function texToText(tex) {
  return tex
    .replace(/\\mathbb\{(\w)\}/g, (_, c) => BLACKBOARD[c] || c)
    .replace(/\\(?:text|mathrm|operatorname|mathbf|mathit|mathcal)\{([^}]*)\}/g, '$1')
    .replace(/\\([A-Za-z]+|[,;!])/g, (_, name) => (name in SYMBOLS ? SYMBOLS[name] : name));
}

// Turns "π_θ(a|s)" into π<sub>θ</sub>(a|s); braces group scripts.
function renderScripts(str) {
  const out = [];
  let buf = '';
  let i = 0;
  const take = () => {
    if (str[i] === '{') {
      let depth = 0;
      const start = i + 1;
      for (; i < str.length; i++) {
        if (str[i] === '{') depth++;
        else if (str[i] === '}' && --depth === 0) break;
      }
      const inner = str.slice(start, i);
      i++;
      return inner;
    }
    const ch = Array.from(str.slice(i))[0] || '';
    i += ch.length;
    return ch;
  };
  while (i < str.length) {
    const c = str[i];
    if (c === '_' || c === '^') {
      i++;
      if (buf) {
        out.push(buf);
        buf = '';
      }
      const Tag = c === '_' ? 'sub' : 'sup';
      out.push(<Tag key={out.length}>{renderScripts(take())}</Tag>);
    } else if (c === '{' || c === '}') {
      i++;
    } else {
      buf += c;
      i++;
    }
  }
  if (buf) out.push(buf);
  return out.map((p, k) => <Fragment key={k}>{p}</Fragment>);
}

function MathText({ tex }) {
  return (
    <span className="math" role="math" aria-label={tex}>
      {renderScripts(texToText(tex.trim()))}
    </span>
  );
}

// $$…$$ becomes a fenced "math" block and $…$ a marked inline code span, so the
// markdown parser never mangles the TeX. Code fences and inline code are left alone.
function prepareMath(md) {
  if (!md.includes('$')) return md;
  return md
    .split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g)
    .map((part, idx) => {
      if (idx % 2) return part;
      return part
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => `\n\n\`\`\`math\n${tex.trim()}\n\`\`\`\n\n`)
        .split(/(`[^`\n]*`)/g)
        .map((seg, j) =>
          j % 2
            ? seg
            : seg.replace(/(^|[^\\$\w])\$(?![\s\d])([^$\n`]+?)(?<!\s)\$(?![\w$])/g, (_, pre, tex) => `${pre}\`${MATH_MARK}${tex}\``),
        )
        .join('');
    })
    .join('');
}

/* ---------- Heading ids (one pass, deterministic, deduplicated) ---------- */

const textOf = (node) =>
  node.type === 'text' ? node.value : (node.children || []).map(textOf).join('');

function rehypeHeadingIds() {
  return (tree) => {
    const seen = new Map();
    const walk = (node) => {
      if (node.type === 'element' && /^h[2-4]$/.test(node.tagName)) {
        node.properties = node.properties || {};
        if (!node.properties.id) {
          const base = slugify(textOf(node)) || 'section';
          const n = seen.get(base) || 0;
          seen.set(base, n + 1);
          node.properties.id = n ? `${base}-${n}` : base;
        }
      }
      (node.children || []).forEach(walk);
    };
    walk(tree);
  };
}

/* ---------- Components ---------- */

function useSectionJump() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  return (id) => {
    scrollToId(id, reduce);
    navigate({ pathname, search: `?h=${encodeURIComponent(id)}` }, { replace: true, preventScrollReset: true });
  };
}

function Heading({ level, id, children }) {
  const Tag = `h${level}`;
  const jump = useSectionJump();
  const { pathname } = useLocation();
  return (
    <Tag id={id}>
      {children}
      {id && (
        <a
          href={`#${pathname}?h=${encodeURIComponent(id)}`}
          className="heading-anchor"
          aria-label="Link to this section"
          onClick={(e) => {
            e.preventDefault();
            jump(id);
          }}
        >
          <Link2 size={15} strokeWidth={1.8} aria-hidden />
        </a>
      )}
    </Tag>
  );
}

function Pre({ node, children, ...props }) {
  const ref = useRef(null);
  const code = node?.children?.find((c) => c.tagName === 'code');
  const cls = [].concat(code?.properties?.className || []).join(' ');
  const lang = /language-([\w+#-]+)/.exec(cls)?.[1];

  if (lang === 'math') {
    return (
      <div className="math-block">
        <MathText tex={textOf(code)} />
      </div>
    );
  }

  return (
    <div className="code-block">
      <div className="code-block__bar">
        <span>{lang || 'code'}</span>
        <CopyButton getText={() => ref.current?.innerText ?? ''} label="Copy code" className="code-copy" iconSize={13} />
      </div>
      <pre ref={ref} {...props}>
        {children}
      </pre>
    </div>
  );
}

function Code({ node, className, children, ...props }) {
  const text = Array.isArray(children) ? children.join('') : String(children ?? '');
  if (text.startsWith(MATH_MARK)) return <MathText tex={text.slice(MATH_MARK.length)} />;
  return (
    <code className={className} {...props}>
      {children}
    </code>
  );
}

function Anchor({ node, href = '', children, ...props }) {
  const jump = useSectionJump();
  // In-page "#section" links would fight the hash router; scroll instead.
  if (href.startsWith('#') && !href.startsWith('#/')) {
    const id = decodeURIComponent(href.slice(1));
    return (
      <a
        href={href}
        onClick={(e) => {
          e.preventDefault();
          jump(id);
        }}
        {...props}
      >
        {children}
      </a>
    );
  }
  const external = /^https?:\/\//.test(href);
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...props}>
      {children}
    </a>
  );
}

function Img({ node, src, alt = '', width, height, ...props }) {
  return <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" {...props} />;
}

function Table({ node, children, ...props }) {
  return (
    <div className="table-wrap" role="region" aria-label="Table" tabIndex={0}>
      <table {...props}>{children}</table>
    </div>
  );
}

const components = {
  h2: ({ node, id, children }) => <Heading level={2} id={id}>{children}</Heading>,
  h3: ({ node, id, children }) => <Heading level={3} id={id}>{children}</Heading>,
  h4: ({ node, id, children }) => <Heading level={4} id={id}>{children}</Heading>,
  pre: Pre,
  code: Code,
  a: Anchor,
  img: Img,
  table: Table,
};

const remarkPlugins = [remarkGfm];
const rehypePlugins = [rehypeRaw, rehypeHeadingIds];

export default function MarkdownRenderer({ content, className = '' }) {
  if (!content) return null;
  return (
    <div className={`prose ${className}`}>
      <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {prepareMath(content)}
      </ReactMarkdown>
    </div>
  );
}
