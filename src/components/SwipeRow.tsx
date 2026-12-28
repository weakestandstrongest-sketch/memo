import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ja } from '../i18n/ja';
import { PinIcon, TrashIcon } from './icons';

/** Width (px) of the button that stays out after a short swipe. */
const BUTTON = 84;
/** How far (px) a finger has to move before we decide between swiping and scrolling. */
const SLOP = 9;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface SwipeRowProps {
  pinned: boolean;
  style?: CSSProperties;
  onPin: () => void;
  onDelete: () => void;
  children: ReactNode;
}

/**
 * One line of the list, like iPhone's Notes: swipe right to pin, swipe left to delete.
 * A short swipe leaves the button out; a long one does it at once.
 * The position is written straight to the element, so the row stays under the finger.
 */
export function SwipeRow({ pinned, style, onPin, onDelete, children }: SwipeRowProps) {
  const ref = useRef<HTMLLIElement>(null);
  const run = useRef({ onPin, onDelete });
  const act = useRef<(what: 'pin' | 'delete') => void>(() => {});
  useEffect(() => {
    run.current = { onPin, onDelete };
  });

  useEffect(() => {
    const li = ref.current;
    if (!li) return;
    let x = 0; // where the row is now (+ is right: the pin shows)
    let g: { x: number; y: number; from: number; on: boolean; lastX: number; lastT: number; v: number } | null = null;
    let far = false;
    let busy = false;
    let swallow = false;
    let timer = 0;

    const place = (to: number, animate: boolean) => {
      x = to;
      li.classList.toggle('is-moving', animate);
      li.classList.toggle('is-swiped', to !== 0);
      li.classList.toggle('is-right', to > 0);
      li.classList.toggle('is-left', to < 0);
      li.style.setProperty('--x', `${to}px`);
      li.style.setProperty('--w', `${Math.abs(to)}px`);
    };
    const setFar = (next: boolean) => {
      far = next;
      li.classList.toggle('is-far', far);
    };
    const close = () => {
      setFar(false);
      place(0, true);
    };

    act.current = (what) => {
      if (busy) return;
      if (what === 'pin') {
        close();
        // let the row slide back before it moves to its new place
        timer = window.setTimeout(() => run.current.onPin(), reduced() ? 0 : 260);
        return;
      }
      busy = true;
      place(-li.clientWidth, true);
      li.style.height = `${li.offsetHeight}px`;
      void li.offsetHeight;
      li.classList.add('is-leaving');
      timer = window.setTimeout(() => run.current.onDelete(), reduced() ? 0 : 300);
    };

    const onStart = (e: TouchEvent) => {
      swallow = false;
      if (busy || e.touches.length !== 1) return void (g = null);
      const p = e.touches[0];
      g = { x: p.clientX, y: p.clientY, from: x, on: false, lastX: p.clientX, lastT: e.timeStamp, v: 0 };
    };
    const onMove = (e: TouchEvent) => {
      if (!g) return;
      const p = e.touches[0];
      const dx = p.clientX - g.x;
      const dy = p.clientY - g.y;
      if (!g.on) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
        if (Math.abs(dx) <= Math.abs(dy)) return void (g = null); // scrolling the list
        g.on = true;
        g.x += Math.sign(dx) * SLOP; // no jump when it starts to follow
      }
      e.preventDefault();
      e.stopPropagation(); // the sheet must not follow too
      const dt = e.timeStamp - g.lastT;
      if (dt > 0) g.v = (p.clientX - g.lastX) / dt;
      g.lastX = p.clientX;
      g.lastT = e.timeStamp;
      place(g.from + p.clientX - g.x, false);
      setFar(Math.abs(x) > li.clientWidth * 0.55);
    };
    const onEnd = (e: TouchEvent) => {
      const was = g;
      g = null;
      if (!was) return;
      if (!was.on) {
        if (x !== 0 && !(e.target as Element).closest('.swipe-action')) {
          swallow = true; // a tap on an opened row only closes it
          close();
        }
        return;
      }
      e.stopPropagation();
      swallow = true;
      if (e.type === 'touchcancel') return close();
      if (far) return act.current(x > 0 ? 'pin' : 'delete');
      const rest = x + was.v * 120; // where the flick would carry it
      if (was.from === 0 ? Math.abs(rest) > BUTTON * 0.55 && rest * x > 0 : rest * was.from > 0 && Math.abs(rest) > BUTTON * 0.55)
        place(x > 0 ? BUTTON : -BUTTON, true);
      else close();
    };
    const onClick = (e: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // Touching anything else puts an opened row back.
    const onOutside = (e: TouchEvent) => {
      if (x !== 0 && !busy && !li.contains(e.target as Node)) close();
    };

    li.addEventListener('touchstart', onStart, { passive: true });
    li.addEventListener('touchmove', onMove, { passive: false });
    li.addEventListener('touchend', onEnd);
    li.addEventListener('touchcancel', onEnd);
    li.addEventListener('click', onClick, true);
    document.addEventListener('touchstart', onOutside, { passive: true });
    return () => {
      window.clearTimeout(timer);
      li.removeEventListener('touchstart', onStart);
      li.removeEventListener('touchmove', onMove);
      li.removeEventListener('touchend', onEnd);
      li.removeEventListener('touchcancel', onEnd);
      li.removeEventListener('click', onClick, true);
      document.removeEventListener('touchstart', onOutside);
    };
  }, []);

  const t = ja.note;
  return (
    <li ref={ref} className="swipe-row" style={style}>
      <button type="button" tabIndex={-1} className="swipe-action is-pin" aria-label={pinned ? t.unpin : t.pin} onClick={() => act.current('pin')}>
        <PinIcon filled={!pinned} size={24} />
      </button>
      <button type="button" tabIndex={-1} className="swipe-action is-delete" aria-label={t.deleteAria} onClick={() => act.current('delete')}>
        <TrashIcon />
      </button>
      {children}
    </li>
  );
}
