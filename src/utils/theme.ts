// Design-system från specifikationen
export const COLORS = {
  primaryGreen: '#2F4631',   // Buttons, ikonfill
  leafAccent: '#5E7B4E',     // Progress, chips
  softCream: '#F7F4F0',      // Bakgrund
  inkBlack: '#1A1A1A',       // Primär text
  errorRed: '#D5483E',       // Fel, varning
  successMint: '#99C9A0',    // Bekräftelser
};

// Spacing skala (8-punkts)
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
  xxxl: 64,
};

// Radier för komponenter
export const RADIUS = {
  button: 12,
  card: 16,
  chip: 99, // pill
};

// Elevation
export const ELEVATION = {
  button: 2,
  card: 4,
};

// Typography med Poppins (modernt typsnitt för 2025)
export const TYPOGRAPHY = {
  h1: {
    fontFamily: 'Poppins-Bold',
    fontSize: 32,
    lineHeight: 40,
  },
  h2: {
    fontFamily: 'Poppins-SemiBold',
    fontSize: 24,
    lineHeight: 32,
  },
  body: {
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    lineHeight: 18,
  },
};