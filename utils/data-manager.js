/**
 * Data Manager for InvisiTrack
 * Handles local storage, data persistence, and privacy controls
 */

import { STORAGE_KEYS } from './constants.js';

class DataManager {
  constructor() {
    this.storageQuota = 5 * 1024 * 1024; // 5MB limit for extension storage
    this.maxHistoryEntries = 10000;
    this.maxReportAge = 90 * 24 * 60 * 60 * 1000; // 90 days in milliseconds
  }

  /**
   * Store tracker detection data
   */
  async storeTrackerDetection(detection) {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.TRACKER_HISTORY]);
      const history = result[STORAGE_KEYS.TRACKER_HISTORY] || [];
      
      // Add new detection
      history.push({
        ...detection,
        id: this.generateId(),
        timestamp: Date.now()
      });
      
      // Maintain storage limits
      const cleanedHistory = this.cleanupHistory(history);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.TRACKER_HISTORY]: cleanedHistory
      });
      
      // Update statistics
      await this.updateStatistics(detection);
      
      return true;
    } catch (error) {
      console.error('[InvisiTrack] Error storing tracker detection:', error);
      return false;
    }
  }

  /**
   * Get tracker history with optional filters
   */
  async getTrackerHistory(filters = {}) {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.TRACKER_HISTORY]);
      let history = result[STORAGE_KEYS.TRACKER_HISTORY] || [];
      
      // Apply filters
      if (filters.domain) {
        history = history.filter(item => item.domain === filters.domain);
      }
      
      if (filters.category) {
        history = history.filter(item => item.category === filters.category);
      }
      
      if (filters.blocked !== undefined) {
        history = history.filter(item => item.blocked === filters.blocked);
      }
      
      if (filters.startDate) {
        history = history.filter(item => item.timestamp >= filters.startDate);
      }
      
      if (filters.endDate) {
        history = history.filter(item => item.timestamp <= filters.endDate);
      }
      
      // Sort by timestamp (newest first)
      history.sort((a, b) => b.timestamp - a.timestamp);
      
      // Apply limit
      if (filters.limit) {
        history = history.slice(0, filters.limit);
      }
      
      return history;
    } catch (error) {
      console.error('[InvisiTrack] Error getting tracker history:', error);
      return [];
    }
  }

  /**
   * Store privacy report
   */
  async storePrivacyReport(report) {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.PRIVACY_REPORTS]);
      const reports = result[STORAGE_KEYS.PRIVACY_REPORTS] || [];
      
      // Add new report
      reports.push({
        ...report,
        id: this.generateId(),
        timestamp: Date.now()
      });
      
      // Clean up old reports
      const cleanedReports = this.cleanupReports(reports);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.PRIVACY_REPORTS]: cleanedReports
      });
      
      return true;
    } catch (error) {
      console.error('[InvisiTrack] Error storing privacy report:', error);
      return false;
    }
  }

  /**
   * Get privacy reports
   */
  async getPrivacyReports(limit = 10) {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.PRIVACY_REPORTS]);
      const reports = result[STORAGE_KEYS.PRIVACY_REPORTS] || [];
      
      // Sort by timestamp (newest first) and apply limit
      return reports
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limit);
    } catch (error) {
      console.error('[InvisiTrack] Error getting privacy reports:', error);
      return [];
    }
  }

  /**
   * Store user settings
   */
  async storeSettings(settings) {
    try {
      const currentSettings = await this.getSettings();
      const updatedSettings = {
        ...currentSettings,
        ...settings,
        lastUpdated: Date.now()
      };
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.SETTINGS]: updatedSettings
      });
      
      return true;
    } catch (error) {
      console.error('[InvisiTrack] Error storing settings:', error);
      return false;
    }
  }

  /**
   * Get user settings
   */
  async getSettings() {
    try {
      const result = await chrome.storage.local.get([STORAGE_KEYS.SETTINGS]);
      return result[STORAGE_KEYS.SETTINGS] || this.getDefaultSettings();
    } catch (error) {
      console.error('[InvisiTrack] Error getting settings:', error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Get default settings
   */
  getDefaultSettings() {
    return {
      blockingEnabled: true,
      categories: {
        analytics: false,      // Don't block analytics by default
        adTracking: true,      // Block ad tracking
        fingerprinting: true,  // Block fingerprinting
        sessionReplay: true,   // Block session replay
        socialMedia: true,     // Block social media tracking
        unknown: false         // Don't block unknown trackers
      },
      notifications: {
        enabled: true,
        showBlocked: true,
        showDetected: false
      },
      privacy: {
        dataRetention: 30,     // Days to keep data
        shareAnonymousStats: false,
        exportEnabled: true
      },
      ui: {
        theme: 'auto',         // auto, light, dark
        showAdvancedStats: false,
        compactMode: false
      }
    };
  }

  /**
   * Update statistics
   */
  async updateStatistics(detection) {
    try {
      const today = new Date().toDateString();
      const result = await chrome.storage.local.get(['dailyStats']);
      const dailyStats = result.dailyStats || {};
      
      if (!dailyStats[today]) {
        dailyStats[today] = {
          detected: 0,
          blocked: 0,
          categories: {}
        };
      }
      
      const todayStats = dailyStats[today];
      todayStats.detected++;
      
      if (detection.blocked) {
        todayStats.blocked++;
      }
      
      const category = detection.category || 'unknown';
      todayStats.categories[category] = (todayStats.categories[category] || 0) + 1;
      
      // Keep only last 90 days of stats
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);
      
      Object.keys(dailyStats).forEach(date => {
        if (new Date(date) < cutoffDate) {
          delete dailyStats[date];
        }
      });
      
      await chrome.storage.local.set({ dailyStats });
    } catch (error) {
      console.error('[InvisiTrack] Error updating statistics:', error);
    }
  }

  /**
   * Get statistics
   */
  async getStatistics(days = 7) {
    try {
      const result = await chrome.storage.local.get(['dailyStats']);
      const dailyStats = result.dailyStats || {};
      
      const stats = {
        totalDetected: 0,
        totalBlocked: 0,
        categories: {},
        dailyBreakdown: []
      };
      
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toDateString();
        const dayStats = dailyStats[dateStr] || { detected: 0, blocked: 0, categories: {} };
        
        stats.totalDetected += dayStats.detected;
        stats.totalBlocked += dayStats.blocked;
        
        // Merge categories
        Object.entries(dayStats.categories).forEach(([category, count]) => {
          stats.categories[category] = (stats.categories[category] || 0) + count;
        });
        
        stats.dailyBreakdown.push({
          date: dateStr,
          detected: dayStats.detected,
          blocked: dayStats.blocked
        });
      }
      
      return stats;
    } catch (error) {
      console.error('[InvisiTrack] Error getting statistics:', error);
      return {
        totalDetected: 0,
        totalBlocked: 0,
        categories: {},
        dailyBreakdown: []
      };
    }
  }

  /**
   * Export all data
   */
  async exportData() {
    try {
      const [history, reports, settings, stats] = await Promise.all([
        this.getTrackerHistory(),
        this.getPrivacyReports(),
        this.getSettings(),
        this.getStatistics(90)
      ]);
      
      return {
        exportDate: new Date().toISOString(),
        version: '1.0',
        data: {
          trackerHistory: history,
          privacyReports: reports,
          settings: settings,
          statistics: stats
        }
      };
    } catch (error) {
      console.error('[InvisiTrack] Error exporting data:', error);
      throw error;
    }
  }

  /**
   * Clear all data
   */
  async clearAllData() {
    try {
      await chrome.storage.local.clear();
      return true;
    } catch (error) {
      console.error('[InvisiTrack] Error clearing data:', error);
      return false;
    }
  }

  /**
   * Clear data older than specified days
   */
  async clearOldData(days = 30) {
    try {
      const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
      
      // Clear old tracker history
      const history = await this.getTrackerHistory();
      const filteredHistory = history.filter(item => item.timestamp >= cutoffTime);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.TRACKER_HISTORY]: filteredHistory
      });
      
      // Clear old reports
      const reports = await this.getPrivacyReports();
      const filteredReports = reports.filter(item => item.timestamp >= cutoffTime);
      
      await chrome.storage.local.set({
        [STORAGE_KEYS.PRIVACY_REPORTS]: filteredReports
      });
      
      return true;
    } catch (error) {
      console.error('[InvisiTrack] Error clearing old data:', error);
      return false;
    }
  }

  /**
   * Get storage usage information
   */
  async getStorageInfo() {
    try {
      const result = await chrome.storage.local.get(null);
      const dataSize = JSON.stringify(result).length;
      
      return {
        used: dataSize,
        quota: this.storageQuota,
        percentage: (dataSize / this.storageQuota) * 100,
        items: Object.keys(result).length
      };
    } catch (error) {
      console.error('[InvisiTrack] Error getting storage info:', error);
      return {
        used: 0,
        quota: this.storageQuota,
        percentage: 0,
        items: 0
      };
    }
  }

  /**
   * Cleanup history to maintain storage limits
   */
  cleanupHistory(history) {
    // Sort by timestamp (newest first)
    history.sort((a, b) => b.timestamp - a.timestamp);
    
    // Limit number of entries
    if (history.length > this.maxHistoryEntries) {
      history = history.slice(0, this.maxHistoryEntries);
    }
    
    return history;
  }

  /**
   * Cleanup old reports
   */
  cleanupReports(reports) {
    const cutoffTime = Date.now() - this.maxReportAge;
    return reports.filter(report => report.timestamp >= cutoffTime);
  }

  /**
   * Generate unique ID
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}

export const dataManager = new DataManager();

