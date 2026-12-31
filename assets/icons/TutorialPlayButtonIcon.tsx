import * as React from "react";
import Svg, { Circle, Path } from "react-native-svg";

/** Figma "Group 1000002317": 29×29 play button on the Getting Started video card. */
export const TutorialPlayButtonIcon = () => (
  <Svg width={29} height={29} viewBox="0 0 29 29" fill="none">
    <Circle opacity={0.1} cx={14.5} cy={14.5} r={14.5} fill="white" />
    <Path
      d="M12.3749 10.8562C11.8974 10.8751 11.459 11.2647 11.459 11.7896V18.2097C11.459 18.9096 12.2387 19.3688 12.851 19.0296L18.6444 15.8196C19.2743 15.4705 19.2743 14.5288 18.6444 14.1798L12.851 10.9697C12.6979 10.8849 12.5341 10.8499 12.3749 10.8562Z"
      fill="white"
    />
  </Svg>
);
