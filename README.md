# GEOATTEND
## Smart Attendance Management System

**Be Present. Scan the QR. Get Counted.**

GeoAttend is a web-based Smart Attendance Management System designed to simplify classroom attendance management using QR Code technology.

The system provides separate interfaces for Teachers and Students. Teachers can start class sessions and generate QR codes, while students can scan the QR code to mark their attendance automatically.

---

## Project Information

- **Project Name:** GeoAttend
- **Project Type:** Web-Based Attendance Management System
- **University:** Eastern University
- **Department:** Computer Science and Engineering
- **Course:** Software Engineering Laboratory (06133230)
- **Submitted To:** Nishat Tasnim Sithy

---

## Team Members

| Name | Student ID | Responsibility |
|---|---|---|
| MD. Alfaz Hossen Bappi | 241400018 | Database Development |
| Abdullah Al Fuad Raj | 241400034 | Frontend Development |
| Jahid Hasan | 241400039 | Backend Development |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | MySQL |
| QR Code Generation | qrcode |
| QR Code Scanning | html5-qrcode |
| API Testing | Postman |

---

## Main Features

### Teacher Features
- Teacher Login
- Start a New Class Session
- Generate QR Code for Active Sessions
- Display QR Code on Screen
- View Present Students
- Manage Class Attendance Sessions

### Student Features
- Student Login
- View Active Class Sessions
- Scan QR Code to Mark Attendance
- Automatic Attendance Recording
- View Personal Attendance History

---

## System Workflow

1. Teacher logs into the system.
2. Teacher starts a new class session.
3. The system generates a unique QR code for that session.
4. Teacher displays the QR code to students.
5. Students log into their accounts.
6. Students open the active session and scan the QR code.
7. The backend verifies the session and logged-in student.
8. The system saves the attendance record in MySQL.
9. Teacher can view the present students.
10. Students can view their personal attendance records.

---

## Database Structure

The system uses three main database tables:

### 1. Users
Stores Teacher and Student information.

Fields:
- id (Primary Key)
- name
- email
- password_hash
- role

### 2. Sessions
Stores classroom session information.

Fields:
- id (Primary Key)
- teacher_id (Foreign Key)
- session_name
- qr_token
- status
- started_at

### 3. Attendance
Stores student attendance records.

Fields:
- id (Primary Key)
- session_id (Foreign Key)
- student_id (Foreign Key)
- marked_at

**Database Rule:** A unique constraint on (session_id, student_id) prevents duplicate attendance records for the same student in one session.

---

## Project Folder Structure

```text
GEOATTEND/
│
├── frontend/
│   ├── src/
│   ├── components/
│   └── pages/
│
├── backend/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   ├── config/
│   └── server.js
│
├── database/
│   ├── schema.sql
│   ├── migrations/
│   └── seed.sql
│
├── README.md
└── .gitignore
```

---

## Security and Privacy

- Passwords will be stored as secure hashes.
- Protected pages and API operations will require login.
- Teacher and Student permissions will be checked by the backend.
- QR codes will identify active sessions.
- Attendance will be linked to the logged-in student.
- Duplicate attendance records will be prevented.

---

## Project Scope

The first version of GeoAttend focuses on essential QR-based classroom attendance.

### Included
- Teacher and Student Login
- Class Session Creation
- QR Code Generation
- QR Code Scanning
- Automatic Attendance Recording
- Teacher Attendance List
- Student Attendance History

### Not Included in Version 1
- GPS Tracking or Geofencing
- Face Recognition
- Biometric Authentication
- Admin Dashboard
- Advanced Analytics
- Automated Notifications
- Native Android or iOS Applications

---

## Installation and Setup

### Prerequisites
- Node.js
- MySQL
- npm
- Git

### Clone Repository

```bash
git clone https://github.com/jahidhasan75/GEOATTEND.git
```

```bash
cd GEOATTEND
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file and configure your database connection.

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=geoattend
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

*Note: Installation commands and environment variables will be finalized during development.*

---

## Testing

Postman will be used to test the backend APIs.

Main testing scenarios:
- Teacher Login
- Student Login
- Start Class Session
- Generate QR Code
- Scan Valid QR Code
- Prevent Duplicate Attendance
- View Present Students
- View Student Attendance History

---

## Project Architecture

GeoAttend follows a three-layer architecture:

1. **Presentation Layer:** React.js Frontend
2. **Application Layer:** Node.js and Express.js Backend
3. **Data Layer:** MySQL Database

The frontend communicates with the backend through REST APIs, and the backend communicates with the MySQL database.

---

## Future Improvements

- Improved QR Code Security
- Advanced Attendance Reports
- Better User Interface
- Additional Attendance Management Features

---

## Project Status

**Development in Progress**

This project is being developed as an academic Software Engineering Laboratory project at Eastern University.

---

## Repository

GitHub: https://github.com/jahidhasan75/GEOATTEND

---

**GEOATTEND — Be Present. Scan the QR. Get Counted.**
