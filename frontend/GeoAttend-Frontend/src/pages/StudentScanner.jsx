import { useEffect,useId,useRef,useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Camera, CheckCircle2, Laptop, ScanLine } from 'lucide-react'
import { formatSessionDate } from './MySessions.jsx'
import cameraBackdrop from '../assets/scanner-preview.png'
import './StudentScanner.css'

/** Release the camera even if navigation occurs while permission is pending. */
async function releaseCamera(job) {
  if(!job)return
  if(job.release)return job.release
  job.stopping=true
  job.release=(async()=>{
    try{await job.ready}catch{ /* Camera may have been denied. */ }
    const stream=job.element?.querySelector('video')?.srcObject
    try{if(job.scanner.isScanning)await job.scanner.stop()}catch{ /* Fallback below releases tracks. */ }
    finally{
      stream?.getTracks?.().forEach(track=>track.stop())
      try{job.scanner.clear()}catch{ /* Reader may already be unmounted. */ }
    }
  })()
  return job.release
}

function cameraError(error){
  const message=String(error?.message||error||'')
  if(/NotAllowed|Permission|denied/i.test(message))return 'Camera permission was denied. Allow camera access in your browser, then try again.'
  if(/NotFound|DevicesNotFound/i.test(message))return 'No camera was found on this device.'
  return 'Unable to start the camera. Check that it is available, then try again.'
}

export default function StudentScanner({session,loading,basePath,preview,onDecode}){
  const readerId='geo-reader-'+useId().replace(/[^a-zA-Z0-9_-]/g,'')
  const jobRef=useRef(null)
  const locked=useRef(false)
  const mounted=useRef(false)
  const [state,setState]=useState('idle')
  const [error,setError]=useState('')
  const back=session?`${basePath}/sessions/${encodeURIComponent(session.id)}`:`${basePath}/sessions`

  useEffect(()=>{
    mounted.current=true
    return()=>{mounted.current=false;void releaseCamera(jobRef.current)}
  },[session?.id])

  async function decoded(value){
    if(locked.current||!mounted.current)return
    locked.current=true
    setState('submitting')
    setError('')
    await releaseCamera(jobRef.current)
    if(!mounted.current)return
    try{await onDecode(value)}
    catch(err){
      if(mounted.current){setError(err.message||'Unable to mark attendance. Please try again.');setState('idle');locked.current=false}
    }
  }

  async function startCamera(){
    if(state==='starting'||state==='scanning'||state==='submitting')return
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
      setError('Camera access requires HTTPS or localhost and a supported browser.')
      return
    }
    setError('');setState('starting');locked.current=false
    await releaseCamera(jobRef.current)
    if(!mounted.current)return
    let job
    try{
      const {Html5Qrcode,Html5QrcodeSupportedFormats}=await import('html5-qrcode')
      if(!mounted.current)return
      const element=document.getElementById(readerId)
      const scanner=new Html5Qrcode(readerId,{formatsToSupport:[Html5QrcodeSupportedFormats.QR_CODE],verbose:false})
      job={scanner,element,ready:null,release:null,stopping:false}
      jobRef.current=job
      job.ready=scanner.start({facingMode:{ideal:'environment'}},{fps:10,qrbox:(width,height)=>{const n=Math.floor(Math.min(width,height)*0.64);return {width:n,height:n}}},value=>{if(!job.stopping)void decoded(value)},()=>{})
      await job.ready
      if(!mounted.current||job.stopping){await releaseCamera(job);return}
      if(!locked.current)setState('scanning')
    }catch(err){
      await releaseCamera(job)
      if(mounted.current&&!locked.current){setState('idle');setError(cameraError(err))}
    }
  }

  if(!session)return <section className="dash-card dash-empty"><h1>Scan QR Code</h1><p>{loading?'Loading session…':'This session is unavailable.'}</p><Link className="dash-button blue" to={back}>Go Back</Link></section>

  const {date,time}=formatSessionDate(session.startedAt)
  const busy=state==='starting'||state==='submitting'
  // The background is a fictional, non-scannable classroom preview.
  return <>
    <section className="dash-card scanner-session-summary"><span className="scanner-session-icon"><Laptop size={34}/></span><div><h2>{session.name}</h2><p>{session.teacherName}</p><span className="scanner-session-date"><CalendarDays size={15}/>{date} • {time}</span></div><span className="dash-status">Active</span></section>
    <section className="dash-card scanner-card">
      <header className="scanner-heading"><Link to={back} aria-label="Back to session details"><ArrowLeft size={26}/></Link><h1>Scan QR Code</h1></header>
      <div className={`scanner-camera ${state==='scanning'?'camera-live':''}`}>
        <img src={cameraBackdrop} alt="" aria-hidden="true" className="scanner-backdrop"/>
        <div id={readerId} className="scanner-reader"/>
        {state!=='scanning'&&<div className="scanner-target" aria-hidden="true"><i/><i/><i/><i/><span className="scanner-line"/></div>}
        {state==='scanning'&&<span className="scanner-live-label">Camera active</span>}
        {state!=='scanning'&&<div className="scanner-camera-action">
          {state==='starting'?<span role="status">Waiting for camera permission…</span>:state==='submitting'?<span role="status">Checking attendance…</span>:<button type="button" className="dash-button blue" onClick={startCamera}><Camera size={20}/> Start Camera</button>}
        </div>}
      </div>
      <p className="scanner-instruction"><Camera size={25}/> Align the QR code within the frame.</p>
      <div className="scanner-info"><CheckCircle2 size={28}/><p>Attendance will be marked automatically after a successful scan.</p></div>
      {error&&<p className="scanner-error" role="alert">{error}</p>}
      {preview&&<div className="scanner-demo-controls"><p>Preview uses sample attendance only.</p><button type="button" className="dash-button full" disabled={busy} onClick={()=>decoded(`GEOATTEND-DEMO-${session.id}`)}><ScanLine size={19}/> Try Demo Scan</button></div>}
      <Link className="dash-button scanner-cancel full" to={back}>Cancel</Link>
    </section>
  </>
}
