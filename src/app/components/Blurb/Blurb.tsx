import Image from 'next/image';
import Link from 'next/link';

import { Wavable } from '@components/Playful';
import Prose from '@components/Prose';

export default function Blurb() {
  return (
    <div className="flex flex-col items-center gap-10 border-t-2 border-gray-200/80 pt-10 sm:flex-row dark:border-gray-800">
      <div>
        <Image
          src="/2026-11-headshot.jpg"
          alt="Headshot of Rand"
          width={150}
          height={150}
          priority
          className="flex-none rounded-full outline-offset-8 outline-amber-500 outline-solid sm:mr-3 dark:outline-blue-300"
        />
      </div>
      <Prose>
        <h3>Written by Rand Seay</h3>
        <p>
          <Wavable label="waving hand">👋</Wavable> Hi! I&apos;m a husband,
          father, and frontend engineer. I love collaborating in the space where
          engineering meets design. Learn more{' '}
          <Link href="/about">about me</Link>.
        </p>
      </Prose>
    </div>
  );
}
