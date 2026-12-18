import 'dotenv/config';
import { connectDB } from './config/db.js';
import app from './app.js';

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`TradeSkill API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  } catch (err) {
    console.error('Failed to start TradeSkill API:', err.message);
    process.exit(1);
  }
}

start();
