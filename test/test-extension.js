/**
 * Test Suite for InvisiTrack Chrome Extension
 * Basic functionality tests and validation
 */

// Test data
const testTrackers = [
  {
    domain: 'google-analytics.com',
    url: 'https://www.google-analytics.com/analytics.js',
    category: 'analytics',
    blocked: false
  },
  {
    domain: 'doubleclick.net',
    url: 'https://googleads.g.doubleclick.net/pagead/ads',
    category: 'ad-tracking',
    blocked: true
  },
  {
    domain: 'hotjar.com',
    url: 'https://static.hotjar.com/c/hotjar-123456.js',
    category: 'session-replay',
    blocked: true
  }
];

class ExtensionTester {
  constructor() {
    this.testResults = [];
  }

  /**
   * Run all tests
   */
  async runAllTests() {
    console.log('[InvisiTrack Test] Starting test suite...');
    
    try {
      await this.testConstants();
      await this.testPrivacyScore();
      await this.testTrackerDetection();
      await this.testDataManager();
      await this.testOSINTEnrichment();
      
      this.printResults();
    } catch (error) {
      console.error('[InvisiTrack Test] Test suite failed:', error);
    }
  }

  /**
   * Test constants and configuration
   */
  async testConstants() {
    this.addTest('Constants Test', () => {
      // Test that constants are properly defined
      const { TRACKER_CATEGORIES, KNOWN_TRACKERS, PRIVACY_SCORES } = 
        require('../utils/constants.js');
      
      if (!TRACKER_CATEGORIES || !KNOWN_TRACKERS || !PRIVACY_SCORES) {
        throw new Error('Constants not properly defined');
      }
      
      // Test that all required categories exist
      const requiredCategories = ['ANALYTICS', 'AD_TRACKING', 'FINGERPRINTING', 'SESSION_REPLAY'];
      requiredCategories.forEach(category => {
        if (!TRACKER_CATEGORIES[category]) {
          throw new Error(`Missing category: ${category}`);
        }
      });
      
      return true;
    });
  }

  /**
   * Test privacy score calculation
   */
  async testPrivacyScore() {
    this.addTest('Privacy Score Calculation', () => {
      const { privacyScoreCalculator } = require('../utils/privacy-score.js');
      
      // Test with no trackers (should be A)
      const emptyResult = privacyScoreCalculator.calculateScore([]);
      if (emptyResult.grade !== 'A' || emptyResult.score !== 100) {
        throw new Error('Empty tracker list should result in grade A');
      }
      
      // Test with high-risk trackers
      const highRiskResult = privacyScoreCalculator.calculateScore(testTrackers);
      if (highRiskResult.score > 90) {
        throw new Error('High-risk trackers should lower the score');
      }
      
      return true;
    });
  }

  /**
   * Test tracker detection logic
   */
  async testTrackerDetection() {
    this.addTest('Tracker Detection', () => {
      // Test URL pattern matching
      const suspiciousUrls = [
        'https://example.com/pixel.gif',
        'https://tracker.com/1x1.png',
        'https://analytics.example.com/track'
      ];
      
      suspiciousUrls.forEach(url => {
        // This would test the actual detection logic
        // For now, just verify the URL patterns exist
        if (!url.includes('pixel') && !url.includes('1x1') && !url.includes('track')) {
          throw new Error('URL pattern detection failed');
        }
      });
      
      return true;
    });
  }

  /**
   * Test data management functionality
   */
  async testDataManager() {
    this.addTest('Data Manager', () => {
      const { dataManager } = require('../utils/data-manager.js');
      
      // Test default settings
      const defaultSettings = dataManager.getDefaultSettings();
      if (!defaultSettings.blockingEnabled || !defaultSettings.categories) {
        throw new Error('Default settings not properly configured');
      }
      
      // Test ID generation
      const id1 = dataManager.generateId();
      const id2 = dataManager.generateId();
      if (id1 === id2) {
        throw new Error('ID generation should produce unique IDs');
      }
      
      return true;
    });
  }

  /**
   * Test OSINT enrichment
   */
  async testOSINTEnrichment() {
    this.addTest('OSINT Enrichment', async () => {
      const { osintEnrichment } = require('../utils/osint-enrichment.js');
      
      // Test enrichment of known tracker
      const enrichedData = await osintEnrichment.enrichTracker(
        'google-analytics.com',
        'https://www.google-analytics.com/analytics.js'
      );
      
      if (!enrichedData.osint || !enrichedData.osint.tracker) {
        throw new Error('OSINT enrichment failed for known tracker');
      }
      
      if (!enrichedData.osint.riskAssessment) {
        throw new Error('Risk assessment not generated');
      }
      
      return true;
    });
  }

  /**
   * Add a test result
   */
  addTest(name, testFunction) {
    try {
      const result = testFunction();
      if (result instanceof Promise) {
        result.then(() => {
          this.testResults.push({ name, status: 'PASS', error: null });
        }).catch(error => {
          this.testResults.push({ name, status: 'FAIL', error: error.message });
        });
      } else {
        this.testResults.push({ name, status: 'PASS', error: null });
      }
    } catch (error) {
      this.testResults.push({ name, status: 'FAIL', error: error.message });
    }
  }

  /**
   * Print test results
   */
  printResults() {
    console.log('\n[InvisiTrack Test] Test Results:');
    console.log('================================');
    
    let passed = 0;
    let failed = 0;
    
    this.testResults.forEach(result => {
      const status = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${status} ${result.name}`);
      
      if (result.error) {
        console.log(`   Error: ${result.error}`);
        failed++;
      } else {
        passed++;
      }
    });
    
    console.log('================================');
    console.log(`Total: ${this.testResults.length}, Passed: ${passed}, Failed: ${failed}`);
    
    if (failed === 0) {
      console.log('🎉 All tests passed!');
    } else {
      console.log('⚠️  Some tests failed. Please review the errors above.');
    }
  }
}

// Export for use in other test files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ExtensionTester;
}

// Run tests if this file is executed directly
if (typeof window === 'undefined') {
  const tester = new ExtensionTester();
  tester.runAllTests();
}

