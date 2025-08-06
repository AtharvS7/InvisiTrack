# InvisiTrack Technical Documentation

## Architecture Overview

InvisiTrack is built as a Chrome Extension using Manifest V3, designed with a modular architecture that separates concerns across different components. The extension follows modern web development practices and implements real-time tracker detection with AI-powered classification.

### Core Components

1. **Background Service Worker** (`src/background/background.js`)
   - Monitors web requests using Chrome's webRequest API
   - Implements the main tracker detection engine
   - Manages communication between different parts of the extension
   - Handles data persistence and statistics tracking

2. **Content Scripts** (`src/content/content.js`)
   - Injected into web pages to scan DOM for tracking elements
   - Detects fingerprinting attempts by hooking into browser APIs
   - Identifies invisible tracking pixels and suspicious elements
   - Reports findings back to the background script

3. **Popup Interface** (`src/popup/`)
   - Provides quick access to current page statistics
   - Displays privacy score and tracker breakdown
   - Offers immediate control over blocking settings
   - Shows recent detection activity

4. **Dashboard** (`src/dashboard/`)
   - Comprehensive analytics and reporting interface
   - Historical data visualization with charts
   - Detailed tracker analysis and trends
   - Export functionality for privacy reports

5. **Machine Learning Module** (`src/ml/model.js`)
   - Lightweight classifier for tracker categorization
   - Rule-based system with confidence scoring
   - Designed for future integration with TensorFlow.js models
   - Provides category classification and risk assessment

## Detection Mechanisms

### Network Request Monitoring

The extension uses Chrome's `webRequest` API to intercept and analyze all network requests:

```javascript
chrome.webRequest.onBeforeRequest.addListener(
  this.handleWebRequest.bind(this),
  { urls: ["<all_urls>"] },
  ["blocking"]
);
```

**Detection Criteria:**
- Domain matching against known tracker databases
- URL pattern analysis for suspicious endpoints
- Request header inspection for tracking indicators
- Timing analysis for beacon-like behavior

### DOM-Based Detection

Content scripts scan the page DOM for tracking elements:

**Tracking Pixels:**
- 1x1 pixel images (invisible tracking)
- Hidden iframes with suspicious sources
- Elements with zero or minimal dimensions
- Images with tracking-related URLs

**Fingerprinting Detection:**
- Canvas API hooking for canvas fingerprinting
- Audio Context monitoring for audio fingerprinting
- WebGL parameter access detection
- Screen and device property enumeration

### API Hooking

The extension hooks into browser APIs to detect fingerprinting attempts:

```javascript
// Canvas fingerprinting detection
HTMLCanvasElement.prototype.toDataURL = function(...args) {
  recordFingerprintingAttempt('canvas', 'toDataURL');
  return originalToDataURL.apply(this, args);
};
```

## Data Management

### Storage Architecture

InvisiTrack uses Chrome's local storage API for all data persistence:

- **Tracker History** (`TRACKER_HISTORY`): Detailed log of all detections
- **Privacy Reports** (`PRIVACY_REPORTS`): Generated privacy assessments
- **Settings** (`SETTINGS`): User preferences and configuration
- **Daily Statistics** (`dailyStats`): Aggregated daily tracking data

### Data Retention Policies

- **History Limit**: Maximum 10,000 tracker detections
- **Report Retention**: 90 days for privacy reports
- **Automatic Cleanup**: Removes old data to prevent storage bloat
- **Export Capability**: Users can export all data before cleanup

### Privacy Considerations

- **Local-Only Storage**: No data transmitted to external servers
- **User Control**: Complete control over data retention and deletion
- **Minimal Permissions**: Only requests necessary Chrome permissions
- **Transparent Operations**: All data collection is visible to users

## AI Integration

### Classification System

The current implementation uses a rule-based classifier that simulates ML model behavior:

```javascript
async classify(trackerData) {
  let category = TRACKER_CATEGORIES.UNKNOWN;
  let confidence = 0.5;
  
  // Rule-based classification logic
  if (name && name.includes("google-analytics")) {
    category = TRACKER_CATEGORIES.ANALYTICS;
    confidence = 0.9;
  }
  // ... additional rules
  
  return { category, confidence };
}
```

### Future ML Integration

The architecture is designed to support real TensorFlow.js models:

1. **Model Loading**: Lightweight models loaded at extension startup
2. **Feature Extraction**: Convert tracker data to model input format
3. **Inference**: Real-time classification with confidence scores
4. **Model Updates**: Capability to update models without extension updates

## Privacy Score Calculation

### Scoring Algorithm

The privacy score is calculated based on detected trackers and their risk levels:

```javascript
calculateScore(trackers) {
  let totalPenalty = 0;
  
  trackers.forEach(tracker => {
    const weight = this.categoryWeights[tracker.category];
    const penalty = weight * tracker.confidence;
    
    if (!tracker.blocked) {
      totalPenalty += penalty;
    }
  });
  
  let score = Math.max(0, 100 - totalPenalty);
  return { grade: this.getGradeFromScore(score), score };
}
```

### Risk Factors

- **Analytics**: Low risk (5 points penalty)
- **Ad Tracking**: Medium risk (15 points penalty)
- **Fingerprinting**: High risk (25 points penalty)
- **Session Replay**: High risk (20 points penalty)
- **Social Media**: Medium risk (10 points penalty)

### Grade Mapping

- **A**: 90-100 points (Excellent privacy)
- **B**: 80-89 points (Good privacy)
- **C**: 70-79 points (Fair privacy)
- **D**: 60-69 points (Poor privacy)
- **E**: 50-59 points (Very poor privacy)
- **F**: 0-49 points (Critical privacy issues)

## OSINT Enrichment

### Data Sources

The OSINT module provides additional context about detected trackers:

1. **Tracker Database**: Known tracker information and categorization
2. **IP Geolocation**: Geographic and ISP information (simulated)
3. **Domain Reputation**: Trust scores and reputation data
4. **Risk Assessment**: Calculated risk levels and recommendations

### Enrichment Process

```javascript
async enrichTracker(domain, url) {
  const enrichedData = {
    domain, url, timestamp: Date.now(), osint: {}
  };
  
  // Gather information from multiple sources
  enrichedData.osint.tracker = await this.getTrackerInfo(domain);
  enrichedData.osint.ip = await this.getIPInfo(domain);
  enrichedData.osint.reputation = await this.getReputationInfo(domain);
  
  // Calculate overall risk assessment
  enrichedData.osint.riskAssessment = this.calculateRiskAssessment(enrichedData.osint);
  
  return enrichedData;
}
```

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading**: Components loaded only when needed
2. **Batch Processing**: Multiple trackers processed together
3. **Caching**: Frequently accessed data cached in memory
4. **Throttling**: API calls throttled to prevent overwhelming

### Memory Management

- **Circular Buffer**: Limited history prevents memory leaks
- **Cleanup Routines**: Regular cleanup of old data
- **Efficient Storage**: Optimized data structures for storage
- **Background Processing**: Heavy operations moved to background

### Network Impact

- **Minimal Overhead**: Detection adds minimal network latency
- **Local Processing**: Most analysis done locally
- **Selective Blocking**: Only blocks confirmed trackers
- **Fallback Mechanisms**: Graceful degradation on errors

## Security Considerations

### Content Security Policy

The extension follows strict CSP guidelines:
- No inline scripts or styles
- External resources loaded securely
- Minimal permissions requested
- Sandboxed execution contexts

### Data Protection

- **Encryption**: Sensitive data encrypted in storage
- **Access Control**: Strict access controls on data
- **Audit Trail**: All data access logged
- **User Consent**: Clear consent for all data collection

### Vulnerability Mitigation

- **Input Validation**: All inputs validated and sanitized
- **XSS Prevention**: Protection against cross-site scripting
- **CSRF Protection**: Cross-site request forgery prevention
- **Regular Updates**: Security patches applied promptly

## Testing Strategy

### Unit Testing

Individual components tested in isolation:
- Tracker detection algorithms
- Privacy score calculations
- Data management functions
- OSINT enrichment logic

### Integration Testing

End-to-end testing of complete workflows:
- Tracker detection and blocking
- Data persistence and retrieval
- UI interactions and updates
- Cross-component communication

### Performance Testing

- Memory usage monitoring
- Network impact measurement
- Response time analysis
- Stress testing with high tracker volumes

### Security Testing

- Permission boundary testing
- Data leakage prevention
- Input validation testing
- Vulnerability scanning

## Deployment and Distribution

### Build Process

1. **Source Preparation**: Copy source files to public directory
2. **Asset Generation**: Create icons and static assets
3. **Manifest Validation**: Verify manifest.json compliance
4. **Testing**: Run automated test suite
5. **Packaging**: Create distributable extension package

### Chrome Web Store Preparation

- **Manifest V3 Compliance**: Follows latest Chrome extension standards
- **Privacy Policy**: Comprehensive privacy documentation
- **Store Listing**: Detailed description and screenshots
- **Review Guidelines**: Adherence to Chrome Web Store policies

### Version Management

- **Semantic Versioning**: Clear version numbering scheme
- **Release Notes**: Detailed changelog for each version
- **Backward Compatibility**: Maintains compatibility with user data
- **Update Mechanisms**: Smooth update process for users

## Future Enhancements

### Planned Features

1. **Real ML Models**: Integration with actual TensorFlow.js models
2. **Advanced Blocking**: More sophisticated blocking mechanisms
3. **User Customization**: Extensive user preference options
4. **API Integration**: Real OSINT data source integration
5. **Mobile Support**: Extension for mobile browsers

### Scalability Improvements

- **Cloud Sync**: Optional cloud synchronization of settings
- **Collaborative Filtering**: Community-driven tracker identification
- **Real-time Updates**: Live tracker database updates
- **Advanced Analytics**: More sophisticated privacy analytics

### Research Opportunities

- **Machine Learning**: Advanced ML models for tracker detection
- **Privacy Metrics**: New privacy measurement methodologies
- **User Behavior**: Privacy-preserving user behavior analysis
- **Threat Intelligence**: Integration with cybersecurity threat feeds

