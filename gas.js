/**
 * Proxy serverless Netlify ke Google Apps Script web app.
 *
 * Mengapa diperlukan: endpoint /exec GAS menjawab setiap POST dengan redirect 302
 * (perilaku GAS sejak 2025). Proxy _redirects biasa dapat mengembalikan halaman HTML
 * (doGet) alih-alih JSON dari doPost. Fungsi ini melakukan fetch di sisi server (Node 18+),
 * mengikuti redirect 302 dengan benar, lalu meneruskan respons JSON doPost ke browser.
 *
 * Deploy: file ini otomatis aktif pada deploy berbasis Git. Untuk drag & drop, fungsi
 * Netlify tidak ikut ter-deploy — dalam kasus itu aplikasi tetap memakai _redirects.
 */
const GAS_EXEC_URL =
  'https://script.google.com/macros/s/AKfycbxDoSuFqwIEIuQkpDxv7VMyX3y-u9T8IFA3APMckaIC8Dff6k9ZW4pK_hzb25og7HVFJg/exec';

exports.handler = async (event) => {
  // Dukungan preflight CORS (opsional; panggilan aplikasi memakai text/plain sehingga
  // tidak memicu preflight, tapi ini menjaga kompatibilitas dengan alat lain).
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders(),
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders(),
      body: JSON.stringify({ success: false, message: 'Method not allowed. Gunakan POST.' }),
    };
  }

  try {
    const response = await fetch(GAS_EXEC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: event.body || '',
      redirect: 'follow',
    });
    const text = await response.text();
    return {
      statusCode: response.status,
      headers: corsHeaders(),
      body: text,
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: corsHeaders(),
      body: JSON.stringify({ success: false, message: 'Gagal memanggil GAS: ' + err.message }),
    };
  }
};

function corsHeaders() {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
