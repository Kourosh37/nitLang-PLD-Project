import {
  accessSync,
  appendFileSync,
  constants,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const remove = process.argv[2] === "remove";
const { platform, arch, env } = process;
const os = platform === "win32" ? "windows" : platform === "darwin" ? "macos" : platform;
const target = os + "-" + arch;
const build = new Map([
  ["windows-x64", "windows"],
  ["linux-x64", "linux"],
  ["linux-arm64", "linux:arm64"],
  ["macos-arm64", "macos"],
  ["macos-x64", "macos:x64"],
]).get(target);
if (!build) fail("Unsupported target: " + target);

const dir = join(import.meta.dir, "..", "dist", target);
const binary = join(dir, platform === "win32" ? "nitlang.exe" : "nitlang");
if (!remove && !existsSync(binary))
  fail("Missing " + binary + ". Run bun run build:" + build + " first.");

function run(command: string[]) {
  const result = Bun.spawnSync(command, {
    env: { ...env, NITLANG_DIR: dir, NITLANG_ACTION: remove ? "remove" : "add" },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (!result.success) fail("Could not update PATH.");
}

function updatePath() {
  if (platform === "win32") {
    if (dir.includes(";")) fail("PATH entries cannot contain semicolons on Windows.");
    run([
      "powershell.exe",
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `
      $ErrorActionPreference = 'Stop'
      $path = [Environment]::GetEnvironmentVariable('Path', 'User')
      $entries = $path -split ';'
      if ($env:NITLANG_ACTION -eq 'remove') {
        if ($entries -notcontains $env:NITLANG_DIR) { exit 0 }
        $updated = ($entries -ne $env:NITLANG_DIR) -join ';'
      } else {
        if ($entries -contains $env:NITLANG_DIR) { exit 0 }
        $updated = if ($path) { "$env:NITLANG_DIR;$path" } else { $env:NITLANG_DIR }
      }
      [Environment]::SetEnvironmentVariable('Path', $updated, 'User')`,
    ]);
    return;
  }

  if (!remove) accessSync(binary, constants.X_OK);
  if (dir.includes(":")) fail("PATH entries cannot contain colons on Unix.");
  const shell = basename(env.SHELL || (platform === "darwin" ? "zsh" : "bash"));
  if (shell === "fish") {
    run([
      "fish",
      "-c",
      remove
        ? 'if set -l i (contains -i -- "$NITLANG_DIR" $fish_user_paths); set -eU fish_user_paths[$i]; end'
        : 'fish_add_path -U "$NITLANG_DIR"',
    ]);
    return;
  }

  const home = homedir();
  let file: string;
  if (shell === "zsh") file = join(env.ZDOTDIR || home, ".zshrc");
  else if (shell === "bash") {
    file = join(home, ".bashrc");
    if (platform === "darwin") {
      file =
        [".bash_profile", ".bash_login", ".profile"]
          .map((name) => join(home, name))
          .find((name) => existsSync(name)) ?? join(home, ".bash_profile");
    }
  } else if (shell === "sh") file = join(home, ".profile");
  else fail("Unsupported shell. Update PATH manually for: " + dir);

  const quoted = "'" + dir.replaceAll("'", "'\\''") + "'";
  const entry = `case ":$PATH:" in
  *:${quoted}:*) ;;
  *) export PATH=${quoted}:"$PATH" ;;
esac`;
  const block = "\n# NITLang\n" + entry + "\n";
  const config = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (remove) {
    const updated = config.replaceAll(block, "");
    if (updated !== config) writeFileSync(file, updated);
  } else if (!config.includes(entry)) {
    appendFileSync(file, block);
  }
  console.log("Shell configuration: " + file);
}

try {
  updatePath();
  console.log(
    remove
      ? "Removed from PATH if present: " + dir + ". Restart your terminal."
      : "Configured PATH for " + dir + ". Restart your terminal and run nitlang --help.",
  );
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
