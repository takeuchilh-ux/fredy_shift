export default function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end();
  }
  const { password } = req.body;
  const correct = process.env.ADMIN_PASSWORD || '1111';
  if (password === correct) {
    return res.status(200).json({ success: true });
  }
  return res.status(401).json({ success: false });
}
