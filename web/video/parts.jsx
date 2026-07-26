import { Easing, Interactive, interpolate, useCurrentFrame } from "remotion";
import { EASE, T } from "./theme";

export const Rise = ({
  name,
  delay = 0,
  duration = 26,
  distance = 32,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        ...style,
        opacity: interpolate(frame, [delay, delay + duration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(...EASE),
        }),
        translate: interpolate(
          frame,
          [delay, delay + duration],
          [`0px ${distance}px`, "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(...EASE),
          },
        ),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

export const Headline = ({ name, delay = 0, children, color = T.ink }) => (
  <Rise
    name={name}
    delay={delay}
    style={{
      fontFamily: T.sans,
      fontSize: 118,
      fontWeight: 600,
      letterSpacing: "-0.035em",
      lineHeight: 1.04,
      color,
      textAlign: "center",
      textWrap: "balance",
      maxWidth: 1560,
    }}
  >
    {children}
  </Rise>
);

export const Caption = ({ name, delay = 0, children, color = T.ink2 }) => (
  <Rise
    name={name}
    delay={delay}
    distance={20}
    style={{
      fontFamily: T.sans,
      fontSize: 56,
      fontWeight: 400,
      lineHeight: 1.32,
      letterSpacing: "-0.012em",
      color,
      textAlign: "center",
      maxWidth: 1280,
    }}
  >
    {children}
  </Rise>
);

export const Slot = ({
  label,
  fill = T.raised,
  border = T.line,
  scale = 1,
  opacity = 1,
  size = 116,
  textColor = T.ink2,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 22,
      background: fill,
      border: `2px solid ${border}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: T.mono,
      fontSize: 34,
      fontWeight: 500,
      color: textColor,
      flexShrink: 0,
      scale,
      opacity,
    }}
  >
    {label}
  </div>
);

export const SlotRow = ({ children, gap = 22 }) => (
  <div
    style={{
      display: "flex",
      gap,
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {children}
  </div>
);

export const SceneTag = ({ children }) => (
  <Rise
    name="Scene tag"
    delay={2}
    distance={12}
    style={{
      fontFamily: T.mono,
      fontSize: 30,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      color: T.ink3,
    }}
  >
    {children}
  </Rise>
);

export const Stage = ({ children, gap = 52 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      padding: "110px 130px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap,
    }}
  >
    {children}
  </div>
);
