// Comprueba la sintaxis de todos los módulos JavaScript del proyecto con `node --check`.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const skip = new Set(["vendor", "node_modules", ".git"]);

function collect(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return skip.has(entry.name) ? [] : collect(path);
    return /\.(m?js)$/.test(entry.name) ? [path] : [];
  });
}

const files = ["web", "scripts", "tests"].flatMap((dir) => collect(join(root, dir)));
for (const file of files) execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
console.log(`Sintaxis correcta en ${files.length} archivos: ${files.map((file) => relative(root, file).replaceAll("\\", "/")).join(", ")}`);
