import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { demoStudentHistory,demoStudentSessions,demoScanResult } from '../src/data/studentDemo.js'
import { attendancePage,summarizeAttendance } from '../src/utils/attendanceHistory.js'

const session=demoStudentSessions[0]
const now=new Date(2026,11,24,10,15)
const success=demoScanResult(session,'GEOATTEND-DEMO-demo-active',demoStudentHistory,now)
assert.equal(success.kind,'success')
const history=[success.record,...demoStudentHistory]
const duplicate=demoScanResult(session,'GEOATTEND-DEMO-demo-active',history,new Date(2026,11,24,11))
assert.equal(duplicate.kind,'duplicate')
assert.equal(duplicate.record.markedAt,success.record.markedAt)
assert.throws(()=>demoScanResult(session,'invalid',history))
assert.deepEqual(summarizeAttendance(history,now),{total:8,month:8,today:1})
assert.equal(attendancePage(history,'',1).rows.length,5)
assert.equal(attendancePage(history,'',2).rows.length,3)
assert.equal(attendancePage(history,'web',1).total,2)
assert.equal(attendancePage(history,'missing',1).total,0)

const vite=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
const h=React.createElement
const render=(component,props,path='/')=>renderToStaticMarkup(h(MemoryRouter,{initialEntries:[path]},h(component,props)))
try{
  const {default:App}=await vite.ssrLoadModule('/src/App.jsx')
  const paths=[
    ['/','Welcome to GeoAttend'],
    ['/preview/teacher/dashboard','Welcome back'],
    ['/preview/teacher/sessions/new','Create New Session'],
    ['/preview/teacher/sessions/demo-active/qr','Active Session'],
    ['/preview/teacher/sessions','My Sessions'],
    ['/preview/teacher/attendance?session=demo-active','Present Students'],
    ['/preview/student/dashboard','Hello, Arif'],
    ['/preview/student/sessions','Active Sessions'],
    ['/preview/student/sessions/demo-active','Session Details'],
    ['/preview/student/sessions/demo-active/scan','Try Demo Scan'],
    ['/preview/student/attendance','Attendance History']
  ]
  for(const [path,fragment] of paths){
    assert.ok(render(App,{},path).includes(fragment),path)
  }
  const modalHtml=render(App,{},'/preview/teacher/sessions/new')
  for(const fragment of ['create-session-timing','Automatically recorded when started.','A unique QR code','name="sessionName"','aria-label="Close modal"','class="active" aria-current="page"'])assert.ok(modalHtml.includes(fragment),fragment)
  const {default:Success}=await vite.ssrLoadModule('/src/pages/AttendanceSuccess.jsx')
  const {default:Duplicate}=await vite.ssrLoadModule('/src/pages/AttendanceDuplicate.jsx')
  const {default:StudentFocusLayout}=await vite.ssrLoadModule('/src/components/StudentFocusLayout.jsx')
  const basePath='/preview/student'
  const resultProps={record:success.record,basePath}
  const successHtml=render(Success,resultProps)
  assert.ok(successHtml.includes('Attendance Marked Successfully!'))
  const dupHtml=render(Duplicate,{...resultProps,record:duplicate.record})
  for(const fragment of ['Attendance Already Marked','Originally Marked At','Web Technologies','Only one attendance record is allowed per session.','href="/preview/student/dashboard"','href="/preview/student/attendance"'])assert.ok(dupHtml.includes(fragment),fragment)
  const missing=render(Duplicate,{...resultProps,record:{...duplicate.record,markedAt:null}})
  assert.ok(missing.includes('Original check-in time unavailable'))
  const layoutHtml=render(StudentFocusLayout,{variant:'duplicate',basePath,name:'Arif Islam',children:h(Duplicate,resultProps)})
  assert.ok(layoutHtml.includes('duplicate-layout'))
  assert.ok(layoutHtml.includes('Open navigation menu'))
  console.log('Smoke tests passed: routes, result screens, duplicate timestamp, history and pagination.')
}finally{await vite.close()}
