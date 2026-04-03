const SQLite = require('expo-sqlite');
// Mocking the environment or just raw script...
// Wait, we can't run React Native code easily from Node unless we mock it.
// I will instead create a script that uses sqlite3 node module.
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('/Users/luopengjia/Downloads/APP/item_tracker.db', sqlite3.OPEN_READONLY, (err) => {
    if (err) {
        console.error(err.message);
    }
});

db.serialize(() => {
    db.all(`SELECT id, title, type, parent_id, status FROM thoughts LIMIT 20`, (err, rows) => {
        if (err) {
            console.error(err.message);
        }
        console.log("THOUGHTS:");
        console.log(rows);
    });
});

db.close();
