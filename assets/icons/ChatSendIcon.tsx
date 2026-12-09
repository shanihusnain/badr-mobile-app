import Svg, { Path, type SvgProps } from "react-native-svg";

type ChatSendIconProps = SvgProps & {
  size?: number;
  color?: string;
};

export default function ChatSendIcon({
  size = 20,
  color = "#8B8B8B",
  ...props
}: ChatSendIconProps) {
  return (
    <Svg width={size} height={size} fill="none" {...props}>
      <Path
        fill={color}
        d="M16.95 7.767 5.285 1.933a2.5 2.5 0 0 0-3.4 3.25l2 4.475a.883.883 0 0 1 0 .684l-2 4.475a2.5 2.5 0 0 0 2.283 3.516c.39-.004.775-.095 1.125-.266l11.667-5.834a2.5 2.5 0 0 0 0-4.466h-.008Zm-.741 2.975L4.542 16.575a.833.833 0 0 1-1.125-1.083l1.992-4.475c.026-.06.048-.121.067-.184h5.741a.834.834 0 0 0 0-1.666H5.476a1.667 1.667 0 0 0-.067-.184L3.417 4.508a.833.833 0 0 1 1.125-1.083L16.21 9.258a.834.834 0 0 1 0 1.484Z"
      />
    </Svg>
  );
}
