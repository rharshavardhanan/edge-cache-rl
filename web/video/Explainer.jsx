import { AbsoluteFill, Sequence } from "remotion";
import {
  Backdrop,
  EvictionScene,
  IdeaScene,
  LfuScene,
  LruScene,
  OutroScene,
  ResultsScene,
  TitleScene,
  WhatIsCacheScene,
} from "./scenes";
import { SCENES, T } from "./theme";

export const Explainer = () => (
  <AbsoluteFill style={{ background: T.bg }}>
    <Sequence name="Backdrop">
      <Backdrop />
    </Sequence>

    <Sequence name="1 Title" from={SCENES.title.from} durationInFrames={SCENES.title.duration}>
      <TitleScene />
    </Sequence>

    <Sequence
      name="2 What is a cache"
      from={SCENES.whatIsCache.from}
      durationInFrames={SCENES.whatIsCache.duration}
    >
      <WhatIsCacheScene />
    </Sequence>

    <Sequence
      name="3 Eviction"
      from={SCENES.eviction.from}
      durationInFrames={SCENES.eviction.duration}
    >
      <EvictionScene />
    </Sequence>

    <Sequence
      name="4 LRU"
      from={SCENES.lruFails.from}
      durationInFrames={SCENES.lruFails.duration}
    >
      <LruScene />
    </Sequence>

    <Sequence
      name="5 LFU trap"
      from={SCENES.lfuTrap.from}
      durationInFrames={SCENES.lfuTrap.duration}
    >
      <LfuScene />
    </Sequence>

    <Sequence
      name="6 The idea"
      from={SCENES.theIdea.from}
      durationInFrames={SCENES.theIdea.duration}
    >
      <IdeaScene />
    </Sequence>

    <Sequence
      name="7 Results"
      from={SCENES.results.from}
      durationInFrames={SCENES.results.duration}
    >
      <ResultsScene />
    </Sequence>

    <Sequence
      name="8 Outro"
      from={SCENES.outro.from}
      durationInFrames={SCENES.outro.duration}
    >
      <OutroScene />
    </Sequence>
  </AbsoluteFill>
);
