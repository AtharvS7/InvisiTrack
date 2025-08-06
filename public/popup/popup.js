/**
 * Popup JavaScript for InvisiTrack
 * Handles UI interactions and data display
 */

import { TRACKER_CATEGORIES, STORAGE_KEYS } from '../../utils/constants.js';
import { privacyScoreCalculator } from '../../utils/privacy-score.js';

class PopupController {
  constructor() {
    this.currentTabId = null;
    this.trackerData = [];
    this.initializePopup();
  }

  /**
   * Initialize the popup interface
   */
  async initializePopup() {
    try {
      // Show loading state
      this.showLoading(true);

      // Get current tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      this.currentTabId = tabs[0]?.id;

      if (!this.currentTabId) {
        this.showError('Unable to get current tab information');
        return;
      }

      // Load tracker data
      await this.loadTrackerData();
      
      // Update UI
      this.updateUI();
      
      // Set up event listeners
      this.setupEventListeners();

      this.showLoading(false);
    } catch (error) {
      console.error('[InvisiTrack] Error initializing popup:', error);
      this.showError('Failed to load tracker data');
    }
  }

  /**
   * Load tracker data for the current tab
   */
  async loadTrackerData() {
    try {
      // Get tab stats from background script
      const tabStats = await this.sendMessageToBackground({
        action: 'getTabStats',
        tabId: this.currentTabId
      });

      // Get tracker history from storage
      const result = await chrome.storage.local.get([STORAGE_KEYS.TRACKER_HISTORY]);
      const allHistory = result[STORAGE_KEYS.TRACKER_HISTORY] || [];
      
      // Filter history for current tab
      const currentUrl = await this.getCurrentTabUrl();
      const currentDomain = new URL(currentUrl).hostname;
      
      this.trackerData = allHistory.filter(tracker => {
        return tracker.tabId === this.currentTabId || 
               (tracker.domain && tracker.domain === currentDomain);
      });

      // Merge with tab stats
      this.tabStats = tabStats;
    } catch (error) {
      console.error('[InvisiTrack] Error loading tracker data:', error);
      this.trackerData = [];
      this.tabStats = { total: 0, blocked: 0, categories: {} };
    }
  }

  /**
   * Update the popup UI with current data
   */
  updateUI() {
    this.updateStats();
    this.updatePrivacyScore();
    this.updateCategories();
    this.updateRecentDetections();
    this.updateEmptyState();
  }

  /**
   * Update the statistics section
   */
  updateStats() {
    const totalElement = document.getElementById('totalTrackers');
    const blockedElement = document.getElementById('blockedTrackers');
    const allowedElement = document.getElementById('allowedTrackers');

    const total = this.tabStats.total || 0;
    const blocked = this.tabStats.blocked || 0;
    const allowed = total - blocked;

    if (totalElement) totalElement.textContent = total;
    if (blockedElement) blockedElement.textContent = blocked;
    if (allowedElement) allowedElement.textContent = allowed;
  }

  /**
   * Update the privacy score display
   */
  updatePrivacyScore() {
    const scoreResult = privacyScoreCalculator.calculateScore(this.trackerData);
    
    const scoreLetterElement = document.getElementById('scoreLetter');
    if (scoreLetterElement) {
      scoreLetterElement.textContent = scoreResult.grade;
      scoreLetterElement.className = `score-letter grade-${scoreResult.grade.toLowerCase()}`;
    }
  }

  /**
   * Update the categories section
   */
  updateCategories() {
    const categoryListElement = document.getElementById('categoryList');
    if (!categoryListElement) return;

    categoryListElement.innerHTML = '';

    const categories = this.tabStats.categories || {};
    
    if (Object.keys(categories).length === 0) {
      categoryListElement.innerHTML = '<p class="no-categories">No tracker categories detected</p>';
      return;
    }

    Object.entries(categories).forEach(([category, count]) => {
      const categoryElement = this.createCategoryElement(category, count);
      categoryListElement.appendChild(categoryElement);
    });
  }

  /**
   * Create a category element
   */
  createCategoryElement(category, count) {
    const element = document.createElement('div');
    element.className = `category-item ${category}`;
    
    const categoryName = category.replace('-', ' ');
    
    element.innerHTML = `
      <span class="category-name">${categoryName}</span>
      <span class="category-count">${count}</span>
    `;
    
    return element;
  }

  /**
   * Update recent detections list
   */
  updateRecentDetections() {
    const detectionListElement = document.getElementById('detectionList');
    if (!detectionListElement) return;

    detectionListElement.innerHTML = '';

    // Get recent detections (last 5)
    const recentDetections = this.trackerData
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 5);

    if (recentDetections.length === 0) {
      detectionListElement.innerHTML = '<p class="no-detections">No recent detections</p>';
      return;
    }

    recentDetections.forEach(detection => {
      const detectionElement = this.createDetectionElement(detection);
      detectionListElement.appendChild(detectionElement);
    });
  }

  /**
   * Create a detection element
   */
  createDetectionElement(detection) {
    const element = document.createElement('div');
    element.className = 'detection-item';
    
    const name = detection.name || detection.domain || 'Unknown';
    const status = detection.blocked ? 'blocked' : 'allowed';
    
    element.innerHTML = `
      <span class="detection-name">${name}</span>
      <span class="detection-status ${status}">${status}</span>
    `;
    
    return element;
  }

  /**
   * Update empty state visibility
   */
  updateEmptyState() {
    const emptyStateElement = document.getElementById('emptyState');
    const mainContent = document.querySelector('.stats-section');
    
    if (!emptyStateElement || !mainContent) return;

    const hasData = this.trackerData.length > 0 || (this.tabStats && this.tabStats.total > 0);
    
    if (hasData) {
      emptyStateElement.style.display = 'none';
      mainContent.style.display = 'flex';
    } else {
      emptyStateElement.style.display = 'flex';
      mainContent.style.display = 'none';
    }
  }

  /**
   * Set up event listeners for buttons
   */
  setupEventListeners() {
    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.handleRefresh());
    }

    // Dashboard button
    const dashboardBtn = document.getElementById('dashboardBtn');
    if (dashboardBtn) {
      dashboardBtn.addEventListener('click', () => this.handleDashboard());
    }

    // Settings button
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => this.handleSettings());
    }
  }

  /**
   * Handle refresh button click
   */
  async handleRefresh() {
    this.showLoading(true);
    await this.loadTrackerData();
    this.updateUI();
    this.showLoading(false);
  }

  /**
   * Handle dashboard button click
   */
  handleDashboard() {
    // Open dashboard in new tab
    chrome.tabs.create({
      url: chrome.runtime.getURL('dashboard/dashboard.html')
    });
  }

  /**
   * Handle settings button click
   */
  handleSettings() {
    // Open Chrome extension settings
    chrome.runtime.openOptionsPage();
  }

  /**
   * Show/hide loading state
   */
  showLoading(show) {
    const loadingElement = document.getElementById('loadingState');
    const mainContent = document.querySelector('.popup-container > :not(#loadingState)');
    
    if (loadingElement) {
      loadingElement.style.display = show ? 'flex' : 'none';
    }
  }

  /**
   * Show error message
   */
  showError(message) {
    console.error('[InvisiTrack] Popup error:', message);
    // Could implement a toast notification here
  }

  /**
   * Send message to background script
   */
  sendMessageToBackground(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        resolve(response || {});
      });
    });
  }

  /**
   * Get current tab URL
   */
  async getCurrentTabUrl() {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0]?.url || '';
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});

console.log('[InvisiTrack] Popup script loaded');

