// Seed script — run with: node seed-firebase.js
// No dummy data - data will be added through the AI Agent

const { db } = require('./firebase');
const firebase = require('firebase/compat/app');

async function seed() {
    console.log('🌱 Seeding Firestore...');
    console.log('ℹ️  No dummy data - data will be added through the AI Agent');
    console.log('\n🎉 Seed complete! Run: node server.js');
    process.exit(0);
}

seed().catch(err => {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
});
