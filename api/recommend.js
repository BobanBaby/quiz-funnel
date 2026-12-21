import { mapAnswersToProducts } from '../src/quizEngine.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const recommendation = mapAnswersToProducts(req.body?.answers || {});
  return res.status(200).json(recommendation);
}
