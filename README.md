# 🚀 Siftly - Gmail AI Assistant Chrome Extension

<div align="center">
  <img src="extension/public/icons/icon.svg" width="120" height="120" alt="Siftly Logo">
  
  [![Chrome Web Store](https://img.shields.io/badge/Chrome-Extension-blue?style=for-the-badge&logo=google-chrome)](https://chrome.google.com/webstore)
  [![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
  [![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react)](https://reactjs.org/)
</div>

## 🎯 Overview

Siftly is an intelligent Gmail assistant that automatically categorizes emails, provides one-click actions, and enhances your email experience with AI-powered features.

### ✨ Key Features

- **🏷️ Smart Categorization** - Auto-categorize emails into Work, Personal, Friends, Promotions, etc.
- **🧹 One-Click Actions** - Empty trash, delete spam, bulk operations
- **🤖 AI Integration** - Smart replies, email summaries, and writing assistance
- **📊 Email Analytics** - Visual insights into your email patterns
- **⚡ Real-time Processing** - Instant categorization as emails arrive
- **🔒 Privacy-First** - Your data never leaves your browser

## 📦 Installation

### Method 1: Load Unpacked Extension (Development)

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/siftly.git
   cd siftly/extension
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the extension**
   ```bash
   npm run build
   ```

4. **Load in Chrome**
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `dist` folder from the project

### Method 2: Chrome Web Store (Coming Soon)

The extension will be available on the Chrome Web Store soon!

## 🔐 OAuth2 Setup Guide

To use Siftly with Gmail, you need to set up OAuth2 credentials:

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Create Project" or select an existing project
3. Name your project (e.g., "Siftly Gmail Assistant")

### Step 2: Enable Gmail API

1. In the Cloud Console, go to "APIs & Services" > "Library"
2. Search for "Gmail API"
3. Click on it and press "Enable"

### Step 3: Configure OAuth Consent Screen

1. Go to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type (or Internal for G Suite)
3. Fill in the required information:
   - **App name**: Siftly Gmail Assistant
   - **User support email**: Your email
   - **Developer contact**: Your email
4. Add scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.modify`
   - `https://www.googleapis.com/auth/gmail.labels`
5. Add test users (your email addresses)

### Step 4: Create OAuth2 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Choose "Chrome Extension" as application type
4. Add your extension ID (found in `chrome://extensions/` after loading)
5. Copy the **Client ID**

### Step 5: Update Extension Configuration

1. Open `extension/public/manifest.json`
2. Replace `YOUR_CLIENT_ID` with your actual Client ID:
   ```json
   "oauth2": {
     "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
     "scopes": [...]
   }
   ```

3. Rebuild the extension:
   ```bash
   npm run build
   ```

4. Reload the extension in Chrome

## 🎮 Usage Guide

### Getting Started

1. **Click the Siftly icon** in your Chrome toolbar
2. **Authenticate with Gmail** - Grant necessary permissions
3. **Configure preferences** - Set up categories and AI options
4. **Visit Gmail** - See Siftly features integrated directly

### Gmail Integration Features

#### 🔮 Floating Assistant Widget
- Located at bottom-right of Gmail
- Quick access to stats and actions
- Keyboard shortcut: `Alt + S`

#### 🎨 Email Categories
- Automatic categorization with color-coded badges
- Confidence indicators for AI predictions
- Custom rules for specific senders

#### ✍️ Compose Assistant
- AI-powered writing suggestions
- Email templates (Professional, Friendly, Decline)
- Smart reply generation

#### 🛠️ Toolbar Actions
- **Categorize** - Auto-categorize selected emails
- **Smart Clean** - Intelligent email cleanup
- Keyboard shortcuts available

### Popup Features

#### 📧 Email Management
- View all emails with categories
- Search and filter functionality
- Bulk selection and actions

#### ⚡ Quick Actions
- Mark as read/unread
- Archive messages
- Apply labels
- Move to trash

#### ⚙️ Settings
- Auto-categorization toggle
- Notification preferences
- AI API key configuration

## 🤖 AI Configuration (Optional)

For enhanced AI features, you can add your own API key:

### OpenAI Setup
1. Get API key from [OpenAI Platform](https://platform.openai.com/)
2. Add in Siftly settings
3. Enjoy enhanced AI features

### Claude API Setup
1. Get API key from [Anthropic Console](https://console.anthropic.com/)
2. Add in Siftly settings
3. Experience Claude-powered assistance

## 🛠️ Development

### Project Structure
```
siftly/
├── extension/
│   ├── src/
│   │   ├── background.ts       # Service worker
│   │   ├── content/           # Gmail integration
│   │   ├── components/        # React components
│   │   ├── services/          # API services
│   │   └── store/             # State management
│   ├── public/
│   │   ├── manifest.json      # Extension config
│   │   └── popup.html         # Popup entry
│   └── dist/                  # Built extension
```

### Available Scripts

```bash
# Development build with watch
npm run dev

# Production build
npm run build

# Type checking
npm run type-check

# Linting
npm run lint

# Testing
npm run test
```

### Tech Stack

- **Frontend**: React 19, TypeScript 5
- **State**: Zustand
- **Styling**: Tailwind CSS
- **Build**: Webpack 5
- **APIs**: Gmail API, Chrome Extensions API

## 🔒 Privacy & Security

- ✅ **No data collection** - All processing happens locally
- ✅ **Minimal permissions** - Only what's needed for functionality
- ✅ **Open source** - Full transparency
- ✅ **Secure OAuth2** - Industry-standard authentication

## 🐛 Troubleshooting

### Common Issues

#### Extension not working after install
1. Ensure you've completed OAuth setup
2. Check permissions in Chrome settings
3. Try reloading the extension

#### Gmail features not appearing
1. Refresh Gmail page
2. Check console for errors (F12)
3. Ensure you're on `mail.google.com`

#### Authentication issues
1. Clear Chrome cookies for Google
2. Re-authenticate through popup
3. Check OAuth2 credentials

## 🤝 Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📜 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file.

## 🙏 Acknowledgments

- Gmail API team for excellent documentation
- Chrome Extensions team for the platform
- React & TypeScript communities
- All contributors and users

## 📧 Contact

- **GitHub Issues**: [Report bugs](https://github.com/chihtengma/siftly/issues)
- **Email**: chihtengma416@gmail.com

---

<div align="center">
  Made with ❤️ by ChihTeng Ma
  <br>
  <!-- <a href="https://siftly.app">siftly.app</a> -->
</div>