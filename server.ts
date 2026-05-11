import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';

const app = express();
const db = new Database('tlmps_attendance.db');

app.use(cors());
app.use(express.json());

// Fetch all students sorted by admission number
app.get('/api/students', (req, res) => {
    const students = db.prepare('SELECT * FROM students ORDER BY admission_Number ASC').all();
    res.json(students);
});

// Mark Attendance (The Check/Cancel logic)
app.post('/api/attendance', (req, res) => {
    const { student_id, date, status } = req.body;
    const insert = db.prepare('INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?) ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status');
    insert.run(student_id, date, status);
    res.json({ success: true });
});

// Get attendance for a specific date
app.get('/api/attendance/:date', (req, res) => {
    const { date } = req.params;
    const records = db.prepare('SELECT * FROM attendance WHERE date = ?').all(date);
    res.json(records);
});

// Get a summary of attendance for the whole week (to see trends)
app.get('/api/attendance/summary/week', (req, res) => {
    const weeklyRecords = db.prepare(`
    SELECT date, COUNT(*) as total_present 
    FROM attendance 
    WHERE status = 'PRESENT' 
    GROUP BY date 
    ORDER BY date DESC 
    LIMIT 7
  `).all();
    res.json(weeklyRecords);
});

// Get total days school has opened (exclude holidays and end of term)
app.get('/api/attendance/summary/days', (req, res) => {
    const result = db.prepare("SELECT COUNT(DISTINCT date) as count FROM attendance WHERE status NOT IN ('HOLIDAY', 'END_OF_TERM')").get() as { count: number };
    res.json({ count: result.count });
});

// Mark Attendance for all students on a specific date (e.g. for holidays)
app.post('/api/attendance/bulk-date', (req, res) => {
    const { date, status } = req.body;
    try {
        const students = db.prepare('SELECT admission_Number FROM students').all() as { admission_Number: number }[];
        const insert = db.prepare('INSERT INTO attendance (student_id, date, status) VALUES (?, ?, ?) ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status');
        
        const insertMany = db.transaction((studentsToMark) => {
            for (const s of studentsToMark) {
                insert.run(s.admission_Number, date, status);
            }
        });
        
        insertMany(students);
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Get ALL attendance records for the Register view
app.get('/api/attendance-all', (req, res) => {
    const records = db.prepare('SELECT * FROM attendance ORDER BY date ASC').all();
    res.json(records);
});
// Add a new student
app.post('/api/students', (req, res) => {
    const { admission_Number, S_name, M_name, L_name, class: className, department, dob, passport, gender } = req.body;
    try {
        const insert = db.prepare(`
            INSERT INTO students (admission_Number, S_name, M_name, L_name, class, department, dob, passport, gender)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        insert.run(admission_Number, S_name, M_name, L_name, className, department, dob, passport, gender);
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Update an existing student
app.put('/api/students/:id', (req, res) => {
    const { id } = req.params;
    const { admission_Number, S_name, M_name, L_name, class: className, department, dob, passport, gender } = req.body;
    try {
        const update = db.prepare(`
            UPDATE students 
            SET admission_Number = ?, S_name = ?, M_name = ?, L_name = ?, class = ?, department = ?, dob = ?, passport = ?, gender = ?
            WHERE admission_Number = ?
        `);
        update.run(admission_Number, S_name, M_name, L_name, className, department, dob, passport, gender, id);
        
        if (id !== String(admission_Number)) {
            const updateAttendance = db.prepare('UPDATE attendance SET student_id = ? WHERE student_id = ?');
            updateAttendance.run(admission_Number, id);
        }
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a student
app.delete('/api/students/:id', (req, res) => {
    const { id } = req.params;
    try {
        db.prepare('DELETE FROM students WHERE admission_Number = ?').run(id);
        db.prepare('DELETE FROM attendance WHERE student_id = ?').run(id);
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// Bulk upload students
app.post('/api/students/bulk', (req, res) => {
    const students = req.body;
    if (!Array.isArray(students)) return res.status(400).json({ error: "Expected an array of students" });

    try {
        const insertStudent = db.prepare(`
            INSERT OR REPLACE INTO students 
            (admission_Number, S_name, M_name, L_name, class, department, dob, passport, gender)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const insertMany = db.transaction((studentsToInsert) => {
            for (const s of studentsToInsert) {
                insertStudent.run(
                    s.admission_Number || s['admission_Number'],
                    s.S_name?.trim() || null,
                    s.M_name?.trim() || null,
                    s.L_name?.trim() || null,
                    s.class || null,
                    s.department || null,
                    s.dob || null,
                    s.passport || null,
                    s.gender || null
                );
            }
        });
        insertMany(students);
        res.json({ success: true, count: students.length });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(5000, () => console.log("Backend alive on http://localhost:5000"));