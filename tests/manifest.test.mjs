/**
 * Manifest guards for the 0.4.0 compatibility release.
 *
 * These assertions are behavioural, not snapshot strings: every range is
 * exercised through node-semver with includePrerelease — the options the host
 * version gate passes in packages/boot/app-boot/src/plugin-compatibility.ts —
 * so a declaration that silently drifts (dropping an older supported line,
 * missing 0.4.0-rc.1, re-adding the unused devDependency) turns this file red
 * instead of breaking an install.
 *
 * Data sources are the shipped manifests themselves: `package.json` for the
 * version/engines/peer/dev declarations and `dsh.client.inject` (the root
 * module spelling every supported release understands), and
 * `dsh.plugin.json` for the runtime manifest that must agree on the version.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import semver from 'semver';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const manifest = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
const pluginManifest = JSON.parse(await readFile(join(ROOT, 'dsh.plugin.json'), 'utf8'));

/** Evaluate engines.dsh exactly as the DSH app-boot gate does. */
function engineAccepts(version) {
  const range = manifest.engines?.dsh;
  assert.equal(typeof range, 'string', 'engines.dsh must be declared');
  return semver.satisfies(version, range, { includePrerelease: true });
}

test('manifest: version is 0.4.0 and matches dsh.plugin.json', () => {
  assert.equal(manifest.version, '0.4.0');
  assert.equal(pluginManifest.version, manifest.version);
});

test('manifest: engines.dsh still accepts the 0.2.2 and 0.3 lines', () => {
  for (const version of ['0.2.2-rc.5', '0.2.2', '0.3.0-rc.1', '0.3.0', '0.3.5']) {
    assert.equal(engineAccepts(version), true, 'engines.dsh must accept ' + version);
  }
});

test('manifest: engines.dsh accepts the DSH 0.4.0-rc.1 target and the 0.4 line', () => {
  for (const version of ['0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.9']) {
    assert.equal(engineAccepts(version), true, 'engines.dsh must accept ' + version);
  }
});

test('manifest: engines.dsh rejects older lines, pre-rc 0.4 builds and 0.5', () => {
  for (const version of ['0.2.1-rc.3', '0.4.0-alpha.3', '0.5.0-alpha.1', '0.5.0']) {
    assert.equal(engineAccepts(version), false, 'engines.dsh must reject ' + version);
  }
});

test('manifest: the react peer covers 18.3.1 and 19.3.1 but not 20.0.0', () => {
  const range = manifest.peerDependencies?.react;
  assert.equal(typeof range, 'string', 'peerDependencies.react must be declared');
  assert.equal(semver.satisfies('18.3.1', range), true);
  assert.equal(semver.satisfies('19.3.1', range), true);
  assert.equal(semver.satisfies('20.0.0', range), false);
});

test('manifest: the typert-protocol dev baseline is 0.4.0-rc.1', () => {
  assert.equal(manifest.devDependencies?.['@deepseek-ai/dsh-typert-protocol'], '0.4.0-rc.1');
});

test('manifest: the unused dsh-session devDependency is gone', () => {
  assert.equal(manifest.devDependencies?.['@deepseek-ai/dsh-session'], undefined);
});

test('manifest: react compiles on 19 types while semver guards the ranges', () => {
  const dev = manifest.devDependencies ?? {};
  assert.equal(dev.react, '19.3.1');
  assert.equal(typeof dev['@types/react'], 'string', '@types/react must be declared');
  assert.equal(dev['@types/react'].startsWith('~19.3'), true);
  assert.notEqual(dev.semver, undefined, 'semver is the test-only range oracle');
});

test('manifest: dsh.client.inject keeps the root spelling and covers the 0.4 input-trigger service', () => {
  const inject = manifest.dsh?.client?.inject;
  assert.equal(Array.isArray(inject), true, 'dsh.client.inject must be an array');
  assert.notEqual(inject.length, 0, 'dsh.client.inject must not be empty');
  for (const id of inject) {
    assert.equal(id.endsWith('/client'), false, id + ' must stay on the root spelling');
  }
  assert.equal(inject.includes('@deepseek-ai/dsh-client-input-trigger'), true,
    'DSH 0.4 provides ctx.inputTriggers from @deepseek-ai/dsh-client-input-trigger');
  assert.equal(inject.includes('@deepseek-ai/dsh-client-ui-input-trigger'), true,
    'the candidate menu package stays declared for older hosts and the visible menu');
});
