import Image from 'next/image';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { formatPrice } from '../lib/options.js';

// eager: how many photos at the top load straight away.
export function SuitGrid({ suits, query = '', eager = 0 }) {
  return (
    <ul className="grid">
      {suits.map((suit, i) => (
        <li key={suit.slug}>
          <Link href={`/suits/${suit.slug}${query}`} className="card">
            <ViewTransition name={`suit-${suit.slug}`} share="morph" default="none">
              <span className="photo">
                {suit.photo && <Image src={suit.photo} alt="" fill loading={i < eager ? 'eager' : undefined} sizes="(max-width: 800px) 50vw, 400px" />}
              </span>
            </ViewTransition>
            <strong>{suit.name}</strong>
            <span className="muted">{formatPrice(suit.rental_price)} per acara</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
