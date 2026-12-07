import Image from 'next/image';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { formatPrice } from '../lib/options.js';

export function SuitGrid({ suits, query = '' }) {
  return (
    <ul className="grid">
      {suits.map((suit) => (
        <li key={suit.slug}>
          <Link href={`/suits/${suit.slug}${query}`} className="card">
            <ViewTransition name={`suit-${suit.slug}`} share="morph" default="none">
              <span className="photo">
                {suit.photo && <Image src={suit.photo} alt="" fill sizes="(max-width: 800px) 50vw, 400px" />}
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
