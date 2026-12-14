# Change Impact Radar

A prototype product concept for Code0: understand potentially affected code and tests before making a change.

## Requirements

- Node.js 18 or newer
- npm
- Git (recommended)
- A local Java repository, such as Spring PetClinic

## Setup

1. Extract this folder.
2. Open the extracted `change-impact-radar` folder in VS Code.
3. Open the VS Code terminal in this folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Start the frontend and backend:

   ```bash
   npm run dev
   ```

6. Open http://localhost:5173

The API runs at http://localhost:4000.

## Connect Spring PetClinic

Clone the repository separately:

```bash
git clone https://github.com/spring-projects/spring-petclinic.git
```

In the app, enter the **absolute local path** to the cloned folder. Examples:

- Windows: `C:\Users\YourName\spring-petclinic`
- macOS: `/Users/YourName/spring-petclinic`
- Linux: `/home/YourName/spring-petclinic`

Click **Run analysis**.

## How analysis works

- Recursively scans `.java` files (skips common build and dependency folders).
- Reads Git's `git status --short` output to detect changed files.
- Uses lightweight source parsing to find Java imports and object construction references.
- Traverses reverse references to estimate potentially impacted classes.
- Finds test files that mention changed or impacted class names.
- Shows a graph-like view grouped by impact depth.

If Git has no changed Java files, the app uses two sample Java files as demonstration seeds. The UI labels this clearly.

## Limitations

This is an educational prototype, not a full Java compiler or production static-analysis engine. Import/reference relationships do not prove runtime execution paths. It does not currently resolve method overloads, inheritance, reflection, dependency injection, generated code, or all framework wiring. Risk labels are heuristic and must be validated by a developer.

## Suggested demo

1. Run the analysis on Spring PetClinic.
2. Open a Java service file and make a small local edit; save it.
3. Run analysis again.
4. Review the impacted files and test suggestions.
5. Explain the limitations and how Code0's indexed graph could improve precision.

## Project structure

```text
change-impact-radar/
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── server/
│   ├── index.js
│   └── analyzer.js
└── src/
    ├── main.jsx
    ├── App.jsx
    └── styles.css
```
