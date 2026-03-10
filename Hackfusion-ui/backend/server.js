const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { db, firebase } = require('./firebase');
const { extractPrescription, checkOllamaHealth } = require('./ollama');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// ─── Helper: Firestore doc → plain object with id ──────────────────────────────
function docToObj(doc) {
    return { id: doc.id, ...doc.data() };
}

// ─── Helper: Fetch entire collection as array ──────────────────────────────────
async function getAll(collectionName) {
    const snap = await db.collection(collectionName).get();
    return snap.docs.map(docToObj);
}

// ─── Helper: Fuzzy customer match (same logic as before) ──────────────────────
function findCustomer(name, allCustomers) {
    if (!name) return null;
    const nameLower = name.toLowerCase().trim();

    // 1. Exact match
    let match = allCustomers.find(c => c.name.toLowerCase() === nameLower);
    if (match) return match;

    // 2. All words must appear (bi-directional substring)
    match = allCustomers.find(c => {
        const cParts = c.name.toLowerCase().split(' ');
        const nParts = nameLower.split(' ');
        return nParts.every(part => cParts.some(cp => cp.includes(part) || part.includes(cp)));
    });
    if (match) return match;

    // 3. Prefix match on first name
    const firstName = nameLower.split(' ')[0];
    return allCustomers.find(c => c.name.toLowerCase().startsWith(firstName)) || null;
}

// ─── Helper: Fuzzy medicine match ─────────────────────────────────────────────
function findMedicine(name, allMedicines) {
    if (!name) return null;
    const nameLower = name.toLowerCase().trim();

    let match = allMedicines.find(m => m.name.toLowerCase() === nameLower);
    if (match) return match;

    match = allMedicines.find(m => m.name.toLowerCase().includes(nameLower));
    if (match) return match;

    match = allMedicines.find(m => nameLower.includes(m.name.toLowerCase()));
    if (match) return match;

    const firstWord = nameLower.split(' ')[0];
    return allMedicines.find(m =>
        m.name.toLowerCase().startsWith(firstWord) ||
        (m.generic_name && m.generic_name.toLowerCase().startsWith(firstWord))
    ) || null;
}

// ─── ROUTE: Health check ───────────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
    const ollamaHealth = await checkOllamaHealth();
    res.json({
        server: 'ok',
        ollama: ollamaHealth,
        database: 'firestore',
        timestamp: new Date().toISOString()
    });
});

// ─── ROUTE: Extract prescription (Ollama) ─────────────────────────────────────
app.post('/api/extract-prescription', async (req, res) => {
    const { text } = req.body;
    if (!text || text.trim().length < 5) {
        return res.status(400).json({ success: false, error: 'Input text is too short' });
    }
    try {
        const extracted = await extractPrescription(text);
        console.log('📋 Extracted:', JSON.stringify(extracted, null, 2));

        const [allCustomers, allMeds] = await Promise.all([getAll('customers'), getAll('medicines')]);

        const customer = findCustomer(extracted.patient_name, allCustomers);
        if (customer) {
            const today = new Date().toISOString().split('T')[0];
            await db.collection('customers').doc(customer.id).update({ last_visit: today });
            customer.last_visit = today;
        }

        const medicinesList = (extracted.medicines || []).map(med => {
            const medicine = findMedicine(med.medicine_name, allMeds);
            const quantity = med.quantity || (med.frequency_per_day * med.days) || 0;
            const stockStatus = medicine ? {
                available: medicine.stock, required: quantity,
                shortage: Math.max(0, quantity - medicine.stock),
                sufficient: medicine.stock >= quantity
            } : null;
            return {
                ...med, quantity, medicine, stock_status: stockStatus,
                unit_price: medicine ? medicine.price : null,
                total_price: medicine ? (medicine.price * quantity).toFixed(2) : null,
            };
        });

        const now = new Date();
        const grandTotal = medicinesList.reduce((s, m) => s + (parseFloat(m.total_price) || 0), 0).toFixed(2);

        res.json({
            success: true,
            data: {
                patient_name: extracted.patient_name,
                medicines: medicinesList,
                customer,
                order_date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
                order_time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                grand_total: grandTotal
            }
        });
    } catch (err) {
        console.error('❌ Extraction error:', err.message);
        if (err.message.includes('fetch') || err.message.includes('ECONNREFUSED')) {
            return res.status(503).json({ success: false, error: 'Ollama is not running. Please start it with: ollama serve' });
        }
        res.status(500).json({ success: false, error: err.message });
    }
});

// ─── ROUTE: Search customer by name (fuzzy) — used by AI Assistant ────────────
app.get('/api/customers/search', async (req, res) => {
    const { name } = req.query;
    if (!name || !name.trim()) return res.status(400).json({ error: 'name query param required' });
    try {
        const all = await getAll('customers');
        const customer = findCustomer(name.trim(), all);
        res.json({ found: !!customer, customer: customer || null });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Get all customers ──────────────────────────────────────────────────
app.get('/api/customers', async (req, res) => {
    try {
        const all = await getAll('customers');
        all.sort((a, b) => a.name.localeCompare(b.name));
        const search = (req.query.search || '').toLowerCase();
        res.json(search ? all.filter(c => c.name.toLowerCase().includes(search)) : all);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Create new customer ───────────────────────────────────────────────
app.post('/api/customers', async (req, res) => {
    const { name, phone, allergies, email, age, gender, last_visit } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({ success: false, error: 'Name is required' });
    }
    try {
        const customerData = {
            name: name.trim(),
            phone: (phone || '').trim(),
            allergies: allergies || 'None',
            email: email || '',
            age: age || '',
            gender: gender || '',
            last_visit: last_visit || new Date().toISOString().split('T')[0],
            created_at: new Date().toISOString()
        };
        const ref = await db.collection('customers').add(customerData);
        const customer = { id: ref.id, ...customerData };
        console.log(`✅ New patient registered: ${name} → ${ref.id}`);
        res.json({ success: true, customer });
    } catch (err) {
        console.error('❌ Customer error:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// ─── ROUTE: Get single customer + order history ────────────────────────────────
app.get('/api/customers/:id', async (req, res) => {
    try {
        const docSnap = await db.collection('customers').doc(req.params.id).get();
        if (!docSnap.exists) return res.status(404).json({ error: 'Customer not found' });

        const allOrders = await getAll('orders');
        const history = allOrders
            .filter(o => o.customer_id === req.params.id)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 10);

        res.json({ ...docToObj(docSnap), purchase_history: history });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Create order ───────────────────────────────────────────────────────
app.post('/api/create-order', async (req, res) => {
    const {
        customer_id, customer_name, medicine_id, medicine_name, dosage,
        quantity, price_per_unit, notes,
        // extra customer profile fields (sent by AI Assistant)
        customer_phone, customer_age, customer_gender, customer_email, bill_type
    } = req.body;
    if (!customer_name || !medicine_name || !quantity || !price_per_unit) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    try {
        const now = new Date();
        const total_price = (price_per_unit * quantity).toFixed(2);
        const order_date = now.toISOString().split('T')[0];
        const order_time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

        // ── Enrich with full customer details if we have customer_id but no profile ──
        let custPhone = customer_phone || '';
        let custAge = customer_age || '';
        let custGender = customer_gender || '';
        let custEmail = customer_email || '';
        if (customer_id && (!custPhone || !custAge)) {
            try {
                const custDoc = await db.collection('customers').doc(customer_id).get();
                if (custDoc.exists) {
                    const d = custDoc.data();
                    custPhone = custPhone || d.phone || '';
                    custAge = custAge || d.age || '';
                    custGender = custGender || d.gender || '';
                    custEmail = custEmail || d.email || '';
                }
            } catch (_) { /* non-blocking */ }
        }

        // ── 1. Write to Firestore orders (drives Customer History) ──────────────
        const orderRef = await db.collection('orders').add({
            customer_id: customer_id || null,
            customer_name,
            medicine_id: medicine_id || null,
            medicine_name,
            dosage: dosage || '',
            quantity,
            price_per_unit,
            total_price,
            order_date,
            order_time,
            status: 'completed',
            notes: notes || '',
            created_at: now.toISOString()
        });

        // ── 2. Write to RTDB transactions (drives Billing & Sales page) ─────────
        try {
            const rtdbBase = 'https://agentic-ai-499ab-default-rtdb.firebaseio.com';
            const txPayload = {
                patientName: customer_name,
                phone: custPhone,
                age: custAge,
                gender: custGender,
                email: custEmail,
                date: order_date,
                medicine: medicine_name,
                dosage: dosage || 'N/A',
                quantity: String(quantity),
                unitPrice: String(price_per_unit),
                total: total_price,
                type: bill_type || 'OTC',
                sent: false,
                createdAt: now.toISOString(),
                source: 'AI Assistant',
                orderId: orderRef.id
            };
            await axios.post(`${rtdbBase}/transactions.json`, txPayload);
            console.log(`📊 RTDB transaction saved: ${customer_name} — ${medicine_name} x${quantity}`);
        } catch (rtdbTxErr) {
            console.error('RTDB transaction write failed:', rtdbTxErr.message);
        }
        // ── 3. Decrement Firestore medicines (Product Mastery) ──────────────────
        if (medicine_id) {
            await db.collection('medicines').doc(medicine_id).update({
                stock: firebase.firestore.FieldValue.increment(-Number(quantity))
            });
        }

        // ── 4. Decrement RTDB Stock Ledger — bidirectional name match ───────────
        try {
            const rtdbUrl = 'https://agentic-ai-499ab-default-rtdb.firebaseio.com/stock.json';
            const { data: stockData } = await axios.get(rtdbUrl);
            if (stockData) {
                const nameLower = medicine_name.toLowerCase().trim();
                const foundKey = Object.keys(stockData).find(key => {
                    const item = stockData[key];
                    if (!item.medicineName) return false;
                    const stockName = item.medicineName.toLowerCase().trim();
                    // bidirectional: handles 'Paracetamol' vs 'Paracetamol 500mg'
                    return stockName === nameLower ||
                        stockName.includes(nameLower) ||
                        nameLower.includes(stockName) ||
                        stockName.split(' ')[0] === nameLower.split(' ')[0];
                });
                if (foundKey) {
                    const currentItem = stockData[foundKey];
                    const newQty = Math.max(0, (currentItem.stockQty || 0) - Number(quantity));
                    console.log(`📦 RTDB Stock Ledger: ${medicine_name} → ${currentItem.stockQty} → ${newQty}`);
                    await axios.patch(`https://agentic-ai-499ab-default-rtdb.firebaseio.com/stock/${foundKey}.json`, {
                        stockQty: newQty
                    });
                } else {
                    console.warn(`⚠️ No RTDB stock match found for: "${medicine_name}"`);
                }
            }
        } catch (rtdbErr) {
            console.error('Failed to update RTDB stock ledger:', rtdbErr.message);
        }

        // ── 4. Also flag lowStock + decrement RTDB medicines node ───────────────
        try {
            const rtdbBase = 'https://agentic-ai-499ab-default-rtdb.firebaseio.com';

            // Update lowStock flag in stock ledger based on new qty — bidirectional match
            const { data: freshStock } = await axios.get(`${rtdbBase}/stock.json`);
            if (freshStock) {
                const nameLower = medicine_name.toLowerCase().trim();
                const stockKey = Object.keys(freshStock).find(k => {
                    if (!freshStock[k].medicineName) return false;
                    const sn = freshStock[k].medicineName.toLowerCase().trim();
                    return sn === nameLower || sn.includes(nameLower) || nameLower.includes(sn) || sn.split(' ')[0] === nameLower.split(' ')[0];
                });
                if (stockKey) {
                    const item = freshStock[stockKey];
                    const maxStock = item.maxStock || 0;
                    const isLow = maxStock > 0 && item.stockQty <= maxStock * 0.25;
                    await axios.patch(`${rtdbBase}/stock/${stockKey}.json`, { lowStock: isLow });
                    if (isLow) console.log(`⚠️ LOW STOCK: ${medicine_name} (${item.stockQty}/${maxStock})`);
                }
            }

            // Decrement RTDB medicines node (used by Voice Assistant inventory)
            const { data: medsData } = await axios.get(`${rtdbBase}/medicines.json`);
            if (medsData) {
                const medKey = Object.keys(medsData).find(k =>
                    medsData[k].name &&
                    medsData[k].name.toLowerCase() === medicine_name.toLowerCase()
                );
                if (medKey) {
                    const currentStock = medsData[medKey].stock || 0;
                    const newMedStock = Math.max(0, currentStock - Number(quantity));
                    await axios.patch(`${rtdbBase}/medicines/${medKey}.json`, { stock: newMedStock });
                    console.log(`📄 RTDB medicines: ${medicine_name}: ${currentStock} → ${newMedStock}`);
                }
            }
        } catch (medsErr) {
            console.error('RTDB medicines/lowstock update failed:', medsErr.message);
        }

        // ── 3. Update patient last_visit + totals ──────────────────────────────
        if (customer_id) {
            await db.collection('customers').doc(customer_id).update({
                last_visit: order_date,
                total_orders: firebase.firestore.FieldValue.increment(1),
                total_spent: firebase.firestore.FieldValue.increment(parseFloat(total_price))
            });
        } else if (customer_name && customer_name !== 'Walk-in') {
            // name-based fallback for AI Assistant sales without explicit customer_id
            try {
                const snap = await db.collection('customers').where('name', '==', customer_name).limit(1).get();
                if (!snap.empty) {
                    await snap.docs[0].ref.update({
                        last_visit: order_date,
                        total_orders: firebase.firestore.FieldValue.increment(1),
                        total_spent: firebase.firestore.FieldValue.increment(parseFloat(total_price))
                    });
                }
            } catch (_) { /* non-blocking */ }
        }

        const updatedMed = medicine_id
            ? docToObj(await db.collection('medicines').doc(medicine_id).get())
            : null;

        console.log(`✅ Order ${orderRef.id}: ${customer_name} — ${medicine_name} x${quantity}`);
        res.json({
            success: true,
            order_id: orderRef.id,
            total_price,
            order_date,
            order_time,
            updated_stock: updatedMed?.stock ?? null
        });
    } catch (err) {
        console.error('❌ Order error:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// ─── ROUTE: Dispose stock ──────────────────────────────────────────────────────
app.post('/api/dispose-stock', async (req, res) => {
    const { items, reason, notes } = req.body;
    if (!items || !Array.isArray(items)) return res.status(400).json({ error: 'Items array required' });

    try {
        const rtdbUrl = 'https://agentic-ai-499ab-default-rtdb.firebaseio.com/stock.json';
        let stockData = null;
        try {
            const resData = await axios.get(rtdbUrl);
            stockData = resData.data;
        } catch (e) {
            console.error('Warning: Could not fetch RTDB stock data during disposal:', e.message);
        }

        for (const item of items) {
            // 1. Decrement in Firestore (Product Mastery)
            // Note: We're doing a name lookup here because ai-alerts data might not have the exact firestore ID
            const querySnap = await db.collection('medicines').where('name', '==', item.name).get();
            if (!querySnap.empty) {
                const docRef = querySnap.docs[0].ref;
                await docRef.update({
                    stock: firebase.firestore.FieldValue.increment(-Number(item.disposeQty))
                });
            }

            // 2. Decrement in RTDB (Stock Ledger)
            if (stockData) {
                const foundKey = Object.keys(stockData).find(key =>
                    stockData[key].medicineName && stockData[key].medicineName.toLowerCase() === item.name.toLowerCase()
                );
                if (foundKey) {
                    const currentItem = stockData[foundKey];
                    const newQty = Math.max(0, (currentItem.stockQty || 0) - Number(item.disposeQty));
                    console.log(`Log: Disposing RTDB Stock for ${item.name}: ${currentItem.stockQty} -> ${newQty}`);
                    await axios.patch(`https://agentic-ai-499ab-default-rtdb.firebaseio.com/stock/${foundKey}.json`, {
                        stockQty: newQty
                    });
                }
            }

            // 3. Log the disposal as a special order
            await db.collection('orders').add({
                customer_id: null,
                customer_name: 'DISPOSAL WRITE-OFF',
                medicine_id: querySnap.empty ? null : querySnap.docs[0].id,
                medicine_name: item.name,
                dosage: item.dosage || '',
                quantity: item.disposeQty,
                price_per_unit: item.unitValue || 0,
                total_price: ((item.unitValue || 0) * item.disposeQty).toFixed(2),
                order_date: new Date().toISOString().split('T')[0],
                order_time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                status: 'disposed',
                notes: `Disposal Reason: ${reason}. ${notes || ''}`,
                created_at: new Date().toISOString()
            });
        }
        res.json({ success: true, message: `Disposed ${items.length} items. Reason: ${reason}` });
    } catch (err) {
        console.error('Dispose error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Get all medicines ──────────────────────────────────────────────────
app.get('/api/medicines', async (req, res) => {
    try {
        const all = await getAll('medicines');
        all.sort((a, b) => a.name.localeCompare(b.name));
        res.json(all);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Get medicine alternatives ─────────────────────────────────────────
app.get('/api/alternatives/:medicineName', async (req, res) => {
    try {
        const all = await getAll('medicines');
        const term = req.params.medicineName.split(' ')[0].toLowerCase();
        const excludeId = req.query.exclude;
        const alternatives = all.filter(m =>
            m.id !== excludeId && m.stock > 0 &&
            (m.name.toLowerCase().includes(term) || (m.generic_name && m.generic_name.toLowerCase().includes(term)))
        );
        res.json(alternatives);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Get purchase history ──────────────────────────────────────────────
app.get('/api/purchase-history', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 500;  // raised from 50 → 500
        const customer_id = req.query.customer_id;
        const customer_name = req.query.customer_name;
        let snap;
        if (customer_id) {
            snap = await db.collection('orders').where('customer_id', '==', customer_id).get();
        } else if (customer_name) {
            snap = await db.collection('orders').where('customer_name', '==', customer_name).get();
        } else {
            snap = await db.collection('orders').get();
        }
        const all = snap.docs.map(docToObj);
        all.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        res.json(all.slice(0, limit));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Dashboard stats ────────────────────────────────────────────────────
app.get('/api/stats', async (req, res) => {
    try {
        const [customers, medicines, orders] = await Promise.all([
            getAll('customers'), getAll('medicines'), getAll('orders')
        ]);
        const today = new Date().toISOString().split('T')[0];
        const todayRevenue = orders
            .filter(o => o.order_date === today)
            .reduce((s, o) => s + parseFloat(o.total_price || 0), 0);
        const lowStock = medicines.filter(m => m.stock < m.min_stock).length;

        res.json({
            total_orders: orders.length,
            total_customers: customers.length,
            total_medicines: medicines.length,
            low_stock_count: lowStock,
            today_revenue: todayRevenue.toFixed(2)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: OCR prescription via Claude Vision ────────────────────────────────
app.post('/api/ocr-prescription', async (req, res) => {
    const { b64, mediaType = 'image/jpeg' } = req.body;
    if (!b64) return res.status(400).json({ error: 'b64 image data is required' });
    try {
        const Anthropic = require('@anthropic-ai/sdk');
        const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
        const msg = await client.messages.create({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1024,
            messages: [{
                role: 'user',
                content: [
                    {
                        type: 'image',
                        source: { type: 'base64', media_type: mediaType, data: b64 }
                    },
                    {
                        type: 'text',
                        text: 'Extract all text from this handwritten prescription exactly as written. List every medicine, dosage, and frequency you can read.'
                    }
                ]
            }]
        });
        const text = msg.content?.[0]?.text || '';
        console.log(`📋 Claude OCR extracted ${text.split('\n').length} lines`);
        res.json({ text });
    } catch (err) {
        console.error('❌ Claude OCR error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Save prescription OCR text to a customer ──────────────────────────
app.post('/api/customers/:id/prescription', async (req, res) => {
    const { ocrText } = req.body;
    if (!ocrText || !ocrText.trim()) {
        return res.status(400).json({ success: false, error: 'ocrText is required' });
    }
    try {
        await db.collection('customers').doc(req.params.id).update({
            prescriptions: firebase.firestore.FieldValue.arrayUnion({
                ocrText: ocrText.trim(),
                uploadedAt: new Date().toISOString()
            })
        });
        console.log(`📋 Prescription saved for customer ${req.params.id}`);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Prescription save error:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// ─── ROUTE: Get team contacts ──────────────────────────────────────────────────
app.get('/api/team-contacts', async (req, res) => {
    try {
        const rtdbBase = 'https://agentic-ai-499ab-default-rtdb.firebaseio.com';
        const { data } = await axios.get(`${rtdbBase}/team_contacts.json`);
        if (!data) return res.json([]);
        const contacts = Object.entries(data).map(([key, val]) => ({ id: key, ...val }));
        res.json(contacts);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ─── ROUTE: Send bill via Gmail ───────────────────────────────────────────────
app.post('/api/send-bill', async (req, res) => {
    const { to, transaction } = req.body;
    if (!to || !transaction) {
        return res.status(400).json({ success: false, error: 'to and transaction are required' });
    }
    const GMAIL_USER = process.env.GMAIL_USER || 'shreeyakale1207@gmail.com';
    const GMAIL_PASS = process.env.GMAIL_PASS || '';

    if (!GMAIL_PASS) {
        console.warn('⚠️  GMAIL_PASS not set — using ethereal test account');
    }

    const nodemailer = require('nodemailer');

    let transporter;
    if (GMAIL_PASS) {
        // Use direct SMTP settings instead of service:'gmail' shorthand
        // This avoids the 535 Bad Credentials error with App Passwords
        transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,   // true for port 465 (SSL)
            auth: {
                user: GMAIL_USER,
                pass: GMAIL_PASS.replace(/\s/g, '')  // strip spaces from App Password
            }
        });
    } else {
        // Fallback: ethereal (preview only — no real delivery)
        const testAccount = await nodemailer.createTestAccount();
        transporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email', port: 587,
            auth: { user: testAccount.user, pass: testAccount.pass }
        });
    }

    const t = transaction;
    const total = parseFloat(t.total || 0).toFixed(2);
    const unitPrice = parseFloat(t.unitPrice || 0).toFixed(2);

    const htmlBody = `
<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;background:#f5f7f5;margin:0;padding:32px}
  .wrap{background:#ffffff;border-radius:16px;max-width:560px;margin:0 auto;padding:0;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.10)}
  .header{background:linear-gradient(135deg,#2a6049,#3a8060);padding:28px 32px;color:#fff}
  .header h1{margin:0 0 4px;font-size:22px;font-weight:800}
  .header p{margin:0;font-size:12px;opacity:.8}
  .body{padding:28px 32px}
  .label{font-size:10px;text-transform:uppercase;letter-spacing:1.8px;color:#7a9688;font-family:monospace;margin-bottom:14px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px}
  .field{background:#f0f5f2;border-radius:8px;padding:10px 14px}
  .field .lbl{font-size:10px;color:#7a9688;text-transform:uppercase;letter-spacing:1px}
  .field .val{font-size:14px;font-weight:700;color:#1a2e25;margin-top:2px}
  table{width:100%;border-collapse:collapse;margin-bottom:20px}
  th{background:#eaf2ed;color:#2a6049;font-size:11px;text-transform:uppercase;letter-spacing:1px;padding:10px 14px;text-align:left}
  td{padding:12px 14px;border-bottom:1px solid #f0f5f2;font-size:13px;color:#3a4a5e}
  .total-row{display:flex;justify-content:space-between;align-items:center;padding:14px 0 0;border-top:2px solid #eaf2ed;margin-top:4px}
  .total-label{font-size:14px;font-weight:700;color:#1a2e25}
  .total-amt{font-size:20px;font-weight:800;color:#2a6049;font-family:monospace}
  .footer{background:#eaf2ed;padding:16px 32px;text-align:center;font-size:11px;color:#7a9688}
  .badge{display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;background:#2a6049;color:#fff;margin-top:4px}
</style></head><body>
<div class="wrap">
  <div class="header">
    <h1>💊 HackFusionRx Pharmacy</h1>
    <p>Official Purchase Bill / Invoice</p>
  </div>
  <div class="body">
    <div class="label">Patient Details</div>
    <div class="grid">
      <div class="field"><div class="lbl">Patient Name</div><div class="val">${t.patientName || '—'}</div></div>
      <div class="field"><div class="lbl">Phone</div><div class="val">${t.phone || '—'}</div></div>
      <div class="field"><div class="lbl">Age / Gender</div><div class="val">${t.age || '—'} / ${t.gender || '—'}</div></div>
      <div class="field"><div class="lbl">Date</div><div class="val">${t.date || '—'}</div></div>
    </div>
    <div class="label">Purchase Details</div>
    <table>
      <thead><tr><th>Medicine</th><th>Dosage</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
      <tbody><tr>
        <td><strong>${t.medicine || '—'}</strong></td>
        <td>${t.dosage || '—'}</td>
        <td>${t.quantity || '—'} units</td>
        <td>₹${unitPrice}</td>
        <td><strong>₹${total}</strong></td>
      </tr></tbody>
    </table>
    <div class="total-row">
      <span class="total-label">Total Amount Paid</span>
      <span class="total-amt">₹${total}</span>
    </div>
    <div style="margin-top:16px">
      <span class="badge">${t.type || 'OTC'}</span>
    </div>
  </div>
  <div class="footer">
    Thank you for choosing HackFusionRx · Generated on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
  </div>
</div>
</body></html>`;

    try {
        const info = await transporter.sendMail({
            from: `"HackFusionRx Pharmacy" <${GMAIL_USER}>`,
            to,
            subject: `🧾 Your Pharmacy Bill — ${t.medicine} | ₹${total}`,
            html: htmlBody
        });
        console.log(`📧 Bill emailed → ${to} (msgId: ${info.messageId})`);
        res.json({ success: true, messageId: info.messageId, preview: nodemailer.getTestMessageUrl && nodemailer.getTestMessageUrl(info) });
    } catch (err) {
        console.error('❌ Email send failed:', err.message);
        res.status(500).json({ success: false, error: err.message });
    }
});

// ─── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, async () => {
    await checkOllamaHealth();
    const firestoreProject = process.env.FIREBASE_PROJECT_ID || 'agentic-ai-d0b7e';
    const { data: fc } = await axios.get('https://agentic-ai-499ab-default-rtdb.firebaseio.com/team_contacts.json').catch(() => ({ data: null }));
    console.log(`\n🔥 Firestore connected → project: ${firestoreProject}`);
    console.log(`\n🚀 HackfusionRX Backend → http://localhost:${PORT}`);
    console.log(`🔥 Database: Firebase Firestore (${firestoreProject})`);
    console.log(`🤖 Ollama model: ${process.env.OLLAMA_MODEL || 'llama3.2'}`);
    console.log(`📧 Gmail sender: ${process.env.GMAIL_USER || 'shreeyakale1207@gmail.com'}`);
    console.log(`📇 Team contacts in RTDB: ${fc ? Object.keys(fc).join(', ') : 'none'}`);
    console.log(`\nRoutes:`);
    console.log(`  GET  /api/health`);
    console.log(`  GET  /api/customers/search?name=`);
    console.log(`  GET  /api/customers`);
    console.log(`  POST /api/customers`);
    console.log(`  POST /api/create-order`);
    console.log(`  GET  /api/medicines`);
    console.log(`  GET  /api/purchase-history`);
    console.log(`  GET  /api/stats`);
    console.log(`  GET  /api/team-contacts`);
    console.log(`  POST /api/send-bill\n`);
});