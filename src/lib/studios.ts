import { type CSSProperties } from "react";

export type Studio = {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
};

/**
 * Gives every studio a stable abstract cover without an image upload flow.
 * The same title always produces the same gradient.
 */
export function studioCoverStyle(title: string): CSSProperties {
  const seed = [...title].reduce(
    (hash, character) => (hash * 31 + (character.codePointAt(0) ?? 0)) % 360,
    7,
  );
  const startHue = seed;
  const endHue = (seed + 95) % 360;

  return {
    backgroundImage: `linear-gradient(135deg, hsl(${startHue} 72% 52%), hsl(${endHue} 60% 24%))`,
  };
}
