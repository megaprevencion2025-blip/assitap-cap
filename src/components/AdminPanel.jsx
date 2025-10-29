import React, { useMemo, useState } from 'react'

export default function AdminPanel({ sessions, onSelectSession, onDeleteSession, onExportJSON, onExportCSV, onClearAll, onChangePin }){
  const [query, setQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedId, setSelectedId] = useState(null)

  const filtered = useMemo(()=>{
    const q = query.trim().toLowerCase()
    const from = dateFrom ? new Date(dateFrom) : null
    const to = dateTo ? new Date(dateTo + 'T23:59:59') : null
    return sessions.filter(s => {
      const dt = new Date(s.fecha)
      const fields = [(s.titulo||''),(s.lugar||''),(s.facilitador||'')].map(x=>x.toLowerCase()).join(' ')
      const inQ = !q || fields.includes(q) || s.asistentes.some(a => (a.nombre||'').toLowerCase().includes(q) || (a.documento||'').toLowerCase().includes(q) || (a.email||'').toLowerCase().includes(q))
      const inFrom = !from || dt >= from
      const inTo = !to || dt <= to
      return inQ && inFrom && inTo
    })
  }, [sessions, query, dateFrom, dateTo])

  const selected = useMemo(()=> filtered.find(s => s.id === selectedId) || filtered[0] || null, [filtered, selectedId])

  return (
    <div className="card">
      <h2>Panel de Administración</h2>
      <div className="toolbar">
        <div className="stack" style={{flexWrap:'wrap'}}>
          <input placeholder="Buscar..." value={query} onChange={e=>setQuery(e.target.value)} />
          <label className="pill">Desde <input type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)} /></label>
          <label className="pill">Hasta <input type="date" value={dateTo} onChange={e=>setDateTo(e.target.value)} /></label>
        </div>
        <div className="right stack">
          <button className="btn" onClick={onExportJSON}>Exportar JSON</button>
          <button className="btn" onClick={onExportCSV}>Exportar CSV</button>
          <button className="btn btn-warning" onClick={onChangePin}>Configurar PIN</button>
          <button className="btn btn-danger" onClick={onClearAll}>Borrar TODO</button>
        </div>
      </div>

      <div className="row" style={{marginTop:12}}>
        <div className="col-6">
          <h3>Sesiones ({filtered.length})</h3>
          <ul style={{listStyle:'none', padding:0, margin:0, display:'grid', gap:8, maxHeight:420, overflow:'auto'}}>
            {filtered.map(s => (
              <li key={s.id}>
                <button className="btn btn-outline" style={{width:'100%', justifyContent:'space-between', display:'flex'}}
                  onClick={()=>{setSelectedId(s.id); onSelectSession && onSelectSession(s.id)}}>
                  <span style={{textAlign:'left'}}>
                    <strong>{s.titulo || 'Sin título'}</strong><br />
                    <span className="muted" style={{fontSize:12}}>{new Date(s.fecha).toLocaleString()} · {s.lugar || '—'}</span>
                  </span>
                  <span className="badge">{s.asistentes.length} asistentes</span>
                </button>
                <div className="toolbar" style={{marginTop:6}}>
                  <button className="btn btn-danger" onClick={()=>onDeleteSession(s.id)}>Eliminar sesión</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-6">
          {selected ? (
            <div className="card">
              <h3 style={{marginTop:0}}>Detalles de la sesión</h3>
              <p><strong>Título:</strong> {selected.titulo || 'Sin título'}</p>
              <p><strong>Fecha:</strong> {new Date(selected.fecha).toLocaleString()}</p>
              <p><strong>Lugar:</strong> {selected.lugar || '—'}</p>
              <p><strong>Facilitador:</strong> {selected.facilitador || '—'}</p>
              {selected.notas && <p><strong>Notas:</strong> {selected.notas}</p>}

              <h4>Asistentes ({selected.asistentes.length})</h4>
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>Nombre</th><th>Documento</th><th>Email</th><th>Firma</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.asistentes.map((a, i) => (
                    <tr key={a.id}>
                      <td>{i+1}</td>
                      <td>{a.nombre}</td>
                      <td>{a.documento}</td>
                      <td>{a.email || ''}</td>
                      <td>{a.firma ? <img src={a.firma} alt="Firma" style={{height:28}} /> : <em>—</em>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">Selecciona una sesión para ver detalles.</p>
          )}
        </div>
      </div>
    </div>
  )
}