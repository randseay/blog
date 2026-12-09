import BackLink from '@components/BackLink';
import PageWrap from '@components/PageWrap';
import Prose from '@components/Prose';

import { pageMetadata } from '../site';
import Content from './content.mdx';

export const metadata = pageMetadata({ path: '/about', title: 'About' });

export default function About() {
  return (
    <PageWrap>
      <div className="mb-16 flex">
        <BackLink href="/">Back Home</BackLink>
      </div>
      <Prose className="px-4">
        <Content />
      </Prose>
    </PageWrap>
  );
}
