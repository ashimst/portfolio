import './read.css';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from './util';

// Copies text and confirms in place for a moment. The label never changes width
// enough to shift the row: both states share one slot.
export default function CopyButton({ getText, label = 'Copy', className = 'pill-btn', iconSize = 15 }) {
  const [state, setState] = useState('idle');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    const ok = await copyText(typeof getText === 'function' ? getText() : getText);
    setState(ok ? 'done' : 'fail');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };

  return (
    <button type="button" onClick={onClick} className={className} data-state={state}>
      {state === 'done' ? <Check size={iconSize} strokeWidth={2} className="text-accent" aria-hidden /> : <Copy size={iconSize} strokeWidth={1.8} aria-hidden />}
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'fail' ? 'Copy failed' : label}</span>
    </button>
  );
}
