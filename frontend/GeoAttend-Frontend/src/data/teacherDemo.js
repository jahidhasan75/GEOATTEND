// Consistent sample records for the teacher design preview.
const completed = [
  ['Computer Networks','2026-12-22T10:00:00+06:00',32,'monitor'],
  ['Web Development','2026-12-21T14:00:00+06:00',29,'code'],
  ['Database Systems','2026-12-20T11:00:00+06:00',31,'database'],
  ['Software Engineering','2026-12-19T10:00:00+06:00',30,'settings'],
  ['Operating Systems','2026-12-18T10:00:00+06:00',28,'monitor'],
  ['Data Structures','2026-12-17T11:00:00+06:00',34,'code'],
  ['Computer Architecture','2026-12-16T09:00:00+06:00',30,'laptop'],
  ['Object Oriented Programming','2026-12-15T14:00:00+06:00',26,'code'],
  ['Discrete Mathematics','2026-12-14T10:00:00+06:00',33,'book'],
  ['Algorithms','2026-12-13T11:00:00+06:00',31,'code'],
  ['Information Systems','2026-12-12T10:00:00+06:00',28,'database']
]
export const demoTeacherSessions = [
  {id:'demo-active',name:'Web Technologies',present:27,qrValue:'GEOATTEND-DEMO-NOT-VALID',startedAt:'2026-12-23T10:00:00+06:00',status:'active',icon:'laptop'},
  ...completed.map(([name,startedAt,present,icon],i)=>({id:String(i+1),name,startedAt,present,icon,status:'completed'}))
]

// Sample identities are for the preview only. Keep IDs and timestamps stable.
const sampleStudentNames = [
  'Arif Islam','Nusrat Jahan','Tanvir Ahmed','Sadia Akter','Rakib Hasan','Mehedi Hasan',
  'Farhana Rahman','Sabbir Hossain','Tania Sultana','Imran Hossain','Maliha Akter','Shakil Ahmed',
  'Rafiul Islam','Nabila Karim','Fahim Hasan','Sumaiya Islam','Asif Rahman','Jannatul Ferdous',
  'Rahat Hossain','Mim Akter','Mahmudul Hasan','Tasnim Jahan','Shuvo Ahmed','Ayesha Siddika',
  'Riyad Hossain','Nafisa Rahman','Sakib Islam','Nadia Hasan','Samiul Karim','Rumana Akter',
  'Sohan Rahman','Tasmia Ahmed','Abid Hasan','Priya Sultana'
]
export function demoPresentStudents(session) {
  return sampleStudentNames.slice(0, session?.present || 0).map((name,index)=>({
    id:String(241400101+index),name,
    markedAt:new Date(Date.parse(session.startedAt)+(15+index)*60000).toISOString()
  }))
}
