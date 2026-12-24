# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-05

## [1.1.0] - 2026-12-05

### Added

- First version of the Paprika integration, created from the Gladys JavaScript template.
- Read-only access to a Paprika account through its cloud (email and password in the configuration): a `Paprika` device with recipe, meals-today and groceries-to-buy counters, and today's and tomorrow's menus as text.
- Scene triggers `meal_planned` and `grocery_item_added`, scene actions `refresh_paprika` and `get_menu`, and the `paprika_menu` dashboard widget.
- A "Test the connection" button in the configuration.
- Manifest texts and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

### Removed

- The demo devices, weather provider, scene entries and widget of the template.

[Unreleased]: https://github.com/gboulvin/gladys-paprika/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-paprika/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-paprika/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-paprika/releases/tag/v1.1.0
