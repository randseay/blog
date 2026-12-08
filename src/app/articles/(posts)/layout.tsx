import { ReactNode } from 'react';

import BackLink from '@components/BackLink';
import Blurb from '@components/Blurb';
import PageWrap from '@components/PageWrap';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <PageWrap>
      <div className="flex">
        <BackLink href="/articles">Back to Articles</BackLink>
      </div>
      {children}
      <Blurb />
    </PageWrap>
  );
}
