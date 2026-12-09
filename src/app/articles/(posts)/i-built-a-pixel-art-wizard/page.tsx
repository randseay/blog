import { Suspense } from 'react';

import {
  wizardFiles,
  type WizardExample,
} from '@articles/(posts)/i-built-a-pixel-art-wizard/files';
import Editor from '@components/Editor';
import Meta, { MetaProps } from '@components/Meta';
import PageWrap from '@components/PageWrap';
import Prose from '@components/Prose';

import { postMetadata } from '../metadata';
import Content, * as post from './content.mdx';

export const metadata = postMetadata(post);

export default function IBuiltAPixelArtWizardArticle() {
  return (
    <Suspense>
      <PageWrap>
        <Prose>
          <Content
            components={{
              Meta(props: MetaProps) {
                return <Meta {...props} />;
              },
              Editor({ example }: { example: WizardExample }) {
                return <Editor files={wizardFiles[example]} />;
              },
            }}
          />
        </Prose>
      </PageWrap>
    </Suspense>
  );
}
