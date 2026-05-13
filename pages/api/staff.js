import { getAllStaff, addStaff, updateStaff, deleteStaff } from '../../lib/sheets';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await getAllStaff();
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const result = await addStaff(req.body);
      return res.status(200).json(result);
    }

    if (req.method === 'PUT') {
      await updateStaff(req.body);
      return res.status(200).json({ success: true });
    }

    if (req.method === 'DELETE') {
      await deleteStaff(req.query.id);
      return res.status(200).json({ success: true });
    }

    res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
    res.status(405).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
