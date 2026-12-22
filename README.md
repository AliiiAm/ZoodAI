<div align="center">
  <img src="src/app/ui/logo.svg" width="76" alt="">
  <h1>ZoodAI</h1>
  <p><strong>A Windows workspace for Codex conversations, project files and terminal commands.</strong></p>
  <p>Windows 10 / 11 · x64 · Node.js 22.12+ · WebView2</p>
  <p>
    <a href="https://github.com/Amirhosseini-prg/ZoodAI/releases/latest/download/ZoodAI.exe"><img src="docs/desktop.svg" width="224" alt="Download Desktop for Windows"></a>
    &nbsp;
    <a href="https://github.com/Amirhosseini-prg/ZoodAI/releases/latest/download/ZoodAI-CLI.exe"><img src="docs/cli.svg" width="224" alt="Download CLI for Windows"></a>
  </p>
  <p><a href="https://github.com/Amirhosseini-prg/ZoodAI/releases/latest">Release notes</a> &nbsp; · &nbsp; <a href="https://github.com/Amirhosseini-prg/ZoodAI/releases/latest/download/SHA256SUMS.txt">SHA-256 checksums</a> &nbsp; · &nbsp; <a href="#quick-start">Quick start</a> &nbsp; · &nbsp; <a href="#build-from-source">Build from source</a></p>
</div>

![ZoodAI in dark mode with project conversations, a command result and the message composer](docs/screenshots/chat.png)

## Inside the workspace

| Project files · Light theme | Command palette · Dark theme |
| :---: | :---: |
| [![Browse folders and attach a file to chat](docs/screenshots/files.png)](docs/screenshots/files.png) | [![Find a command by typing a few letters](docs/screenshots/commands.png)](docs/screenshots/commands.png) |

<sub>Captured from the packaged desktop interface with sample projects and messages. Select a screenshot to enlarge it.</sub>

- **Pick up a project** from its expandable conversation list or find it in Recent chats.
- **Work across three profiles** with separate sign-ins, usage information and conversation history.
- **Add context** with image previews, text files, project skills and available plugins.
- **Follow the work** through command output, file changes and the integrated PowerShell or CMD terminal.

> [!IMPORTANT]
> ZoodAI is an independent Codex app-server client. The unsigned executables require a local Codex installation and Node.js. Check the requirements below before launching.

## Requirements

- Windows 10 or 11, x64, with .NET Framework 4.8 recommended.
- [Node.js](https://nodejs.org/) 22.12 or later with support for node:sqlite. The launchers look for Node at `%ProgramFiles%\nodejs\node.exe`.
- Codex Desktop or a compatible native `codex.exe` on PATH. The bridge checks `%LOCALAPPDATA%\OpenAI\Codex\bin` first. A shell wrapper alone will not work.
- [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) for the desktop interface.
- Internet access and a supported ChatGPT account for live requests.

## Quick start

1. Download the executable you need. Compare its PowerShell hash with the matching entry in [SHA256SUMS.txt](https://github.com/Amirhosseini-prg/ZoodAI/releases/latest/download/SHA256SUMS.txt).
2. Open **ZoodAI.exe**, open **Account settings**, and sign in through the browser. Add other accounts if needed.
3. Choose a project. Expand its folder to view conversations or use the pen button for a new chat. Use **Ctrl+K** for a fresh conversation and **Ctrl+/** for commands.
4. Choose a profile from the header. Check the project and access mode before sending a prompt. Start in **Read only**.
5. Paste, drop, or pick an image. Click its thumbnail to preview, click the image to zoom, and press **Esc** to close. The composer accepts one attachment up to 20 MiB. Text attachments are included in the prompt. Arbitrary binary documents are not automatically parsed.

```powershell
Get-FileHash .\ZoodAI.exe -Algorithm SHA256
```

### Skills and plugins

Open the sparkle button beside the composer, or type `/skills` or `/plugins`. Search, select one or more entries, then send your request. Click a selected tag to remove it.

On desktop startup ZoodAI discovers installed Codex plugins, copies enabled local package versions into each profile cache, and updates a managed section of each profile's config.toml. User skill directories can be linked through Windows junctions. Changes inside linked directories affect the original skills. Restart after changing local packages. Use the refresh button to reload the current project's catalog.

Cloud integrations still require installation, permission and authentication for the selected account. **Unavailable** means the integration was discovered in Codex but is missing from this profile. Switching profiles does not transfer authorization or usage allowance.

### History and access

- Each profile keeps its own sign-in and conversation state. Desktop and terminal history are separate.
- Project history reads local Codex sessions. Use **Continue in ZoodAI** to resume a supported thread through the original Codex account. **Codex Local** uses that account directly. Avoid running the same thread in both clients simultaneously.
- **Shared notes** exposes a common local note to the three profiles via MCP. Keep passwords, tokens and sensitive data out of it.
- **Full access** allows file edits and command execution with your Windows user's permissions. Agent actions can run without further approval. Only enable this for trusted projects and instructions. Check generated commands and keep backups.

## Terminal

Run these commands from the repository root in PowerShell. If you downloaded only the CLI, run it directly from your download folder.

```powershell
.\build\ZoodAI-CLI.exe --help
.\build\ZoodAI-CLI.exe --account 1
```

| Command | Action |
| --- | --- |
| `/login 1`, `/switch 2` | Sign in or select a profile |
| `/usage`, `/refresh` | Check usage and refresh account status |
| `/project 1` | Choose a project |
| `/new`, `/history`, `/open 1` | Manage terminal conversations |
| `/access read`, `/access full` | Set project permissions |
| `/stop`, `/help` | Interrupt a response or list commands |

## Build from source

Use Windows PowerShell with Node on PATH and the .NET Framework x64 compiler at `%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe`. The UI assets and WebView2 libraries are included. A normal build needs no npm install.

```powershell
git clone https://github.com/Amirhosseini-prg/ZoodAI.git
Set-Location ZoodAI
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\tests\verify-build.ps1
```

The build stages files in a temporary directory, compiles the desktop host, bundles the app, and writes both launchers and fresh checksums to **build/**. Rebuilds can have different hashes because the compiler and ZIP archive include build metadata.

To regenerate the prepackaged icons, fonts and Markdown dependencies, run `npm ci --ignore-scripts` followed by `npm run assets` before building.

### Tests

```powershell
npm test
node .\tests\agent-test.cjs
```

The first test uses simulated accounts and checks isolation, usage, streaming, permissions and resume. The second runs the installed Codex app-server against a local mock model. It enables full access for a temporary test project and writes a small proof file there. Neither test requires a paid model call. The build verification script checks both executable hashes and compares packaged resources with the source tree.

## Repository layout

| Path | Contents |
| --- | --- |
| [build/](build/) | Windows executables and SHA-256 manifest |
| [src/Launcher.cs](src/Launcher.cs) | Extracts the embedded bundle and starts the desktop host or CLI |
| [src/Host.cs](src/Host.cs) | Windows Forms and WebView2 host |
| [src/app/](src/app/) | Node service, Codex bridge, profiles, workspace, history, extensions, MCP notes and CLI |
| [src/app/ui/](src/app/ui/) | Desktop interface, styles, icons, fonts and Markdown rendering |
| [src/vendor/](src/vendor/) | WebView2 assemblies, loader and notices |
| [tests/](tests/) | Local checks and bundle verification |

## Data and troubleshooting

The desktop host starts a loopback HTTP service with a per-launch token. Prompts, attached content and tool results may be transmitted to Codex or requested integrations. Local files can include unencrypted conversation history, attachments and login credentials. Never publish your runtime data.

| Location | Purpose |
| --- | --- |
| `%LOCALAPPDATA%\TrioDesk\data` | Profile homes, authentication, history, preferences and shared notes |
| `%LOCALAPPDATA%\ZoodAI` | Extracted client versions and WebView2 data |
| `%USERPROFILE%\.codex` | Original Codex installation data, plugins, skills and sessions |
| `%TEMP%\zoodai-images` | Temporary image files, normally removed after a completed turn |

If startup fails, check `node --version`, the Node installation path, WebView2 and the location of codex.exe. If history is missing, verify the original project path and local Codex profile. If a tool is unavailable, check the selected profile's sign-in and integration permissions. Usage limits are enforced by the service.

When reporting a problem, include Windows, Node and Codex versions and redacted steps to reproduce it. Do not attach profile directories, session files or authentication details.

## Third-party notices

See [UI dependency licenses](src/app/Third-party.txt), the [WebView2 license](src/vendor/LICENSE.txt) and [WebView2 notices](src/vendor/NOTICE.txt). No separate open-source license has been specified for ZoodAI itself.
