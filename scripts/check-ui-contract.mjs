import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceRoot = path.join(root, "src");
const allowedStylesheets = new Set(["@mantine/core/styles.css"]);
const forbiddenPackages = new Set([
  "antd",
  "@radix-ui/themes",
  "@radix-ui/react-icons",
  "@mui/material",
  "@mantine/styles",
  "tailwindcss",
  "@tailwindcss/vite",
  "lucide-react"
]);
const failures = [];

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

for (const file of walk(sourceRoot)) {
  const relative = path.relative(root, file);
  const extension = path.extname(file).toLowerCase();
  if ([".css", ".scss", ".sass", ".less"].includes(extension)) {
    failures.push(`${relative}: application-authored stylesheets are prohibited`);
    continue;
  }
  if (![".ts", ".tsx", ".js", ".jsx"].includes(extension)) continue;

  const source = fs.readFileSync(file, "utf8");
  if (/\bstyle\s*=/.test(source)) failures.push(`${relative}: raw inline styles are prohibited`);
  if (/\bclassName\s*=/.test(source)) failures.push(`${relative}: application-authored class styling is prohibited`);

  for (const match of source.matchAll(/(?:from\s*|import\s*)["']([^"']+\.css)["']/g)) {
    if (!allowedStylesheets.has(match[1])) failures.push(`${relative}: unapproved stylesheet import ${match[1]}`);
  }
  for (const match of source.matchAll(/from\s*["']([^"']+)["']/g)) {
    const packageName = match[1].startsWith("@")
      ? match[1].split("/").slice(0, 2).join("/")
      : match[1].split("/")[0];
    if (forbiddenPackages.has(packageName)) failures.push(`${relative}: prohibited UI dependency ${packageName}`);
  }
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
if (!dependencies["@mantine/core"]) failures.push("package.json: @mantine/core must be installed");
for (const name of forbiddenPackages) {
  if (dependencies[name]) failures.push(`package.json: remove prohibited dependency ${name}`);
}

if (failures.length) {
  console.error("Mantine-only UI contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Mantine UI contract passed: official Mantine styles only; no application-authored CSS, raw inline styles, styling className props, or competing UI libraries.");
