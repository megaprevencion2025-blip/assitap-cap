import React, { useMemo, useRef, useState, useEffect } from 'react'
import SignaturePad from './components/SignaturePad.jsx'
import AdminPanel from './components/AdminPanel.jsx'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { apiSetup, listSessions, createSessionRemote, getSession, updateSessionRemote, deleteSessionRemote, addAttendeeRemote, removeAttendeeRemote, updateAttendeeRemote } from './api.js'

const STORAGE_KEY = 'asistencia_capacitaciones_v2'
const PIN_KEY = 'asistencia_admin_pin_v1'

const emptySession = () => ({
  id: crypto.randomUUID(),
  titulo: '',
  fecha: new Date().toISOString().slice(0,16),
  lugar: '',
  facilitador: '',
  notas: '',
  asistentes: []
})

export default function App(){
  const [sessions, setSessions] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [modal, setModal] = useState(null) // {type, payload}
  const [query, setQuery] = useState('')
  const [adminMode, setAdminMode] = useState(false)
  const [isAuthed, setIsAuthed] = useState(false)
  const [central, setCentral] = useState(false) // false=localStorage, true=Vercel Postgres
  const [loading, setLoading] = useState(false)

  // Load local or central
  useEffect(()=>{
    const savedCentral = localStorage.getItem('use_central_v2')
    setCentral(savedCentral === 'true')
    if(!localStorage.getItem(PIN_KEY)){ localStorage.setItem(PIN_KEY, '1234') }
    if(savedCentral === 'true'){ bootstrapCentral() } else { bootstrapLocal() }
  }, [])

  const bootstrapLocal = () => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if(raw){
      try{ const data = JSON.parse(raw); setSessions(data); if(data[0]) setActiveId(data[0].id) } catch(e){}
    } else {
      const s = emptySession(); setSessions([s]); setActiveId(s.id)
    }
  }

  const bootstrapCentral = async () => {
    try{
      setLoading(true)
      await apiSetup()
      const data = await listSessions()
      setSessions(data)
      if(data[0]) setActiveId(data[0].id)
    } finally { setLoading(false) }
  }

  // Persist local only
  useEffect(()=>{
    if(!central){ localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions)) }
  }, [sessions, central])

  const active = useMemo(()=> sessions.find(s => s.id === activeId) ?? null, [sessions, activeId])

  // Mode toggle
  const toggleCentral = async () => {
    const next = !central
    setCentral(next)
    localStorage.setItem('use_central_v2', String(next))
    if(next){ await bootstrapCentral() } else { bootstrapLocal() }
  }

  const createSession = async () => {
    const s = emptySession()
    if(central){
      const created = await createSessionRemote(s)
      setSessions(prev => [created, ...prev])
      setActiveId(created.id)
    } else {
      setSessions(prev => [s, ...prev]); setActiveId(s.id)
    }
  }
  const updateSession = async (patch) => {
    if(!active) return
    if(central){
      const upd = {...active, ...patch}
      const saved = await updateSessionRemote(active.id, upd)
      setSessions(prev => prev.map(s => s.id === active.id ? saved : s))
    } else {
      setSessions(prev => prev.map(s => s.id === active.id ? { ...s, ...patch } : s))
    }
  }
  const deleteSession = async (id) => {
    if(central){
      await deleteSessionRemote(id)
      setSessions(prev => prev.filter(s => s.id !== id))
      if(activeId === id){ setActiveId(prev => (sessions.find(x => x.id !== id)?.id) || null) }
    } else {
      setSessions(prev => prev.filter(s => s.id !== id))
      if(activeId === id){ setActiveId(prev => (sessions.find(x => x.id !== id)?.id) || null) }
    }
  }

  const addAsistente = async () => {
    const nombre = document.getElementById('nombre')?.value?.trim()
    const documento = document.getElementById('documento')?.value?.trim()
    const email = document.getElementById('email')?.value?.trim()
    if(!nombre || !documento){ alert('Por favor, ingresa al menos nombre y documento.'); return }
    const nuevo = { id: crypto.randomUUID(), nombre, documento, email, firma: null }
    if(central){
      const saved = await addAttendeeRemote(active.id, nuevo)
      const full = await getSession(active.id)
      setSessions(prev => prev.map(s => s.id === active.id ? full : s))
    } else {
      updateSession({ asistentes: [...(active?.asistentes ?? []), nuevo] })
    }
    document.getElementById('nombre').value = ''
    document.getElementById('documento').value = ''
    if(document.getElementById('email')) document.getElementById('email').value = ''
  }
  const removeAsistente = async (id) => {
    if(central){
      await removeAttendeeRemote(id)
      const full = await getSession(active.id)
      setSessions(prev => prev.map(s => s.id === active.id ? full : s))
    } else {
      updateSession({ asistentes: (active?.asistentes ?? []).filter(a => a.id !== id) })
    }
  }
  const openFirma = (asistente) => setModal({ type: 'firma', payload: asistente })
  const saveFirma = async (dataUrl) => {
    const a = modal.payload
    if(central){
      const saved = await updateAttendeeRemote(a.id, { firma: dataUrl })
      const full = await getSession(active.id)
      setSessions(prev => prev.map(s => s.id === active.id ? full : s))
    } else {
      const upd = (active?.asistentes ?? []).map(x => x.id === a.id ? { ...x, firma: dataUrl } : x)
      updateSession({ asistentes: upd })
    }
    setModal(null)
  }

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(sessions, null, 2)], {type:'application/json'})
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'asistencia-capacitaciones.json'; a.click(); URL.revokeObjectURL(url)
  }
  const exportCSV = () => {
    const rows = [['ID Sesión','Título','Fecha','Lugar','Facilitador','ID Asistente','Nombre','Documento','Email','Tiene Firma']]
    sessions.forEach(s => { s.asistentes.forEach(a => { rows.push([s.id, s.titulo, s.fecha, s.lugar, s.facilitador, a.id, a.nombre, a.documento, a.email ?? '', a.firma ? 'Sí' : 'No']) }) })
    const csv = rows.map(r => r.map(x => '"' + String(x).replaceAll('"','""') + '"').join(',')).join('\n')
    const blob = new Blob([csv], {type:'text/csv'})
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'asistencia-capacitaciones.csv'; a.click(); URL.revokeObjectURL(url)
  }

  const filteredAsistentes = useMemo(()=>{
    if(!active) return []
    const q = query.trim().toLowerCase()
    if(!q) return active.asistentes
    return active.asistentes.filter(a =>
      [a.nombre, a.documento, a.email].filter(Boolean).some(v => v.toLowerCase().includes(q))
    )
  }, [active, query])

  const pdfRef = useRef(null)
  const exportPDF = async () => {
    if(!active){ alert('No hay sesión activa.'); return }
    const container = pdfRef.current; if(!container){ alert('No se encontró el contenido para exportar.'); return }
    const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff' })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    const imgWidth = pageWidth
    const imgHeight = canvas.height * imgWidth / canvas.width
    if (imgHeight <= pageHeight){ pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight) }
    else { let heightLeft = imgHeight, y = 0; while (heightLeft > 0) { pdf.addImage(imgData, 'PNG', 0, y, imgWidth, imgHeight); heightLeft -= pageHeight; if (heightLeft > 0) { pdf.addPage(); y = y - pageHeight } } }
    pdf.save(`asistencia_${active.titulo || 'sesion'}.pdf`)
  }

  // Admin
  const openAdmin = () => { setAdminMode(true); if(!isAuthed){ setModal({ type: 'admin-login' }) } }
  const closeAdmin = () => { setAdminMode(false); setIsAuthed(false) }
  const verifyPin = (input) => {
    const pin = localStorage.getItem(PIN_KEY)
    if(String(input) === String(pin)){ setIsAuthed(true); setModal(null) } else { alert('PIN incorrecto') }
  }
  const changePin = () => {
    const current = prompt('Ingresa el PIN actual:'); if(current === null) return
    if(current !== localStorage.getItem(PIN_KEY)){ alert('PIN actual incorrecto'); return }
    const next = prompt('Nuevo PIN (4-8 dígitos):'); if(!next || !/^\d{4,8}$/.test(next)){ alert('PIN inválido'); return }
    localStorage.setItem(PIN_KEY, next); alert('PIN actualizado')
  }
  const clearAll = () => {
    if(!confirm('Esto borrará TODAS las sesiones cargadas en memoria local. (No borra la base central) ¿Continuar?')) return
    setSessions([]); setActiveId(null); if(!central){ localStorage.removeItem(STORAGE_KEY) }
  }

  return (
    <div className="container">
      <div className="card">
        <h1>Registro de Asistencia a Capacitaciones</h1>
        <div className="toolbar">
          <label className="pill">
            <input type="checkbox" checked={central} onChange={toggleCentral} />&nbsp;
            {central ? 'Centralizado (Vercel Postgres)' : 'Local (este navegador)'}
          </label>
          <button className="btn btn-outline" onClick={openAdmin}>Administrador</button>
          <button className="btn btn-primary" onClick={createSession}>Nueva sesión</button>
          {!central && (
            <>
              <label className="pill">
                Importar JSON
                <input type="file" accept="application/json" onChange={(e)=> e.target.files[0] && ( ()=>{ const reader=new FileReader(); reader.onload = ev => { try{ const data = JSON.parse(ev.target.result); if(Array.isArray(data)){ setSessions(data); setActiveId(data[0]?.id ?? null) } else { alert('Archivo inválido') } }catch{ alert('No se pudo leer el archivo') } }; reader.readAsText(e.target.files[0]) } )()} />
              </label>
              <button className="btn" onClick={exportJSON}>Exportar JSON</button>
            </>
          )}
          <button className="btn" onClick={exportCSV}>Exportar CSV</button>
          <button className="btn btn-success" onClick={exportPDF}>Exportar PDF</button>
          <span className="right muted">{central ? 'Datos en base central.' : 'Se guarda automáticamente en tu navegador (localStorage).'}</span>
        </div>

        <div className="divider" />

        {adminMode && isAuthed && (
          <AdminPanel
            sessions={sessions}
            onSelectSession={(id)=>setActiveId(id)}
            onDeleteSession={deleteSession}
            onExportJSON={exportJSON}
            onExportCSV={exportCSV}
            onClearAll={clearAll}
            onChangePin={changePin}
          />
        )}

        <div className="divider" />

        {loading ? <p className="muted">Cargando desde base central...</p> : (
        <div className="row">
          <div className="col-4">
            <h2>Sesiones</h2>
            {sessions.length === 0 && <p className="muted">No hay sesiones aún.</p>}
            <ul style={{listStyle:'none', padding:0, margin:0, display:'grid', gap:8}}>
              {sessions.map(s => (
                <li key={s.id}>
                  <button className="btn btn-outline" style={{width:'100%', justifyContent:'space-between', display:'flex'}} onClick={()=>setActiveId(s.id)}>
                    <span style={{textAlign:'left'}}>
                      <strong>{s.titulo || 'Sin título'}</strong><br />
                      <span className="muted" style={{fontSize:12}}>{new Date(s.fecha).toLocaleString()}</span>
                    </span>
                    <span className="badge">{s.asistentes.length} asistentes</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-8">
            {active ? (
              <>
              <h2>Datos de la sesión</h2>
              <div className="row">
                <div className="col-6">
                  <label>Título</label>
                  <input value={active.titulo} onChange={e=>updateSession({titulo:e.target.value})} placeholder="Ej. Inducción SST" />
                </div>
                <div className="col-6">
                  <label>Fecha y hora</label>
                  <input type="datetime-local" value={active.fecha.slice(0,16)} onChange={e=>updateSession({fecha:e.target.value})} />
                </div>
                <div className="col-6">
                  <label>Lugar</label>
                  <input value={active.lugar} onChange={e=>updateSession({lugar:e.target.value})} placeholder="Sala de juntas / Virtual" />
                </div>
                <div className="col-6">
                  <label>Facilitador</label>
                  <input value={active.facilitador} onChange={e=>updateSession({facilitador:e.target.value})} placeholder="Nombre del facilitador" />
                </div>
                <div className="col-12">
                  <label>Notas</label>
                  <textarea rows="3" value={active.notas} onChange={e=>updateSession({notas:e.target.value})} placeholder="Temario, objetivos, observaciones..." />
                </div>
              </div>

              <div className="divider" />

              <h2>Asistentes</h2>
              <div className="row">
                <div className="col-4">
                  <label>Nombre*</label>
                  <input id="nombre" placeholder="Nombre completo" />
                </div>
                <div className="col-4">
                  <label>Documento*</label>
                  <input id="documento" placeholder="Cédula / ID" />
                </div>
                <div className="col-4">
                  <label>Email</label>
                  <input id="email" placeholder="correo@empresa.com" />
                </div>
              </div>
              <div className="toolbar" style={{marginTop:8}}>
                <button className="btn btn-success" onClick={addAsistente}>Añadir asistente</button>
                <div className="search right">
                  <input placeholder="Buscar por nombre/documento/email" value={query} onChange={e=>setQuery(e.target.value)} />
                </div>
              </div>

              <table className="table">
                <thead>
                  <tr>
                    <th className="nowrap">#</th>
                    <th>Nombre</th>
                    <th>Documento</th>
                    <th>Email</th>
                    <th>Firma</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {active.asistentes.map((a, idx)=> (
                    <tr key={a.id}>
                      <td>{idx + 1}</td>
                      <td>{a.nombre}</td>
                      <td>{a.documento}</td>
                      <td>{a.email}</td>
                      <td>{a.firma ? <span className="badge">Registrada</span> : <span className="badge">Pendiente</span>}</td>
                      <td className="stack">
                        <button className="btn btn-primary" onClick={()=>openFirma(a)}>Firmar</button>
                        <button className="btn btn-danger" onClick={()=>removeAsistente(a.id)}>Eliminar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="divider" />

              <div className="card" ref={pdfRef}>
                <h2 style={{marginTop:0}}>Acta de Asistencia</h2>
                <p><strong>Título:</strong> {active.titulo || 'Sin título'}</p>
                <p><strong>Fecha y hora:</strong> {new Date(active.fecha).toLocaleString()}</p>
                <p><strong>Lugar:</strong> {active.lugar || 'No especificado'}</p>
                <p><strong>Facilitador:</strong> {active.facilitador || 'No especificado'}</p>
                {active.notas && <p><strong>Notas:</strong> {active.notas}</p>}

                <table className="table" style={{background:'#fff', color:'#000'}}>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Nombre</th>
                      <th>Documento</th>
                      <th>Firma</th>
                    </tr>
                  </thead>
                  <tbody>
                    {active.asistentes.map((a, i)=> (
                      <tr key={a.id}>
                        <td>{i+1}</td>
                        <td>{a.nombre}</td>
                        <td>{a.documento}</td>
                        <td>
                          {a.firma ? <img src={a.firma} alt="Firma" style={{height:40}} /> : <em>Sin firma</em>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              </>
            ) : (
              <p className="muted">Selecciona o crea una sesión para empezar.</p>
            )}
          </div>
        </div>
        )}
      </div>

      {modal?.type === 'admin-login' && (
        <div className="modal-backdrop" onClick={()=>setModal(null)}>
          <div className="card modal" onClick={(e)=>e.stopPropagation()}>
            <h2>Acceso Administrador</h2>
            <p className="muted">Ingresa el PIN para ver y gestionar todos los registros.</p>
            <form onSubmit={(e)=>{e.preventDefault(); const pin=e.target.elements.pin.value; verifyPin(pin)}}>
              <input name="pin" type="password" placeholder="PIN" inputMode="numeric" pattern="\d{4,8}" required />
              <div className="toolbar" style={{marginTop:10}}>
                <button className="btn btn-success" type="submit">Ingresar</button>
                <button className="btn" type="button" onClick={()=>setModal(null)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal?.type === 'firma' && (
        <div className="modal-backdrop" onClick={()=>setModal(null)}>
          <div className="card modal" onClick={(e)=>e.stopPropagation()}>
            <h2>Firma de: {modal.payload?.nombre}</h2>
            <p className="muted">Pide a la persona firmar con el dedo (móvil) o mouse (PC). Guarda para registrar.</p>
            <SignaturePad value={modal.payload?.firma} onChange={saveFirma} width={600} height={220} />
            <div className="toolbar">
              <button className="btn" onClick={()=>setModal(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      <p className="footer">
        Hecho con Vite + React. Local o Centralizado (Vercel Postgres). Exporta e importa datos.
        {adminMode && isAuthed && (<><span> · </span><a href="#" onClick={(e)=>{e.preventDefault(); closeAdmin()}}>Salir de administrador</a></>)}
      </p>
    </div>
  )
}