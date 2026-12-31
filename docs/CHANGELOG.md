# Changelog

This document records changes, updates, fixes and improvements made to the project over time.
It serves as a reference for tracking version history and release details.

[See the latest release in GitHub.](https://github.com/mbedded/obsidian-web-task-dashboard/releases/latest)

## Version 2.x

### [2.0.0](https://github.com/mbedded/obsidian-web-task-dashboard/releases/tag/2.0.0)

**Breaking change:** This plugin uses Obsidian's Keychain to store sensitive values like passwords and tokens.
The settings storage format has also changed.

If you’re upgrading from a previous version, follow these steps:

- Quit Obsidian.
- Delete `<VAULT>/.obsidian/plugins/web-task-dashboard/data.json`.
- Start Obsidian and reconfigure the plugin.

If you haven’t used a version before, no action is needed.

#### Features

- Use Obsidian's keychain to store the token/password needed for Tracks.
- Add cache to open dialogs for "create task" and "edit task" quicker.

#### Fixes

- Apply changed settings immediately. If the dashboard is open, it will be closed.

#### Other

- Require Obsidian 1.14.4 or later for Keychain compatibility.
- Replace obsolete methods to reduce future maintenance.
- Refactor how settings are named and stored.

## Version 1.x

### [1.1.0](https://github.com/mbedded/obsidian-web-task-dashboard/releases/tag/1.1.0)

#### Features

- Add "reload" button when the dashboard shows an error message.
- Add feature "edit task". The edit dialog is opened via double-click on a given task.
- Add command: "Reload" to reload all contexts and tasks. This refreshes the dashboard.
- Add command: "Create new task" to create a new task via command line and dialog.

#### Other

- Improve error messages when service is not available or when no contexts exist.
  Error messages will be logged to console and shown via `Notice`.
- Update dependencies via Dependabot.

### [1.0.1](https://github.com/mbedded/obsidian-web-task-dashboard/releases/tag/1.0.1)

- Minor code changes to satisfy Obsidian ESLint requirements for listing this plugin in the official plugin repository. 

### [1.0.0](https://github.com/mbedded/obsidian-web-task-dashboard/releases/tag/1.0.0)

#### Features

- Initial release of this plugin.
- Localization added for DE and EN.
- Basic functionality to show contexts and tasks. Tasks can be created, deleted and marked as done.
- **Only [Tracks](https://github.com/TracksApp/tracks) is currently supported.**

#### CI

- Setup of a CI pipeline using Github-Actions.
