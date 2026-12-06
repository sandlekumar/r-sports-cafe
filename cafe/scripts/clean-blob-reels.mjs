import { Client } from 'ssh2';
import { getVpsConfig } from './_vpsConfig.mjs';

const config = getVpsConfig();

const conn = new Client();
conn.on('ready', () => {
  console.log('Connected to VPS!');
  const cmd = `cd /var/www/cafe/server && node -e "
    require('dotenv').config({ path: '.env' });
    const mongoose = require('mongoose');
    mongoose.connect(process.env.MONGO_URI).then(async () => {
      const Reel = require('./models/Reel');
      const res = await Reel.deleteMany({ videoUrl: /^blob:/ });
      console.log('Deleted invalid blob reels:', res.deletedCount);
      process.exit(0);
    }).catch(e => { console.error(e); process.exit(1); });
  "`;
  conn.exec(cmd, (err, stream) => {
    if (err) throw err;
    stream.on('close', () => { conn.end(); })
          .on('data', d => process.stdout.write(d))
          .stderr.on('data', d => process.stderr.write(d));
  });
}).on('error', e => console.error(e)).connect(config);

