import * as React from "react";
import { MoonIcon } from "./MoonIcon";

export const AboutIcon = ({
  size = 24,
  color,
}: {
  size?: number;
  color?: string;
}) => <MoonIcon size={size} color={color} />;
