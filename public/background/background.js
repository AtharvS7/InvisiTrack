/**
 * Background Service Worker for InvisiTrack
 * Handles web request monitoring and tracker detection
 */

import { KNOWN_TRACKERS, TRACKER_CATEGORIES, STORAGE_KEYS } from '../../utils/constants.js';

class TrackerDetectionEngine {
  constructor() {
    this.blockedRequests = new Map();
    this.trackerStats = new Map();
    this.initializeListeners();
  }

  /**
   * Initialize web request and runtime listeners
   */
  initializeListeners() {
    // Listen for web requests
    chrome.webRequest.onBeforeRequest.addListener(
      this.handleWebRequest.bind(this),
      { urls: ["<all_urls>"] },
      ["blocking"]
    );

    // Listen for messages from content scripts
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));

    // Listen for tab updates
    chrome.tabs.onUpdated.addListener(this.handleTabUpdate.bind(this));
  }

  /**
   * Handle incoming web requests and detect trackers
   */
  handleWebRequest(details) {
    const url = new URL(details.url);
    const domain = url.hostname;
    
    // Check if this is a known tracker
    const trackerInfo = this.identifyTracker(domain, details.url);
    
    if (trackerInfo) {
      // Log the tracker detection
      this.logTrackerDetection(details.tabId, trackerInfo, details.url);
      
      // Check if we should block this tracker
      if (this.shouldBlockTracker(trackerInfo)) {
        console.log(`[InvisiTrack] Blocked tracker: ${domain} (${trackerInfo.category})`);
        return { cancel: true };
      }
    }

    return { cancel: false };
  }

  /**
   * Identify if a domain/URL is a known tracker
   */
  identifyTracker(domain, url) {
    // Check analytics trackers
    for (const tracker of KNOWN_TRACKERS.analytics) {
      if (domain.includes(tracker)) {
        return {
          category: TRACKER_CATEGORIES.ANALYTICS,
          name: tracker,
          confidence: 0.95
        };
      }
    }

    // Check ad tracking
    for (const tracker of KNOWN_TRACKERS.adTracking) {
      if (domain.includes(tracker)) {
        return {
          category: TRACKER_CATEGORIES.AD_TRACKING,
          name: tracker,
          confidence: 0.95
        };
      }
    }

    // Check session replay
    for (const tracker of KNOWN_TRACKERS.sessionReplay) {
      if (domain.includes(tracker)) {
        return {
          category: TRACKER_CATEGORIES.SESSION_REPLAY,
          name: tracker,
          confidence: 0.95
        };
      }
    }

    // Check fingerprinting
    for (const tracker of KNOWN_TRACKERS.fingerprinting) {
      if (domain.includes(tracker)) {
        return {
          category: TRACKER_CATEGORIES.FINGERPRINTING,
          name: tracker,
          confidence: 0.95
        };
      }
    }

    // Check for suspicious patterns in URL
    if (this.hasSuspiciousPatterns(url)) {
      return {
        category: TRACKER_CATEGORIES.UNKNOWN,
        name: domain,
        confidence: 0.7
      };
    }

    return null;
  }

  /**
   * Check for suspicious patterns in URLs that might indicate tracking
   */
  hasSuspiciousPatterns(url) {
    const suspiciousPatterns = [
      /pixel\.(gif|png|jpg)/i,
      /track/i,
      /analytics/i,
      /beacon/i,
      /collect/i,
      /1x1\.(gif|png)/i,
      /transparent\.(gif|png)/i
    ];

    return suspiciousPatterns.some(pattern => pattern.test(url));
  }

  /**
   * Determine if a tracker should be blocked
   */
  shouldBlockTracker(trackerInfo) {
    // For now, block all detected trackers except analytics (user preference)
    // This can be made configurable through settings
    return trackerInfo.category !== TRACKER_CATEGORIES.ANALYTICS;
  }

  /**
   * Log tracker detection for statistics and reporting
   */
  async logTrackerDetection(tabId, trackerInfo, url) {
    const timestamp = Date.now();
    const detection = {
      timestamp,
      tabId,
      url,
      domain: new URL(url).hostname,
      category: trackerInfo.category,
      name: trackerInfo.name,
      confidence: trackerInfo.confidence,
      blocked: this.shouldBlockTracker(trackerInfo)
    };

    // Store in local storage
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.TRACKER_HISTORY]);
      const history = result[STORAGE_KEYS.TRACKER_HISTORY] || [];
      history.push(detection);
      
      // Keep only last 1000 detections to prevent storage bloat
      if (history.length > 1000) {
        history.splice(0, history.length - 1000);
      }
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.TRACKER_HISTORY]: history
      });
    } catch (error) {
      console.error('[InvisiTrack] Error storing tracker detection:', error);
    }

    // Update tab-specific stats
    this.updateTabStats(tabId, trackerInfo);
  }

  /**
   * Update statistics for a specific tab
   */
  updateTabStats(tabId, trackerInfo) {
    if (!this.trackerStats.has(tabId)) {
      this.trackerStats.set(tabId, {
        total: 0,
        blocked: 0,
        categories: {}
      });
    }

    const stats = this.trackerStats.get(tabId);
    stats.total++;
    
    if (this.shouldBlockTracker(trackerInfo)) {
      stats.blocked++;
    }

    if (!stats.categories[trackerInfo.category]) {
      stats.categories[trackerInfo.category] = 0;
    }
    stats.categories[trackerInfo.category]++;
  }

  /**
   * Handle messages from content scripts and popup
   */
  async handleMessage(request, sender, sendResponse) {
    switch (request.action) {
      case 'getTabStats':
        const stats = this.trackerStats.get(request.tabId) || {
          total: 0,
          blocked: 0,
          categories: {}
        };
        sendResponse(stats);
        break;

      case 'fingerprintingDetected':
        await this.handleFingerprintingDetection(sender.tab.id, request.data);
        break;

      case 'pixelDetected':
        await this.handlePixelDetection(sender.tab.id, request.data);
        break;

      default:
        console.warn('[InvisiTrack] Unknown message action:', request.action);
    }
  }

  /**
   * Handle fingerprinting detection from content script
   */
  async handleFingerprintingDetection(tabId, data) {
    const trackerInfo = {
      category: TRACKER_CATEGORIES.FINGERPRINTING,
      name: `${data.type} fingerprinting`,
      confidence: data.confidence || 0.8
    };

    await this.logTrackerDetection(tabId, trackerInfo, data.url || 'unknown');
    this.updateTabStats(tabId, trackerInfo);
  }

  /**
   * Handle tracking pixel detection from content script
   */
  async handlePixelDetection(tabId, data) {
    const trackerInfo = {
      category: TRACKER_CATEGORIES.AD_TRACKING,
      name: 'Tracking Pixel',
      confidence: 0.9
    };

    await this.logTrackerDetection(tabId, trackerInfo, data.src);
    this.updateTabStats(tabId, trackerInfo);
  }

  /**
   * Handle tab updates (clear stats when navigating to new page)
   */
  handleTabUpdate(tabId, changeInfo, tab) {
    if (changeInfo.status === 'loading' && changeInfo.url) {
      // Clear stats for this tab when navigating to a new page
      this.trackerStats.delete(tabId);
    }
  }
}

// Initialize the tracker detection engine
const trackerEngine = new TrackerDetectionEngine();

console.log('[InvisiTrack] Background service worker initialized');

