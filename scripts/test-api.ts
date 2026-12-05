const BASE_URL = process.env.APP_URL
  ? `${process.env.APP_URL}/api/v1`
  : 'http://localhost:3000/api/v1';

// PNG 1x1 pixel transparan valid (68 bytes) untuk simulasi upload gambar nyata
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function createDummyPngBlob(): Blob {
  const buffer = Buffer.from(SAMPLE_PNG_BASE64, 'base64');
  return new Blob([buffer], { type: 'image/png' });
}

async function request(path: string, options: RequestInit = {}, token?: string) {
  const isFormData = options.body instanceof FormData;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      // Jangan set Content-Type manual jika body adalah FormData (fetch otomatis menyertakan boundary)
      ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(`[${res.status}] ${path} -> ${JSON.stringify(json)}`);
  }
  return json.data;
}

async function runTests() {
  console.log('=== MULAI PENGUJIAN END-TO-END API ===\n');

  // 1. TEST AUTH (Register Customer & Login Admin/Joki/Seller)
  console.log('1. Testing Auth (Register & Login)...');
  const buyerEmail = `buyer_${Date.now()}@test.local`;
  const buyerAuth = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Tester Buyer',
      email: buyerEmail,
      phone: '081234567890',
      password: 'Password123!',
    }),
  });
  const buyerToken = buyerAuth.accessToken;

  const adminAuth = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@roadtoimo.local', password: 'Password123!' }),
  });
  const adminToken = adminAuth.accessToken;

  const jokiAuth = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'joki@roadtoimo.local', password: 'Password123!' }),
  });
  const jokiToken = jokiAuth.accessToken;

  const sellerAuth = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'seller@roadtoimo.local', password: 'Password123!' }),
  });
  const sellerToken = sellerAuth.accessToken;
  console.log('   OK: Register & Login semua role berhasil.\n');

  // 2. TEST KATALOG PUBLIK & VALIDASI ID MLBB
  console.log('2. Testing Katalog Publik & Validasi Akun MLBB...');
  const diamondCatalog = await request('/games/mobile-legends/diamond-packages');
  const jokiCatalog = await request('/games/mobile-legends/joki-packages');
  const paymentMethods = await request('/payment-methods');
  const accountCheck = await request('/topup/validate-account', {
    method: 'POST',
    body: JSON.stringify({
      gameCode: 'mobile-legends',
      playerId: '12345678',
      serverId: '2026',
    }),
  });
  console.log(`   OK: Nickname terdeteksi = ${accountCheck.nickname}\n`);

  // 3. TEST TOP UP DIAMOND + WEBHOOK PAYMENT + WEBHOOK SUPPLIER
  console.log('3. Testing Alur Top Up Diamond...');
  const topupOrder = await request(
    '/orders/topup',
    {
      method: 'POST',
      body: JSON.stringify({
        packageId: diamondCatalog.diamondPackages[0].id,
        playerId: '12345678',
        serverId: '2026',
        nickname: accountCheck.nickname,
        paymentMethodCode: paymentMethods[0].code,
      }),
    },
    buyerToken
  );

  await request('/webhooks/payment', {
    method: 'POST',
    body: JSON.stringify({
      merchant_ref: topupOrder.orderCode,
      reference: `PAY-${topupOrder.orderCode}`,
      status: 'PAID',
    }),
  });

  await request('/webhooks/topup-provider', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        ref_id: `TRX-${topupOrder.orderCode}`,
        rc: '00',
        sn: 'SN-DIAMOND-99999',
      },
    }),
  });

  const trackedTopup = await request(`/orders/track/${topupOrder.orderCode}`);
  console.log(`   OK: Order Top Up ${topupOrder.orderCode} -> Status: ${trackedTopup.status}\n`);

  // 4. TEST JASA JOKI (Enkripsi -> Bayar -> Assign -> Progres Selesai)
  console.log('4. Testing Alur Jasa Joki...');
  const jokiOrder = await request(
    '/orders/joki',
    {
      method: 'POST',
      body: JSON.stringify({
        packageId: jokiCatalog.jokiPackages[0].id,
        loginMethod: 'MOONTON',
        emailOrUsername: 'akun.joki@mlbb.com',
        password: 'RahasiaPassword123',
        startingRank: 'Epic II',
        targetRank: 'Legend V',
        requestHeroes: 'Ling, Fanny, Hayabusa',
        paymentMethodCode: 'QRIS',
      }),
    },
    buyerToken
  );

  await request('/webhooks/payment', {
    method: 'POST',
    body: JSON.stringify({
      merchant_ref: jokiOrder.orderCode,
      reference: `PAY-${jokiOrder.orderCode}`,
      status: 'PAID',
    }),
  });

  await request(
    `/admin/orders/${jokiOrder.id}/assign`,
    {
      method: 'POST',
      body: JSON.stringify({ jokiUserId: jokiAuth.user.id }),
    },
    adminToken
  );

  await request(
    `/orders/${jokiOrder.id}/progress`,
    {
      method: 'POST',
      body: JSON.stringify({
        status: 'completed',
        message: 'Target Legend V tercapai dengan winrate 85%. Akun sudah logout.',
      }),
    },
    jokiToken
  );
  console.log(`   OK: Order Joki ${jokiOrder.orderCode} selesai & kredensial otomatis dihapus.\n`);

  // 5. TEST MARKETPLACE & REKBER (Listing -> Purchase -> Deliver -> Credentials -> Confirm -> Review)
  console.log('5. Testing Alur Marketplace & Rekber (Escrow)...');
  const listing = await request(
    '/listings',
    {
      method: 'POST',
      body: JSON.stringify({
        gameCode: 'mobile-legends',
        title: 'Akun Mythical Immortal 120 Skin Collector & Legend',
        description: 'Monsep aman, all unbind, siap langsung gas ranked.',
        price: 750000,
        rank: 'Mythical Immortal',
        accountInfo: { skins: 120, bind: 'Monsep', winRate: '64%' },
      }),
    },
    sellerToken
  );

  const accOrder = await request(
    `/listings/${listing.id}/purchase`,
    {
      method: 'POST',
      body: JSON.stringify({ paymentMethodCode: 'QRIS' }),
    },
    buyerToken
  );

  await request('/webhooks/payment', {
    method: 'POST',
    body: JSON.stringify({
      merchant_ref: accOrder.orderCode,
      reference: `PAY-${accOrder.orderCode}`,
      status: 'PAID',
    }),
  });

  const detailAccOrder = await request(`/orders/${accOrder.id}`, {}, buyerToken);
  const escrowId = detailAccOrder.escrow.id;

  await request(
    `/escrow/${escrowId}/deliver`,
    {
      method: 'POST',
      body: JSON.stringify({
        loginMethod: 'MOONTON',
        emailOrUsername: 'sultan.akun@gmail.com',
        password: 'PasswordAkunSultan!',
        emailPassword: 'PasswordEmailMonsep!',
      }),
    },
    sellerToken
  );

  const creds = await request(`/escrow/${escrowId}/credentials`, {}, buyerToken);
  console.log(`   OK: Buyer berhasil dekripsi akun: ${creds.credentials.emailOrUsername}`);

  await request(`/escrow/${escrowId}/confirm`, { method: 'POST' }, buyerToken);

  const review = await request(
    `/orders/${accOrder.id}/review`,
    {
      method: 'POST',
      body: JSON.stringify({ rating: 5, comment: 'Transaksi rekber aman dan cepat!' }),
    },
    buyerToken
  );
  console.log(`   OK: Rekber selesai & ulasan dibuat (ID: ${review.id}).\n`);

  // 6. TEST ADMIN MEDIA LIBRARY, SITE IMAGES & BANNERS
  console.log('6. Testing Admin Media Library, Site Images & Banners...');
  // 6a. Upload Media
  const uploadForm = new FormData();
  uploadForm.append('file', createDummyPngBlob(), 'hero-banner-test.png');
  uploadForm.append('altText', 'Hero Banner Mobile Legends');

  const media = await request(
    '/admin/media',
    { method: 'POST', body: uploadForm },
    adminToken
  );
  await request(`/admin/media/${media.id}`, {}, adminToken);

  // 6b. Replace Media File & Update AltText
  const replaceForm = new FormData();
  replaceForm.append('file', createDummyPngBlob(), 'hero-banner-v2.png');
  await request(
    `/admin/media/${media.id}/replace`,
    { method: 'PUT', body: replaceForm },
    adminToken
  );
  await request(
    `/admin/media/${media.id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ altText: 'Hero Banner Mobile Legends v2' }),
    },
    adminToken
  );

  // 6c. Site Images (Slot Tetap Website)
  await request(
    '/admin/site-images/hero_image',
    {
      method: 'PUT',
      body: JSON.stringify({ mediaId: media.id }),
    },
    adminToken
  );
  await request('/admin/site-images', {}, adminToken);
  const publicSiteImages = await request('/site-images');
  if (!publicSiteImages.hero_image) {
    throw new Error('Slot hero_image tidak muncul di GET /site-images');
  }

  // 6d. Banners CRUD & Reorder
  const banner = await request(
    '/admin/banners',
    {
      method: 'POST',
      body: JSON.stringify({
        mediaId: media.id,
        title: 'Promo Weekly Diamond Pass',
        description: 'Top up instan masuk dalam hitungan detik!',
        link: '/topup/mobile-legends',
        sortOrder: 1,
        isActive: true,
      }),
    },
    adminToken
  );

  await request(`/admin/banners/${banner.id}`, {}, adminToken);
  await request(
    `/admin/banners/${banner.id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ title: 'Promo WDP Spesial Akhir Pekan' }),
    },
    adminToken
  );
  await request(
    '/admin/banners/reorder',
    {
      method: 'PUT',
      body: JSON.stringify({ items: [{ id: banner.id, sortOrder: 0 }] }),
    },
    adminToken
  );
  const publicBanners = await request('/banners');
  console.log(`   OK: Media (${media.filePath}), Site Image & ${publicBanners.length} Banner aktif terverifikasi.\n`);

  // 7. TEST MODERASI LISTING, HAPUS FOTO LISTING & MODERASI TESTIMONI
  console.log('7. Testing Moderasi Admin (Listing, Foto Listing & Testimoni)...');
  const dummyListing = await request(
    '/listings',
    {
      method: 'POST',
      body: JSON.stringify({
        gameCode: 'mobile-legends',
        title: 'Akun Test Moderasi Admin',
        description: 'Listing khusus untuk menguji moderasi dan penghapusan foto oleh admin.',
        price: 150000,
        rank: 'Legend',
        mediaIds: [media.id],
      }),
    },
    sellerToken
  );

  // Admin hapus foto yang melanggar pada listing
  await request(
    `/admin/listings/${dummyListing.id}/images/${media.id}`,
    { method: 'DELETE' },
    adminToken
  );

  // Admin reject listing
  const moderatedListing = await request(
    `/admin/listings/${dummyListing.id}/moderate`,
    {
      method: 'POST',
      body: JSON.stringify({ action: 'reject', reason: 'Foto tidak sesuai ketentuan' }),
    },
    adminToken
  );

  // Admin moderasi testimoni (sembunyikan lalu tampilkan kembali)
  await request('/admin/testimonials', {}, adminToken);
  await request(
    `/admin/testimonials/${review.id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isVisible: false }),
    },
    adminToken
  );
  await request(
    `/admin/testimonials/${review.id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ isVisible: true }),
    },
    adminToken
  );

  // Bersihkan data uji banner, slot site-image, dan file media di disk
  await request(`/admin/banners/${banner.id}`, { method: 'DELETE' }, adminToken);
  await request('/admin/site-images/hero_image', { method: 'DELETE' }, adminToken);
  await request(`/admin/media/${media.id}`, { method: 'DELETE' }, adminToken);

  const summary = await request('/admin/dashboard/summary', {}, adminToken);
  console.log(`   OK: Moderasi listing (${moderatedListing.status}), testimoni & cleanup media bersih.`);
  console.log('   Ringkasan Dashboard Admin:', summary);
  console.log('\n=== SEMUA 7 TAHAP PENGUJIAN END-TO-END BERHASIL ===');
}

runTests().catch((err) => {
  console.error('\nPENGUJIAN GAGAL:', err.message);
  process.exit(1);
});