const { sql } = require('@vercel/postgres');

module.exports = async (req, res) => {
  try{
    const id = req.query.id
    if(!id) return res.status(400).json({ error: 'Missing attendee id' })
    if(req.method === 'PUT'){
      const body = req.body || {}
      await sql`UPDATE attendees SET
        nombre=COALESCE(${body.nombre}, nombre),
        documento=COALESCE(${body.documento}, documento),
        email=COALESCE(${body.email}, email),
        firma=COALESCE(${body.firma}, firma)
        WHERE id=${id}`
      const { rows } = await sql`SELECT * FROM attendees WHERE id=${id}`
      res.status(200).json(rows[0])
    } else if(req.method === 'DELETE'){
      await sql`DELETE FROM attendees WHERE id=${id}`
      res.status(200).json({ ok:true })
    } else {
      res.status(405).json({ error: 'Method not allowed' })
    }
  }catch(e){
    console.error(e)
    res.status(500).json({ error: String(e) })
  }
}