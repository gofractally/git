// Browser port of PsiDE/ide/test/git.test.mjs.
import { assert, suite } from "./spec.mjs";
const test = suite("Snapshots");
import { bundle, checkout, commit, treeId } from "../ui/git.mjs";

const text = (s) => new TextEncoder().encode(s);
const sample = () =>
  new Map([
    ["src/page.ts", text("export const page = 'Test';\n")],
    ["src.ts", text("source\r\n")],
    ["src0.ts", text("other")],
    ["empty", new Uint8Array()],
    ["nested/one/two", text("source\r\n")],
    ["assets/\u{10000}.bin", Uint8Array.of(0, 255, 1)],
    ["assets/\ue000.bin", Uint8Array.of(0, 128, 9)],
    ["assets/big.bin", Uint8Array.from({ length: 131071 }, (_, i) => i % 251)],
  ]);
const author = "Ada <ada@example.test>";
const epoch = 1700000000;

test("Git snapshots survive a browser structured clone and preserve prior data", async () => {
  const files = sample();
  const old = sample();
  const save = commit(files, undefined, "Initial", author, epoch);
  files.get("src/page.ts")[0] = 0;
  const first = structuredClone(await save);
  assert.equal(first.tree, await treeId(old));
  assert.deepEqual(await checkout(first), old);
  assert.equal(await treeId(new Map([...old].reverse())), first.tree);
  assert.equal(
    (await commit(old, null, "Initial", author, epoch)).head,
    first.head,
  );
  assert.notEqual(
    (await commit(old, null, "Initial", author, epoch + 1)).head,
    first.head,
  );
  const second = await commit(files, first, "Edit");
  assert.equal(second.history[0].author, "PsiDE User");
  assert.deepEqual(
    second.history.map((c) => c.oid),
    [second.head, first.head],
  );
  assert.equal(first.history.length, 1);
  assert.deepEqual(await checkout(second), files);
  assert.deepEqual(await checkout(second, first.head), old);
  const restored = await checkout(second);
  restored.get("src/page.ts")[1] = 17;
  assert.deepEqual(await checkout(second), files);
  await assert.rejects(commit(files, second, "Retry"), /No changes/);
});

test("Git rejects ambiguous paths, unsupported identities and altered objects", async () => {
  await assert.rejects(commit(new Map(), null, "empty"), /no files/);
  await assert.rejects(commit(sample(), null, "   "), /message/);
  await assert.rejects(commit(sample(), null, "hello", "Ada\nextra"), /author/);
  await assert.rejects(treeId(new Map([[".git/config", text("")]])), /Invalid/);
  await assert.rejects(treeId(new Map([["../a", text("")]])), /Invalid/);
  await assert.rejects(
    treeId(
      new Map([
        ["a", text("")],
        ["a/file", text("")],
      ]),
    ),
    /Conflicting/,
  );
  await assert.rejects(
    treeId(
      new Map([
        ["a/file", text("")],
        ["a", text("")],
      ]),
    ),
    /Conflicting/,
  );
  const repo = await commit(sample(), null, "Initial");
  repo.objects.get(repo.tree).bytes[0] ^= 1;
  await assert.rejects(checkout(repo), /corrupt/);
  await assert.rejects(bundle(repo), /corrupt/);
});
