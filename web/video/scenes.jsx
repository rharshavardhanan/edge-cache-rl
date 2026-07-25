import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
} from "remotion";
import { Caption, Headline, SceneTag, Slot, SlotRow, Rise, Stage } from "./parts";
import { EASE, EASE_IN_OUT, T } from "./theme";

export const TitleScene = () => {
  const frame = useCurrentFrame();
  return (
    <Stage gap={40}>
      <Rise
        name="Eyebrow"
        delay={0}
        distance={16}
        style={{
          fontFamily: T.mono,
          fontSize: 32,
          letterSpacing: "0.24em",
          textTransform: "uppercase",
          color: T.accent,
        }}
      >
        Undergraduate systems project
      </Rise>
      <Interactive.Div
        name="Title"
        style={{
          fontFamily: T.sans,
          fontSize: 168,
          fontWeight: 600,
          letterSpacing: "-0.045em",
          lineHeight: 1,
          color: T.ink,
          textAlign: "center",
          opacity: interpolate(frame, [6, 34], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          }),
          scale: interpolate(frame, [6, 44], [0.94, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          }),
        }}
      >
        Can a cache
        <br />
        learn what to keep?
      </Interactive.Div>
      <Caption name="Title caption" delay={26}>
        Teaching a cache to choose its own eviction rule, and measuring whether
        that beats the two rules everybody already uses.
      </Caption>
    </Stage>
  );
};

export const WhatIsCacheScene = () => {
  const frame = useCurrentFrame();

  const reqs = [
    { id: "12", at: 46 },
    { id: "07", at: 68 },
    { id: "12", at: 90 },
    { id: "41", at: 112 },
  ];

  return (
    <Stage gap={64}>
      <SceneTag>The setup</SceneTag>
      <Headline name="Cache headline">A cache is a small box</Headline>
      <Caption name="Cache caption" delay={16}>
        Ours holds 125 items out of 10,000. Hits cost 10 ms. Misses cost 200 ms.
      </Caption>

      <Interactive.Div
        name="Slot strip"
        style={{
          display: "flex",
          gap: 22,
          opacity: interpolate(frame, [34, 58], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          }),
        }}
      >
        {reqs.map((r, i) => {
          const filled = frame > r.at;
          return (
            <Slot
              key={i}
              label={filled ? r.id : ""}
              fill={filled ? T.raised : "transparent"}
              border={filled ? T.line : T.line}
              textColor={filled ? T.ink : T.ink3}
              scale={interpolate(
                frame,
                [r.at, r.at + 14],
                [0.88, 1],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.bezier(...EASE),
                },
              )}
            />
          );
        })}
        <Slot label="" fill="transparent" textColor={T.ink3} />
        <Slot label="" fill="transparent" textColor={T.ink3} />
      </Interactive.Div>
    </Stage>
  );
};

export const EvictionScene = () => {
  const frame = useCurrentFrame();
  const evictAt = 74;

  return (
    <Stage gap={64}>
      <SceneTag>The decision</SceneTag>
      <Headline name="Eviction headline">
        When it is full, something has to go
      </Headline>

      <div style={{ display: "flex", gap: 22 }}>
        {["12", "07", "88", "41", "63"].map((id, i) => {
          const isVictim = i === 2;
          return (
            <Slot
              key={id}
              label={id}
              fill={
                isVictim && frame > evictAt
                  ? "rgba(217,89,38,0.14)"
                  : T.raised
              }
              border={
                isVictim && frame > evictAt ? T.lfu : T.line
              }
              textColor={T.ink}
              opacity={
                isVictim
                  ? interpolate(frame, [evictAt + 26, evictAt + 50], [1, 0.18], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.bezier(...EASE),
                    })
                  : 1
              }
              scale={
                isVictim
                  ? interpolate(frame, [evictAt + 26, evictAt + 50], [1, 0.8], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.bezier(...EASE),
                    })
                  : 1
              }
            />
          );
        })}
      </div>

      <Caption name="Eviction caption" delay={96}>
        That one choice, repeated 150,000 times, is the whole problem.
      </Caption>
    </Stage>
  );
};

export const LruScene = () => (
  <Stage gap={56}>
    <SceneTag>Rule one</SceneTag>
    <Headline name="LRU headline" color={T.ink}>
      LRU drops the oldest
    </Headline>
    <Rise
      name="LRU formula"
      delay={20}
      style={{
        fontFamily: T.mono,
        fontSize: 52,
        color: T.lru,
        background: "rgba(57,135,229,0.10)",
        border: `2px solid rgba(57,135,229,0.32)`,
        borderRadius: 20,
        padding: "24px 44px",
      }}
    >
      evict argmin(last_used)
    </Rise>
    <Caption name="LRU caption" delay={36}>
      Simple and fast. It also forgets that an item was requested a thousand
      times, the moment something newer arrives.
    </Caption>
    <Rise
      name="LRU score"
      delay={62}
      style={{
        fontFamily: T.sans,
        fontSize: 74,
        fontWeight: 600,
        color: T.ink,
        letterSpacing: "-0.02em",
      }}
    >
      35.3% hit rate
    </Rise>
  </Stage>
);

export const LfuScene = () => {
  const frame = useCurrentFrame();
  const spikeAt = 58;

  return (
    <Stage gap={52}>
      <SceneTag>Rule two</SceneTag>
      <Headline name="LFU headline">LFU drops the least popular</Headline>

      <Interactive.Div
        name="Viral item"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 20,
          opacity: interpolate(frame, [spikeAt - 14, spikeAt + 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          }),
        }}
      >
        <div
          style={{
            fontFamily: T.mono,
            fontSize: 96,
            fontWeight: 600,
            color: T.lfu,
            letterSpacing: "-0.02em",
          }}
        >
          {Math.round(
            interpolate(frame, [spikeAt, spikeAt + 40], [0, 300], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(...EASE_IN_OUT),
            }),
          )}
        </div>
        <div
          style={{
            fontFamily: T.sans,
            fontSize: 40,
            color: T.ink2,
          }}
        >
          requests for one viral item, then silence
        </div>
      </Interactive.Div>

      <Caption name="LFU caption" delay={106} color={T.ink}>
        Its count never goes down. It now outranks everything, forever, and it
        will never be requested again.
      </Caption>
      <Rise
        name="LFU score"
        delay={132}
        style={{
          fontFamily: T.sans,
          fontSize: 74,
          fontWeight: 600,
          color: T.ink,
          letterSpacing: "-0.02em",
        }}
      >
        31.5% hit rate
      </Rise>
    </Stage>
  );
};

export const IdeaScene = () => {
  const frame = useCurrentFrame();

  const wR = interpolate(frame, [92, 168], [0.55, 0.85], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(...EASE_IN_OUT),
  });
  const wF = 1 - wR;

  return (
    <Stage gap={56}>
      <SceneTag>The idea</SceneTag>
      <Headline name="Idea headline">Do not pick a rule. Learn one.</Headline>

      <Rise
        name="Score formula"
        delay={22}
        style={{
          fontFamily: T.mono,
          fontSize: 54,
          color: T.ink,
          background: T.raised,
          border: `2px solid ${T.line}`,
          borderRadius: 22,
          padding: "30px 50px",
          letterSpacing: "-0.01em",
        }}
      >
        score = <span style={{ color: T.accent }}>w</span>
        <span style={{ color: T.accent, fontSize: 38 }}>R</span> · recency +{" "}
        <span style={{ color: T.accent }}>w</span>
        <span style={{ color: T.accent, fontSize: 38 }}>F</span> · frequency
      </Rise>

      {}
      <Interactive.Div
        name="Weight bars"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 26,
          width: 1000,
          opacity: interpolate(frame, [72, 96], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          }),
        }}
      >
        {[
          { label: "recency", v: wR },
          { label: "frequency", v: wF },
        ].map((b) => (
          <div
            key={b.label}
            style={{ display: "flex", alignItems: "center", gap: 28 }}
          >
            <div
              style={{
                fontFamily: T.mono,
                fontSize: 34,
                color: T.ink2,
                width: 220,
                textAlign: "right",
              }}
            >
              {b.label}
            </div>
            <div
              style={{
                flex: 1,
                height: 26,
                borderRadius: 13,
                background: T.raised,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${b.v * 100}%`,
                  height: "100%",
                  borderRadius: 13,
                  background: T.accent,
                }}
              />
            </div>
            <div
              style={{
                fontFamily: T.mono,
                fontSize: 34,
                color: T.ink,
                width: 110,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {b.v.toFixed(2)}
            </div>
          </div>
        ))}
      </Interactive.Div>

      <Caption name="Idea caption" delay={150}>
        The agent watches its own hit rate and moves the weights. When the hit
        rate falls, it leans harder on recency.
      </Caption>
    </Stage>
  );
};

const RESULT_BARS = [
  { label: "LFU", value: 0.31539667, color: T.lfu, at: 42 },
  { label: "LRU", value: 0.35275667, color: T.lru, at: 42 },
  { label: "Adaptive-RL", value: 0.42952333, color: T.rl, at: 42 },
];

export const ResultsScene = () => {
  const frame = useCurrentFrame();
  const maxV = 0.5;

  return (
    <Stage gap={54}>
      <SceneTag>The measurement</SceneTag>
      <Headline name="Results headline">Mean of two seeds</Headline>

      <Interactive.Div
        name="Result bars"
        style={{ display: "flex", flexDirection: "column", gap: 30, width: 1180 }}
      >
        {RESULT_BARS.map((b) => {
          const grow = interpolate(frame, [b.at, b.at + 64], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          });
          return (
            <div
              key={b.label}
              style={{ display: "flex", alignItems: "center", gap: 30 }}
            >
              <div
                style={{
                  fontFamily: T.sans,
                  fontSize: 40,
                  fontWeight: 500,
                  color: T.ink2,
                  width: 300,
                  textAlign: "right",
                }}
              >
                {b.label}
              </div>
              <div style={{ flex: 1, height: 56, position: "relative" }}>
                <div
                  style={{
                    width: `${(b.value / maxV) * 100 * grow}%`,
                    height: "100%",
                    borderRadius: 12,
                    background: b.color,
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: T.sans,
                  fontSize: 46,
                  fontWeight: 600,
                  color: T.ink,
                  width: 190,
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: "-0.02em",
                }}
              >
                {(b.value * grow * 100).toFixed(1)}%
              </div>
            </div>
          );
        })}
      </Interactive.Div>

      <Caption name="Results caption" delay={140}>
        The learned policy wins by 7.7 points over LRU and 11.4 over LFU.
      </Caption>
      <Rise
        name="Caveat"
        delay={168}
        distance={14}
        style={{
          fontFamily: T.sans,
          fontSize: 36,
          color: T.ink3,
          textAlign: "center",
          maxWidth: 1200,
          lineHeight: 1.4,
        }}
      >
        Two seeds is not enough to put a confidence interval on that, and this
        page says so.
      </Rise>
    </Stage>
  );
};

export const OutroScene = () => (
  <Stage gap={36}>
    <Headline name="Outro headline">One simulator. Four policies.</Headline>
    <Caption name="Outro caption" delay={18}>
      150,000 requests, two seeds, and an honest look at what the numbers do and
      do not support.
    </Caption>
    <Rise
      name="Outro mark"
      delay={40}
      distance={14}
      style={{
        fontFamily: T.mono,
        fontSize: 34,
        letterSpacing: "0.2em",
        textTransform: "uppercase",
        color: T.accent,
        marginTop: 22,
      }}
    >
      Edge Cache RL
    </Rise>
  </Stage>
);

export const Backdrop = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: T.bg }}>
      {}
      <div
        style={{
          position: "absolute",
          width: 1700,
          height: 1700,
          left: "50%",
          top: "50%",
          marginLeft: -850,
          marginTop: -850,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(33,201,141,0.075) 0%, rgba(33,201,141,0) 62%)",
          translate: `${interpolate(frame, [0, 1380], [-140, 140])}px ${interpolate(
            frame,
            [0, 1380],
            [90, -90],
          )}px`,
        }}
      />
      <Sequence name="Vignette" layout="none">
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse at center, rgba(8,9,10,0) 42%, rgba(8,9,10,0.72) 100%)",
          }}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
