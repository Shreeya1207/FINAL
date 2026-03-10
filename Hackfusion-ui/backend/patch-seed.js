// Patch seed — run AFTER fixing Firestore rules: node patch-seed.js
// No dummy data - data will be added through the AI Agent

const { db } = require('./firebase');

async function patch() {
    console.log('🩹 Patch seeding...\n');
    console.log('ℹ️  No dummy data - data will be added through the AI Agent');
    console.log('\n🎉 Patch complete! Run: node server.js');
    process.exit(0);
}

patch().catch(err => { console.error('❌', err.message); process.exit(1); });
