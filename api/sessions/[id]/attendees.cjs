const { sql } = require('@vercel/postgres');

module.exports = async (req, res) => {
  try{
    const id = req.query.id
    if(!id) return res.status(400).json({ error: 'Missing session id' })
    if(req.method === 'POST'){
      const body = req.body || {}
      const attId = body.id || crypto.randomUUID()
      await sql`INSERT INTO attendees (id, session_id, nombre, documento, email, firma)
                VALUES (${attId}, ${id}, ${body.nombre||''}, ${body.documento||''}, ${body.email||''}, ${body.firma||null})`
      const { rows } = await sql`SELECT * FROM attendees WHERE id=${attId}`
      res.status(201).json(rows[0])
    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  }catch(e){
    console.error(e)
    res.status(500).json({ error: String(e) })
  }
}