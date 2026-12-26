# DisSync

DisSync is a Windows desktop app that reads the active foreground window and shows it as your Discord Rich Presence over local RPC. You do not need to register apps manually or run it as administrator.

## Features

- Detects the active Windows foreground application automatically without manual app registration or administrator rights.
- Syncs the active application name and session start time to Discord Rich Presence using only a public Application ID, with automatic reconnection.
- Provides Start, Pause, and Stop controls from both the main window and the system tray, starting stopped until enabled.
- Supports an application exclusion list and clears presence on pause, stop, exclusion, screen lock, system suspend, or exit.
- Stores settings and exclusions locally and sends no window titles, URLs, file paths, or Discord tokens.

## Installation

### Prerequisites

- Windows 10 or Windows 11 (64-bit)
- Discord Desktop installed, running, and signed in
- Node.js LTS and npm
- A Discord Application ID from the [Discord Developer Portal](https://discord.com/developers/applications) (only the public ID is needed)

### Setup from source

1. Clone the repository:
   
   ```powershell
   git clone https://github.com/RozhakDev/DisSync.git
   cd DisSync
   ```

2. Install dependencies:
   
   ```powershell
   npm install
   ```

3. Create a local `.env` file and add your Discord Application ID:
   
   ```powershell
   Copy-Item .env.example .env
   ```
   
   ```env
   DISSYNC_DISCORD_CLIENT_ID=your_discord_application_id_here
   ```

4. Start the app in development mode:
   
   ```powershell
   npm run dev
   ```

5. Optionally build a Windows installer in `dist/`:
   
   ```powershell
   npm run package
   ```

## Usage

1. Open Discord Desktop, then launch DisSync. Sync stays stopped until you click **Start**.
2. Open **Settings** to confirm your Discord Application ID (loaded from `.env` if not saved yet), adjust **Poll Interval (ms)** (`500` to `5000`, default `1000`), and toggle **Auto-reconnect to Discord**. Click **Save Settings** if you make changes.
3. Click **Start** to detect the foreground app and update your Discord Rich Presence.
4. Add executable or app names under **Exclusions** (or click **Exclude current app**) to hide specific apps.
5. Use **Pause** or **Stop** from the window or system tray menu to stop updates and clear your current presence.
6. Closing the window minimizes DisSync to the system tray. Select **Quit** from the tray menu to clear your presence and exit.

## Development

### Scripts

| Command             | Purpose                  |
| ------------------- | ------------------------ |
| `npm run dev`       | Start in dev mode        |
| `npm run build`     | Build into `out/`        |
| `npm run typecheck` | Type check               |
| `npm run lint`      | Lint `src/` and `tests/` |
| `npm run test:run`  | Run all tests            |
| `npm run package`   | Build Windows installer  |

### Project structure

```text
DisSync/
├── src/
│   ├── shared/          # IPC contracts and constants
│   ├── main/            # Domain, application, infrastructure, and Electron host
│   ├── preload/         # Sandboxed contextBridge API
│   └── renderer/        # React + Fluent UI v9 interface
└── tests/
    ├── support/         # Shared fixtures and fakes
    ├── unit/            # Unit tests
    ├── integration/     # Integration tests
    ├── regression/      # Regression tests
    └── e2e/             # Win32 smoke test
```

### Testing notes

Automated tests cover business logic, IPC validation, atomic settings writes, reconnect backoff, RPC race guards, lifecycle events, and a live Win32 detector smoke test on Windows. Live Discord Desktop rendering and interactive window behavior need a manual check with Discord running.

## License

Licensed under the MIT License. See [LICENSE](LICENSE).

Copyright (c) 2026 Rozhak
