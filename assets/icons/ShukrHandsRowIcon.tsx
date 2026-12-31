import * as React from "react";
import Svg, { G, Path, Defs, ClipPath } from "react-native-svg";
import { Colors } from "@/constants/theme";

/** Shukr: open hands with heart (Figma My Day row icon). */
export const ShukrHandsRowIcon = ({
  color = Colors.light.white,
  size = 20,
}: {
  color?: string;
  size?: number;
}) => (
  <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
    <G fill={color} clipPath="url(#shukrHandsRowClip)">
      <Path d="M12.356 3.333c1.666-1.471-.617-4.084-2.354-2.346-1.746-1.75-4.021.875-2.355 2.346l2.354 2.358 2.359-2.358h-.004ZM17.918 11.25a.833.833 0 0 0-.834.833v-3.75a.833.833 0 0 0-1.666 0v-1.25a.833.833 0 1 0-1.667 0v.834a.833.833 0 0 0-1.667 0v1.25a.833.833 0 0 0-1.666 0c0 8.595-.113 7.275.275 8.05a5.3 5.3 0 0 1 .558 2.366h6.25a3.204 3.204 0 0 1 .625-2.083c.787-1.054.625-1.62.625-5.417a.834.834 0 0 0-.834-.833Zm-.417 3.333a.417.417 0 0 1-.417.417h-.833A1.25 1.25 0 0 0 15 16.25a.416.416 0 0 1-.417.417c-.95 0-.27-2.5 1.667-2.5h.416v-.834a.417.417 0 1 1 .834 0v1.25ZM7.917 9.167v-1.25a.833.833 0 0 0-1.667 0v-.834a.833.833 0 0 0-1.667 0v1.25a.833.833 0 0 0-1.666 0v3.75a.833.833 0 1 0-1.667 0v3.542c0 1.875 1.25 1.788 1.25 3.958h6.25a5.866 5.866 0 0 1 .833-2.916c0-8.067.1-7.754-.245-8.088a.833.833 0 0 0-1.421.588Zm-2.5 7.5A.416.416 0 0 1 5 16.25 1.25 1.25 0 0 0 3.75 15h-.833a.416.416 0 0 1-.417-.417v-1.25a.417.417 0 0 1 .833 0v.834h.417c1.946 0 2.612 2.5 1.667 2.5Z" />
    </G>
    <Defs>
      <ClipPath id="shukrHandsRowClip">
        <Path fill="#fff" d="M0 0h20v20H0z" />
      </ClipPath>
    </Defs>
  </Svg>
);
