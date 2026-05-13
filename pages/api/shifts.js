import { getAllShifts, addShift, updateShift, deleteShift, publishShifts } from '../../lib/sheets';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const isAdmin = req.query.admin === 'true';
      const data = await getAllShifts({ publishedOnly: !isAdmin });
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const result = await addShift(req.body);
      return res.status(200).json(result);
    }

    if (req.method === 'PUT') {
      if (req.body.action === 'publish') {
        await publishShifts(req.body.ids || [], req.body.published);
      } else {
        await updateShift(req.body);
      }
      return res.status(200).json({ success: true });
    }

    if (req.method === 'DELETE') {
      await deleteShift(req.query.id);
      return res.status(200).json({ success: true });
    }

    res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
    res.status(405).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
