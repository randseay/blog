import { Suspense } from 'react';

import Meta, { MetaProps } from '@components/Meta';
import PageWrap from '@components/PageWrap';
import Prose from '@components/Prose';

import { postMetadata } from '../metadata';
import Content, * as post from './content.mdx';

export const metadata = postMetadata(post);

export default function GravityWellOfSuccessArticle() {
  return (
    <Suspense>
      <PageWrap>
        <Prose>
          <Content
            components={{
              Meta(props: MetaProps) {
                return <Meta {...props} />;
              },
            }}
          />
        </Prose>
      </PageWrap>
    </Suspense>
  );
}
