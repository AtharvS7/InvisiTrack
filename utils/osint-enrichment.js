/**
 * OSINT Enrichment Module for InvisiTrack
 * Provides additional information about detected trackers
 */

class OSINTEnrichment {
  constructor() {
    // Static data for demonstration purposes
    // In a real implementation, this would query live APIs
    this.trackerDatabase = {
      'google-analytics.com': {
        organization: 'Google LLC',
        country: 'United States',
        category: 'Analytics',
        description: 'Web analytics service that tracks and reports website traffic',
        riskLevel: 'Low',
        dataCollection: ['Page views', 'User behavior', 'Demographics'],
        privacyPolicy: 'https://policies.google.com/privacy'
      },
      'doubleclick.net': {
        organization: 'Google LLC',
        country: 'United States',
        category: 'Advertising',
        description: 'Ad serving and targeting platform',
        riskLevel: 'Medium',
        dataCollection: ['Browsing history', 'Ad interactions', 'User profiles'],
        privacyPolicy: 'https://policies.google.com/privacy'
      },
      'facebook.com': {
        organization: 'Meta Platforms Inc.',
        country: 'United States',
        category: 'Social Media Tracking',
        description: 'Social media tracking pixel for advertising',
        riskLevel: 'High',
        dataCollection: ['Social interactions', 'Website visits', 'Personal data'],
        privacyPolicy: 'https://www.facebook.com/privacy/policy'
      },
      'hotjar.com': {
        organization: 'Hotjar Ltd.',
        country: 'Malta',
        category: 'Session Recording',
        description: 'Heatmaps and session recording service',
        riskLevel: 'High',
        dataCollection: ['Mouse movements', 'Clicks', 'Form inputs', 'Screen recordings'],
        privacyPolicy: 'https://www.hotjar.com/legal/policies/privacy'
      },
      'fullstory.com': {
        organization: 'FullStory Inc.',
        country: 'United States',
        category: 'Session Recording',
        description: 'Digital experience analytics platform',
        riskLevel: 'High',
        dataCollection: ['User sessions', 'Form data', 'Click streams'],
        privacyPolicy: 'https://www.fullstory.com/legal/privacy-policy'
      },
      'mixpanel.com': {
        organization: 'Mixpanel Inc.',
        country: 'United States',
        category: 'Analytics',
        description: 'Product analytics platform',
        riskLevel: 'Medium',
        dataCollection: ['Event tracking', 'User properties', 'Funnel analysis'],
        privacyPolicy: 'https://mixpanel.com/legal/privacy-policy'
      }
    };

    this.ipDatabase = {
      // Simulated IP geolocation data
      '8.8.8.8': {
        country: 'United States',
        region: 'California',
        city: 'Mountain View',
        isp: 'Google LLC',
        asn: 'AS15169'
      },
      '1.1.1.1': {
        country: 'United States',
        region: 'California',
        city: 'San Francisco',
        isp: 'Cloudflare Inc.',
        asn: 'AS13335'
      }
    };

    this.reputationDatabase = {
      // Simulated domain reputation data
      'google-analytics.com': {
        reputation: 'Good',
        trustScore: 85,
        categories: ['Analytics', 'Legitimate'],
        lastSeen: '2024-01-15'
      },
      'doubleclick.net': {
        reputation: 'Caution',
        trustScore: 60,
        categories: ['Advertising', 'Tracking'],
        lastSeen: '2024-01-15'
      },
      'malicious-tracker.com': {
        reputation: 'Bad',
        trustScore: 15,
        categories: ['Malware', 'Tracking'],
        lastSeen: '2024-01-10'
      }
    };
  }

  /**
   * Enrich tracker data with OSINT information
   * @param {string} domain - The tracker domain
   * @param {string} url - The full tracker URL
   * @returns {Object} - Enriched tracker information
   */
  async enrichTracker(domain, url) {
    try {
      const enrichedData = {
        domain,
        url,
        timestamp: Date.now(),
        osint: {}
      };

      // Get tracker information
      const trackerInfo = await this.getTrackerInfo(domain);
      if (trackerInfo) {
        enrichedData.osint.tracker = trackerInfo;
      }

      // Get IP information (simulated)
      const ipInfo = await this.getIPInfo(domain);
      if (ipInfo) {
        enrichedData.osint.ip = ipInfo;
      }

      // Get reputation information
      const reputationInfo = await this.getReputationInfo(domain);
      if (reputationInfo) {
        enrichedData.osint.reputation = reputationInfo;
      }

      // Calculate overall risk assessment
      enrichedData.osint.riskAssessment = this.calculateRiskAssessment(enrichedData.osint);

      return enrichedData;
    } catch (error) {
      console.error('[InvisiTrack] Error enriching tracker data:', error);
      return {
        domain,
        url,
        timestamp: Date.now(),
        osint: {
          error: 'Failed to enrich data'
        }
      };
    }
  }

  /**
   * Get tracker information from database
   */
  async getTrackerInfo(domain) {
    // Simulate API delay
    await this.delay(100);

    // Check exact match first
    if (this.trackerDatabase[domain]) {
      return this.trackerDatabase[domain];
    }

    // Check for partial matches
    for (const [knownDomain, info] of Object.entries(this.trackerDatabase)) {
      if (domain.includes(knownDomain) || knownDomain.includes(domain)) {
        return {
          ...info,
          matchType: 'partial'
        };
      }
    }

    return null;
  }

  /**
   * Get IP geolocation information (simulated)
   */
  async getIPInfo(domain) {
    // Simulate API delay
    await this.delay(150);

    // In a real implementation, this would:
    // 1. Resolve domain to IP
    // 2. Query IP geolocation API
    // 3. Get ASN information

    // For demonstration, return simulated data
    const simulatedIP = this.getSimulatedIP(domain);
    return this.ipDatabase[simulatedIP] || {
      country: 'Unknown',
      region: 'Unknown',
      city: 'Unknown',
      isp: 'Unknown',
      asn: 'Unknown',
      ip: simulatedIP
    };
  }

  /**
   * Get domain reputation information
   */
  async getReputationInfo(domain) {
    // Simulate API delay
    await this.delay(120);

    // Check reputation database
    if (this.reputationDatabase[domain]) {
      return this.reputationDatabase[domain];
    }

    // Default reputation for unknown domains
    return {
      reputation: 'Unknown',
      trustScore: 50,
      categories: ['Unknown'],
      lastSeen: 'Never'
    };
  }

  /**
   * Calculate overall risk assessment
   */
  calculateRiskAssessment(osintData) {
    let riskScore = 50; // Base score
    let riskFactors = [];

    // Analyze tracker information
    if (osintData.tracker) {
      const tracker = osintData.tracker;
      
      switch (tracker.riskLevel) {
        case 'Low':
          riskScore -= 20;
          break;
        case 'Medium':
          riskScore += 10;
          riskFactors.push('Medium risk tracker category');
          break;
        case 'High':
          riskScore += 30;
          riskFactors.push('High risk tracker category');
          break;
      }

      // Check data collection types
      if (tracker.dataCollection) {
        const sensitiveData = ['Personal data', 'Form inputs', 'Screen recordings'];
        const hasSensitiveData = tracker.dataCollection.some(data => 
          sensitiveData.some(sensitive => data.includes(sensitive))
        );
        
        if (hasSensitiveData) {
          riskScore += 20;
          riskFactors.push('Collects sensitive personal data');
        }
      }
    }

    // Analyze reputation
    if (osintData.reputation) {
      const rep = osintData.reputation;
      
      switch (rep.reputation) {
        case 'Good':
          riskScore -= 15;
          break;
        case 'Caution':
          riskScore += 15;
          riskFactors.push('Domain flagged for caution');
          break;
        case 'Bad':
          riskScore += 40;
          riskFactors.push('Domain has bad reputation');
          break;
      }

      if (rep.trustScore < 30) {
        riskScore += 25;
        riskFactors.push('Low trust score');
      }
    }

    // Normalize risk score
    riskScore = Math.max(0, Math.min(100, riskScore));

    // Determine risk level
    let riskLevel;
    if (riskScore < 30) {
      riskLevel = 'Low';
    } else if (riskScore < 60) {
      riskLevel = 'Medium';
    } else if (riskScore < 80) {
      riskLevel = 'High';
    } else {
      riskLevel = 'Critical';
    }

    return {
      riskScore,
      riskLevel,
      riskFactors: riskFactors.slice(0, 3), // Top 3 risk factors
      recommendation: this.getRecommendation(riskLevel)
    };
  }

  /**
   * Get recommendation based on risk level
   */
  getRecommendation(riskLevel) {
    const recommendations = {
      'Low': 'This tracker appears to be legitimate. Monitor for changes.',
      'Medium': 'Consider blocking this tracker if privacy is a concern.',
      'High': 'Recommend blocking this tracker to protect privacy.',
      'Critical': 'Block immediately. This tracker poses significant privacy risks.'
    };

    return recommendations[riskLevel] || 'Unknown risk level';
  }

  /**
   * Get simulated IP for domain (for demonstration)
   */
  getSimulatedIP(domain) {
    // Simple hash to consistently map domains to IPs
    const hash = domain.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);

    const ips = Object.keys(this.ipDatabase);
    return ips[Math.abs(hash) % ips.length];
  }

  /**
   * Utility function to simulate API delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Batch enrich multiple trackers
   */
  async batchEnrich(trackers) {
    const enrichedTrackers = [];
    
    // Process in batches to avoid overwhelming APIs
    const batchSize = 5;
    for (let i = 0; i < trackers.length; i += batchSize) {
      const batch = trackers.slice(i, i + batchSize);
      const batchPromises = batch.map(tracker => 
        this.enrichTracker(tracker.domain, tracker.url)
      );
      
      const batchResults = await Promise.all(batchPromises);
      enrichedTrackers.push(...batchResults);
      
      // Small delay between batches
      if (i + batchSize < trackers.length) {
        await this.delay(500);
      }
    }
    
    return enrichedTrackers;
  }
}

export const osintEnrichment = new OSINTEnrichment();

