const { sql } = require('@vercel/postgres');

module.exports = async (req, res) => {
  try{
    const id = req.query.id
    if(!id) return res.status(400).json({ error: 'Missing id' })

    if(req.method === 'GET'){
      const { rows } = await sql`SELECT s.*, COALESCE(json_agg(a.*) FILTER (WHERE a.id IS NOT NULL), '[]') as asistentes
        FROM sessions s
        LEFT JOIN attendees a ON a.session_id = s.id
        WHERE s.id=${id}
        GROUP BY s.id`
      if(rows.length === 0) return res.status(404).json({ error:'Not found' })
      res.status(200).json(rows[0])
    } else if(req.method === 'PUT'){
      const body = req.body || {}
      const fecha = body.fecha ? new Date(body.fecha) : null
      await sql`UPDATE sessions SET
        titulo=${body.titulo||''}, fecha=${fecha}, lugar=${body.lugar||''},
        facilitador=${body.facilitador||''}, notas=${body.notas||''}
        WHERE id=${id}`
      const { rows } = await sql`SELECT s.*, COALESCE(json_agg(a.*) FILTER (WHERE a.id IS NOT NULL), '[]') as asistentes
        FROM sessions s LEFT JOIN attendees a ON a.session_id=s.id WHERE s.id=${id} GROUP BY s.id`
      res.status(200).json(rows[0])
    } else if(req.method === 'DELETE'){
      await sql`DELETE FROM sessions WHERE id=${id}`
      res.status(200).json({ ok:true })
    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  }catch(e){
    console.error(e)
    res.status(500).json({ error: String(e) })
  }
}