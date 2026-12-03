import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {SoccerShort} from './soccer-short';

function Root() {
  return (
    <Composition
      id="SoccerShort"
      component={SoccerShort}
      durationInFrames={750}
      fps={30}
      width={1080}
      height={1920}
    />
  );
}

registerRoot(Root);
