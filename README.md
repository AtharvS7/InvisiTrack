# InvisiTrack - Real-time Web Tracker Blocker

InvisiTrack is a powerful Chrome Extension designed to detect and block various types of web trackers in real-time, enhancing your online privacy and security. This project is built with modern web standards, clean code, and AI integration, making it an ideal showcase for a software engineering resume, especially for roles in AI or Cybersecurity.

## Features

- **Tracker Detection Engine**: Identifies invisible tracking pixels, fingerprinting attempts (canvas, audio, WebGL), session replay scripts (Hotjar, FullStory), and third-party analytics scripts.
- **AI Integration (Edge-based)**: Utilizes a lightweight, in-browser ML model (TensorFlow.js) to classify detected scripts/trackers into categories (Analytics, Ad-tracking, Fingerprinting, Session Replay) with confidence scores.
- **Popup UI**: A user-friendly popup accessible from the extension icon, displaying detected trackers, their categories, and allowing users to block them. It also shows a real-time Privacy Score (A to F) for the current website.
- **Dashboard (Optional)**: An in-extension dashboard (accessible via popup or new tab) providing graphs and timelines of blocked trackers by domain/category, along with weekly privacy reports.
- **Data Control**: All user data and reports are stored locally using `chrome.storage.local` or IndexedDB, ensuring privacy and no reliance on external servers.
- **OSINT Enrichment (Optional)**: Provides additional information about detected trackers, such as hosting IP, known organization, or domain reputation, by querying public APIs (simulated with static data for showcase).
- **Minimal Permissions**: Requests only necessary Chrome permissions (`webRequest`, `scripting`, `activeTab`, `storage`) to ensure user privacy.

## Project Structure

- `/src/popup/`: Contains the UI components and logic for the extension's popup.
- `/src/background/`: Houses the background service worker script responsible for listening to web requests and managing tracker detection.
- `/src/content/`: Includes content scripts that interact with the DOM to scan for trackers and detect fingerprinting attempts.
- `/src/ml/`: Stores the lightweight ML model and inference logic for tracker classification.
- `/public/`: Contains static assets like `manifest.json`, icons, and logos.
- `/utils/`: A collection of common helper functions and utility scripts.
- `README.md`: This file, providing an overview of the project, features, and setup instructions.

## Tech Stack

- **Vanilla JavaScript / TypeScript**: For robust and maintainable code.
- **TensorFlow.js**: For in-browser machine learning capabilities.
- **TailwindCSS / Minimalist CSS**: For a clean, modern, and responsive user interface.
- **Manifest V3**: Adheres to the latest Chrome Extension Manifest V3 format for enhanced security and performance.

## Setup and Installation

To set up and run InvisiTrack locally, follow these steps:

1. **Clone the repository**:
   ```bash
   git clone <repository_url>
   cd InvisiTrack
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Build the project**:
   ```bash
   npm run build
   ```
   This command copies necessary files to the `public/` directory, preparing the extension for loading.

4. **Load the extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`.
   - Enable **Developer mode** (toggle switch in the top right corner).
   - Click on **Load unpacked**.
   - Select the `public/` directory within your `InvisiTrack` project folder.

5. **(Optional) Run tests**:
   ```bash
   npm test
   ```
   (Note: Unit test stubs are included, but comprehensive tests may need to be added.)

## Contributing

Contributions are welcome! Please feel free to open issues or submit pull requests.

## License

This project is licensed under the MIT License.


