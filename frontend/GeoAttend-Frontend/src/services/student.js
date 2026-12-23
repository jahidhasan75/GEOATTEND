const API_URL=(import.meta.env.VITE_API_URL||'http://localhost:5000').replace(/\/$/,'')
const ACTIVE_PATH=import.meta.env.VITE_STUDENT_ACTIVE_SESSIONS_PATH
const HISTORY_PATH=import.meta.env.VITE_STUDENT_ATTENDANCE_PATH
export const studentActiveConfigured=Boolean(ACTIVE_PATH)
export const studentHistoryConfigured=Boolean(HISTORY_PATH)

async function get(path,token,signal) {
  if(!path) throw new Error('Student API is not configured yet.')
  if(!token) throw new Error('Please log in again.')
  let response
  try { response=await fetch(API_URL+path,{headers:{Authorization:`Bearer ${token}`},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000)}) }
  catch { throw new Error('Cannot connect to the student API.') }
  const data=await response.json().catch(()=>null)
  if(!response.ok) throw new Error(typeof data?.message==='string'?data.message:'Unable to load student data.')
  return data
}

export async function listActiveSessions(token,signal){
  const data=await get(ACTIVE_PATH,token,signal)
  const records=Array.isArray(data)?data:data?.sessions
  if(!Array.isArray(records)) throw new Error('Unexpected active-session API response.')
  return records.filter(item=>String(item.status||'active').toLowerCase()==='active').map(item=>{
    if(item.id==null||!item.session_name) throw new Error('Unexpected class session.')
    // Do not include teacher QR secrets in student-facing state.
    return {id:String(item.id),name:item.session_name,teacherName:item.teacher_name||item.teacher?.name||'Unknown teacher',startedAt:item.started_at||null,status:'active'}
  })
}

export async function listMyAttendance(token,signal){
  const data=await get(HISTORY_PATH,token,signal)
  const records=Array.isArray(data)?data:data?.attendance
  if(!Array.isArray(records)) throw new Error('Unexpected personal attendance API response.')
  return records.map(item=>{
    if(item.session_id==null||!item.session_name||!item.marked_at) throw new Error('Unexpected attendance record.')
    return {id:String(item.id??item.session_id),sessionId:String(item.session_id),name:item.session_name,teacherName:item.teacher_name||item.teacher?.name||'Unknown teacher',startedAt:item.started_at||null,markedAt:item.marked_at}
  }).sort((a,b)=>(Date.parse(b.markedAt)||0)-(Date.parse(a.markedAt)||0))
}

const MARK_PATH=import.meta.env.VITE_ATTENDANCE_MARK_PATH

export async function markStudentAttendance(token,session,qrToken) {
  if(!MARK_PATH) throw new Error('Attendance marking API is not configured yet.')
  if(!token) throw new Error('Please log in again.')
  let response
  try{
    response=await fetch(API_URL+MARK_PATH.replace(':sessionId',encodeURIComponent(session.id)),{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
      body:JSON.stringify({session_id:session.id,qr_token:qrToken}),signal:AbortSignal.timeout(10000)
    })
  }catch{throw new Error('Could not confirm the attendance request. Check your history before retrying.')}
  const data=await response.json().catch(()=>null)
  const record=data?.attendance||data?.record||data
  const duplicateCodes=['DUPLICATE_ATTENDANCE','ATTENDANCE_ALREADY_MARKED','ALREADY_MARKED']
  const duplicate=duplicateCodes.includes(String(data?.code||'').toUpperCase())
  if(duplicate&&(response.status===409||response.ok)) return {kind:'duplicate',record:{id:String(record?.id??session.id),sessionId:session.id,name:session.name,teacherName:session.teacherName,startedAt:session.startedAt,markedAt:record?.marked_at&&Number.isFinite(Date.parse(record.marked_at))?record.marked_at:null}}
  if(!response.ok||data?.success===false)throw new Error(typeof data?.message==='string'?data.message:'Attendance was not confirmed. Please scan the teacher’s QR code again.')
  if(!record?.marked_at||!Number.isFinite(Date.parse(record.marked_at)))throw new Error('The server did not return a confirmed attendance timestamp. Check your history before retrying.')
  return {kind:'success',record:{id:String(record.id??session.id),sessionId:session.id,name:session.name,teacherName:session.teacherName,startedAt:session.startedAt,markedAt:record.marked_at}}
}
