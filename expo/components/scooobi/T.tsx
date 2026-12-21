import { Text, type TextProps } from "react-native";

import { cn } from "@/lib/utils";

const faces = { regular: "font-inter", medium: "font-inter-medium", bold: "font-inter-bold", black: "font-inter-black" };

/** Scooobi's text: Inter, white on the black ground unless the caller sets a colour. */
export function T({ weight = "regular", className, ...props }: TextProps & { weight?: keyof typeof faces }) {
  return <Text className={cn("text-[15px] text-foreground", faces[weight], className)} {...props} />;
}
