/**
 * Privacy Score Calculator for InvisiTrack
 * Calculates a privacy score (A-F) based on detected trackers and their impact
 */

import { PRIVACY_SCORES, TRACKER_CATEGORIES } from './constants.js';

class PrivacyScoreCalculator {
  constructor() {
    // Weight factors for different tracker categories
    this.categoryWeights = {
      [TRACKER_CATEGORIES.ANALYTICS]: 5,
      [TRACKER_CATEGORIES.AD_TRACKING]: 15,
      [TRACKER_CATEGORIES.FINGERPRINTING]: 25,
      [TRACKER_CATEGORIES.SESSION_REPLAY]: 20,
      [TRACKER_CATEGORIES.SOCIAL_MEDIA]: 10,
      [TRACKER_CATEGORIES.UNKNOWN]: 8
    };
  }

  /**
   * Calculate privacy score based on detected trackers
   * @param {Array} trackers - Array of detected tracker objects
   * @returns {Object} - Privacy score object with grade and details
   */
  calculateScore(trackers) {
    if (!trackers || trackers.length === 0) {
      return {
        grade: 'A',
        score: 100,
        details: {
          totalTrackers: 0,
          blockedTrackers: 0,
          categoryBreakdown: {},
          riskFactors: []
        }
      };
    }

    let totalPenalty = 0;
    const categoryBreakdown = {};
    const riskFactors = [];
    let blockedCount = 0;

    // Analyze each tracker
    trackers.forEach(tracker => {
      const category = tracker.category || TRACKER_CATEGORIES.UNKNOWN;
      const weight = this.categoryWeights[category] || 5;
      const confidence = tracker.confidence || 0.5;
      
      // Calculate penalty based on category weight and confidence
      const penalty = weight * confidence;
      
      if (!tracker.blocked) {
        totalPenalty += penalty;
        
        // Add to risk factors if significant
        if (penalty > 10) {
          riskFactors.push({
            type: category,
            name: tracker.name || 'Unknown',
            impact: this.getImpactLevel(penalty)
          });
        }
      } else {
        blockedCount++;
      }

      // Update category breakdown
      if (!categoryBreakdown[category]) {
        categoryBreakdown[category] = { count: 0, blocked: 0 };
      }
      categoryBreakdown[category].count++;
      if (tracker.blocked) {
        categoryBreakdown[category].blocked++;
      }
    });

    // Calculate base score (start with 100, subtract penalties)
    let score = Math.max(0, 100 - totalPenalty);

    // Apply bonus for blocked trackers
    const blockingBonus = Math.min(20, blockedCount * 2);
    score = Math.min(100, score + blockingBonus);

    // Determine grade
    const grade = this.getGradeFromScore(score);

    return {
      grade,
      score: Math.round(score),
      details: {
        totalTrackers: trackers.length,
        blockedTrackers: blockedCount,
        categoryBreakdown,
        riskFactors: riskFactors.slice(0, 5), // Top 5 risk factors
        penalties: {
          total: Math.round(totalPenalty),
          blockingBonus: Math.round(blockingBonus)
        }
      }
    };
  }

  /**
   * Get impact level description for a penalty value
   */
  getImpactLevel(penalty) {
    if (penalty >= 20) return 'High';
    if (penalty >= 10) return 'Medium';
    return 'Low';
  }

  /**
   * Convert numeric score to letter grade
   */
  getGradeFromScore(score) {
    for (const [grade, range] of Object.entries(PRIVACY_SCORES)) {
      if (score >= range.min && score <= range.max) {
        return grade;
      }
    }
    return 'F'; // Fallback
  }

  /**
   * Get privacy recommendations based on detected trackers
   */
  getRecommendations(trackers) {
    const recommendations = [];
    const categories = new Set(trackers.map(t => t.category));

    if (categories.has(TRACKER_CATEGORIES.FINGERPRINTING)) {
      recommendations.push({
        type: 'critical',
        message: 'Fingerprinting detected - Consider using browser privacy settings or extensions'
      });
    }

    if (categories.has(TRACKER_CATEGORIES.SESSION_REPLAY)) {
      recommendations.push({
        type: 'warning',
        message: 'Session replay scripts found - Your interactions may be recorded'
      });
    }

    if (categories.has(TRACKER_CATEGORIES.AD_TRACKING)) {
      recommendations.push({
        type: 'info',
        message: 'Ad trackers detected - Consider enabling ad blocking'
      });
    }

    const unblockedCount = trackers.filter(t => !t.blocked).length;
    if (unblockedCount > 5) {
      recommendations.push({
        type: 'warning',
        message: `${unblockedCount} trackers are not blocked - Review your privacy settings`
      });
    }

    return recommendations;
  }
}

export const privacyScoreCalculator = new PrivacyScoreCalculator();

