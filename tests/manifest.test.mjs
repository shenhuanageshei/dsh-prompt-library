/**
 * Manifest guards for the 0.3.0 compatibility release (design D1/D2/D4/D5, §7).
 *
 * These assertions are behavioural, not snapshot strings: every range is
 * exercised through node-semver, the same algorithm the host version gate uses,
 * so a declaration that silently drifts (dropping 0.2.2-rc.5 support, widening to
 * 0.4.0, re-adding the unused devDependency) turns this file red instead of
 * breaking an install.
 *
 * Data sources are the shipped manifests themselves: `package.json` for the
 * version/engines/peer/dev declarations and `dsh.client.inject` (D3 keeps the
 * root module spelling, which 0.2.2-rc.5 also understands), and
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

test('manifest: version is 0.3.0 and matches dsh.plugin.json', () => {
  assert.equal(manifest.version, '0.3.0');
  assert.equal(pluginManifest.version, manifest.version);
});

test('manifest: engines.dsh accepts the 0.2.2 line', () => {
  const range = manifest.engines?.dsh;
  assert.equal(typeof range, 'string', 'engines.dsh must be declared');
  assert.equal(semver.satisfies('0.2.2-rc.5', range), true);
});

test('manifest: engines.dsh accepts the 0.3.0 line', () => {
  const range = manifest.engines?.dsh;
  assert.equal(typeof range, 'string', 'engines.dsh must be declared');
  assert.equal(semver.satisfies('0.3.0-rc.1', range), true);
});

test('manifest: engines.dsh rejects releases older than 0.2.2-rc.5', () => {
  const range = manifest.engines?.dsh;
  assert.equal(typeof range, 'string', 'engines.dsh must be declared');
  assert.equal(semver.satisfies('0.2.1-rc.3', range), false);
});

test('manifest: engines.dsh rejects 0.4.0', () => {
  const range = manifest.engines?.dsh;
  assert.equal(typeof range, 'string', 'engines.dsh must be declared');
  assert.equal(semver.satisfies('0.4.0', range), false);
});

test('manifest: the react peer covers 18.3.1 and 19.3.1 but not 20.0.0', () => {
  const range = manifest.peerDependencies?.react;
  assert.equal(typeof range, 'string', 'peerDependencies.react must be declared');
  assert.equal(semver.satisfies('18.3.1', range), true);
  assert.equal(semver.satisfies('19.3.1', range), true);
  assert.equal(semver.satisfies('20.0.0', range), false);
});

test('manifest: the typert-protocol dev baseline is 0.3.0-rc.1', () => {
  assert.equal(manifest.devDependencies?.['@deepseek-ai/dsh-typert-protocol'], '0.3.0-rc.1');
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

test('manifest: dsh.client.inject keeps the root module spelling', () => {
  const inject = manifest.dsh?.client?.inject;
  assert.equal(Array.isArray(inject), true, 'dsh.client.inject must be an array');
  assert.notEqual(inject.length, 0, 'dsh.client.inject must not be empty');
  for (const id of inject) {
    assert.equal(id.endsWith('/client'), false, id + ' must stay on the root spelling (D3)');
  }
});
