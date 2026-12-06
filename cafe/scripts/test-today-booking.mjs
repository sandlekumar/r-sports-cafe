const BASE = 'http://201.18.205.150';

async function testTodayBooking() {
  const areasRes = await fetch(`${BASE}/api/areas`);
  const areasData = await areasRes.json();
  const area = areasData.data?.[0];

  const payload = {
    name: 'Today Test Guest',
    phone: '9876543210',
    email: 'testtoday@rsportscafe.com',
    date: '2026-10-31',
    time: '21:00',
    guests: 2,
    areaId: area?._id,
    specialRequest: 'Testing date validation'
  };

  const res = await fetch(`${BASE}/api/table-bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  console.log('Today Booking Status:', res.status);
  const data = await res.json();
  console.log('Response:', data);
}

testTodayBooking().catch(console.error);

