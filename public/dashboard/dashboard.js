/**
 * Dashboard JavaScript for InvisiTrack
 * Handles data visualization and analytics
 */

import { STORAGE_KEYS, TRACKER_CATEGORIES } from '../../utils/constants.js';
import { privacyScoreCalculator } from '../../utils/privacy-score.js';

class DashboardController {
  constructor() {
    this.trackerHistory = [];
    this.charts = {};
    this.initializeDashboard();
  }

  /**
   * Initialize the dashboard
   */
  async initializeDashboard() {
    try {
      this.showLoading(true);
      
      await this.loadData();
      this.updateOverviewCards();
      this.initializeCharts();
      this.updateDomainLists();
      this.updateRecentActivity();
      this.setupEventListeners();
      
      this.showLoading(false);
    } catch (error) {
      console.error('[InvisiTrack] Error initializing dashboard:', error);
      this.showLoading(false);
    }
  }

  /**
   * Load data from storage
   */
  async loadData() {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.TRACKER_HISTORY]);
      this.trackerHistory = result[STORAGE_KEYS.TRACKER_HISTORY] || [];
    } catch (error) {
      console.error('[InvisiTrack] Error loading data:', error);
      this.trackerHistory = [];
    }
  }

  /**
   * Update overview cards with statistics
   */
  updateOverviewCards() {
    const stats = this.calculateOverviewStats();
    
    // Update total blocked
    const totalBlockedElement = document.getElementById('totalBlocked');
    if (totalBlockedElement) {
      totalBlockedElement.textContent = stats.totalBlocked.toLocaleString();
    }

    // Update total detected
    const totalDetectedElement = document.getElementById('totalDetected');
    if (totalDetectedElement) {
      totalDetectedElement.textContent = stats.totalDetected.toLocaleString();
    }

    // Update websites analyzed
    const websitesAnalyzedElement = document.getElementById('websitesAnalyzed');
    if (websitesAnalyzedElement) {
      websitesAnalyzedElement.textContent = stats.websitesAnalyzed.toLocaleString();
    }

    // Update average privacy score
    const avgPrivacyScoreElement = document.getElementById('avgPrivacyScore');
    if (avgPrivacyScoreElement) {
      avgPrivacyScoreElement.textContent = stats.avgPrivacyScore;
    }

    // Update change indicators
    this.updateChangeIndicators(stats);
  }

  /**
   * Calculate overview statistics
   */
  calculateOverviewStats() {
    const now = Date.now();
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
    
    const totalDetected = this.trackerHistory.length;
    const totalBlocked = this.trackerHistory.filter(t => t.blocked).length;
    
    // Get unique domains
    const uniqueDomains = new Set(this.trackerHistory.map(t => t.domain));
    const websitesAnalyzed = uniqueDomains.size;
    
    // Calculate average privacy score (simplified)
    const avgScore = this.calculateAveragePrivacyScore();
    
    // Weekly changes
    const weeklyData = this.trackerHistory.filter(t => t.timestamp >= oneWeekAgo);
    const weeklyDetected = weeklyData.length;
    const weeklyBlocked = weeklyData.filter(t => t.blocked).length;
    const weeklyDomains = new Set(weeklyData.map(t => t.domain)).size;
    
    return {
      totalDetected,
      totalBlocked,
      websitesAnalyzed,
      avgPrivacyScore: avgScore,
      weeklyDetected,
      weeklyBlocked,
      weeklyDomains
    };
  }

  /**
   * Calculate average privacy score across all analyzed domains
   */
  calculateAveragePrivacyScore() {
    const domainGroups = this.groupTrackersByDomain();
    const scores = [];
    
    Object.values(domainGroups).forEach(trackers => {
      const scoreResult = privacyScoreCalculator.calculateScore(trackers);
      scores.push(scoreResult.score);
    });
    
    if (scores.length === 0) return 'A';
    
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return privacyScoreCalculator.getGradeFromScore(avgScore);
  }

  /**
   * Group trackers by domain
   */
  groupTrackersByDomain() {
    const groups = {};
    
    this.trackerHistory.forEach(tracker => {
      const domain = tracker.domain || 'unknown';
      if (!groups[domain]) {
        groups[domain] = [];
      }
      groups[domain].push(tracker);
    });
    
    return groups;
  }

  /**
   * Update change indicators
   */
  updateChangeIndicators(stats) {
    // Blocked change
    const blockedChangeElement = document.getElementById('blockedChange');
    if (blockedChangeElement) {
      blockedChangeElement.textContent = `+${stats.weeklyBlocked} this week`;
      blockedChangeElement.className = 'card-change positive';
    }

    // Detected change
    const detectedChangeElement = document.getElementById('detectedChange');
    if (detectedChangeElement) {
      detectedChangeElement.textContent = `+${stats.weeklyDetected} this week`;
    }

    // Websites change
    const websitesChangeElement = document.getElementById('websitesChange');
    if (websitesChangeElement) {
      websitesChangeElement.textContent = `+${stats.weeklyDomains} this week`;
    }
  }

  /**
   * Initialize charts
   */
  initializeCharts() {
    this.initializeTimelineChart();
    this.initializeCategoryChart();
  }

  /**
   * Initialize timeline chart
   */
  initializeTimelineChart() {
    const ctx = document.getElementById('timelineChart');
    if (!ctx) return;

    const timelineData = this.prepareTimelineData(7); // Last 7 days by default
    
    this.charts.timeline = new Chart(ctx, {
      type: 'line',
      data: {
        labels: timelineData.labels,
        datasets: [
          {
            label: 'Trackers Detected',
            data: timelineData.detected,
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            tension: 0.4
          },
          {
            label: 'Trackers Blocked',
            data: timelineData.blocked,
            borderColor: '#059669',
            backgroundColor: 'rgba(5, 150, 105, 0.1)',
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  /**
   * Initialize category chart
   */
  initializeCategoryChart() {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    const categoryData = this.prepareCategoryData();
    
    this.charts.category = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: categoryData.labels,
        datasets: [{
          data: categoryData.values,
          backgroundColor: [
            '#3b82f6', // Analytics
            '#ef4444', // Ad Tracking
            '#8b5cf6', // Fingerprinting
            '#f59e0b', // Session Replay
            '#10b981', // Social Media
            '#6b7280'  // Unknown
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
          }
        }
      }
    });
  }

  /**
   * Prepare timeline data for chart
   */
  prepareTimelineData(days) {
    const now = new Date();
    const labels = [];
    const detected = [];
    const blocked = [];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      
      const dayStart = new Date(date);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(date);
      dayEnd.setHours(23, 59, 59, 999);
      
      const dayData = this.trackerHistory.filter(t => 
        t.timestamp >= dayStart.getTime() && t.timestamp <= dayEnd.getTime()
      );
      
      labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      detected.push(dayData.length);
      blocked.push(dayData.filter(t => t.blocked).length);
    }
    
    return { labels, detected, blocked };
  }

  /**
   * Prepare category data for chart
   */
  prepareCategoryData() {
    const categories = {};
    
    this.trackerHistory.forEach(tracker => {
      const category = tracker.category || TRACKER_CATEGORIES.UNKNOWN;
      categories[category] = (categories[category] || 0) + 1;
    });
    
    const labels = Object.keys(categories).map(cat => 
      cat.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())
    );
    const values = Object.values(categories);
    
    return { labels, values };
  }

  /**
   * Update domain lists
   */
  updateDomainLists() {
    this.updateTopTrackedDomains();
    this.updateTopBlockedTrackers();
  }

  /**
   * Update top tracked domains list
   */
  updateTopTrackedDomains() {
    const domainCounts = {};
    
    this.trackerHistory.forEach(tracker => {
      const domain = tracker.domain || 'unknown';
      domainCounts[domain] = (domainCounts[domain] || 0) + 1;
    });
    
    const sortedDomains = Object.entries(domainCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    const listElement = document.getElementById('topTrackedDomains');
    if (!listElement) return;
    
    listElement.innerHTML = '';
    
    sortedDomains.forEach(([domain, count]) => {
      const item = this.createDomainItem(domain, count, 'tracked');
      listElement.appendChild(item);
    });
  }

  /**
   * Update top blocked trackers list
   */
  updateTopBlockedTrackers() {
    const blockedCounts = {};
    
    this.trackerHistory
      .filter(t => t.blocked)
      .forEach(tracker => {
        const name = tracker.name || tracker.domain || 'unknown';
        blockedCounts[name] = (blockedCounts[name] || 0) + 1;
      });
    
    const sortedTrackers = Object.entries(blockedCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
    
    const listElement = document.getElementById('topBlockedTrackers');
    if (!listElement) return;
    
    listElement.innerHTML = '';
    
    sortedTrackers.forEach(([name, count]) => {
      const item = this.createDomainItem(name, count, 'blocked');
      listElement.appendChild(item);
    });
  }

  /**
   * Create domain item element
   */
  createDomainItem(name, count, type) {
    const item = document.createElement('div');
    item.className = 'domain-item';
    
    item.innerHTML = `
      <div class="domain-info">
        <div class="domain-name">${name}</div>
        <div class="domain-category">${type}</div>
      </div>
      <div class="domain-count">${count}</div>
    `;
    
    return item;
  }

  /**
   * Update recent activity list
   */
  updateRecentActivity() {
    const recentTrackers = this.trackerHistory
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10);
    
    const listElement = document.getElementById('recentActivity');
    if (!listElement) return;
    
    listElement.innerHTML = '';
    
    recentTrackers.forEach(tracker => {
      const item = this.createActivityItem(tracker);
      listElement.appendChild(item);
    });
  }

  /**
   * Create activity item element
   */
  createActivityItem(tracker) {
    const item = document.createElement('div');
    item.className = 'activity-item';
    
    const name = tracker.name || tracker.domain || 'Unknown';
    const status = tracker.blocked ? 'blocked' : 'detected';
    const time = new Date(tracker.timestamp).toLocaleString();
    
    item.innerHTML = `
      <div class="activity-info">
        <div class="activity-title">${name}</div>
        <div class="activity-details">${tracker.category || 'unknown'} • ${tracker.domain || 'unknown domain'}</div>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
        <div class="activity-status ${status}">${status}</div>
        <div class="activity-time">${time}</div>
      </div>
    `;
    
    return item;
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => this.handleRefresh());
    }

    // Export button
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => this.handleExport());
    }

    // Timeline range selector
    const timelineRange = document.getElementById('timelineRange');
    if (timelineRange) {
      timelineRange.addEventListener('change', (e) => {
        this.updateTimelineChart(parseInt(e.target.value));
      });
    }
  }

  /**
   * Handle refresh button click
   */
  async handleRefresh() {
    this.showLoading(true);
    await this.loadData();
    this.updateOverviewCards();
    this.updateCharts();
    this.updateDomainLists();
    this.updateRecentActivity();
    this.showLoading(false);
  }

  /**
   * Handle export button click
   */
  handleExport() {
    const data = {
      exportDate: new Date().toISOString(),
      trackerHistory: this.trackerHistory,
      stats: this.calculateOverviewStats()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `invisitrack-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    URL.revokeObjectURL(url);
  }

  /**
   * Update timeline chart with new range
   */
  updateTimelineChart(days) {
    if (!this.charts.timeline) return;
    
    const timelineData = this.prepareTimelineData(days);
    
    this.charts.timeline.data.labels = timelineData.labels;
    this.charts.timeline.data.datasets[0].data = timelineData.detected;
    this.charts.timeline.data.datasets[1].data = timelineData.blocked;
    this.charts.timeline.update();
  }

  /**
   * Update all charts
   */
  updateCharts() {
    // Update timeline chart
    this.updateTimelineChart(7);
    
    // Update category chart
    if (this.charts.category) {
      const categoryData = this.prepareCategoryData();
      this.charts.category.data.labels = categoryData.labels;
      this.charts.category.data.datasets[0].data = categoryData.values;
      this.charts.category.update();
    }
  }

  /**
   * Show/hide loading overlay
   */
  showLoading(show) {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = show ? 'flex' : 'none';
    }
  }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new DashboardController();
});

console.log('[InvisiTrack] Dashboard script loaded');

