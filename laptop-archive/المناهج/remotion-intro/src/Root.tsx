import React from 'react';
import {Composition} from 'remotion';
import {Intro, TOTAL} from './Intro';
export const Root: React.FC = () => (
  <Composition id="Intro" component={Intro} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
);
