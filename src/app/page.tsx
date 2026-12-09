import { ArrowRightIcon, RssIcon } from '@heroicons/react/24/outline';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';

import { published } from '@articles/(posts)/posts';
import ButtonLink from '@components/ButtonLink';
import DateTimeStamp from '@components/DateTimeStamp';
import IconButton from '@components/IconButton';
import { GitHub, LinkedIn } from '@components/Icons';
import PageWrap from '@components/PageWrap';
import PostEmoji from '@components/PostEmoji';
import Prose from '@components/Prose';
import { Bounceable, Playful, Wavable } from '@components/Playful';
import TaggedWith from '@components/TaggedWith';

function Home() {
  const lastPost = published[0];

  return (
    <main>
      <PageWrap>
        <div className="flex flex-col items-center gap-16 sm:flex-row">
          <Prose>
            <h1>
              Hello! <Wavable label="waving hand">👋</Wavable>
            </h1>

            <p>
              My name is Rand, and I am a husband, father, and software
              engineer. I love collaborating in the space where engineering
              meets design.
            </p>

            <div className="not-prose flex gap-x-6">
              <IconButton
                href="https://github.com/randseay"
                aria-label="GitHub"
              >
                <GitHub className="h-12 w-12" />
              </IconButton>

              <IconButton
                href="https://www.linkedin.com/in/randseay"
                aria-label="LinkedIn"
              >
                <LinkedIn className="h-12 w-12" />
              </IconButton>
            </div>
          </Prose>

          <Image
            src="/2026-11-headshot.jpg"
            alt="Headshot of Rand"
            width={275}
            height={275}
            priority
            className="rounded-full outline-offset-8 outline-amber-500 outline-solid sm:mr-3 dark:outline-blue-300"
          />
        </div>

        <hr className="my-16 w-full border-b border-gray-300 dark:border-gray-700" />

        <Prose>
          <h2>A Little About Me</h2>
          <p>
            I am a staff software engineer with a frontend focus and 13+ years
            of building for the web, deep in React and TypeScript, spanning
            frontend architecture, design systems, and full-stack feature
            development, complemented by 3 years of engineering leadership. At{' '}
            <Link href="https://ngrok.com/">ngrok</Link>, I drove architecture
            and implementation on the front-end platform team, and evolved{' '}
            <Link href="https://mantle.ngrok.com/">Mantle</Link>, ngrok&apos;s
            open-source component library. My background includes leading teams
            at <Link href="https://dispel.com/">Dispel</Link> and nearly five
            years at <Link href="https://cloud.google.com/">Google Cloud</Link>{' '}
            on{' '}
            <Link href="https://cloud.google.com/bigquery">
              Google BigQuery
            </Link>{' '}
            and <Link href="https://kaggle.com">Kaggle</Link>, underscoring my
            ability to lead impactful projects in complex environments.
          </p>

          <p>
            My wife and I and our four kids are in the greater Portland area,
            and love the Pacific Northwest. I enjoy woodworking, cooking{' '}
            <Playful effect="spin" label="frying pan">
              🍳
            </Playful>
            , playing guitar{' '}
            <Playful effect="wiggle" label="guitar">
              🎸
            </Playful>
            , backpacking{' '}
            <Playful effect="bounce" label="backpack">
              🎒
            </Playful>
            , disc golf{' '}
            <Playful effect="throw" label="flying disc">
              🥏
            </Playful>
            , video games{' '}
            <Playful effect="wiggle" label="game controller">
              🎮
            </Playful>
            , and playing basketball{' '}
            <Bounceable label="basketball">🏀</Bounceable> and soccer{' '}
            <Bounceable label="soccer ball">⚽</Bounceable>.
          </p>
          <div className="not-prose inline-flex">
            <ButtonLink href="/about">
              <span className="flex items-center gap-x-1">
                More about me <ArrowRightIcon className="h-5 w-5 stroke-2" />
              </span>
            </ButtonLink>
          </div>
        </Prose>

        <hr className="my-16 w-full border-b border-gray-300 dark:border-gray-700" />

        <Prose>
          <h2 className="flex items-center gap-x-4">
            Latest Article{' '}
            <IconButton href="/rss" aria-label="RSS Feed">
              <RssIcon className="h-10 w-10 stroke-2" />
            </IconButton>
          </h2>

          <div className="flex flex-col gap-y-10">
            {lastPost && !!lastPost.published ? (
              <span className="flex flex-col gap-y-2">
                <span>
                  <Link
                    className="text-2xl font-bold sm:text-3xl"
                    href={lastPost.link}
                  >
                    {lastPost.title}
                  </Link>{' '}
                  <span className="text-2xl sm:text-3xl">
                    <PostEmoji emoji={lastPost.emoji} />
                  </span>
                </span>
                <span className="flex flex-col items-start gap-x-4 gap-y-2 sm:flex-row sm:items-center">
                  <DateTimeStamp date={lastPost.published} />
                  <span className="hidden sm:flex">&bull;</span>
                  <TaggedWith tags={lastPost.tags} />
                </span>
              </span>
            ) : null}
          </div>

          <div className="not-prose mt-8 inline-flex">
            <ButtonLink href="/articles">
              <span className="flex items-center gap-x-1">
                More articles <ArrowRightIcon className="h-5 w-5 stroke-2" />
              </span>
            </ButtonLink>
          </div>
        </Prose>
      </PageWrap>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
