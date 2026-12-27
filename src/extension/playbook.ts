import * as fs from "fs";
import * as path from "path";
import * as tmp from "tmp";

export async function withPlaybook<T>(
  workspace: string | undefined,
  role: string,
  playbook: string,
  variables: string,
  run: (file: string, varsFile?: string) => Promise<T>
): Promise<T> {
  const dir = tmp.dirSync({ unsafeCleanup: true });
  const write = (content: string) => {
    const file = tmp.tmpNameSync({ dir: dir.name });
    fs.writeFileSync(file, content, { flag: "wx", mode: 0o600 });
    return file;
  };

  try {
    // Ansible searches beside the playbook after collections and configured role
    // paths. Link only the selected workspace role there as a fallback.
    if (workspace !== undefined && role !== "" && role !== "." && role !== ".." && role === path.basename(role)) {
      const localRole = path.join(workspace, "roles", role);
      if (fs.statSync(localRole, { throwIfNoEntry: false })?.isDirectory() === true) {
        fs.symlinkSync(localRole, path.join(dir.name, role), "dir");
      }
    }
    return await run(write(playbook), variables.trim() === "" ? undefined : write(variables));
  } finally {
    dir.removeCallback();
  }
}
