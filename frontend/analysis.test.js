import test from 'node:test'
import assert from 'node:assert/strict'
import { createAnalysisApi, isActive } from './src/services/analysisApi.js'
import { summarize } from './src/utils/report.js'
import { validatePackageInput } from './src/utils/packageInputValidation.js'

const signal = new AbortController().signal
const api = createAnalysisApi('test-only')

test('registry submission defaults to latest and uses the API credential only in headers', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://installjail.onrender.com/api/v1/analyze')
    assert.equal(options.headers.Authorization, 'Bearer test-only')
    assert.equal(options.redirect, 'error')
    assert.deepEqual(JSON.parse(options.body), { package_name: '@org/test', version: 'latest' })
    return Response.json({ job_id: 'one', status: 'QUEUED' })
  })
  const job = await api.submitAnalysis({ packageName: '@org/test', packageVersion: '' }, signal)
  assert.equal(job.job_id, 'one')
})

test('multipart upload is followed by analysis using the returned package ID', async t => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url.split('/api/v1')[1])
    if (calls.length === 1) {
      assert.equal(options.headers['Content-Type'], undefined)
      assert.equal(options.body.get('file').name, 'package.json')
      return Response.json({ package_id: 'one' })
    }
    assert.deepEqual(JSON.parse(options.body), { package_id: 'one' })
    return Response.json({ analysis_id: 'two', status: 'RUNNING' })
  })
  const result = await api.submitAnalysis({ file: new File(['{}'], 'package.json') }, signal)
  assert.deepEqual(calls, ['/packages/upload', '/analysis'])
  assert.equal(result.job_id, 'two')
})

test('only active jobs continue polling and failed jobs retain their reports', async t => {
  for (const status of ['QUEUED','RUNNING']) assert.ok(isActive(status))
  for (const status of ['PARTIAL','FAILED','COMPLETED','CANCELLED']) assert.ok(!isActive(status))
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    job_id: 'one', status: 'FAILED', report: { analysis_id: 'one' },
  }))
  assert.ok((await api.getAnalysisStatus('one', signal)).report)
  await assert.rejects(api.getAnalysisStatus('two', signal), /Unexpected/)
})

test('authentication failure is surfaced', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  await assert.rejects(api.listHistory(signal), /Authentication failed/)
})

test('mock scores are hidden and real worker evidence survives', () => {
  const report = summarize({
    package_metadata: { original_filename: 'example@latest' },
    risk_engine_results: { integration_mode: 'mock', risk_score: 0, findings: [{severity:'high'}] },
    sandbox_results: { integration_mode: 'worker', findings: [{severity:'critical'}], recommendations: [] },
    is_mock: true,
  })
  assert.equal(report.score, null)
  assert.equal(report.findings.length, 1)
  assert.deepEqual(report.counts, { CRITICAL: 1 })
})

test('mixed sources and unsupported lockfiles are rejected', () => {
  const valid = (packageName, files) => validatePackageInput({ packageName, packageVersion: '', files }).valid
  assert.ok(valid('express', []))
  assert.ok(valid('', [{name:'package.json'}]))
  assert.ok(!valid('express', [{name:'package.json'}]))
  assert.ok(!valid('', [{name:'package-lock.json'}]))
})

test('manifest names are case-sensitive and archive extensions are case-insensitive', () => {
  const validate = name => validatePackageInput({ packageName: '', packageVersion: '', files: [{ name }] })
  for (const name of ['Package.json', 'package.JSON', 'PACKAGE.JSON']) {
    assert.ok(validate(name).errors.packageSource, name)
  }
  for (const name of ['package.json', 'pkg.ZIP', 'pkg.WhL', 'pkg.TGZ', 'pkg.Tar.Gz']) {
    assert.ok(validate(name).valid, name)
  }
})

test('registry versions reject zero-padded numeric prereleases and empty identifiers', () => {
  const validate = packageVersion => validatePackageInput({ packageName: 'express', packageVersion, files: [] })
  for (const version of ['1.2.3-01', '1.2.3-rc.00', '1.2.3-a..b', '1.2.3-rc.', '1.2.3+.build', '1.2.3+build..1']) {
    assert.ok(validate(version).errors.packageVersion, version)
  }
  for (const version of ['', 'latest', 'next-1', '1.2.3', '1.2.3-0', '1.2.3-rc.1', '1.2.3-01a+build.007', '1.2.3+01']) {
    assert.ok(validate(version).valid, version)
  }
})
