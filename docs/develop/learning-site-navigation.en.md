# Learning-site navigation

English | [中文](learning-site-navigation.md)

## Application routes

F-012 configures the existing theme shell from `src/config/learning-navigation.mjs`. Home, the original reading sample, Categories, Tags, Archives, and Search use existing generated routes. The header reuses the existing Home title link and Search control; its text navigation contains Reading sample, Categories, Tags, and Archives. The reading sidebar and footer expose all six destinations.

The theme's category, tag, archive, and search templates are splash pages without a reading sidebar. Their footer keeps all six destinations available. This change neither changes those templates nor adds another header. A mistakes destination will require an implemented page before it can enter this route inventory. The existing home-page mind-map link remains outside this navigation work package.

## Responsive behavior

The original mobile drawer, current-link markers, keyboard handlers, search shortcut, and compact table-of-contents control remain in the theme. Application CSS hides text navigation between 50 and 72 rem, where the existing header also supports the compact table of contents. When visible answer controls occupy the header, text navigation also stays hidden between 72 and 80 rem to retain the complete application title. Wider screens show the four header links. Narrow screens use the existing drawer on reading pages and the footer on splash pages.

All colors, controls, spacing, and icons continue to come from the theme. The application adds no browser script, network request, storage key, custom select, or copied theme component.

## Verification and evidence

`learning-navigation.yml` checks out the actual PR head, runs the archive and homepage-data regressions and repository gates, and builds the application. Separate cloud jobs build both the fixed pre-change application at `bdc322b851bc6275e3dfb3d79fce2d579badfe9d` and the candidate. They reuse F041 helpers and the Playwright configuration from `5ddcf75ae142aec851d478121a8789b47d8fe6da`; the adapter declares its changes and hashes. The new scenario is pinned to the candidate independently of the application under test.

The browser scenario clicks both header and sidebar links, verifies rendered destinations and current states, reloads, goes back, uses keyboard navigation and Escape, searches actual indexed content, and opens the compact table of contents. Desktop and mobile light and dark projects retain original captures, capture attempts, traces, and raw assertions. One declared light desktop project additionally resizes both Home and Reading sample to 360, 799, 800, 1151, 1152, 1279, and 1280 pixels to check real breakpoint boundaries; the other three projects explicitly skip that duplicate sweep. Actual clipping-container and text-range geometry verifies that candidate desktop titles and visible controls fit. Before geometry remains an observation of the older application, not an assertion that its title never clips.

Evidence records application commit and tree, scenario commit and hash, frozen harness hashes, runtime, viewport, theme, operations, and image hashes. Before evidence proves the old two-item drawer; it is not candidate acceptance. A failed browser run remains a failure even if static gates pass. Original synthetic samples are the only content in public artifacts.

The permitted reference navigation was observed through its actual DOM and clicks, but the reference browser failed to produce screenshots. Its private observation receipt is retained outside this public repository. Reference visual equivalence, missing prerequisites, and independent final acceptance remain blocked until evidenced; this application change does not close Issue 13 by itself. The existing mobile title truncation in the pre-change fixture is also recorded separately from route availability.

## Rollback

Revert the application navigation commit to restore the original inline sidebar, header, and footer arrays and remove the custom stylesheet import. The theme package and archive store are unchanged. Revert the separate scenario and documentation commits if removing their CI evidence workflow as well. A data migration is unnecessary.

## Navigation in the integrated homepage

The composed candidate uses a splash homepage, with the header, four activity entries and complete footer for navigation. Reading retains the original desktop sidebar and mobile drawer. The combined browser scenario checks each real surface, current state, refresh, history, search and compact TOC; the before scenario still tests the original homepage. No data beyond original synthetic material is introduced.
