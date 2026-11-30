import * as React from "react";
import Svg, { Path } from "react-native-svg";
export const Forwardchevron = ({
  size = 20,
  opacity = 1,
}: {
  size?: number;
  opacity?: number;
}) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    opacity={opacity}
  >
    <Path
      stroke="#fff"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.2}
      d="m8 14 4-4-4-4"
    />
  </Svg>
);
