export const HISTORY_PAGE_SIZE=5

function validDate(value){
  if(!value)return null
  const date=new Date(value)
  return Number.isFinite(date.getTime())?date:null
}

export function isToday(value,now=new Date()){
  const date=validDate(value)
  return Boolean(date&&date.toDateString()===now.toDateString())
}

export function summarizeAttendance(records,now=new Date()){
  return records.reduce((summary,record)=>{
    summary.total++
    const date=validDate(record.markedAt)
    if(date&&date.getFullYear()===now.getFullYear()&&date.getMonth()===now.getMonth())summary.month++
    if(isToday(record.markedAt,now))summary.today++
    return summary
  },{total:0,month:0,today:0})
}

export function attendancePage(records,query,page,limit=HISTORY_PAGE_SIZE){
  const term=query.trim().toLowerCase()
  const sorted=[...records].sort((a,b)=>(validDate(b.markedAt)?.getTime()??-Infinity)-(validDate(a.markedAt)?.getTime()??-Infinity))
  const matches=sorted.filter(record=>String(record.name??'').toLowerCase().includes(term))
  const pageCount=Math.max(1,Math.ceil(matches.length/limit))
  const currentPage=Math.min(pageCount,Math.max(1,page))
  const offset=(currentPage-1)*limit
  const rows=matches.slice(offset,offset+limit)
  return {rows,pageCount,currentPage,total:matches.length,first:rows.length?offset+1:0,last:offset+rows.length}
}
