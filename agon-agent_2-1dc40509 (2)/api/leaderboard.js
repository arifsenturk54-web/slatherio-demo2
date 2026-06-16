import supabase from './db-client.js';
import { cors } from './_auth.js';

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('game_sessions')
        .select('user_id, coins_earned, food_eaten')
        .in('status', ['completed'])
        .order('coins_earned', { ascending: false })
        .limit(200);
      if (error) throw error;
      // aggregate by user
      const agg = {};
      for (const s of data) {
        if (!agg[s.user_id]) agg[s.user_id] = { user_id: s.user_id, total_coins: 0, total_food: 0, games: 0 };
        agg[s.user_id].total_coins += s.coins_earned || 0;
        agg[s.user_id].total_food += s.food_eaten || 0;
        agg[s.user_id].games += 1;
      }
      const ids = Object.keys(agg);
      let names = {};
      if (ids.length) {
        const { data: profs } = await supabase.from('profiles').select('id, username, active_skin').in('id', ids);
        for (const p of profs || []) names[p.id] = { username: p.username, active_skin: p.active_skin };
      }
      const board = Object.values(agg)
        .map((a) => ({ ...a, username: names[a.user_id]?.username || 'Player', active_skin: names[a.user_id]?.active_skin || 'default' }))
        .sort((a, b) => b.total_coins - a.total_coins)
        .slice(0, 20);
      return res.status(200).json(board);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('leaderboard error:', err);
    res.status(500).json({ error: err.message });
  }
}
