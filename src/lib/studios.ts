import { type CSSProperties } from "react";

export type Studio = {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
  memberIds: string[];
};

export function isStudioOwnedBy(studio: Studio, musicianId: string) {
  return studio.ownerId === musicianId;
}

export function isStudioMember(studio: Studio, musicianId: string) {
  return studio.memberIds.includes(musicianId);
}

/**
 * The owner and every musician who accepted an invitation can open a studio.
 */
export function canOpenStudio(studio: Studio, musicianId: string) {
  return (
    isStudioOwnedBy(studio, musicianId) || isStudioMember(studio, musicianId)
  );
}

/**
 * Records an accepted invitation. Membership is idempotent, and the owner is
 * never listed among the members.
 */
export function addStudioMember(studio: Studio, musicianId: string): Studio {
  if (
    isStudioOwnedBy(studio, musicianId) ||
    isStudioMember(studio, musicianId)
  ) {
    return studio;
  }

  return { ...studio, memberIds: [...studio.memberIds, musicianId] };
}

/**
 * Gives every studio a stable abstract cover without an image upload flow.
 * The same title always produces the same gradient.
 */
export function studioCoverStyle(title: string): CSSProperties {
  let seed = 7;

  for (const character of title) {
    seed = (seed * 31 + (character.codePointAt(0) ?? 0)) % 360;
  }

  const startHue = seed;
  const endHue = (seed + 95) % 360;

  return {
    backgroundImage: `linear-gradient(135deg, hsl(${startHue} 72% 52%), hsl(${endHue} 60% 24%))`,
  };
}
