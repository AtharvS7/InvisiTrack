/**
 * Constants for InvisiTrack Chrome Extension
 */

// Tracker categories
export const TRACKER_CATEGORIES = {
  ANALYTICS: 'analytics',
  AD_TRACKING: 'ad-tracking',
  FINGERPRINTING: 'fingerprinting',
  SESSION_REPLAY: 'session-replay',
  SOCIAL_MEDIA: 'social-media',
  UNKNOWN: 'unknown'
};

// Known tracker domains and patterns
export const KNOWN_TRACKERS = {
  analytics: [
    'google-analytics.com',
    'googletagmanager.com',
    'adobe.com',
    'omniture.com',
    'mixpanel.com',
    'segment.com',
    'amplitude.com'
  ],
  adTracking: [
    'doubleclick.net',
    'googlesyndication.com',
    'facebook.com/tr',
    'adsystem.com',
    'amazon-adsystem.com',
    'outbrain.com',
    'taboola.com'
  ],
  sessionReplay: [
    'hotjar.com',
    'fullstory.com',
    'logrocket.com',
    'smartlook.com',
    'mouseflow.com',
    'crazyegg.com'
  ],
  fingerprinting: [
    'fingerprintjs.com',
    'maxmind.com',
    'trustpilot.com'
  ]
};

// Fingerprinting detection patterns
export const FINGERPRINTING_PATTERNS = {
  canvas: [
    'getContext',
    'toDataURL',
    'getImageData',
    'fillText',
    'strokeText'
  ],
  audio: [
    'AudioContext',
    'webkitAudioContext',
    'createOscillator',
    'createAnalyser'
  ],
  webgl: [
    'getParameter',
    'getSupportedExtensions',
    'getExtension',
    'WEBGL_debug_renderer_info'
  ]
};

// Privacy score thresholds
export const PRIVACY_SCORES = {
  A: { min: 90, max: 100 },
  B: { min: 80, max: 89 },
  C: { min: 70, max: 79 },
  D: { min: 60, max: 69 },
  E: { min: 50, max: 59 },
  F: { min: 0, max: 49 }
};

// Storage keys
export const STORAGE_KEYS = {
  BLOCKED_TRACKERS: 'blockedTrackers',
  PRIVACY_REPORTS: 'privacyReports',
  SETTINGS: 'settings',
  TRACKER_HISTORY: 'trackerHistory'
};

