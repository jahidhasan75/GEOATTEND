// Student preview is a pre-check-in example, independently of the teacher preview.
export const demoStudentSessions=[
  {id:'demo-active',name:'Web Technologies',teacherName:'Prof. Rahman',startedAt:'2026-12-23T10:00:00+06:00',status:'active'},
  {id:'demo-student-networks',name:'Computer Networks',teacherName:'Dr. Karim',startedAt:'2026-12-23T10:05:00+06:00',status:'active'},
  {id:'demo-student-database',name:'Database Systems',teacherName:'Prof. Ahmed',startedAt:'2026-12-23T10:10:00+06:00',status:'active'}
]
export const demoStudentHistory=[
  {id:'demo-history-1',sessionId:'1',name:'Computer Networks',teacherName:'Prof. Rahman',startedAt:'2026-12-22T10:00:00+06:00',markedAt:'2026-12-22T10:15:00+06:00'},
  {id:'demo-history-2',sessionId:'2',name:'Web Development',teacherName:'Prof. Rahman',startedAt:'2026-12-21T14:00:00+06:00',markedAt:'2026-12-21T14:10:00+06:00'},
  {id:'demo-history-3',sessionId:'3',name:'Database Systems',teacherName:'Prof. Rahman',startedAt:'2026-12-20T11:00:00+06:00',markedAt:'2026-12-20T11:08:00+06:00'},
  {id:'demo-history-4',sessionId:'4',name:'Software Engineering',teacherName:'Prof. Rahman',startedAt:'2026-12-19T10:00:00+06:00',markedAt:'2026-12-19T10:05:00+06:00'},
  {id:'demo-history-5',sessionId:'5',name:'Operating Systems',teacherName:'Prof. Rahman',startedAt:'2026-12-18T10:00:00+06:00',markedAt:'2026-12-18T10:07:00+06:00'},
  {id:'demo-history-6',sessionId:'6',name:'Data Structures',teacherName:'Prof. Rahman',startedAt:'2026-12-17T11:00:00+06:00',markedAt:'2026-12-17T11:04:00+06:00'},
  {id:'demo-history-7',sessionId:'7',name:'Computer Architecture',teacherName:'Prof. Rahman',startedAt:'2026-12-16T09:00:00+06:00',markedAt:'2026-12-16T09:13:00+06:00'}
]

// Development preview only. Never use this to authorize actual attendance.
export function demoScanResult(session,value,history,now=new Date()){
  if(value!==`GEOATTEND-DEMO-${session.id}`&&!(session.id==='demo-active'&&value==='GEOATTEND-DEMO-NOT-VALID'))
    throw new Error('This is not the demo QR for the selected class.')
  const existing=history.find(item=>item.sessionId===session.id)
  return existing?{kind:'duplicate',record:existing}:{kind:'success',record:{id:`demo-record-${session.id}`,sessionId:session.id,name:session.name,teacherName:session.teacherName,startedAt:session.startedAt,markedAt:now.toISOString()}}
}
