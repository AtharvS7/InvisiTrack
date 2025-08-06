/**
 * Content Script for InvisiTrack
 * Scans DOM for tracking pixels and detects fingerprinting attempts
 */

import { FINGERPRINTING_PATTERNS } from '../../utils/constants.js';

class DOMTrackingDetector {
  constructor() {
    this.observedElements = new Set();
    this.fingerprintingAttempts = new Map();
    this.initializeDetection();
  }

  /**
   * Initialize all detection mechanisms
   */
  initializeDetection() {
    // Detect existing tracking pixels
    this.scanForTrackingPixels();
    
    // Set up mutation observer for dynamically added elements
    this.setupMutationObserver();
    
    // Hook into fingerprinting APIs
    this.setupFingerprintingDetection();
    
    // Scan periodically for new elements
    setInterval(() => this.scanForTrackingPixels(), 5000);
  }

  /**
   * Scan the DOM for tracking pixels (1x1 images, invisible elements)
   */
  scanForTrackingPixels() {
    // Find all images
    const images = document.querySelectorAll('img');
    
    images.forEach(img => {
      if (this.observedElements.has(img)) return;
      
      if (this.isTrackingPixel(img)) {
        this.observedElements.add(img);
        this.reportTrackingPixel(img);
      }
    });

    // Check for invisible iframes that might be used for tracking
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(iframe => {
      if (this.observedElements.has(iframe)) return;
      
      if (this.isInvisibleTracker(iframe)) {
        this.observedElements.add(iframe);
        this.reportTrackingPixel(iframe);
      }
    });
  }

  /**
   * Determine if an image element is likely a tracking pixel
   */
  isTrackingPixel(img) {
    // Check dimensions
    const width = img.width || img.naturalWidth || parseInt(img.style.width) || 0;
    const height = img.height || img.naturalHeight || parseInt(img.style.height) || 0;
    
    // 1x1 pixel detection
    if (width === 1 && height === 1) return true;
    
    // Check if image is hidden
    const computedStyle = window.getComputedStyle(img);
    if (computedStyle.display === 'none' || 
        computedStyle.visibility === 'hidden' ||
        computedStyle.opacity === '0') {
      return true;
    }

    // Check for suspicious src patterns
    const src = img.src || '';
    const suspiciousPatterns = [
      /pixel\.(gif|png|jpg)/i,
      /1x1\.(gif|png)/i,
      /transparent\.(gif|png)/i,
      /track/i,
      /beacon/i,
      /collect/i
    ];

    return suspiciousPatterns.some(pattern => pattern.test(src));
  }

  /**
   * Determine if an iframe is an invisible tracker
   */
  isInvisibleTracker(iframe) {
    const width = iframe.width || parseInt(iframe.style.width) || 0;
    const height = iframe.height || parseInt(iframe.style.height) || 0;
    
    // Check if iframe is very small or hidden
    if ((width <= 1 && height <= 1) || width === 0 || height === 0) {
      return true;
    }

    const computedStyle = window.getComputedStyle(iframe);
    if (computedStyle.display === 'none' || 
        computedStyle.visibility === 'hidden' ||
        computedStyle.opacity === '0') {
      return true;
    }

    return false;
  }

  /**
   * Report tracking pixel detection to background script
   */
  reportTrackingPixel(element) {
    const data = {
      type: element.tagName.toLowerCase(),
      src: element.src || element.getAttribute('src') || '',
      width: element.width || element.naturalWidth || 0,
      height: element.height || element.naturalHeight || 0,
      timestamp: Date.now()
    };

    chrome.runtime.sendMessage({
      action: 'pixelDetected',
      data: data
    });

    console.log('[InvisiTrack] Tracking pixel detected:', data);
  }

  /**
   * Set up mutation observer to detect dynamically added tracking elements
   */
  setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if the added node is a tracking pixel
            if (node.tagName === 'IMG' && this.isTrackingPixel(node)) {
              this.observedElements.add(node);
              this.reportTrackingPixel(node);
            }
            
            // Check for tracking pixels in child elements
            const childImages = node.querySelectorAll ? node.querySelectorAll('img') : [];
            childImages.forEach(img => {
              if (!this.observedElements.has(img) && this.isTrackingPixel(img)) {
                this.observedElements.add(img);
                this.reportTrackingPixel(img);
              }
            });
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Set up fingerprinting detection by hooking into relevant APIs
   */
  setupFingerprintingDetection() {
    this.hookCanvasFingerprinting();
    this.hookAudioFingerprinting();
    this.hookWebGLFingerprinting();
  }

  /**
   * Hook into Canvas API to detect fingerprinting attempts
   */
  hookCanvasFingerprinting() {
    const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
    const originalGetImageData = CanvasRenderingContext2D.prototype.getImageData;
    const self = this;

    HTMLCanvasElement.prototype.toDataURL = function(...args) {
      self.recordFingerprintingAttempt('canvas', 'toDataURL');
      return originalToDataURL.apply(this, args);
    };

    CanvasRenderingContext2D.prototype.getImageData = function(...args) {
      self.recordFingerprintingAttempt('canvas', 'getImageData');
      return originalGetImageData.apply(this, args);
    };
  }

  /**
   * Hook into Audio API to detect audio fingerprinting
   */
  hookAudioFingerprinting() {
    const originalCreateOscillator = (window.AudioContext || window.webkitAudioContext)?.prototype?.createOscillator;
    const self = this;

    if (originalCreateOscillator) {
      (window.AudioContext || window.webkitAudioContext).prototype.createOscillator = function(...args) {
        self.recordFingerprintingAttempt('audio', 'createOscillator');
        return originalCreateOscillator.apply(this, args);
      };
    }
  }

  /**
   * Hook into WebGL API to detect WebGL fingerprinting
   */
  hookWebGLFingerprinting() {
    const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
    const self = this;

    WebGLRenderingContext.prototype.getParameter = function(parameter) {
      // Check for fingerprinting-related parameters
      const fingerprintingParams = [
        this.RENDERER,
        this.VENDOR,
        this.VERSION,
        this.SHADING_LANGUAGE_VERSION
      ];

      if (fingerprintingParams.includes(parameter)) {
        self.recordFingerprintingAttempt('webgl', 'getParameter');
      }

      return originalGetParameter.apply(this, arguments);
    };
  }

  /**
   * Record a fingerprinting attempt
   */
  recordFingerprintingAttempt(type, method) {
    const key = `${type}-${method}`;
    const now = Date.now();
    
    if (!this.fingerprintingAttempts.has(key)) {
      this.fingerprintingAttempts.set(key, {
        count: 0,
        firstSeen: now,
        lastSeen: now
      });
    }

    const attempt = this.fingerprintingAttempts.get(key);
    attempt.count++;
    attempt.lastSeen = now;

    // Report to background script if this is a new type or significant activity
    if (attempt.count === 1 || attempt.count % 5 === 0) {
      chrome.runtime.sendMessage({
        action: 'fingerprintingDetected',
        data: {
          type: type,
          method: method,
          count: attempt.count,
          confidence: this.calculateFingerprintingConfidence(type, attempt.count),
          url: window.location.href
        }
      });

      console.log(`[InvisiTrack] ${type} fingerprinting detected:`, method, `(${attempt.count} attempts)`);
    }
  }

  /**
   * Calculate confidence score for fingerprinting detection
   */
  calculateFingerprintingConfidence(type, count) {
    // Base confidence varies by type
    const baseConfidence = {
      canvas: 0.8,
      audio: 0.7,
      webgl: 0.9
    };

    const base = baseConfidence[type] || 0.6;
    
    // Increase confidence with repeated attempts
    const countMultiplier = Math.min(1 + (count - 1) * 0.1, 1.5);
    
    return Math.min(base * countMultiplier, 0.99);
  }
}

// Initialize the DOM tracking detector when the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new DOMTrackingDetector();
  });
} else {
  new DOMTrackingDetector();
}

console.log('[InvisiTrack] Content script initialized');

