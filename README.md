# CookMitra — Bharat AI Recipe App 🍲

CookMitra is an AI-powered Indian recipe companion built with **React Native** and **Expo**. Discover recipes, generate dishes from ingredients you already have, save favorites, and chat with an AI cooking assistant.

## Features

- **AI recipe generation** — create recipes from selected ingredients, cuisine, dietary preference, and a cooking-time limit.
- **Chef Mitra chat** — ask cooking questions or request recipe ideas through the in-app assistant.
- **Explore recipes** — browse and discover recipes.
- **Favorites** — save recipes you want to revisit.
- **Authentication and profile** — sign in, register, and manage your profile.
- **Persistent chat history** — conversation history is stored locally.
- **Connectivity handling** — displays a dedicated screen when the device is offline.
- **Cross-platform app** — built with Expo for Android, iOS, and web.

## Tech Stack

| Area | Technologies |
|---|---|
| Mobile app | React Native, Expo |
| Language | JavaScript |
| Navigation | React Navigation (bottom tabs and native stack) |
| Backend communication | Axios, REST API |
| Authentication / data services | Supabase |
| Local persistence | AsyncStorage |
| Connectivity | React Native NetInfo |
| UI and feedback | Expo Vector Icons, Lottie, React Native Toast Message |
| Build tooling | Expo, EAS, npm or Bun |

## App Sections

- **Home** — recipe home screen and featured content.
- **Explore** — discover recipes.
- **AI Kitchen** — generate recipes and chat with Chef Mitra.
- **Favorites** — access saved recipes.
- **Profile** — account and profile options.

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- npm (or Bun)
- Expo-compatible Android or iOS device, or an emulator/simulator
- A running backend API and configured Supabase project for connected features

### 1. Clone the repository

```bash
git clone https://github.com/bhargav7014/Bharat-ai-recipe-app.git
cd Bharat-ai-recipe-app
```

### 2. Install dependencies

Using npm:

```bash
npm install
```

Or using Bun:

```bash
bun install
```

### 3. Configure environment variables

Create a local `.env` file in the project root. Configure the values required by your Supabase setup and backend deployment.

The API client supports these optional API URL variables:

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Preferred local backend API base URL |
| `EXPO_PUBLIC_LOCAL_API_URL` | Additional local backend API base URL |
| `EXPO_PUBLIC_ONLINE_API_URL` | Deployed backend API base URL used as an online fallback |

The API base URL should include the `/api` prefix when your backend uses the routes configured by this app. For example, a local backend might use `http://localhost:5000/api`.

The app also uses Supabase. Set the Supabase project URL and public client key expected by `src/api/supabase.js` in your local environment.

> **Security:** Never commit your real `.env` file, service-role keys, access tokens, or other secrets. Keep private credentials on the server. Expo `EXPO_PUBLIC_*` variables are bundled into the client and must not contain secrets.

### 4. Start the app

```bash
npx expo start
```

Then:
- Press `a` to open on an Android emulator.
- Press `i` to open on an iOS simulator (macOS required).
- Press `w` to open the web version.
- Scan the QR code with Expo Go on a compatible device.

You can also use the package scripts:

```bash
npm run android
npm run ios
npm run web
```

## Backend API

The mobile app communicates with a separate REST API. The API client in `src/api/api.js` includes connectivity checks and supports local and deployed API URLs.

The AI Kitchen currently calls these endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/ai/generate` | Generate a recipe from ingredients and preferences |
| `POST` | `/chat/ask` | Send a cooking question to Chef Mitra |
| `GET` | `/recipes/test` | Check backend connectivity |

A compatible backend must be running and reachable from the device/emulator. For a physical phone, use your computer's LAN IP address rather than `localhost`.

## Project Structure

```text
Bharat-ai-recipe-app/
├── assets/                 # App icons, splash screen, and visual assets
├── src/
│   ├── api/                # Axios API client and Supabase setup
│   ├── components/         # Reusable UI components
│   ├── context/            # Shared React context (favorites)
│   ├── navigation/          # App and bottom-tab navigation
│   ├── screens/             # Home, Explore, AI, auth, Favorites, Profile
│   ├── storage/             # Local session and chat persistence
│   ├── theme/               # Shared design tokens and theme
│   └── utils/               # Error handling and recipe image helpers
├── App.js                   # Root app providers and connectivity handling
├── app.json                 # Expo app configuration
├── index.js                 # Expo entry point
└── package.json             # Dependencies and scripts
```

## Notes

- Recipe generation and chat require a reachable backend API.
- Authentication-related functionality requires valid Supabase configuration.
- The app checks local API candidates before attempting the configured online API URL.
- Do not use production secrets in a client-side environment file.

## Contributing

Contributions, bug reports, and suggestions are welcome. For substantial changes, open an issue first to discuss the proposed update.

## License

No license is currently specified for this repository. All rights are reserved unless a license is added by the repository owner.
