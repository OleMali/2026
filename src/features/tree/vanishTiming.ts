/**
 * Delete all: from the bottom up, every photo quietly crumbles into fine dust. It drifts up around the
 * tree and fades, and the last of it makes the star glow. In seconds.
 */
export const WAVE = 0.9
export const BURN = 1
/** From a photo to the star. */
export const FLIGHT = 1.6
export const GLOW_AT = WAVE * 0.8 + BURN * 0.8 + FLIGHT * 0.75
/** Only now are the balls really gone. */
export const GONE_AT = GLOW_AT + 0.2
export const GLOW_FADE = 1
