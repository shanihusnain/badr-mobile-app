import Svg, { Circle } from "react-native-svg";

/** Figma "Group 511" (18×4 dots, rotated 90°): header menu on the rank view. */
export const VerticalDotsIcon = ({
  size = 18,
  color = "#fff",
}: {
  /** Height of the dot column (Figma: 18). */
  size?: number;
  color?: string;
}) => {
  const scale = size / 18;
  const r = 2 * scale;
  const cx = 2 * scale;

  return (
    <Svg width={4 * scale} height={size} viewBox={`0 0 ${4 * scale} ${size}`}>
      <Circle cx={cx} cy={2 * scale} r={r} fill={color} />
      <Circle cx={cx} cy={9 * scale} r={r} fill={color} />
      <Circle cx={cx} cy={16 * scale} r={r} fill={color} />
    </Svg>
  );
};
