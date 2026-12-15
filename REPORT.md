# Change Impact Radar — Project Report

## Overview

Change Impact Radar is a web prototype that helps developers estimate the downstream impact of Java source-code changes before implementation or release. It is intended as a lightweight demonstration of the change-intelligence workflow that a repository graph can support.

## What it does

- Scans a selected local Java repository for Java source files.
- Detects changed files from Git status, with an option to provide changed paths.
- Extracts package names, class names, imports, constructor references, and declared methods using lightweight parsing.
- Builds reverse dependency relationships to identify potentially impacted components.
- Identifies likely related tests and presents risk levels based on impact depth.
- Provides a browser UI for running and reviewing the analysis.

## Architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React and Vite | Repository-path input and impact visualization |
| API | Express | Health endpoint and analysis request handling |
| Analysis engine | Node.js | Java-file discovery, Git change detection, parsing, dependency traversal, and risk scoring |

The frontend runs on port 5173; the Express API runs on port 4000.

## Validation completed

- Installed the npm dependencies.
- Corrected malformed regular expressions in server/analyzer.js that prevented the Node.js API from starting.
- Started both services with npm run dev.
- Verified the API health endpoint returns an ok status.

## Known limitations

This is a prototype rather than a compiler-backed static-analysis system. Its results are heuristic: imports and object construction reveal possible dependencies, but they do not establish runtime execution. The parser does not fully resolve inheritance, interfaces, method overloads, reflection, dependency injection, generated code, or framework-specific wiring.

## Recommended next steps

1. Parse Java source with an AST-based library rather than regular expressions.
2. Resolve symbols and build a semantic dependency graph.
3. Add automated tests for the analyzer, API, and frontend.
4. Support configurable ignore patterns and explicit changed-file selection in the UI.
5. Integrate repository-index data to improve cross-module and cross-repository impact accuracy.
