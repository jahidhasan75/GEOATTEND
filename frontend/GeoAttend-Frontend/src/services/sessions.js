const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')
const CREATE_PATH = import.meta.env.VITE_SESSION_CREATE_PATH
const LIST_PATH = import.meta.env.VITE_SESSION_LIST_PATH
export const sessionListConfigured = Boolean(LIST_PATH)

function normalizeSession(data) {
  if (data?.id == null) throw new Error('Unexpected session API response.')
  const count = data.present_count ?? data.present
  const present = count == null ? null : Number(count)
  const status = String(data.status || '').toLowerCase()
  if (!['active','completed','ended'].includes(status)) throw new Error('Unexpected session status.')
  return {id:String(data.id),name:data.session_name || data.name || 'Class session',present:Number.isFinite(present)?present:null,qrValue:typeof data.qr_token==='string'?data.qr_token:null,startedAt:data.started_at || null,status:status==='ended'?'completed':status,icon:'book'}
}

async function request(path, token, options={}) {
  if (!path) throw new Error('Session API is not configured yet.')
  if (!token) throw new Error('Please log in again.')
  let response
  try {
    response = await fetch(API_URL + path, {
      ...options,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
      signal: options.signal || AbortSignal.timeout(10000)
    })
  } catch { throw new Error('Cannot connect to the session API.') }
  const payload = await response.json().catch(()=>null)
  if (!response.ok) throw new Error(typeof payload?.message==='string'?payload.message:'Unable to load sessions.')
  return payload
}

export async function createSession(token, name) {
  const payload=await request(CREATE_PATH,token,{method:'POST',body:JSON.stringify({session_name:name})})
  const data=payload?.session||payload
  if (!data?.id || typeof data.qr_token!=='string' || !data.qr_token) throw new Error('Unexpected session API response.')
  return normalizeSession({...data,status:data.status||'active',session_name:data.session_name||name,present_count:0,started_at:data.started_at||new Date().toISOString()})
}

export async function listTeacherSessions(token, signal) {
  const payload=await request(LIST_PATH,token,{method:'GET',signal})
  const rows=Array.isArray(payload)?payload:payload?.sessions
  if (!Array.isArray(rows)) throw new Error('Unexpected session list API response.')
  return rows.map(normalizeSession).sort((a,b)=>(Date.parse(b.startedAt)||0)-(Date.parse(a.startedAt)||0))
}
