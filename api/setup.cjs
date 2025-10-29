const { sql } = require('@vercel/postgres');

module.exports = async (req, res) => {
  try{
    await sql`CREATE TABLE IF NOT EXISTS sessions (
      id uuid PRIMARY KEY,
      titulo text,
      fecha timestamptz,
      lugar text,
      facilitador text,
      notas text,
      created_at timestamptz DEFAULT now()
    );`;

    await sql`CREATE TABLE IF NOT EXISTS attendees (
      id uuid PRIMARY KEY,
      session_id uuid REFERENCES sessions(id) ON DELETE CASCADE,
      nombre text,
      documento text,
      email text,
      firma text,
      created_at timestamptz DEFAULT now()
    );`;

    res.status(200).json({ ok: true })
  }catch(e){
    console.error(e)
    res.status(500).json({ ok:false, error: String(e) })
  }
}