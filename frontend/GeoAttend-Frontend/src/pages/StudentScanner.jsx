import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  Laptop,
  ScanLine,
  Upload
} from 'lucide-react'

import { formatSessionDate } from './MySessions.jsx'
import cameraBackdrop from '../assets/scanner-preview.png'
import './StudentScanner.css'
import SessionCountdown, { useSessionCountdown } from '../components/SessionCountdown.jsx'

// Release camera safely.
async function releaseCamera(job) {
  if (!job) return
  if (job.release) return job.release

  job.stopping = true

  job.release = (async () => {
    try {
      await job.ready
    } catch {}

    const stream =
      job.element?.querySelector('video')?.srcObject

    try {
      if (job.scanner.isScanning) {
        await job.scanner.stop()
      }
    } catch {
      // Release camera tracks below.
    } finally {
      stream?.getTracks?.().forEach(track => track.stop())

      try {
        job.scanner.clear()
      } catch {}
    }
  })()

  return job.release
}

// Camera error messages.
function cameraError(error) {
  const message = String(
    error?.message || error || ''
  )

  if (/NotAllowed|Permission|denied/i.test(message)) {
    return 'Camera permission was denied. Allow camera access or upload a QR image.'
  }

  if (/NotFound|DevicesNotFound/i.test(message)) {
    return 'No camera was found. Please upload a QR image.'
  }

  if (/NotReadable|TrackStart|Could not start/i.test(message)) {
    return 'Camera is unavailable or being used by another application. Please upload a QR image.'
  }

  return 'Unable to start the camera. You can upload a QR image instead.'
}

export default function StudentScanner(props) {
  const { session, loading, basePath } = props
  const { expired } = useSessionCountdown(session)

  if (!session || expired) return (
    <section className="dash-card dash-empty">
      <h1>Scan QR Code</h1>
      <p>{loading && !expired ? 'Loading session…' : 'This session is closed, expired or unavailable.'}</p>
      <Link className="dash-button blue" to={`${basePath}/sessions`}>Back to Active Sessions</Link>
    </section>
  )
  return <SessionScanner key={session.id} {...props}/>
}

function SessionScanner({
  session,
  loading,
  basePath,
  preview,
  onDecode
}) {
  const uniqueId = useId().replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  )

  const readerId = 'geo-reader-' + uniqueId
  const imageReaderId = 'geo-image-reader-' + uniqueId

  const jobRef = useRef(null)
  const fileInputRef = useRef(null)
  const locked = useRef(false)
  const mounted = useRef(false)

  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  const back = session
    ? `${basePath}/sessions/${encodeURIComponent(session.id)}`
    : `${basePath}/sessions`

  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
      void releaseCamera(jobRef.current)
    }
  }, [session?.id])

  // Verify QR and mark attendance.
  async function decoded(value) {
    if (locked.current || !mounted.current) return

    locked.current = true

    setState('submitting')
    setError('')

    await releaseCamera(jobRef.current)

    if (!mounted.current) return

    try {
      await onDecode(value)
    } catch (err) {
      if (mounted.current) {
        setError(
          err.message ||
          'Unable to mark attendance. Please try again.'
        )

        setState('idle')
        locked.current = false
      }
    }
  }

  // Start live camera scanner.
  async function startCamera() {
    if (
      state === 'starting' ||
      state === 'scanning' ||
      state === 'reading' ||
      state === 'submitting'
    ) return

    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError(
        'Camera access requires HTTPS or localhost. Please upload a QR image instead.'
      )
      return
    }

    setError('')
    setState('starting')

    locked.current = false

    await releaseCamera(jobRef.current)

    if (!mounted.current) return

    let job

    try {
      const {
        Html5Qrcode,
        Html5QrcodeSupportedFormats
      } = await import('html5-qrcode')

      if (!mounted.current) return

      const element =
        document.getElementById(readerId)

      const scanner = new Html5Qrcode(readerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE
        ],
        verbose: false
      })

      job = {
        scanner,
        element,
        ready: null,
        release: null,
        stopping: false
      }

      jobRef.current = job

      job.ready = scanner.start(
        {
          facingMode: {
            ideal: 'environment'
          }
        },
        {
          fps: 10,
          qrbox: (width, height) => {
            const size = Math.floor(
              Math.min(width, height) * 0.64
            )

            return {
              width: size,
              height: size
            }
          }
        },
        value => {
          if (!job.stopping) {
            void decoded(value)
          }
        },
        () => {}
      )

      await job.ready

      if (!mounted.current || job.stopping) {
        await releaseCamera(job)
        return
      }

      if (!locked.current) {
        setState('scanning')
      }

    } catch (err) {
      console.error('Camera error:', err)

      await releaseCamera(job)

      if (mounted.current && !locked.current) {
        setState('idle')
        setError(cameraError(err))
      }
    }
  }

  // Stop live camera.
  async function stopCamera() {
    if (locked.current) return

    setState('starting')

    await releaseCamera(jobRef.current)

    if (mounted.current && !locked.current) {
      setState('idle')
    }
  }

  // Open image selection.
  function openImagePicker() {
    if (
      locked.current ||
      state === 'starting' ||
      state === 'reading' ||
      state === 'submitting'
    ) return

    fileInputRef.current?.click()
  }

  // Scan QR code from uploaded image.
  async function scanImage(event) {
    const file = event.target.files?.[0]

    event.target.value = ''

    if (!file || locked.current) return

    if (
      state === 'starting' ||
      state === 'reading' ||
      state === 'submitting'
    ) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size must be less than 10 MB.')
      return
    }

    setError('')
    setState('reading')

    // Stop camera before scanning an image.
    await releaseCamera(jobRef.current)

    if (!mounted.current || locked.current) return

    let scanner
    let value

    try {
      const {
        Html5Qrcode,
        Html5QrcodeSupportedFormats
      } = await import('html5-qrcode')

      if (!mounted.current) return

      scanner = new Html5Qrcode(imageReaderId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE
        ],
        verbose: false
      })

      value = await scanner.scanFile(file, false)

    } catch (err) {
      console.error('QR image scan error:', err)

      if (mounted.current) {
        setError(
          'No valid QR code found. Upload a clear screenshot of the teacher QR code.'
        )

        setState('idle')
      }

      return

    } finally {
      try {
        scanner?.clear()
      } catch {}
    }

    if (!mounted.current) return

    if (!value) {
      setError('No QR code was detected.')
      setState('idle')
      return
    }

    // Use the same attendance verification as camera scan.
    await decoded(value)
  }

  if (!session) {
    return (
      <section className="dash-card dash-empty">
        <h1>Scan QR Code</h1>

        <p>
          {loading
            ? 'Loading session...'
            : 'This session is unavailable.'}
        </p>

        <Link
          className="dash-button blue"
          to={back}
        >
          Go Back
        </Link>
      </section>
    )
  }

  const { date, time } =
    formatSessionDate(session.startedAt)

  const busy =
    state === 'starting' ||
    state === 'reading' ||
    state === 'submitting'

  return <>
    <section className="dash-card scanner-session-summary">

      <span className="scanner-session-icon">
        <Laptop size={34}/>
      </span>

      <div>
        <h2>{session.name}</h2>

        <p>{session.teacherName}</p>

        <span className="scanner-session-date">
          <CalendarDays size={15}/>
          {date} • {time}
        </span>
      </div>

      <span className="dash-status">Active</span>
      <SessionCountdown session={session}/>

    </section>

    <section className="dash-card scanner-card">

      <header className="scanner-heading">

        <Link
          to={back}
          aria-label="Back to session details"
        >
          <ArrowLeft size={26}/>
        </Link>

        <h1>Scan QR Code</h1>

      </header>

      <div
        className={`scanner-camera ${
          state === 'scanning'
            ? 'camera-live'
            : ''
        }`}
      >

        <img
          src={cameraBackdrop}
          alt=""
          aria-hidden="true"
          className="scanner-backdrop"
        />

        <div
          id={readerId}
          className="scanner-reader"
        />

        {state !== 'scanning' &&
          <div
            className="scanner-target"
            aria-hidden="true"
          >
            <i/>
            <i/>
            <i/>
            <i/>

            <span className="scanner-line"/>
          </div>
        }

        {state === 'scanning' &&
          <span className="scanner-live-label">
            Camera active
          </span>
        }

        {state !== 'scanning' &&
          <div className="scanner-camera-action">

            {state === 'starting'
              ? <span role="status">
                  Starting camera...
                </span>

              : state === 'reading'
                ? <span role="status">
                    Reading QR image...
                  </span>

                : state === 'submitting'
                  ? <span role="status">
                      Checking attendance...
                    </span>

                  : <button
                      type="button"
                      className="dash-button blue"
                      onClick={startCamera}
                    >
                      <Camera size={20}/>
                      Start Camera
                    </button>
            }

          </div>
        }

      </div>

      {state === 'scanning' &&
        <button
          type="button"
          className="dash-button full"
          onClick={stopCamera}
          style={{ marginTop: '12px' }}
        >
          Stop Camera
        </button>
      }

      <p className="scanner-instruction">
        <Camera size={25}/>
        Align the QR code within the frame.
      </p>

      {/* Upload QR Image Option */}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          margin: '16px 0'
        }}
      >

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#64748b'
          }}
        >
          <span
            style={{
              flex: 1,
              height: '1px',
              background: '#dbe3ec'
            }}
          />

          <strong>OR</strong>

          <span
            style={{
              flex: 1,
              height: '1px',
              background: '#dbe3ec'
            }}
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={scanImage}
          style={{ display: 'none' }}
        />

        <button
          type="button"
          className="dash-button blue full"
          onClick={openImagePicker}
          disabled={busy}
          style={{
            minHeight: '54px',
            fontSize: '16px'
          }}
        >
          <Upload size={22}/>

          {state === 'reading'
            ? 'Reading QR Image...'
            : 'Upload QR Image'}
        </button>

        <p
          style={{
            textAlign: 'center',
            fontSize: '13px',
            color: '#64748b',
            margin: 0
          }}
        >
          Upload a clear screenshot of your
          teacher's QR code.
        </p>

        <div
          id={imageReaderId}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '-10000px',
            width: '600px',
            pointerEvents: 'none'
          }}
        />

      </div>

      <div className="scanner-info">

        <CheckCircle2 size={28}/>

        <p>
          Attendance will be marked automatically
          after a successful scan.
        </p>

      </div>

      {error &&
        <p
          className="scanner-error"
          role="alert"
        >
          {error}
        </p>
      }

      {preview &&
        <div className="scanner-demo-controls">

          <p>
            Preview uses sample attendance only.
          </p>

          <button
            type="button"
            className="dash-button full"
            disabled={busy}
            onClick={() =>
              decoded(
                `GEOATTEND-DEMO-${session.id}`
              )
            }
          >
            <ScanLine size={19}/>
            Try Demo Scan
          </button>

        </div>
      }

      <Link
        className="dash-button scanner-cancel full"
        to={back}
      >
        Cancel
      </Link>

    </section>
  </>
}
