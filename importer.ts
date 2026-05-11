import XLSX from 'xlsx';
import Database from 'better-sqlite3';
import path from 'path';

// Initialize the database file
const db = new Database('tlmps_attendance.db');

// 1. Create Tables based on your requirements
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    admission_Number INTEGER PRIMARY KEY,
    S_name TEXT,
    M_name TEXT,
    L_name TEXT,
    class TEXT,
    department TEXT,
    dob TEXT,
    passport TEXT,
    gender TEXT
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,
    date TEXT,
    status TEXT, -- 'PRESENT' or 'ABSENT'
    FOREIGN KEY(student_id) REFERENCES students(admission_Number),
    UNIQUE(student_id, date)
  );
`);

const runImport = () => {
    try {
        // Read the Excel file
        const workbook = XLSX.readFile('general_attendance.xlsx');
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rawData: any[] = XLSX.utils.sheet_to_json(sheet);

        // Prepare the insert statement
        const insertStudent = db.prepare(`
      INSERT OR REPLACE INTO students 
      (admission_Number, S_name, M_name, L_name, class, department, dob, passport, gender)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

        // Execute as a single transaction for speed/safety
        const insertMany = db.transaction((students) => {
            for (const s of students) {
                insertStudent.run(
                    s.admission_Number,
                    s.S_name?.trim(),
                    s.M_name?.trim(),
                    s.L_name?.trim(),
                    s.class,
                    s.department,
                    s.dob,
                    s.passport,
                    s.gender
                );
            }
        });

        insertMany(rawData);
        console.log(`Successfully imported ${rawData.length} students into tlmps_attendance.db`);
    } catch (error) {
        console.error("Import failed:", error);
    }
};

runImport();