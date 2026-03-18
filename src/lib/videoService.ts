import pool from './db';

export async function createVideo(originalPrompt: string) {
    const result = await pool.query(
        `INSERT INTO videos ("originalPrompt", status)
     VALUES ($1, 'pending')
     RETURNING *`,
        [originalPrompt]
    );
    return result.rows[0];
}

export async function updateVideo(id: string, fields: Record<string, any>) {
    if (Object.keys(fields).length === 0) {
        return getVideoById(id);
    }

    const setClauses = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(fields)) {
        // Quote keys to match PostgreSQL schema case-sensitivity
        setClauses.push(`"${key}" = $${paramIndex}`);
        values.push(value);
        paramIndex++;
    }

    values.push(id);
    const query = `
    UPDATE videos
    SET ${setClauses.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;

    const result = await pool.query(query, values);
    return result.rows[0];
}

export async function getVideos() {
    const result = await pool.query(
        `SELECT * FROM videos ORDER BY "createdAt" DESC`
    );
    return result.rows;
}

export async function getVideoById(id: string) {
    const result = await pool.query(
        `SELECT * FROM videos WHERE id = $1`,
        [id]
    );
    return result.rows[0];
}
