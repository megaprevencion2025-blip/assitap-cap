const { sql } = require('@vercel/postgres');

module.exports = async (req, res) => {
  try{
    if(req.method === 'GET'){
      const { rows } = await sql`SELECT s.*, COALESCE(json_agg(a.*) FILTER (WHERE a.id IS NOT NULL), '[]') as asistentes
        FROM sessions s
        LEFT JOIN attendees a ON a.session_id = s.id
        GROUP BY s.id
        ORDER BY s.fecha DESC NULLS LAST, s.created_at DESC;`
      res.status(200).json(rows)
    } else if(req.method === 'POST'){
      const body = req.body || {}
      const id = body.id || crypto.randomUUID()
      const fecha = body.fecha ? new Date(body.fecha) : null
      await sql`INSERT INTO sessions (id, titulo, fecha, lugar, facilitador, notas)
                VALUES (${id}, ${body.titulo||''}, ${fecha}, ${body.lugar||''}, ${body.facilitador||''}, ${body.notas||''})`
      const { rows } = await sql`SELECT s.*, '[]'::json as asistentes FROM sessions s WHERE id=${id}`
      res.status(201).json(rows[0])
    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  }catch(e){
    console.error(e)
    res.status(500).json({ error: String(e) })
  }
}