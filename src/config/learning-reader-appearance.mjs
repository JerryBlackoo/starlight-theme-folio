/**
 * Application-owned reading defaults: preserve the four observed paper palettes
 * and the two native font choices without changing the reusable theme.
 */
export const learningReaderAppearance = {
  prefs: true,
  accents: ["gray", "green", "cream", "dark"],
  fonts: { default: { cjk: "hei", latin: "mono" } },
};
