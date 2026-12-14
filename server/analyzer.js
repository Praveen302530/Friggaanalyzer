import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const IGNORED_DIRECTORIES = new Set([
  ".git", "target", "build", "node_modules", ".idea", ".gradle", ".mvn"
]);

async function collectJavaFiles(root, current = root, result = []) {
  const entries = await fs.readdir(current, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(current, entry.name);

    if (entry.isDirectory() && !IGNORED_DIRECTORIES.has(entry.name)) {
      await collectJavaFiles(root, fullPath, result);
    } else if (entry.isFile() && entry.name.endsWith(".java")) {
      result.push(fullPath);
    }
  }

  return result;
}

function parseJava(source, relativePath) {
  const packageName =
    source.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1] || "";

  const className =
    source.match(/\b(?:class|interface|enum|record)\s+(\w+)/)?.[1] ||
    path.basename(relativePath, ".java");

  const imports = [...source.matchAll(
    /^\s*import\s+(?:static\s+)?([\w.*]+)\s*;/gm
  )].map(match => match[1]);

  const constructedClasses = [...source.matchAll(
    /\bnew\s+([A-Z]\w*)\s*\(/g
  )].map(match => match[1]);

  const methods = [...source.matchAll(
    /\b(?:public|protected|private)\s+(?:static\s+)?[\w<>, ?\[\].]+\s+(\w+)\s*\(/g
  )]
    .map(match => match[1])
    .filter(name => !["if", "for", "while", "switch", "catch"].includes(name));

  return {
    className,
    packageName,
    imports,
    constructedClasses: [...new Set(constructedClasses)],
    methods: [...new Set(methods)],
    source,
    path: relativePath
  };
}

async function getGitChangedFiles(repoPath) {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["status", "--short"],
      { cwd: repoPath, maxBuffer: 1024 * 1024 }
    );

    return stdout
      .split(/\r?\n/)
      .filter(Boolean)
      .map(line => line.slice(3).trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function isTestFile(file) {
  return /test/i.test(file.path) || /Test$|Tests$/.test(file.className);
}

function riskFor(depth, category) {
  if (category === "Test") return "Medium";
  if (depth === 0 || depth === 1) return "High";
  if (depth === 2) return "Medium";
  return "Low";
}

export async function analyzeRepository(repoPath, requestedChangedFiles = []) {
  const root = path.resolve(repoPath);
  const rootStat = await fs.stat(root).catch(() => null);

  if (!rootStat?.isDirectory()) {
    throw new Error("Repository path is not a valid directory.");
  }

  const absoluteFiles = await collectJavaFiles(root);

  if (absoluteFiles.length === 0) {
    throw new Error("No Java source files found. Try a Java repository such as Spring PetClinic.");
  }

  const parsedFiles = [];

  for (const absolutePath of absoluteFiles) {
    const source = await fs.readFile(absolutePath, "utf8");
    const relativePath = path.relative(root, absolutePath).split(path.sep).join("/");
    parsedFiles.push(parseJava(source, relativePath));
  }

  const gitFiles = await getGitChangedFiles(root);
  const requested = [...requestedChangedFiles, ...gitFiles]
    .map(file => String(file).replaceAll("\\", "/").replace(/^\.\//, ""))
    .filter(Boolean);

  const changedPaths = [...new Set(requested)]
    .filter(filePath => parsedFiles.some(file => file.path === filePath));

  const usingDemoSeed = changedPaths.length === 0;
  const seedPaths = usingDemoSeed
    ? parsedFiles.slice(0, Math.min(2, parsedFiles.length)).map(file => file.path)
    : changedPaths;

  const seedNames = new Set(seedPaths.map(filePath =>
    path.basename(filePath, ".java")
  ));

  // An edge A -> B means source A imports or constructs class B.
  // If B changes, A is considered a possible downstream impact.
  const edges = [];

  for (const sourceFile of parsedFiles) {
    for (const targetFile of parsedFiles) {
      if (sourceFile.path === targetFile.path) continue;

      const imported = sourceFile.imports.some(importName =>
        importName === `${targetFile.packageName}.${targetFile.className}` ||
        importName.endsWith(`.${targetFile.className}`)
      );

      const constructed = sourceFile.constructedClasses.includes(targetFile.className);

      if (imported || constructed) {
        edges.push({
          source: sourceFile.className,
          target: targetFile.className,
          sourcePath: sourceFile.path,
          targetPath: targetFile.path,
          relation: imported ? "imports / references" : "constructs"
        });
      }
    }
  }

  const impactedByName = new Map();
  const queue = [];

  for (const seedPath of seedPaths) {
    const seed = parsedFiles.find(file => file.path === seedPath);
    if (!seed) continue;

    impactedByName.set(seed.className, {
      file: seed,
      depth: 0,
      reasons: ["Selected or detected as a changed file"]
    });
    queue.push({ name: seed.className, depth: 0 });
  }

  while (queue.length > 0) {
    const current = queue.shift();

    for (const edge of edges) {
      if (edge.target !== current.name || impactedByName.has(edge.source)) continue;

      const parent = parsedFiles.find(file => file.className === edge.source);
      if (!parent) continue;

      const depth = current.depth + 1;

      impactedByName.set(edge.source, {
        file: parent,
        depth,
        reasons: [`${parent.className} ${edge.relation} ${current.name}`]
      });

      queue.push({ name: edge.source, depth });
    }
  }

  const impacted = [...impactedByName.values()].map(({ file, depth, reasons }) => {
    const category = isTestFile(file)
      ? "Test"
      : depth === 0
        ? "Changed file"
        : "Dependent component";

    return {
      name: file.className,
      path: file.path,
      depth,
      category,
      risk: riskFor(depth, category),
      reasons,
      methods: file.methods.slice(0, 10)
    };
  });

  const relatedTests = parsedFiles
    .filter(isTestFile)
    .map(testFile => {
      const referencedNames = [...impactedByName.keys()];
      const related = referencedNames.some(name =>
        testFile.source.includes(name) ||
        testFile.className.replace(/Tests?$/, "") === name
      );

      return {
        name: testFile.className,
        path: testFile.path,
        relevance: related ? "Likely related" : "Needs review"
      };
    })
    .filter(test => test.relevance === "Likely related");

  const visibleNodeNames = new Set(impacted.map(item => item.name));
  const visibleEdges = edges.filter(edge =>
    visibleNodeNames.has(edge.source) && visibleNodeNames.has(edge.target)
  );

  const summary = {
    impactedComponents: impacted.length,
    high: impacted.filter(item => item.risk === "High").length,
    medium: impacted.filter(item => item.risk === "Medium").length,
    low: impacted.filter(item => item.risk === "Low").length,
    relatedTests: relatedTests.length
  };

  return {
    repository: path.basename(root),
    repositoryPath: root,
    scannedFiles: parsedFiles.length,
    changedFiles: seedPaths.map(filePath => ({
      path: filePath,
      demo: usingDemoSeed
    })),
    usingDemoSeed,
    summary,
    impacted,
    relatedTests,
    graph: {
      nodes: impacted.map(item => ({
        id: item.name,
        label: item.name,
        path: item.path,
        category: item.category,
        risk: item.risk,
        depth: item.depth
      })),
      edges: visibleEdges
    },
    notes: [
      usingDemoSeed
        ? "No modified Java files were detected. The first two Java files are used as demonstration seeds. Make a Git change and re-run for a working-tree analysis."
        : "Changed Java files were detected from Git status or manually selected paths.",
      "This prototype uses lightweight Java source parsing, not a full compiler or semantic call-graph engine.",
      "Import and construction relationships are potential dependencies, not proof of runtime execution paths."
    ]
  };
}
