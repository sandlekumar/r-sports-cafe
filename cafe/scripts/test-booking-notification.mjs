const BASE = 'http://201.18.205.150';

async function testBookingFlow() {
  console.log('\n--- 1. CREATING A TEST TABLE BOOKING ---');
  // First get availability or areas
  const areasRes = await fetch(`${BASE}/api/areas`);
  const areasData = await areasRes.json();
  const area = areasData.data?.[0];

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  const dateStr = tomorrow.toISOString().split('T')[0];

  const testPayload = {
    name: 'Thoothukudi Guest',
    phone: '9876543210',
    email: 'guest@rsportscafe.com',
    date: dateStr,
    time: '19:00',
    guests: 2,
    areaId: area?._id,
    specialRequest: 'Corner table with good lighting'
  };

  const bookRes = await fetch(`${BASE}/api/table-bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testPayload)
  });
  const bookData = await bookRes.json();
  console.log('Booking Creation Status:', bookRes.status);
  console.log('Booking Result:', bookData);

  console.log('\n--- 2. VERIFYING ADMIN NOTIFICATIONS ---');
  const notifRes = await fetch(`${BASE}/api/admin/notifications`, {
    headers: { 'Authorization': 'Bearer admin-session-token' }
  });
  const notifData = await notifRes.json();
  console.log('Unread notifications count:', notifData.data?.unreadCount);
  console.log('Latest 2 notifications:');
  notifData.data?.notifications?.slice(0, 2).forEach(n => console.log(' - ' + n.message));

  console.log('\n--- 3. VERIFYING RESERVATIONS TAB DATA ---');
  const reservationsRes = await fetch(`${BASE}/api/admin/table-bookings`, {
    headers: { 'Authorization': 'Bearer admin-session-token' }
  });
  const reservationsData = await reservationsRes.json();
  const latestBooking = reservationsData.data?.[0];
  console.log('Top reservation in tab:', {
    ref: latestBooking?.bookingNumber,
    name: latestBooking?.customer?.name || latestBooking?.name,
    date: latestBooking?.bookingDate,
    time: latestBooking?.startTime,
    status: latestBooking?.status,
    isGeneral: latestBooking?.isGeneral
  });
}

testBookingFlow().catch(console.error);

