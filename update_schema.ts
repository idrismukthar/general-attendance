import Database from 'better-sqlite3';
const db = new Database('tlmps_attendance.db');

db.exec(`
  DROP TABLE IF EXISTS attendance;
  CREATE TABLE attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    date TEXT,
    status TEXT,
    FOREIGN KEY(student_id) REFERENCES students(admission_Number),
    UNIQUE(student_id, date)
  );
`);
console.log("Attendance table recreated with UNIQUE constraint");
