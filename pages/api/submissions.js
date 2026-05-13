import { getAllSubmissions, submitRequest } from '../../lib/sheets';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await getAllSubmissions();
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      await submitRequest(req.body);
      return res.status(200).json({ success: true });
    }

    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
