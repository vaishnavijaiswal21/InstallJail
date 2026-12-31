import { useState } from 'react'
import AppLink from '../components/AppLink.jsx'
import AnalysisProgress from '../components/analysis/AnalysisProgress.jsx'
import FileSelection from '../components/analysis/FileSelection.jsx'
import Icon from '../components/Icon.jsx'
import Panel from '../components/Panel.jsx'
import { useAnalysis } from '../context/AnalysisContext.jsx'
import { isSupportedPackageFile, validatePackageInput } from '../utils/packageInputValidation.js'

export default function NewAnalysisPage({ onNavigate }) {
  const [packageName, setPackageName] = useState('')
  const [packageVersion, setPackageVersion] = useState('')
  const [files, setFiles] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [fileError, setFileError] = useState('')
  const { api, submit, reset, busy: locked, job } = useAnalysis()

  function clearFeedback() {
    setFieldErrors({})
    setFileError('')
  }

  function handleFilesSelected(incoming) {
    clearFeedback()
    if (incoming.length !== 1 || !isSupportedPackageFile(incoming[0])) {
      setFiles([])
      setFileError('Select one file named exactly package.json or a ZIP, WHL, TGZ or TAR.GZ archive.')
      return
    }
    setFiles(incoming)
  }

  function removeFile() {
    setFiles([])
    clearFeedback()
  }

  function resetForm() {
    reset()
    setPackageName('')
    setPackageVersion('')
    removeFile()
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!api || locked) return
    const validation = validatePackageInput({ packageName, packageVersion, files })
    setFieldErrors(validation.errors)
    if (validation.valid) submit({ packageName, packageVersion, file: files[0] })
  }

  return (
    <>
      <section data-gsap-reveal className="analysis-hero rounded-[16px] px-5 py-7 sm:px-8 sm:py-8 lg:px-10">
        <div className="relative z-[1] grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
          <div className="max-w-3xl">
            <p className="text-[9px] font-bold uppercase tracking-[0.21em] text-[#71866D]">Package review</p>
            <h1 className="mt-2 text-[34px] leading-tight text-[#26382E] sm:text-[42px]">Start with the package.</h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-6 text-[#5f6c60] sm:text-sm">Enter an npm package or upload a file for analysis. Track the job here and open the report when it is ready.</p>
          </div>
          <div className="relative z-[1] border-l-2 border-[#A6B79F] pl-4 lg:ml-auto lg:max-w-[230px]">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#71866D]">Intake status</p>
            <p className="mt-1 text-sm font-bold text-[#354B3D]">{job?.status || (api ? 'Ready' : 'Connect above')}</p>
            <p className="mt-1 text-[11px] leading-5 text-[#68746a]">installjail.onrender.com</p>
          </div>
        </div>
      </section>



      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(290px,0.8fr)]">
        <Panel data-gsap-reveal className="!p-5 sm:!p-7">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#e7e5dc] pb-4">
            <div><p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#71866D]">01 / package intake</p><h2 className="mt-1 text-lg font-bold tracking-tight text-[#26382E]">Package information</h2><p className="mt-1 text-[12px] leading-5 text-[#626d64]">Use a name and version, a package manifest, or a supported archive.</p></div>
            <span className="rounded-md border border-[#dce1d6] bg-[#f4f6f0] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.13em] text-[#536653]">API v1</span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#59615b]" htmlFor="package-name">npm package name <span className="text-[#929791]">(optional with files)</span>
                <input
                  id="package-name"
                  type="text"
                  name="packageName"
                  value={packageName}
                  onChange={(event) => { setPackageName(event.target.value); clearFeedback() }}
                  aria-invalid={Boolean(fieldErrors.packageName)}
                  aria-describedby={fieldErrors.packageName ? 'package-name-error' : undefined}
                  placeholder="e.g. express or @scope/package"
                  disabled={locked}
                  className={`mt-2 h-12 w-full rounded-md border bg-[#fffdf9] px-3.5 text-sm text-[#26382E] outline-none placeholder:text-[#858f86] focus:ring-2 focus:ring-[#dce6d7] disabled:opacity-60 ${fieldErrors.packageName ? 'border-[#c88774]' : 'border-[#d6dbd2] focus:border-[#71866D]'}`}
                />
                {fieldErrors.packageName && <span id="package-name-error" className="mt-1.5 block text-xs font-medium text-[#965f50]">{fieldErrors.packageName}</span>}
              </label>
              <label className="block text-xs font-medium text-[#59615b]" htmlFor="package-version">Package version <span className="text-[#929791]">(defaults to latest)</span>
                <input
                  id="package-version"
                  type="text"
                  name="packageVersion"
                  value={packageVersion}
                  onChange={(event) => { setPackageVersion(event.target.value); clearFeedback() }}
                  aria-invalid={Boolean(fieldErrors.packageVersion)}
                  aria-describedby={fieldErrors.packageVersion ? 'package-version-error' : undefined}
                  placeholder="e.g. 4.18.2"
                  disabled={locked}
                  className={`mt-2 h-12 w-full rounded-md border bg-[#fffdf9] px-3.5 text-sm text-[#26382E] outline-none placeholder:text-[#858f86] focus:ring-2 focus:ring-[#dce6d7] disabled:opacity-60 ${fieldErrors.packageVersion ? 'border-[#c88774]' : 'border-[#d6dbd2] focus:border-[#71866D]'}`}
                />
                {fieldErrors.packageVersion && <span id="package-version-error" className="mt-1.5 block text-xs font-medium text-[#965f50]">{fieldErrors.packageVersion}</span>}
              </label>
            </div>

            {fieldErrors.packageSource && <p className="rounded-lg border border-[#eadbd3] bg-[#F2E5DF]/60 px-3 py-2.5 text-xs text-[#765344]" role="alert">{fieldErrors.packageSource}</p>}

            <FileSelection files={files} onFilesSelected={handleFilesSelected} onRemoveFile={removeFile} disabled={locked} fileError={fileError} />

            <div className="flex flex-col gap-3 border-t border-[#e7e5dc] pt-5 sm:flex-row sm:items-center">
              <button type="submit" disabled={locked || !api} className="primary-action inline-flex h-12 items-center justify-center gap-2 rounded-md px-5 text-sm font-bold disabled:cursor-wait disabled:opacity-70">
                {locked && <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#c9d2c5] border-t-[#74866e]" />}
                {locked ? 'Analyzing...' : 'Analyze Package'}
              </button>
              <button type="button" onClick={resetForm} disabled={locked && !job} className="inline-flex h-12 items-center justify-center rounded-md border border-[#d6dbd2] bg-white px-4 text-sm font-semibold text-[#52614f] hover:bg-[#f1eee6]">{locked ? 'Stop tracking' : 'Reset'}</button>
              <span className="text-[11px] leading-5 text-[#68746a] sm:ml-auto sm:max-w-[225px]">Stopping tracking leaves the job running on the server.</span>
            </div>
          </form>
        </Panel>

        <div className="space-y-5">
          <AnalysisProgress />
          {job?.report && <AppLink to="/overview" onNavigate={onNavigate} className="primary-action flex justify-center rounded-md p-4 text-sm font-bold">View report for {job.report.package_metadata.original_filename}</AppLink>}
          <Panel data-gsap-reveal className="!p-5 sm:!p-6">
            <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#71866D]">02 / what happens</p>
            <h2 className="mt-1 text-base font-bold tracking-tight text-[#26382E]">How analysis works</h2>
            <p className="mt-2 text-[12px] leading-5 text-[#626d64]">Registry requests wait for a connected worker. Uploaded files use the backend analysis pipeline. The report identifies which checks ran.</p>
            <AppLink to="/overview" onNavigate={onNavigate} className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#354B3D] hover:text-[#71866D]">View overview <Icon name="arrow" className="h-4 w-4" /></AppLink>
          </Panel>
        </div>
      </div>
    </>
  )
}
