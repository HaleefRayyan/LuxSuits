'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, ViewTransition } from 'react';
import { formatPrice } from '../lib/options.js';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// The rack repeats the suits this many times. Whenever it comes to rest it
// jumps, unseen, to the same suit in the middle copy, so it never runs out.
const COPIES = 5;
const MIDDLE = 2;

function Arrow({ flip }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={flip ? 'M15 5 8 12l7 7' : 'm9 5 7 7-7 7'} />
    </svg>
  );
}

// Suits overlapping on an endless rack with the front one larger and the
// others faded. Built on
// native scrolling, so touch has momentum and can be interrupted. Only the
// middle copy is exposed to keyboards and screen readers. id keeps the
// position when the customer comes back.
export function Rack({ suits, id, query = '' }) {
  const total = suits.length;
  const stacked = total > 2;
  const scroller = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const slot = useRef(MIDDLE * total); // card currently in front, counted across copies
  const [front, setFront] = useState(0);
  const storageKey = `rak:${id}`;
  const cards = stacked ? Array.from({ length: COPIES * total }, (_, n) => n) : suits.map((_, n) => n);

  // Distance between cards, and how far neighbors part around the front card.
  const metrics = useCallback(() => {
    const el = scroller.current;
    const shift = parseFloat(getComputedStyle(el).getPropertyValue('--shift'));
    return { step: el.firstElementChild.getBoundingClientRect().width, shift: shift * el.clientWidth / 100 };
  }, []);

  // Positions, sizes and fades every card from the scroll offset, writing
  // styles directly.
  const layout = useCallback(() => {
    const el = scroller.current;
    const { step, shift } = metrics();
    const position = el.scrollLeft / step;
    [...el.children].forEach((li, n) => {
      const away = n - position;
      const near = clamp(away, -1, 1);
      li.style.zIndex = 100 - Math.round(Math.abs(away));
      const card = li.firstElementChild;
      card.style.transform =
        `translate3d(${near * shift}px, ${Math.abs(near) * 12}px, 0) scale(${1.1 - Math.abs(near) * 0.18})`;
      // A white veil rather than opacity, so overlapping cards don't show through.
      card.style.setProperty('--fade', Math.min(Math.abs(away), 2) * 0.25);
    });
    slot.current = clamp(Math.round(position), 0, el.children.length - 1);
    setFront(slot.current % total);
  }, [metrics, total]);

  const goTo = useCallback((n, smooth = true) => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.current.scrollTo({ left: n * metrics().step, behavior: smooth && !still ? 'smooth' : 'instant' });
  }, [metrics]);

  useIsomorphicLayoutEffect(() => {
    if (!stacked) return undefined;
    const el = scroller.current;
    const saved = suits.findIndex((s) => s.slug === sessionStorage.getItem(storageKey));
    slot.current = MIDDLE * total + Math.max(saved, 0);
    goTo(slot.current, false);
    layout();

    let frame = 0;
    let rest = 0;
    let touching = false;
    const settle = () => {
      if (touching || drag.current) return;
      delete el.dataset.dragging;
      const home = MIDDLE * total + (slot.current % total);
      if (home !== slot.current && Math.abs(el.scrollLeft - slot.current * metrics().step) < 2) {
        goTo(home, false);
        layout();
      }
    };
    const waitForRest = () => { clearTimeout(rest); rest = setTimeout(settle, 140); };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
      waitForRest();
    };
    const onTouchStart = () => { touching = true; };
    const onTouchEnd = (event) => { touching = event.touches.length > 0; waitForRest(); };
    const resize = new ResizeObserver(() => { goTo(slot.current, false); layout(); });
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    resize.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      resize.disconnect();
    };
  }, [suits, total, stacked, storageKey, goTo, layout, metrics]);

  // Touch uses native scrolling; only the mouse needs dragging.
  function onPointerDown(event) {
    suppressClick.current = false;
    if (!stacked || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = { x: event.clientX, left: scroller.current.scrollLeft, lastX: event.clientX, lastTime: event.timeStamp, speed: 0 };
  }

  function onPointerMove(event) {
    const d = drag.current;
    if (!d) return;
    if (event.buttons === 0) { onPointerUp(); return; }
    const el = scroller.current;
    const dx = event.clientX - d.x;
    if (!suppressClick.current) {
      if (Math.abs(dx) < 6) return;
      suppressClick.current = true;
      el.setPointerCapture(event.pointerId);
      el.dataset.dragging = '';
    }
    // The front card moves further than the scroll offset; undo that so it
    // stays under the pointer.
    const { step, shift } = metrics();
    el.scrollLeft = d.left - dx * (step / (step + shift));
    const elapsed = event.timeStamp - d.lastTime;
    if (elapsed > 0) d.speed = (event.clientX - d.lastX) / elapsed;
    d.lastX = event.clientX;
    d.lastTime = event.timeStamp;
  }

  // Settles on a card; snapping returns once the rack is at rest.
  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (!d || !suppressClick.current) return;
    goTo(Math.round(scroller.current.scrollLeft / metrics().step - clamp(d.speed, -2, 2)));
  }

  function onClick(event, n) {
    const viaKeyboard = event.detail === 0;
    if (suppressClick.current && !viaKeyboard) {
      event.preventDefault();
      suppressClick.current = false;
      return;
    }
    if (stacked && n !== slot.current && !viaKeyboard && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      goTo(n);
      return;
    }
    sessionStorage.setItem(storageKey, suits[n % total].slug);
  }

  const href = (suit) => `/suits/${suit.slug}${query}`;
  const current = suits[front] ?? suits[0];

  return (
    <div className="rack" data-stacked={stacked || undefined}>
      <ul
        ref={scroller}
        className="rack-cards"
        aria-label="Rak setelan"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {cards.map((n) => {
          const suit = suits[n % total];
          const real = !stacked || Math.floor(n / total) === MIDDLE;
          const photo = (
            <span className="photo">
              {suit.photo && <Image src={suit.photo} alt="" fill draggable={false} loading="eager" sizes="(max-width: 800px) 52vw, 264px" />}
            </span>
          );
          return (
            <li key={n} aria-hidden={real ? undefined : true}>
              <Link
                href={href(suit)}
                prefetch={real ? undefined : false}
                draggable={false}
                tabIndex={real ? undefined : -1}
                className="rack-card"
                data-front={(stacked && n % total === front) || undefined}
                aria-label={`${suit.name}, ${formatPrice(suit.rental_price)} per acara`}
                onClick={(event) => onClick(event, n)}
                onFocus={(event) => {
                  if (stacked && event.currentTarget.matches(':focus-visible')) goTo(n);
                }}
              >
                {real
                  ? <ViewTransition name={`suit-${suit.slug}`} share="morph" default="none">{photo}</ViewTransition>
                  : photo}
                {!stacked && <span className="rack-label">{suit.name}<br />{formatPrice(suit.rental_price)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      {stacked && (
        <div className="rack-caption">
          <button type="button" className="icon-button" aria-label="Setelan sebelumnya" onClick={() => goTo(slot.current - 1)}><Arrow flip /></button>
          <div className="rack-title" aria-live="polite">
            <p className="rack-name">{current.name}</p>
            <p>{formatPrice(current.rental_price)} per acara</p>
          </div>
          <button type="button" className="icon-button" aria-label="Setelan berikutnya" onClick={() => goTo(slot.current + 1)}><Arrow /></button>
          <Link
            href={href(current)}
            className="button"
            aria-label={`Lihat setelan ${current.name}`}
            onClick={() => sessionStorage.setItem(storageKey, current.slug)}
          >
            Lihat setelan
          </Link>
        </div>
      )}
    </div>
  );
}
