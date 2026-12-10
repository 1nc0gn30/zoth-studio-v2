import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GITHUB_OPS_VERSION,
  DUAL_ORG_OWNERS,
  EXPECTED_GITHUB_TOOLCHAINS,
  REPO_SLUG_REGEX,
  SAMPLE_OFFLINE_REPOS,
  SAMPLE_COMMIT_LOG,
  SAMPLE_WORKFLOW_HARDENED,
  SAMPLE_WORKFLOW_VULNERABLE,
  GITHUB_TAB_IDS,
  GITHUB_FILTER_IDS,
  GITHUB_QUERY_CAP,
  isValidRepoSlug,
  redactSensitiveOutput,
  redactPayload,
  maskSigningKey,
  neutralizeCsvCell,
  gradeFromScore,
  parseGitRemotes,
  parseGitStatusPorcelainV2,
  auditRepository,
  parseConventionalCommits,
  lintWorkflowYaml,
  evaluateSigningConfig,
  buildHostGitSnapshot,
  buildOfflineGitSnapshot,
  exportGitHubOpsJson,
  exportGitHubOpsMarkdown,
  exportGitHubOpsCsv,
  parseGithubDeepLink,
  buildGithubDeepLink,
} from '../src/utils/githubOpsEngine.js';

// Synthetic token/key builders (concatenated to avoid tripping static secret scanners)
const FAKE_GITHUB_PAT = 'github_' + 'pat_' + 'AbCdEf1234567890';
const FAKE_GHP = 'ghp_' + 'A1B2C3D4E5F6G7H8';
const FAKE_GHO = 'gho_' + '1234567890abcdef';
const FAKE_GHU = 'ghu_' + '1234567890abcdef';
const FAKE_GHS = 'ghs_' + '1234567890abcdef';
const FAKE_GHR = 'ghr_' + '1234567890abcdef';
const FAKE_SK = 'sk-' + 'fakeKeyMaterial_12345678';
const FAKE_AIZA = 'AIza' + 'SyDummyKeyValue0123456789';
const FAKE_AKIA = 'AKIA' + '1234567890ABCDEF';
const FAKE_PEM_HEADER = '-----BEGIN ' + 'RSA PRIVATE KEY-----';
const FAKE_PEM_FOOTER = '-----END ' + 'RSA PRIVATE KEY-----';
const FAKE_PEM_BLOCK = `${FAKE_PEM_HEADER}\nMIIEowIBAAKCAQEAtest\n${FAKE_PEM_FOOTER}`;

test('exported constants are frozen and match expected invariants', () => {
  assert.equal(GITHUB_OPS_VERSION, '2.4.0');
  assert.deepEqual(DUAL_ORG_OWNERS, { primary: 'NullAITech', personal: '1nc0gn30' });
  assert.equal(Object.isFrozen(DUAL_ORG_OWNERS), true);

  assert.equal(Object.isFrozen(EXPECTED_GITHUB_TOOLCHAINS), true);
  assert.deepEqual(
    EXPECTED_GITHUB_TOOLCHAINS.map((t) => t.id),
    ['git', 'gh', 'gpg', 'ssh']
  );

  assert.ok(REPO_SLUG_REGEX instanceof RegExp);
  assert.equal(Object.isFrozen(SAMPLE_OFFLINE_REPOS), true);
  assert.equal(SAMPLE_OFFLINE_REPOS.length, 3);
  assert.equal(typeof SAMPLE_COMMIT_LOG, 'string');
  assert.equal(typeof SAMPLE_WORKFLOW_HARDENED, 'string');
  assert.equal(typeof SAMPLE_WORKFLOW_VULNERABLE, 'string');

  assert.equal(Object.isFrozen(GITHUB_TAB_IDS), true);
  assert.deepEqual(GITHUB_TAB_IDS, ['fleet', 'commits', 'ci', 'signing']);
  assert.equal(Object.isFrozen(GITHUB_FILTER_IDS), true);
  assert.deepEqual(GITHUB_FILTER_IDS, ['all', 'dual-org', 'missing-mirror', 'dirty']);
  assert.equal(GITHUB_QUERY_CAP, 200);
});

test('isValidRepoSlug validates safe slugs and rejects traversal, separators, and oversize inputs', () => {
  assert.equal(isValidRepoSlug('zoth-studio-v2'), true);
  assert.equal(isValidRepoSlug('repo.name_123'), true);
  assert.equal(isValidRepoSlug('  trimmed-ok  '), true);
  assert.equal(isValidRepoSlug('a'.repeat(100)), true);

  assert.equal(isValidRepoSlug('a'.repeat(101)), false);
  assert.equal(isValidRepoSlug(''), false);
  assert.equal(isValidRepoSlug('   '), false);
  assert.equal(isValidRepoSlug('.'), false);
  assert.equal(isValidRepoSlug('..'), false);
  assert.equal(isValidRepoSlug('foo..bar'), false);
  assert.equal(isValidRepoSlug('NullAITech/zoth-studio-v2'), false);
  assert.equal(isValidRepoSlug('foo\\bar'), false);
  assert.equal(isValidRepoSlug('has space'), false);
  assert.equal(isValidRepoSlug('bad$char'), false);
  assert.equal(isValidRepoSlug(null), false);
  assert.equal(isValidRepoSlug(undefined), false);
  assert.equal(isValidRepoSlug(42), false);
  assert.equal(isValidRepoSlug({}), false);
});

test('redactSensitiveOutput scrubs private keys, URL credentials, token patterns, and home paths', () => {
  assert.equal(redactSensitiveOutput(null), '');
  assert.equal(redactSensitiveOutput(undefined), '');
  assert.equal(redactSensitiveOutput(12345), '12345');

  // Full PEM block and header-only PEM
  assert.equal(
    redactSensitiveOutput(`before ${FAKE_PEM_BLOCK} after`),
    'before [REDACTED_PRIVATE_KEY] after'
  );
  assert.equal(
    redactSensitiveOutput(`header only: ${FAKE_PEM_HEADER}`),
    'header only: [REDACTED_PRIVATE_KEY]'
  );

  // Embedded credentials in HTTP/HTTPS URLs
  assert.equal(
    redactSensitiveOutput('https://alice:democred@github.com/NullAITech/repo.git'),
    'https://[REDACTED_CRED]@github.com/NullAITech/repo.git'
  );
  assert.equal(
    redactSensitiveOutput('http://bot:demopw@example.com/hook'),
    'http://[REDACTED_CRED]@example.com/hook'
  );

  // All supported token shapes
  for (const token of [
    FAKE_GITHUB_PAT,
    FAKE_GHP,
    FAKE_GHO,
    FAKE_GHU,
    FAKE_GHS,
    FAKE_GHR,
    FAKE_SK,
    FAKE_AIZA,
    FAKE_AKIA,
  ]) {
    assert.equal(
      redactSensitiveOutput(`leaked=${token};`),
      'leaked=[REDACTED_TOKEN];',
      `expected token shape to be redacted`
    );
  }

  // Linux & macOS home paths across delimiters
  assert.equal(
    redactSensitiveOutput('/home/demo/workspace/zoth-studio-v2 and "/Users/demo.user/dev"'),
    '~/workspace/zoth-studio-v2 and "~/dev"'
  );
  assert.equal(redactSensitiveOutput('/home/alice'), '~');
  assert.equal(redactSensitiveOutput('clean text with no secrets'), 'clean text with no secrets');
});

test('redactPayload recursively scrubs nested objects and arrays without mutating input', () => {
  const input = {
    path: '/home/demo/repo',
    nested: {
      url: `https://user:${FAKE_GHP}@github.com/NullAITech/app.git`,
      list: ['/Users/dev/keys', FAKE_SK, 99, true, null, undefined],
    },
  };
  const snapshotBefore = structuredClone(input);

  const output = redactPayload(input);
  assert.deepEqual(input, snapshotBefore);
  assert.equal(output.path, '~/repo');
  assert.equal(output.nested.url, 'https://[REDACTED_CRED]@github.com/NullAITech/app.git');
  assert.deepEqual(output.nested.list, ['~/keys', '[REDACTED_TOKEN]', 99, true, null, undefined]);
});

test('maskSigningKey handles empty, secrets, SSH public keys, paths, and GPG key IDs', () => {
  assert.equal(maskSigningKey(''), '');
  assert.equal(maskSigningKey(null), '');
  assert.equal(maskSigningKey('   '), '');

  assert.equal(maskSigningKey(FAKE_PEM_BLOCK), '[REDACTED_KEY_MATERIAL]');
  assert.equal(maskSigningKey(FAKE_GHP), '[REDACTED_KEY_MATERIAL]');

  assert.equal(
    maskSigningKey('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMockPublicKeyMaterial123456 user@host'),
    'ssh-ed25519 AAAAC3Nz...123456'
  );
  assert.equal(maskSigningKey('ecdsa-sha2-nistp256 SHORTBODY'), 'ecdsa-sha2-nistp256 [KEY]');
  assert.equal(
    maskSigningKey('sk-ssh-ed25519@openssh.com AAAAGnNrLXNzaC1lZDI1NTE5AAAAITestKey999999'),
    'sk-ssh-ed25519@openssh.com AAAAGnNr...999999'
  );

  assert.equal(maskSigningKey('/home/demo/.ssh/id_ed25519.pub'), '~/.ssh/id_ed25519.pub');
  assert.equal(maskSigningKey('~/.ssh/id_ed25519.pub'), '~/.ssh/id_ed25519.pub');
  assert.equal(maskSigningKey('/etc/ssh/signing.pub'), '/etc/ssh/signing.pub');

  assert.equal(maskSigningKey('ABCDEF1234567890'), 'ABCDEF...7890');
  assert.equal(maskSigningKey('ABCD1234'), 'ABCD1234');
});

test('neutralizeCsvCell prefixes spreadsheet formula triggers and redacts secrets', () => {
  assert.equal(neutralizeCsvCell(null), '');
  assert.equal(neutralizeCsvCell(undefined), '');
  assert.equal(neutralizeCsvCell('safe-value'), 'safe-value');

  for (const prefix of ['=', '+', '-', '@', '\t', '\r']) {
    const raw = `${prefix}CMD()`;
    assert.equal(neutralizeCsvCell(raw), `'${raw}`);
  }
  assert.equal(neutralizeCsvCell('   =SUM(A1:A2)'), "'   =SUM(A1:A2)");
  assert.equal(neutralizeCsvCell('  +1-800'), "'  +1-800");
  assert.equal(neutralizeCsvCell(`=${FAKE_GHP}`), "'=[REDACTED_TOKEN]");
  assert.equal(neutralizeCsvCell('/home/demo/file.csv'), '~/file.csv');
});

test('gradeFromScore maps every boundary and invalid score deterministically', () => {
  assert.equal(gradeFromScore(100), 'A+');
  assert.equal(gradeFromScore(95), 'A+');
  assert.equal(gradeFromScore(94.9), 'A');
  assert.equal(gradeFromScore(90), 'A');
  assert.equal(gradeFromScore(89), 'B');
  assert.equal(gradeFromScore(80), 'B');
  assert.equal(gradeFromScore(79), 'C');
  assert.equal(gradeFromScore(70), 'C');
  assert.equal(gradeFromScore(69), 'D');
  assert.equal(gradeFromScore(60), 'D');
  assert.equal(gradeFromScore(59), 'F');
  assert.equal(gradeFromScore(0), 'F');
  assert.equal(gradeFromScore(-20), 'F');
  assert.equal(gradeFromScore(Number.NaN), 'F');
  assert.equal(gradeFromScore(undefined), 'F');
});

test('parseGitRemotes parses HTTPS/SSH dual-org mirrors, leaks, slug mismatches, and non-GitHub remotes', () => {
  const empty = parseGitRemotes('');
  assert.equal(empty.remoteCount, 0);
  assert.equal(empty.dualOrgReady, false);
  assert.equal(empty.embeddedCredLeaks, 0);

  const dualOrg = parseGitRemotes(
    [
      'origin\tgit@github.com:nullaitech/zoth-studio-v2.git (fetch)',
      'origin\tgit@github.com:nullaitech/zoth-studio-v2.git (push)',
      'personal\tssh://git@github.com/1NC0GN30/zoth-studio-v2.git (fetch)',
      'personal\thttps://github.com/1NC0GN30/zoth-studio-v2/ (push)',
      'malformed line with too many tokens here extra',
    ].join('\n')
  );
  assert.equal(dualOrg.remoteCount, 2);
  assert.equal(dualOrg.hasNullAITech, true);
  assert.equal(dualOrg.hasPersonal1nc0gn30, true);
  assert.equal(dualOrg.dualOrgReady, true);
  assert.equal(dualOrg.slugMismatch, false);
  assert.equal(dualOrg.embeddedCredLeaks, 0);
  assert.equal(dualOrg.remotes[0].protocol, 'ssh');
  assert.equal(dualOrg.remotes[0].fetchUrl, 'git@github.com:nullaitech/zoth-studio-v2.git');
  assert.equal(dualOrg.remotes[0].pushUrl, 'git@github.com:nullaitech/zoth-studio-v2.git');

  const leakyMismatch = parseGitRemotes(
    [
      `origin\thttps://user:${FAKE_GHP}@github.com/NullAITech/repo-alpha.git (fetch)`,
      'mirror\thttps://github.com/1nc0gn30/repo-beta.git',
      'local\t/home/demo/bare.git (fetch)',
      'plainhttp\thttp://git.internal/team/repo.git (fetch)',
    ].join('\n')
  );
  assert.equal(leakyMismatch.embeddedCredLeaks, 1);
  assert.equal(leakyMismatch.slugMismatch, true);
  assert.deepEqual(leakyMismatch.repoNames, ['repo-alpha', 'repo-beta']);
  const origin = leakyMismatch.remotes.find((r) => r.name === 'origin');
  assert.equal(origin.hasEmbeddedCred, true);
  assert.equal(origin.fetchUrl, 'https://[REDACTED_CRED]@github.com/NullAITech/repo-alpha.git');
  assert.equal(leakyMismatch.remotes.find((r) => r.name === 'local').fetchUrl, '~/bare.git');
  assert.equal(leakyMismatch.remotes.find((r) => r.name === 'local').protocol, 'other');
  assert.equal(leakyMismatch.remotes.find((r) => r.name === 'plainhttp').protocol, 'http');
});

test('parseGitStatusPorcelainV2 handles v2, v1 fallback, detached HEAD, conflicts, and 50-file cap', () => {
  const empty = parseGitStatusPorcelainV2('');
  assert.equal(empty.branch, 'unknown');
  assert.equal(empty.oid, null);
  assert.equal(empty.clean, true);
  assert.equal(empty.dirtyCount, 0);

  const v2 = parseGitStatusPorcelainV2(
    [
      '# branch.oid 1234567890abcdef1234567890abcdef12345678',
      '# branch.head main',
      '# branch.upstream origin/main',
      '# branch.ab +3 -2',
      '1 M. N... 100644 100644 100644 aaaaaaa bbbbbbb src/staged.js',
      '1 .M N... 100644 100644 100644 aaaaaaa bbbbbbb src/unstaged.js',
      '2 R. N... 100644 100644 100644 aaaaaaa bbbbbbb R100 src/new.js\tsrc/old.js',
      'u UU N... 100644 100644 100644 100644 aaaaaaa bbbbbbb ccccccc conflict/file.js',
      '? /home/demo/untracked.txt',
    ].join('\n')
  );
  assert.equal(v2.oid, '1234567890ab');
  assert.equal(v2.branch, 'main');
  assert.equal(v2.upstream, 'origin/main');
  assert.equal(v2.ahead, 3);
  assert.equal(v2.behind, 2);
  assert.equal(v2.detached, false);
  assert.equal(v2.staged, 2);
  assert.equal(v2.unstaged, 1);
  assert.equal(v2.unmerged, 1);
  assert.equal(v2.untracked, 1);
  assert.equal(v2.dirtyCount, 5);
  assert.equal(v2.clean, false);
  assert.equal(v2.files.at(-1).path, '~/untracked.txt');

  // Initial oid + detached HEAD in v2
  const detachedV2 = parseGitStatusPorcelainV2('# branch.oid (initial)\n# branch.head (detached)');
  assert.equal(detachedV2.oid, '(initial)');
  assert.equal(detachedV2.detached, true);

  // Porcelain v1 fallback
  const v1 = parseGitStatusPorcelainV2(
    [
      '## feat/demo...origin/feat/demo [ahead 4, behind 1]',
      'M  staged-v1.js',
      ' M unstaged-v1.js',
      'MM both-v1.js',
      'AA conflict-v1.js',
      '?? untracked-v1.js',
    ].join('\n')
  );
  assert.equal(v1.branch, 'feat/demo');
  assert.equal(v1.upstream, 'origin/feat/demo');
  assert.equal(v1.ahead, 4);
  assert.equal(v1.behind, 1);
  assert.equal(v1.staged, 2);
  assert.equal(v1.unstaged, 2);
  assert.equal(v1.unmerged, 1);
  assert.equal(v1.untracked, 1);
  assert.equal(v1.dirtyCount, 6);

  const v1Detached = parseGitStatusPorcelainV2('## HEAD (no branch)');
  assert.equal(v1Detached.detached, true);
  assert.equal(v1Detached.branch, '(detached)');

  // 50-file cap on files array while preserving accurate counts
  const manyUntracked = Array.from({ length: 65 }, (_, i) => `? file-${i}.txt`).join('\n');
  const capped = parseGitStatusPorcelainV2(manyUntracked);
  assert.equal(capped.untracked, 65);
  assert.equal(capped.dirtyCount, 65);
  assert.equal(capped.files.length, 50);
});

test('auditRepository scores clean dual-org repos at 100 and penalizes every defect class accurately', () => {
  // Default empty call: no remotes (-25), clean working tree => 75 (C)
  const emptyAudit = auditRepository();
  assert.equal(emptyAudit.score, 75);
  assert.equal(emptyAudit.grade, 'C');
  assert.ok(emptyAudit.findings.some((f) => f.code === 'NO_REMOTES_CONFIGURED'));
  assert.ok(emptyAudit.findings.some((f) => f.code === 'CLEAN_WORKING_TREE'));

  // Perfect dual-org repo with commit signing enabled
  const perfect = auditRepository({
    repo: 'zoth-studio-v2',
    remoteText: [
      'origin\tgit@github.com:NullAITech/zoth-studio-v2.git (fetch)',
      'personal\tgit@github.com:1nc0gn30/zoth-studio-v2.git (fetch)',
    ].join('\n'),
    statusText: '# branch.head main\n# branch.ab +0 -0',
    signing: { commitGpgSign: true, gpgFormat: 'ssh' },
    lastCommit: {
      hash: 'abcdef1234567890',
      subject: `feat: clean commit from /home/demo/dev ${'x'.repeat(200)}`,
      date: '2026-12-09T00:00:00Z',
    },
  });
  assert.equal(perfect.score, 100);
  assert.equal(perfect.grade, 'A+');
  assert.ok(perfect.findings.some((f) => f.code === 'DUAL_ORG_PARITY_OK'));
  assert.ok(perfect.findings.some((f) => f.code === 'COMMIT_SIGNING_ON'));
  assert.equal(perfect.lastCommit.hash, 'abcdef123456');
  assert.equal(perfect.lastCommit.subject.length, 140);
  assert.ok(perfect.lastCommit.subject.includes('~/dev'));

  // Missing both expected owners (-25) + signing off (-5) + ahead (-3) + behind (-8) => 59 (F)
  const wrongOrg = auditRepository({
    repo: '/home/demo/custom',
    remoteText: 'origin\thttps://github.com/other-org/custom.git (fetch)',
    statusText: '# branch.head main\n# branch.upstream origin/main\n# branch.ab +2 -1',
    signing: { commitGpgSign: false },
  });
  assert.equal(wrongOrg.repo, '~/custom');
  assert.equal(wrongOrg.score, 59);
  assert.equal(wrongOrg.grade, 'F');
  assert.ok(wrongOrg.findings.some((f) => f.code === 'DUAL_ORG_PARITY_MISSING'));
  assert.ok(wrongOrg.findings.some((f) => f.code === 'BRANCH_BEHIND_UPSTREAM'));
  assert.ok(wrongOrg.findings.some((f) => f.code === 'BRANCH_AHEAD_UPSTREAM'));
  assert.ok(wrongOrg.findings.some((f) => f.code === 'COMMIT_SIGNING_OFF'));

  // Stacked severe issues clamp score to 0
  const stackedStatus = [
    '# branch.head (detached)',
    'u UU N... 100644 100644 100644 100644 a b c conflict.js',
    ...Array.from({ length: 12 }, (_, i) => `? dirty-${i}.txt`),
  ].join('\n');
  const worst = auditRepository({
    repo: 'broken-repo',
    remoteText: [
      `origin\thttps://u:${FAKE_GHP}@github.com/NullAITech/repo-a.git (fetch)`,
      'mirror\thttps://github.com/other/repo-b.git (fetch)',
    ].join('\n'),
    statusText: stackedStatus,
    signing: { commitGpgSign: false },
  });
  assert.equal(worst.score, 0);
  assert.equal(worst.grade, 'F');
  for (const code of [
    'REMOTE_CREDENTIAL_LEAK',
    'DUAL_ORG_PARITY_MISSING',
    'REMOTE_SLUG_MISMATCH',
    'DETACHED_HEAD',
    'UNMERGED_CONFLICTS',
    'DIRTY_WORKING_TREE',
  ]) {
    assert.ok(worst.findings.some((f) => f.code === code), `missing finding ${code}`);
  }
});

test('parseConventionalCommits computes semver bumps, compliance, markdown, and redaction', () => {
  const empty = parseConventionalCommits('', { currentVersion: 'v1.2.3', repoName: 'demo' });
  assert.equal(empty.currentVersion, '1.2.3');
  assert.equal(empty.nextVersion, '1.2.3');
  assert.equal(empty.bump, 'NONE');
  assert.equal(empty.compliancePct, 100);
  assert.equal(empty.totalCommits, 0);

  // Sample log -> MINOR bump
  const sample = parseConventionalCommits(SAMPLE_COMMIT_LOG, { currentVersion: '2.3.0' });
  assert.equal(sample.bump, 'MINOR');
  assert.equal(sample.nextVersion, '2.4.0');
  assert.equal(sample.totalCommits, 6);
  assert.equal(sample.validCount, 6);
  assert.equal(sample.nonConformingCount, 0);
  assert.equal(sample.compliancePct, 100);
  assert.ok(sample.releaseNotesMarkdown.includes('## Release `v2.4.0` — zoth-studio-v2'));
  assert.ok(sample.releaseNotesMarkdown.includes('### Features'));
  assert.ok(sample.releaseNotesMarkdown.includes('### Security Hardening'));

  // MAJOR via bang (!) and BREAKING CHANGE text, with long SHA truncated to 7 chars
  const major = parseConventionalCommits(
    [
      'abcdef1234567890abcdef1234567890abcdef12 feat(api)!: remove legacy endpoint',
      'fix: migrate config (BREAKING CHANGE for /home/demo/cfg)',
    ].join('\n'),
    { currentVersion: 'v3.4.5', repoName: '/home/demo/my-app' }
  );
  assert.equal(major.bump, 'MAJOR');
  assert.equal(major.nextVersion, '4.0.0');
  assert.equal(major.breakingCount, 2);
  assert.equal(major.commits[0].hash, 'abcdef1');
  assert.equal(major.repoName, '~/my-app');
  assert.ok(major.releaseNotesMarkdown.includes('### Breaking Changes'));
  assert.ok(major.releaseNotesMarkdown.includes('~/cfg'));
  assert.ok(!major.releaseNotesMarkdown.includes('/home/demo'));

  // PATCH bump (perf/refactor/revert/security/fix) and invalid currentVersion fallback
  const patch = parseConventionalCommits('perf(core): optimize parser', { currentVersion: 'not-semver' });
  assert.equal(patch.currentVersion, '0.0.0');
  assert.equal(patch.bump, 'PATCH');
  assert.equal(patch.nextVersion, '0.0.1');

  // Docs/chore only -> NONE bump
  const none = parseConventionalCommits('docs: update readme\nchore: bump metadata', { currentVersion: '1.0.0' });
  assert.equal(none.bump, 'NONE');
  assert.equal(none.nextVersion, '1.0.0');

  // Non-conforming: malformed line + unknown type
  const mixed = parseConventionalCommits(
    ['fix: valid fix', 'wip(ui): unknown type', 'Merge branch main into feature'].join('\n'),
    { currentVersion: '1.0.0' }
  );
  assert.equal(mixed.validCount, 1);
  assert.equal(mixed.nonConformingCount, 2);
  assert.equal(mixed.compliancePct, 33);
  assert.ok(mixed.nonConforming[0].reason.includes('Unknown commit type'));
  assert.ok(mixed.releaseNotesMarkdown.includes('### Needs Conventional Rewording'));
});

test('lintWorkflowYaml scores hardened vs vulnerable workflows and edge cases', () => {
  const hardened = lintWorkflowYaml(SAMPLE_WORKFLOW_HARDENED);
  assert.equal(hardened.score, 100);
  assert.equal(hardened.grade, 'A+');
  assert.equal(hardened.actionsCount, 2);
  assert.equal(hardened.pinnedShaCount, 2);
  assert.equal(hardened.unpinnedCount, 0);
  assert.equal(hardened.hasPermissionsBlock, true);
  assert.equal(hardened.hasConcurrency, true);
  assert.equal(hardened.hasPullRequestTarget, false);
  assert.ok(hardened.findings.some((f) => f.code === 'ACTIONS_SHA_PINNED'));
  assert.ok(hardened.findings.some((f) => f.code === 'PERMISSIONS_EXPLICIT'));
  assert.ok(hardened.findings.some((f) => f.code === 'CONCURRENCY_OK'));

  const vuln = lintWorkflowYaml(SAMPLE_WORKFLOW_VULNERABLE);
  assert.equal(vuln.score, 0);
  assert.equal(vuln.grade, 'F');
  assert.equal(vuln.unpinnedMutableHits, 1);
  assert.equal(vuln.secretEchoHits, 1);
  assert.equal(vuln.scriptInjectionHits, 1);
  assert.equal(vuln.hasPullRequestTarget, true);
  for (const code of [
    'ACTION_UNPINNED_BRANCH',
    'SECRET_ECHO_RISK',
    'SCRIPT_INJECTION_EXPR',
    'PERMISSIONS_MISSING',
    'PWN_REQUEST_PR_TARGET',
    'CONCURRENCY_MISSING',
    'TIMEOUT_MISSING',
  ]) {
    assert.ok(vuln.findings.some((f) => f.code === code), `expected finding ${code}`);
  }

  // Edge cases: write-all, floating tag, missing @ref, local/docker actions ignored,
  // comments ignored, pull_request_target without head checkout, printf secret, issue.body injection
  const edgeYaml = [
    'name: Edge Audit',
    'on: [pull_request_target]',
    'permissions: write-all',
    'concurrency:',
    '  group: ci',
    '  cancel-in-progress: true',
    'jobs:',
    '  test:',
    '    timeout-minutes: 10',
    '    steps:',
    '      # uses: actions/checkout@main',
    '      # echo "${{ secrets.IGNORED }}"',
    '      - uses: ./.github/actions/local',
    '      - uses: docker://alpine:3.20',
    '      - uses: actions/checkout@v4',
    '      - uses: custom/no-ref',
    '      - run: printf "%s" "${{ secrets.API_KEY }}"',
    '      - run: echo "${{ github.event.issue.body }}"',
  ].join('\n');
  const edge = lintWorkflowYaml(edgeYaml);
  assert.equal(edge.actionsCount, 2); // local & docker skipped; comments skipped
  assert.equal(edge.floatingTagHits, 1);
  assert.equal(edge.unpinnedMutableHits, 1);
  assert.equal(edge.secretEchoHits, 1);
  assert.equal(edge.scriptInjectionHits, 1);
  assert.ok(edge.findings.some((f) => f.code === 'PERMISSIONS_WRITE_ALL'));
  assert.ok(edge.findings.some((f) => f.code === 'PR_TARGET_TRIGGER'));
  assert.ok(!edge.findings.some((f) => f.code === 'PWN_REQUEST_PR_TARGET'));
  assert.ok(edge.findings.some((f) => f.code === 'ACTION_FLOATING_TAG'));
  assert.ok(edge.findings.some((f) => f.code === 'ACTION_UNPINNED_BRANCH'));

  // Empty workflow: -15 (permissions) -8 (concurrency) -4 (timeout) = 73 (C)
  const empty = lintWorkflowYaml('');
  assert.equal(empty.score, 73);
  assert.equal(empty.grade, 'C');
});

test('evaluateSigningConfig handles SSH, OpenPGP, private key blocking, and slug sanitization', () => {
  const defaults = evaluateSigningConfig();
  assert.equal(defaults.score, 45);
  assert.equal(defaults.grade, 'F');
  assert.equal(defaults.format, 'ssh');
  assert.equal(defaults.privateKeyDetected, false);
  assert.ok(defaults.findings.some((f) => f.code === 'COMMIT_SIGN_DISABLED'));
  assert.ok(defaults.findings.some((f) => f.code === 'TAG_SIGN_DISABLED'));
  assert.ok(defaults.findings.some((f) => f.code === 'SIGNING_KEY_UNSET'));

  const hardenedSsh = evaluateSigningConfig({
    commitGpgSign: true,
    tagGpgSign: true,
    gpgFormat: 'ssh',
    signingKey: ['/home/', 'demo/.', 'ssh/id', '_ed255', '19.pub'].join(''),
    allowedSignersFile: '/home/demo/.ssh/allowed_signers',
    userName: 'Neal\nFrazier',
    userEmail: 'contact@nullai.tech\r\n',
    repoSlug: 'zoth-studio-v2',
  });
  assert.equal(hardenedSsh.score, 100);
  assert.equal(hardenedSsh.grade, 'A+');
  assert.equal(hardenedSsh.signingKeyMasked, '~/.ssh/id_ed25519.pub');
  assert.equal(hardenedSsh.allowedSignersFile, '~/.ssh/allowed_signers');
  assert.ok(hardenedSsh.gitconfigSnippet.includes('\tname = NealFrazier'));
  assert.ok(hardenedSsh.gitconfigSnippet.includes('\tformat = ssh'));
  assert.ok(hardenedSsh.dualPushCommands.includes('NullAITech/zoth-studio-v2.git'));
  assert.ok(hardenedSsh.dualPushCommands.includes('1nc0gn30/zoth-studio-v2.git'));

  const openpgp = evaluateSigningConfig({
    commitGpgSign: true,
    tagGpgSign: true,
    gpgFormat: 'OPENPGP',
    signingKey: ['012345', '6789AB', 'CDEF'].join(''),
    repoSlug: '../evil/path',
  });
  assert.equal(openpgp.score, 100);
  assert.equal(openpgp.format, 'openpgp');
  assert.equal(openpgp.signingKeyMasked, '012345...CDEF');
  assert.ok(openpgp.gitconfigSnippet.includes('\tprogram = gpg'));
  assert.ok(openpgp.dualPushCommands.includes('NullAITech/my-repo.git'));

  // Private key pasted into signingKey must be stripped and penalized
  const leaked = evaluateSigningConfig({
    commitGpgSign: true,
    tagGpgSign: true,
    gpgFormat: 'ssh',
    signingKey: FAKE_PEM_BLOCK,
  });
  assert.equal(leaked.privateKeyDetected, true);
  assert.equal(leaked.score, 30);
  assert.equal(leaked.grade, 'F');
  assert.ok(leaked.findings.some((f) => f.code === 'PRIVATE_KEY_INPUT_BLOCKED'));
  assert.ok(leaked.findings.some((f) => f.code === 'SIGNING_KEY_UNSET'));
  assert.ok(!leaked.gitconfigSnippet.includes('PRIVATE KEY'));
  assert.ok(leaked.gitconfigSnippet.includes('signingkey = ~/.ssh/id_ed25519.pub'));
});

test('buildHostGitSnapshot and buildOfflineGitSnapshot assemble redacted fleet summaries', () => {
  const fixedTs = '2026-12-09T12:00:00.000Z';
  const cleanRepo = auditRepository({
    repo: 'zoth-studio-v2',
    remoteText: 'origin\tgit@github.com:NullAITech/zoth-studio-v2.git\npersonal\tgit@github.com:1nc0gn30/zoth-studio-v2.git',
    statusText: '# branch.head main',
  });
  const dirtyRepo = auditRepository({
    repo: 'leaky-repo',
    remoteText: `origin\thttps://bot:${FAKE_GHP}@github.com/NullAITech/leaky-repo.git`,
    statusText: '# branch.head dev\n? scratch.txt',
  });

  const hostSnap = buildHostGitSnapshot({
    checkedAt: fixedTs,
    totalRepoCount: 10,
    toolchains: [
      { id: 'git', installed: true, path: '/home/demo/bin/git', version: `git version 2.47 ${'v'.repeat(150)}` },
      { id: 'gh', installed: true, path: '/usr/bin/gh', version: 'gh 2.60' },
    ],
    repos: [cleanRepo, dirtyRepo],
    signing: {
      commitGpgSign: true,
      tagGpgSign: false,
      gpgFormat: 'ssh',
      signingKey: ['/home/', 'demo/.', 'ssh/id', '_ed255', '19.pub'].join(''),
      allowedSignersFile: '/home/demo/.ssh/allowed_signers',
    },
  });

  assert.equal(hostSnap.version, GITHUB_OPS_VERSION);
  assert.equal(hostSnap.mode, 'LIVE_HOST_GIT');
  assert.equal(hostSnap.checkedAt, fixedTs);
  assert.equal(hostSnap.redacted, true);
  assert.equal(hostSnap.summary.toolchainsInstalled, 2);
  assert.equal(hostSnap.summary.toolchainsTotal, 4);
  assert.equal(hostSnap.summary.scannedRepos, 2);
  assert.equal(hostSnap.summary.totalReposDiscovered, 10);
  assert.equal(hostSnap.summary.dualOrgCount, 1);
  assert.equal(hostSnap.summary.dirtyRepoCount, 1);
  assert.equal(hostSnap.summary.cleanRepoCount, 1);
  assert.equal(hostSnap.summary.credLeakRepos, 1);
  assert.equal(hostSnap.summary.averageHygieneScore, Math.round((cleanRepo.score + dirtyRepo.score) / 2));
  assert.equal(hostSnap.toolchains[0].path, '~/bin/git');
  assert.equal(hostSnap.toolchains[0].version.length, 120);
  assert.equal(hostSnap.signing.signingKeyMasked, '~/.ssh/id_ed25519.pub');
  assert.equal(hostSnap.signing.allowedSignersFile, '~/.ssh/allowed_signers');

  const emptyHostSnap = buildHostGitSnapshot({ checkedAt: fixedTs });
  assert.equal(emptyHostSnap.summary.averageHygieneScore, 100);
  assert.equal(emptyHostSnap.summary.scannedRepos, 0);

  const offline = buildOfflineGitSnapshot(`Offline for /home/demo (${FAKE_GHP})`);
  assert.equal(offline.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(offline.reason, 'Offline for ~ ([REDACTED_TOKEN])');
  assert.equal(offline.summary.toolchainsInstalled, 0);
  assert.equal(offline.summary.scannedRepos, 3);
  assert.equal(offline.summary.dualOrgCount, 2);
  assert.equal(offline.summary.dirtyRepoCount, 1);
  assert.equal(offline.summary.cleanRepoCount, 2);
  assert.equal(offline.summary.credLeakRepos, 0);
});

test('exportGitHubOpsJson, exportGitHubOpsMarkdown, and exportGitHubOpsCsv format and sanitize reports', () => {
  const snapshot = buildOfflineGitSnapshot();
  const repoAudit = snapshot.repos[0];
  const commitReport = parseConventionalCommits(SAMPLE_COMMIT_LOG, { currentVersion: '2.3.0' });
  const workflowReport = lintWorkflowYaml(SAMPLE_WORKFLOW_HARDENED);
  const signingReport = evaluateSigningConfig({
    commitGpgSign: true,
    tagGpgSign: true,
    gpgFormat: 'ssh',
    signingKey: ['/home/', 'demo/.', 'ssh/id', '_ed255', '19.pub'].join(''),
  });

  // JSON export (full + empty fallback)
  const jsonStr = exportGitHubOpsJson({ snapshot, repoAudit, commitReport, workflowReport, signingReport });
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.schema, 'zoth-github-ops-report/v2.3.0');
  assert.equal(parsed.version, GITHUB_OPS_VERSION);
  assert.equal(parsed.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(parsed.commitReport.nextVersion, '2.4.0');
  assert.equal(parsed.signingReport.signingKeyMasked, '~/.ssh/id_ed25519.pub');
  assert.equal(parsed.workflowReport.score, 100);

  const emptyJson = JSON.parse(exportGitHubOpsJson());
  assert.equal(emptyJson.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(emptyJson.summary, null);
  assert.equal(emptyJson.repoAudit, null);
  assert.equal(emptyJson.commitReport, null);
  assert.equal(emptyJson.workflowReport, null);
  assert.equal(emptyJson.signingReport, null);

  // Markdown export (full + redaction)
  const md = exportGitHubOpsMarkdown({
    snapshot: { ...snapshot, mode: `LIVE /home/demo ${FAKE_GHP}` },
    repoAudit,
    commitReport,
    workflowReport,
    signingReport,
  });
  assert.ok(md.includes('## Fleet Summary'));
  assert.ok(md.includes('## Repository Audit: `zoth-studio-v2`'));
  assert.ok(md.includes('## Release & Conventional Commits'));
  assert.ok(md.includes('## GitHub Actions CI-Gate Audit'));
  assert.ok(md.includes('## Commit Signing Readiness'));
  assert.ok(md.includes('LIVE ~ [REDACTED_TOKEN]'));
  assert.ok(!md.includes('/home/demo'));
  assert.ok(!md.includes(FAKE_GHP));

  const minimalMd = exportGitHubOpsMarkdown();
  assert.ok(!minimalMd.includes('## Fleet Summary'));
  assert.ok(minimalMd.includes('# Zoth GitHub Studio'));

  // CSV export: formula neutralization, RFC 4180 escaping, redaction, customRows
  const csv = exportGitHubOpsCsv({
    repos: [repoAudit],
    customRows: [
      {
        repo: '=CMD|"/C calc"',
        branch: 'main',
        clean: true,
        dirtyCount: 0,
        ahead: 0,
        behind: 0,
        dualOrgReady: false,
        owners: 'NullAITech,1nc0gn30',
        score: 85,
        grade: 'B',
        lastCommit: `  +fix: "quoted", path /home/demo ${FAKE_SK}`,
      },
    ],
  });
  const csvLines = csv.split('\n');
  assert.equal(csvLines.length, 3);
  assert.equal(
    csvLines[0],
    'repo,branch,clean,dirty_count,ahead,behind,dual_org_ready,owners,score,grade,last_commit'
  );
  assert.ok(csvLines[1].startsWith('zoth-studio-v2,main,true,0,0,0,true,'));
  assert.ok(csvLines[2].startsWith('"\'=CMD|""/C calc""",main,true,0,0,0,false,"NullAITech,1nc0gn30",85,B,'));
  assert.ok(csvLines[2].includes('"\'  +fix: ""quoted"", path ~ [REDACTED_TOKEN]"'));
  assert.ok(!csv.includes('/home/demo'));
  assert.ok(!csv.includes(FAKE_SK));
});

test('parseGithubDeepLink and buildGithubDeepLink validate params, cap lengths, and round-trip cleanly', () => {
  assert.deepEqual(parseGithubDeepLink(''), { tab: 'fleet', filter: 'all', q: '', repo: null });
  assert.deepEqual(parseGithubDeepLink('?tab=invalid&filter=bogus&repo=../etc/passwd'), {
    tab: 'fleet',
    filter: 'all',
    q: '',
    repo: null,
  });

  const longQ = 'a'.repeat(300);
  const parsed = parseGithubDeepLink(`?tab=ci&filter=dirty&q=${longQ}&repo=zoth-studio-v2`);
  assert.equal(parsed.tab, 'ci');
  assert.equal(parsed.filter, 'dirty');
  assert.equal(parsed.q.length, GITHUB_QUERY_CAP);
  assert.equal(parsed.repo, 'zoth-studio-v2');

  // Default values omitted by buildGithubDeepLink
  assert.equal(
    buildGithubDeepLink('https://zoth.nullai.tech', '/tools/github', {
      tab: 'fleet',
      filter: 'all',
      q: '',
      repo: '../bad',
    }),
    'https://zoth.nullai.tech/tools/github'
  );

  // Round-trip non-default params
  const built = buildGithubDeepLink('https://zoth.nullai.tech', '/tools/github', {
    tab: 'signing',
    filter: 'missing-mirror',
    q: 'edge sandbox',
    repo: 'zoth-os',
  });
  const url = new URL(built);
  assert.equal(url.origin, 'https://zoth.nullai.tech');
  assert.equal(url.pathname, '/tools/github');
  assert.deepEqual(parseGithubDeepLink(url.search), {
    tab: 'signing',
    filter: 'missing-mirror',
    q: 'edge sandbox',
    repo: 'zoth-os',
  });
});
