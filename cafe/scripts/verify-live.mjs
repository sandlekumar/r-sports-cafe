const BASE = 'http://201.18.205.150';

async function testLive() {
  console.log('--- TESTING LIVE API ENDPOINTS ---');

  // 1. Reels
  const reelsRes = await fetch(`${BASE}/api/reels`);
  const reelsData = await reelsRes.json();
  console.log('Reels API status:', reelsRes.status, 'Count:', reelsData.data?.length);

  // 2. Reviews
  const reviewsRes = await fetch(`${BASE}/api/reviews`);
  const reviewsData = await reviewsRes.json();
  console.log('Reviews API status:', reviewsRes.status, 'Count:', reviewsData.data?.length);
  if (reviewsData.data?.length > 0) {
    console.log('Sample Review image:', reviewsData.data[0].imageUrl);
  }

  // 3. Admin Overview
  const adminRes = await fetch(`${BASE}/api/admin/overview`, {
    headers: { 'Authorization': 'Bearer admin-session-token' }
  });
  const adminData = await adminRes.json();
  console.log('Admin Overview status:', adminRes.status, 'Total Bookings:', adminData.data?.totalBookings);

  // 4. Admin Notifications
  const notifRes = await fetch(`${BASE}/api/admin/notifications`, {
    headers: { 'Authorization': 'Bearer admin-session-token' }
  });
  const notifData = await notifRes.json();
  console.log('Admin Notifications status:', notifRes.status, 'Unread count:', notifData.data?.unreadCount);
  console.log('Latest notification:', notifData.data?.notifications?.[0]?.message);

  // 5. Admin Table Bookings List (Reservations Tab)
  const bookingsRes = await fetch(`${BASE}/api/admin/table-bookings`, {
    headers: { 'Authorization': 'Bearer admin-session-token' }
  });
  const bookingsData = await bookingsRes.json();
  console.log('Reservations Tab count:', bookingsData.data?.length);
  console.log('Sample Booking in tab:', {
    ref: bookingsData.data?.[0]?.bookingNumber,
    customer: bookingsData.data?.[0]?.customer?.name || bookingsData.data?.[0]?.name,
    date: bookingsData.data?.[0]?.bookingDate,
    isGeneral: bookingsData.data?.[0]?.isGeneral
  });
}

testLive().catch(console.error);

