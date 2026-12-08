import { Colors } from "@/constants/theme";
import Svg, { Path } from "react-native-svg";

/** Figma "icons / closeMicro" — 16×16 stroked ×. */
export const CloseMicroIcon = ({
  color = Colors.light.white,
  size = 16,
}: {
  color?: string;
  size?: number;
}) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path
        d="M3 3L13 13"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      <Path
        d="M13 3L3 13"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
};
