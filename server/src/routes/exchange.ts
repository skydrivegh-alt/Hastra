import express from 'express';
import { getUsdToGhsRate, convertUsdToGhsWithRate } from '../services/exchangeRate';

const router = express.Router();

// GET /api/exchange-rate
router.get('/exchange-rate', async (req, res) => {
  try {
    const { rate, lastUpdated } = await getUsdToGhsRate();

    res.json({
      usd: 1,
      ghs: rate,
      timestamp: lastUpdated.toISOString(),
    });
  } catch (error) {
    console.error('Exchange rate API error:', error);
    res.status(500).json({ error: 'Failed to fetch exchange rate' });
  }
});

// POST /api/exchange-rate/convert
router.post('/exchange-rate/convert', async (req, res) => {
  try {
    const { usdAmount } = req.body;

    if (!usdAmount || typeof usdAmount !== 'number' || usdAmount <= 0) {
      return res.status(400).json({ error: 'Valid usdAmount is required' });
    }

    const ghsAmount = await convertUsdToGhsWithRate(usdAmount);
    const { rate } = await getUsdToGhsRate();

    res.json({
      usdAmount,
      ghsAmount,
      rate,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Exchange rate conversion error:', error);
    res.status(500).json({ error: 'Failed to convert currency' });
  }
});

export default router;