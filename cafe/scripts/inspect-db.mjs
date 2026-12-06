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
      const db = mongoose.connection.db;
      console.log('Collections:', (await db.listCollections().toArray()).map(c => c.name));
      const notifs = await db.collection('notifications').find().sort({_id: -1}).limit(5).toArray();
      console.log('Recent Notifications count:', await db.collection('notifications').countDocuments());
      console.log('Recent Notifications:', JSON.stringify(notifs, null, 2));
      const tableBookings = await db.collection('tablebookings').find().sort({_id: -1}).limit(5).toArray();
      console.log('Recent TableBookings count:', await db.collection('tablebookings').countDocuments());
      console.log('Recent TableBookings:', JSON.stringify(tableBookings, null, 2));
      const bookings = await db.collection('bookings').find().sort({_id: -1}).limit(5).toArray();
      console.log('Recent Bookings count:', await db.collection('bookings').countDocuments());
      console.log('Recent Bookings:', JSON.stringify(bookings, null, 2));
      const reviews = await db.collection('reviews').find().sort({_id: -1}).limit(5).toArray();
      console.log('Recent Reviews count:', await db.collection('reviews').countDocuments());
      console.log('Recent Reviews:', JSON.stringify(reviews, null, 2));
      const reels = await db.collection('reels').find().sort({_id: -1}).limit(5).toArray();
      console.log('Recent Reels count:', await db.collection('reels').countDocuments());
      console.log('Recent Reels:', JSON.stringify(reels, null, 2));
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
