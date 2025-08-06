# InvisiTrack Installation Guide

This guide will help you install and set up the InvisiTrack Chrome Extension for development and testing purposes.

## Prerequisites

- Google Chrome browser (version 88 or higher)
- Basic understanding of Chrome Extensions
- Developer mode enabled in Chrome

## Installation Steps

### 1. Download the Extension

Clone or download the InvisiTrack project to your local machine:

```bash
git clone <repository-url>
cd InvisiTrack
```

### 2. Enable Developer Mode in Chrome

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Toggle the **Developer mode** switch in the top-right corner
4. You should now see additional options like "Load unpacked"

### 3. Load the Extension

1. Click the **Load unpacked** button
2. Navigate to the `InvisiTrack/public/` directory
3. Select the folder and click **Select Folder**
4. The extension should now appear in your extensions list

### 4. Verify Installation

1. Look for the InvisiTrack icon in your Chrome toolbar
2. Click the icon to open the popup interface
3. You should see the privacy score and tracker statistics

## Configuration

### Default Settings

The extension comes with sensible default settings:

- **Analytics tracking**: Allowed (not blocked)
- **Ad tracking**: Blocked
- **Fingerprinting**: Blocked
- **Session replay**: Blocked
- **Social media tracking**: Blocked

### Customizing Settings

Currently, settings can be modified by editing the default settings in the code. A settings UI will be added in future versions.

## Testing the Extension

### 1. Visit Test Websites

Navigate to websites that commonly use trackers:
- News websites (CNN, BBC, etc.)
- E-commerce sites (Amazon, eBay, etc.)
- Social media platforms

### 2. Check the Popup

Click the InvisiTrack icon to see:
- Number of trackers detected
- Number of trackers blocked
- Privacy score for the current page
- Breakdown by tracker categories

### 3. View the Dashboard

Click the "Dashboard" button in the popup to access:
- Historical tracking data
- Charts and visualizations
- Detailed analytics

## Troubleshooting

### Extension Not Loading

1. **Check file permissions**: Ensure all files are readable
2. **Verify manifest.json**: Check for syntax errors in the manifest file
3. **Console errors**: Open Chrome DevTools and check for JavaScript errors

### No Trackers Detected

1. **Visit tracker-heavy sites**: Some sites may not have trackers
2. **Check permissions**: Ensure the extension has necessary permissions
3. **Reload the extension**: Try disabling and re-enabling the extension

### Performance Issues

1. **Clear extension data**: Reset the extension's stored data
2. **Check memory usage**: Monitor Chrome's task manager
3. **Reduce history retention**: Limit the amount of stored tracking data

## Development Setup

### For Developers

If you want to modify or contribute to InvisiTrack:

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Make changes** to the source files in the `src/` directory

3. **Build the extension**:
   ```bash
   npm run build
   ```

4. **Reload the extension** in Chrome:
   - Go to `chrome://extensions/`
   - Click the refresh icon on the InvisiTrack extension

### File Structure

```
InvisiTrack/
├── public/           # Built extension files
├── src/             # Source code
│   ├── background/  # Background scripts
│   ├── content/     # Content scripts
│   ├── popup/       # Popup UI
│   ├── dashboard/   # Dashboard UI
│   └── ml/          # Machine learning components
├── utils/           # Utility functions
└── test/            # Test files
```

## Privacy and Data

### Local Storage Only

InvisiTrack stores all data locally on your device:
- No data is sent to external servers
- All tracking history remains private
- You can export or clear data at any time

### Permissions Explained

The extension requests these permissions:
- **webRequest**: To monitor network requests for trackers
- **scripting**: To inject content scripts for DOM analysis
- **activeTab**: To access the current tab's content
- **storage**: To save settings and tracking history locally

## Support

### Getting Help

1. **Check the console**: Look for error messages in Chrome DevTools
2. **Review the documentation**: Read through this guide and the README
3. **Test with different sites**: Try various websites to isolate issues

### Reporting Issues

When reporting issues, please include:
- Chrome version
- Extension version
- Steps to reproduce the issue
- Any console error messages
- Screenshots if applicable

## Updates

### Manual Updates

To update the extension:
1. Download the latest version
2. Replace the files in your local directory
3. Reload the extension in Chrome

### Automatic Updates

Once published to the Chrome Web Store, the extension will update automatically.

## Uninstallation

To remove InvisiTrack:
1. Go to `chrome://extensions/`
2. Find InvisiTrack in the list
3. Click **Remove**
4. Confirm the removal

All locally stored data will be deleted when the extension is removed.

