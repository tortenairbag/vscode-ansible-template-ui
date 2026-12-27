const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const tmp = require("tmp");
const { withPlaybook } = require("../bin/extension/playbook");

test("workspace roles are a fallback beside the temporary playbook", async t => {
  const workspace = tmp.dirSync({ unsafeCleanup: true });
  t.after(workspace.removeCallback);
  const role = path.join(workspace.name, "roles", "myrole");
  fs.mkdirSync(role, { recursive: true });

  const dir = await withPlaybook(workspace.name, "myrole", "play", "hi: there", async (file, vars) => {
    const base = path.dirname(file);
    assert.equal(fs.realpathSync(path.join(base, "myrole")), fs.realpathSync(role));
    assert.equal(fs.existsSync(path.join(base, "roles")), false);
    assert.equal(fs.readFileSync(vars, "utf8"), "hi: there");
    return base;
  });
  assert.equal(fs.existsSync(dir), false);
  assert.equal(fs.existsSync(role), true);
});

test("a missing local role leaves Ansible's search paths alone and failures clean up", async () => {
  let dir;
  await assert.rejects(withPlaybook(__dirname, "global", "play", "", async (file, vars) => {
    dir = path.dirname(file);
    assert.deepEqual(fs.readdirSync(dir), [path.basename(file)]);
    assert.equal(vars, undefined);
    throw new Error("render failed");
  }), /render failed/);
  assert.equal(fs.existsSync(dir), false);
});
