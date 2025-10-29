const base = '' // misma origin

export async function apiSetup(){
  const r = await fetch('/api/setup.cjs')
  if(!r.ok) throw new Error('Fallo setup')
  return r.json()
}

export async function listSessions(){
  const r = await fetch('/api/sessions/index.cjs')
  if(!r.ok) throw new Error('Error listSessions')
  return r.json()
}
export async function createSessionRemote(data){
  const r = await fetch('/api/sessions/index.cjs', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) })
  if(!r.ok) throw new Error('Error createSession')
  return r.json()
}
export async function getSession(id){
  const r = await fetch(`/api/sessions/${id}.cjs`)
  if(!r.ok) throw new Error('Error getSession')
  return r.json()
}
export async function updateSessionRemote(id, data){
  const r = await fetch(`/api/sessions/${id}.cjs`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) })
  if(!r.ok) throw new Error('Error updateSession')
  return r.json()
}
export async function deleteSessionRemote(id){
  const r = await fetch(`/api/sessions/${id}.cjs`, { method:'DELETE' })
  if(!r.ok) throw new Error('Error deleteSession')
  return r.json()
}
export async function addAttendeeRemote(sessionId, data){
  const r = await fetch(`/api/sessions/${sessionId}/attendees.cjs`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) })
  if(!r.ok) throw new Error('Error addAttendee')
  return r.json()
}
export async function removeAttendeeRemote(attId){
  const r = await fetch(`/api/attendees/${attId}.cjs`, { method:'DELETE' })
  if(!r.ok) throw new Error('Error removeAttendee')
  return r.json()
}
export async function updateAttendeeRemote(attId, data){
  const r = await fetch(`/api/attendees/${attId}.cjs`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) })
  if(!r.ok) throw new Error('Error updateAttendee')
  return r.json()
}